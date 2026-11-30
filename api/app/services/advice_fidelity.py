"""Drug, number, unit and negation checks on a Tamil advice draft, and the LLM request text."""

from __future__ import annotations

import re
from collections.abc import Sequence

from app.domain.domain_terms import KEYTERMS
from app.services.advice_checks import negation_issues, unit_issues

NUMBER_RE = re.compile(r"\b\d+(?:\.\d+)?\b")
WORD_RE = re.compile(r"\b[A-Za-z][A-Za-z0-9-]{3,}\b")

FREQ_WORD_NUMBERS = {"once": "1", "twice": "2", "thrice": "3"}
COMMON_NON_DRUG_WORDS = {
    "take", "after", "before", "food", "meal", "meals", "days", "daily", "morning",
    "night", "evening", "water", "warm", "tablet", "tablets", "capsule", "capsules",
    "syrup", "drops", "once", "twice", "thrice", "times", "avoid", "rest", "drink",
    "please", "return", "come", "back", "clinic", "hospital", "doctor", "hours",
    "hour", "week", "weeks", "fever", "pain", "cough", "cold", "headache", "with",
    "without", "empty", "stomach", "continue", "stop", "regular", "normal", "plenty",
    "fluids", "check", "again", "next", "visit", "immediately", "emergency", "salt",
    "sugar", "spicy", "oily", "sleep", "well", "your", "this", "that", "from", "into",
    "every", "each", "both", "half", "full", "dose", "doses", "medicine", "medicines",
}


def _extract_numbers(text: str) -> set[str]:
    return {m.group(0) for m in NUMBER_RE.finditer(text)}


def _allowed_source_numbers(advice_en: str) -> set[str]:
    nums = _extract_numbers(advice_en)
    lower = advice_en.lower()
    for word, digit in FREQ_WORD_NUMBERS.items():
        if re.search(rf"\b{word}\b", lower):
            nums.add(digit)
    return nums


def _extract_drug_tokens(text: str) -> set[str]:
    tokens: set[str] = set()
    for match in WORD_RE.finditer(text):
        word = match.group(0)
        low = word.lower()
        if low in COMMON_NON_DRUG_WORDS:
            continue
        if word[0].isupper() or low in {k.lower() for k in KEYTERMS}:
            tokens.add(low)
    return tokens


def _tamil_issues(
    advice_en: str, advice_ta: str, allowed_nums: set[str], src_drugs: set[str]
) -> list[str]:
    issues: list[str] = []
    src_nums = _extract_numbers(advice_en)
    ta_nums = _extract_numbers(advice_ta)

    missing_nums = sorted(src_nums - ta_nums)
    if missing_nums:
        issues.append(f"Missing numbers in Tamil advice: {', '.join(missing_nums)}")

    extra_ta_nums = sorted(ta_nums - allowed_nums)
    if extra_ta_nums:
        issues.append(f"Unrequested numbers added in Tamil advice: {', '.join(extra_ta_nums)}")

    ta_lower = advice_ta.lower()
    missing_drugs = sorted(d for d in src_drugs if d not in ta_lower)
    if missing_drugs:
        issues.append(f"Missing drug names in Tamil advice: {', '.join(missing_drugs)}")

    extra_ta_drugs = sorted(_extract_drug_tokens(advice_ta) - src_drugs)
    if extra_ta_drugs:
        issues.append(f"Unrequested drug names added in Tamil advice: {', '.join(extra_ta_drugs)}")
    return issues


def _back_translation_issues(
    back_translation_en: str, allowed_nums: set[str], src_drugs: set[str]
) -> list[str]:
    issues: list[str] = []
    extra_bt_nums = sorted(_extract_numbers(back_translation_en) - allowed_nums)
    if extra_bt_nums:
        issues.append(f"Unrequested numbers in back-translation: {', '.join(extra_bt_nums)}")
    extra_bt_drugs = sorted(_extract_drug_tokens(back_translation_en) - src_drugs)
    if extra_bt_drugs:
        issues.append(f"Unrequested drug names in back-translation: {', '.join(extra_bt_drugs)}")
    return issues


def verify_advice_fidelity(
    advice_en: str,
    advice_ta: str,
    back_translation_en: str | None = None,
) -> list[str]:
    """Check that all drug names and numbers survive unchanged and none are invented."""
    allowed_nums = _allowed_source_numbers(advice_en)
    src_drugs = _extract_drug_tokens(advice_en)
    issues = [
        *_tamil_issues(advice_en, advice_ta, allowed_nums, src_drugs),
        *unit_issues(advice_en, advice_ta),
        *negation_issues(advice_en, advice_ta),
    ]
    if back_translation_en:
        issues = [*issues, *_back_translation_issues(back_translation_en, allowed_nums, src_drugs)]
    return issues


def _drug_words(text_en: str) -> list[str]:
    """Drug names as the doctor wrote them, in order, for the prompt."""
    drugs = _extract_drug_tokens(text_en)
    words: list[str] = []
    for match in WORD_RE.finditer(text_en):
        word = match.group(0)
        if word.lower() in drugs and word not in words:
            words.append(word)
    return words


def advice_user_message(text_en: str, issues: Sequence[str] = ()) -> str:
    """The LLM request: the advice, the drug names to copy in English, and any failed checks."""
    lines = [f"Doctor advice (English): {text_en}"]
    drugs = _drug_words(text_en)
    if drugs:
        lines.append(f"Keep these exactly in English letters: {', '.join(drugs)}")
    if issues:
        lines.append("Your previous draft failed these checks. Fix them: " + "; ".join(issues))
    return "\n".join(lines)
