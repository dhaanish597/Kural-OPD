"""Advice-loop fixes from the Sat 28 Nov security and clinical-safety reviews."""

from __future__ import annotations

from typing import Any

from app.services.advice_service import verify_advice_fidelity
from tests.services.test_advice import _make_advice_client

SRC = "Paracetamol 650 thrice daily after food for 3 days"
GOOD_TA = "Paracetamol 650 மாத்திரை சாப்பிட்ட பிறகு தினமும் 3 வேளை, 3 நாளுக்கு சாப்பிடுங்க."
GOOD_BT = "Take Paracetamol 650 tablet 3 times daily after food for 3 days."


def _llm(advice_ta: str, back: str = GOOD_BT) -> dict[str, Any]:
    return {"advice_ta": advice_ta, "back_translation_en": back}


def test_redraft_after_send_does_not_change_the_patient_page() -> None:
    # Every draft returns this unreviewed text; the doctor sends GOOD_TA explicitly.
    client, _, eid = _make_advice_client(_llm("Paracetamol நிறுத்துங்க, புது draft"))
    client.post(f"/api/encounters/{eid}/advice/draft", json={"advice_en": SRC})
    sent = client.post(f"/api/encounters/{eid}/advice/send", json={"advice_ta": GOOD_TA}).json()
    client.post(f"/api/encounters/{eid}/advice/draft", json={"advice_en": "Stop Paracetamol now"})
    page = client.get(f"/api/advice/{sent['advice_code']}").json()
    assert page["advice_ta"] == GOOD_TA


def test_send_without_a_draft_is_refused() -> None:
    client, _, eid = _make_advice_client(_llm(GOOD_TA))
    resp = client.post(f"/api/encounters/{eid}/advice/send", json={"advice_ta": "எதுவும் சாப்பிடுங்க"})
    assert resp.status_code == 422


def test_unit_swap_ml_to_mg_is_flagged() -> None:
    issues = verify_advice_fidelity("Ambroxol syrup 5 ml at night", "Ambroxol syrup 5 mg இரவில் குடிங்க")
    assert any("unit" in i.lower() for i in issues)


def test_matching_units_pass() -> None:
    assert verify_advice_fidelity("Ambroxol syrup 5 ml at night", "Ambroxol syrup 5 ml இரவில் குடிங்க") == []


def test_dropped_negation_is_flagged() -> None:
    issues = verify_advice_fidelity("Do not take Ibuprofen", "Ibuprofen சாப்பிடுங்க")
    assert any("negation" in i.lower() for i in issues)


def test_kept_negation_passes() -> None:
    assert verify_advice_fidelity("Do not take Ibuprofen", "Ibuprofen சாப்பிட வேண்டாம்") == []
