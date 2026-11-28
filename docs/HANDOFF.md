# Handoff

## State on Sat 28 Nov, evening (Phase 1 completed by Gemini; ready for host push & Phase 2)

Phase 1 (Tasks 1.1 to 1.6) is complete, unit-tested, live-eval-verified, and E2E-verified with
clean conventional commits and 0 secret-scan matches.

### Phase 1 commits (local `main`, ready to push)

- `d64541a` `feat(api): add provider protocols, fakes, sarvam and llm router`
- `e006995` `feat(api): add deterministic red-flag engine and eval cases`
- `26b7c6b` `feat(api): add intake slots, verbatim templates and domain keyterms`
- `1b58e20` `feat(api): add llm extraction prompts, schema repair and eval cases`
- `5843583` `feat(api): add deterministic intake state machine with error handling`
- `b8c6a46` `fix(api): require ExtractionResult fields so malformed JSON triggers repair`
- `069b27a` `feat(api): add db models, audio pipeline, tts cache, turn service and sessions api` (plus eval, E2E, docs, and handoff commit)

### Gate 1 verified outputs (real runs on Sat 28 Nov 2026)

1. **Unit & integration test suite (`cd api && .venv/bin/pytest -v --cov=app`):**
   - **62 passed, 0 failed**, **92% overall coverage** on `api/app`.
   - Verbatim plan comparison tests pass against `docs/KURAL_OPD_IMPLEMENTATION_PLAN.md` sections 5.6 (templates) and 5.7 (red-flag lexicon).
   - All backend error rules from Section 5.5, all Review Focus tests (2, 3, 4), and all extra edge cases pass: concurrent turns on one session (409), unknown session (404), finished session (409), unsupported MIME / corrupt audio (400), LLM valid JSON with wrong types (repair + fallback), HTTP 429 from Sarvam STT/TTS/Gemini/Groq, and token reset across the IST (`Asia/Kolkata`) midnight boundary.

2. **File size check (`find api/app -name "*.py" | xargs wc -l`):**
   - Every source file under `api/app/` is strictly under 300 lines (largest: `api/app/services/turn_service.py` at 294 lines).

3. **Live extraction evaluation (`api/.venv/bin/python scripts/eval_extraction.py` -> `docs/EVALUATION.md`):**
   - 26 cases / 31 field checks in `eval/extraction_cases.jsonl`, throttled for free-tier limits with 429 backoff.
   - **Gemini (`gemini-3.5-flash-lite`):** **31/31 (100.0%)**, 0 provider errors.
   - **Groq (`openai/gpt-oss-20b`):** **31/31 (100.0%)**, 0 provider errors.
   - **Red-flag lexicon (`eval/redflag_cases.jsonl`):** **52/52 (100% recall, 100% precision)**.

4. **Real end-to-end HTTP intake with synthetic Tamil audio (`api/.venv/bin/python scripts/e2e_intake.py --in-process`):**
   - **Flow 1 (Complete intake):** Real Sarvam `bulbul:v3` synthetic Tamil audio -> `ffmpeg` -> Sarvam `saaras:v4` STT -> Gemini `gemini-3.5-flash-lite` -> state machine -> Sarvam TTS. Completed in 3 turns (`CONSENT` -> `INTAKE` -> Tamil `READBACK` -> `DONE`, `token_no=1`, `உங்க டோக்கன் நம்பர் 1. உட்காருங்க, டாக்டர் கூப்பிடுவாங்க.`).
   - **Flow 2 (Red-flag escalation):** Synthetic `"அம்மா எனக்கு நெஞ்சு வலிக்குது"` -> immediate `ESCALATED`, `red_flag=True`, `done=True`, `இது அவசரமா இருக்கலாம். உடனே எமர்ஜென்சி டெஸ்க்குக்கு போங்க. நர்ஸ்கிட்ட சொல்லிட்டேன்.`

5. **Secret scan:**
   - `git log -p | grep -nE "(AIza[0-9A-Za-z_-]{30}|AQ\.[0-9A-Za-z_-]{30}|gsk_[0-9A-Za-z]{30}|sk_[0-9A-Za-z_]{20}|postgres(ql)?://[^ ]*neon\.tech)"` returned **0 matches**.

### Untested / sandbox blockers (run on host terminal)

- **`git push`:** Still blocked inside Gemini's macOS sandbox (`fatal: failed to get: -50` Keychain error). Run `git push` from your terminal.
- **Docker Compose HTTP E2E:** Docker Desktop socket is blocked inside Gemini's sandbox, so `scripts/e2e_intake.py` was verified against the live FastAPI ASGI app (`--in-process`) with real Sarvam + Gemini/Groq APIs. To verify against Docker Compose Postgres on your host, run:
  `docker compose up -d --build && api/.venv/bin/python scripts/e2e_intake.py --base-url http://localhost:8000`

### Open items for the human

- Tamil TTS speaker choice deferred (all 4 `bulbul:v3` samples sounded unnatural; temporary default remains `priya` until we test alternatives such as `bulbul:v4-flash` or other speakers later).
- Run `git push` on host terminal.
- Hosting decision on 29 Nov (reopen GCP billing or Render).

### Exact next step

Start **Phase 2: Kiosk voice UI** (Tasks 2.1 and 2.2 in `docs/KURAL_OPD_IMPLEMENTATION_PLAN.md`).
