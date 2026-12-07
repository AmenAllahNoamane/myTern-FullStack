import pytest

from app.fallback import find_city, find_education, resolve_city
from app.skills import get_dictionary, normalize

# Compétences présentes dans les offres de démonstration (frontend/src/api/mock/seed.js).
SEED_SKILLS = [
    "React", "JavaScript", "Git", "Python", "SQL", "Power BI", "Flutter", "Dart",
    "Linux", "Réseaux", "Docker", "Figma", "UI Design", "HTML", "CSS",
    "Machine Learning", "Node.js", "MongoDB", "Tests", "Selenium",
]


@pytest.fixture(scope="module")
def d():
    return get_dictionary()


def test_normalize_ignores_case_accents_and_spaces():
    assert normalize("  RÉSEAUX   Informatiques ") == "reseaux informatiques"
    assert normalize("Scikit-Learn") == "scikit learn"


@pytest.mark.parametrize("term", ["Node.js", "nodejs", "node", "NODE.JS", "Node JS"])
def test_node_variants(d, term):
    assert d.resolve(term) == ["node.js"]


@pytest.mark.parametrize("term", ["Réseaux", "reseaux", "RESEAUX", "réseau", "Networking"])
def test_accents_and_synonyms(d, term):
    assert d.resolve(term) == ["reseaux"]


def test_symbols_are_kept(d):
    assert d.resolve("C++") == ["c++"]
    assert d.resolve("C#") == ["c#"]
    assert d.resolve("CI/CD") == ["ci/cd"]
    assert d.resolve(".NET") == ["asp.net"]


@pytest.mark.parametrize("skill", SEED_SKILLS)
def test_seed_skills_are_known(d, skill):
    assert d.resolve(skill), f"{skill} manque dans shared/skills.json"


def test_dictionary_is_consistent(d):
    assert d.conflicts == []
    assert 75 <= d.size <= 110
    names = [s["name"] for s in d.skills]
    assert len(names) == len(set(names))
    # Le nom canonique doit être sa propre forme normalisée (sauf ponctuation conservée).
    for name in names:
        assert d.resolve(name) == [name]


def test_normalize_skills_splits_and_keeps_unknown(d):
    skills, unknown = d.normalize_skills(
        ["HTML/CSS", "Python (avancé)", "Docker et Kubernetes", "C++/Java", "Blockchain", "blockchain", "  "]
    )
    assert skills == ["html", "css", "python", "docker", "kubernetes", "c++", "java"]
    assert unknown == ["Blockchain"]


@pytest.mark.parametrize(
    ("term", "expected"),
    [
        ("Prisma", "prisma"),
        ("Thymeleaf", "thymeleaf"),
        ("OCR", "ocr"),
        ("Tesseract", "ocr"),
        ("JWT", "jwt"),
        ("JSON Web Token", "jwt"),
        ("MVC", "mvc"),
        ("Architecture MVC", "mvc"),
        ("GitHub", "github"),
        ("TypeScript", "typescript"),
        ("Angular", "angular"),
        ("Vue.js", "vue.js"),
        ("VueJS", "vue.js"),
    ],
)
def test_added_skills(d, term, expected):
    assert d.resolve(term) == [expected]


def test_github_is_separate_from_git(d):
    assert d.resolve("Git") == ["git"]
    assert d.resolve("GitHub") == ["github"]
    assert d.scan("Versionnement : Git et GitHub") == ["git", "github"]


@pytest.mark.parametrize(
    ("term", "skills", "unknown"),
    [
        ("Spring Boot (Thymeleaf, MVC)", ["spring boot", "thymeleaf", "mvc"], []),
        ("React/Svelte", ["react"], ["Svelte"]),
        ("Développement React", ["react"], []),
        ("React Hooks", ["react"], ["React Hooks"]),
        ("OCR avec Tesseract", ["ocr"], []),
        ("TCP/IP et DNS", ["tcp/ip"], ["DNS"]),
        ("Notions de Docker", ["docker"], []),
        ("Python (avancé)", ["python"], []),
        ("Prisma ORM", ["prisma"], []),
    ],
)
def test_compound_terms_lose_nothing(d, term, skills, unknown):
    assert d.normalize_skills([term]) == (skills, unknown)


