"""Configuration lue depuis cv-service/.env (et les variables d'environnement)."""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

SERVICE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = SERVICE_DIR.parent

load_dotenv(SERVICE_DIR / ".env")

DEFAULT_MODEL = "openai/gpt-oss-20b"
# Valeur d'exemple de .env.example : considérée comme « pas de clé ».
PLACEHOLDER_KEYS = {"", "your_groq_api_key", "changeme"}


def _int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, default))
    except ValueError:
        return default


def _float(name: str, default: float) -> float:
    try:
        return float(os.getenv(name, default))
    except ValueError:
        return default


@dataclass
class Settings:
    groq_api_key: str
    groq_model: str
    groq_timeout: float
    llm_max_chars: int
    max_pdf_size: int
    max_pdf_pages: int
    min_text_chars: int
    max_returned_text: int
    skills_path: Path

    @property
    def llm_configured(self) -> bool:
        return self.groq_api_key.strip() not in PLACEHOLDER_KEYS


def load_settings() -> Settings:
    skills_path = os.getenv("SKILLS_PATH")
    return Settings(
        groq_api_key=os.getenv("GROQ_API_KEY", ""),
        groq_model=os.getenv("GROQ_MODEL", "").strip() or DEFAULT_MODEL,
        groq_timeout=_float("GROQ_TIMEOUT", 20.0),
        llm_max_chars=_int("LLM_MAX_CHARS", 6000),
        max_pdf_size=_int("MAX_PDF_SIZE", 5 * 1024 * 1024),
        max_pdf_pages=_int("MAX_PDF_PAGES", 10),
        min_text_chars=_int("MIN_TEXT_CHARS", 50),
        max_returned_text=_int("MAX_RETURNED_TEXT", 20000),
        skills_path=Path(skills_path) if skills_path else REPO_ROOT / "shared" / "skills.json",
    )


settings = load_settings()
