# Evaluation Results (Phase 1)

Generated on 2026-11-28 13:46 UTC from `eval/extraction_cases.jsonl` (26 cases).

Command used:
```bash
api/.venv/bin/python scripts/eval_extraction.py
```

### Gemini (`gemini-3.5-flash-lite`)

- **Overall field accuracy:** 31/31 (100.0%)
- **Provider errors:** 0

| Field | Passed | Total | Accuracy |
|---|---:|---:|---:|
| `age` | 3 | 3 | 100.0% |
| `allergies_en` | 2 | 2 | 100.0% |
| `associated_symptoms_en` | 2 | 2 | 100.0% |
| `chief_complaint_en` | 2 | 2 | 100.0% |
| `chronic_conditions_en` | 2 | 2 | 100.0% |
| `consent` | 1 | 1 | 100.0% |
| `duration_days` | 8 | 8 | 100.0% |
| `is_medical_question` | 1 | 1 | 100.0% |
| `medications` | 1 | 1 | 100.0% |
| `medications_missed` | 1 | 1 | 100.0% |
| `name` | 3 | 3 | 100.0% |
| `pregnant` | 1 | 1 | 100.0% |
| `severity` | 3 | 3 | 100.0% |
| `sex` | 1 | 1 | 100.0% |

### Groq (`openai/gpt-oss-20b`)

- **Overall field accuracy:** 31/31 (100.0%)
- **Provider errors:** 0

| Field | Passed | Total | Accuracy |
|---|---:|---:|---:|
| `age` | 3 | 3 | 100.0% |
| `allergies_en` | 2 | 2 | 100.0% |
| `associated_symptoms_en` | 2 | 2 | 100.0% |
| `chief_complaint_en` | 2 | 2 | 100.0% |
| `chronic_conditions_en` | 2 | 2 | 100.0% |
| `consent` | 1 | 1 | 100.0% |
| `duration_days` | 8 | 8 | 100.0% |
| `is_medical_question` | 1 | 1 | 100.0% |
| `medications` | 1 | 1 | 100.0% |
| `medications_missed` | 1 | 1 | 100.0% |
| `name` | 3 | 3 | 100.0% |
| `pregnant` | 1 | 1 | 100.0% |
| `severity` | 3 | 3 | 100.0% |
| `sex` | 1 | 1 | 100.0% |

## Red-Flag Lexicon (`eval/redflag_cases.jsonl`)

- Verified via `cd api && .venv/bin/pytest tests/domain/test_redflags.py -v`: 52/52 cases passing (100% recall, 100% precision on eval set).
