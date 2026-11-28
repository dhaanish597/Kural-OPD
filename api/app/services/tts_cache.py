from __future__ import annotations

import hashlib
from typing import Literal
from uuid import UUID

from sqlalchemy.orm import Session

from app.db.models import AudioBlob, TtsCache
from app.providers.base import ProviderError, TTS
from app.services.usage import record_usage


def _cache_key(text: str, lang: str, speaker: str) -> str:
    raw = f"{lang}|{speaker}|{text}".encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


async def speak_cached(
    db: Session,
    tts: TTS,
    text: str,
    lang: Literal["ta", "en"],
    speaker: str,
    encounter_id: UUID | None = None,
) -> tuple[bytes | None, UUID | None, int]:
    """Synthesize speech with DB cache. Returns (wav, audio_id, ms), or (None, None, 0) on error."""
    key = _cache_key(text, lang, speaker)
    cached = db.get(TtsCache, key)
    if cached is not None:
        blob = db.get(AudioBlob, cached.audio_id)
        if blob is not None:
            return blob.bytes, blob.id, 0

    try:
        res = await tts.speak(text, lang)
    except ProviderError:
        record_usage(
            db,
            provider=tts.provider_name,
            op="tts",
            model=tts.model_name,
            ok=False,
            ms=0,
            units=len(text),
            encounter_id=encounter_id,
        )
        return None, None, 0

    record_usage(
        db,
        provider=tts.provider_name,
        op="tts",
        model=tts.model_name,
        ok=True,
        ms=res.ms,
        units=len(text),
        encounter_id=encounter_id,
    )
    blob = AudioBlob(mime="audio/wav", bytes=res.wav)
    db.add(blob)
    db.flush()
    db.add(TtsCache(text_hash=key, lang=lang, speaker=speaker, audio_id=blob.id))
    db.flush()
    return res.wav, blob.id, res.ms
