from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal, Protocol

from pydantic import BaseModel

from app.config import Settings


class ProviderError(Exception):
    """Raised when an upstream speech or LLM provider fails."""


class ProviderMissing(ProviderError):
    """Raised when a required provider API key is not configured."""


@dataclass(frozen=True)
class SttResult:
    transcript: str
    language_code: str | None
    language_probability: float | None
    ms: int


@dataclass(frozen=True)
class TtsResult:
    wav: bytes
    ms: int


class STT(Protocol):
    provider_name: str
    model_name: str

    async def transcribe(self, wav: bytes, keyterms: list[str]) -> SttResult: ...


class TTS(Protocol):
    provider_name: str
    model_name: str

    async def speak(self, text: str, lang: Literal["ta", "en"]) -> TtsResult: ...


class LLM(Protocol):
    provider_name: str
    model_name: str

    async def json(
        self, system: str, user: str, schema: type[BaseModel]
    ) -> tuple[dict[str, Any], int]: ...


@dataclass(frozen=True)
class Providers:
    stt: STT
    tts: TTS
    llm: Any  # LLMRouter


def build_providers(settings: Settings) -> Providers:
    """Construct live providers when keys are present, or missing-key stubs otherwise."""
    from app.providers.fakes import MissingLLM, MissingSTT, MissingTTS
    from app.providers.llm_gemini import GeminiLLM
    from app.providers.llm_groq import GroqLLM
    from app.providers.llm_router import LLMRouter
    from app.providers.sarvam import SarvamSTT, SarvamTTS

    stt: STT = (
        SarvamSTT(
            api_key=settings.sarvam_api_key,
            model=settings.sarvam_stt_model,
            mode=settings.sarvam_stt_mode,
        )
        if settings.sarvam_api_key
        else MissingSTT()
    )
    tts: TTS = (
        SarvamTTS(
            api_key=settings.sarvam_api_key,
            model=settings.sarvam_tts_model,
            speakers={
                "ta": settings.sarvam_tts_speaker_ta,
                "en": settings.sarvam_tts_speaker_en,
            },
        )
        if settings.sarvam_api_key
        else MissingTTS()
    )
    primary: LLM | None = (
        GeminiLLM(api_key=settings.gemini_api_key, model=settings.gemini_model)
        if settings.gemini_api_key
        else None
    )
    fallback: LLM | None = (
        GroqLLM(api_key=settings.groq_api_key, model=settings.groq_model)
        if settings.groq_api_key
        else None
    )
    if primary is None and fallback is None:
        llm_router = LLMRouter(primary=MissingLLM(), fallback=None)
    elif primary is None:
        llm_router = LLMRouter(primary=fallback, fallback=None)
    else:
        llm_router = LLMRouter(primary=primary, fallback=fallback)

    return Providers(stt=stt, tts=tts, llm=llm_router)
