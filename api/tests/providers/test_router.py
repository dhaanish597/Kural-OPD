from __future__ import annotations

import pytest
import respx
from httpx import Response
from pydantic import BaseModel

from app.config import Settings
from app.providers.base import ProviderError, ProviderMissing, build_providers
from app.providers.fakes import FakeLLM
from app.providers.llm_gemini import GeminiLLM
from app.providers.llm_groq import GroqLLM
from app.providers.llm_router import LLMRouter


class DummySchema(BaseModel):
    ok: int


async def test_router_falls_back_when_primary_raises() -> None:
    router = LLMRouter(
        primary=FakeLLM(raise_times=2, provider_name="gemini"),
        fallback=FakeLLM(result={"ok": 1}, provider_name="groq"),
    )
    data, ms, provider = await router.json("sys", "user", DummySchema)
    assert data == {"ok": 1}
    assert ms >= 0
    assert provider == "groq"


async def test_router_retries_primary_once_before_fallback() -> None:
    primary = FakeLLM(raise_times=1, result={"ok": 2}, provider_name="gemini")
    fallback = FakeLLM(result={"ok": 9}, provider_name="groq")
    router = LLMRouter(primary=primary, fallback=fallback)
    data, _, provider = await router.json("sys", "user", DummySchema)
    assert data == {"ok": 2}
    assert provider == "gemini"
    assert primary.calls == 2
    assert fallback.calls == 0


async def test_router_raises_when_all_providers_fail() -> None:
    router = LLMRouter(
        primary=FakeLLM(raise_times=5, provider_name="gemini"),
        fallback=FakeLLM(raise_times=5, provider_name="groq"),
    )
    with pytest.raises(ProviderError):
        await router.json("sys", "user", DummySchema)


@respx.mock
async def test_gemini_http_429_falls_back_to_groq() -> None:
    respx.post(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"
    ).mock(return_value=Response(429, json={"error": {"message": "rate limit"}}))
    respx.post("https://api.groq.com/openai/v1/chat/completions").mock(
        return_value=Response(
            200,
            json={"choices": [{"message": {"content": '{"ok": 7}'}}]},
        )
    )
    router = LLMRouter(
        primary=GeminiLLM(api_key="test-g", model="gemini-3.5-flash-lite"),
        fallback=GroqLLM(api_key="test-q", model="openai/gpt-oss-20b"),
    )
    data, _, provider = await router.json("sys", "user", DummySchema)
    assert data == {"ok": 7}
    assert provider == "groq"


@respx.mock
async def test_groq_http_429_raises_provider_error() -> None:
    respx.post("https://api.groq.com/openai/v1/chat/completions").mock(
        return_value=Response(429, json={"error": {"message": "rate limit"}})
    )
    llm = GroqLLM(api_key="test-q", model="openai/gpt-oss-20b")
    with pytest.raises(ProviderError):
        await llm.json("sys", "user", DummySchema)


async def test_build_providers_missing_keys_raise_provider_missing(clean_env: None) -> None:
    providers = build_providers(Settings(_env_file=None))
    with pytest.raises(ProviderMissing):
        await providers.stt.transcribe(b"RIFF", [])
    with pytest.raises(ProviderMissing):
        await providers.tts.speak("வணக்கம்", "ta")
    with pytest.raises(ProviderMissing):
        await providers.llm.json("sys", "user", DummySchema)
