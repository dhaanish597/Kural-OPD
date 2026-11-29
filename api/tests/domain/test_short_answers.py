"""One-word answers like "Danish19" or "19." are real answers, not noise (Sun 29 Nov live test)."""

from __future__ import annotations

from typing import Any

from app.domain.extraction import llm_transcript
from app.domain.slots import IntakeState
from app.domain.state import step
from app.providers.fakes import FakeLLM
from app.providers.llm_router import LLMRouter

EMPTY: dict[str, Any] = {
    "updates": {}, "gloss_en": "test", "quote_ta": None, "is_medical_question": False,
    "consent": None, "confirm": None, "detected_language": "en",
}


def _intake(slot: str = "name_age") -> IntakeState:
    return IntakeState(phase="INTAKE", current_slot=slot)


async def test_glued_name_and_age_reaches_the_extractor() -> None:
    llm = FakeLLM(result={**EMPTY, "updates": {"name": "Danish", "age": 19}})
    state, action, _ = await step(_intake(), "Danish19", LLMRouter(primary=llm, fallback=None))
    assert llm.calls == 1
    assert "Transcript: Danish 19" in llm.last_user
    assert state.filled.get("name") == "Danish" and state.filled.get("age") == 19
    assert action.kind != "didnt_hear"


async def test_a_bare_number_reaches_the_extractor() -> None:
    llm = FakeLLM(result={**EMPTY, "updates": {"duration_days": 3}})
    await step(_intake("duration"), "3.", LLMRouter(primary=llm, fallback=None))
    assert llm.calls == 1


async def test_fillers_still_count_as_a_miss_without_an_llm_call() -> None:
    for filler in ("ம்ம்", "hmm", "uh"):
        llm = FakeLLM(result=EMPTY)
        _, action, _ = await step(_intake(), filler, LLMRouter(primary=llm, fallback=None))
        assert llm.calls == 0, filler
        assert action.kind == "didnt_hear", filler


def test_letters_and_digits_are_split_for_the_extractor() -> None:
    assert llm_transcript("Danish19") == "Danish 19"
    assert llm_transcript("3நாளா fever") == "3 நாளா fever"
    assert llm_transcript("BP 140/90") == "BP 140/90"


async def test_stretched_fillers_and_stray_letters_are_a_miss_without_an_llm_call() -> None:
    for noise in ("ம்ம்ம்", "ம்ம்...", "hmmm", "Hmm.", "a"):
        llm = FakeLLM(result=EMPTY)
        _, action, _ = await step(_intake(), noise, LLMRouter(primary=llm, fallback=None))
        assert llm.calls == 0, noise
        assert action.kind == "didnt_hear", noise


async def test_short_tamil_word_with_a_vowel_sign_reaches_the_extractor() -> None:
    llm = FakeLLM(result=EMPTY)
    await step(_intake("chief_complaint"), "கை", LLMRouter(primary=llm, fallback=None))
    assert llm.calls == 1


def test_medical_tokens_in_capitals_are_not_split() -> None:
    assert llm_transcript("COVID19 vandhuchu") == "COVID19 vandhuchu"
    assert llm_transcript("H1N1") == "H1N1"
