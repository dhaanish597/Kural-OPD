# Architecture and Engineering Decisions

Each entry records a choice made during the build, the alternative rejected, and why.

## 1. Runtime Next.js API proxy instead of build-time rewrites

- **Decision:** Proxy `/api/*` requests from Next.js to the FastAPI backend using a runtime App Router route handler (`web/app/api/[...path]/route.ts`) reading `process.env.API_INTERNAL_URL` at request time.
- **Alternative rejected:** Next.js `rewrites()` in `next.config.ts` with a build-time `ARG API_INTERNAL_URL`.
- **Why:** Next.js bakes `rewrites()` destinations into the standalone build output at image build time. A runtime route handler lets the exact same Docker image run against `http://api:8000` in Docker Compose and against a hosted API URL on Cloud Run or Render without rebuilding.

## 2. Treat empty environment strings as unset in Settings

- **Decision:** Strip empty or whitespace-only environment variable values before Pydantic validation in `api/app/config.py` so defaulted settings (such as `GEMINI_MODEL`, `GROQ_MODEL`, `DATABASE_URL`, `DAILY_TURN_LIMIT`) fall back to their defaults, and also provide defaults via `${VAR:-default}` in `docker-compose.yml`.
- **Alternative rejected:** Passing `${VAR:-}` in Compose without empty-string handling in `Settings`.
- **Why:** When `.env` is absent, Compose interpolation with `${VAR:-}` passes empty strings into the container, which would overwrite model defaults or raise integer validation errors for `DAILY_TURN_LIMIT` and `SEED_DEMO`.

## 3. Respect `$PORT` in both Dockerfiles and omit host DB port publishing

- **Decision:** Both `api/Dockerfile` and `web/Dockerfile` bind to `0.0.0.0` on `${PORT:-8000}` and `${PORT:-3000}` respectively, and `docker-compose.yml` does not publish Postgres port 5432 to the host.
- **Alternative rejected:** Hardcoding ports 8000/3000 and publishing `5432:5432`.
- **Why:** Cloud Run and Render inject `$PORT` at runtime, so both containers must listen on `$PORT` when set. The developer machine already runs a local Postgres on port 5432, and the API talks to Postgres over the internal Compose network.

## 4. Normalize `postgresql://` URLs to `postgresql+psycopg://`

- **Decision:** Automatically rewrite `postgresql://` and `postgres://` prefixes to `postgresql+psycopg://` in `Settings` when building the SQLAlchemy engine URL.
- **Alternative rejected:** Requiring operators to manually edit Neon connection strings.
- **Why:** Neon provides `postgresql://` connection strings, while SQLAlchemy 2 with psycopg 3 requires the `postgresql+psycopg://` dialect prefix.

## 5. Reject concurrent turns on the same session with HTTP 409

- **Decision:** Guard each `session_id` with a non-blocking `asyncio.Lock` check in `TurnService.handle_turn` and return HTTP 409 Conflict if a second turn arrives while the first is still running.
- **Alternative rejected:** Allowing concurrent turns to race on `enc.state` JSONB or silently queuing overlapping audio uploads.
- **Why:** Prevents lost updates and out-of-order slot transitions if a patient double-taps the mic button.

## 6. Explicit HTTP errors for unknown/finished sessions and corrupt audio

- **Decision:** Return HTTP 404 for unknown session IDs, HTTP 409 for turns sent to finished (`DONE`, `ESCALATED`, `HANDOFF`) sessions, and HTTP 400 for unsupported MIME types or corrupt audio that `ffmpeg` cannot decode.
- **Alternative rejected:** Returning HTTP 500 or silently ignoring bad uploads.
- **Why:** Keeps client error recovery explicit and testable without crashing the API.

## 7. Reset daily token numbers at 00:00 IST (`Asia/Kolkata`)

- **Decision:** Compute `next_token_for_ist_day` using `ZoneInfo("Asia/Kolkata")` calendar day boundaries converted to UTC.
- **Alternative rejected:** Grouping tokens by UTC calendar date.
- **Why:** UTC midnight falls at 05:30 IST, which would split early-morning or late-night Tamil Nadu clinic sessions incorrectly.

## 8. Negations intentionally trigger red flags

- **Decision:** Match the deterministic red-flag lexicon by normalized substring without negation suppression (e.g., "நெஞ்சு வலி இல்ல" still escalates).
- **Alternative rejected:** LLM or rule-based negation filtering before escalation.
- **Why:** Over-alerting with a one-click nurse Dismiss button is safer than missing an acute cardiac, stroke, or self-harm presentation due to ASR noise.

## 9. Transliterate patient names to English/Latin letters for the doctor card

- **Decision:** Instruct `EXTRACTION_SYSTEM_PROMPT` to write `updates.name` in English/Latin letters while keeping verbatim Tamil phrases in `quote_ta`.
- **Alternative rejected:** Leaving names in mixed Tamil/Latin scripts depending on STT output.
- **Why:** Ensures consistent, fast English scanning on the nurse queue and 10-second doctor card.
