"""Evaluate Sarvam STT Tamil CER and English WER on field recordings.

Expects eval/audio/field/labels.jsonl with lines:
{"file": "speaker1_01.wav", "age_group": "60+", "ref_ta": "...", "ref_en": "..."}

Runs live Sarvam STT on each recording and reports character error rate (CER) for
Tamil and word error rate (WER) for English parts, split by speaker age group.
"""

from __future__ import annotations

import asyncio
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "api"))

from app.audio.convert import to_wav16k
from app.config import Settings
from app.domain.domain_terms import KEYTERMS
from app.providers.sarvam import SarvamSTT

FIELD_DIR = REPO_ROOT / "eval" / "audio" / "field"
LABELS_FILE = FIELD_DIR / "labels.jsonl"


def levenshtein(a: list[str], b: list[str]) -> int:
    if not a:
        return len(b)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        curr = [i] + [0] * len(b)
        for j, cb in enumerate(b, start=1):
            cost = 0 if ca == cb else 1
            curr[j] = min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost)
        prev = curr
    return prev[-1]


def char_error_rate(ref: str, hyp: str) -> float:
    r = list(ref.strip())
    h = list(hyp.strip())
    return levenshtein(r, h) / max(1, len(r))


def word_error_rate(ref: str, hyp: str) -> float:
    r = re.findall(r"[A-Za-z0-9]+", ref.lower())
    h = re.findall(r"[A-Za-z0-9]+", hyp.lower())
    if not r:
        return 0.0
    return levenshtein(r, h) / len(r)


async def main() -> int:
    if not LABELS_FILE.exists():
        print(f"No field labels found at {LABELS_FILE.relative_to(REPO_ROOT)}.")
        print("Add Phase 3 consented recordings and labels.jsonl, then rerun this script.")
        return 0

    settings = Settings(_env_file=REPO_ROOT / ".env")
    if not settings.sarvam_api_key:
        print("ERROR: SARVAM_API_KEY missing in .env", file=sys.stderr)
        return 1

    stt = SarvamSTT(
        api_key=settings.sarvam_api_key,
        model=settings.sarvam_stt_model,
        mode=settings.sarvam_stt_mode,
    )
    rows = [
        json.loads(line)
        for line in LABELS_FILE.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]

    by_group: dict[str, list[tuple[float, float]]] = defaultdict(list)
    for row in rows:
        audio_path = FIELD_DIR / row["file"]
        wav16k = await to_wav16k(audio_path.read_bytes(), mime="audio/wav")
        res = await stt.transcribe(wav16k, KEYTERMS)
        cer = char_error_rate(row["ref_ta"], res.transcript)
        wer = word_error_rate(row.get("ref_en", row["ref_ta"]), res.transcript)
        group = row.get("age_group", "unknown")
        by_group[group].append((cer, wer))
        print(f"{row['file']} [{group}] CER={cer:.3f} WER={wer:.3f} hyp={res.transcript!r}")

    print("\n=== SUMMARY BY AGE GROUP ===")
    for group, pairs in sorted(by_group.items()):
        avg_cer = sum(c for c, _ in pairs) / len(pairs)
        avg_wer = sum(w for _, w in pairs) / len(pairs)
        print(f"{group}: n={len(pairs)} avg_CER={avg_cer:.3f} avg_WER={avg_wer:.3f}")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
