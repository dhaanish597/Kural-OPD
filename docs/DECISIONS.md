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

## 16. Simulated testing instead of a clinic field session (plan Phase 3)

- **Decision:** No clinic field session. We test with simulated OPD visits: the builder (and family where possible) play patients in their own voices on a real mic, and every result is labelled as simulated in `docs/SIMULATED_TESTS.md`, the README and the deck.
- **Alternative rejected:** Plan Phase 3 (5+ outside testers and staff at a clinic).
- **Why:** Getting clinic access, patient consent and staff time was not possible inside the Round 2 window. Labelling the tests as simulated keeps every claim honest; we do not present any quote, workaround or number as observed in a clinic.

## 17. Speed: Groq first, no LLM for plain yes/no, shorter end-of-speech wait

- **Decision:** (a) The per-turn LLM order is Groq `openai/gpt-oss-20b` with `reasoning_effort=low` first, Gemini `gemini-3.5-flash-lite` as fallback (`LLM_PRIMARY`, `GROQ_REASONING_EFFORT`). (b) An HTTP 429 moves straight to the fallback instead of retrying the same provider. (c) A plain yes/no at consent or read-back ("சரி", "ஆமா", "இல்ல", "ok") is decided in code with no LLM call (`app/domain/quick_reply.py`). (d) The kiosk sends the answer after 1.1 s of quiet instead of the plan's 1.5 s.
- **Alternative rejected:** Gemini first (the plan default); streaming STT/TTS over websockets (too large a rebuild before the deadline).
- **Why:** In the Sun 29 Nov live test one complaint turn took 14 s: the first Gemini call failed and the retry took 9.4 s. On the same extraction prompt (5 calls each, Sun 29 Nov): Gemini median 4.1 s (3.2 to 8.0 s), Groq default 0.85 s, Groq low effort 0.66 s with the correct output. Groq's free tier allows 8,000 tokens per minute (about 6 extraction calls), so heavy traffic falls back to Gemini: slower, but it still answers. Full 12-turn intake, same recorded answers, in-process with real providers (Sun 29 Nov): Groq first median 1.24 s, mean 1.57 s, slowest 2.93 s per turn; Gemini first median 3.20 s, mean 5.06 s, slowest 12.94 s. Extraction eval with Groq low effort: 31/31. Yes/no needs no model. 1.1 s still lets a speaker pause between phrases; lower risks cutting older patients off.

## 18. Design sandbox: the listening line

- **Decision:** Use an editorial listening-line motif that turns a waveform into structured paths, with the plan's palette and code-native SVG/CSS.
- **Alternative rejected:** Decorative 3D objects and a new animation library.
- **Why:** The line communicates the actual voice-to-handoff journey while keeping the interface lightweight and legible on low-cost devices. The workflow example is explicitly illustrative.

## 19. Design sandbox: responsive ASCII voice landscape

- **Decision:** Render a procedural character landscape with Canvas 2D and keep narrative and controls as normal HTML.
- **Alternative rejected:** Add a WebGL animation library or use a static generated image.
- **Why:** Character-level pointer and scroll responses support the visual brief while allowing a lighter mobile grid, reduced-motion fallback, offscreen pause and accessible text without new dependencies.

## 20. Immersive landing in the design sandbox

- **Decision:** Sample the supplied panorama and Studio layers into responsive WebP artwork, then animate the liquid reveal and speech detail in a visibility-aware Canvas 2D layer.
- **Alternative rejected:** Depend on a WebGL scene or a purchased reveal component for the entire hero.
- **Why:** The supplied composition carries the cultural detail and stays available before JavaScript starts. Canvas adds the pointer interaction while keeping static rendering and motion pause available.
- **Decision:** Use native sticky scrolling, 18 reversible beats and named work cursors anchored to actual fields. The Doctor link enters the existing staff queue and selects an encounter there.
- **Alternative rejected:** Add an animation dependency, invent a doctor directory or convert the fictional example into a second request path.
- **Why:** The page demonstrates the real sequence, uses existing authentication, and gives reduced-motion visitors a readable equivalent.

## 21. Landing readability follow-up

- **Decision:** Use larger role links and supporting text, art-only hover and tap reveals, and a thin waveform that follows scroll through the page. Use the static workflow below 351 px so all advice details remain readable.
- **Alternative rejected:** Retain the floating transcript, add more reveal controls, or squeeze the workflow into the narrow sticky view.
- **Why:** The role links and explanatory text have clear priority while the artwork and workflow keep their motion where it fits.

## 22. App screens follow the landing palette, not the plan palette

- **Decision:** The kiosk, nurse queue, doctor card and advice page use the landing's forest, cream and coral palette with a serif display face, defined once as Tailwind tokens. Patient-facing screens sit on the dark forest stage; staff screens sit on cream paper. The plan's blue, orange and lavender tokens are removed.
- **Alternative rejected:** Keep the plan palette (`#0041CA`, `#FFA946`, `#F0D7FF`) inside the app while the landing uses forest and cream.
- **Why:** The human approved the landing as the product's look. Two unrelated palettes made the app feel like a different product the moment a visitor clicked through. Every text pairing was measured at 5.5:1 or better (table in `docs/design/DESIGN_SYSTEM.md`).

## 23. Nurse queue shows kiosk sessions in their own quiet group

- **Decision:** Encounters still `IN_PROGRESS` at the kiosk are listed in a compact "At the kiosk now" group below the patients who are ready for a doctor. Red flags stay pinned above both.
- **Alternative rejected:** One list in server order, where unfinished or abandoned kiosk sessions pushed waiting patients below the fold.
- **Why:** The nurse's first question is who needs a doctor next. Kiosk sessions stay visible and clickable, just not in the way.

## 24. Hosting: Vercel for the web app, Render free for the API, Neon for the database

- **Decision:** The Next.js app runs on Vercel (functions pinned to `sin1`, Singapore). The FastAPI image runs on Render's free web service in Singapore, built from `api/Dockerfile`. The database is the Neon project in `ap-southeast-1`. Keys are set as Render environment variables from the local `.env` and never committed. A GitHub Actions job (`.github/workflows/keep-warm.yml`) pings `/api/health` every 10 minutes so the free API does not sleep.
- **Alternative rejected:** Cloud Run (every billing account on this login shows Closed), Cloudflare Containers (paid plan), Koyeb (card and a hold), Hugging Face Spaces (no Docker port control we need), and Render for both services (two cold starts instead of one).
- **Why:** Everything is free and HTTPS (the browser mic needs it). Putting the Vercel functions, the API and the database in the same region keeps each turn to one short hop: measured from this machine, `x-vercel-id: bom1::sin1` and a full spoken turn through the live link returned 200 in 4.8 s for a 9.7 s clip. Render's free plan sleeps after 15 minutes idle; the pinger covers that, but GitHub may delay scheduled runs, so a first request can still be slow.

## 25. Demo video: scripted screen capture of the real app, synthetic patient, cloned narration

- **Decision:** A script drives the running app in Chromium, feeds scripted Sarvam TTS patient clips into the browser mic, and edits the capture with ffmpeg. Narration and the doctor's dictation use the owner's local voice clone. The video says the patient is a computer voice, labels every sped-up stretch, and shows no field footage, testimonial or Wispr Flow claim.
- **Alternative rejected:** A hand-held phone recording with a second person as the patient (nobody available on deadline day), and canned screens or mocked replies (against the honesty rules).
- **Why:** It shows real speech recognition, replies, red-flag escalation, doctor card and advice loop, and can be re-recorded in about five minutes.

