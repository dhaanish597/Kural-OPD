"""State machine fixes from the Sat 28 Nov spec and clinical-safety reviews."""

from __future__ import annotations

from typing import Any

from app.domain.slots import IntakeState
from app.domain.state import on_timeout, step
from app.domain.templates import say
from app.providers.fakes import FakeLLM
from app.providers.llm_router import LLMRouter

FILLED: dict[str, Any] = {
    "name": "Murugan",
    "age": 64,
    "chief_complaint_en": "fever",
    "duration_days": 2.0,
    "allergies_en": [],
}


def _router(**overrides: Any) -> LLMRouter:
    base: dict[str, Any] = {
        "updates": {}, "gloss_en": "test", "quote_ta": None, "is_medical_question": False,
        "consent": None, "confirm": None, "detected_language": "ta",
    }
    return LLMRouter(primary=FakeLLM(result={**base, **overrides}), fallback=None)


def _readback() -> IntakeState:
    return IntakeState(phase="READBACK", filled=dict(FILLED), answered={"name_age", "chief_complaint"})


def _correction() -> IntakeState:
    return IntakeState(phase="CORRECTION", filled=dict(FILLED), answered={"name_age", "allergies"})


async def test_silence_at_readback_reprompts_instead_of_crashing() -> None:
    state, action, _ = await step(_readback(), "", _router())
    assert action.kind == "didnt_hear" and state.phase == "READBACK"
    assert say("DIDNT_HEAR", "ta") in action.text and "Murugan" in action.text


async def test_unclear_confirm_at_readback_reprompts() -> None:
    _, action, _ = await step(_readback(), "ம்ம் சரி தெரியல", _router(confirm="unclear"))
    assert action.kind == "didnt_hear"


async def test_silence_in_correction_asks_correction_again() -> None:
    _, action, _ = await step(_correction(), "", _router())
    assert action.kind == "didnt_hear" and say("CORRECTION_ASK", "ta") in action.text


async def test_medical_question_at_readback_does_not_replay_consent() -> None:
    _, action, _ = await step(_readback(), "இது சீரியஸா டாக்டர்?", _router(is_medical_question=True))
    assert action.kind == "medical_q"
    assert say("CONSENT", "ta") not in action.text and "Murugan" in action.text


async def test_correction_confirm_speaks_values_not_slot_keys() -> None:
    router = _router(updates={"allergies_en": ["penicillin"]})
    state, action, _ = await step(_correction(), "இல்ல, allergy இருக்கு, penicillin", router)
    assert action.kind == "confirm_one" and state.phase == "READBACK"
    assert "penicillin" in action.text
    assert "allergies" not in action.text and "[" not in action.text and "'" not in action.text


async def test_correction_confirms_every_changed_slot() -> None:
    router = _router(updates={"name": "Murugesan", "allergies_en": ["sulfa"]})
    _, action, _ = await step(_correction(), "பேரு முருகேசன், sulfa allergy இருக்கு", router)
    assert "Murugesan" in action.text and "sulfa" in action.text


async def test_pregnancy_and_bleeding_in_the_same_answer_escalates() -> None:
    state = IntakeState(phase="INTAKE", current_slot="pregnancy", filled={"age": 24, "sex": "female"})
    router = _router(updates={"pregnant": True}, gloss_en="yes I am pregnant, a little bleeding")
    state, action, hits = await step(state, "ஆமா கர்ப்பமா இருக்கேன், கொஞ்சம் ரத்தம் வருது", router)
    assert action.kind == "escalate" and state.phase == "ESCALATED"
    assert any(h.category == "pregnancy_bleeding" for h in hits)


async def test_name_without_age_counts_as_a_miss_and_ends_unclear() -> None:
    state = IntakeState(phase="INTAKE", current_slot="name_age")
    router = _router(updates={"name": "Murugan"})
    kinds = []
    for _ in range(3):
        state, action, _ = await step(state, "என் பேரு முருகன் தான்", router)
        kinds.append(action.kind)
    assert kinds[:2] == ["didnt_hear", "yn"]
    assert "name_age" in state.unclear and state.current_slot != "name_age"


def test_readback_replay_repeats_the_readback_not_only_the_suffix() -> None:
    _, action = on_timeout(_readback(), "replay")
    assert "Murugan" in action.text and action.text.endswith(say("READBACK_SUFFIX", "ta"))
