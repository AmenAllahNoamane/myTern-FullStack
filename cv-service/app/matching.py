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
