from __future__ import annotations

import secrets
from collections.abc import Sequence
from uuid import UUID

from pydantic import BaseModel, ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.audio.convert import to_wav16k
from app.config import Settings
from app.db.models import Encounter
from app.domain.domain_terms import KEYTERMS
from app.domain.prompts import ADVICE_SYSTEM_PROMPT
from app.providers.base import ProviderError, Providers
from app.providers.llm_router import LLMRouter
from app.services.advice_fidelity import advice_user_message, verify_advice_fidelity
from app.services.tts_cache import speak_cached
from app.services.usage import record_usage


class AdviceSafetyError(Exception):
    """Raised when Tamil advice drops or invents drug names or numbers."""


class AdviceNotFoundError(Exception):
    """Raised when an encounter or advice code does not exist."""


class AdviceDraftLLM(BaseModel):
    advice_ta: str
    back_translation_en: str


class AdviceDraftResponse(BaseModel):
    advice_en: str
    advice_ta: str
    back_translation_en: str
    safety_issues: list[str]
    can_send: bool


class AdviceSendResponse(BaseModel):
    advice_code: str
    url: str


class PublicAdviceResponse(BaseModel):
    advice_ta: str
    audio_id: str | None


def _strip_em_dash(text: str) -> str:
    return text.replace("\u2014", " ").strip()


def _parse_encounter_id(encounter_id: str) -> UUID:
    try:
        return UUID(encounter_id)
    except ValueError as exc:
        raise AdviceNotFoundError("Encounter not found") from exc


class AdviceService:
    def __init__(
        self,
        settings: Settings,
        session_factory: sessionmaker[Session],
        providers: Providers,
    ) -> None:
        self._settings = settings
        self._session_factory = session_factory
        self._providers = providers

    def _router(self, db: Session, encounter_id: UUID) -> LLMRouter:
        base: LLMRouter = self._providers.llm

        def on_attempt(provider: str, model: str, ok: bool, ms: int) -> None:
            record_usage(
                db,
                provider=provider,
                op="llm",
                model=model,
                ok=ok,
                ms=ms,
                units=1,
                encounter_id=encounter_id,
            )

        return LLMRouter(primary=base.primary, fallback=base.fallback, on_attempt=on_attempt)

    async def _dictation_text(
        self, db: Session, encounter_id: UUID, audio: bytes, mime: str
    ) -> str:
        """Transcribe the doctor's dictated advice and log the STT call."""
        wav16k = await to_wav16k(audio, mime=mime)
        stt_res = await self._providers.stt.transcribe(wav16k, KEYTERMS)
        record_usage(
            db,
            provider=self._providers.stt.provider_name,
            op="stt",
            model=self._providers.stt.model_name,
            ok=True,
            ms=stt_res.ms,
            units=len(wav16k),
            encounter_id=encounter_id,
        )
        return stt_res.transcript.strip()

    async def _translate(
        self, db: Session, encounter_id: UUID, text_en: str, issues: Sequence[str] = ()
    ) -> tuple[str, str]:
        """Ask the LLM for Tamil advice and an English back-translation."""
        router = self._router(db, encounter_id)
        raw, _, _ = await router.json(
            ADVICE_SYSTEM_PROMPT,
            advice_user_message(text_en, issues),
            AdviceDraftLLM,
        )
        try:
            parsed = AdviceDraftLLM.model_validate(raw)
        except ValidationError as exc:
            raise ProviderError(f"Invalid advice draft JSON: {exc}") from exc
        return _strip_em_dash(parsed.advice_ta), _strip_em_dash(parsed.back_translation_en)

    async def draft(
        self,
        encounter_id: str,
        advice_en: str | None = None,
        audio: bytes | None = None,
        mime: str = "audio/wav",
    ) -> AdviceDraftResponse:
        uid = _parse_encounter_id(encounter_id)
        text_en = (advice_en or "").strip()
        with self._session_factory() as db:
            enc = db.get(Encounter, uid)
            if enc is None:
                raise AdviceNotFoundError("Encounter not found")
            if not text_en and audio is not None:
                text_en = await self._dictation_text(db, enc.id, audio, mime)
            if not text_en:
                raise ValueError("Advice text or audio dictation is required")

            advice_ta, back_en = await self._translate(db, enc.id, text_en)
            issues = verify_advice_fidelity(text_en, advice_ta, back_en)
            if issues:
                # One repair attempt, telling the LLM what failed (for example a drug name in
                # Tamil letters). The check still decides; the doctor sees any issues left.
                advice_ta, back_en = await self._translate(db, enc.id, text_en, issues)
                issues = verify_advice_fidelity(text_en, advice_ta, back_en)
            # Only the draft source is stored. advice_ta is the SENT text the patient page shows.
            enc.advice_en = text_en
            db.commit()
            return AdviceDraftResponse(
                advice_en=text_en,
                advice_ta=advice_ta,
                back_translation_en=back_en,
                safety_issues=issues,
                can_send=len(issues) == 0,
            )

    async def send(self, encounter_id: str, advice_ta: str) -> AdviceSendResponse:
        uid = _parse_encounter_id(encounter_id)
        cleaned_ta = _strip_em_dash(advice_ta)
        if not cleaned_ta:
            raise AdviceSafetyError("Tamil advice cannot be empty")

        with self._session_factory() as db:
            enc = db.get(Encounter, uid)
            if enc is None:
                raise AdviceNotFoundError("Encounter not found")

            if not enc.advice_en:
                raise AdviceSafetyError("Draft the advice first so it can be checked before sending")
            issues = verify_advice_fidelity(enc.advice_en, cleaned_ta)
            if issues:
                raise AdviceSafetyError("; ".join(issues))

            _, audio_id, _ = await speak_cached(
                db,
                self._providers.tts,
                cleaned_ta,
                "ta",
                self._settings.sarvam_tts_speaker_ta,
                encounter_id=enc.id,
            )
            code = enc.advice_code or secrets.token_urlsafe(9)
            enc.advice_ta = cleaned_ta
            enc.advice_code = code
            enc.advice_audio_id = audio_id
            enc.status = "ADVICE_SENT"
            db.commit()

            base = self._settings.public_base_url.rstrip("/")
            return AdviceSendResponse(advice_code=code, url=f"{base}/a/{code}")

    def get_public_advice(self, code: str) -> PublicAdviceResponse:
        with self._session_factory() as db:
            enc = db.scalar(select(Encounter).where(Encounter.advice_code == code))
            if enc is None or not enc.advice_ta:
                raise AdviceNotFoundError("Advice link not found")
            return PublicAdviceResponse(
                advice_ta=enc.advice_ta,
                audio_id=str(enc.advice_audio_id) if enc.advice_audio_id else None,
            )
