"""Normalisation des compétences et des domaines avec shared/skills.json.

Règles de normalisation (identiques pour les alias et les textes analysés) :
minuscules, accents retirés, « - », « _ » et apostrophes remplacés par des espaces,
espaces multiples réduits. Les caractères . + # / sont conservés (node.js, c++, c#, ci/cd).
"""

import json
import logging
import re
import unicodedata
from collections import Counter
from functools import lru_cache
from pathlib import Path

from .config import settings

logger = logging.getLogger(__name__)

_EDGE_CHARS = " .,;:!?()[]{}\"*•·|"
# Séparateurs de listes : « Python, SQL », « Docker et Linux », « React + Node ».
_LIST_SPLIT_RE = re.compile(r"\s*(?:,|;|&|(?<!\+)\+(?!\+)|\bet\b|\band\b)\s*", re.IGNORECASE)
# « / » n'est utilisé qu'en second recours, pour garder « CI/CD » et « TCP/IP » entiers.
_SLASH_SPLIT_RE = re.compile(r"\s*/\s*")
_PARENS_RE = re.compile(r"\(([^)]*)\)")
_WORD_RE = re.compile(r"[\w+#.]+")
# Mots qui n'apportent pas de compétence : « Développement React » se réduit à React.
_FILLER_WORDS = {
    "developpement", "developper", "programmation", "langage", "langages", "framework", "frameworks",
    "bibliotheque", "librairie", "outil", "outils", "notion", "notions", "base", "bases",
    "connaissance", "connaissances", "maitrise", "bon", "bonne", "tres", "avance", "avancee",
    "intermediaire", "debutant", "niveau", "experience", "utilisation", "usage", "de", "du", "des",
    "en", "et", "avec", "le", "la", "les", "l", "d", "a", "pour", "sur", "un", "une", "basics",
    "advanced", "intermediate", "beginner", "with", "of", "the", "using", "and", "in",
}
MAX_UNKNOWN = 50
MAX_UNKNOWN_LENGTH = 80


def normalize(value: str) -> str:
    value = unicodedata.normalize("NFKD", str(value))
    value = "".join(ch for ch in value if not unicodedata.combining(ch))
    value = value.lower().replace("’", "'").replace("–", "-")
    value = re.sub(r"[_\-']", " ", value)
    return re.sub(r"\s+", " ", value).strip()


