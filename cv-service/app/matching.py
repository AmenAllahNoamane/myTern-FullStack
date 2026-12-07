"""Comparaison déterministe entre les compétences d'une offre et un CV (US32).

Le LLM ne décide jamais quelles compétences le candidat possède : ce module le fait avec
shared/skills.json, et le LLM ne fait que rédiger à partir du résultat.
"""

import re
from dataclasses import dataclass, field

from .skills import SkillDictionary, normalize


@dataclass
class SkillComparison:
    acquises: list[str] = field(default_factory=list)       # libellés lisibles
    manquantes: list[str] = field(default_factory=list)     # libellés lisibles
    cv_skills: set[str] = field(default_factory=set)        # noms canoniques trouvés dans le CV
    missing_keys: list[str] = field(default_factory=list)   # formes normalisées des manquantes


def _mentions(text_norm: str, term_norm: str) -> bool:
    if not term_norm:
        return False
    return re.search(r"(?<![\w+#.])" + re.escape(term_norm) + r"(?![\w+#])", text_norm) is not None


def compare_skills(
    dictionary: SkillDictionary,
    cv_text: str,
    offer_description: str,
    offer_skills: list[str] | None,
) -> SkillComparison:
    """Sépare les compétences de l'offre en acquises (présentes dans le CV) et manquantes.

    Les compétences de l'offre viennent de `offer_skills`, ou, à défaut, de la description.
    Une compétence de l'offre absente du dictionnaire est cherchée telle quelle dans le CV.
    """
    cv_norm = normalize(cv_text)
    cv_skills = set(dictionary.scan(cv_text))

    if offer_skills:
        known, unknown = dictionary.normalize_skills(offer_skills)
    else:
        known, unknown = dictionary.scan(offer_description), []

    result = SkillComparison(cv_skills=cv_skills)
    for name in known:
        label = dictionary.labels[name]
        if name in cv_skills:
            result.acquises.append(label)
        else:
            result.manquantes.append(label)
            result.missing_keys.append(name)
    for term in unknown:
        key = normalize(term)
        if _mentions(cv_norm, key):
            result.acquises.append(term)
        else:
            result.manquantes.append(term)
            result.missing_keys.append(key)
    return result


def keep_supported_points(
    points: list[str], dictionary: SkillDictionary, comparison: SkillComparison
) -> tuple[list[str], list[str]]:
    """Retire les points forts qui citent une compétence manquante ou absente du CV.

    Renvoie (points conservés, points retirés).
    """
    kept, removed = [], []
    for point in points:
        point = point.strip()
        if not point:
            continue
        point_norm = normalize(point)
        cited = set(dictionary.scan(point))
        unsupported = cited - comparison.cv_skills
        cites_missing = any(_mentions(point_norm, normalize(k)) for k in comparison.missing_keys) or any(
            dictionary.labels.get(k) and _mentions(point_norm, normalize(dictionary.labels[k]))
            for k in comparison.missing_keys
        )
        if unsupported or cites_missing:
            removed.append(point)
        else:
            kept.append(point)
    return kept, removed


# --- Affirmations non écrites dans le CV (US32) ---------------------------------------------
# Une phrase du résumé qui prête au candidat une action (« a déployé », « a conçu »…) ou un
# niveau d'expérience (« solide expérience ») est retirée si le CV ne contient pas lui-même
# cette action. Les motifs portent sur le texte normalisé (minuscules, sans accents).
CLAIM_PATTERNS: dict[str, str] = {
    "déployer": r"\bdeploi|\bdeploy",
    "concevoir": r"\bconcu(e|s|es)?\b|\bconcevoir\b|\bconception\b|\bconcoit\b",
    "développer": r"\bdevelopp",
    "réaliser": r"\brealis",
    "mettre en place": r"\b(mis|mise|mises|mettre|met) en place\b",
    "créer": r"\bcre(e|ee|es|ees|er|ait|ation)\b",
    "implémenter": r"\bimplement",
    "construire": r"\bconstrui|\bconstruct",
    "optimiser": r"\boptimi",
    "automatiser": r"\bautomatis",
    "intégrer": r"\bintegr",
    "migrer": r"\bmigr",
    "livrer": r"\blivr(e|ee|es|er|aison)\b",
    "lancer": r"\blance(e|es)?\b|\blancement\b",
    "publier": r"\bpubli(e|ee|es|er|cation)\b",
    "diriger": r"\bdirig|\bpilot|\bencadr|\bmanag",
    "gérer": r"\bger(e|ee|es|er|ait)\b|\bgestion\b",
    "contribuer": r"\bcontribu",
    "participer": r"\bparticip",
    "travailler en production": r"\ben production\b|\bproduction\b",
    "niveau d'expérience": r"\bsolide|\bapprofondi|\bconfirme|\bexpert|\bavance(e|s|es)?\b|\bchevronne",
    "utiliser pour": r"\butilis",
    "appliquer": r"\bappliqu",
    "conteneuriser": r"\bconteneuris",
    "expérience": r"\bexperience",
}

# Affirmations acceptées si le CV contient une preuve proche (pas forcément le même mot).
CLAIM_EVIDENCE: dict[str, str] = {
    "expérience": r"\bexperience|\bstage|\bprojet|\balternance|\bemploi|\bposte\b",
}


def unsupported_claims(text: str, cv_text: str) -> list[str]:
    """Actions ou niveaux affirmés dans `text` mais absents du CV."""
    text_norm, cv_norm = normalize(text), normalize(cv_text)
    return [
        name
        for name, pattern in CLAIM_PATTERNS.items()
        if re.search(pattern, text_norm)
        and not re.search(CLAIM_EVIDENCE.get(name, pattern), cv_norm)
    ]


def keep_factual(sentences: list[str], cv_text: str) -> tuple[list[str], list[str]]:
    """Sépare les phrases fidèles au CV de celles qui affirment une action non écrite."""
    kept, removed = [], []
    for sentence in sentences:
        (removed if unsupported_claims(sentence, cv_text) else kept).append(sentence)
    return kept, removed


def split_sentences(text: str) -> list[str]:
    return [part.strip() for part in re.split(r"(?<=[.!?])\s+", text.strip()) if part.strip()]
