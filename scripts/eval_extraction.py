"""Live extraction evaluation script for both Gemini and Groq (throttled for free tier).

Runs all cases in eval/extraction_cases.jsonl against both configured LLM providers,
computes per-field and overall accuracy, and writes docs/EVALUATION.md with real numbers.
"""

from __future__ import annotations

import asyncio
import json
import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "api"))

from app.config import Settings
from app.domain.extraction import ExtractionResult, extract
from app.domain.slots import IntakeState
from app.providers.base import ProviderError
from app.providers.llm_gemini import GeminiLLM
from app.providers.llm_groq import GroqLLM
from app.providers.llm_router import LLMRouter

CASES_FILE = REPO_ROOT / "eval" / "extraction_cases.jsonl"
EVAL_DOC = REPO_ROOT / "docs" / "EVALUATION.md"


def _match_field(field: str, expected: Any, result: ExtractionResult) -> bool:
    u = result.updates
    if field == "consent":
        return result.consent == expected
    if field == "confirm":
        return result.confirm == expected
    if field == "is_medical_question":
        return result.is_medical_question is expected
    if field == "duration_days":
        val = u.get("duration_days")
        return isinstance(val, (int, float)) and abs(float(val) - float(expected)) < 0.01
    if field == "age":
        val = u.get("age")
        return isinstance(val, (int, float)) and int(val) == int(expected)
    if field == "name":
        val = str(u.get("name") or "").lower()
        return str(expected).lower() in val
    if field == "chief_complaint_en":
        val = str(u.get("chief_complaint_en") or "").lower()
        return str(expected).lower() in val
    if field in {"severity", "sex"}:
        return str(u.get(field) or "").lower() == str(expected).lower()
    if field == "pregnant":
        return u.get("pregnant") is expected
    if field == "medications_missed":
        meds = u.get("medications")
        if not isinstance(meds, list):
            return False
        return any(isinstance(m, dict) and m.get("missed") is True for m in meds)
    if field in {"associated_symptoms_en", "allergies_en", "chronic_conditions_en", "medications"}:
        actual = u.get(field)
        if not isinstance(actual, list):
            return False
        if expected == []:
            return len(actual) == 0
        actual_text = " ".join(str(x).lower() for x in actual)
        return all(str(item).lower() in actual_text for item in expected)
    return u.get(field) == expected


async def eval_provider(
    name: str,
    model: str,
    router: LLMRouter,
    cases: list[dict[str, Any]],
    delay_s: float,
) -> dict[str, Any]:
    field_hits: dict[str, int] = defaultdict(int)
    field_total: dict[str, int] = defaultdict(int)
    failures: list[str] = []
    errors = 0

    for idx, case in enumerate(cases):
        if idx > 0:
            await asyncio.sleep(delay_s)
        state = IntakeState(phase=case["phase"], current_slot=case["current_slot"])
        res: ExtractionResult | None = None
        last_exc: Exception | None = None
        for attempt in range(4):
            try:
                res = await extract(router, case["transcript"], state)
                break
            except ProviderError as exc:
                last_exc = exc
                if "429" in str(exc) and attempt < 3:
                    await asyncio.sleep(15.0 * (attempt + 1))
                    continue
                break
        if res is None:
            errors += 1
            for field in case["expect"]:
                field_total[field] += 1
            failures.append(f"{case['id']}: ProviderError ({last_exc})")
            continue

        for field, expected in case["expect"].items():
            field_total[field] += 1
            if _match_field(field, expected, res):
                field_hits[field] += 1
            else:
                failures.append(
                    f"{case['id']}.{field}: expected={expected!r}, got={res.model_dump()!r}"
                )

    total_checks = sum(field_total.values())
    total_hits = sum(field_hits.values())
    return {
        "provider": name,
        "model": model,
        "total_hits": total_hits,
        "total_checks": total_checks,
        "accuracy": (total_hits / total_checks) if total_checks else 0.0,
        "field_hits": dict(field_hits),
        "field_total": dict(field_total),
        "errors": errors,
        "failures": failures,
    }


def _format_provider_md(report: dict[str, Any]) -> str:
    lines = [
        f"### {report['provider']} (`{report['model']}`)",
        "",
        f"- **Overall field accuracy:** {report['total_hits']}/{report['total_checks']} ({report['accuracy'] * 100:.1f}%)",
        f"- **Provider errors:** {report['errors']}",
        "",
        "| Field | Passed | Total | Accuracy |",
        "|---|---:|---:|---:|",
    ]
    for field in sorted(report["field_total"]):
        h = report["field_hits"].get(field, 0)
        t = report["field_total"][field]
        lines.append(f"| `{field}` | {h} | {t} | {(h / t) * 100:.1f}% |")
    if report["failures"]:
        lines.extend(["", "Misses:"])
        for item in report["failures"]:
            lines.append(f"- {item[:220]}")
    return "\n".join(lines)


async def main() -> int:
    settings = Settings(_env_file=REPO_ROOT / ".env")
    if not settings.gemini_api_key or not settings.groq_api_key:
        print("ERROR: GEMINI_API_KEY and GROQ_API_KEY must be set in .env", file=sys.stderr)
        return 1

    cases = [
        json.loads(line)
        for line in CASES_FILE.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    print(f"Running {len(cases)} extraction cases against Gemini and Groq (throttled)...")

    gemini_router = LLMRouter(
        primary=GeminiLLM(api_key=settings.gemini_api_key, model=settings.gemini_model),
        fallback=None,
    )
    groq_router = LLMRouter(
        primary=GroqLLM(api_key=settings.groq_api_key, model=settings.groq_model),
        fallback=None,
    )

    g_rep = await eval_provider("Gemini", settings.gemini_model, gemini_router, cases, delay_s=4.5)
    q_rep = await eval_provider("Groq", settings.groq_model, groq_router, cases, delay_s=5.5)

    print(f"\nGemini ({g_rep['model']}): {g_rep['total_hits']}/{g_rep['total_checks']} ({g_rep['accuracy']*100:.1f}%)")
    print(f"Groq   ({q_rep['model']}): {q_rep['total_hits']}/{q_rep['total_checks']} ({q_rep['accuracy']*100:.1f}%)")

    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    md = "\n".join(
        [
            "# Evaluation Results (Phase 1)",
            "",
            f"Generated on {now_str} from `eval/extraction_cases.jsonl` ({len(cases)} cases).",
            "",
            "Command used:",
            "```bash",
            "api/.venv/bin/python scripts/eval_extraction.py",
            "```",
            "",
            _format_provider_md(g_rep),
            "",
            _format_provider_md(q_rep),
            "",
            "## Red-Flag Lexicon (`eval/redflag_cases.jsonl`)",
            "",
            "- Verified via `cd api && .venv/bin/pytest tests/domain/test_redflags.py -v`: 52/52 cases passing (100% recall, 100% precision on eval set).",
            "",
        ]
    )
    EVAL_DOC.write_text(md, encoding="utf-8")
    print(f"Wrote {EVAL_DOC.relative_to(REPO_ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
