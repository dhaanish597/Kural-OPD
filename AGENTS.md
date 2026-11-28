# Kural OPD: rules for every coding agent

Voice-first Tamil and Tanglish OPD intake prototype for India Runs on Voice (Scaler x Wispr Flow),
Round 2. Healthcare access theme, Tamil Nadu. Solo entry. Round 2 closes Mon 30 Nov 2026, 11:59 pm IST.

## 1. Read before writing any code

1. `docs/KURAL_OPD_IMPLEMENTATION_PLAN.md`: the source of truth (spec and task plan). Read it all.
2. `docs/India-Runs-on-Voice-Hackathon.md`: hackathon facts. Background only. Its Round 2 dates and
   "one problem statement for everyone" are out of date; the plan has the current rules.
3. The strategy and research report in `docs/`: background only. Where it differs from the plan
   (Supabase, Pipecat, phone line, YAML track packs), the plan wins.
4. `docs/HANDOFF.md` if it exists: current state left by the previous session.
5. `docs/PROVIDERS.md`: verified provider facts. Its model names override the plan's defaults.

These three input documents are excluded from git on purpose. Never commit them.

## 2. This machine

- The repository root is the plan's `kural-opd/` folder. Remote `origin` is already set. It is public.
- macOS, Apple Silicon. Docker Desktop and Compose v2. ffmpeg, psql, pdftotext and gcloud via Homebrew.
- Python: always 3.12 through uv (`uv venv --python 3.12 api/.venv`). The system `python3` is 3.9.
- Node: several versions are on PATH. Pin `node:20-alpine` in `web/Dockerfile` and set `engines` in
  `package.json`. Treat the Docker build as the reference.
- A local Postgres already listens on port 5432. Do not publish the `db` port in Compose.
- Plan paths such as `.env.example` and `eval/*.jsonl` are relative to the repository root, while
  `pytest` runs from `api/`. Resolve them from the test file's location, not the working directory.

## 3. Secrets

- Keys live only in `.env` at the root: `SARVAM_API_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`,
  `NEON_DATABASE_URL`. `NEON_DATABASE_URL` is for deploy only. Local runs use the Compose database,
  so never copy it into `DATABASE_URL`.
- Never print, `cat`, echo, log or commit a key. Never run `docker compose config` (it expands them).
- To test keys run `/opt/homebrew/bin/python3.12 scripts/check_keys.py`.
- Unit tests must not read `.env`. Build `Settings` with the env file disabled in test fixtures, and
  mark anything that calls a real provider `@pytest.mark.live`, excluded by default.
- Before every push run:
  `git log -p | grep -nE "(AIza[0-9A-Za-z_-]{30}|AQ\.[0-9A-Za-z_-]{30}|gsk_[0-9A-Za-z]{30}|sk_[0-9A-Za-z_]{20}|postgres(ql)?://[^ ]*neon\.tech)"`
  It must print nothing.

## 4. How to work (every task in the plan)

Use your TDD, verification, debugging and sub-agent skills where you have them. Follow this loop even
where you do not.

1. **Brief.** Give one fresh implementer sub-agent the full task text, Global Constraints, Review Focus,
   the interfaces it consumes and the files it owns. It must not touch other files.
2. **Red.** Write the failing test. Run it. Confirm it fails for the expected reason.
3. **Green.** Write the smallest implementation that passes. Run the whole suite.
4. **Spec review.** A second fresh sub-agent compares the diff with the task, line by line: missing,
   extra or changed behaviour.
5. **Quality review.** A third fresh sub-agent checks security, error handling, size limits, types and
   whether the tests would catch a real bug. Fix everything serious, then re-run the review.
6. **Verify.** Run the commands yourself and read the output before saying anything passes.
7. **Commit.** One conventional commit per task. Tick the plan checkbox. Add a `docs/DECISIONS.md`
   entry (Decision / Alternative rejected / Why) for every choice the plan left open.

Parallel sub-agents are allowed only for tasks whose files do not overlap: 1.2 with 1.3; backend
tests and `web/` work once the API contract (plan 5.8) is fixed. Never two writers on one file.

Debugging: reproduce, find the root cause, write a failing test, then fix. After three failed attempts
at the same problem, stop guessing and record it in `docs/HANDOFF.md`.

Before using any library or provider API, check current documentation (docs lookup or web search).
If reality differs from the plan, follow reality and write it in `docs/DECISIONS.md` and
`docs/PROVIDERS.md`.

## 5. Quality bar

- Copy Tamil templates and the red-flag lexicon exactly from plan 5.6 and 5.7. Do not retype or
  "improve" Tamil.
- Files under 300 lines, functions under 40, Python type hints everywhere, strict TypeScript.
- Prefer new objects over mutation. Handle every error explicitly. No swallowed exceptions.
- Test coverage at least 80% on `api/app` and `web/lib`.
- No canned responses or fake transcription in the request path. Every provider call logs usage.
- Kural never diagnoses, names a disease to the patient, or suggests a medicine or dose.
- No em dashes in UI copy, README or deck.
- UI: designed, not default. Use the plan's palette, very large Tamil type (kiosk body at least 28 px),
  visible focus states, 4.5:1 contrast, and real loading, empty, error and permission-denied states.
  Check each screen in a browser at 375 px and 1440 px and look at the screenshots before calling it done.

## 6. Honesty

- Never invent test output, latencies, accuracy numbers, field notes, quotes or build-by-voice logs.
  Leave a clearly marked blank for anything only the human can supply.
- If a check was skipped or could not run (mic, listening to audio, phone test), say so.

## 7. Stop and ask the human

Logins and `gcloud auth`, creating accounts or keys, anything that costs money, deleting data,
force-pushing, recording or listening to audio, and the field, video and submission steps.

## 8. End of session

Update `docs/HANDOFF.md`: tasks done with commit hashes, each gate check with its real command output,
what is untested, known bugs, decisions taken, and the exact next step. Commit and push.
