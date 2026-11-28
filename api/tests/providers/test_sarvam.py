from __future__ import annotations

import base64

import pytest
import respx
from httpx import Response

from app.providers.base import ProviderError
from app.providers.sarvam import SarvamSTT, SarvamTTS


@respx.mock
async def test_sarvam_stt_sends_codemix_and_keyterms() -> None:
    route = respx.post("https://api.sarvam.ai/speech-to-text").mock(
        return_value=Response(
            200,
            json={
                "transcript": "ரெண்டு நாளா fever",
                "language_code": "ta-IN",
                "language_probability": 0.9,
            },
        )
    )
    stt = SarvamSTT(api_key="k", model="saaras:v4", mode="codemix")
    res = await stt.transcribe(b"RIFF", ["Dolo"])
    sent = route.calls[0].request
    assert sent.headers["api-subscription-key"] == "k"
    assert b'name="mode"' in sent.content and b"codemix" in sent.content
    assert b'name="keyterms"' in sent.content and b"Dolo" in sent.content
    assert res.transcript == "ரெண்டு நாளா fever"
    assert res.language_code == "ta-IN"
    assert res.language_probability == 0.9


@respx.mock
async def test_sarvam_tts_decodes_first_audio() -> None:
    respx.post("https://api.sarvam.ai/text-to-speech").mock(
        return_value=Response(
            200,
            json={"audios": [base64.b64encode(b"WAV").decode()]},
        )
    )
    tts = SarvamTTS(
        api_key="k",
        model="bulbul:v3",
        speakers={"ta": "priya", "en": "priya"},
    )
    res = await tts.speak("வணக்கம்", "ta")
    assert res.wav == b"WAV"


@respx.mock
async def test_sarvam_stt_http_429_retries_once_then_succeeds() -> None:
    route = respx.post("https://api.sarvam.ai/speech-to-text").mock(
        side_effect=[
            Response(429, json={"error": "rate limit"}),
            Response(
                200,
                json={"transcript": "சரி", "language_code": "ta-IN", "language_probability": 1.0},
            ),
        ]
    )
    stt = SarvamSTT(api_key="k", model="saaras:v4", mode="codemix")
    res = await stt.transcribe(b"RIFF", [])
    assert route.call_count == 2
    assert res.transcript == "சரி"


@respx.mock
async def test_sarvam_tts_http_429_exhausts_retry_and_raises() -> None:
    route = respx.post("https://api.sarvam.ai/text-to-speech").mock(
        return_value=Response(429, json={"error": "rate limit"})
    )
    tts = SarvamTTS(
        api_key="k",
        model="bulbul:v3",
        speakers={"ta": "priya", "en": "priya"},
    )
    with pytest.raises(ProviderError):
        await tts.speak("வணக்கம்", "ta")
    assert route.call_count == 2
