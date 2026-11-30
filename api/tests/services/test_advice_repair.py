"""A draft that writes a drug name in Tamil letters gets one repair attempt (live link, Mon 30 Nov).

Groq returned "பராசெடமோல்" for "Paracetamol", so the safety check blocked every draft.
"""

from __future__ import annotations

from typing import Any

from fastapi.testclient import TestClient

from app.config import Settings
from app.db.models import Encounter
from app.db.session import init_db, make_session_factory
from app.main import create_app
from app.providers.base import Providers
from app.providers.fakes import FakeLLM, FakeSTT, FakeTTS
from app.providers.llm_router import LLMRouter
from tests.db_helpers import fresh_test_engine

SRC = "Paracetamol 650 thrice a day after food for three days. Drink plenty of water."
BACK = "Take Paracetamol 650 three times a day after food for three days. Drink plenty of water."
TRANSLITERATED = {"advice_ta": "பராசெடமோல் 650 மூன்று முறை தினமும் உணவுக்குப் பிறகு.", "back_translation_en": BACK}
GOOD = {"advice_ta": "Paracetamol 650 மூன்று முறை தினமும் உணவுக்குப் பிறகு.", "back_translation_en": BACK}


def _client(llm: FakeLLM) -> tuple[TestClient, str]:
    engine = fresh_test_engine()
    init_db(engine)
    factory = make_session_factory(engine)
    with factory() as db:
        enc = Encounter(status="AWAITING_DOCTOR", token_no=1, state={}, red_flags=[], quotes=[])
        db.add(enc)
        db.commit()
        eid = str(enc.id)
    cfg = Settings(_env_file=None, sarvam_api_key="s", gemini_api_key="g")
    providers = Providers(stt=FakeSTT(), tts=FakeTTS(), llm=LLMRouter(primary=llm, fallback=None))
    app = create_app(settings=cfg, check_db_fn=lambda _: True, session_factory=factory, providers=providers)
    return TestClient(app), eid


def _draft(llm: FakeLLM) -> dict[str, Any]:
    client, eid = _client(llm)
    resp = client.post(f"/api/encounters/{eid}/advice/draft", json={"advice_en": SRC})
    assert resp.status_code == 200
    return resp.json()


def test_transliterated_drug_name_is_repaired_on_a_second_attempt() -> None:
    llm = FakeLLM(sequence=[TRANSLITERATED, GOOD])
    body = _draft(llm)
    assert body["can_send"] is True
    assert body["advice_ta"].startswith("Paracetamol 650")
    assert llm.calls == 2
    assert "Paracetamol" in llm.last_user and "English letters" in llm.last_user


def test_first_prompt_names_the_drugs_to_keep_in_english() -> None:
    llm = FakeLLM(result=GOOD)
    _draft(llm)
    assert llm.calls == 1
    assert "Keep these exactly in English letters: Paracetamol" in llm.last_user


def test_repair_is_tried_once_only_and_the_issues_are_returned() -> None:
    llm = FakeLLM(result=TRANSLITERATED)
    body = _draft(llm)
    assert llm.calls == 2
    assert body["can_send"] is False
    assert any("paracetamol" in issue for issue in body["safety_issues"])
