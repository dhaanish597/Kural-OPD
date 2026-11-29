from __future__ import annotations

from collections.abc import Callable
from typing import Any

from pydantic import BaseModel

from app.providers.base import LLM, ProviderError, ProviderMissing, ProviderRateLimited

UsageHook = Callable[[str, str, bool, int], None]


class LLMRouter:
    """Routes LLM JSON calls: tries primary once, retries once, then falls back."""

    def __init__(
        self,
        primary: LLM | None,
        fallback: LLM | None = None,
        on_attempt: UsageHook | None = None,
    ) -> None:
        self.primary = primary
        self.fallback = fallback
        self.on_attempt = on_attempt

    async def _try_provider(
        self,
        provider: LLM,
        system: str,
        user: str,
        schema: type[BaseModel],
        attempts: int,
    ) -> tuple[dict[str, Any], int, str]:
        last_err: Exception | None = None
        for _ in range(attempts):
            try:
                data, ms = await provider.json(system, user, schema)
                if self.on_attempt:
                    self.on_attempt(provider.provider_name, provider.model_name, True, ms)
                return data, ms, provider.provider_name
            except ProviderMissing:
                raise
            except ProviderError as exc:
                last_err = exc
                if self.on_attempt:
                    self.on_attempt(provider.provider_name, provider.model_name, False, 0)
                if isinstance(exc, ProviderRateLimited):
                    break  # same provider will 429 again; move on to the fallback now
        raise last_err or ProviderError("LLM provider failed")

    async def json(
        self, system: str, user: str, schema: type[BaseModel]
    ) -> tuple[dict[str, Any], int, str]:
        if self.primary is None and self.fallback is None:
            raise ProviderMissing("No LLM provider configured")
        last_err: Exception | None = None
        if self.primary is not None:
            try:
                return await self._try_provider(self.primary, system, user, schema, attempts=2)
            except ProviderMissing:
                raise
            except ProviderError as exc:
                last_err = exc
        if self.fallback is not None:
            return await self._try_provider(self.fallback, system, user, schema, attempts=2)
        raise last_err or ProviderError("All LLM providers failed")
