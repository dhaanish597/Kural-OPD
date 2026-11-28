from __future__ import annotations

import io
import sys
import wave
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import Settings
from app.db.models import Encounter, UsageEvent
from app.db.session import create_db_engine, init_db, make_session_factory
from app.main import create_app
from app.providers.base import Providers
from app.providers.fakes import FakeLLM, FakeSTT, FakeTTS
from app.providers.llm_router import LLMRouter

REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO_ROOT))


def _silent_wav() -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b"\x00\x00" * 3200)
    return buf.getvalue()


def test_daily_limit_returns_polite_reply() -> None:
    engine = create_db_engine("sqlite:///:memory:")
    init_db(engine)
    factory = make_session_factory(engine)
    llm = FakeLLM(
        result={
            "updates": {},
            "gloss_en": "yes",
            "quote_ta": None,
            "is_medical_question": False,
            "consent": "yes",
            "confirm": None,
            "detected_language": "ta",
        }
    )
    cfg = Settings(
        _env_file=None,
        sarvam_api_key="fake-s",
        gemini_api_key="fake-g",
        daily_turn_limit=1,
    )
    app = create_app(
        settings=cfg,
        check_db_fn=lambda _: True,
        session_factory=factory,
        providers=Providers(
            stt=FakeSTT(transcripts=["ஆமா சரி"]),
            tts=FakeTTS(),
            llm=LLMRouter(primary=llm, fallback=None),
        ),
    )
    client = TestClient(app)
    sid = client.post("/api/sessions", json={"channel": "web"}).json()["session_id"]

    # Turn 1 succeeds (uses daily quota 1/1)
    r1 = client.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("t1.wav", _silent_wav(), "audio/wav")},
    )
    assert r1.status_code == 200

    # Turn 2 hits daily limit -> polite HTTP 200 reply, no crash, health stays OK
    r2 = client.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("t2.wav", _silent_wav(), "audio/wav")},
    )
    assert r2.status_code == 200
    assert "demo limit reached" in r2.json()["reply"]["text"].lower()
    assert r2.json()["reply"]["audio_b64"] is None

    health = client.get("/api/health")
    assert health.status_code == 200 and health.json()["status"] == "ok"


def test_upload_over_5mb_rejected_with_400() -> None:
    engine = create_db_engine("sqlite:///:memory:")
    init_db(engine)
    factory = make_session_factory(engine)
    app = create_app(
        settings=Settings(_env_file=None, sarvam_api_key="k", gemini_api_key="g"),
        check_db_fn=lambda _: True,
        session_factory=factory,
        providers=Providers(
            stt=FakeSTT(), tts=FakeTTS(), llm=LLMRouter(primary=FakeLLM(result={}), fallback=None)
        ),
    )
    client = TestClient(app)
    sid = client.post("/api/sessions", json={"channel": "web"}).json()["session_id"]
    oversized = b"\x00" * (5 * 1024 * 1024 + 10)
    resp = client.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("big.wav", oversized, "audio/wav")},
    )
    assert resp.status_code == 400


def test_metrics_endpoint_returns_provider_stats() -> None:
    engine = create_db_engine("sqlite:///:memory:")
    init_db(engine)
    factory = make_session_factory(engine)
    with factory() as db:
        db.add_all(
            [
                UsageEvent(provider="sarvam", op="stt", model="saaras:v4", ok=True, ms=300, units=16000),
                UsageEvent(provider="sarvam", op="stt", model="saaras:v4", ok=True, ms=500, units=16000),
                UsageEvent(provider="sarvam", op="stt", model="saaras:v4", ok=False, ms=0, units=16000),
            ]
        )
        db.commit()

    app = create_app(
        settings=Settings(_env_file=None),
        check_db_fn=lambda _: True,
        session_factory=factory,
        providers=Providers(
            stt=FakeSTT(), tts=FakeTTS(), llm=LLMRouter(primary=FakeLLM(result={}), fallback=None)
        ),
    )
    client = TestClient(app)
    resp = client.get("/api/metrics")
    assert resp.status_code == 200
    rows = resp.json()
    stt_row = next(r for r in rows if r["provider"] == "sarvam" and r["op"] == "stt")
    assert stt_row["count"] == 3
    assert stt_row["p50_ms"] == 300
    assert stt_row["units"] == 48000


def test_seed_demo_respects_flag_and_creates_3_encounters() -> None:
    from scripts.seed_demo import seed_database

    engine = create_db_engine("sqlite:///:memory:")
    init_db(engine)
    factory = make_session_factory(engine)

    assert seed_database(factory, seed_demo=0) == 0
    assert seed_database(factory, seed_demo=1) == 3
    with factory() as db:
        rows = db.query(Encounter).all()
        assert len(rows) == 3
        assert sum(1 for r in rows if r.status == "RED_FLAG") == 1
        assert all("Synthetic" in str((r.state or {}).get("filled", {}).get("name", "")) for r in rows)
