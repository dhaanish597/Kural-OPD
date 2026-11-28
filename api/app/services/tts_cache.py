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


def _cached_audio(db: Session, key: str) -> AudioBlob | None:
    cached = db.get(TtsCache, key)
    if cached is None:
        return None
    return db.get(AudioBlob, cached.audio_id)


def _log_tts(
    db: Session, tts: TTS, *, ok: bool, ms: int, units: int, encounter_id: UUID | None
) -> None:
    record_usage(
        db,
        provider=tts.provider_name,
        op="tts",
        model=tts.model_name,
        ok=ok,
        ms=ms,
        units=units,
        encounter_id=encounter_id,
    )


def _store_audio(db: Session, key: str, lang: str, speaker: str, wav: bytes) -> UUID:
    blob = AudioBlob(mime="audio/wav", bytes=wav)
    db.add(blob)
    db.flush()
    db.add(TtsCache(text_hash=key, lang=lang, speaker=speaker, audio_id=blob.id))
    db.flush()
    return blob.id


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
    blob = _cached_audio(db, key)
    if blob is not None:
        return blob.bytes, blob.id, 0

    try:
        res = await tts.speak(text, lang)
    except ProviderError:
        _log_tts(db, tts, ok=False, ms=0, units=len(text), encounter_id=encounter_id)
        return None, None, 0

    _log_tts(db, tts, ok=True, ms=res.ms, units=len(text), encounter_id=encounter_id)
    audio_id = _store_audio(db, key, lang, speaker, res.wav)
    return res.wav, audio_id, res.ms
