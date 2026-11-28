from __future__ import annotations

import time
from collections.abc import Awaitable, Callable
from typing import Literal

from pydantic import BaseModel

from app.domain.extraction import ExtractionResult, extract, write_readback_ta
from app.domain.redflags import RedFlagHit, detect
from app.domain.slots import IntakeState, apply_updates, next_slot
from app.domain.templates import TEMPLATES, say
from app.providers.base import ProviderError
from app.providers.llm_router import LLMRouter

SESSION_MAX_SECONDS = 600.0
SHORT_VALID_REPLIES = {
    "ஆமா",
    "இல்ல",
    "சரி",
    "வேண்டாம்",
    "yes",
    "no",
    "ok",
    "okay",
    "aama",
    "illa",
    "sari",
}


class Action(BaseModel):
    kind: Literal[
        "ask",
        "yn",
        "readback",
        "confirm_one",
        "finish",
        "escalate",
        "handoff",
        "medical_q",
        "didnt_hear",
    ]
    slot: str | None = None
    text: str


def _slot_question(slot: str, lang: Literal["ta", "en"], yn: bool = False) -> str:
    key = f"YN_{slot}" if yn and f"YN_{slot}" in TEMPLATES else f"Q_{slot}"
    return say(key, lang)


def start(now_ts: float | None = None) -> tuple[IntakeState, Action]:
    """Create initial CONSENT state and opening spoken prompt."""
    ts = now_ts if now_ts is not None else time.time()
    state = IntakeState(phase="CONSENT", started_at_ts=ts)
    return state, Action(kind="ask", slot=None, text=say("CONSENT", state.reply_lang))


def on_timeout(
    state: IntakeState, stage: Literal["replay", "final"]
) -> tuple[IntakeState, Action]:
    """Handle kiosk inactivity timeout (replay once, then handoff)."""
    next_state = state.model_copy(deep=True)
    if stage == "final":
        next_state.phase = "HANDOFF"
        return next_state, Action(
            kind="handoff", slot=None, text=say("HANDOFF", next_state.reply_lang)
        )
    if next_state.phase == "CONSENT":
        text = say("CONSENT", next_state.reply_lang)
    elif next_state.phase == "CORRECTION":
        text = say("CORRECTION_ASK", next_state.reply_lang)
    elif next_state.current_slot:
        text = _slot_question(next_state.current_slot, next_state.reply_lang)
    else:
        text = say("READBACK_SUFFIX", next_state.reply_lang)
    return next_state, Action(kind="ask", slot=next_state.current_slot, text=text)


def _is_too_short(transcript: str, phase: str) -> bool:
    words = transcript.strip().split()
    if not words:
        return True
    if len(words) >= 2:
        return False
    if phase in {"CONSENT", "READBACK"}:
        return False
    return words[0].casefold().strip(".,!?") not in SHORT_VALID_REPLIES


def _update_language(state: IntakeState, detected: str) -> bool:
    """Update reply_lang after 2 consecutive English turns. Return True if 'other' language."""
    if detected == "other":
        return True
    if detected == "en":
        state.english_streak += 1
        if state.english_streak >= 2:
            state.reply_lang = "en"
    else:
        state.english_streak = 0
    return False


async def _advance_or_readback(
    state: IntakeState, llm: LLMRouter, now_ts: float
) -> tuple[IntakeState, Action]:
    over_time = (
        state.started_at_ts is not None
        and (now_ts - state.started_at_ts) > SESSION_MAX_SECONDS
    )
    upcoming = None if over_time else next_slot(state)
    if upcoming is None:
        state.phase = "READBACK"
        state.current_slot = None
        text = await write_readback_ta(llm, state)
        return state, Action(kind="readback", slot=None, text=text)
    if state.current_slot is not None and upcoming != state.current_slot:
        if "chief_complaint" in state.answered or "chief_complaint" in state.unclear:
            state.follow_ups_asked += 1
    state.phase = "INTAKE"
    state.current_slot = upcoming
    return state, Action(
        kind="ask", slot=upcoming, text=_slot_question(upcoming, state.reply_lang)
    )


async def _handle_miss(
    state: IntakeState, llm: LLMRouter, now_ts: float
) -> tuple[IntakeState, Action]:
    slot = state.current_slot or "consent"
    count = state.misses.get(slot, 0) + 1
    state.misses[slot] = count
    if state.phase == "CONSENT":
        if count >= 3:
            state.phase = "HANDOFF"
            return state, Action(kind="handoff", text=say("HANDOFF", state.reply_lang))
        return state, Action(
            kind="didnt_hear",
            text=f"{say('DIDNT_HEAR', state.reply_lang)} {say('CONSENT', state.reply_lang)}",
        )
    if count == 1:
        return state, Action(
            kind="didnt_hear",
            slot=state.current_slot,
            text=f"{say('DIDNT_HEAR', state.reply_lang)} {_slot_question(slot, state.reply_lang)}",
        )
    if count == 2:
        return state, Action(
            kind="yn",
            slot=state.current_slot,
            text=_slot_question(slot, state.reply_lang, yn=True),
        )
    state.unclear.add(slot)
    return await _advance_or_readback(state, llm, now_ts)


