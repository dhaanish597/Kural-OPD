"""Spoken confirmation of corrected fields (plan Review Focus 4), built from slot values.

Never speaks internal slot keys or Python reprs. Tamil value words reuse plan 5.4 and 5.6 copy.
"""

from __future__ import annotations

from typing import Any, Literal

from app.domain.extraction import NOTED_PREFIX
from app.domain.slots import IntakeState
from app.domain.templates import say

Lang = Literal["ta", "en"]

_SLOT_FIELDS: dict[str, tuple[str, ...]] = {
    "name_age": ("name", "age"),
    "duration": ("duration_days",),
    "severity": ("severity",),
    "associated_symptoms": ("associated_symptoms_en",),
    "medications": ("medications",),
    "allergies": ("allergies_en",),
    "chronic_conditions": ("chronic_conditions_en",),
    "sex": ("sex",),
    "pregnancy": ("pregnant",),
}
_WORDS: dict[Lang, dict[str, str]] = {
    "ta": {"mild": "கொஞ்சம்", "moderate": "மிதமா", "severe": "ரொம்ப", "female": "பெண்", "male": "ஆண்",
           "yes": "ஆமா", "no": "இல்ல", "none": "இல்ல"},
    "en": {"yes": "yes", "no": "no", "none": "none"},
}


def _fields(slot: str, lang: Lang) -> tuple[str, ...]:
    if slot == "chief_complaint":
        return ("chief_complaint_ta", "chief_complaint_en") if lang == "ta" else ("chief_complaint_en",)
    return _SLOT_FIELDS.get(slot, ())


def _render_list(field: str, value: list[Any], lang: Lang) -> str:
    if field == "medications":
        value = [m.get("name") for m in value if isinstance(m, dict) and m.get("name")]
    return ", ".join(str(v) for v in value) if value else _WORDS[lang]["none"]


def _render(field: str, value: Any, lang: Lang) -> str | None:
    words = _WORDS[lang]
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return words["yes" if value else "no"]
    if isinstance(value, list):
        return _render_list(field, value, lang)
    if field == "duration_days":
        return f"{value:g} நாளா" if lang == "ta" else f"{value:g} days"
    if isinstance(value, float):
        return f"{value:g}"
    return words.get(str(value), str(value))


def confirm_text(state: IntakeState, slots: list[str]) -> str:
    """'I noted: <values>. Is that right?' for every slot the correction changed."""
    lang = state.reply_lang
    rendered = [_render(f, state.filled.get(f), lang) for s in slots for f in _fields(s, lang)]
    values = list(dict.fromkeys(r for r in rendered if r))
    body = ", ".join(values) if values else say("CORRECTION_ASK", lang)
    return f"{NOTED_PREFIX[lang]}: {body}. {say('READBACK_SUFFIX', lang)}"
