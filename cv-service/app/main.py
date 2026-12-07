"""API FastAPI du microservice cv-service.

Lancement : uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
"""

import logging
import time

from fastapi import FastAPI, File, HTTPException, UploadFile

from . import llm
from .config import settings
from .fallback import (
    analyze_with_dictionary,
    find_city,
    find_education,
    resolve_city,
    without_certifications,
)
from .matching import compare_skills, keep_factual, keep_supported_points, split_sentences
from .pdf_text import InvalidPdfError, extract_text
from .privacy import redact_contacts
from .schemas import AnalyzeResponse, HealthResponse, SummarizeRequest, SummarizeResponse
from .skills import get_dictionary

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("cv-service")

app = FastAPI(
    title="myTern cv-service",
    version="1.0.0",
    description="Analyse de CV (US28) et résumé de candidat (US32) pour myTern.",
)


def _elapsed_ms(start: float) -> int:
    return int((time.perf_counter() - start) * 1000)


@app.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(
        status="ok",
        llm_configured=settings.llm_configured,
        model=settings.groq_model,
        skills_count=get_dictionary().size,
    )


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(file: UploadFile = File(..., description="CV au format PDF")):
    start = time.perf_counter()
    dictionary = get_dictionary()

    data = file.file.read(settings.max_pdf_size + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Aucun fichier reçu.")
    if len(data) > settings.max_pdf_size:
        raise HTTPException(
            status_code=413,
            detail=f"Le PDF dépasse la taille maximale de {settings.max_pdf_size // (1024 * 1024)} Mo.",
        )

    try:
        text = extract_text(data, settings.max_pdf_pages)
    except InvalidPdfError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if len(text.strip()) < settings.min_text_chars:
        raise HTTPException(
            status_code=422,
            detail="Le PDF ne contient pas assez de texte : il s'agit probablement d'un CV scanné. "
            "Merci de déposer un PDF exporté depuis un traitement de texte.",
        )

    # Seul le texte envoyé à Groq est masqué ; `text` est renvoyé intact au backend.
    redacted = redact_contacts(text)
    llm_text = redacted[: settings.llm_max_chars]
    truncated = len(redacted) > settings.llm_max_chars
    # Les correspondances exactes du dictionnaire complètent la sortie du LLM,
    # hors lignes de certifications et liens de profil.
    scanned = dictionary.scan(without_certifications(redacted))

    warning = None
    try:
        extraction = llm.extract_cv(llm_text, dictionary.domain_labels())
        skills, unknown = dictionary.normalize_skills(extraction.skills)
        skills += [s for s in scanned if s not in skills]
        result = {
            "source": "llm",
            "skills": skills,
            "unknown_skills": unknown,
            "domain": dictionary.resolve_domain(extraction.domain) or dictionary.infer_domain(skills),
            "education": (extraction.education or "").strip() or find_education(text),
            "city": resolve_city(extraction.city) or find_city(text),
            "model": settings.groq_model,
        }
    except llm.LLMNotConfiguredError:
        warning = "GROQ_API_KEY absente : analyse par dictionnaire."
    except (llm.LLMTimeoutError, llm.LLMError) as exc:
        warning = f"{exc} Analyse par dictionnaire."
    except Exception:  # l'IA ne doit jamais bloquer l'analyse
        logger.exception("Erreur inattendue pendant l'appel à Groq")
        warning = "Erreur inattendue du LLM : analyse par dictionnaire."

    if warning:
        result = {"source": "dictionary", **analyze_with_dictionary(text, dictionary), "model": None}
        logger.info("Repli dictionnaire : %s", warning)

    elapsed = _elapsed_ms(start)
    logger.info(
        "Analyse : source=%s, %d compétences, %d inconnues, %d ms",
        result["source"], len(result["skills"]), len(result["unknown_skills"]), elapsed,
    )
    return AnalyzeResponse(
        **result,
        warning=warning,
        processing_ms=elapsed,
        text_length=len(text),
        truncated_for_llm=truncated,
        text=text[: settings.max_returned_text],
    )


def _factual_resume(comparison) -> str:
    """Résumé de secours, sans LLM, quand toutes ses phrases ont été retirées."""
    parts = []
    if comparison.acquises:
        parts.append(f"Le CV mentionne {len(comparison.acquises)} compétence(s) demandée(s) : "
                     f"{', '.join(comparison.acquises)}.")
    if comparison.manquantes:
        parts.append(f"À acquérir pour cette offre : {', '.join(comparison.manquantes)}.")
    return " ".join(parts) or "Le CV ne mentionne pas les compétences précisées par l'offre."


@app.post("/summarize", response_model=SummarizeResponse)
def summarize(payload: SummarizeRequest):
    start = time.perf_counter()
    dictionary = get_dictionary()
    cv_text = redact_contacts(payload.cv_text)
    offer_skills = [s for s in payload.offer_skills if isinstance(s, str) and s.strip()][:50]

    # 1. Comparaison déterministe : le LLM ne décide pas des compétences.
    comparison = compare_skills(dictionary, cv_text, payload.offer_description, offer_skills)

    # 2. Le LLM ne fait que rédiger à partir de cette comparaison.
    try:
        summary = llm.summarize_candidate(
            cv_text[: settings.llm_max_chars],
            payload.offer_description[:4000],
            comparison.acquises,
            comparison.manquantes,
        )
    except llm.LLMNotConfiguredError as exc:
        raise HTTPException(
            status_code=503,
            detail="Le résumé IA est indisponible : GROQ_API_KEY n'est pas configurée sur cv-service.",
        ) from exc
    except llm.LLMTimeoutError as exc:
        raise HTTPException(status_code=504, detail=f"Le résumé IA a pris trop de temps. {exc}") from exc
    except llm.LLMError as exc:
        raise HTTPException(status_code=502, detail=f"Le résumé IA a échoué. {exc}") from exc
    except Exception as exc:
        logger.exception("Erreur inattendue pendant le résumé")
        raise HTTPException(status_code=502, detail="Le résumé IA a échoué (erreur inattendue).") from exc

    # 3. Contrôle final : aucun point fort ne cite une compétence manquante ou absente du CV.
    points, removed = keep_supported_points(summary.points_forts, dictionary, comparison)
    if removed:
        logger.info("Résumé : %d point(s) fort(s) retiré(s) car non justifiés par le CV", len(removed))
    # 4. Aucune action ni expérience non écrite dans le CV (« a déployé », « a conçu »,
    #    « solide expérience ») : le LLM ne doit que reformuler le CV.
    points, invented = keep_factual(points, cv_text)
    resume_sentences, invented_resume = keep_factual(split_sentences(summary.resume), cv_text)
    if invented or invented_resume:
        logger.info(
            "Résumé : %d phrase(s) retirée(s) car elles affirment une action absente du CV",
            len(invented) + len(invented_resume),
        )
    # Au moins 2 points forts : si le filtre en a trop retiré, on complète par un point factuel.
    if len(points) < 2 and comparison.acquises:
        points.append(f"Compétences demandées présentes dans le CV : {', '.join(comparison.acquises)}.")
    resume = " ".join(resume_sentences) or _factual_resume(comparison)

    return SummarizeResponse(
        points_forts=points[:4],
        manques=list(comparison.manquantes),
        acquises=comparison.acquises,
        manquantes=comparison.manquantes,
        resume=resume,
        model=settings.groq_model,
        processing_ms=_elapsed_ms(start),
    )
