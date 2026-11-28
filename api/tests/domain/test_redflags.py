from __future__ import annotations

import json
from pathlib import Path

import pytest

from app.domain.redflags import LEXICON, PREGNANCY_BLEEDING_TERMS, detect

REPO_ROOT = Path(__file__).resolve().parents[3]
PLAN_FILE = REPO_ROOT / "docs" / "KURAL_OPD_IMPLEMENTATION_PLAN.md"


def _load_jsonl(rel_path: str) -> list[dict]:
    lines = (REPO_ROOT / rel_path).read_text(encoding="utf-8").splitlines()
    return [json.loads(line) for line in lines if line.strip()]


@pytest.mark.parametrize(
    "text,cat",
    [
        ("அம்மா நெஞ்சு வலிக்குது", "chest_pain"),
        ("Doctor, nenju valikkudhu", "chest_pain"),
        ("மூச்சு விட முடியல", "breathlessness"),
        ("பேச்சு குழறுது", "stroke"),
        ("I want to die", "self_harm"),
    ],
)
def test_detects(text: str, cat: str) -> None:
    assert cat in {hit.category for hit in detect(text)}


def test_zero_width_and_punctuation_do_not_break_match() -> None:
    assert detect("நெஞ்சு\u200b வலி!!")


def test_negation_still_triggers_red_flag() -> None:
    hits = detect("நெஞ்சு வலி இல்ல")
    assert any(h.category == "chest_pain" for h in hits)


def test_pregnancy_bleeding_rule() -> None:
    assert any(
        h.category == "pregnancy_bleeding"
        for h in detect("கொஞ்சம் ரத்தம் வருது", pregnant=True)
    )
    assert not any(
        h.category == "pregnancy_bleeding"
        for h in detect("கொஞ்சம் ரத்தம் வருது", pregnant=None)
    )
    assert not any(
        h.category == "pregnancy_bleeding"
        for h in detect("கொஞ்சம் ரத்தம் வருது", pregnant=False)
    )


def test_eval_file_cases_match_expectations() -> None:
    cases = _load_jsonl("eval/redflag_cases.jsonl")
    assert len(cases) >= 40
    for case in cases:
        hits = detect(case["text"])
        assert bool(hits) == case["expect_flag"], case["text"]
        if case["expect_flag"]:
            assert case["category"] in {h.category for h in hits}, case["text"]


def test_redflag_lexicon_matches_plan_section_5_7_verbatim() -> None:
    if not PLAN_FILE.exists():
        pytest.skip("Excluded plan file not present in clean clone")
    text = PLAN_FILE.read_text(encoding="utf-8")
    section = text.split("### 5.7 Red-flag lexicon")[1].split("### 5.8")[0]
    plan_table: dict[str, list[str]] = {}
    for line in section.splitlines():
        if not line.startswith("|") or line.startswith("| Category") or line.startswith("|---"):
            continue
        parts = [p.strip() for p in line.strip().strip("|").split("|")]
        category, terms_cell = parts[0], parts[1]
        if category == "pregnancy_bleeding":
            assert set(PREGNANCY_BLEEDING_TERMS) == {"ரத்தம்", "bleeding", "ratham"}
            continue
        plan_table[category] = [t.strip() for t in terms_cell.split(",")]
    assert LEXICON == plan_table
