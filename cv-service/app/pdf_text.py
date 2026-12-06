"""Extraction du texte d'un PDF avec pdfplumber."""

import io
import logging

import pdfplumber

logger = logging.getLogger(__name__)


class InvalidPdfError(Exception):
    """Le fichier n'est pas un PDF lisible."""


def is_pdf(data: bytes) -> bool:
    # Même contrôle que le backend (backend/utils/storage.js).
    return len(data) >= 5 and data[:5] == b"%PDF-"


def extract_text(data: bytes, max_pages: int = 10) -> str:
    """Renvoie le texte des `max_pages` premières pages, pages séparées par une ligne vide."""
    if not is_pdf(data):
        raise InvalidPdfError("Le fichier fourni n'est pas un PDF.")

    try:
        with pdfplumber.open(io.BytesIO(data)) as pdf:
            pages = []
            for page in pdf.pages[:max_pages]:
                pages.append(page.extract_text() or "")
    except Exception as exc:  # pdfminer lève des exceptions très variées
        logger.info("PDF illisible : %s", type(exc).__name__)
        raise InvalidPdfError("Le PDF est corrompu ou illisible.") from exc

    return "\n\n".join(p.strip() for p in pages if p.strip())
