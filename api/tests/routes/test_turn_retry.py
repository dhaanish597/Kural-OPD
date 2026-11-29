"""A kiosk retry of the same recording (same turn_id) must not 409 or advance the intake twice."""

from __future__ import annotations

import asyncio

import httpx
from sqlalchemy import func, select

from app.db.models import Turn
from app.providers.fakes import FakeLLM, FakeSTT
from app.providers.llm_router import LLMRouter
from tests.routes.test_sessions import _make_app_and_session, _silent_wav

CONSENT_YES = {
    "updates": {},
    "gloss_en": "yes",
    "quote_ta": None,
    "is_medical_question": False,
    "consent": "yes",
    "confirm": None,
    "detected_language": "ta",
}


class SlowSTT(FakeSTT):
    async def transcribe(self, wav: bytes, keyterms: list[str]):
        await asyncio.sleep(0.15)
        return await super().transcribe(wav, keyterms)


def _app():
    return _make_app_and_session(
        stt=SlowSTT(transcripts=["ஆமா சரி"]),
        llm=LLMRouter(primary=FakeLLM(result=CONSENT_YES), fallback=None),
    )


def _post(ac: httpx.AsyncClient, sid: str, turn_id: str | None):
    data = {"turn_id": turn_id} if turn_id else {}
    return ac.post(
        f"/api/sessions/{sid}/turns",
        files={"audio": ("a.wav", _silent_wav(), "audio/wav")},
        data=data,
    )


def _patient_turns(factory) -> int:
    with factory() as db:
        return int(db.scalar(select(func.count()).select_from(Turn).where(Turn.role == "patient")) or 0)


async def test_retry_while_first_is_in_flight_gets_the_same_reply_not_409() -> None:
    app, factory = _app()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        sid = (await ac.post("/api/sessions", json={"channel": "web"})).json()["session_id"]
        r1, r2 = await asyncio.gather(_post(ac, sid, "t-1"), _post(ac, sid, "t-1"))
    assert (r1.status_code, r2.status_code) == (200, 200)
    assert r1.json()["state"] == r2.json()["state"]
    assert _patient_turns(factory) == 1


async def test_retry_after_first_finished_replays_the_reply_without_advancing() -> None:
    app, factory = _app()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        sid = (await ac.post("/api/sessions", json={"channel": "web"})).json()["session_id"]
        first = await _post(ac, sid, "t-1")
        again = await _post(ac, sid, "t-1")
    assert again.status_code == 200
    assert again.json()["reply"]["text"] == first.json()["reply"]["text"]
    assert _patient_turns(factory) == 1


async def test_different_recording_while_busy_still_gets_409() -> None:
    app, _ = _app()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        sid = (await ac.post("/api/sessions", json={"channel": "web"})).json()["session_id"]
        r1, r2 = await asyncio.gather(_post(ac, sid, "t-1"), _post(ac, sid, "t-2"))
    assert sorted([r1.status_code, r2.status_code]) == [200, 409]


async def test_overlong_turn_id_is_rejected() -> None:
    app, _ = _app()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        sid = (await ac.post("/api/sessions", json={"channel": "web"})).json()["session_id"]
        resp = await _post(ac, sid, "x" * 65)
    assert resp.status_code == 422


class FlakySTT(FakeSTT):
    """Fails the first call (a provider blip), then works."""

    async def transcribe(self, wav: bytes, keyterms: list[str]):
        if self.calls == 0:
            self.calls += 1
            raise RuntimeError("transient provider blip")
        return await super().transcribe(wav, keyterms)


async def test_retry_after_a_failed_turn_runs_again_instead_of_replaying_the_failure() -> None:
    app, factory = _make_app_and_session(
        stt=FlakySTT(transcripts=["ஆமா சரி"]),
        llm=LLMRouter(primary=FakeLLM(result=CONSENT_YES), fallback=None),
    )
    transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as ac:
        sid = (await ac.post("/api/sessions", json={"channel": "web"})).json()["session_id"]
        failed = await _post(ac, sid, "t-1")
        retry = await _post(ac, sid, "t-1")
    assert failed.status_code == 500
    assert retry.status_code == 200
    assert _patient_turns(factory) == 1
