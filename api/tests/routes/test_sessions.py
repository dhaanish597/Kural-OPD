from __future__ import annotations

import asyncio
import io
import wave
from datetime import datetime, timezone
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from tests.db_helpers import fresh_test_engine
from app.config import Settings
from app.db.models import Encounter, UsageEvent
from app.db.repo import EncounterRepo
from app.db.session import create_db_engine, init_db, make_session_factory
from app.main import create_app
from app.providers.base import Providers
from app.providers.fakes import FakeLLM, FakeSTT, FakeTTS
from app.providers.llm_router import LLMRouter


def _silent_wav(seconds: float = 0.2, rate: int = 16000) -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(rate)
        wf.writeframes(b"\x00\x00" * int(seconds * rate))
    return buf.getvalue()


def _make_app_and_session(
    stt: Any = None,
    tts: Any = None,
    llm: Any = None,
    settings: Settings | None = None,
):
    engine = fresh_test_engine()
    init_db(engine)
    factory = make_session_factory(engine)
    cfg = settings or Settings(
        _env_file=None,
        sarvam_api_key="fake-s",
        gemini_api_key="fake-g",
        groq_api_key="fake-q",
    )
    providers = Providers(
        stt=stt or FakeSTT(),
        tts=tts or FakeTTS(),
        llm=llm or LLMRouter(primary=FakeLLM(result={}), fallback=None),
    )
    app = create_app(
        settings=cfg,
        check_db_fn=lambda _: True,
        session_factory=factory,
        providers=providers,
    )
    return app, factory


def test_full_happy_path_with_fakes() -> None:
    scripted_llm = FakeLLM(
        sequence=[
            {
                "updates": {},
                "gloss_en": "yes okay",
                "quote_ta": None,
                "is_medical_question": False,
                "consent": "yes",
                "confirm": None,
                "detected_language": "ta",
            },
            {
                "updates": {
                    "name": "Murugan",
                    "age": 64,
                    "chief_complaint_ta": "காய்ச்சல்",
                    "chief_complaint_en": "fever",
                    "duration_days": 2,
                    "severity": "moderate",
                    "associated_symptoms_en": ["cough"],
                    "medications": [{"name": "Dolo", "missed": False}],
                    "allergies_en": [],
                    "chronic_conditions_en": ["diabetes"],
                },
                "gloss_en": "Murugan 64 fever 2 days",
                "quote_ta": "காய்ச்சல்",
                "is_medical_question": False,
                "consent": None,
                "confirm": None,
                "detected_language": "mixed",
            },
            {"readback": "முருகன் 64 வயது காய்ச்சல் 2 நாளா. சரியா?"},
            {
                "updates": {},
                "gloss_en": "yes correct",
                "quote_ta": None,
                "is_medical_question": False,
                "consent": None,
                "confirm": "yes",
                "detected_language": "ta",
            },
            {"summary_en": "Murugan (64y) presents with fever for 2 days.", "quotes": []},
        ]
    )
    # Not plain yes/no, so these turns still go through the LLM (quick_yes_no is tested separately).
    stt = FakeSTT(transcripts=["ஆமா சரி சொல்லுங்க", "முருகன் 64 காய்ச்சல்", "சரி தான்"])
    app, factory = _make_app_and_session(
        stt=stt, llm=LLMRouter(primary=scripted_llm, fallback=None)
    )
    client = TestClient(app)

    sid = client.post("/api/sessions", json={"channel": "web"}).json()["session_id"]
    wav = _silent_wav()
    for _ in range(3):
        resp = client.post(
            f"/api/sessions/{sid}/turns",
            files={"audio": ("clip.wav", wav, "audio/wav")},
        )
        assert resp.status_code == 200

    st = resp.json()["state"]
    assert st["done"] is True
    assert st["token_no"] == 1
    assert "1" in resp.json()["reply"]["text"]

    with factory() as db:
        ops = {row.op for row in db.scalars(select(UsageEvent)).all()}
        assert {"stt", "llm", "tts"} <= ops


def test_turn_survives_tts_failure() -> None:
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
    app, _ = _make_app_and_session(
        stt=FakeSTT(transcripts=["ஆமா சரி"]),
        tts=FakeTTS(raise_error=True),
        llm=LLMRouter(primary=llm, fallback=None),
    )
    client = TestClient(app)
    sid = client.post("/api/sessions", json={"channel": "web"}).json()["session_id"]
    resp = client.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("clip.wav", _silent_wav(), "audio/wav")},
    )
    assert resp.status_code == 200
    assert resp.json()["reply"]["audio_b64"] is None
    assert resp.json()["reply"]["text"]


