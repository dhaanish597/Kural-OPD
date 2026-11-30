# Kural OPD

Voice-first Tamil and Tanglish outpatient (OPD) intake so the doctor hears the patient before the patient walks in.

- **Theme:** Healthcare access
- **State:** Tamil Nadu
- **Live link:** https://kural-opd.vercel.app (kiosk: https://kural-opd.vercel.app/kiosk, nurse queue: https://kural-opd.vercel.app/nurse). Free hosting; if the API has been idle, the first request can take up to a minute.
- **3-minute demo video:** https://youtu.be/_OCkiFwhTIM

## The Problem

In Tamil Nadu outpatient clinics, patients describe symptoms in spoken Tamil or Tanglish while doctors document in English during brief consultations. Key details such as missed doses, drug allergies, and duration are easy to miss or lose in translation.

## Who Is It For?

- **Patients:** Older, Tamil-first or Tanglish-speaking OPD visitors who cannot type medical forms quickly.
- **Nurses:** Desk staff triaging arrivals who need immediate visibility into urgent red-flag symptoms.
- **Doctors:** Clinicians who need a structured, 10-second English summary with the patient's own audio and a fast way to send clear Tamil discharge instructions.

## How Often and How Many?

- About 6.5 lakh outpatients a day in Tamil Nadu government facilities (TN Health and Family Welfare Dept Policy Note 2020-21).
- 2,317 primary and urban primary health centres, plus 8,713 health sub-centres (TN Health Dept Policy Note 2023-24).
- Every OPD visit needs a history, so the intake happens on every visit, not once.
- At ₹4 per intake over 300 working days, Tamil Nadu government OPDs alone come to about ₹78 crore a year (our calculation, not a sourced figure).

## Why Now, Why Voice?

- Many elderly clinic visitors speak Tamil fluently but struggle to read or type forms on small screens.
- Modern Indian speech models (`saaras:v4` in `codemix` mode) transcribe Tamil-English code-mixing accurately in under 400 ms.
- One giant tap-to-talk button lets a patient speak naturally in their own words while deterministic clinical rules keep safety predictable.

## Alternatives People Use Today

- The patient tells the doctor in Tamil during a short consultation, and the doctor writes a quick English note.
- A family member or the nurse translates or fills a paper form for the patient.
- Advice is handed over as English text on a prescription slip, which many patients cannot read.

We did not run a clinic field session, so these are common practices, not observations of ours.

## What Kural OPD Does

1. **Voice intake in Tamil, Tanglish, or English (`/kiosk`):** One giant circular mic button, 30px+ Tamil captions, spoken consent, up to 8 conditional follow-up questions, barge-in, 6 s/15 s idle timeouts, and iOS Safari `audio/mp4` support.
2. **Spoken read-back and voice correction:** Kural reads back a short Tamil summary and lets the patient confirm or fix one field by voice.
3. **Deterministic red-flag escalation:** A fixed Tamil/Tanglish/English lexicon scans every turn (and English gloss) before any AI output is spoken; a hit interrupts intake, plays the emergency line, turns the kiosk red, and pins a red alert with an 880 Hz beep on `/nurse`.
4. **10-second doctor card (`/doctor/[id]`):** Structured English summary, missed-dose chips, allergies, chronic conditions, amber unclear flags, verbatim Tamil quotes, and original per-turn audio playback.
5. **Tamil advice voice note (`/a/[code]`):** Doctor types or dictates English advice, reviews the Tamil draft and English back-translation (with a deterministic drug-name and number safety check that blocks Send on mismatch), and generates a login-free QR/link that plays the Tamil voice note with large text.

## Architecture and Turn Lifecycle