class SkillDictionary:
    def __init__(self, data: dict):
        self.skills = data["skills"]
        self.domains = data.get("domains", [])

        self.labels: dict[str, str] = {}
        self.categories: dict[str, str] = {}
        self.index: dict[str, str] = {}
        self.conflicts: list[tuple[str, str, str]] = []
        scan_aliases: dict[str, str] = {}

        for skill in self.skills:
            name = skill["name"]
            self.labels[name] = skill.get("label", name)
            self.categories[name] = skill.get("category", "")
            no_scan = {normalize(a) for a in skill.get("no_scan", [])}
            for alias in [name, skill.get("label", name), *skill.get("aliases", [])]:
                key = normalize(alias)
                if not key:
                    continue
                previous = self.index.get(key)
                if previous and previous != name:
                    self.conflicts.append((key, previous, name))
                    continue
                self.index[key] = name
                if key not in no_scan:
                    scan_aliases[key] = name

        if self.conflicts:
            logger.warning("Alias en double dans skills.json : %s", self.conflicts)

        # Une seule regex : les alias les plus longs d'abord, pour que
        # « react native » l'emporte sur « react ».
        self._scan_map = scan_aliases
        alternatives = sorted(scan_aliases, key=len, reverse=True)
        self._scan_re = re.compile(
            r"(?<![\w+#.])(" + "|".join(re.escape(a) for a in alternatives) + r")(?![\w+#])"
        )

        self.domain_index: dict[str, str] = {}
        self.domain_by_category: dict[str, str] = {}
        for domain in self.domains:
            label = domain["label"]
            for alias in [domain["name"], label, *domain.get("aliases", [])]:
                self.domain_index.setdefault(normalize(alias), label)
            for category in domain.get("categories", []):
                self.domain_by_category[category] = label

    @property
    def size(self) -> int:
        return len(self.skills)

    def domain_labels(self) -> list[str]:
        return [d["label"] for d in self.domains]

    # --- Compétences -----------------------------------------------------

    def _lookup(self, term: str) -> str | None:
        key = normalize(term)
        if key in self.index:
            return self.index[key]
        stripped = key.strip(_EDGE_CHARS)
        return self.index.get(stripped)

    def _analyze_term(self, term: str) -> tuple[list[str], list[str]]:
        """Découpe un terme libre en (compétences connues, fragments inconnus).

        Rien n'est perdu : chaque fragment est soit reconnu, soit renvoyé comme inconnu,
        sauf les mots sans contenu (« avancé », « notions de »…).
        """
        found = self._lookup(term)
        if found:
            return [found], []

        skills: list[str] = []
        unknown: list[str] = []

        # Le contenu entre parenthèses précise souvent le terme principal :
        # « Spring (Boot, MVC) », « Python (avancé) ». On n'en garde que les compétences connues,
        # placées après le terme principal.
        inner_skills: list[str] = []
        for inner in _PARENS_RE.findall(term):
            for part in _LIST_SPLIT_RE.split(inner):
                for sub in [part, *_SLASH_SPLIT_RE.split(part)]:
                    hit = self._lookup(sub) if sub.strip() else None
                    if hit:
                        inner_skills.append(hit)
                        break
                else:
                    inner_skills += self.scan(part)
        outer = _PARENS_RE.sub(" ", term)

        for part in _LIST_SPLIT_RE.split(outer):
            if not part or not part.strip(_EDGE_CHARS):
                continue
            hit = self._lookup(part)
            if hit:
                skills.append(hit)
                continue
            pieces = [p for p in _SLASH_SPLIT_RE.split(part) if p.strip(_EDGE_CHARS)]
            for piece in pieces if len(pieces) > 1 else [part]:
                hit = self._lookup(piece)
                if hit:
                    skills.append(hit)
                    continue
                names, leftover = self._scan_fragment(piece)
                skills += names
                if leftover:
                    unknown.append(re.sub(r"\s+", " ", piece).strip(_EDGE_CHARS))

        return list(dict.fromkeys(skills + inner_skills)), unknown

    def _scan_fragment(self, fragment: str) -> tuple[list[str], bool]:
        """Compétences connues contenues dans un fragment, et s'il reste des mots significatifs."""
        key = normalize(fragment)
        names = []
        remaining = key
        for match in self._scan_re.finditer(key):
            names.append(self._scan_map[match.group(1)])
            remaining = remaining.replace(match.group(1), " ", 1)
        leftover = [
            w for w in _WORD_RE.findall(remaining)
            if w.strip(".") and w.strip(".") not in _FILLER_WORDS and not w.isdigit()
        ]
        return names, bool(leftover)

    def resolve(self, term: str) -> list[str]:
        """Nom(s) canonique(s) reconnus dans un terme libre ([] si aucun)."""
        if not term or not str(term).strip():
            return []
        return self._analyze_term(str(term))[0]

    def normalize_skills(self, terms) -> tuple[list[str], list[str]]:
        """Sépare des termes libres en (compétences canoniques, termes inconnus)."""
        skills: list[str] = []
        unknown: list[str] = []
        seen_unknown: set[str] = set()

        for term in terms or []:
            if not isinstance(term, str) or not term.strip():
                continue
            names, fragments = self._analyze_term(term)
            for name in names:
                if name not in skills:
                    skills.append(name)
            for fragment in fragments:
                key = normalize(fragment)
                if (
                    fragment
                    and key not in seen_unknown
                    and len(fragment) <= MAX_UNKNOWN_LENGTH
                    and len(unknown) < MAX_UNKNOWN
                ):
                    seen_unknown.add(key)
                    unknown.append(fragment)

        return skills, unknown

    def scan(self, text: str) -> list[str]:
        """Compétences repérées dans un texte libre, dans l'ordre d'apparition."""
        found: list[str] = []
        for match in self._scan_re.finditer(normalize(text)):
            name = self._scan_map[match.group(1)]
            if name not in found:
                found.append(name)
        return found

    # --- Domaines --------------------------------------------------------

    def resolve_domain(self, value) -> str | None:
        if not value or not isinstance(value, str):
            return None
        key = normalize(value)
        return self.domain_index.get(key) or self.domain_index.get(key.strip(_EDGE_CHARS))

    def infer_domain(self, skills: list[str]) -> str | None:
        """Domaine le plus représenté parmi les catégories des compétences."""
        counts = Counter(
            self.domain_by_category[self.categories[s]]
            for s in skills
            if self.categories.get(s) in self.domain_by_category
        )
        if not counts:
            return None
        return counts.most_common(1)[0][0]


def load_dictionary(path: Path) -> SkillDictionary:
    with open(path, encoding="utf-8") as fh:
        return SkillDictionary(json.load(fh))


@lru_cache(maxsize=1)
def get_dictionary() -> SkillDictionary:
    return load_dictionary(settings.skills_path)
