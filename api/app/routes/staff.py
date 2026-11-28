from __future__ import annotations

from datetime import timedelta, timezone
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.config import Settings
from app.db.models import Encounter, utcnow
from app.db.repo import EncounterRepo, IST
from app.routes.auth import make_staff_pin_guard


class QueueItem(BaseModel):
    id: str
    token_no: int | None
    name: str | None
    age: int | None
    status: str
    red_flag: bool
    alert_dismissed: bool
    chief_complaint_en: str | None
    created_at: str


class TurnView(BaseModel):
    id: str
    idx: int
    role: str
    text: str
    lang: str | None
    audio_id: str | None
    created_at: str


class EncounterCard(BaseModel):
    id: str
    token_no: int | None
    status: str
    name: str | None
    age: int | None
    sex: str | None
    pregnant: bool | None
    chief_complaint_ta: str | None
    chief_complaint_en: str | None
    duration_days: float | None
    severity: str | None
    associated_symptoms_en: list[str]
    medications: list[dict[str, Any]]
    allergies_en: list[str]
    chronic_conditions_en: list[str]
    red_flags: list[dict[str, Any]]
    unclear: list[str]
    quotes: list[dict[str, Any]]
    summary_en: str | None
    advice_en: str | None
    advice_ta: str | None
    advice_code: str | None
    turns: list[TurnView]


def _ist_today_bounds_utc():
    now_ist = utcnow().astimezone(IST)
    start_ist = now_ist.replace(hour=0, minute=0, second=0, microsecond=0)
    end_ist = start_ist + timedelta(days=1)
    return start_ist.astimezone(timezone.utc), end_ist.astimezone(timezone.utc)


def _parse_uuid(raw_id: str) -> UUID:
    try:
        return UUID(raw_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Encounter not found") from exc


def create_staff_router(
    settings: Settings,
    session_factory: sessionmaker[Session],
) -> APIRouter:
    guard = make_staff_pin_guard(settings)
    router = APIRouter(prefix="/api", tags=["staff"], dependencies=[Depends(guard)])

    @router.get("/queue", response_model=list[QueueItem])
    def get_queue() -> list[QueueItem]:
        start_utc, end_utc = _ist_today_bounds_utc()
        with session_factory() as db:
            rows = db.scalars(
                select(Encounter)
                .where(Encounter.created_at >= start_utc, Encounter.created_at < end_utc)
                .order_by(Encounter.created_at.desc())
            ).all()
            items: list[QueueItem] = []
            for enc in rows:
                filled = (enc.state or {}).get("filled") or {}
                items.append(
                    QueueItem(
                        id=str(enc.id),
                        token_no=enc.token_no,
                        name=filled.get("name"),
                        age=filled.get("age"),
                        status=enc.status,
                        red_flag=enc.status == "RED_FLAG" or bool(enc.red_flags),
                        alert_dismissed=enc.alert_dismissed_at is not None,
                        chief_complaint_en=filled.get("chief_complaint_en"),
                        created_at=enc.created_at.isoformat(),
                    )
                )
            return items

    @router.post("/encounters/{encounter_id}/dismiss-alert")
    def dismiss_alert(encounter_id: str) -> dict[str, bool]:
        uid = _parse_uuid(encounter_id)
        with session_factory() as db:
            enc = db.get(Encounter, uid)
            if enc is None:
                raise HTTPException(status_code=404, detail="Encounter not found")
            enc.alert_dismissed_at = utcnow()
            db.commit()
            return {"ok": True}

    @router.get("/encounters/{encounter_id}", response_model=EncounterCard)
    def get_encounter_card(encounter_id: str) -> EncounterCard:
        uid = _parse_uuid(encounter_id)
        with session_factory() as db:
            repo = EncounterRepo(db)
            enc = repo.get_encounter(uid)
            if enc is None:
                raise HTTPException(status_code=404, detail="Encounter not found")
            state_dict = enc.state or {}
            filled = state_dict.get("filled") or {}
            turns = repo.get_turns(enc.id)
            return EncounterCard(
                id=str(enc.id),
                token_no=enc.token_no,
                status=enc.status,
                name=filled.get("name"),
                age=filled.get("age"),
                sex=filled.get("sex"),
                pregnant=filled.get("pregnant"),
                chief_complaint_ta=filled.get("chief_complaint_ta"),
                chief_complaint_en=filled.get("chief_complaint_en"),
                duration_days=filled.get("duration_days"),
                severity=filled.get("severity"),
                associated_symptoms_en=list(filled.get("associated_symptoms_en") or []),
                medications=list(filled.get("medications") or []),
                allergies_en=list(filled.get("allergies_en") or []),
                chronic_conditions_en=list(filled.get("chronic_conditions_en") or []),
                red_flags=list(enc.red_flags or []),
                unclear=list(state_dict.get("unclear") or []),
                quotes=list(enc.quotes or []),
                summary_en=enc.summary_en,
                advice_en=enc.advice_en,
                advice_ta=enc.advice_ta,
                advice_code=enc.advice_code,
                turns=[
                    TurnView(
                        id=str(t.id),
                        idx=t.idx,
                        role=t.role,
                        text=t.text,
                        lang=t.lang,
                        audio_id=str(t.audio_id) if t.audio_id else None,
                        created_at=t.created_at.isoformat(),
                    )
                    for t in turns
                ],
            )

    return router
