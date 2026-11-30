"""Deterministic yes/no at consent and read-back, so a plain "சரி" needs no LLM round trip."""

from __future__ import annotations

import re
import unicodedata

from app.domain.extraction import ExtractionResult

YES_WORDS = {"ஆமா", "சரி", "சரியாயிருக்கு", "yes", "ok", "okay", "correct", "aama", "sari"}
NO_WORDS = {"இல்ல", "வேண்டாம்", "no", "illa"}
# Words that only reinforce a yes ("சரி, எல்லாம் சரியாயிருக்கு"). On their own they are not an answer.
AFFIRMING_WORDS = {"எல்லாம்", "தான்", "இருக்கு", "everything", "all", "is", "fine", "right"}
ROMAN_TAMIL_WORDS = {"aama", "sari", "illa"}
# Hesitation sounds, including stretched ones ("ம்ம்ம்", "hmmm"): a miss, with no LLM call.
_FILLER = re.compile(r"^(?:(?:ம்)+|ஹ்(?:ம்)+|ஆ+|h?m+|u+[hm]*|a+h+|e+r+)$")
_STRIP = ".,!?…"


def is_noise_word(word: str) -> bool:
    """True for a one-word utterance that carries no answer: a filler or a stray letter."""
    w = word.casefold().strip(_STRIP)
    if not w or _FILLER.match(w):
        return True
    # Count Tamil vowel signs (Unicode marks) too, so "கை" is two characters of content.
    content = sum(ch.isalpha() or unicodedata.category(ch).startswith("M") for ch in w)
    return not (any(ch.isdigit() for ch in w) or content >= 2)
_FIELD_BY_PHASE = {"CONSENT": "consent", "READBACK": "confirm"}
_TAMIL = range(0x0B80, 0x0C00)


def _answer(words: list[str]) -> str | None:
    if any(w in YES_WORDS for w in words) and all(w in YES_WORDS | AFFIRMING_WORDS for w in words):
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
    tamil = any(ord(ch) in _TAMIL for ch in transcript) or any(w in ROMAN_TAMIL_WORDS for w in words)
    return ExtractionResult(
        updates={},
        gloss_en=answer,
        is_medical_question=False,
        detected_language="ta" if tamil else "en",
        **{field: answer},
    )
