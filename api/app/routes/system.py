from __future__ import annotations

from collections.abc import Callable
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.config import Settings
from app.db.models import AudioBlob


class ProvidersStatus(BaseModel):
    stt: bool
    tts: bool
    llm: Literal["gemini", "groq"] | None


class HealthResponse(BaseModel):
    status: Literal["ok"]
    db: bool
    providers: ProvidersStatus


def check_db(database_url: str) -> bool:
    """Return True if Postgres responds to SELECT 1 within 2 seconds."""
    engine = create_engine(
        database_url,
        pool_pre_ping=True,
        connect_args={"connect_timeout": 2},
    )
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except (SQLAlchemyError, OSError):
        return False
    finally:
        engine.dispose()


def create_system_router(
    settings: Settings,
    check_db_fn: Callable[[str], bool] = check_db,
    session_factory: sessionmaker[Session] | None = None,
) -> APIRouter:
    router = APIRouter(prefix="/api", tags=["system"])

    @router.get("/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        status = settings.providers_status()
        return HealthResponse(
            status="ok",
            db=check_db_fn(settings.database_url),
            providers=ProvidersStatus(
                stt=bool(status["stt"]),
                tts=bool(status["tts"]),
                llm=status["llm"] if isinstance(status["llm"], str) else None,
            ),
        )

    @router.get("/audio/{audio_id}")
    def get_audio(audio_id: str) -> Response:
        if session_factory is None:
            raise HTTPException(status_code=404, detail="Audio not found")
        try:
            uid = UUID(audio_id)
        except ValueError as exc:
            raise HTTPException(status_code=404, detail="Audio not found") from exc
        with session_factory() as db:
            blob = db.get(AudioBlob, uid)
            if blob is None:
                raise HTTPException(status_code=404, detail="Audio not found")
            return Response(content=blob.bytes, media_type=blob.mime)

    return router
