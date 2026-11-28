from __future__ import annotations

from typing import Literal

from pydantic import BaseModel

from app.domain.slots import MAX_FOLLOW_UPS


class SessionNotFoundError(Exception):
    """Raised when a session ID does not exist."""


class SessionFinishedError(Exception):
    """Raised when a turn is submitted to an already finished session."""


class SessionBusyError(Exception):
    """Raised when two requests attempt to advance the same session concurrently."""


class ReplyPayload(BaseModel):
    text: str
    lang: Literal["ta", "en"]
    audio_b64: str | None
    audio_mime: str = "audio/wav"


class StateSummary(BaseModel):
    phase: str
    current_slot: str | None
    follow_ups_asked: int
    max_follow_ups: int = MAX_FOLLOW_UPS
    token_no: int | None
    red_flag: bool
    done: bool


class SessionReply(BaseModel):
    session_id: str
    reply: ReplyPayload
    heard_text: str | None = None
    state: StateSummary
    providers_missing: list[str]
