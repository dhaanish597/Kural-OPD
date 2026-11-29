from __future__ import annotations

from dataclasses import dataclass

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from app.audio.convert import MAX_AUDIO_BYTES, AudioError
from app.config import Settings
from app.providers.base import ProviderError
from app.routes.auth import make_staff_pin_guard
from app.services.daily_caps import DailyCaps, DailyLimitError
from app.services.advice_service import (
    AdviceDraftResponse,
    AdviceNotFoundError,
    AdviceSafetyError,
    AdviceSendResponse,
    AdviceService,
    PublicAdviceResponse,
)


class AdviceSendRequest(BaseModel):
    advice_ta: str


@dataclass(frozen=True)
class _DraftInput:
    advice_en: str | None
    audio: bytes | None
    mime: str


async def _read_draft_input(request: Request) -> _DraftInput:
    """Read typed advice and optional dictation audio from a multipart or JSON body."""
    content_type = (request.headers.get("content-type") or "").lower()
    if "multipart/form-data" not in content_type:
        body = await request.json()
        advice_en = body.get("advice_en") if isinstance(body, dict) else None
        return _DraftInput(advice_en=advice_en, audio=None, mime="audio/wav")

    form = await request.form()
    raw_text = form.get("advice_en")
    advice_en = raw_text if isinstance(raw_text, str) and raw_text.strip() else None
    upload = form.get("audio")
    if upload is not None and hasattr(upload, "read"):
        audio_bytes = await upload.read(MAX_AUDIO_BYTES + 1)
        audio_mime = getattr(upload, "content_type", None) or "audio/wav"
        return _DraftInput(advice_en=advice_en, audio=audio_bytes, mime=audio_mime)
    return _DraftInput(advice_en=advice_en, audio=None, mime="audio/wav")


async def _draft(
    advice_service: AdviceService, encounter_id: str, data: _DraftInput
) -> AdviceDraftResponse:
    try:
        return await advice_service.draft(
            encounter_id,
            advice_en=data.advice_en,
            audio=data.audio,
            mime=data.mime,
        )
    except AdviceNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except (AudioError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


async def _send(
    advice_service: AdviceService, encounter_id: str, advice_ta: str
) -> AdviceSendResponse:
    try:
        return await advice_service.send(encounter_id, advice_ta)
    except AdviceNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except AdviceSafetyError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


def _public_advice(advice_service: AdviceService, code: str) -> PublicAdviceResponse:
    try:
        return advice_service.get_public_advice(code)
    except AdviceNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


def _check_cap(caps: DailyCaps) -> None:
    try:
        caps.check_provider_calls()
    except DailyLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc


def create_advice_router(
    settings: Settings,
    advice_service: AdviceService,
    caps: DailyCaps,
) -> APIRouter:
    guard = make_staff_pin_guard(settings)
    router = APIRouter(prefix="/api", tags=["advice"])

    @router.post(
        "/encounters/{encounter_id}/advice/draft",
        response_model=AdviceDraftResponse,
        dependencies=[Depends(guard)],
    )
    async def draft_advice(encounter_id: str, request: Request) -> AdviceDraftResponse:
        _check_cap(caps)
        data = await _read_draft_input(request)
        return await _draft(advice_service, encounter_id, data)

    @router.post(
        "/encounters/{encounter_id}/advice/send",
        response_model=AdviceSendResponse,
        dependencies=[Depends(guard)],
    )
    async def send_advice(encounter_id: str, body: AdviceSendRequest) -> AdviceSendResponse:
        _check_cap(caps)
        return await _send(advice_service, encounter_id, body.advice_ta)

    @router.get("/advice/{code}", response_model=PublicAdviceResponse)
    def get_public_advice(code: str) -> PublicAdviceResponse:
        return _public_advice(advice_service, code)

    return router
