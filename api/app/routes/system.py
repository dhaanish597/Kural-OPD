from __future__ import annotations

from collections.abc import Callable
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError

from app.config import Settings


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

    return router
