from __future__ import annotations

import asyncio
from typing import Literal
from uuid import UUID

from sqlalchemy.orm import Session, sessionmaker

from app.audio.convert import to_wav16k
from app.config import Settings
from app.db.models import Encounter, utcnow
from app.db.repo import EncounterRepo
from app.domain.domain_terms import KEYTERMS
from app.domain.slots import IntakeState
from app.domain.state import on_timeout, start, step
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
from app.services.turn_steps import (
    DAILY_LIMIT_TEXT,
    TERMINAL_PHASES,
    build_reply,
    finalize_action,
    load_open_encounter,
    parse_session_id,
    red_flag_entries,
)
from app.services.usage import record_usage

# How long a finished turn stays available for a retry of the same recording.
REPLAY_KEEP_S = 120.0

__all__ = [
    "TERMINAL_PHASES",
    "ReplyPayload",
    "SessionBusyError",
    "SessionFinishedError",
    "SessionNotFoundError",
    "SessionReply",
    "StateSummary",
    "TurnService",
]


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
        # Last recording per session, so a kiosk retry of the same turn_id reuses its result.
        self._recent: dict[str, tuple[str, asyncio.Task[SessionReply]]] = {}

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
        return build_reply(enc, state, text, audio, self._missing_providers(), heard_text)

    async def _speak_and_log(
        self,
        db: Session,
        repo: EncounterRepo,
        enc: Encounter,
        text: str,
        lang: Literal["ta", "en"],
        latency_ms: dict[str, int],
    ) -> bytes | None:
        """Synthesize a Kural reply, store it as a turn and return the audio."""
        wav, audio_id, tts_ms = await speak_cached(
            db,
            self._providers.tts,
            text,
            lang,
            self._speaker_for(lang),
            encounter_id=enc.id,
        )
        repo.add_turn(
            enc.id,
            role="kural",
            text=text,
            lang=lang,
            audio_id=audio_id,
            latency_ms={**latency_ms, "tts": tts_ms},
        )
        return wav

    async def start_session(self, channel: str = "web") -> SessionReply:
        state, action = start()
        with self._session_factory() as db:
            repo = EncounterRepo(db)
            enc = repo.create_encounter(channel=channel, state=state.model_dump(mode="json"))
            wav = await self._speak_and_log(db, repo, enc, action.text, state.reply_lang, {})
            db.commit()
            return self._build_reply(enc, state, action.text, wav)

    async def handle_turn(
        self, session_id: str, audio: bytes, mime: str, turn_id: str | None = None
    ) -> SessionReply:
        recent = self._recent.get(session_id)
        if turn_id and recent and recent[0] == turn_id:
            return await asyncio.shield(recent[1])
        lock = self._locks.setdefault(session_id, asyncio.Lock())
        if lock.locked():
            raise SessionBusyError("Another turn is currently being processed for this session")
        await lock.acquire()
        task = asyncio.create_task(self._run_locked(lock, session_id, audio, mime))
        if turn_id:
            self._remember(session_id, turn_id, task)
        # Shielded: if the kiosk gives up on this request, the turn still finishes for its retry.
        return await asyncio.shield(task)

    async def _run_locked(
        self, lock: asyncio.Lock, session_id: str, audio: bytes, mime: str
    ) -> SessionReply:
        try:
            return await self._process_turn(session_id, audio, mime)
        finally:
            lock.release()

    def _remember(self, session_id: str, turn_id: str, task: asyncio.Task[SessionReply]) -> None:
        self._recent[session_id] = (turn_id, task)

        def forget() -> None:
            if self._recent.get(session_id, ("", task))[1] is task:
                self._recent.pop(session_id, None)

        def on_done(done: asyncio.Task[SessionReply]) -> None:
            # Only a successful reply is replayed. A failed turn (provider blip) must run again.
            if done.cancelled() or done.exception() is not None:
                forget()
            else:
                asyncio.get_running_loop().call_later(REPLAY_KEEP_S, forget)

        task.add_done_callback(on_done)

    async def _process_turn(self, session_id: str, audio: bytes, mime: str) -> SessionReply:
        uid = parse_session_id(session_id)
        wav16k = await to_wav16k(audio, mime=mime)

        with self._session_factory() as db:
            repo = EncounterRepo(db)
            enc, state = load_open_encounter(repo, uid)
            if repo.count_patient_turns_for_ist_day() >= self._settings.daily_turn_limit:
                return self._build_reply(enc, state, DAILY_LIMIT_TEXT, None)

            transcript, stt_ms = await self._record_patient_turn(
                db, repo, enc, state, audio, mime, wav16k
            )
            next_state, reply_text = await self._advance(db, repo, enc, state, transcript)
            wav = await self._speak_and_log(
                db, repo, enc, reply_text, next_state.reply_lang, {"stt": stt_ms}
            )
            db.commit()
            return self._build_reply(enc, next_state, reply_text, wav, heard_text=transcript)

    async def _record_patient_turn(
        self,
        db: Session,
        repo: EncounterRepo,
        enc: Encounter,
        state: IntakeState,
        audio: bytes,
        mime: str,
        wav16k: bytes,
    ) -> tuple[str, int]:
        """Store the patient audio, transcribe it and log the patient turn."""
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
        return transcript, stt_ms

    async def _advance(
        self,
        db: Session,
        repo: EncounterRepo,
        enc: Encounter,
        state: IntakeState,
        transcript: str,
    ) -> tuple[IntakeState, str]:
        """Run the state machine on one utterance and update the encounter."""
        llm_router = self._router_with_usage(db, enc.id)
        next_state, action, hits = await step(state, transcript, llm_router)
        if state.phase == "CONSENT" and next_state.phase == "INTAKE" and enc.consent_at is None:
            enc.consent_at = utcnow()
        if hits:
            enc.red_flags = [*enc.red_flags, *red_flag_entries(hits, transcript)]

        reply_text = await finalize_action(repo, enc, next_state, action, llm_router)
        enc.state = next_state.model_dump(mode="json")
        enc.reply_lang = next_state.reply_lang
        return next_state, reply_text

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
        uid = parse_session_id(session_id)
        with self._session_factory() as db:
            repo = EncounterRepo(db)
            enc, state = load_open_encounter(repo, uid)
            next_state, action = on_timeout(state, stage)
            if action.kind == "handoff":
                enc.status = "INCOMPLETE"
            enc.state = next_state.model_dump(mode="json")
            wav = await self._speak_and_log(
                db, repo, enc, action.text, next_state.reply_lang, {}
            )
            db.commit()
            return self._build_reply(enc, next_state, action.text, wav)