def test_llm_falls_back_to_groq_and_logs_usage() -> None:
    primary = FakeLLM(raise_times=5, provider_name="gemini", model_name="gemini-3.5-flash-lite")
    fallback = FakeLLM(
        result={
            "updates": {},
            "gloss_en": "yes",
            "quote_ta": None,
            "is_medical_question": False,
            "consent": "yes",
            "confirm": None,
            "detected_language": "ta",
        },
        provider_name="groq",
        model_name="openai/gpt-oss-20b",
    )
    app, factory = _make_app_and_session(
        stt=FakeSTT(transcripts=["ஆமா சரி சொல்லுங்க"]),
        llm=LLMRouter(primary=primary, fallback=fallback),
    )
    client = TestClient(app)
    sid = client.post("/api/sessions", json={"channel": "web"}).json()["session_id"]
    resp = client.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("clip.wav", _silent_wav(), "audio/wav")},
    )
    assert resp.status_code == 200
    with factory() as db:
        groq_ok = db.scalars(
            select(UsageEvent).where(
                UsageEvent.op == "llm",
                UsageEvent.provider == "groq",
                UsageEvent.ok.is_(True),
            )
        ).all()
        assert len(groq_ok) >= 1


def test_no_keys_session_reports_missing(clean_env: None) -> None:
    engine = fresh_test_engine()
    init_db(engine)
    factory = make_session_factory(engine)
    app = create_app(
        settings=Settings(_env_file=None),
        check_db_fn=lambda _: True,
        session_factory=factory,
    )
    client = TestClient(app)
    resp = client.post("/api/sessions", json={"channel": "web"})
    assert resp.status_code == 200
    assert set(resp.json()["providers_missing"]) == {"stt", "tts", "llm"}


def test_unknown_and_finished_sessions_return_404_and_409() -> None:
    app, _ = _make_app_and_session(stt=FakeSTT(transcripts=["நெஞ்சு வலிக்குது"]))
    client = TestClient(app)
    wav = _silent_wav()

    missing = client.post(
        "/api/sessions/00000000-0000-0000-0000-000000000000/turns",
        files={"audio": ("clip.wav", wav, "audio/wav")},
    )
    assert missing.status_code == 404

    sid = client.post("/api/sessions", json={"channel": "web"}).json()["session_id"]
    first = client.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("clip.wav", wav, "audio/wav")},
    )
    assert first.status_code == 200
    assert first.json()["state"]["red_flag"] is True

    second = client.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("clip.wav", wav, "audio/wav")},
    )
    assert second.status_code == 409


def test_unsupported_mime_and_corrupt_audio_return_400() -> None:
    app, _ = _make_app_and_session()
    client = TestClient(app)
    sid = client.post("/api/sessions", json={"channel": "web"}).json()["session_id"]

    bad_mime = client.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("bad.txt", b"hello", "text/plain")},
    )
    assert bad_mime.status_code == 400

    corrupt = client.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("bad.wav", b"not-a-real-wav-file", "audio/wav")},
    )
    assert corrupt.status_code == 400


async def test_concurrent_turns_for_same_session_return_409_without_corruption() -> None:
    class SlowSTT(FakeSTT):
        async def transcribe(self, wav: bytes, keyterms: list[str]):
            await asyncio.sleep(0.15)
            return await super().transcribe(wav, keyterms)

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
    app, _ = _make_app_and_session(
        stt=SlowSTT(transcripts=["ஆமா சரி"]),
        llm=LLMRouter(primary=llm, fallback=None),
    )
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        sid = (await ac.post("/api/sessions", json={"channel": "web"})).json()["session_id"]
        wav = _silent_wav()
        r1, r2 = await asyncio.gather(
            ac.post(f"/api/sessions/{sid}/turns", files={"audio": ("a.wav", wav, "audio/wav")}),
            ac.post(f"/api/sessions/{sid}/turns", files={"audio": ("b.wav", wav, "audio/wav")}),
        )
    statuses = sorted([r1.status_code, r2.status_code])
    assert statuses == [200, 409]


def test_token_numbers_reset_at_ist_midnight_boundary() -> None:
    engine = fresh_test_engine()
    init_db(engine)
    factory = make_session_factory(engine)
    with factory() as db:
        repo = EncounterRepo(db)
        # 23:59 IST on 28 Nov = 18:29 UTC on 28 Nov
        before_midnight = datetime(2026, 11, 28, 18, 29, tzinfo=timezone.utc)
        t1 = repo.next_token_for_ist_day(now_utc=before_midnight)
        assert t1 == 1
        db.add(
            Encounter(
                status="AWAITING_DOCTOR",
                channel="web",
                reply_lang="ta",
                token_no=t1,
                state={},
                red_flags=[],
                quotes=[],
                created_at=before_midnight,
                updated_at=before_midnight,
            )
        )
        db.commit()

        # Same IST day (still 23:59:30 IST = 18:29:30 UTC) -> token 2
        same_day = datetime(2026, 11, 28, 18, 29, 30, tzinfo=timezone.utc)
        assert repo.next_token_for_ist_day(now_utc=same_day) == 2

        # 00:01 IST on 29 Nov = 18:31 UTC on 28 Nov (still 28 Nov in UTC, but new IST day!) -> resets to 1
        after_midnight_ist = datetime(2026, 11, 28, 18, 31, tzinfo=timezone.utc)
        assert repo.next_token_for_ist_day(now_utc=after_midnight_ist) == 1
