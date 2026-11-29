"""Faster LLM path: Groq first with low reasoning effort, and no same-provider retry on HTTP 429."""

from __future__ import annotations

import json

import respx
from httpx import Response
from pydantic import BaseModel

from app.config import Settings
from app.providers.base import ProviderError, ProviderRateLimited, build_providers
from app.providers.fakes import FakeLLM
from app.providers.llm_groq import GROQ_CHAT_URL, GroqLLM
from app.providers.llm_router import LLMRouter


class _Any(BaseModel):
    pass


class RateLimitedLLM(FakeLLM):
    async def json(self, system: str, user: str, schema: type[BaseModel]):
        self.calls += 1
        raise ProviderRateLimited("429")


async def test_rate_limited_primary_goes_straight_to_fallback() -> None:
    primary = RateLimitedLLM(provider_name="groq")
    fallback = FakeLLM(result={"ok": 1}, provider_name="gemini")
    data, _, used = await LLMRouter(primary=primary, fallback=fallback).json("s", "u", _Any)
    assert data == {"ok": 1} and used == "gemini"
    assert primary.calls == 1


def test_groq_is_primary_by_default(clean_env: None) -> None:
    llm = build_providers(Settings(_env_file=None, gemini_api_key="g", groq_api_key="q")).llm
    assert llm.primary.provider_name == "groq"
    assert llm.fallback.provider_name == "gemini"


def test_gemini_can_be_made_primary(clean_env: None) -> None:
    cfg = Settings(_env_file=None, gemini_api_key="g", groq_api_key="q", llm_primary="gemini")
    llm = build_providers(cfg).llm
    assert llm.primary.provider_name == "gemini"
    assert llm.fallback.provider_name == "groq"


@respx.mock
async def test_groq_sends_low_reasoning_effort() -> None:
    body = {"choices": [{"message": {"content": json.dumps({"ok": True})}}]}
    route = respx.post(GROQ_CHAT_URL).mock(return_value=Response(200, json=body))
    await GroqLLM(api_key="q", reasoning_effort="low").json("s", "u", _Any)
    assert json.loads(route.calls[0].request.content)["reasoning_effort"] == "low"


@respx.mock
async def test_groq_429_raises_rate_limited() -> None:
    respx.post(GROQ_CHAT_URL).mock(return_value=Response(429, json={}))
    try:
        await GroqLLM(api_key="q").json("s", "u", _Any)
    except ProviderRateLimited:
        return
    except ProviderError as exc:
        raise AssertionError(f"expected ProviderRateLimited, got {exc!r}") from exc
    raise AssertionError("no error raised")


def test_health_label_names_the_provider_actually_tried_first() -> None:
    both = {"gemini_api_key": "g", "groq_api_key": "q"}
    assert Settings(_env_file=None, **both).providers_status()["llm"] == "groq"
    assert Settings(_env_file=None, llm_primary="gemini", **both).providers_status()["llm"] == "gemini"
    assert Settings(_env_file=None, gemini_api_key="g").providers_status()["llm"] == "gemini"
