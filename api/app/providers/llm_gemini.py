from __future__ import annotations

import json
import time
from typing import Any

import certifi
import httpx
from pydantic import BaseModel

from app.providers.base import ProviderError, ProviderRateLimited

GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
DEFAULT_TIMEOUT_S = 20.0


class GeminiLLM:
    provider_name = "gemini"

    def __init__(self, api_key: str, model: str = "gemini-3.5-flash-lite") -> None:
        self._api_key = api_key
        self.model_name = model

    async def json(
        self, system: str, user: str, schema: type[BaseModel]
    ) -> tuple[dict[str, Any], int]:
        url = f"{GEMINI_BASE_URL}/{self.model_name}:generateContent"
        payload = {
            "system_instruction": {"parts": [{"text": system}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.0,
            },
        }
        t0 = time.perf_counter()
        try:
            async with httpx.AsyncClient(
                timeout=DEFAULT_TIMEOUT_S, verify=certifi.where()
            ) as client:
                resp = await client.post(
                    url,
                    headers={"x-goog-api-key": self._api_key},
                    json=payload,
                )
            ms = int((time.perf_counter() - t0) * 1000)
            if resp.status_code == 429:
                raise ProviderRateLimited("Gemini HTTP 429")
            if resp.status_code != 200:
                raise ProviderError(f"Gemini HTTP {resp.status_code}")
            body = resp.json()
            text = body["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            if not isinstance(parsed, dict):
                raise ProviderError("Gemini returned non-object JSON")
            return parsed, ms
        except ProviderError:
            raise
        except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
            raise ProviderError(f"Gemini error: {exc}") from exc
