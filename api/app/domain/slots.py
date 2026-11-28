from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field

SLOT_ORDER: list[str] = [
    "name_age",
    "chief_complaint",
    "duration",
    "severity",
    "associated_symptoms",
    "medications",
    "allergies",
    "chronic_conditions",
    "sex",
    "pregnancy",
]
MAX_FOLLOW_UPS = 8

MAX_LIST_ITEMS = 10
MAX_TEXT_CHARS = 80
MAX_COMPLAINT_CHARS = 200

VALID_SEVERITIES = {"mild", "moderate", "severe"}
VALID_SEXES = {"female", "male", "other"}

Phase = Literal[
    "CONSENT",
    "INTAKE",
    "READBACK",
    "CORRECTION",
    "DONE",
    "ESCALATED",
    "HANDOFF",
]


class IntakeState(BaseModel):
    phase: Phase = "CONSENT"
    filled: dict[str, Any] = Field(default_factory=dict)
    answered: set[str] = Field(default_factory=set)
    unclear: set[str] = Field(default_factory=set)
    misses: dict[str, int] = Field(default_factory=dict)
    follow_ups_asked: int = 0
    current_slot: str | None = None
    english_streak: int = 0
    reply_lang: Literal["ta", "en"] = "ta"
    started_at_ts: float | None = None


def _can_write(state: IntakeState, slot: str) -> bool:
    return state.phase == "CORRECTION" or slot not in state.answered


def _clean_text(value: Any, limit: int = MAX_TEXT_CHARS) -> str | None:
    """Trimmed, length-capped string, or None for anything that is not non-empty text."""
    if not isinstance(value, str) or not value.strip():
        return None
    return value.strip()[:limit]


def _clean_medication(item: Any) -> dict[str, Any] | None:
    """Accept {"name", "missed"} dicts or bare strings from the LLM; drop anything else."""
    raw_name = item.get("name") if isinstance(item, dict) else item
    name = _clean_text(raw_name)
    if name is None:
        return None
    missed = item.get("missed") if isinstance(item, dict) else None
    return {"name": name, "missed": missed if isinstance(missed, bool) else None}


def _clean_list(key: str, values: list[Any]) -> list[Any]:
    """Normalise LLM list output so the doctor card schema never fails on one bad item."""
    cleaner = _clean_medication if key == "medications" else _clean_text
    cleaned = [c for c in (cleaner(v) for v in values) if c is not None]
    return cleaned[:MAX_LIST_ITEMS]


def _apply_name_age(state: IntakeState, updates: dict[str, Any]) -> bool:
    if not _can_write(state, "name_age"):
        return False
    changed = False
    name = _clean_text(updates.get("name"))
    if name is not None:
        state.filled["name"] = name
        changed = True
    age = updates.get("age")
    if isinstance(age, (int, float)) and not isinstance(age, bool) and 0 <= int(age) <= 120:
        state.filled["age"] = int(age)
        changed = True
    if "name" in state.filled and "age" in state.filled:
        state.answered.add("name_age")
        state.unclear.discard("name_age")
    return changed


def _apply_chief_complaint(state: IntakeState, updates: dict[str, Any]) -> bool:
    if not _can_write(state, "chief_complaint"):
        return False
    en = _clean_text(updates.get("chief_complaint_en"), MAX_COMPLAINT_CHARS)
    ta = _clean_text(updates.get("chief_complaint_ta"), MAX_COMPLAINT_CHARS)
    if en is not None:
        state.filled["chief_complaint_en"] = en
        if ta is not None:
            state.filled["chief_complaint_ta"] = ta
        state.answered.add("chief_complaint")
        state.unclear.discard("chief_complaint")
        return True
    return False


def _apply_duration(state: IntakeState, updates: dict[str, Any]) -> bool:
    if not _can_write(state, "duration"):
        return False
    val = updates.get("duration_days")
    if isinstance(val, (int, float)) and not isinstance(val, bool) and 0 < float(val) <= 730:
        state.filled["duration_days"] = float(val)
        state.answered.add("duration")
        state.unclear.discard("duration")
        return True
    return False


def _apply_scalar_enum(
    state: IntakeState, updates: dict[str, Any], slot: str, key: str, allowed: set[str]
) -> bool:
    if not _can_write(state, slot):
        return False
    val = updates.get(key)
    if isinstance(val, str) and val.lower().strip() in allowed:
        state.filled[key] = val.lower().strip()
        state.answered.add(slot)
        state.unclear.discard(slot)
        return True
    return False


def _apply_list_slot(
    state: IntakeState, updates: dict[str, Any], slot: str, key: str
) -> bool:
    if not _can_write(state, slot):
        return False
    val = updates.get(key)
    if isinstance(val, list):
        state.filled[key] = _clean_list(key, val)
        state.answered.add(slot)
        state.unclear.discard(slot)
        return True
    return False


def apply_updates(state: IntakeState, updates: dict[str, Any]) -> list[str]:
    """Validate and apply extracted updates to state. Returns accepted slot names."""
    accepted: list[str] = []
    if _apply_name_age(state, updates):
        accepted.append("name_age")
    if _apply_chief_complaint(state, updates):
        accepted.append("chief_complaint")
    if _apply_duration(state, updates):
        accepted.append("duration")
    if _apply_scalar_enum(state, updates, "severity", "severity", VALID_SEVERITIES):
        accepted.append("severity")
    if _apply_list_slot(state, updates, "associated_symptoms", "associated_symptoms_en"):
        accepted.append("associated_symptoms")
    if _apply_list_slot(state, updates, "medications", "medications"):
        accepted.append("medications")
    if _apply_list_slot(state, updates, "allergies", "allergies_en"):
        accepted.append("allergies")
    if _apply_list_slot(state, updates, "chronic_conditions", "chronic_conditions_en"):
        accepted.append("chronic_conditions")
    if _apply_scalar_enum(state, updates, "sex", "sex", VALID_SEXES):
        accepted.append("sex")
    if _can_write(state, "pregnancy") and isinstance(updates.get("pregnant"), bool):
        state.filled["pregnant"] = updates["pregnant"]
        state.answered.add("pregnancy")
        state.unclear.discard("pregnancy")
        accepted.append("pregnancy")
    return accepted


def next_slot(state: IntakeState) -> str | None:
    """Return the next unanswered, non-unclear slot respecting conditionals and MAX_FOLLOW_UPS."""
    if state.follow_ups_asked >= MAX_FOLLOW_UPS:
        return None
    age = state.filled.get("age")
    age_in_repro = isinstance(age, int) and 15 <= age <= 49
    for slot in SLOT_ORDER:
        if slot in state.answered or slot in state.unclear:
            continue
        if slot == "sex" and (not age_in_repro or "sex" in state.filled):
            continue
        if slot == "pregnancy" and not (age_in_repro and state.filled.get("sex") == "female"):
            continue
        return slot
    return None
