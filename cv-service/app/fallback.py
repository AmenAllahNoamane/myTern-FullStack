"""Analyse sans LLM : utilisée quand Groq est absent, lent ou en erreur."""

import re

from .privacy import redact_contacts
from .skills import SkillDictionary, normalize

# Gouvernorats et principales villes tunisiennes (forme affichée).
CITIES = [
    "Tunis", "Ariana", "Ben Arous", "La Manouba", "Nabeul", "Hammamet", "Zaghouan",
    "Bizerte", "Béja", "Jendouba", "Le Kef", "Siliana", "Sousse", "Monastir",
    "Mahdia", "Sfax", "Kairouan", "Kasserine", "Sidi Bouzid", "Gabès", "Médenine",
    "Djerba", "Zarzis", "Tataouine", "Gafsa", "Tozeur", "Kébili", "La Marsa",
    "Carthage", "El Ghazela",
]
# Variantes qui renvoient vers une forme affichée.
CITY_ALIASES = {"manouba": "La Manouba", "kef": "Le Kef", "el kef": "Le Kef", "marsa": "La Marsa"}

_CITY_INDEX = {normalize(c): c for c in CITIES}
_CITY_INDEX.update(CITY_ALIASES)
_CITY_RE = re.compile(
    r"(?<![\w])(" + "|".join(re.escape(k) for k in sorted(_CITY_INDEX, key=len, reverse=True)) + r")(?![\w])"
)

_EDUCATION_KEYWORDS = re.compile(
    r"\b(licence|master|mastere|cycle (?:d )?ingenieurs?|diplome (?:national )?d ingenieurs?|"
    r"ecole (?:nationale )?d ingenieurs?|ingenieur en|ingenierie|bachelor|doctorat|phd|bts|dut|"
    r"classes? preparatoires?|prepa|baccalaureat|diplome|degree)\b"
)
# « Ingénieur stagiaire », « Stage PFE » : des expériences, pas des formations.
_NOT_EDUCATION = re.compile(r"\b(stage|stagiaire|internship|intern|chez|freelance)\b")
_MAX_EDUCATION_LENGTH = 160
_YEAR_IN_TEXT_RE = re.compile(r"(?<!\d)((?:19|20)\d{2})(?!\d)")
_PRESENT_RE = re.compile(
    r"\b(present|presentement|aujourd hui|en cours|actuel|actuelle|actuellement|"
    r"a ce jour|jusqu a present|now|current|ongoing|today)\b"
)
_CERTIFICATION_RE = re.compile(r"\b(certif\w*|badge|credential)\b")


def resolve_city(value) -> str | None:
    """Forme affichée d'une ville connue, sinon la valeur nettoyée (ou None)."""
    if not value or not isinstance(value, str):
        return None
    cleaned = value.strip(" ,.;:")
    if not cleaned:
        return None
    key = normalize(cleaned)
    if key in _CITY_INDEX:
        return _CITY_INDEX[key]
    match = _CITY_RE.search(key)
    return _CITY_INDEX[match.group(1)] if match else cleaned[:80]


def find_city(text: str) -> str | None:
    """Première ville connue dans le texte (l'en-tête du CV vient en premier)."""
    match = _CITY_RE.search(normalize(text))
    return _CITY_INDEX[match.group(1)] if match else None


def _recency(normalized: str) -> int | None:
    """Clé de tri : formation en cours d'abord, puis l'année de fin la plus élevée."""
    if _PRESENT_RE.search(normalized):
        return 9999
    years = [int(y) for y in _YEAR_IN_TEXT_RE.findall(normalized)]
    return max(years) if years else None


def find_education(text: str) -> str | None:
    """Formation en cours, sinon celle dont l'année de fin est la plus récente.

    Les dates sont lues sur la ligne du diplôme ou, dans les CV en colonnes,
    sur la ligne suivante si celle-ci ne décrit pas un autre diplôme.
    """
    lines = [line.strip(" -•*\t") for line in text.splitlines()]
    candidates = []  # (récence, ordre, libellé)
    for i, line in enumerate(lines):
        normalized = normalize(line)
        if not line or not _EDUCATION_KEYWORDS.search(normalized) or _NOT_EDUCATION.search(normalized):
            continue
        label = line
        recency = _recency(normalized)
        if recency is None and i + 1 < len(lines):
            following = lines[i + 1]
            following_norm = normalize(following)
            if following and not _EDUCATION_KEYWORDS.search(following_norm):
                recency = _recency(following_norm)
                if recency is not None and len(following) <= 40:
                    label = f"{line} ({following})"
        candidates.append((recency if recency is not None else -1, -i, label))

    if not candidates:
        return None
    # Plus récente d'abord ; à égalité, la première dans le texte.
    best = max(candidates)
    return best[2][:_MAX_EDUCATION_LENGTH]


def without_certifications(text: str) -> str:
    """Retire les lignes de certifications (« AWS Certified… ») avant une recherche de compétences."""
    return "\n".join(
        line for line in text.splitlines() if not _CERTIFICATION_RE.search(normalize(line))
    )


def analyze_with_dictionary(text: str, dictionary: SkillDictionary) -> dict:
    # Les liens de profil (github.com/…) ne sont pas des compétences.
    skills = dictionary.scan(redact_contacts(text))
    return {
        "skills": skills,
        "unknown_skills": [],
        "domain": dictionary.infer_domain(skills),
        "education": find_education(text),
        "city": find_city(text),
    }
