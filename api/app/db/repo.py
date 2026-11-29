from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import AudioBlob, Encounter, Turn, UsageEvent, utcnow

IST = ZoneInfo("Asia/Kolkata")


def ist_day_bounds_utc(now_utc: datetime | None = None) -> tuple[datetime, datetime]:
    """Start and end (UTC) of the IST calendar day that contains now_utc."""
    ref = now_utc or utcnow()
    if ref.tzinfo is None:
        ref = ref.replace(tzinfo=timezone.utc)
    start_ist = ref.astimezone(IST).replace(hour=0, minute=0, second=0, microsecond=0)
    end_ist = start_ist + timedelta(days=1)
    return start_ist.astimezone(timezone.utc), end_ist.astimezone(timezone.utc)


class EncounterRepo:
    def __init__(self, db: Session) -> None:
        self._db = db

    def save_audio(self, mime: str, data: bytes) -> UUID:
        blob = AudioBlob(mime=mime, bytes=data)
        self._db.add(blob)
        self._db.flush()
        return blob.id

    def get_audio(self, audio_id: UUID) -> AudioBlob | None:
        return self._db.get(AudioBlob, audio_id)

    def create_encounter(self, channel: str, state: dict[str, Any]) -> Encounter:
        enc = Encounter(
            channel=channel,
            status="IN_PROGRESS",
            reply_lang=str(state.get("reply_lang", "ta")),
            state=state,
            red_flags=[],
            quotes=[],
        )
        self._db.add(enc)
        self._db.flush()
        return enc

    def get_encounter(self, encounter_id: UUID) -> Encounter | None:
        return self._db.get(Encounter, encounter_id)

    def add_turn(
        self,
        encounter_id: UUID,
        role: str,
        text: str,
        lang: str | None = None,
        audio_id: UUID | None = None,
        latency_ms: dict[str, Any] | None = None,
    ) -> Turn:
        count = self._db.scalar(
            select(func.count()).select_from(Turn).where(Turn.encounter_id == encounter_id)
        )
        turn = Turn(
            encounter_id=encounter_id,
            idx=int(count or 0),
            role=role,
            text=text,
            lang=lang,
            audio_id=audio_id,
            latency_ms=latency_ms,
        )
        self._db.add(turn)
        self._db.flush()
        return turn

    def get_turns(self, encounter_id: UUID) -> list[Turn]:
        rows = self._db.scalars(
            select(Turn).where(Turn.encounter_id == encounter_id).order_by(Turn.idx.asc())
        ).all()
        return list(rows)

    def next_token_for_ist_day(self, now_utc: datetime | None = None) -> int:
        """Compute max token_no + 1 for the current calendar day in IST (UTC+05:30)."""
        ref = now_utc or utcnow()
        if ref.tzinfo is None:
            ref = ref.replace(tzinfo=timezone.utc)
        now_ist = ref.astimezone(IST)
        start_ist = now_ist.replace(hour=0, minute=0, second=0, microsecond=0)
        end_ist = start_ist + timedelta(days=1)
        start_utc = start_ist.astimezone(timezone.utc)
        end_utc = end_ist.astimezone(timezone.utc)

        max_token = self._db.scalar(
            select(func.max(Encounter.token_no)).where(
                Encounter.created_at >= start_utc,
                Encounter.created_at < end_utc,
                Encounter.token_no.is_not(None),
            )
        )
        return int(max_token or 0) + 1

    def count_patient_turns_for_ist_day(self, now_utc: datetime | None = None) -> int:
        """Count patient turns recorded during the current IST calendar day."""
        start, end = ist_day_bounds_utc(now_utc)
        count = self._db.scalar(
            select(func.count())
            .select_from(Turn)
            .where(Turn.role == "patient", Turn.created_at >= start, Turn.created_at < end)
        )
        return int(count or 0)

    def count_encounters_for_ist_day(self, now_utc: datetime | None = None) -> int:
        """Count encounters (kiosk sessions) created during the current IST calendar day."""
        start, end = ist_day_bounds_utc(now_utc)
        count = self._db.scalar(
            select(func.count())
            .select_from(Encounter)
            .where(Encounter.created_at >= start, Encounter.created_at < end)
        )
        return int(count or 0)

    def count_usage_events_for_ist_day(self, now_utc: datetime | None = None) -> int:
        """Count provider calls (STT, TTS, LLM) logged during the current IST calendar day."""
        start, end = ist_day_bounds_utc(now_utc)
        count = self._db.scalar(
            select(func.count())
            .select_from(UsageEvent)
            .where(UsageEvent.created_at >= start, UsageEvent.created_at < end)
        )
        return int(count or 0)
