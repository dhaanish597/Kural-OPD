from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from tests.db_helpers import fresh_test_engine
from app.config import Settings
from app.db.models import AudioBlob, Encounter, Turn, utcnow
from app.db.session import create_db_engine, init_db, make_session_factory
from app.main import create_app
from app.providers.base import Providers
from app.providers.fakes import FakeLLM, FakeSTT, FakeTTS
from app.providers.llm_router import LLMRouter


def _make_seeded_client(staff_pin: str = ""):
    engine = fresh_test_engine()
    init_db(engine)
    factory = make_session_factory(engine)
    now = utcnow()
    yesterday = now - timedelta(days=2)

    with factory() as db:
        blob = AudioBlob(mime="audio/wav", bytes=b"RIFFDEMO")
        db.add(blob)
        db.flush()

        old_enc = Encounter(
            status="AWAITING_DOCTOR",
            token_no=99,
            state={"filled": {"name": "OldPatient", "age": 70, "chief_complaint_en": "old"}},
            red_flags=[],
            quotes=[],
            created_at=yesterday,
            updated_at=yesterday,
        )
        normal_enc = Encounter(
            status="AWAITING_DOCTOR",
            token_no=1,
            state={
                "filled": {
                    "name": "Murugan",
                    "age": 64,
                    "chief_complaint_ta": "காய்ச்சல்",
                    "chief_complaint_en": "fever",
                    "duration_days": 2.0,
                    "severity": "moderate",
                    "associated_symptoms_en": ["cough"],
                    "medications": [{"name": "BP tablet", "missed": True}],
                    "allergies_en": ["penicillin"],
                    "chronic_conditions_en": ["hypertension"],
                },
                "unclear": ["associated_symptoms"],
            },
            red_flags=[],
            summary_en="Murugan (64y) presents with fever for 2 days.",
            quotes=[{"ta": "2 நாளா fever", "en": "Fever for 2 days"}],
            created_at=now - timedelta(minutes=5),
            updated_at=now - timedelta(minutes=5),
        )
        rf_enc = Encounter(
            status="RED_FLAG",
            token_no=None,
            state={"filled": {"name": "Lakshmi", "age": 58, "chief_complaint_en": "chest pain"}},
            red_flags=[{"category": "chest_pain", "term": "நெஞ்சு வலி", "utterance": "நெஞ்சு வலிக்குது", "at": now.isoformat()}],
            quotes=[],
            created_at=now,
            updated_at=now,
        )
        db.add_all([old_enc, normal_enc, rf_enc])
        db.flush()
        db.add(
            Turn(
                encounter_id=normal_enc.id,
                idx=0,
                role="patient",
                text="2 நாளா fever",
                lang="ta",
                audio_id=blob.id,
            )
        )
        db.commit()
        ids = {
            "normal": str(normal_enc.id),
            "red_flag": str(rf_enc.id),
            "audio": str(blob.id),
        }

    cfg = Settings(_env_file=None, staff_pin=staff_pin)
    providers = Providers(
        stt=FakeSTT(),
        tts=FakeTTS(),
        llm=LLMRouter(primary=FakeLLM(result={}), fallback=None),
    )
    app = create_app(
        settings=cfg,
        check_db_fn=lambda _: True,
        session_factory=factory,
        providers=providers,
    )
    return TestClient(app), ids


def test_queue_today_only_newest_first() -> None:
    client, ids = _make_seeded_client()
    q = client.get("/api/queue").json()
    assert len(q) == 2
    assert q[0]["id"] == ids["red_flag"]
    assert q[1]["id"] == ids["normal"]


def test_red_flag_row_flags_and_dismiss_clears() -> None:
    client, _ = _make_seeded_client()
    q = client.get("/api/queue").json()
    rf = next(x for x in q if x["red_flag"])
    assert rf["alert_dismissed"] is False

    res = client.post(f"/api/encounters/{rf['id']}/dismiss-alert")
    assert res.status_code == 200 and res.json() == {"ok": True}

    q2 = client.get("/api/queue").json()
    assert next(x for x in q2 if x["id"] == rf["id"])["alert_dismissed"] is True


def test_staff_pin_enforced_when_set() -> None:
    client, ids = _make_seeded_client(staff_pin="1234")
    assert client.get("/api/queue").status_code == 401
    assert client.get(f"/api/encounters/{ids['normal']}").status_code == 401
    assert client.post(f"/api/encounters/{ids['red_flag']}/dismiss-alert").status_code == 401

    headers = {"X-Staff-Pin": "1234"}
    assert client.get("/api/queue", headers=headers).status_code == 200
    assert client.get(f"/api/encounters/{ids['normal']}", headers=headers).status_code == 200


def test_card_contains_all_sections_and_audio_endpoint_serves_bytes() -> None:
    client, ids = _make_seeded_client()
    card = client.get(f"/api/encounters/{ids['normal']}").json()
    required = {
        "chief_complaint_en",
        "duration_days",
        "severity",
        "medications",
        "allergies_en",
        "chronic_conditions_en",
        "red_flags",
        "unclear",
        "quotes",
        "summary_en",
        "turns",
    }
    assert required <= set(card.keys())
    assert card["medications"][0]["missed"] is True
    assert "associated_symptoms" in card["unclear"]
    assert len(card["turns"]) == 1

    audio_resp = client.get(f"/api/audio/{ids['audio']}")
    assert audio_resp.status_code == 200
    assert audio_resp.headers["content-type"].startswith("audio/wav")
    assert audio_resp.content == b"RIFFDEMO"
