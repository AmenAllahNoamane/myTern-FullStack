import pytest
from fastapi.testclient import TestClient

from app import llm, main
from app.config import settings
from tests.pdf_factory import COLUMN_CV_LINES, SAMPLE_CV_LINES, make_pdf

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def no_groq_key(monkeypatch):
    """Aucun test n'appelle le vrai Groq."""
    monkeypatch.setattr(settings, "groq_api_key", "")


def post_pdf(data: bytes, name: str = "cv.pdf"):
    return client.post("/analyze", files={"file": (name, data, "application/pdf")})


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["llm_configured"] is False
    assert body["model"] == settings.groq_model
    assert body["skills_count"] > 70


def test_analyze_rejects_non_pdf():
    response = post_pdf(b"Bonjour, ceci n'est pas un PDF", "cv.txt")
    assert response.status_code == 400


def test_analyze_rejects_corrupt_pdf():
    response = post_pdf(b"%PDF-1.4 contenu casse")
    assert response.status_code == 400


def test_analyze_rejects_scanned_pdf():
    response = post_pdf(make_pdf(["Scan"]))
    assert response.status_code == 422
    assert "scanné" in response.json()["detail"]


def test_analyze_rejects_too_large(monkeypatch):
    monkeypatch.setattr(settings, "max_pdf_size", 100)
    response = post_pdf(make_pdf(SAMPLE_CV_LINES))
    assert response.status_code == 413


def test_analyze_dictionary_fallback_without_key():
    response = post_pdf(make_pdf(SAMPLE_CV_LINES))
    assert response.status_code == 200
    body = response.json()
    assert body["source"] == "dictionary"
    assert body["model"] is None
    assert "GROQ_API_KEY" in body["warning"]
    for skill in ["javascript", "python", "c++", "sql", "react", "node.js", "express", "html", "css",
                  "rest api", "git", "docker", "figma", "postman", "mongodb", "tests", "jest", "scrum"]:
        assert skill in body["skills"], skill
    assert "vue.js" not in body["skills"]
    assert body["domain"] == "Web"
    assert body["city"] == "Sousse"
    assert body["education"].startswith("Licence en informatique")
    assert body["unknown_skills"] == []
    assert "Sousse" in body["text"]


def test_analyze_llm_path_is_normalized(monkeypatch):
    def fake_extract(text, domains):
        assert len(text) <= settings.llm_max_chars
        return llm.CvExtraction(
            skills=["NodeJS", "react.js", "Réseaux", "Blockchain", "HTML/CSS"],
            domain="développement web",
            education="Licence en informatique, ISET Sousse",
            city="sousse",
        )

    monkeypatch.setattr(llm, "extract_cv", fake_extract)
    body = post_pdf(make_pdf(SAMPLE_CV_LINES)).json()
    assert body["source"] == "llm"
    assert body["model"] == settings.groq_model
    assert body["warning"] is None
    assert body["skills"][:5] == ["node.js", "react", "reseaux", "html", "css"]
    assert "docker" in body["skills"]  # complété par le dictionnaire
    assert body["unknown_skills"] == ["Blockchain"]
    assert body["domain"] == "Web"
    assert body["city"] == "Sousse"


COLUMN_SKILLS = [
    "typescript", "angular", "vue.js", "prisma", "jwt", "github", "spring boot",
    "thymeleaf", "mvc", "ocr", "rest api", "docker",
]


def test_column_cv_dictionary_mode():
    body = post_pdf(make_pdf(COLUMN_CV_LINES)).json()
    assert body["source"] == "dictionary"
    for skill in COLUMN_SKILLS:
        assert skill in body["skills"], skill
    assert "Cycle ingénieur en informatique - ENIT" in body["education"]
    assert body["city"] == "Ariana"