1. Browser records one utterance (auto-stops after 1.5 s of silence or second tap, max 90 s) and uploads to `POST /api/sessions/{id}/turns` via Next.js runtime proxy `/api/[...path]`.
2. FastAPI validates MIME/size (<= 5 MB), stores original audio, and converts to 16 kHz mono WAV (trimmed to 28 s) via `ffmpeg`.
3. Sarvam `saaras:v4` (`codemix`, `language_code=unknown`, clinical `keyterms`) transcribes the audio.
4. Deterministic red-flag engine (`api/app/domain/redflags.py`) scans the transcript immediately.
5. `LLMRouter` calls Groq (`openai/gpt-oss-20b`, low reasoning effort) with automatic fallback to Gemini (`gemini-3.5-flash-lite`) strictly for structured JSON extraction (with Pydantic validation + 1 repair retry). A plain yes/no at consent or read-back skips the LLM.
6. Red-flag engine also scans `gloss_en`; deterministic state machine (`api/app/domain/state.py`) picks the next question, read-back, or token finish.
7. Sarvam `bulbul:v3` synthesizes the reply (cached in Postgres `tts_cache`), and every provider call writes a `usage_events` row.

## Safety Design

- **Hybrid control:** LLM only extracts JSON; deterministic Python code controls every state transition and safety rule.
- **Red flags before AI:** Fixed lexicon checked on every turn; negations still trigger to avoid missing acute emergencies (nurses can dismiss).
- **No diagnosis or prescribing:** Kural never diagnoses or suggests medicines to patients.
- **Advice fidelity guardrail:** Send is blocked (HTTP 422) if any drug name or number from the doctor's English advice is dropped or invented in the Tamil draft.
- **Optional `STAFF_PIN`:** Protects `/api/queue` and `/api/encounters/*` with constant-time header verification while keeping `/a/[code]` login-free and PII-free.

## Evaluation Results

From `docs/EVALUATION.md` (verified on 2026-11-29):

| Check | Result | Command |
|---|---|---|
| Red-flag lexicon (`eval/redflag_cases.jsonl`, 52 cases) | 100.0% recall, 100.0% precision | `api/.venv/bin/python scripts/eval_redflags.py` |
| Live extraction: Gemini (`gemini-3.5-flash-lite`, 26 cases / 31 checks) | 30/31 (96.8%); the miss was a Gemini HTTP 503, not a wrong answer | `api/.venv/bin/python scripts/eval_extraction.py` |
| Live extraction: Groq (`openai/gpt-oss-20b`, low reasoning effort, 26 cases / 31 checks) | 31/31 (100.0%) | `api/.venv/bin/python scripts/eval_extraction.py` |
| STT CER/WER on our own simulated-test recordings (`eval/audio/field/labels.jsonl`) | Not measured yet: no labelled recordings in the repo | `api/.venv/bin/python scripts/eval_stt.py` |

## Usage and Cost per Intake

Estimated cost is about ₹2.40 per 10-question intake: speech to text ₹0.74, Tamil voice replies ₹0.60, LLM extraction ₹0.25 or less, advice voice note ₹0.80 (estimate at ₹85 per USD, not a measured bill). Every provider call writes a `usage_events` row, and `api/.venv/bin/python scripts/usage_report.py` turns those rows into a per-intake report.

Verified provider rates with source links are recorded in `docs/PROVIDERS.md`.

## Run Locally

No API keys are required to boot the stack:

```bash
docker compose up --build
```

Open `http://localhost:3000` (landing), `http://localhost:3000/kiosk`, and `http://localhost:3000/nurse`. Without `.env`, the UI shows a bilingual "Voice keys not set" banner and `/api/health` returns `status: "ok"`. Copy `.env.example` to `.env` and add your Sarvam, Gemini, and Groq keys for live voice intake.

## Prior Work Disclosure

None. Built from scratch for India Runs on Voice Round 2.

## Privacy

- Spoken Tamil consent before intake begins; declining consent hands off immediately to a nurse.
- Public `/a/[code]` advice links use 12-character high-entropy codes (`secrets.token_urlsafe(9)`) and return only Tamil advice text and audio ID, with zero patient identity fields.
- Production database runs on Neon Postgres (Singapore `ap-southeast-1`, noted honestly in `docs/PROVIDERS.md`). Demo seed records (`SEED_DEMO=1`) are clearly labelled synthetic.

## Roadmap (Deferred)

Phone line via Vobiz, SMS/WhatsApp delivery, ABHA/ABDM export, duplex streaming voice, offline ASR, additional South Indian language packs, and multi-clinic authentication.

## Team

Solo entry.
