# Architecture and Engineering Decisions

Each entry records a choice made during the build, the alternative rejected, and why.

## 1. Runtime Next.js API proxy instead of build-time rewrites

- **Decision:** Proxy `/api/*` requests from Next.js to the FastAPI backend using a runtime App Router route handler (`web/app/api/[...path]/route.ts`) reading `process.env.API_INTERNAL_URL` at request time.
- **Alternative rejected:** Next.js `rewrites()` in `next.config.ts` with a build-time `ARG API_INTERNAL_URL`.
- **Why:** Next.js bakes `rewrites()` destinations into the standalone build output at image build time. A runtime route handler lets the exact same Docker image run against `http://api:8000` in Docker Compose and against a hosted API URL on Cloud Run or Render without rebuilding.

## 2. Treat empty environment strings as unset in Settings

- **Decision:** Strip empty or whitespace-only environment variable values before Pydantic validation in `api/app/config.py` so defaulted settings fall back to their defaults, and also provide defaults via `${VAR:-default}` in `docker-compose.yml`.
- **Alternative rejected:** Passing `${VAR:-}` in Compose without empty-string handling in `Settings`.
- **Why:** When `.env` is absent, empty strings would overwrite model defaults or break integer parsing for `DAILY_TURN_LIMIT` and `SEED_DEMO`.

## 3. Respect `$PORT` in both Dockerfiles and omit host DB port publishing

- **Decision:** Both `api/Dockerfile` and `web/Dockerfile` bind to `0.0.0.0` on `${PORT:-8000}` and `${PORT:-3000}`, and `docker-compose.yml` does not publish Postgres port 5432 to the host.
- **Alternative rejected:** Hardcoding ports 8000/3000 and publishing `5432:5432`.
- **Why:** Cloud Run and Render inject `$PORT` at runtime, and local machines may already run Postgres on port 5432.

## 4. Turn-based HTTP voice upload instead of WebRTC or Pipecat streaming

- **Decision:** Record one patient utterance per turn in the browser and upload it over HTTPS `POST /api/sessions/{id}/turns`.
- **Alternative rejected:** Full-duplex WebRTC streaming with Pipecat.
- **Why:** Turn-based HTTP works cleanly over Cloud Run/Render without sticky WebSocket sessions, is straightforward to unit-test and debug, and keeps median turn latency low while meeting Round 2 rules.

## 5. Hybrid architecture: deterministic state machine + LLM only for extraction

- **Decision:** Use deterministic Python code (`slots.py`, `state.py`, `redflags.py`, `templates.py`) for control flow, safety escalation, and spoken prompts, and restrict the LLM strictly to structured JSON extraction, read-back phrasing, clinical summary, and doctor-reviewed advice translation.
- **Alternative rejected:** Free-form autonomous LLM conversation loop.
- **Why:** Clinical OPD intake cannot risk hallucinated diagnoses, missed red flags, or off-script medical advice. Deterministic control guarantees every red flag interrupts immediately and every question follows clinic policy.

## 6. Negations intentionally trigger red flags

- **Decision:** Match the deterministic red-flag lexicon by normalized substring without negation suppression (e.g., "நெஞ்சு வலி இல்ல" still escalates).
- **Alternative rejected:** LLM or rule-based negation filtering before escalation.
- **Why:** Over-alerting with a one-click nurse Dismiss button is safer than missing an acute cardiac, stroke, or self-harm presentation due to ASR noise.

## 7. Spoken read-back with single-field voice correction

- **Decision:** After collecting slots (or hitting `MAX_FOLLOW_UPS = 8`), Kural speaks a short Tamil read-back and lets the patient confirm or correct a single field by voice without restarting.
- **Alternative rejected:** Skipping read-back and sending raw transcripts directly to the doctor.
- **Why:** Elderly speakers and code-mixed Tamil/Tanglish ASR can mishear drug names or durations; spoken confirmation catches errors before the doctor reads the card.

## 8. Sarvam AI for both Tamil STT and TTS

- **Decision:** Use Sarvam `saaras:v4` (`codemix`, `language_code=unknown`, clinical `keyterms`) for STT and `bulbul:v3` for TTS.
- **Alternative rejected:** Mixing Whisper/Deepgram STT with a separate Tamil TTS vendor.
- **Why:** `saaras:v4` handles Tamil-English code-mixing natively in ~350-380 ms, and one speech vendor simplifies billing and key management.

## 9. Gemini (`gemini-3.5-flash-lite`) primary with Groq (`openai/gpt-oss-20b`) automatic fallback

- **Decision:** Route LLM JSON calls through `LLMRouter` using `gemini-3.5-flash-lite` (1 retry) with automatic fallback to Groq `openai/gpt-oss-20b` (both scored 31/31 = 100% on `eval/extraction_cases.jsonl`).
- **Alternative rejected:** Single-provider LLM or plan's original `gemini-2.5-flash` / `llama-3.3-70b-versatile` (both unavailable on current project keys).
- **Why:** Removes single-vendor free-tier 429/503 risk during live judging.

## 10. Local Postgres container in Compose + Neon in production (not Supabase)

