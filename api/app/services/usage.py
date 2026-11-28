from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal
from uuid import UUID


@dataclass(frozen=True)
class UsageEntry:
    provider: str
    op: Literal["stt", "tts", "llm"]
    model: str
    ok: bool
    ms: int
    units: int
    encounter_id: UUID | None = None


def record_usage(
    session: Any,
    provider: str,
    op: Literal["stt", "tts", "llm"],
    model: str,
    ok: bool,
    ms: int,
    units: int,
    encounter_id: UUID | None = None,
) -> UsageEntry:
    """Persist a UsageEvent row if a DB session is provided, and return the immutable entry."""
    entry = UsageEntry(
        provider=provider,
        op=op,
        model=model,
        ok=ok,
        ms=ms,
        units=units,
        encounter_id=encounter_id,
    )
    if session is not None:
        from app.db.models import UsageEvent

        session.add(
            UsageEvent(
                provider=entry.provider,
                op=entry.op,
                model=entry.model,
                ok=entry.ok,
                ms=entry.ms,
                units=entry.units,
                encounter_id=entry.encounter_id,
            )
        )
    return entry
