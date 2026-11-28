from __future__ import annotations

import io
import wave

from fastapi.testclient import TestClient

from tests.db_helpers import fresh_test_engine
from app.config import Settings
from app.db.models import Encounter
from app.db.session import create_db_engine, init_db, make_session_factory
from app.main import create_app
from app.providers.base import Providers
from app.providers.fakes import FakeLLM, FakeSTT, FakeTTS
from app.providers.llm_router import LLMRouter
from app.services.advice_service import verify_advice_fidelity


def _silent_wav() -> bytes:
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(16000)
        wf.writeframes(b"\x00\x00" * 3200)
    return buf.getvalue()


def _make_advice_client(llm_result: dict, staff_pin: str = ""):
    engine = fresh_test_engine()
    init_db(engine)
    factory = make_session_factory(engine)
    with factory() as db:
        enc = Encounter(
            status="AWAITING_DOCTOR",
            token_no=1,
            state={"filled": {"name": "Murugan", "age": 64, "chief_complaint_en": "fever"}},
            red_flags=[],
            quotes=[],
        )
        db.add(enc)
        db.commit()
        eid = str(enc.id)

    cfg = Settings(
        _env_file=None,
        sarvam_api_key="fake-s",
        gemini_api_key="fake-g",
        staff_pin=staff_pin,
        public_base_url="http://localhost:3000",
    )
    providers = Providers(
        stt=FakeSTT(transcripts=["Paracetamol 650 thrice daily after food for 3 days"]),
        tts=FakeTTS(wav=b"RIFFTAMILADVICE"),
        llm=LLMRouter(primary=FakeLLM(result=llm_result), fallback=None),
    )
    app = create_app(
        settings=cfg,
        check_db_fn=lambda _: True,
        session_factory=factory,
        providers=providers,
    )
    return TestClient(app), factory, eid


def test_fidelity_guardrail_catches_dropped_or_invented_drugs_and_numbers() -> None:
    src = "Paracetamol 650 thrice daily after food for 3 days"
    good_ta = "Paracetamol 650 மாத்திரை சாப்பிட்ட பிறகு தினமும் 3 வேளை, 3 நாளுக்கு சாப்பிடுங்க."
    good_bt = "Take Paracetamol 650 tablet 3 times daily after food for 3 days."
    assert verify_advice_fidelity(src, good_ta, good_bt) == []

    # Dropped dose number (650 missing)
    bad_num_ta = "Paracetamol மாத்திரை சாப்பிட்ட பிறகு 3 நாளுக்கு சாப்பிடுங்க."
    assert verify_advice_fidelity(src, bad_num_ta, good_bt) != []

    # Invented extra dose number (500 added)
    invented_num_ta = "Paracetamol 650 மற்றும் 500 மாத்திரை 3 நாளுக்கு சாப்பிடுங்க."
    assert verify_advice_fidelity(src, invented_num_ta, good_bt) != []

    # Dropped drug name (Paracetamol missing)
    bad_drug_ta = "மாத்திரை 650 சாப்பிட்ட பிறகு 3 நாளுக்கு சாப்பிடுங்க."
    assert verify_advice_fidelity(src, bad_drug_ta, good_bt) != []

    # Invented new drug name (Azithromycin added)
    invented_drug_ta = "Paracetamol 650 மற்றும் Azithromycin 3 நாளுக்கு சாப்பிடுங்க."
    assert verify_advice_fidelity(src, invented_drug_ta, good_bt) != []


def test_draft_keeps_drug_names_and_send_creates_unguessable_code_and_public_page() -> None:
    client, factory, eid = _make_advice_client(
        llm_result={
            "advice_ta": "Paracetamol 650 மாத்திரை சாப்பிட்ட பிறகு 3 நாளுக்கு சாப்பிடுங்க.",
            "back_translation_en": "Take Paracetamol 650 tablet after food for 3 days.",
        },
        staff_pin="9999",
    )
    headers = {"X-Staff-Pin": "9999"}

    draft_res = client.post(
        f"/api/encounters/{eid}/advice/draft",
        json={"advice_en": "Paracetamol 650 thrice daily after food for 3 days"},
        headers=headers,
    )
    assert draft_res.status_code == 200
    draft = draft_res.json()
    assert "Paracetamol" in draft["advice_ta"]
    assert draft["can_send"] is True
    assert draft["safety_issues"] == []

    # Sending tampered advice with altered dose (500 instead of 650) MUST be blocked (422)
    blocked = client.post(
        f"/api/encounters/{eid}/advice/send",
        json={"advice_ta": "Paracetamol 500 மாத்திரை 3 நாளுக்கு சாப்பிடுங்க."},
        headers=headers,
    )
    assert blocked.status_code == 422

    # Valid send succeeds
    sent_res = client.post(
        f"/api/encounters/{eid}/advice/send",
        json={"advice_ta": draft["advice_ta"]},
        headers=headers,
    )
    assert sent_res.status_code == 200
    sent = sent_res.json()
    assert len(sent["advice_code"]) >= 12
    assert sent["url"].endswith(f"/a/{sent['advice_code']}")

    with factory() as db:
        enc = db.get(Encounter, enc_id := __import__("uuid").UUID(eid))
        assert enc is not None and enc.status == "ADVICE_SENT"

    # Public advice page needs NO STAFF_PIN and exposes ZERO other patient data
    pub = client.get(f"/api/advice/{sent['advice_code']}")
    assert pub.status_code == 200
    body = pub.json()
    assert set(body.keys()) == {"advice_ta", "audio_id"}
    assert "Murugan" not in str(body)

    # Audio is also publicly playable
    audio_res = client.get(f"/api/audio/{body['audio_id']}")
    assert audio_res.status_code == 200
    assert audio_res.content == b"RIFFTAMILADVICE"


def test_draft_accepts_english_dictation_audio() -> None:
    client, _, eid = _make_advice_client(
        llm_result={
            "advice_ta": "Paracetamol 650 மாத்திரை சாப்பிட்ட பிறகு 3 நாளுக்கு சாப்பிடுங்க.",
            "back_translation_en": "Take Paracetamol 650 tablet after food for 3 days.",
        }
    )
    res = client.post(
        f"/api/encounters/{eid}/advice/draft",
        files={"audio": ("dictate.wav", _silent_wav(), "audio/wav")},
    )
    assert res.status_code == 200
    assert "Paracetamol" in res.json()["advice_en"]
    assert res.json()["can_send"] is True
