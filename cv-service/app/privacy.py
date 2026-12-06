"""Masquage des coordonnées avant l'envoi d'un texte au LLM.

Seul le texte envoyé à Groq est masqué : le texte renvoyé au backend reste intact.
"""

import re

EMAIL_TOKEN = "[EMAIL]"
PHONE_TOKEN = "[TELEPHONE]"
LINK_TOKEN = "[LIEN]"

_EMAIL_RE = re.compile(r"[\w.+\-]+@[\w\-]+(?:\.[\w\-]+)+")
_PROFILE_LINK_RE = re.compile(
    r"(?:https?://)?(?:[\w\-]+\.)?(?:linkedin\.com|lnkd\.in|github\.com|github\.io)(?:/[^\s,;)\]]*)?",
    re.IGNORECASE,
)
# Candidat numéro : indicatif optionnel puis 8 à 15 chiffres séparés par espaces, points,
# tirets ou parenthèses, sans franchir de retour à la ligne.
_PHONE_CANDIDATE_RE = re.compile(r"(?<![\w+])(?:\+|00)?\(?\d(?:[ \t.\-()]{0,2}\d){7,14}(?![\w])")
_YEAR_RE = re.compile(r"^(?:19|20)\d{2}$")


def _looks_like_dates(candidate: str) -> bool:
    """« 2024-2027 », « 12.05.2024 » ou « 05.2023-06.2024 » : des dates, pas un numéro."""
    groups = re.findall(r"\d+", candidate)
    has_year = any(_YEAR_RE.match(g) for g in groups)
    return has_year and all(len(g) <= 2 or _YEAR_RE.match(g) for g in groups)


def _mask_phone(match: re.Match) -> str:
    candidate = match.group(0)
    digits = re.sub(r"\D", "", candidate)
    if not 8 <= len(digits) <= 15 or _looks_like_dates(candidate):
        return candidate
    return PHONE_TOKEN


def redact_contacts(text: str) -> str:
    """Remplace emails, liens LinkedIn/GitHub et numéros de téléphone par des jetons."""
    text = _PROFILE_LINK_RE.sub(LINK_TOKEN, text)
    text = _EMAIL_RE.sub(EMAIL_TOKEN, text)
    return _PHONE_CANDIDATE_RE.sub(_mask_phone, text)