def test_every_explicit_skill_is_kept(d):
    """Chaque compétence citée finit dans skills ou dans unknown_skills."""
    terms = [
        "TypeScript", "Angular", "Vue.js", "Prisma", "Thymeleaf", "JWT", "architecture MVC",
        "GitHub", "OCR", "Svelte", "Spring Boot (Thymeleaf, MVC)", "Nest.js", "Redux Toolkit",
        "HTML/CSS", "Docker et Kubernetes", "Blockchain", "API REST", "Socket.io",
    ]
    skills, unknown = d.normalize_skills(terms)
    unknown_keys = {normalize(u) for u in unknown}
    for term in terms:
        names, fragments = d._analyze_term(term)
        assert names or fragments, f"{term} a été perdu"
        assert all(n in skills for n in names), term
        assert all(normalize(f) in unknown_keys for f in fragments), term
    assert {"Svelte", "Nest.js", "Redux Toolkit", "Blockchain", "Socket.io"} <= set(unknown)


def test_scan_finds_skills_without_false_positives(d):
    text = (
        "Développeur Node.js et React Native. Bases : SQL, MySQL. JavaScript avancé.\n"
        "Vue d'ensemble du projet. Langages : C++, C#. Test du produit en équipe."
    )
    found = d.scan(text)
    for expected in ["node.js", "react native", "sql", "mysql", "javascript", "c++", "c#"]:
        assert expected in found
    for unexpected in ["vue.js", "react", "java", "tests", "c"]:
        assert unexpected not in found


def test_domains(d):
    assert d.resolve_domain("Développement Web") == "Web"
    assert d.resolve_domain("cybersecurity") == "Cybersécurité"
    assert d.resolve_domain("Astrophysique") is None
    assert d.infer_domain(["react", "node.js", "sql"]) == "Web"
    assert d.infer_domain(["python", "scrum"]) is None


def test_city_fallback():
    text = "Ahmed Trabelsi\nTunisie\nRésidant à Sfax\nMastère professionnel en data science - FSS"
    assert find_city(text) == "Sfax"
    assert find_education(text) == "Mastère professionnel en data science - FSS"
    assert resolve_city("ben arous") == "Ben Arous"
    assert resolve_city("Paris") == "Paris"
    assert resolve_city("  ") is None


def test_education_prefers_current_training():
    text = (
        "Baccalauréat sciences de l'informatique 2019\n"
        "Licence en informatique - FST 2019-2022\n"
        "Mastère professionnel en génie logiciel - ISI 2022 - présent\n"
    )
    assert find_education(text).startswith("Mastère professionnel en génie logiciel")


@pytest.mark.parametrize("reverse", [False, True])
def test_education_prefers_latest_end_year(reverse):
    lines = ["Master recherche en IA - FST 2023-2025", "Licence fondamentale - FSB 2020-2023"]
    text = "\n".join(reversed(lines) if reverse else lines)
    assert find_education(text) == "Master recherche en IA - FST 2023-2025"


def test_education_reads_dates_on_next_line():
    text = (
        "Licence en informatique - FST\n2021 – 2024\n"
        "Cycle ingénieur en informatique - ENIT\n2024 – aujourd'hui\n"
    )
    assert find_education(text) == "Cycle ingénieur en informatique - ENIT (2024 – aujourd'hui)"


def test_education_ignores_jobs_and_handles_no_dates():
    text = "Ingénieur stagiaire chez Vermeg 2025 - présent\nLicence en informatique 2021-2024"
    assert find_education(text) == "Licence en informatique 2021-2024"
    assert find_education("Licence en gestion\nBaccalauréat économie") == "Licence en gestion"
    assert find_education("Aucune formation ici") is None
