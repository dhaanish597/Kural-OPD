from __future__ import annotations

from collections import defaultdict
from collections.abc import Callable
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy import create_engine, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.config import Settings
from app.db.models import AudioBlob, UsageEvent


class ProvidersStatus(BaseModel):
    stt: bool
    tts: bool
    llm: Literal["gemini", "groq"] | None


class HealthResponse(BaseModel):
    status: Literal["ok"]
    db: bool
    providers: ProvidersStatus


class MetricRow(BaseModel):
    provider: str
    op: str
    count: int
    ok_rate: float
    p50_ms: int
    p95_ms: int
    units: int


def _percentile(sorted_vals: list[int], pct: float) -> int:
    if not sorted_vals:
        return 0
    idx = min(len(sorted_vals) - 1, max(0, int((len(sorted_vals) - 1) * pct)))
    return sorted_vals[idx]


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


def _health(settings: Settings, check_db_fn: Callable[[str], bool]) -> HealthResponse:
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


def _load_audio(session_factory: sessionmaker[Session] | None, audio_id: str) -> Response:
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


def _metric_row(provider: str, op: str, items: list[UsageEvent]) -> MetricRow:
    ok_items = [e for e in items if e.ok]
    latencies = sorted(e.ms for e in ok_items)
    return MetricRow(
        provider=provider,
        op=op,
        count=len(items),
        ok_rate=round(len(ok_items) / len(items), 3),
        p50_ms=_percentile(latencies, 0.50),
        p95_ms=_percentile(latencies, 0.95),
        units=sum(e.units for e in items),
    )


def _metrics(session_factory: sessionmaker[Session] | None) -> list[MetricRow]:
    if session_factory is None:
        return []
    with session_factory() as db:
        events = db.scalars(select(UsageEvent)).all()
    grouped: dict[tuple[str, str], list[UsageEvent]] = defaultdict(list)
    for ev in events:
        grouped[(ev.provider, ev.op)].append(ev)
    return [_metric_row(provider, op, items) for (provider, op), items in sorted(grouped.items())]


def create_system_router(
    settings: Settings,
    check_db_fn: Callable[[str], bool] = check_db,
    session_factory: sessionmaker[Session] | None = None,
) -> APIRouter:
    router = APIRouter(prefix="/api", tags=["system"])

    @router.get("/health", response_model=HealthResponse)
    def health() -> HealthResponse:
        return _health(settings, check_db_fn)

    @router.get("/audio/{audio_id}")
    def get_audio(audio_id: str) -> Response:
        return _load_audio(session_factory, audio_id)

    @router.get("/metrics", response_model=list[MetricRow])
    def get_metrics() -> list[MetricRow]:
        return _metrics(session_factory)

    return router
