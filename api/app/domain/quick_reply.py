"""Deterministic yes/no at consent and read-back, so a plain "சரி" needs no LLM round trip."""

from __future__ import annotations

from app.domain.extraction import ExtractionResult

YES_WORDS = {"ஆமா", "சரி", "yes", "ok", "okay", "aama", "sari"}
NO_WORDS = {"இல்ல", "வேண்டாம்", "no", "illa"}
_FIELD_BY_PHASE = {"CONSENT": "consent", "READBACK": "confirm"}
_TAMIL = range(0x0B80, 0x0C00)


def _answer(words: list[str]) -> str | None:
    if words and all(w in YES_WORDS for w in words):
        return "yes"
    if words and all(w in NO_WORDS for w in words):
        return "no"
    return None


def quick_yes_no(transcript: str, phase: str) -> ExtractionResult | None:
    """Return an extraction for an all-yes or all-no utterance at CONSENT/READBACK, else None."""
    field = _FIELD_BY_PHASE.get(phase)
    words = [w.casefold().strip(".,!?") for w in transcript.split()]
    answer = _answer([w for w in words if w])
    if field is None or answer is None:
        return None
    tamil = any(ord(ch) in _TAMIL for ch in transcript)
    return ExtractionResult(
        updates={},
        gloss_en=answer,
        is_medical_question=False,
        detected_language="ta" if tamil else "en",
        **{field: answer},
    )
