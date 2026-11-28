"""Generate docs/USAGE.md from real usage_events rows in DATABASE_URL.

Uses verified pay-as-you-go pricing recorded in docs/PROVIDERS.md (checked 2026-11-28):
- Sarvam STT (saaras:v4): INR 0.49 / minute (https://www.sarvam.ai/api-pricing)
- Sarvam TTS (bulbul:v3): INR 3.00 / 1,000 characters (https://www.sarvam.ai/api-pricing)
- Gemini (gemini-3.5-flash-lite): free tier on AI Studio; paid $0.30/1M in, $2.50/1M out
- Groq (openai/gpt-oss-20b): $0.075/1M in, $0.30/1M out
"""

from __future__ import annotations

import sys
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "api"))

from sqlalchemy import select

from app.config import Settings
from app.db.models import Encounter, UsageEvent
from app.db.session import create_db_engine, make_session_factory

USAGE_DOC = REPO_ROOT / "docs" / "USAGE.md"
WAV16K_BYTES_PER_MINUTE = 16000 * 2 * 60


def _pct(sorted_vals: list[int], pct: float) -> int:
    if not sorted_vals:
        return 0
    idx = min(len(sorted_vals) - 1, max(0, int((len(sorted_vals) - 1) * pct)))
    return sorted_vals[idx]


def main() -> int:
    settings = Settings(_env_file=REPO_ROOT / ".env")
    engine = create_db_engine(settings.database_url)
    factory = make_session_factory(engine)
    with factory() as db:
        events = list(db.scalars(select(UsageEvent)).all())
        completed = db.query(Encounter).filter(Encounter.status.in_(["AWAITING_DOCTOR", "SEEN", "ADVICE_SENT"])).count()

    grouped: dict[tuple[str, str], list[UsageEvent]] = defaultdict(list)
    for ev in events:
        grouped[(ev.provider, ev.op)].append(ev)

    lines = [
        "# Usage and Latency Telemetry",
        "",
        f"Generated on {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')} via `api/.venv/bin/python scripts/usage_report.py`.",
        "",
        f"- **Completed intakes:** {completed}",
        f"- **Total logged provider events:** {len(events)}",
        "",
        "| Provider | Op | Calls | Success Rate | p50 (ms) | p95 (ms) | Total Units |",
        "|---|---|---:|---:|---:|---:|---:|",
    ]
    stt_bytes = 0
    tts_chars = 0
    for (provider, op), items in sorted(grouped.items()):
        ok_items = [e for e in items if e.ok]
        lat = sorted(e.ms for e in ok_items)
        units = sum(e.units for e in items)
        if op == "stt":
            stt_bytes += units
        elif op == "tts":
            tts_chars += units
        lines.append(
            f"| {provider} | {op} | {len(items)} | {(len(ok_items)/len(items))*100:.1f}% | "
            f"{_pct(lat, 0.50)} | {_pct(lat, 0.95)} | {units} |"
        )

    stt_cost_inr = (stt_bytes / WAV16K_BYTES_PER_MINUTE) * 0.49
    tts_cost_inr = (tts_chars / 1000.0) * 3.00
    total_inr = stt_cost_inr + tts_cost_inr
    per_intake = total_inr / completed if completed else 0.0

    lines.extend(
        [
            "",
            "## Estimated Speech Cost (INR, Pay-as-You-Go Rates)",
            "",
            f"- Sarvam STT (`saaras:v4` at INR 0.49/min): INR {stt_cost_inr:.2f}",
            f"- Sarvam TTS (`bulbul:v3` at INR 3.00/1,000 chars): INR {tts_cost_inr:.2f}",
            f"- Combined speech cost per completed intake: INR {per_intake:.2f}",
            "- LLM extraction runs on Gemini AI Studio free tier with Groq fallback (`docs/PROVIDERS.md`).",
            "",
        ]
    )
    USAGE_DOC.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {USAGE_DOC.relative_to(REPO_ROOT)} ({len(events)} events, {completed} completed intakes).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
