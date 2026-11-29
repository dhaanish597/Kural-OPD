from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app

SETTING_ENV_VARS = [
    "SARVAM_API_KEY",
    "SARVAM_STT_MODEL",
    "SARVAM_STT_MODE",
    "SARVAM_TTS_MODEL",
    "SARVAM_TTS_SPEAKER_TA",
    "SARVAM_TTS_SPEAKER_EN",
    "GEMINI_API_KEY",
    "GEMINI_MODEL",
    "GROQ_API_KEY",
    "GROQ_MODEL",
    "GROQ_REASONING_EFFORT",
    "LLM_PRIMARY",
    "DATABASE_URL",
    "STAFF_PIN",
    "PUBLIC_BASE_URL",
    "API_INTERNAL_URL",
    "DAILY_TURN_LIMIT",
    "DAILY_SESSION_LIMIT",
    "DAILY_PROVIDER_CALL_LIMIT",
    "SEED_DEMO",
]


@pytest.fixture
def clean_env(monkeypatch: pytest.MonkeyPatch) -> None:
    """Remove all app settings from the environment so tests never read host or .env values."""
    for name in SETTING_ENV_VARS:
        monkeypatch.delenv(name, raising=False)


@pytest.fixture
def client_no_keys(clean_env: None) -> TestClient:
    """FastAPI TestClient booted with no provider keys and no .env file."""
    settings = Settings(_env_file=None)
    app = create_app(settings=settings, check_db_fn=lambda _: False)
    return TestClient(app)
