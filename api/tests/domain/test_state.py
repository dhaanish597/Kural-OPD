from __future__ import annotations

from typing import Any

from app.domain.slots import IntakeState
from app.domain.state import on_timeout, start, step
from app.providers.fakes import FakeLLM
from app.providers.llm_router import LLMRouter


def _fake_router(**overrides: Any) -> LLMRouter:
    base: dict[str, Any] = {
        "updates": {},
        "gloss_en": "test utterance",
        "quote_ta": None,
        "is_medical_question": False,
        "consent": None,
        "confirm": None,
        "detected_language": "ta",
    }
    base.update(overrides)
    return LLMRouter(primary=FakeLLM(result=base), fallback=None)


def _intake_state(**kw: Any) -> IntakeState:
    return IntakeState(phase="INTAKE", current_slot=kw.pop("current_slot", "duration"), **kw)


def _full_slots() -> dict[str, Any]:
    return {
        "name": "Murugan",
        "age": 64,
        "chief_complaint_ta": "காய்ச்சல்",
        "chief_complaint_en": "fever",
        "duration_days": 2.0,
        "severity": "moderate",
        "associated_symptoms_en": ["cough"],
        "medications": [{"name": "Dolo", "missed": False}],
        "allergies_en": [],
        "chronic_conditions_en": ["diabetes"],
    }


def test_start_asks_consent_in_tamil() -> None:
    state, action = start(now_ts=1000.0)
    assert state.phase == "CONSENT"
    assert state.started_at_ts == 1000.0
    assert action.kind == "ask"
    assert "வணக்கம், நான் குரல்." in action.text


async def test_red_flag_interrupts_any_phase() -> None:
    state, action, hits = await step(_intake_state(), "நெஞ்சு வலிக்குது", _fake_router())
    assert action.kind == "escalate"
    assert state.phase == "ESCALATED"
    assert hits and hits[0].category == "chest_pain"


async def test_red_flag_in_gloss_en_also_escalates() -> None:
    router = _fake_router(gloss_en="I have sudden face drooping")
    state, action, hits = await step(_intake_state(), "முகம் ஒரு பக்கம் சாயுது", router)
    assert action.kind == "escalate"
    assert state.phase == "ESCALATED"
    assert hits and hits[0].category == "stroke"


async def test_three_misses_mark_unclear_and_move_on() -> None:
    state = _intake_state(current_slot="duration", answered={"name_age", "chief_complaint"})
    state, action, _ = await step(state, "", _fake_router())
    assert action.kind == "didnt_hear"
    state, action, _ = await step(state, "", _fake_router())
    assert action.kind == "yn"
    state, action, _ = await step(state, "", _fake_router())
    assert "duration" in state.unclear
    assert action.slot == "severity"


async def test_implausible_value_counts_as_miss() -> None:
    state = _intake_state(current_slot="duration", answered={"name_age", "chief_complaint"})
    router = _fake_router(updates={"duration_days": 3000})
    state, action, _ = await step(state, "பத்து வருஷமா இருக்கு", router)
    assert state.misses["duration"] == 1
    assert action.kind == "didnt_hear"


async def test_correction_changes_only_named_field() -> None:
    state = IntakeState(
        phase="READBACK",
        filled=_full_slots(),
        answered={
            "name_age",
            "chief_complaint",
            "duration",
            "severity",
            "associated_symptoms",
            "medications",
            "allergies",
            "chronic_conditions",
        },
    )
    state, action, _ = await step(state, "இல்ல", _fake_router(confirm="no"))
    assert action.kind == "ask" and state.phase == "CORRECTION"

    state, action, _ = await step(
        state,
        "இல்ல, allergy இருக்கு, penicillin",
        _fake_router(updates={"allergies_en": ["penicillin"]}),
    )
    assert action.kind == "confirm_one"
    assert action.slot == "allergies"
    assert state.filled["allergies_en"] == ["penicillin"]
    assert state.filled["duration_days"] == 2.0


async def test_two_english_turns_switch_reply_language() -> None:
    state = _intake_state(current_slot="duration")
    for _ in range(2):
        state, _, _ = await step(
            state,
            "I have fever for two days",
            _fake_router(detected_language="en", updates={}),
        )
    assert state.reply_lang == "en"


async def test_other_language_hands_off() -> None:
    state, action, _ = await step(
        _intake_state(),
        "مجھے بخار ہے دو دن سے",
        _fake_router(detected_language="other"),
    )
    assert action.kind == "handoff"
    assert state.phase == "HANDOFF"
    assert "A nurse will help you." in action.text


async def test_medical_question_does_not_count_as_miss() -> None:
    state = _intake_state(current_slot="duration")
    state, action, _ = await step(
        state,
        "இது டெங்குவா?",
        _fake_router(is_medical_question=True),
    )
    assert action.kind == "medical_q"
    assert state.misses.get("duration", 0) == 0


async def test_consent_no_hands_off() -> None:
    state = IntakeState(phase="CONSENT")
    state, action, _ = await step(state, "வேண்டாம்", _fake_router(consent="no"))
    assert action.kind == "handoff"
    assert state.phase == "HANDOFF"


async def test_session_over_10_minutes_goes_to_readback() -> None:
    state = _intake_state(
        current_slot="duration",
        filled={"name": "Murugan", "age": 64, "chief_complaint_en": "fever"},
        answered={"name_age", "chief_complaint"},
        started_at_ts=1000.0,
    )
    state, action, _ = await step(
        state,
        "ரெண்டு நாளா இருக்கு",
        _fake_router(updates={"duration_days": 2}),
        now_ts=1605.0,
    )
    assert state.phase == "READBACK"
    assert action.kind == "readback"


async def test_llm_provider_error_treated_as_miss_without_crash() -> None:
    failing_router = LLMRouter(primary=FakeLLM(raise_times=5), fallback=None)
    state = _intake_state(current_slot="duration")
    state, action, _ = await step(state, "ரெண்டு நாளா இருக்கு", failing_router)
    assert action.kind == "didnt_hear"
    assert state.misses["duration"] == 1


def test_timeout_replay_and_final_handoff() -> None:
    state = _intake_state(current_slot="duration")
    s1, a1 = on_timeout(state, "replay")
    assert a1.kind == "ask" and s1.phase == "INTAKE"
    s2, a2 = on_timeout(s1, "final")
    assert a2.kind == "handoff" and s2.phase == "HANDOFF"
