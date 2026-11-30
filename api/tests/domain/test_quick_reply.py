"""Plain yes/no at consent and read-back needs no LLM call (saves 0.7 to 4 s on two turns)."""

from __future__ import annotations

from app.domain.quick_reply import quick_yes_no
from app.domain.slots import IntakeState
from app.domain.state import step
from app.providers.fakes import FakeLLM
from app.providers.llm_router import LLMRouter

FILLED = {"name": "Murugan", "age": 64, "chief_complaint_en": "fever"}


def test_yes_and_no_words_at_consent() -> None:
    assert quick_yes_no("சரி.", "CONSENT").consent == "yes"
    assert quick_yes_no("Okay", "CONSENT").consent == "yes"
    assert quick_yes_no("ஆமா சரி", "CONSENT").consent == "yes"
    assert quick_yes_no("வேண்டாம்", "CONSENT").consent == "no"


def test_yes_and_no_words_at_readback_set_confirm() -> None:
    assert quick_yes_no("ஆமா", "READBACK").confirm == "yes"
    assert quick_yes_no("இல்ல", "READBACK").confirm == "no"


def test_yes_with_affirming_words_at_readback_is_yes() -> None:
    # Phone test, Mon 30 Nov: the LLM once returned no confirm for this exact transcript.
    assert quick_yes_no("சரி, எல்லாம் சரியாயிருக்கு.", "READBACK").confirm == "yes"
    assert quick_yes_no("ஆமா, சரி தான்", "READBACK").confirm == "yes"
    assert quick_yes_no("Yes, everything is correct", "READBACK").confirm == "yes"


def test_yes_mixed_with_a_correction_or_a_no_still_goes_to_the_llm() -> None:
    assert quick_yes_no("சரி, ஆனா 5 நாளா", "READBACK") is None
    assert quick_yes_no("இல்ல, எல்லாம் சரியாயிருக்கு", "READBACK") is None
    assert quick_yes_no("எல்லாம் இருக்கு", "READBACK") is None
    assert quick_yes_no("yes but not the fever", "READBACK") is None


def test_anything_else_goes_to_the_llm() -> None:
    assert quick_yes_no("சரி ஆனா ஒரு கேள்வி", "CONSENT") is None
    assert quick_yes_no("ஆமா இல்ல", "READBACK") is None
    assert quick_yes_no("சரி", "INTAKE") is None
    assert quick_yes_no("", "CONSENT") is None


def test_language_is_detected_from_the_script() -> None:
    assert quick_yes_no("சரி", "CONSENT").detected_language == "ta"
    assert quick_yes_no("yes", "CONSENT").detected_language == "en"


async def test_consent_yes_skips_the_llm_and_asks_the_first_question() -> None:
    llm = FakeLLM(result={})
    state, action, _ = await step(IntakeState(), "சரி.", LLMRouter(primary=llm, fallback=None))
    assert llm.calls == 0
    assert state.phase == "INTAKE" and action.kind == "ask"


async def test_readback_yes_skips_the_llm_and_finishes() -> None:
    llm = FakeLLM(result={})
    readback = IntakeState(phase="READBACK", filled=dict(FILLED), answered={"name_age", "chief_complaint"})
    state, _, _ = await step(readback, "ஆமா", LLMRouter(primary=llm, fallback=None))
    assert llm.calls == 0
    assert state.phase == "DONE"


def test_romanised_tanglish_yes_no_counts_as_tamil() -> None:
    for word in ("sari", "aama", "illa"):
        assert quick_yes_no(word, "CONSENT").detected_language == "ta", word
    assert quick_yes_no("ok", "CONSENT").detected_language == "en"


def test_mixed_no_then_yes_goes_to_the_llm() -> None:
    assert quick_yes_no("இல்ல சரி", "READBACK") is None


async def test_red_flag_at_consent_still_escalates_before_the_shortcut() -> None:
    llm = FakeLLM(result={})
    state, action, hits = await step(IntakeState(), "சரி நெஞ்சு வலிக்குது", LLMRouter(primary=llm, fallback=None))
    assert hits and action.kind == "escalate"
