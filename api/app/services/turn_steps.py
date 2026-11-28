"""Small, stateless steps used by TurnService to process one kiosk turn."""

from __future__ import annotations

import base64
from typing import Any
from uuid import UUID

from app.db.models import Encounter, utcnow
from app.db.repo import EncounterRepo
from app.domain.extraction import write_summary_en
from app.domain.redflags import RedFlagHit
from app.domain.slots import IntakeState
from app.domain.state import Action
from app.domain.templates import say
from app.providers.llm_router import LLMRouter
from app.services.schemas import (
    ReplyPayload,
    SessionFinishedError,
    SessionNotFoundError,
    SessionReply,
    StateSummary,
)

TERMINAL_PHASES = {"DONE", "ESCALATED", "HANDOFF"}
DAILY_LIMIT_TEXT = (
    "இன்றைய டெமோ வரம்பு முடிந்துவிட்டது, நாளை முயற்சிக்கவும். "
    "Demo limit reached, please try tomorrow."
)


def parse_session_id(session_id: str) -> UUID:
    try:
        return UUID(session_id)
    except ValueError as exc:
        raise SessionNotFoundError("Invalid session id") from exc


def load_open_encounter(repo: EncounterRepo, uid: UUID) -> tuple[Encounter, IntakeState]:
    """Return the encounter and its state, or raise if it is missing or finished."""
    enc = repo.get_encounter(uid)
    if enc is None:
        raise SessionNotFoundError("Session not found")
    state = IntakeState.model_validate(enc.state)
    if state.phase in TERMINAL_PHASES:
        raise SessionFinishedError("Session is already finished")
    return enc, state


def red_flag_entries(hits: list[RedFlagHit], transcript: str) -> list[dict[str, Any]]:
    now_iso = utcnow().isoformat()
    return [
        {"category": h.category, "term": h.term, "utterance": transcript, "at": now_iso}
        for h in hits
    ]


async def finalize_action(
    repo: EncounterRepo,
    enc: Encounter,
    state: IntakeState,
    action: Action,
    llm_router: LLMRouter,
) -> str:
    """Apply the encounter status change for an action and return the reply text."""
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


def build_reply(
    enc: Encounter,
    state: IntakeState,
    text: str,
    audio: bytes | None,
    providers_missing: list[str],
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
        providers_missing=providers_missing,
    )
