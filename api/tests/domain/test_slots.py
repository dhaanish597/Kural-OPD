from __future__ import annotations

from app.domain.domain_terms import KEYTERMS
from app.domain.slots import IntakeState, MAX_FOLLOW_UPS, SLOT_ORDER, apply_updates, next_slot


def _state_with(age: int, sex: str, all_core_answered: bool = True) -> IntakeState:
    answered = set(SLOT_ORDER[:8]) | {"sex"} if all_core_answered else set()
    return IntakeState(
        filled={"age": age, "sex": sex},
        answered=answered,
    )


def test_skips_already_answered_slots() -> None:
    state = IntakeState(answered={"name_age", "chief_complaint", "duration"})
    assert next_slot(state) == "severity"


def test_pregnancy_only_for_female_15_to_49() -> None:
    assert next_slot(_state_with(age=30, sex="female", all_core_answered=True)) == "pregnancy"
    assert next_slot(_state_with(age=60, sex="female", all_core_answered=True)) is None
    assert next_slot(_state_with(age=30, sex="male", all_core_answered=True)) is None


def test_sex_asked_only_when_age_15_to_49_and_unset() -> None:
    base_answered = set(SLOT_ORDER[:8])
    s_young = IntakeState(filled={"age": 25}, answered=set(base_answered))
    assert next_slot(s_young) == "sex"
    s_older = IntakeState(filled={"age": 64}, answered=set(base_answered))
    assert next_slot(s_older) is None


def test_implausible_duration_and_age_rejected() -> None:
    state = IntakeState()
    assert apply_updates(state, {"duration_days": 3000}) == []
    assert apply_updates(state, {"duration_days": 0}) == []
    assert apply_updates(state, {"age": 150}) == []
    assert apply_updates(state, {"age": -1}) == []


def test_does_not_overwrite_confirmed_slot_outside_correction() -> None:
    state = IntakeState(
        phase="INTAKE",
        filled={"duration_days": 2.0},
        answered={"duration"},
    )
    accepted = apply_updates(state, {"duration_days": 5.0})
    assert accepted == []
    assert state.filled["duration_days"] == 2.0


def test_correction_phase_allows_overwriting_named_slot() -> None:
    state = IntakeState(
        phase="CORRECTION",
        filled={"allergies_en": []},
        answered={"allergies"},
    )
    accepted = apply_updates(state, {"allergies_en": ["penicillin"]})
    assert accepted == ["allergies"]
    assert state.filled["allergies_en"] == ["penicillin"]


def test_max_follow_ups_goes_to_readback() -> None:
    assert next_slot(IntakeState(follow_ups_asked=MAX_FOLLOW_UPS)) is None


def test_keyterms_limits() -> None:
    assert 0 < len(KEYTERMS) <= 50
    assert all(len(term) <= 64 for term in KEYTERMS)
