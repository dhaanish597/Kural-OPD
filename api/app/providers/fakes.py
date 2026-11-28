from __future__ import annotations

from collections.abc import Sequence
from typing import Any, Literal

from pydantic import BaseModel

from app.providers.base import ProviderError, ProviderMissing, SttResult, TtsResult


class MissingSTT:
    provider_name = "sarvam"
    model_name = "missing"

    async def transcribe(self, wav: bytes, keyterms: list[str]) -> SttResult:
        raise ProviderMissing("SARVAM_API_KEY is not set")


class MissingTTS:
    provider_name = "sarvam"
    model_name = "missing"

    async def speak(self, text: str, lang: Literal["ta", "en"]) -> TtsResult:
        raise ProviderMissing("SARVAM_API_KEY is not set")


class MissingLLM:
    provider_name = "none"
    model_name = "missing"

    async def json(
        self, system: str, user: str, schema: type[BaseModel]
    ) -> tuple[dict[str, Any], int]:
        raise ProviderMissing("No LLM API key is set")


class FakeSTT:
    provider_name = "fake_stt"
    model_name = "fake-stt"

    def __init__(
        self,
        transcripts: Sequence[str] = ("சரி",),
        language_code: str = "ta-IN",
        raise_error: bool = False,
    ) -> None:
        self._transcripts = list(transcripts)
        self._idx = 0
        self._language_code = language_code
        self._raise_error = raise_error
        self.calls = 0

    async def transcribe(self, wav: bytes, keyterms: list[str]) -> SttResult:
        self.calls += 1
        if self._raise_error:
            raise ProviderError("FakeSTT failure")
        text = self._transcripts[min(self._idx, len(self._transcripts) - 1)]
        self._idx += 1
        return SttResult(
            transcript=text,
            language_code=self._language_code,
            language_probability=1.0,
            ms=10,
        )


class FakeTTS:
    provider_name = "fake_tts"
    model_name = "fake-tts"

    def __init__(self, wav: bytes = b"RIFFFAKEWAV", raise_error: bool = False) -> None:
        self._wav = wav
        self._raise_error = raise_error
        self.calls = 0
        self.spoken: list[tuple[str, str]] = []

    async def speak(self, text: str, lang: Literal["ta", "en"]) -> TtsResult:
        self.calls += 1
        self.spoken.append((text, lang))
        if self._raise_error:
            raise ProviderError("FakeTTS failure")
        return TtsResult(wav=self._wav, ms=10)


class FakeLLM:
    def __init__(
        self,
        result: dict[str, Any] | None = None,
        sequence: Sequence[dict[str, Any]] | None = None,
        raise_times: int = 0,
        provider_name: str = "fake_llm",
        model_name: str = "fake-model",
    ) -> None:
        self.provider_name = provider_name
        self.model_name = model_name
        self._result = result or {}
        self._sequence = list(sequence) if sequence is not None else None
        self._seq_idx = 0
        self._raise_times = raise_times
        self.calls = 0
        self.last_system = ""
        self.last_user = ""

    async def json(
        self, system: str, user: str, schema: type[BaseModel]
    ) -> tuple[dict[str, Any], int]:
        self.calls += 1
        self.last_system = system
        self.last_user = user
        if self.calls <= self._raise_times:
            raise ProviderError(f"{self.provider_name} simulated failure #{self.calls}")
        if self._sequence is not None:
            idx = min(self._seq_idx, len(self._sequence) - 1)
            self._seq_idx += 1
            return self._sequence[idx], 10
        return self._result, 10
