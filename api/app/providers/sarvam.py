from __future__ import annotations

import base64
import json
import time
from typing import Literal

import certifi
import httpx

from app.providers.base import ProviderError, SttResult, TtsResult

SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text"
SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech"
DEFAULT_TIMEOUT_S = 20.0


class SarvamSTT:
    provider_name = "sarvam"

    def __init__(self, api_key: str, model: str = "saaras:v4", mode: str = "codemix") -> None:
        self._api_key = api_key
        self.model_name = model
        self._mode = mode

    async def transcribe(self, wav: bytes, keyterms: list[str]) -> SttResult:
        data: dict[str, str] = {
            "model": self.model_name,
            "mode": self._mode,
            "language_code": "unknown",
        }
        if keyterms and self.model_name == "saaras:v4":
            data["keyterms"] = json.dumps(keyterms[:50])

        last_err: Exception | None = None
        async with httpx.AsyncClient(timeout=DEFAULT_TIMEOUT_S, verify=certifi.where()) as client:
            for _ in range(2):
                t0 = time.perf_counter()
                try:
                    resp = await client.post(
                        SARVAM_STT_URL,
                        headers={"api-subscription-key": self._api_key},
                        files={"file": ("clip.wav", wav, "audio/wav")},
                        data=data,
                    )
                    ms = int((time.perf_counter() - t0) * 1000)
                    if resp.status_code == 200:
                        body = resp.json()
                        return SttResult(
                            transcript=str(body.get("transcript", "")),
                            language_code=body.get("language_code"),
                            language_probability=body.get("language_probability"),
                            ms=ms,
                        )
                    last_err = ProviderError(f"Sarvam STT HTTP {resp.status_code}")
                except httpx.HTTPError as exc:
                    last_err = ProviderError(f"Sarvam STT network error: {exc}")
        raise last_err or ProviderError("Sarvam STT failed")


class SarvamTTS:
    provider_name = "sarvam"

    def __init__(
        self,
        api_key: str,
        model: str = "bulbul:v3",
        speakers: dict[str, str] | None = None,
    ) -> None:
        self._api_key = api_key
        self.model_name = model
        self._speakers = speakers or {"ta": "priya", "en": "priya"}

    async def speak(self, text: str, lang: Literal["ta", "en"]) -> TtsResult:
        payload = {
            "text": text[:2500],
            "language_code": "ta-IN" if lang == "ta" else "en-IN",
            "model": self.model_name,
            "speaker": self._speakers.get(lang, "priya"),
            "pace": 0.9,
            "speech_sample_rate": 22050,
        }
        last_err: Exception | None = None
        async with httpx.AsyncClient(timeout=DEFAULT_TIMEOUT_S, verify=certifi.where()) as client:
            for _ in range(2):
                t0 = time.perf_counter()
                try:
                    resp = await client.post(
                        SARVAM_TTS_URL,
                        headers={"api-subscription-key": self._api_key},
                        json=payload,
                    )
                    ms = int((time.perf_counter() - t0) * 1000)
                    if resp.status_code == 200:
                        audios = resp.json().get("audios") or []
                        if not audios:
                            raise ProviderError("Sarvam TTS returned empty audios list")
                        return TtsResult(wav=base64.b64decode(audios[0]), ms=ms)
                    last_err = ProviderError(f"Sarvam TTS HTTP {resp.status_code}")
                except (httpx.HTTPError, ValueError) as exc:
                    last_err = ProviderError(f"Sarvam TTS error: {exc}")
        raise last_err or ProviderError("Sarvam TTS failed")
