from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, Literal, Protocol

from pydantic import BaseModel

from app.config import Settings

if TYPE_CHECKING:
    from app.providers.llm_router import LLMRouter


class ProviderError(Exception):
    """Raised when an upstream speech or LLM provider fails."""


class ProviderMissing(ProviderError):
    """Raised when a required provider API key is not configured."""


class ProviderRateLimited(ProviderError):
    """HTTP 429 from a provider: retrying the same provider at once will fail again."""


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


def _build_stt(settings: Settings) -> STT:
    from app.providers.fakes import MissingSTT
    from app.providers.sarvam import SarvamSTT

    if not settings.sarvam_api_key:
        return MissingSTT()
    return SarvamSTT(
        api_key=settings.sarvam_api_key,
        model=settings.sarvam_stt_model,
        mode=settings.sarvam_stt_mode,
    )


def _build_tts(settings: Settings) -> TTS:
    from app.providers.fakes import MissingTTS
    from app.providers.sarvam import SarvamTTS

    if not settings.sarvam_api_key:
        return MissingTTS()
    return SarvamTTS(
        api_key=settings.sarvam_api_key,
        model=settings.sarvam_tts_model,
        speakers={
            "ta": settings.sarvam_tts_speaker_ta,
            "en": settings.sarvam_tts_speaker_en,
        },
    )


def _build_llm_router(settings: Settings) -> LLMRouter:
    """Groq first (fastest, DECISIONS 17) with Gemini fallback, or the reverse; stub if neither key."""
    from app.providers.fakes import MissingLLM
    from app.providers.llm_gemini import GeminiLLM
    from app.providers.llm_groq import GroqLLM
    from app.providers.llm_router import LLMRouter

    gemini: LLM | None = (
        GeminiLLM(api_key=settings.gemini_api_key, model=settings.gemini_model)
        if settings.gemini_api_key
        else None
    )
    groq: LLM | None = (
        GroqLLM(
            api_key=settings.groq_api_key,
            model=settings.groq_model,
            reasoning_effort=settings.groq_reasoning_effort,
        )
        if settings.groq_api_key
        else None
    )
    primary, fallback = (groq, gemini) if settings.llm_primary == "groq" else (gemini, groq)
    if primary is None and fallback is None:
        return LLMRouter(primary=MissingLLM(), fallback=None)
    if primary is None:
        return LLMRouter(primary=fallback, fallback=None)
    return LLMRouter(primary=primary, fallback=fallback)


def build_providers(settings: Settings) -> Providers:
    """Construct live providers when keys are present, or missing-key stubs otherwise."""
    return Providers(
        stt=_build_stt(settings),
        tts=_build_tts(settings),
        llm=_build_llm_router(settings),
    )
