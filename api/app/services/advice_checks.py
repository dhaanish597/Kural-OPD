"""Extra advice fidelity checks for dose units and negations (clinical-safety review, 28 Nov).

The plan's guard compares drug names and numbers. These catch two silent flips it missed:
"5 ml" becoming "5 mg", and "do not take X" becoming "take X".
"""

from __future__ import annotations

import re

# (?![A-Za-z]) instead of \b: Tamil letters count as word characters, so "mgஐ" has no \b.
_DOSE_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(mcg|mg|ml|iu|units?|g)(?![A-Za-z])", re.IGNORECASE)
_NEGATION_EN_RE = re.compile(r"\b(not|don't|dont|never|avoid|stop)\b", re.IGNORECASE)
# Detection-only markers (never spoken): வேண்டாம் (don't), கூடாது (must not), நிறுத்து (stop), தவிர் (avoid).
_NEGATION_TA_MARKERS = ("வேண்டாம்", "கூடாது", "நிறுத்", "தவிர்")


def _doses(text: str) -> list[str]:
    return sorted(f"{num} {unit.lower().rstrip('s')}" for num, unit in _DOSE_RE.findall(text))


def unit_issues(advice_en: str, advice_ta: str) -> list[str]:
    """Every '<number> <unit>' in the English must appear unchanged in the Tamil."""
    tamil = _doses(advice_ta)
    missing = [d for d in _doses(advice_en) if d not in tamil]
    if not missing:
        return []
    return [f"Dose unit changed or missing in Tamil advice: {', '.join(missing)}"]


def negation_issues(advice_en: str, advice_ta: str) -> list[str]:
    """If the English says not, never, avoid or stop, the Tamil must carry a negation marker."""
    if not _NEGATION_EN_RE.search(advice_en):
        return []
    if any(marker in advice_ta for marker in _NEGATION_TA_MARKERS):
        return []
    return ["English advice has a negation (not, avoid, stop) but the Tamil has no negation word"]
