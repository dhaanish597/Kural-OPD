from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.audio.convert import MAX_AUDIO_BYTES, AudioError
from app.services.daily_caps import DailyCaps, DailyLimitError
from app.services.turn_service import (
    SessionBusyError,
    SessionFinishedError,
    SessionNotFoundError,
    SessionReply,
    TurnService,
)


class CreateSessionRequest(BaseModel):
    channel: Literal["web", "phone"] = "web"


class TimeoutRequest(BaseModel):
    stage: Literal["replay", "final"]


def create_sessions_router(turn_service: TurnService, caps: DailyCaps) -> APIRouter:
    router = APIRouter(prefix="/api/sessions", tags=["sessions"])

    @router.post("", response_model=SessionReply)
    async def start_session(body: CreateSessionRequest) -> SessionReply:
        try:
            caps.check_sessions()
        except DailyLimitError as exc:
            raise HTTPException(status_code=429, detail=str(exc)) from exc
        return await turn_service.start_session(channel=body.channel)

    @router.post("/{session_id}/turns", response_model=SessionReply)
    async def submit_turn(
        session_id: str,
        audio: UploadFile = File(...),
        turn_id: str | None = Form(default=None, max_length=64),
    ) -> SessionReply:
        data = await audio.read(MAX_AUDIO_BYTES + 1)
        mime = audio.content_type or "application/octet-stream"
        try:
            return await turn_service.handle_turn(session_id, data, mime, turn_id)
        except AudioError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except SessionNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except (SessionFinishedError, SessionBusyError) as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from exc

    @router.post("/{session_id}/timeout", response_model=SessionReply)
    async def submit_timeout(session_id: str, body: TimeoutRequest) -> SessionReply:
        try:
            return await turn_service.handle_timeout(session_id, body.stage)
        except SessionNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except SessionFinishedError as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from exc

    return router
