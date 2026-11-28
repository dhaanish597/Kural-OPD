from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from app.audio.convert import AudioError
from app.config import Settings
from app.providers.base import ProviderError
from app.routes.auth import make_staff_pin_guard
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


def create_advice_router(
    settings: Settings,
    advice_service: AdviceService,
) -> APIRouter:
    guard = make_staff_pin_guard(settings)
    router = APIRouter(prefix="/api", tags=["advice"])

    @router.post(
        "/encounters/{encounter_id}/advice/draft",
        response_model=AdviceDraftResponse,
        dependencies=[Depends(guard)],
    )
    async def draft_advice(encounter_id: str, request: Request) -> AdviceDraftResponse:
        content_type = (request.headers.get("content-type") or "").lower()
        advice_en: str | None = None
        audio_bytes: bytes | None = None
        audio_mime = "audio/wav"

        if "multipart/form-data" in content_type:
            form = await request.form()
            raw_text = form.get("advice_en")
            if isinstance(raw_text, str) and raw_text.strip():
                advice_en = raw_text
            upload = form.get("audio")
            if upload is not None and hasattr(upload, "read"):
                audio_bytes = await upload.read()
                audio_mime = getattr(upload, "content_type", None) or "audio/wav"
        else:
            body = await request.json()
            advice_en = body.get("advice_en") if isinstance(body, dict) else None

        try:
            return await advice_service.draft(
                encounter_id,
                advice_en=advice_en,
                audio=audio_bytes,
                mime=audio_mime,
            )
        except AdviceNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except (AudioError, ValueError) as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        except ProviderError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

    @router.post(
        "/encounters/{encounter_id}/advice/send",
        response_model=AdviceSendResponse,
        dependencies=[Depends(guard)],
    )
    async def send_advice(encounter_id: str, body: AdviceSendRequest) -> AdviceSendResponse:
        try:
            return await advice_service.send(encounter_id, body.advice_ta)
        except AdviceNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except AdviceSafetyError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc

    @router.get("/advice/{code}", response_model=PublicAdviceResponse)
    def get_public_advice(code: str) -> PublicAdviceResponse:
        try:
            return advice_service.get_public_advice(code)
        except AdviceNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc

    return router
