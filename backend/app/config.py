"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Typed configuration settings for the RAG backend."""

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    embedding_model: str = "all-MiniLM-L6-v2"
    chunk_size: int = 900
    chunk_overlap: int = 180
    max_file_size_mb: int = 15
    allowed_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000"
    chroma_db_dir: str = str(BASE_DIR / "chroma_db")
    uploads_dir: str = str(BASE_DIR / "uploads")
    chroma_collection_name: str = "college_syllabi"

    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins(self) -> List[str]:
        origins = [o.strip() for o in self.allowed_origins.split(",") if o.strip()]
        return origins or ["http://localhost:5173", "http://127.0.0.1:5173"]

    @property
    def max_file_size_bytes(self) -> int:
        return self.max_file_size_mb * 1024 * 1024

    @property
    def has_valid_gemini_key(self) -> bool:
        key = (self.gemini_api_key or "").strip()
        return bool(key and key != "your_api_key_here")


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