def test_column_cv_llm_mode_masks_contacts_and_keeps_skills(monkeypatch):
    sent = {}

    def fake_extract(text, domains):
        sent["text"] = text
        return llm.CvExtraction(
            skills=[
                "TypeScript", "Angular", "Vue.js", "Prisma", "JWT", "GitHub",
                "Spring Boot (Thymeleaf, MVC)", "OCR avec Tesseract", "Svelte", "API REST",
                "architecture MVC", "Docker",
            ],
            domain="Web",
            education="Cycle ingénieur en informatique, ENIT (2024 - présent)",
            city="Ariana",
        )

    monkeypatch.setattr(llm, "extract_cv", fake_extract)
    body = post_pdf(make_pdf(COLUMN_CV_LINES)).json()

    # Texte envoyé au LLM : coordonnées masquées, dates conservées.
    llm_text = sent["text"]
    for secret in ["candidat@example.com", "000 000", "linkedin.com", "github.com"]:
        assert secret not in llm_text
    for token in ["[EMAIL]", "[TELEPHONE]", "[LIEN]"]:
        assert token in llm_text
    assert "2024 - présent" in llm_text and "2021 - 2024" in llm_text
    assert "GitHub" in llm_text  # la compétence citée reste visible

    # Texte renvoyé au backend : intact.
    assert "candidat@example.com" in body["text"]
    assert "+216 00 000 000" in body["text"]

    assert body["source"] == "llm"
    for skill in COLUMN_SKILLS:
        assert skill in body["skills"], skill
    assert body["unknown_skills"] == ["Svelte"]
    # « AWS » n'apparaît que dans l'intitulé d'une certification.
    assert "aws" not in body["skills"]
    assert body["education"].startswith("Cycle ingénieur")


def test_profile_link_alone_is_not_a_skill():
    lines = SAMPLE_CV_LINES[:-3] + ["Projets sur github.com/exemple-candidat et linkedin.com/in/exemple-candidat"]
    body = post_pdf(make_pdf(lines)).json()
    assert "github" not in body["skills"]


def test_summarize_masks_contacts(monkeypatch):
    sent = {}

    def fake_summary(cv, offer, acquises, manquantes):
        sent["cv"] = cv
        return llm.CandidateSummary(points_forts=["React"], resume="Profil web.")

    monkeypatch.setattr(llm, "summarize_candidate", fake_summary)
    payload = dict(SUMMARY_PAYLOAD, cv_text=SUMMARY_PAYLOAD["cv_text"] + " sarra@example.com 00 000 000")
    assert client.post("/summarize", json=payload).status_code == 200
    assert "sarra@example.com" not in sent["cv"] and "[EMAIL]" in sent["cv"]
    assert "[TELEPHONE]" in sent["cv"]


def test_analyze_falls_back_on_llm_timeout(monkeypatch):
    def timeout(*args, **kwargs):
        raise llm.LLMTimeoutError("Groq n'a pas répondu en 20 s.")

    monkeypatch.setattr(llm, "extract_cv", timeout)
    body = post_pdf(make_pdf(SAMPLE_CV_LINES)).json()
    assert body["source"] == "dictionary"
    assert "20 s" in body["warning"]


SUMMARY_PAYLOAD = {
    "cv_text": " ".join(SAMPLE_CV_LINES),
    "offer_description": "Stage PFE développeur full stack React / Node.js avec déploiement Docker.",
    "offer_skills": ["React", "Node.js", "Docker", "Kubernetes"],
}


def test_summarize_without_key_returns_503():
    response = client.post("/summarize", json=SUMMARY_PAYLOAD)
    assert response.status_code == 503
    assert "GROQ_API_KEY" in response.json()["detail"]


def test_summarize_timeout_returns_504(monkeypatch):
    def timeout(*args, **kwargs):
        raise llm.LLMTimeoutError("Groq n'a pas répondu en 20 s.")

    monkeypatch.setattr(llm, "summarize_candidate", timeout)
    response = client.post("/summarize", json=SUMMARY_PAYLOAD)
    assert response.status_code == 504


def test_summarize_ok(monkeypatch):
    monkeypatch.setattr(
        llm,
        "summarize_candidate",
        lambda cv, offer, acquises, manquantes: llm.CandidateSummary(
            points_forts=["Maîtrise React et Node.js", " "], resume="Bon profil web."
        ),
    )
    response = client.post("/summarize", json=SUMMARY_PAYLOAD)
    assert response.status_code == 200
    body = response.json()
    assert body["points_forts"] == [
        "Maîtrise React et Node.js",
        "Compétences demandées présentes dans le CV : React, Node.js, Docker.",
    ]
    assert body["acquises"] == ["React", "Node.js", "Docker"]
    assert body["manquantes"] == ["Kubernetes"]
    assert body["manques"] == ["Kubernetes"]


