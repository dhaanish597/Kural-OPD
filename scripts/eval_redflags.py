"""Evaluate deterministic red-flag lexicon recall and precision on eval/redflag_cases.jsonl."""

from __future__ import annotations

import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "api"))

from app.domain.redflags import detect

CASES_FILE = REPO_ROOT / "eval" / "redflag_cases.jsonl"


def main() -> int:
    cases = [
        json.loads(line)
        for line in CASES_FILE.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    tp = fp = fn = tn = 0
    misses: list[str] = []
    for case in cases:
        hits = detect(case["text"])
        predicted = bool(hits)
        expected = bool(case["expect_flag"])
        if expected and predicted:
            tp += 1
        elif not expected and not predicted:
            tn += 1
        elif expected and not predicted:
            fn += 1
            misses.append(f"FN: {case['text']!r}")
        else:
            fp += 1
            misses.append(f"FP: {case['text']!r} -> {[h.category for h in hits]}")

    recall = tp / (tp + fn) if (tp + fn) else 1.0
    precision = tp / (tp + fp) if (tp + fp) else 1.0
    print(f"Red-flag eval ({len(cases)} cases): TP={tp} TN={tn} FP={fp} FN={fn}")
    print(f"Recall:    {recall * 100:.1f}%")
    print(f"Precision: {precision * 100:.1f}%")
    for m in misses:
        print(f"  {m}")
    return 0 if fn == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
