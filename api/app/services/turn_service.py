from __future__ import annotations

import asyncio
import base64
from typing import Literal
from uuid import UUID

from sqlalchemy.orm import Session, sessionmaker

from app.audio.convert import to_wav16k
from app.config import Settings
from app.db.models import Encounter, utcnow
from app.db.repo import EncounterRepo
from app.domain.domain_terms import KEYTERMS
from app.domain.extraction import write_summary_en
from app.domain.slots import IntakeState
from app.domain.state import Action, on_timeout, start, step
from app.domain.templates import say
from app.providers.base import ProviderError, Providers
from app.providers.llm_router import LLMRouter
from app.services.schemas import (
    ReplyPayload,
    SessionBusyError,
    SessionFinishedError,
    SessionNotFoundError,
    SessionReply,
    StateSummary,
)
from app.services.tts_cache import speak_cached
from app.services.usage import record_usage

TERMINAL_PHASES = {"DONE", "ESCALATED", "HANDOFF"}

__all__ = ["ReplyPayload", "SessionBusyError", "SessionFinishedError", "SessionNotFoundError", "SessionReply", "StateSummary", "TurnService"]


class TurnService:
    def __init__(
        self,
        settings: Settings,
        session_factory: sessionmaker[Session],
        providers: Providers,
    ) -> None:
        self._settings = settings
        self._session_factory = session_factory
        self._providers = providers
        self._locks: dict[str, asyncio.Lock] = {}

    def _missing_providers(self) -> list[str]:
        st = self._settings.providers_status()
        return [k for k in ("stt", "tts", "llm") if not st[k]]

    def _speaker_for(self, lang: Literal["ta", "en"]) -> str:
        return (
            self._settings.sarvam_tts_speaker_ta
            if lang == "ta"
            else self._settings.sarvam_tts_speaker_en
        )

    def _router_with_usage(self, db: Session, encounter_id: UUID) -> LLMRouter:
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

    def _build_reply(
        self,
        enc: Encounter,
        state: IntakeState,
        text: str,
        audio: bytes | None,
        heard_text: str | None = None,
    ) -> SessionReply:
        return SessionReply(
            session_id=str(enc.id),
            reply=ReplyPayload(
                text=text,
                lang=state.reply_lang,
                audio_b64=base64.b64encode(audio).decode() if audio else None,
            ),
            heard_text=heard_text,
            state=StateSummary(
                phase=state.phase,
                current_slot=state.current_slot,
                follow_ups_asked=state.follow_ups_asked,
                token_no=enc.token_no,
                red_flag=enc.status == "RED_FLAG",
                done=state.phase in TERMINAL_PHASES,
            ),
            providers_missing=self._missing_providers(),
        )

    async def start_session(self, channel: str = "web") -> SessionReply:
        state, action = start()
        with self._session_factory() as db:
            repo = EncounterRepo(db)
            enc = repo.create_encounter(channel=channel, state=state.model_dump(mode="json"))
            wav, audio_id, tts_ms = await speak_cached(
                db,
                self._providers.tts,
                action.text,
                state.reply_lang,
                self._speaker_for(state.reply_lang),
                encounter_id=enc.id,
            )
            repo.add_turn(
                enc.id,
                role="kural",
                text=action.text,
                lang=state.reply_lang,
                audio_id=audio_id,
                latency_ms={"tts": tts_ms},
            )
            db.commit()
            return self._build_reply(enc, state, action.text, wav)

    async def _finalize_action(
        self,
        db: Session,
        repo: EncounterRepo,
        enc: Encounter,
        state: IntakeState,
        action: Action,
        llm_router: LLMRouter,
    ) -> str:
        if action.kind == "finish":
            enc.token_no = repo.next_token_for_ist_day()
            enc.status = "AWAITING_DOCTOR"
            turns_data = [{"role": t.role, "text": t.text} for t in repo.get_turns(enc.id)]
            summary, quotes = await write_summary_en(llm_router, state, turns_data)
            enc.summary_en = summary
            enc.quotes = quotes
            return say("TOKEN", state.reply_lang, n=enc.token_no)
        if action.kind == "escalate":
            enc.status = "RED_FLAG"
        elif action.kind == "handoff":
            enc.status = "INCOMPLETE"
        return action.text

    async def handle_turn(self, session_id: str, audio: bytes, mime: str) -> SessionReply:
        lock = self._locks.setdefault(session_id, asyncio.Lock())
        if lock.locked():
            raise SessionBusyError("Another turn is currently being processed for this session")
        async with lock:
            return await self._process_turn(session_id, audio, mime)

    async def _process_turn(self, session_id: str, audio: bytes, mime: str) -> SessionReply:
        try:
            uid = UUID(session_id)
        except ValueError as exc:
            raise SessionNotFoundError("Invalid session id") from exc

        wav16k = await to_wav16k(audio, mime=mime)

        with self._session_factory() as db:
            repo = EncounterRepo(db)
            enc = repo.get_encounter(uid)
            if enc is None:
                raise SessionNotFoundError("Session not found")
            state = IntakeState.model_validate(enc.state)
            if state.phase in TERMINAL_PHASES:
                raise SessionFinishedError("Session is already finished")
            if repo.count_patient_turns_for_ist_day() >= self._settings.daily_turn_limit:
                return self._build_reply(
                    enc,
                    state,
                    "இன்றைய டெமோ வரம்பு முடிந்துவிட்டது, நாளை முயற்சிக்கவும். Demo limit reached, please try tomorrow.",
                    None,
                )

            patient_audio_id = repo.save_audio(mime=mime, data=audio)
            transcript, stt_ms = await self._transcribe(db, enc.id, wav16k)
            repo.add_turn(
                enc.id,
                role="patient",
                text=transcript,
                lang=state.reply_lang,
                audio_id=patient_audio_id,
                latency_ms={"stt": stt_ms},
            )

            llm_router = self._router_with_usage(db, enc.id)
            next_state, action, hits = await step(state, transcript, llm_router)
            if state.phase == "CONSENT" and next_state.phase == "INTAKE" and enc.consent_at is None:
                enc.consent_at = utcnow()
            if hits:
                now_iso = utcnow().isoformat()
                enc.red_flags = [
                    *enc.red_flags,
                    *(
                        {
                            "category": h.category,
                            "term": h.term,
                            "utterance": transcript,
                            "at": now_iso,
                        }
                        for h in hits
                    ),
                ]

            reply_text = await self._finalize_action(db, repo, enc, next_state, action, llm_router)
            enc.state = next_state.model_dump(mode="json")
            enc.reply_lang = next_state.reply_lang

            wav, reply_audio_id, tts_ms = await speak_cached(
                db,
                self._providers.tts,
                reply_text,
                next_state.reply_lang,
                self._speaker_for(next_state.reply_lang),
                encounter_id=enc.id,
            )
            repo.add_turn(
                enc.id,
                role="kural",
                text=reply_text,
                lang=next_state.reply_lang,
                audio_id=reply_audio_id,
                latency_ms={"stt": stt_ms, "tts": tts_ms},
            )
            db.commit()
            return self._build_reply(enc, next_state, reply_text, wav, heard_text=transcript)

    async def _transcribe(self, db: Session, encounter_id: UUID, wav16k: bytes) -> tuple[str, int]:
        try:
            res = await self._providers.stt.transcribe(wav16k, KEYTERMS)
            record_usage(
                db,
                provider=self._providers.stt.provider_name,
                op="stt",
                model=self._providers.stt.model_name,
                ok=True,
                ms=res.ms,
                units=len(wav16k),
                encounter_id=encounter_id,
            )
            return res.transcript, res.ms
        except ProviderError:
            record_usage(
                db,
                provider=self._providers.stt.provider_name,
                op="stt",
                model=self._providers.stt.model_name,
                ok=False,
                ms=0,
                units=len(wav16k),
                encounter_id=encounter_id,
            )
            return "", 0

    async def handle_timeout(
        self, session_id: str, stage: Literal["replay", "final"]
    ) -> SessionReply:
        try:
            uid = UUID(session_id)
        except ValueError as exc:
            raise SessionNotFoundError("Invalid session id") from exc

        with self._session_factory() as db:
            repo = EncounterRepo(db)
            enc = repo.get_encounter(uid)
            if enc is None:
                raise SessionNotFoundError("Session not found")
            state = IntakeState.model_validate(enc.state)
            if state.phase in TERMINAL_PHASES:
                raise SessionFinishedError("Session is already finished")

            next_state, action = on_timeout(state, stage)
            if action.kind == "handoff":
                enc.status = "INCOMPLETE"
            enc.state = next_state.model_dump(mode="json")

            wav, audio_id, tts_ms = await speak_cached(
                db,
                self._providers.tts,
                action.text,
                next_state.reply_lang,
                self._speaker_for(next_state.reply_lang),
                encounter_id=enc.id,
            )
            repo.add_turn(
                enc.id,
                role="kural",
                text=action.text,
                lang=next_state.reply_lang,
                audio_id=audio_id,
                latency_ms={"tts": tts_ms},
            )
            db.commit()
            return self._build_reply(enc, next_state, action.text, wav)