- **Decision:** Use `postgres:16-alpine` in `docker-compose.yml` (boots with zero secrets) and Neon Postgres for production, normalizing `postgresql://` to `postgresql+psycopg://` in `Settings`.
- **Alternative rejected:** Supabase.
- **Why:** Round 2 requires `docker compose up` from a fresh clone with no `.env` or secret keys.

## 11. Web tap-to-talk first; phone line (Vobiz) deferred to stretch / Round 3

- **Decision:** Ship web tap-to-talk kiosk, nurse queue, doctor card, and patient `/a/[code]` voice note first; keep telephony as a stretch/Round 3 channel calling the same `TurnService`.
- **Alternative rejected:** Building Vobiz telephony webhooks on the critical path before the web flow works.
- **Why:** Telephony KYC and webhook plumbing risk delaying the end-to-end working prototype.

## 12. Advice fidelity guardrail (HTTP 422) and high-entropy 12-char advice codes

- **Decision:** Verify deterministically that all drug names and numbers from the doctor's English advice survive unchanged in the Tamil draft and that none are invented (blocking Send with HTTP 422 on mismatch), and generate 12-character `secrets.token_urlsafe(9)` (72-bit) public advice codes whose `GET /api/advice/{code}` endpoint returns only `advice_ta` and `audio_id` with zero patient PII.
- **Alternative rejected:** Short 6-char codes or trusting LLM translation without deterministic verification.
- **Why:** Prevents dose hallucination in discharge instructions and prevents guessing patient advice URLs.

## 13. Concurrent turn lock (409) and IST midnight token numbering

- **Decision:** Guard each session with a non-blocking per-session `asyncio.Lock` (returning HTTP 409 on concurrent overlap) and compute daily token numbers using `Asia/Kolkata` (IST) midnight boundaries.
- **Alternative rejected:** Unsynchronized concurrent turn writes and UTC calendar day tokens.
- **Why:** Prevents lost state updates on double-taps and aligns clinic token resets with Tamil Nadu local time.

## 14. Server-render the missing-key banner

- **Decision:** `/` and `/kiosk` are server components that call `GET {API_INTERNAL_URL}/api/health` (2 s timeout) and pass the result to `KeyBanner`, so "Voice keys not set" is in the first HTML response.
- **Alternative rejected:** Fetching `/api/health` in the browser after hydration (the original version).
- **Why:** An organiser's automated check that curls `/kiosk` never runs JavaScript, so it could not see the banner and the page looked broken or keyed. `scripts/clean_clone_check.sh` now asserts the banner text from plain HTML.

## 15. SQLite for fast unit tests, Postgres 16 on demand

- **Decision:** Persistence tests use in-memory SQLite by default. Setting `KURAL_TEST_DATABASE_URL` runs the same tests against a real Postgres 16, dropping and recreating the schema per test. JSON columns use SQLAlchemy `JSON` (Postgres `json`), not `jsonb`.
- **Alternative rejected:** A Postgres test container for every run, and `jsonb` columns.
- **Why:** The default suite stays under 2 seconds with no Docker. The Postgres run proves the `uuid`, `json` and `timestamptz` columns and IST token queries work on the production database type. We never query inside the JSON, so `jsonb` indexing buys nothing at this scale.

## Design sandbox: the listening line

- **Decision:** Use an editorial listening-line motif that turns a waveform into structured paths, with the plan's palette and code-native SVG/CSS.
- **Alternative rejected:** Decorative 3D objects and a new animation library.
- **Why:** The line communicates the actual voice-to-handoff journey while keeping the interface lightweight and legible on low-cost devices. The workflow example is explicitly illustrative.

## Design sandbox: responsive ASCII voice landscape

- **Decision:** Render a procedural character landscape with Canvas 2D and keep narrative and controls as normal HTML.
- **Alternative rejected:** Add a WebGL animation library or use a static generated image.
- **Why:** Character-level pointer and scroll responses support the visual brief while allowing a lighter mobile grid, reduced-motion fallback, offscreen pause and accessible text without new dependencies.

## Immersive landing in the design sandbox

- **Decision:** Sample the supplied panorama and Studio layers into responsive WebP artwork, then animate the liquid reveal and speech detail in a visibility-aware Canvas 2D layer.
- **Alternative rejected:** Depend on a WebGL scene or a purchased reveal component for the entire hero.
- **Why:** The supplied composition carries the cultural detail and stays available before JavaScript starts. Canvas adds the pointer interaction while keeping static rendering and motion pause available.
- **Decision:** Use native sticky scrolling, 18 reversible beats and named work cursors anchored to actual fields. The Doctor link enters the existing staff queue and selects an encounter there.
- **Alternative rejected:** Add an animation dependency, invent a doctor directory or convert the fictional example into a second request path.
- **Why:** The page demonstrates the real sequence, uses existing authentication, and gives reduced-motion visitors a readable equivalent.

## Landing readability follow-up

- **Decision:** Use larger role links and supporting text, art-only hover and tap reveals, and a thin waveform that follows scroll through the page. Use the static workflow below 351 px so all advice details remain readable.
- **Alternative rejected:** Retain the floating transcript, add more reveal controls, or squeeze the workflow into the narrow sticky view.
- **Why:** The role links and explanatory text have clear priority while the artwork and workflow keep their motion where it fits.
