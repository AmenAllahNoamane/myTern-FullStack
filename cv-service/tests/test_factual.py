"""US32 : le résumé ne doit affirmer aucune action ou expérience absente du CV."""

from fastapi.testclient import TestClient

from app import llm
from app.main import app
from app.matching import keep_factual, split_sentences, unsupported_claims

client = TestClient(app)

CV = (
    "Amina Ben Salah. Licence informatique. Compétences : React, Node.js, MongoDB, Docker. "
    "Projet : application web de gestion de stages avec Express et JWT."
)
OFFER = "Stage développeur web React Node.js, déploiement Docker et Kubernetes."


def test_action_absent_from_cv_is_detected():
    assert "déployer" in unsupported_claims("Elle a déployé son application avec Docker.", CV)
    assert "concevoir" in unsupported_claims("A conçu l'architecture.", CV)
    assert "niveau d'expérience" in unsupported_claims("Solide expérience Docker.", CV)


def test_action_written_in_cv_is_allowed():
    cv = CV + " Déploiement de l'application sur Docker. Conception de l'API REST."
    assert unsupported_claims("A déployé son application avec Docker.", cv) == []
    assert unsupported_claims("A conçu une API REST.", cv) == []


def test_plain_rephrasing_is_kept():
    kept, removed = keep_factual(
        ["Le CV mentionne React et Node.js.", "Projet de gestion de stages avec Express et JWT."], CV
    )
    assert removed == []
    assert len(kept) == 2


def test_split_sentences():
    assert split_sentences("Un. Deux ! Trois ?") == ["Un.", "Deux !", "Trois ?"]


def test_summarize_removes_invented_actions(monkeypatch):
    monkeypatch.setattr(
        llm,
        "summarize_candidate",
        lambda cv, offer, acquises, manquantes: llm.CandidateSummary(
            points_forts=[
                "Le CV mentionne React et Node.js.",
                "Elle possède une solide expérience Docker, ayant déployé son application.",
                "Projet de gestion de stages avec Express et JWT.",
            ],
            resume="Profil web adapté à l'offre. Elle a déployé plusieurs applications en production.",
        ),
    )
    body = client.post(
        "/summarize",
        json={"cv_text": CV, "offer_description": OFFER, "offer_skills": ["React", "Node.js", "Docker", "Kubernetes"]},
    ).json()

    assert body["points_forts"] == [
        "Le CV mentionne React et Node.js.",
        "Projet de gestion de stages avec Express et JWT.",
    ]
    assert body["resume"] == "Profil web adapté à l'offre."
    assert body["manques"] == ["Kubernetes"]


def test_summarize_factual_resume_when_all_sentences_removed(monkeypatch):
    monkeypatch.setattr(
        llm,
        "summarize_candidate",
        lambda cv, offer, acquises, manquantes: llm.CandidateSummary(
            points_forts=["A dirigé une équipe de cinq développeurs."],
            resume="A conçu et déployé une plateforme complète.",
        ),
    )
    body = client.post(
        "/summarize",
        json={"cv_text": CV, "offer_description": OFFER, "offer_skills": ["React", "Kubernetes"]},
    ).json()

    assert body["points_forts"] == ["Compétences demandées présentes dans le CV : React."]
    assert body["resume"] == "Le CV mentionne 1 compétence(s) demandée(s) : React. À acquérir pour cette offre : Kubernetes."


def test_usage_and_experience_claims():
    assert "utiliser pour" in unsupported_claims("A utilisé Docker pour la conteneurisation.", CV)
    assert "appliquer" in unsupported_claims("A déjà appliqué ces technologies.", CV)
    # « expérience » est accepté quand le CV décrit un projet ou un stage.
    assert "expérience" not in unsupported_claims("Expérience de projet web.", CV)
    assert "expérience" in unsupported_claims("Expérience en Blockchain.", "Compétences : Blockchain.")


class _FakeCompletions:
    def __init__(self, errors):
        self.errors = list(errors)
        self.calls = 0

    def create(self, **kwargs):
        import httpx
        from groq import APIStatusError

        self.calls += 1
        if self.errors:
            status = self.errors.pop(0)
            request = httpx.Request("POST", "https://api.groq.com")
            raise APIStatusError("erreur", response=httpx.Response(status, request=request), body=None)

        class Message:
            content = '{"points_forts": ["Le CV mentionne React."], "resume": "Profil web."}'

        class Choice:
            message = Message()

        class Response:
            choices = [Choice()]

        return Response()


def _fake_client(monkeypatch, errors):
    from app.config import settings

    completions = _FakeCompletions(errors)

    class Client:
        class chat:  # noqa: N801
            pass

    Client.chat.completions = completions
    monkeypatch.setattr(settings, "groq_api_key", "cle-de-test")
    monkeypatch.setattr(llm, "_client", lambda *args: Client)
    return completions


def test_groq_400_is_retried_once(monkeypatch):
    completions = _fake_client(monkeypatch, [400])
    summary = llm.summarize_candidate(CV, OFFER, ["React"], [])
    assert completions.calls == 2
    assert summary.resume == "Profil web."


def test_groq_500_is_not_retried(monkeypatch):
    import pytest

    completions = _fake_client(monkeypatch, [500])
    with pytest.raises(llm.LLMError):
        llm.summarize_candidate(CV, OFFER, ["React"], [])
    assert completions.calls == 1
