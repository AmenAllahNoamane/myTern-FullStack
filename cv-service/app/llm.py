"""Appels à Groq : sortie JSON validée, température 0, timeout court, aucune nouvelle tentative."""

import json
import logging
from functools import lru_cache

from groq import APIConnectionError, APIStatusError, APITimeoutError, Groq
from pydantic import BaseModel, ValidationError

from .config import settings

logger = logging.getLogger(__name__)


class LLMNotConfiguredError(Exception):
    """GROQ_API_KEY absente."""


class LLMTimeoutError(Exception):
    """Groq n'a pas répondu dans le délai."""


class LLMError(Exception):
    """Erreur Groq ou réponse inexploitable."""


class CvExtraction(BaseModel):
    skills: list[str]
    domain: str | None
    education: str | None
    city: str | None


class CandidateSummary(BaseModel):
    points_forts: list[str]
    resume: str


CV_SCHEMA = {
    "type": "object",
    "properties": {
        "skills": {"type": "array", "items": {"type": "string"}},
        "domain": {"type": ["string", "null"]},
        "education": {"type": ["string", "null"]},
        "city": {"type": ["string", "null"]},
    },
    "required": ["skills", "domain", "education", "city"],
    "additionalProperties": False,
}

SUMMARY_SCHEMA = {
    "type": "object",
    "properties": {
        "points_forts": {"type": "array", "items": {"type": "string"}},
        "resume": {"type": "string"},
    },
    "required": ["points_forts", "resume"],
    "additionalProperties": False,
}


def _supports_strict_schema(model: str) -> bool:
    # Selon la doc Groq, le mode JSON Schema strict est réservé aux modèles GPT-OSS.
    return model.startswith("openai/gpt-oss")


@lru_cache(maxsize=4)
def _client(api_key: str, timeout: float) -> Groq:
    return Groq(api_key=api_key, timeout=timeout, max_retries=0)


def _chat_json(system: str, user: str, schema_name: str, schema: dict, model_cls: type[BaseModel]):
    if not settings.llm_configured:
        raise LLMNotConfiguredError("GROQ_API_KEY n'est pas configurée.")

    model = settings.groq_model
    kwargs = {
        "model": model,
        "temperature": 0,
        # Les jetons de raisonnement de gpt-oss comptent dans cette limite : marge large
        # pour qu'une longue liste de compétences ne coupe pas le JSON.
        "max_completion_tokens": 4096,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    }
    if _supports_strict_schema(model):
        kwargs["response_format"] = {
            "type": "json_schema",
            "json_schema": {"name": schema_name, "strict": True, "schema": schema},
        }
        kwargs["reasoning_effort"] = "low"
    else:
        kwargs["response_format"] = {"type": "json_object"}

    client = _client(settings.groq_api_key, settings.groq_timeout)
    try:
        try:
            response = client.chat.completions.create(**kwargs)
        except APIStatusError as exc:
            # Groq renvoie parfois 400 quand la sortie du modèle ne respecte pas le schéma
            # JSON strict (json_validate_failed) : un second essai suffit le plus souvent.
            if exc.status_code != 400:
                raise
            logger.info("Groq : réponse 400, nouvel essai")
            required = ", ".join(schema.get("required", []))
            kwargs["messages"] = [
                *kwargs["messages"],
                {
                    "role": "user",
                    "content": f"Rappel : l'objet JSON doit contenir TOUTES ces clés : {required}.",
                },
            ]
            response = client.chat.completions.create(**kwargs)
    except APITimeoutError as exc:
        raise LLMTimeoutError(f"Groq n'a pas répondu en {settings.groq_timeout:.0f} s.") from exc
    except APIStatusError as exc:
        raise LLMError(f"Groq a renvoyé une erreur HTTP {exc.status_code}.") from exc
    except APIConnectionError as exc:
        raise LLMError("Impossible de joindre Groq.") from exc

    content = response.choices[0].message.content or ""
    try:
        return model_cls.model_validate(json.loads(content))
    except (json.JSONDecodeError, ValidationError) as exc:
        raise LLMError("Réponse de Groq invalide (JSON attendu).") from exc


