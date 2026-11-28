from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

REPO_ROOT = Path(__file__).resolve().parents[2]


def test_health_without_keys(client_no_keys: TestClient) -> None:
    response = client_no_keys.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["db"] is False
    assert body["providers"] == {"stt": False, "tts": False, "llm": None}


def test_health_reports_db_and_providers_when_set(clean_env: None) -> None:
    settings = Settings(
        _env_file=None,
        sarvam_api_key="test-sarvam",
        groq_api_key="test-groq",
    )
    client = TestClient(create_app(settings=settings, check_db_fn=lambda _: True))
    body = client.get("/api/health").json()
    assert body["status"] == "ok"
    assert body["db"] is True
    assert body["providers"] == {"stt": True, "tts": True, "llm": "groq"}


def test_env_example_lists_every_setting() -> None:
    names = set(Settings.model_fields.keys())
    text = (REPO_ROOT / ".env.example").read_text(encoding="utf-8")
    for name in names:
        assert f"{name.upper()}=" in text, f"Missing {name.upper()}= in .env.example"


def test_empty_env_strings_fall_back_to_defaults(
    clean_env: None, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("GEMINI_MODEL", "")
    monkeypatch.setenv("GROQ_MODEL", "   ")
    monkeypatch.setenv("SARVAM_STT_MODEL", "")
    monkeypatch.setenv("DAILY_TURN_LIMIT", "")
    monkeypatch.setenv("SEED_DEMO", "")
    monkeypatch.setenv("DATABASE_URL", "")

    settings = Settings(_env_file=None)
    assert settings.gemini_model == "gemini-3.5-flash-lite"
    assert settings.groq_model == "openai/gpt-oss-20b"
    assert settings.sarvam_stt_model == "saaras:v4"
    assert settings.daily_turn_limit == 400
    assert settings.seed_demo == 0
    assert settings.database_url.startswith("postgresql+psycopg://")


def test_postgresql_url_normalized_to_psycopg(clean_env: None) -> None:
    settings = Settings(
        _env_file=None,
        database_url="postgresql://user:pass@db.example.invalid/kural",
    )
    assert settings.database_url.startswith("postgresql+psycopg://")
