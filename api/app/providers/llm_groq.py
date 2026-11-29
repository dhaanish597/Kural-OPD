from __future__ import annotations

import json
import time
from typing import Any

import certifi
import httpx
from pydantic import BaseModel

from app.providers.base import ProviderError, ProviderRateLimited

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_TIMEOUT_S = 20.0


class GroqLLM:
    provider_name = "groq"

    def __init__(
        self, api_key: str, model: str = "openai/gpt-oss-20b", reasoning_effort: str = "low"
    ) -> None:
        self._api_key = api_key
        self.model_name = model
        self._reasoning_effort = reasoning_effort

    async def json(
        self, system: str, user: str, schema: type[BaseModel]
    ) -> tuple[dict[str, Any], int]:
        payload = {
            "model": self.model_name,
            "response_format": {"type": "json_object"},
            "temperature": 0.0,
            "reasoning_effort": self._reasoning_effort,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        }
        t0 = time.perf_counter()
        try:
            async with httpx.AsyncClient(
                timeout=DEFAULT_TIMEOUT_S, verify=certifi.where()
            ) as client:
                resp = await client.post(
                    GROQ_CHAT_URL,
                    headers={"Authorization": f"Bearer {self._api_key}"},
                    json=payload,
                )
            ms = int((time.perf_counter() - t0) * 1000)
            if resp.status_code == 429:
                raise ProviderRateLimited("Groq HTTP 429")
            if resp.status_code != 200:
                raise ProviderError(f"Groq HTTP {resp.status_code}")
            body = resp.json()
            text = body["choices"][0]["message"]["content"]
            parsed = json.loads(text)
            if not isinstance(parsed, dict):
                raise ProviderError("Groq returned non-object JSON")
            return parsed, ms
        except ProviderError:
            raise
        except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
            raise ProviderError(f"Groq error: {exc}") from exc