def extract_cv(text: str, domains: list[str]) -> CvExtraction:
    system = (
        "Tu analyses des CV d'étudiants pour une plateforme de stages. Le texte peut venir d'un CV "
        "en colonnes : des lignes de sections différentes peuvent être mélangées. Les coordonnées "
        "ont été remplacées par [EMAIL], [TELEPHONE] et [LIEN] ; ignore ces jetons. "
        "Réponds uniquement avec un objet JSON contenant exactement les clés "
        '"skills", "domain", "education" et "city".\n'
        "skills : toutes les compétences techniques citées explicitement dans les sections "
        "Compétences, Expériences et Projets (langages, frameworks, bibliothèques, bases de données, "
        "outils, plateformes, architectures et méthodes). Liste-les toutes, une par élément, sans en "
        "omettre ni en regrouper, chacune sous sa forme courte et telle qu'écrite dans le CV "
        "(« Node.js », « Prisma », « JWT », « architecture MVC »). N'ajoute pas une compétence qui "
        "n'apparaît que dans l'intitulé d'une certification ou d'un cours suivi. Exclus les langues "
        "parlées et les qualités personnelles.\n"
        f"domain : le domaine principal du profil parmi {', '.join(domains)}, ou null.\n"
        "education : la formation en cours (marquée « présent », « en cours », « aujourd'hui » ou "
        "équivalent) ; s'il n'y en a pas, la formation dont l'année de fin est la plus élevée. "
        "Donne le diplôme et l'établissement en une phrase courte, ou null. Ne choisis pas le "
        "baccalauréat s'il existe une formation plus récente.\n"
        "city : la ville de résidence du candidat, ou null.\n"
        "N'invente rien : si une information est absente du CV, mets null."
    )
    user = f"Texte du CV :\n\"\"\"\n{text}\n\"\"\""
    return _chat_json(system, user, "cv_extraction", CV_SCHEMA, CvExtraction)


def summarize_candidate(
    cv_text: str, offer_description: str, acquises: list[str], manquantes: list[str]
) -> CandidateSummary:
    """Rédaction seule : les compétences acquises et manquantes sont déjà calculées."""
    system = (
        "Tu rédiges une synthèse courte d'une candidature à un stage pour une entreprise. "
        "La comparaison des compétences a DÉJÀ été faite : tu reçois la liste des compétences de "
        "l'offre que le candidat possède (ACQUISES) et celles qu'il ne possède pas (MANQUANTES). "
        "Tu ne fais que rédiger. Réponds uniquement avec un objet JSON contenant exactement les clés "
        '"points_forts" et "resume".\n'
        "points_forts : 2 à 4 phrases courtes, chacune fondée sur une compétence ACQUISE ou sur une "
        "expérience réellement décrite dans le CV (stage, projet, formation).\n"
        "resume : 2 ou 3 phrases neutres et factuelles sur l'adéquation du profil à l'offre.\n"
        "Règles strictes :\n"
        "- N'attribue jamais au candidat une compétence qui n'est ni dans ACQUISES ni écrite dans le CV.\n"
        "- Ne cite jamais une compétence MANQUANTE dans points_forts, même comme « implicite », "
        "« probable » ou « transférable ».\n"
        "- Dans resume, une compétence MANQUANTE ne peut apparaître que comme un point à acquérir.\n"
        "- Ne prétends pas que l'offre demande quelque chose qui n'est pas dans sa description.\n"
        "- Tu ne fais que REFORMULER ce qui est écrit dans le CV. N'affirme jamais une action ou une "
        "expérience qui n'y figure pas explicitement : pas de « a déployé », « a conçu », « a dirigé », "
        "« a mis en place », « en production », « solide expérience », etc. si le CV ne le dit pas. "
        "Une compétence seulement listée dans le CV s'écrit « le CV mentionne X », jamais "
        "« a utilisé X pour… ».\n"
        "- Les coordonnées du CV ont été remplacées par [EMAIL], [TELEPHONE] et [LIEN] ; ignore-les.\n"
        "- Écris en français. Ne commente ni l'âge, ni le genre, ni l'origine, ni la photo du candidat."
    )
    user = (
        f"ACQUISES : {', '.join(acquises) if acquises else 'aucune'}\n"
        f"MANQUANTES : {', '.join(manquantes) if manquantes else 'aucune'}\n\n"
        f"Offre de stage :\n\"\"\"\n{offer_description}\n\"\"\"\n\n"
        f"CV du candidat :\n\"\"\"\n{cv_text}\n\"\"\""
    )
    return _chat_json(system, user, "candidate_summary", SUMMARY_SCHEMA, CandidateSummary)