def _medical_question_action(state: IntakeState) -> Action:
    q = (
        _slot_question(state.current_slot, state.reply_lang)
        if state.current_slot
        else say("CONSENT", state.reply_lang)
    )
    return Action(
        kind="medical_q",
        slot=state.current_slot,
        text=f"{say('MEDICAL_QUESTION', state.reply_lang)} {q}",
    )


async def _handle_consent(
    state: IntakeState, ext: ExtractionResult, llm: LLMRouter, now_ts: float
) -> tuple[IntakeState, Action]:
    if ext.consent == "no":
        state.phase = "HANDOFF"
        return state, Action(kind="handoff", text=say("HANDOFF", state.reply_lang))
    if ext.consent == "yes":
        return await _advance_or_readback(state, llm, now_ts)
    return await _handle_miss(state, llm, now_ts)


async def _handle_readback(
    state: IntakeState, ext: ExtractionResult, llm: LLMRouter, now_ts: float
) -> tuple[IntakeState, Action]:
    if ext.confirm == "yes":
        state.phase = "DONE"
        return state, Action(kind="finish", text="")
    if ext.confirm == "no":
        state.phase = "CORRECTION"
        return state, Action(kind="ask", text=say("CORRECTION_ASK", state.reply_lang))
    return await _handle_miss(state, llm, now_ts)


async def _handle_correction(
    state: IntakeState, ext: ExtractionResult, llm: LLMRouter, now_ts: float
) -> tuple[IntakeState, Action]:
    accepted = apply_updates(state, ext.updates)
    if not accepted:
        return await _handle_miss(state, llm, now_ts)
    slot = accepted[0]
    state.phase = "READBACK"
    suffix = say("READBACK_SUFFIX", state.reply_lang)
    val = state.filled.get(slot) or next(iter(ext.updates.values()), "")
    return state, Action(kind="confirm_one", slot=slot, text=f"{slot}: {val}. {suffix}")


async def _handle_intake(
    state: IntakeState, ext: ExtractionResult, llm: LLMRouter, now_ts: float
) -> tuple[IntakeState, Action]:
    accepted = apply_updates(state, ext.updates)
    if not accepted and (ext.updates or state.current_slot not in state.answered):
        return await _handle_miss(state, llm, now_ts)
    return await _advance_or_readback(state, llm, now_ts)


PhaseHandler = Callable[
    [IntakeState, ExtractionResult, LLMRouter, float], Awaitable[tuple[IntakeState, Action]]
]

_PHASE_HANDLERS: dict[str, PhaseHandler] = {
    "CONSENT": _handle_consent,
    "READBACK": _handle_readback,
    "CORRECTION": _handle_correction,
}


async def _handle_extraction(
    state: IntakeState, ext: ExtractionResult, llm: LLMRouter, now_ts: float
) -> tuple[IntakeState, Action]:
    if _update_language(state, ext.detected_language):
        state.phase = "HANDOFF"
        return state, Action(kind="handoff", text=say("OTHER_LANGUAGE", state.reply_lang))
    if ext.is_medical_question:
        return state, _medical_question_action(state)
    handler = _PHASE_HANDLERS.get(state.phase, _handle_intake)
    return await handler(state, ext, llm, now_ts)


async def step(
    state: IntakeState,
    transcript: str,
    llm: LLMRouter,
    now_ts: float | None = None,
) -> tuple[IntakeState, Action, list[RedFlagHit]]:
    """Advance the intake state machine by one patient utterance."""
    ts = now_ts if now_ts is not None else time.time()
    next_state = state.model_copy(deep=True)
    pregnant = next_state.filled.get("pregnant")
    hits = detect(transcript, pregnant=pregnant if isinstance(pregnant, bool) else None)
    if hits:
        next_state.phase = "ESCALATED"
        return next_state, Action(kind="escalate", text=say("RED_FLAG", next_state.reply_lang)), hits
    if _is_too_short(transcript, next_state.phase):
        next_state, action = await _handle_miss(next_state, llm, ts)
        return next_state, action, []
    try:
        ext = await extract(llm, transcript, next_state)
    except ProviderError:
        next_state, action = await _handle_miss(next_state, llm, ts)
        return next_state, action, []
    gloss_hits = detect(ext.gloss_en, pregnant=pregnant if isinstance(pregnant, bool) else None)
    if gloss_hits:
        next_state.phase = "ESCALATED"
        return (
            next_state,
            Action(kind="escalate", text=say("RED_FLAG", next_state.reply_lang)),
            gloss_hits,
        )
    next_state, action = await _handle_extraction(next_state, ext, llm, ts)
    return next_state, action, []
