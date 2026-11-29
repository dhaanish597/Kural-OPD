from __future__ import annotations

from typing import Any, Literal

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    sarvam_api_key: str = ""
    sarvam_stt_model: str = "saaras:v4"
    sarvam_stt_mode: str = "codemix"
    sarvam_tts_model: str = "bulbul:v3"
    sarvam_tts_speaker_ta: str = "priya"
    sarvam_tts_speaker_en: str = "priya"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-20b"
    groq_reasoning_effort: Literal["low", "medium", "high"] = "low"
    llm_primary: Literal["groq", "gemini"] = "groq"

    database_url: str = "postgresql+psycopg://kural:kural@db:5432/kural"
    staff_pin: str = ""
    public_base_url: str = "http://localhost:3000"
    api_internal_url: str = "http://api:8000"
    daily_turn_limit: int = 400
    daily_session_limit: int = 300
    daily_provider_call_limit: int = 2500
    seed_demo: int = 0

    @model_validator(mode="before")
    @classmethod
    def _drop_empty_env_strings(cls, values: Any) -> Any:
        if not isinstance(values, dict):
            return values
        return {
            key: val
            for key, val in values.items()
            if not (isinstance(val, str) and val.strip() == "")
        }

    @field_validator("database_url", mode="after")
    @classmethod
    def _normalize_database_url(cls, value: str) -> str:
        if value.startswith("postgresql://"):
            return value.replace("postgresql://", "postgresql+psycopg://", 1)
        if value.startswith("postgres://"):
            return value.replace("postgres://", "postgresql+psycopg://", 1)
        return value

    def providers_status(self) -> dict[str, bool | Literal["gemini", "groq"] | None]:
        order: list[Literal["gemini", "groq"]] = (
            ["groq", "gemini"] if self.llm_primary == "groq" else ["gemini", "groq"]
        )
        keys = {"groq": self.groq_api_key, "gemini": self.gemini_api_key}
        llm: Literal["gemini", "groq"] | None = next((p for p in order if keys[p]), None)
        return {
            "stt": bool(self.sarvam_api_key),
            "tts": bool(self.sarvam_api_key),
            "llm": llm,
        }
