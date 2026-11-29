"""Daily caps on new sessions and on paid provider calls (advice draft and send)."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.config import Settings
from app.db.models import Encounter, UsageEvent
from app.db.repo import EncounterRepo
from app.db.session import init_db, make_session_factory
from app.main import create_app
from app.providers.base import Providers
from app.providers.fakes import FakeLLM, FakeSTT, FakeTTS
from app.providers.llm_router import LLMRouter
from tests.db_helpers import fresh_test_engine

GOOD_LLM = {
    "advice_ta": "Paracetamol 650 தினமும் 3 வேளை சாப்பிடுங்க.",
    "back_translation_en": "Take Paracetamol 650 three times daily.",
}


def _client(**limits: int):
    engine = fresh_test_engine()
    init_db(engine)
    factory = make_session_factory(engine)
    cfg = Settings(_env_file=None, sarvam_api_key="s", gemini_api_key="g", **limits)
    providers = Providers(
        stt=FakeSTT(),
        tts=FakeTTS(),
        llm=LLMRouter(primary=FakeLLM(result=GOOD_LLM), fallback=None),
    )
    app = create_app(settings=cfg, check_db_fn=lambda _: True, session_factory=factory, providers=providers)
    return TestClient(app), factory


def _add_encounter(factory) -> str:
    with factory() as db:
        enc = Encounter(status="AWAITING_DOCTOR", token_no=1, state={}, red_flags=[], quotes=[])
        db.add(enc)
        db.commit()
        return str(enc.id)


def _add_usage(factory, created_at: datetime | None = None) -> None:
    with factory() as db:
        event = UsageEvent(provider="gemini", op="llm", model="m", ok=True, ms=1, units=1)
        if created_at is not None:
            event.created_at = created_at
        db.add(event)
        db.commit()


def test_new_session_is_refused_with_429_once_the_daily_session_cap_is_reached() -> None:
    client, _ = _client(daily_session_limit=1)
    assert client.post("/api/sessions", json={"channel": "web"}).status_code == 200
    resp = client.post("/api/sessions", json={"channel": "web"})
    assert resp.status_code == 429
    assert "limit" in resp.json()["detail"].lower()


def test_advice_draft_is_refused_with_429_once_provider_calls_hit_the_cap() -> None:
    client, factory = _client(daily_provider_call_limit=1)
    eid = _add_encounter(factory)
    _add_usage(factory)
    resp = client.post(f"/api/encounters/{eid}/advice/draft", json={"advice_en": "Paracetamol 650 thrice daily"})
    assert resp.status_code == 429


def test_advice_send_is_refused_with_429_once_provider_calls_hit_the_cap() -> None:
    client, factory = _client(daily_provider_call_limit=1)
    eid = _add_encounter(factory)
    _add_usage(factory)
    resp = client.post(f"/api/encounters/{eid}/advice/send", json={"advice_ta": GOOD_LLM["advice_ta"]})
    assert resp.status_code == 429


def test_advice_draft_works_under_the_cap() -> None:
    client, factory = _client(daily_provider_call_limit=50)
    eid = _add_encounter(factory)
    resp = client.post(f"/api/encounters/{eid}/advice/draft", json={"advice_en": "Paracetamol 650 thrice daily"})
    assert resp.status_code == 200


def test_usage_from_the_previous_ist_day_does_not_count() -> None:
    _, factory = _client()
    now = datetime(2026, 11, 29, 6, 0, tzinfo=timezone.utc)  # 11:30 IST
    _add_usage(factory, created_at=now - timedelta(hours=6))  # 05:30 IST, same day
    _add_usage(factory, created_at=now - timedelta(hours=12))  # 23:30 IST previous day
    with factory() as db:
        assert EncounterRepo(db).count_usage_events_for_ist_day(now) == 1


def test_default_caps_are_set() -> None:
    cfg = Settings(_env_file=None)
    assert cfg.daily_session_limit == 300
    assert cfg.daily_provider_call_limit == 2500


def test_session_cap_allows_exactly_the_limit() -> None:
    client, _ = _client(daily_session_limit=2)
    codes = [client.post("/api/sessions", json={"channel": "web"}).status_code for _ in range(3)]
    assert codes == [200, 200, 429]