# Exemple réel où le LLM inventait TypeScript et Docker comme points forts.
HALLUCINATION_CV = (
    "Élève ingénieur en génie logiciel. Stage PFE : application web React.js, Node.js/Express et "
    "PostgreSQL avec Prisma. Microservice Python/FastAPI d'analyse de documents (pdfplumber, LLM). "
    "Sécurité : JWT, bcrypt, RBAC. Stage backend Node.js, Express.js et MongoDB. Projets : Spring Boot, "
    "MySQL. Méthode Agile/Scrum. Langues : arabe, français B2, anglais courant."
)
HALLUCINATION_OFFER = (
    "Stage développeur full-stack de 3 mois à Tunis. Missions : développer une plateforme web en React "
    "et Node.js, concevoir une API REST, déployer avec Docker sur le cloud. Prérequis : React, Node.js, "
    "MongoDB, TypeScript, Docker, notions de CI/CD."
)
HALLUCINATED_OUTPUT = llm.CandidateSummary(
    points_forts=[
        "Expérience pratique avec React.js et Node.js/Express",
        "Connaissance de MongoDB via un stage backend",
        "Utilisation de TypeScript dans le projet PFE",
        "Compétences en déploiement Docker et CI/CD implicites",
        "Maîtrise de la sécurité API (JWT, bcrypt, RBAC)",
    ],
    resume="Profil full-stack React / Node.js.",
)


@pytest.mark.parametrize(
    ("offer_skills", "manquantes"),
    [
        (["react", "node.js", "mongodb", "typescript", "docker", "ci/cd"], ["TypeScript", "Docker", "CI/CD"]),
        # Sans offer_skills : extraites de la description (API REST incluse).
        ([], ["API REST", "Docker", "TypeScript", "CI/CD"]),
    ],
)
def test_summarize_never_credits_missing_skills(monkeypatch, offer_skills, manquantes):
    received = {}

    def fake_summary(cv, offer, acquises, missing):
        received.update(acquises=acquises, manquantes=missing)
        return HALLUCINATED_OUTPUT

    monkeypatch.setattr(llm, "summarize_candidate", fake_summary)
    payload = {"cv_text": HALLUCINATION_CV, "offer_description": HALLUCINATION_OFFER}
    if offer_skills:
        payload["offer_skills"] = offer_skills
    body = client.post("/summarize", json=payload).json()

    # Le LLM reçoit la comparaison déterministe.
    assert received == {"acquises": ["React", "Node.js", "MongoDB"], "manquantes": manquantes}
    assert body["acquises"] == ["React", "Node.js", "MongoDB"]
    assert body["manquantes"] == manquantes
    assert body["manques"] == manquantes  # sans passer par le LLM
    assert not set(body["acquises"]) & set(body["manquantes"])

    # Les points forts qui citent TypeScript, Docker ou CI/CD sont retirés.
    assert body["points_forts"] == [
        "Expérience pratique avec React.js et Node.js/Express",
        "Connaissance de MongoDB via un stage backend",
        "Maîtrise de la sécurité API (JWT, bcrypt, RBAC)",
    ]
    for point in body["points_forts"]:
        for skill in ["TypeScript", "Docker", "CI/CD"]:
            assert skill.lower() not in point.lower()


def test_summarize_unknown_offer_skill_is_checked_in_cv(monkeypatch):
    monkeypatch.setattr(
        llm,
        "summarize_candidate",
        lambda cv, offer, acquises, manquantes: llm.CandidateSummary(
            points_forts=["Expérience Kafka en production", "Stage backend Node.js"], resume="Profil backend."
        ),
    )
    payload = {
        "cv_text": HALLUCINATION_CV,
        "offer_description": "Stage backend Node.js avec Kafka et bcrypt.",
        "offer_skills": ["Node.js", "Kafka", "bcrypt"],
    }
    body = client.post("/summarize", json=payload).json()
    assert body["acquises"] == ["Node.js", "bcrypt"]
    assert body["manquantes"] == ["Kafka"]
    assert body["points_forts"] == [
        "Stage backend Node.js",
        "Compétences demandées présentes dans le CV : Node.js, bcrypt.",
    ]


def test_summarize_keeps_a_strength_when_all_are_removed(monkeypatch):
    monkeypatch.setattr(
        llm,
        "summarize_candidate",
        lambda cv, offer, acquises, manquantes: llm.CandidateSummary(
            points_forts=["Maîtrise de TypeScript"], resume="Profil web."
        ),
    )
    payload = {"cv_text": HALLUCINATION_CV, "offer_description": HALLUCINATION_OFFER}
    body = client.post("/summarize", json=payload).json()
    assert body["points_forts"] == [
        "Compétences demandées présentes dans le CV : React, Node.js, MongoDB."
    ]


def test_summarize_validates_input():
    response = client.post("/summarize", json={"cv_text": "court", "offer_description": "x"})
    assert response.status_code == 422
