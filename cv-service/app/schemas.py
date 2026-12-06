"""Formats d'entrée et de sortie de l'API."""

from typing import Literal

from pydantic import BaseModel, Field


class AnalyzeResponse(BaseModel):
    source: Literal["llm", "dictionary"]
    skills: list[str] = Field(description="Noms canoniques de shared/skills.json")
    unknown_skills: list[str] = Field(description="Compétences proposées par le LLM mais absentes du dictionnaire")
    domain: str | None = Field(description="Libellé de domaine de shared/skills.json (ex. « Web »)")
    education: str | None
    city: str | None
    model: str | None = Field(description="Modèle Groq utilisé, null si source = dictionary")
    warning: str | None = Field(description="Raison du repli sur le dictionnaire, le cas échéant")
    processing_ms: int
    text_length: int
    truncated_for_llm: bool
    text: str = Field(description="Texte extrait du PDF, à conserver pour /summarize")


class SummarizeRequest(BaseModel):
    cv_text: str = Field(min_length=50, max_length=30000)
    offer_description: str = Field(min_length=10, max_length=10000)
    offer_skills: list[str] = Field(default_factory=list, max_length=50)


class SummarizeResponse(BaseModel):
    points_forts: list[str] = Field(description="Rédigés par le LLM, filtrés : aucune compétence manquante")
    manques: list[str] = Field(description="Identique à manquantes (calcul déterministe, sans LLM)")
    acquises: list[str] = Field(description="Compétences de l'offre présentes dans le CV")
    manquantes: list[str] = Field(description="Compétences de l'offre absentes du CV")
    resume: str
    model: str
    processing_ms: int


class HealthResponse(BaseModel):
    status: Literal["ok"]
    llm_configured: bool
    model: str
    skills_count: int
