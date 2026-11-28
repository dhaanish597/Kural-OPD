# Handoff

## State on Sat 28 Nov, evening (Phase 0 completed by Gemini; Gate 0 passed on the host)

### Gate 0 host checks (run by Claude Code on the host, Sat 28 Nov)

- `git push -u origin main`: exit 0, new branch `main`, remote head `083bb5b`. Secret scan before push: no matches.
- Fresh clone of `083bb5b` into `/tmp/kural-opd-gate0`, no `.env`, no key variables in the shell:
  `docker compose up -d --build` exit 0; `db` healthy, `api` and `web` up.
- `curl -s http://localhost:8000/api/health` and `curl -s http://localhost:3000/api/health`: both HTTP 200,
  `{"status":"ok","db":true,"providers":{"stt":false,"tts":false,"llm":null}}`
- `http://localhost:3000`: HTTP 200. Landing page and bilingual KeyBanner seen at 1440 px and 375 px.
  No horizontal scroll at 375 px (`scrollWidth` 375). No console errors.
- `docker compose down -v`: exit 0, no containers, volumes or listeners on 8000/3000 left.
- `scripts/check_keys.py`: Sarvam, Gemini, Groq and Neon all OK.
- `scripts/spike_llm.py` on the host: Gemini `gemini-3.5-flash-lite` 2082 ms and Groq
  `openai/gpt-oss-20b` 958 ms, both returned JSON. Single runs, not a latency benchmark.
  Groq returned `chief_complaint_ta`, `consent` and `confirm` as null.

Phase 0 (Tasks 0.1, 0.2, 0.3) is implemented, unit-tested, and spike-verified locally with three
clean conventional commits (0 secret-scan matches).

### Commits (pushed to `origin/main`)

- `38b0213` `chore: compose skeleton boots without keys`
- `7346b34` `chore: verify sarvam stt/tts and pin params`
- `5805bbf` `chore: verify gemini and groq json extraction`
- (plus this handoff update commit)

### Verified outputs (real runs on Sat 28 Nov 2026)

1. **Task 0.1 (Scaffold + TDD):**
   - `cd api && .venv/bin/pytest tests/test_system.py -v --cov=app`: **5 passed in 0.05s**, **87% coverage**.
   - Verified: `GET /api/health` without keys returns `{"status":"ok","db":false,"providers":{"stt":false,"tts":false,"llm":null}}`; `.env.example` lists all 16 `Settings` fields with placeholders; empty env strings fall back to defaults (`gemini-3.5-flash-lite`, `openai/gpt-oss-20b`, `saaras:v4`, `400`, `0`); `postgresql://` normalizes to `postgresql+psycopg://`.
   - `cd web && npm run typecheck && npm run build`: **0 TypeScript errors**, Next.js 15.5.29 standalone build succeeded with dynamic runtime API proxy `/api/[...path]` reading `API_INTERNAL_URL` at request time.
   - Both `api/Dockerfile` and `web/Dockerfile` bind `0.0.0.0` on `$PORT` when set; `docker-compose.yml` does not publish Postgres port 5432.

2. **Task 0.2 (`scripts/spike_sarvam.py`):**
   - No human recordings were found in `eval/audio/`, so synthetic Tanglish and Tamil clips were generated with Sarvam `bulbul:v3` and converted to 16 kHz mono WAV via `ffmpeg`.
   - `saaras:v4` (`codemix`, `language_code=unknown`, `keyterms`):
     - `synthetic_tanglish`: **378 ms**, `ta-IN` (1.0), `'2 நாளா fever இருக்கு, night-ல ரொம்ப cough.'`
     - `synthetic_tamil`: **353 ms**, `ta-IN` (1.0), `'மூணு நாளா தலைவலி மற்றும் காய்ச்சல் இருக்கு.'`
   - Saved 4 Tamil `bulbul:v3` `CONSENT` samples (`pace=0.9`, `22050 Hz`) under `eval/audio/` for human listening:
     - `eval/audio/tts_bulbul_v3_ta_priya.wav` (2453 ms)
     - `eval/audio/tts_bulbul_v3_ta_kavitha.wav` (2573 ms)
     - `eval/audio/tts_bulbul_v3_ta_shruti.wav` (2342 ms)
     - `eval/audio/tts_bulbul_v3_ta_anand.wav` (2618 ms)
     - plus `eval/audio/tts_bulbul_v3_en_priya.wav` (2083 ms)

3. **Task 0.3 (`scripts/spike_llm.py`):**
   - Input: `'2 நாளா fever இருக்கு, night-ல ரொம்ப cough.'`
   - Gemini (`gemini-3.5-flash-lite`): **967 ms**, valid `ExtractionSpikeResult` JSON (`duration_days: 2.0`, `chief_complaint_en: "fever, cough"`, `associated_symptoms_en: ["cough"]`, `detected_language: "mixed"`).
   - Groq (`openai/gpt-oss-20b`): **1228 ms**, valid `ExtractionSpikeResult` JSON (`duration_days: 2`, `chief_complaint_en: "fever and cough"`, `associated_symptoms_en: ["cough"]`, `detected_language: "mixed"`).

4. **Secret scan:**
   - `git log -p | grep -nE "(AIza[0-9A-Za-z_-]{30}|AQ\.[0-9A-Za-z_-]{30}|gsk_[0-9A-Za-z]{30}|sk_[0-9A-Za-z_]{20}|postgres(ql)?://[^ ]*neon\.tech)"` returned **0 matches**.

### Untested

- Phone test, microphone, and listening to the TTS samples: not done.
- Gate 0 did not boot the stack with keys set.

### Decisions taken (recorded in `docs/DECISIONS.md`)

1. Runtime Next.js API proxy (`web/app/api/[...path]/route.ts`) reading `API_INTERNAL_URL` at request time instead of build-time `rewrites()`.
2. Empty/whitespace env strings dropped in `Settings` validator + `${VAR:-default}` in `docker-compose.yml`.
3. `$PORT` respected in both Dockerfiles; `db` port 5432 not published to host.
4. `postgresql://` normalized to `postgresql+psycopg://` in `Settings`.
5. `spike_llm.py` uses `httpx` + `certifi.where()` for Gemini REST calls (avoids `google-genai` 3.6.1 `truststore` `OSStatus -26276` inside sandboxed macOS).

### Open items for the human

- Listen to the 4 Tamil speaker samples in `eval/audio/tts_bulbul_v3_ta_*.wav` and pick the final `SARVAM_TTS_SPEAKER_TA` (`priya`, `kavitha`, `shruti`, or `anand`).
- Fill in `docs/BUILD_BY_VOICE.md` with your Wispr Flow start screenshot and dictation log.
- Hosting decision on 29 Nov (reopen GCP billing or Render).

### Exact next step

Pick the Tamil TTS speaker, then start **Phase 1: Intake engine backend** (Tasks 1.1 to 1.6 in `docs/KURAL_OPD_IMPLEMENTATION_PLAN.md`).
