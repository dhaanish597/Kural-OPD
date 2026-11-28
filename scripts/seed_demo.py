"""Seed 3 clearly synthetic OPD encounters (including 1 red flag) when SEED_DEMO=1.

Runs ONLY when SEED_DEMO=1. Never runs in normal production without explicit opt-in.
"""

from __future__ import annotations

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "api"))

from datetime import datetime

from sqlalchemy.orm import Session, sessionmaker

from app.config import Settings
from app.db.models import Encounter, utcnow
from app.db.repo import EncounterRepo
from app.db.session import create_db_engine, init_db, make_session_factory


def _demo_patient_1(now: datetime, token: int | None) -> Encounter:
    return (
        Encounter(
            status="AWAITING_DOCTOR",
            token_no=token,
            channel="web",
            reply_lang="ta",
            state={
                "phase": "DONE",
                "filled": {
                    "name": "Demo Patient 1 (Synthetic)",
                    "age": 64,
                    "chief_complaint_ta": "காய்ச்சல் மற்றும் இருமல்",
                    "chief_complaint_en": "fever and cough",
                    "duration_days": 2.0,
                    "severity": "moderate",
                    "associated_symptoms_en": ["night cough"],
                    "medications": [{"name": "Amlodipine", "missed": True}, {"name": "Dolo 650", "missed": False}],
                    "allergies_en": ["penicillin"],
                    "chronic_conditions_en": ["hypertension"],
                },
                "unclear": [],
            },
            red_flags=[],
            summary_en="Synthetic demo patient (64y) with 2 days of fever and night cough; missed BP tablet.",
            quotes=[{"ta": "2 நாளா fever இருக்கு, BP மாத்திரை miss பண்ணிட்டேன்", "en": "Fever for 2 days, missed BP tablet"}],
            created_at=now,
            updated_at=now,
        )
    )


def _demo_patient_2(now: datetime, token: int | None) -> Encounter:
    return (
        Encounter(
            status="AWAITING_DOCTOR",
            token_no=token,
            channel="web",
            reply_lang="ta",
            state={
                "phase": "DONE",
                "filled": {
                    "name": "Demo Patient 2 (Synthetic)",
                    "age": 48,
                    "chief_complaint_ta": "தலைவலி",
                    "chief_complaint_en": "headache",
                    "duration_days": 5.0,
                    "severity": "mild",
                    "associated_symptoms_en": [],
                    "medications": [{"name": "Metformin", "missed": False}],
                    "allergies_en": [],
                    "chronic_conditions_en": ["diabetes"],
                },
                "unclear": ["associated_symptoms"],
            },
            red_flags=[],
            summary_en="Synthetic demo patient (48y) with mild headache for 5 days; takes Metformin regularly.",
            quotes=[{"ta": "5 நாளா கொஞ்சம் தலைவலி இருக்கு", "en": "Mild headache for 5 days"}],
            created_at=now,
            updated_at=now,
        )
    )


def _demo_red_flag(now: datetime, token: int | None) -> Encounter:
    return (
        Encounter(
            status="RED_FLAG",
            token_no=None,
            channel="web",
            reply_lang="ta",
            state={
                "phase": "ESCALATED",
                "filled": {
                    "name": "Demo Red Flag (Synthetic)",
                    "age": 59,
                    "chief_complaint_ta": "நெஞ்சு வலி",
                    "chief_complaint_en": "chest pain",
                },
                "unclear": [],
            },
            red_flags=[
                {
                    "category": "chest_pain",
                    "term": "நெஞ்சு வலி",
                    "utterance": "அம்மா நெஞ்சு வலிக்குது",
                    "at": now.isoformat(),
                }
            ],
            summary_en="Synthetic red-flag demo encounter escalated for chest pain.",
            quotes=[{"ta": "அம்மா நெஞ்சு வலிக்குது", "en": "Having chest pain"}],
            created_at=now,
            updated_at=now,
        )
    )


def seed_database(session_factory: sessionmaker[Session], seed_demo: int) -> int:
    """Insert 3 synthetic encounters when seed_demo == 1. Returns count inserted.

    Token numbers continue from today's highest token so seeding never duplicates one.
    """
    if seed_demo != 1:
        return 0
    now = utcnow()
    with session_factory() as db:
        first = EncounterRepo(db).next_token_for_ist_day(now)
        samples = [_demo_patient_1(now, first), _demo_patient_2(now, first + 1), _demo_red_flag(now, None)]
        db.add_all(samples)
        db.commit()
    return len(samples)


def main() -> int:
    settings = Settings(_env_file=REPO_ROOT / ".env")
    if settings.seed_demo != 1:
        print("SEED_DEMO is not 1; skipping synthetic seed.")
        return 0
    engine = create_db_engine(settings.database_url)
    init_db(engine)
    count = seed_database(make_session_factory(engine), settings.seed_demo)
    print(f"Seeded {count} synthetic demo encounters.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
