from __future__ import annotations

from pathlib import Path

import pytest

from app.domain.templates import TEMPLATE_KEYS, TEMPLATES, say

REPO_ROOT = Path(__file__).resolve().parents[3]
PLAN_FILE = REPO_ROOT / "docs" / "KURAL_OPD_IMPLEMENTATION_PLAN.md"


def test_templates_have_no_em_dash_and_both_langs() -> None:
    for key in TEMPLATE_KEYS:
        for lang in ("ta", "en"):
            rendered = say(key, lang, n=1)
            assert rendered.strip()
            assert "\u2014" not in rendered


def test_templates_match_plan_section_5_6_verbatim() -> None:
    if not PLAN_FILE.exists():
        pytest.skip("Excluded plan file not present in clean clone")
    text = PLAN_FILE.read_text(encoding="utf-8")
    section = text.split("### 5.6 Fixed spoken copy")[1].split("### 5.7")[0]
    plan_templates: dict[str, dict[str, str]] = {}
    for line in section.splitlines():
        if not line.startswith("|") or line.startswith("| Key") or line.startswith("|---"):
            continue
        parts = [p.strip() for p in line.strip().strip("|").split("|")]
        key, ta, en = parts[0], parts[1], parts[2]
        plan_templates[key] = {"ta": ta, "en": en}
    assert TEMPLATES == plan_templates
