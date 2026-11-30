# Handoff (updated by Claude Code, Mon 30 Nov 2026)

## 0b. Mon 30 Nov evening: demo video rendered, not yet uploaded

- **File:** `video/Kural-OPD-demo.mp4` (local only, `video/` is in `.git/info/exclude`). 178.3 s, 1920x1080, 30 fps.
  YouTube title and description: `video/youtube.txt`. Rebuild: `node video/record.mjs`, then
  `python3.12 video/translations.py` and `node video/compose.mjs`.
- **How it was recorded:** the repo code on local Docker (project `kural-video`; Docker Hub and PyPI timed out, so
  the 29 Nov API image was reused with `api/app` mounted read-only, same dependencies; web image built fresh).
  Fresh local database. Neon and the live deploy were not written to.
- **Checked:** frames reviewed every 5 s, decode pass clean, loudness -16.2 LUFS, final audio transcribed locally.
  **Not checked:** nobody has listened to it.
- **Live health at 19:30 IST:** first `/api/health` through Vercel returned **502** while Render woke (34 s direct),
  then 200 three times. `keep-warm.yml` has run only once (manual, 07:42Z); its 10 minute schedule has not fired.
  An outside uptime pinger is needed (human creates the account).
- **Bugs found while recording (not fixed):**
  1. At the read-back, "no" plus the fix in one sentence gets "I did not hear that". Only the two-step form works.
  2. After a correction, "சரி, எல்லாம் சரியா இருக்கு" once got "I did not hear that"; plain "சரி" worked.
  3. Dictated "six hundred and fifty" is transcribed as words, the safety check blocks Send, and the one repair
     draft came back as garbled romanised Tamil. Typed digits drafted correctly 5 of 5.
- **Still blank, human only:** video URL in README, Wispr Flow stats in `BUILD_BY_VOICE.md`, other README TODOs.
- **Next step:** watch the video with sound, upload (public or unlisted), add the URL to README, submit before 23:59 IST.

## 0a. Mon 30 Nov: design merge and app-screen redesign (branch `design/app-screens`)

- **Where the Codex design was:** worktree `../kural-opd-design-sandbox`, branch `kural-landing-design`
  (6 commits plus uncommitted VoiceRibbon work). Its preview on 127.0.0.1:3210 runs its own API (3211, no
  keys) and Postgres (3212, demo data). The sandbox itself was not modified.
- **Commits:** 66fb9f2 merge of the design branch (DECISIONS conflict resolved by keeping both sides, design
  entries renumbered 18-21); e2a460c the sandbox's uncommitted landing files; then the redesign commit and
  the review-fix commit on top (see `git log`).
- **What changed:** landing kept as-is. App screens (kiosk, nurse queue, doctor card, advice composer,
  public advice page) rebuilt on shared tokens in `web/tailwind.config.ts` and primitives in
  `web/components/ui/`. Patient screens on the forest stage, staff screens on cream paper (DECISIONS 22).
  Kiosk mic ring draws the real mic level (`lib/levelHistory.ts`). Nurse queue lists kiosk sessions in a quiet
  group below waiting patients (`lib/queueGroups.ts`, DECISIONS 23). Brand mark on patient screens is not a
  link, so a tap cannot abandon an intake. Removed ~330 lines of dead V0 CSS and 5 unreferenced images.
- **Reviews:** fresh spec reviewer and fresh React quality reviewer. No critical or high findings. Fixed:
  kiosk brand link, waiting count excluding red flags, hardcoded hex, disabled-opacity ordering, float keys,
  reduced motion on the ring fade, Bilingual accessible-name spacing, missing kiosk h1, row headers.
- **Gates (real output):** `tsc --noEmit` clean; vitest 91 passed; coverage 93.96% statements (all files);
  `next build` succeeded; Playwright `kiosk.spec.ts` + `landing-interaction.spec.ts`: 21 passed
  (22.1 s) after the review fixes.
- **Checked in a browser at 375 and 1440 px:** kiosk idle, intake, recording, thinking, done, red flag,
  handoff, missing keys (mocked replies); nurse queue (sandbox demo data); doctor card and advice review
  (mocked card and draft); public advice page and not-found. Landing compared with the original preview:
  identical apart from the taller key banner.
- **Not tested:** a real voice turn with keys (the sandbox API has none), real audio playback on the
  advice page, a physical kiosk or phone, Lighthouse.
- **Next step:** human reviews the screens, then merges `design/app-screens` into `main` and pushes.

## 0. Sun 29 Nov session

### Afternoon: human's live test, name repeat and speed

- **Name asked 3 times (fixed, e439a48).** STT gave "Danish19", then "19." twice. `_is_too_short`
  treated every one-word answer as noise, so no LLM call ran and after 3 misses intake moved on with
  no name or age. Now one-word answers are real unless they are fillers; letters glued to digits are
  split for the LLM ("Danish 19").
- **Slow turns (d681bd1).** In the live run one turn took 14 s (Gemini failed once, then 9.4 s).
  Now Groq low effort first, Gemini fallback, 429 skips straight to the fallback, plain yes/no at
  consent and read-back skips the LLM, kiosk silence 1.1 s. Same 12 recorded answers in-process:
  Groq first median 1.24 s, max 2.93 s per turn; Gemini first median 3.20 s, max 12.94 s.
  Extraction eval re-run: Groq low effort 31/31; Gemini 30/31 (the miss was an HTTP 503).
- **Groq free tier limit:** 8,000 tokens a minute, about 6 extraction calls. Several people testing at
  once will spill to Gemini (slower). A paid Groq Developer tier would lift this; human decides.
- **Not done:** true streaming (speech in and out over websockets) for a phone-call feel. Too big
  before the deadline. Each turn still waits for the whole answer, then the whole reply.

### Morning

Commits: bb90fcf (simulated tests replace Phase 3), ca1138a (daily caps), cc2d0b8 (kiosk retry fix),
then the review fix and this handoff (see `git log`).

- **Phase 3 dropped (human's decision).** No clinic session. Simulated tests only, logged in
  `docs/SIMULATED_TESTS.md` (blank until the human fills it). DECISIONS 16. README no longer
  promises field quotes. Never invent field notes.
- **Audio "middle words missing" report: not reproduced.** Live consent clip from the API
  (bulbul:v3, priya, 22050 Hz): 9.74 s, longest silence 0.66 s, loudness steady in 250 ms windows.
  Sarvam STT round trip of that clip returned every word of the template. Playing the same data URL
  in the built-in Chromium: 9.81 s wall time, no `waiting`/`stalled`/`pause` events. One page load
  creates one session (no double greeting). Next: get the human's browser, output device
  (Bluetooth?), which sentence, and whether Wispr Flow was active; reproduce on their setup.
- **Daily caps (open issue 2, fixed):** `DAILY_SESSION_LIMIT=300` on POST /api/sessions,
  `DAILY_PROVIDER_CALL_LIMIT=2500` (usage_events per IST day) on advice draft and send. Both 429.
- **Kiosk retry (open issue 4, fixed):** each recording carries `turn_id`; a retry with the same id
  awaits or replays the first result (kept 120 s) instead of 409 or answering the next question.
- **Review of the two fixes (fresh reviewer):** one real bug, fixed in the next commit: a failed
  turn was cached and replayed for 120 s, so "Try again" kept failing after a provider blip. Now only
  successful replies are kept. Still open (low): a 429 shows as the kiosk's generic boot error and the
  doctor's generic draft error; the session cap also counts empty page-load sessions (300/day);
  `_locks` per session is never pruned (pre-existing, small).
- **Hosting research:** Vercel Hobby for `web`, Render free for `api` (sleeps after 15 min, about
  1 min wake; a 10 min external ping keeps it awake, 750 free hours/month cover one service),
  Neon for the DB. Rejected: Cloudflare Containers (needs $5/mo Workers Paid), Koyeb (card and
  $29 hold since Feb 2026), HF Spaces (free CPU now reported to need PRO), Cloud Run (billing
  closed). Plan B: API as a Vercel Python function (needs bundled ffmpeg). Human decides and logs in.
- Gates after these commits: backend 109 passed on SQLite and on Postgres 16 (93%); web 74 passed
  (93.68% lib), tsc clean; kiosk Playwright 5 passed against `next dev`.

## Earlier: Sat 28 to Sun 29 Nov night

## Landing readability follow-up (29 November 2026)

The local `kural-landing-design` branch now has a cleaner hero, larger role links and supporting copy, a scroll-linked waveform, and a separate art reveal on the care-team bridge. The 375 px journey keeps all six animated stages and the 320 px journey uses the complete readable layout. The existing kiosk and staff destinations are available from the hero.

`npm run build` passed on Node 20. `npm run test:coverage` reported 69 passed and 93.7% web library line coverage. Python 3.12 `pytest --cov=app` reported 95 passed, 2 skipped and 93% coverage. `E2E_BASE_URL=http://127.0.0.1:3210 npm run test:e2e` reported 22 passed and 1 skipped. The skipped browser check calls live providers. Docker was unavailable during this pass. The standalone Node production build serves the same preview URL with the local synthetic API.

The updated preview is at `http://127.0.0.1:3210/`. Updated Playwright screenshots are in `.landing-evidence/refinement-final/`, with the workbench and care bridge captured at 375 and 1440 px. The next handoff is review of this local preview.


## Immersive landing sandbox update (29 November 2026)

Implemented and locally committed the landing transformation on `kural-landing-design` from base `75c9e48`. The work includes the full-width ASCII landscape and liquid reveal, all role entries, the reversible workflow, role and red-flag previews, and an animated close. The standalone web image serves the artwork from `public/`. Main and V0 retain their previous Git tips.

Verification details, three visual passes, stable preview URL and evidence paths are in [the immersive landing review](design/IMMERSIVE_LANDING_REVIEW.md). The web build, type check, 69 web unit tests, 95 API tests, 17 Playwright tests and the separate staff PIN check passed. The Playwright suite skipped the live-provider advice loop. The preview is using synthetic records and no live provider keys. The second design attachment and physical mobile browsers remain unchecked.

Next handoff step is visual review of the local preview at `http://127.0.0.1:3210` and its recording in `.landing-evidence/final/`. Git changes are local to this branch.


Round 2 closes Mon 30 Nov 23:59 IST. Gemini built Phases 0, 1, 2, 4 and most of 6 on Sat 28 Nov
(up to commit 9707b54). Tonight Claude verified that work on the host, ran three independent
reviews (spec, security, clinical safety), fixed the serious findings, and pushed.

## 1. Commits tonight (9707b54..HEAD)

| Commit | What |
|---|---|
| c037c7b | Server-render the missing-key banner (curl of /kiosk now shows it), add `scripts/clean_clone_check.sh`, `npm ci` from lockfile, correct two false HANDOFF claims |
| a1bba90 | Persistence tests can run on Postgres 16 via `KURAL_TEST_DATABASE_URL` |
| b026ecf | `web/playwright.config.ts`, `web/e2e/full-loop.spec.ts`, shared screenshot helper |
| 66bc155 | Seed continues today's token numbers (was hardcoded 1 and 2, gave duplicate #1) |
| 7338923 | DECISIONS 14 and 15 |
| fc591d4 | Backend: every function 40 lines or fewer, `turn_service.py` 301 to 250 lines (pure refactor) |
| 00abbc9 | Security: PIN compare on bytes, ffmpeg 15 s timeout, LLM list slots normalised and capped, ungrounded LLM read-back falls back to template, upload read capped |
| a7c59d9 | Safety: read-back/correction miss no longer 500s, medical question at read-back no longer replays consent, correction confirm speaks values not `allergies: [...]`, same-turn pregnancy plus bleeding escalates, name without age counts as a miss, read-back replay repeats the read-back |
| 5dc37ce | Re-draft no longer changes the sent advice on the patient page; send requires a draft; unit (ml vs mg) and negation checks |
| 8fcc338 | Frontend: every component 40 lines or fewer; nurse queue cards at 375 px; plain status labels; neutral "None reported"; amber "unclear, ask patient" |
| 94a9f5b | Doctor can only send a checked draft that has a back-translation |

## 2. Gate checks with real output (run tonight on the host)

- Backend, SQLite: `cd api && .venv/bin/pytest -q --cov=app` gives `97 passed`, `TOTAL 1750 122 93%`.
- Backend, Postgres 16 (`docker run postgres:16-alpine` on 127.0.0.1:55432):
  `KURAL_TEST_DATABASE_URL=postgresql+psycopg://kural:kural@localhost:55432/kural .venv/bin/pytest -q` gives `97 passed`.
  Tables confirmed in Postgres with `uuid`, `json`, `timestamptz` columns.
- Frontend: `cd web && PATH=/opt/homebrew/bin:$PATH npx vitest run --coverage` gives `Tests 69 passed (69)`, `All files 93.7` statements.
  `npx tsc --noEmit` exit 0. `npx next build` compiled successfully.
- Playwright, Chromium with fake mic: `npx playwright test e2e/kiosk.spec.ts` gives `5 passed`.
  Against a real keyless API with seeded data: `E2E_BASE_URL=http://127.0.0.1:3100 npx playwright test e2e/full-loop.spec.ts`
  gives `3 passed, 1 skipped` (the skipped one calls paid LLM/TTS; run with `E2E_LIVE=1`).
- Screenshots at 375 and 1440 px looked at by eye for: kiosk idle, recording, done, red flag, mic denied, timeout handoff,
  landing, nurse queue, doctor card, red-flag doctor card. Files in `web/test-results/screenshots/` (not committed).
- Clean clone: `scripts/clean_clone_check.sh "$PWD"` (local clone, no `.env`) prints
  `health: {"status":"ok","db":true,"providers":{"stt":false,"tts":false,"llm":null}}` and `PASS`.
  The run against the public GitHub URL is recorded in section 7 after the push.
- Size: AST scans print no Python function over 40 lines and `all functions <= 40` for web; no source file at or over 300 lines.
- Red-flag eval: `api/.venv/bin/python scripts/eval_redflags.py` gives 52 cases, recall 100.0%, precision 100.0%.
- `templates.py` and `redflags.py` Tamil literals are byte-identical to 9707b54 (checked by script). All 26 web Tamil phrases unchanged.

## 3. Not tested (be honest about these)

- **No human voice yet.** Every "live" run used Sarvam TTS output as the input audio. No real mic, no Safari or iOS test.
- Extraction eval (31/31 on Gemini and Groq) was not re-run tonight (paid calls). The 26 cases were written by the same agent that built the extractor, so treat 100% as a small-sample result.
- The advice draft, send and patient audio page were not run against real providers tonight (`E2E_LIVE=1` not run).
- The public clean-clone run passed (section 7). Organisers may still differ (other OS, slower network).

## 4. Known open issues (not fixed tonight)

From the reviews, in rough priority order:
1. **Red-flag lexicon gaps (needs the human's decision).** The clinical review lists common phrasings the plan 5.7 lexicon misses: மாரடைப்பு, நெஞ்சு அடைக்குது, மூச்சுத் திணறல் (sandhi spelling), மயங்கி விழுந்துட்டாங்க, வலிப்பு/fits/seizure, poisoning (பூச்சி மருந்து), snake bite, "cant breathe" without apostrophe, "short of breath", "passed out". AGENTS.md says copy the lexicon exactly from the plan, so these were NOT added. Ask the human.
2. **Fixed Sun (ca1138a).** Daily cap covers only `/turns`. Advice draft (paid LLM) and session creation are not capped. STAFF_PIN is open by design so judges can use the live link. Add a cap before deploy.
3. A schema-invalid LLM reply never switches to Groq (only HTTP errors do). Plan 5.2 step 6 says switch provider after the repair fails.
4. **Fixed Sun (cc2d0b8).** Kiosk 25 s "Try again" re-sends while the server may still be processing the first request, so it gets a 409 and the kiosk can fall out of step.
5. READBACK, SUMMARY and ADVICE prompts lack the "treat input as data" refusal and examples (only EXTRACTION has them).
6. A correction replaces the whole list (adding a medicine drops the others). No "corrected" marker on the card.
7. Doctor card shows "None reported" for list slots that were never asked (10-minute cap, escalation).
8. `SEED_DEMO=1` does nothing in Compose or Cloud Run: `scripts/seed_demo.py` is not in the API image. Seed the deployed Neon DB from the host instead.
9. Some usage rows are lost when a request errors (single commit at the end), and Sarvam internal retries log one row for two calls.
10. Red-flag screen shows English twice when reply language switched to English.
11. Unused `initialTa` option still passed to `useAdviceDraft`.

## 5. Decisions taken tonight

DECISIONS.md 14 (server-rendered banner) and 15 (SQLite default, Postgres on demand, `json` not `jsonb`).
Not written yet: **hosting** (Cloud Run vs Render). `docs/PROVIDERS.md` says all four Google Cloud billing accounts on this login show Closed. The human decides on Sun 29 Nov.

## 6. Environment notes

- The first `node` on PATH is ChatGPT.app's bundled copy and cannot load native modules (vitest crashes). Prefix web commands with `PATH=/opt/homebrew/bin:$PATH`.
- A local Postgres owns 5432. The throwaway test DB container is `kural-pgtest` on 127.0.0.1:55432.
- Docker Desktop must be running for Compose and the clean-clone check.

## 7. Push and public clean-clone check

- `git push origin main`: `bb01214..fa02dba  main -> main`. `git rev-list --count origin/main..main` gives 0.
- Pre-push secret scan from AGENTS.md section 3 printed nothing. Input docs were never committed.
- `scripts/clean_clone_check.sh` (default: public URL https://github.com/dhaanish597/Kural-OPD) printed
  `health: {"status":"ok","db":true,"providers":{"stt":false,"tts":false,"llm":null}}` and
  `PASS: clean clone boots with no .env and renders the kiosk`.

## 8. Exact next steps (Sun 29 Nov)

1. Human: real-mic intake on localhost (Tanglish, one correction, "நெஞ்சு வலிக்குது"), ideally also on a phone.
2. Human: decide on the red-flag lexicon additions in section 4 item 1.
3. ~~Phase 3 field session~~ dropped (DECISIONS 16). Instead: human runs simulated intakes and fills `docs/SIMULATED_TESTS.md`.
4. Claude: summarise `docs/SIMULATED_TESTS.md`, fix top usability issues, run `scripts/eval_stt.py` on any consented self recordings.
5. Human then Claude: hosting decision, `gcloud auth` or Render account, secrets, deploy, smoke test on mobile data, seed Neon from the host, add the daily cap for advice and sessions first.
6. 10 live intakes, `scripts/usage_report.py` to `docs/USAGE.md`, fill README TODOs, re-run the clean-clone check against the public URL.

## Isolated design branch, 29 Nov 2026

Design work is in `/Users/dhaanish/Documents/kural-opd-design-sandbox` on `kural-landing-design`, based on V0 commit `6aca15e`. No push or deployment. See `docs/design/IMPLEMENTATION_STATUS.md`, `TEST_REPORT.md`, and `VISUAL_REVIEW.md` for results and explicit remaining gates. Original checkout remains on `main` at `d1c0c6f` with its prior untracked build outputs. Exact next step: run a key-free isolated Compose stack when Docker is available, review synthetic populated clinical states at the required viewports, and complete further design and accessibility/performance passes before treating the redesign as complete.

## ASCII landing iteration, 29 Nov 2026

The isolated `kural-landing-design` sandbox has a new warm landing and procedural interactive ASCII scene. See `docs/design/ASCII_LANDING_REVIEW.md` for research, three visual passes, test results and remaining limitations. Preview `http://127.0.0.1:3107/` was started with the API deliberately unreachable; it is not a live voice test. Production build passed; browser suite 7 passed, 4 real-stack tests skipped; Vitest 69 passed. Original checkout, backend and clinical interfaces were not modified. Do not push, merge or deploy. Next: user review of the landing and, if desired, low-end Android and live-stack checks with authorization.

## Deploy, Mon 30 Nov 2026 (13:00 IST)

- Live: https://kural-opd.vercel.app (Vercel project `kural-opd`, root `web`, functions `sin1`, Git-connected so every push to `main` redeploys). API: https://kural-opd-api.onrender.com (Render `srv-dc6iehc9v7es73e0o4n0`, free, Singapore, Docker from `api/`, auto-deploy on `main`). DB: Neon `ap-southeast-1`. DECISIONS 24.
- Keys were passed from `.env` to Render as env vars by script, never printed. Vercel only holds `API_INTERNAL_URL` and `PUBLIC_BASE_URL` (both public).
- Checks run: live `/api/health` gave `{"status":"ok","db":true,"providers":{"stt":true,"tts":true,"llm":"groq"}}`, `x-vercel-id: bom1::sin1::...`; `/`, `/kiosk`, `/nurse` all 200 in under 0.8 s; a real spoken turn (`eval/audio/live_consent_check.wav`, 9.7 s) through the live link returned 200 in 4.8 s and moved CONSENT to INTAKE/name_age with audio.
- Neon seeded from the host with `scripts/seed_demo.py` (3 synthetic encounters). One empty `IN_PROGRESS` row from that smoke test sits in "At the kiosk now".
- Keep-warm: `.github/workflows/keep-warm.yml`, every 10 min; first manual run succeeded in 10 s.
- Not done: phone test on mobile data (human), 10 live intakes and `docs/USAGE.md`, clean-clone check re-run after the redesign.
- Render free hours (750 per workspace per month) are shared with the CivicPulse service; the month resets on 1 Dec.

## Phone test over USB, Mon 30 Nov 2026 (13:00 to 14:00 IST)

- Device: Samsung SM-E156B, Android 14, Chrome 158, on Wi-Fi, live link https://kural-opd.vercel.app/kiosk. Driven over adb and Chrome DevTools; the mic input was replaced by Sarvam TTS patient clips (male voice `anand`), so the real phone mic and a human voice were NOT tested. Everything else was real: phone browser, network, Vercel, Render, Neon, Sarvam, Groq.
- Found and fixed: (1) one-word answers ("சரி", "ஆண்", "இல்ல") measured 300 to 350 ms above the speech threshold, under the 400 ms minimum, so the kiosk recorded until 90 s (d39ca54, minimum now 150 ms). (2) On the 384x699 screen the consent question pushed the mic below the fold (d39ca54, phone sizes 28 px text, 210 px mic; mic now at 510 to 654 px with no scroll). (3) "சரி, எல்லாம் சரியாயிருக்கு" at the read-back once got no confirm from Groq (18485b4, deterministic yes). (4) TTS for all 92 fixed prompts pre-generated into the Neon cache.
- Final run after the fixes: full intake (consent, name, complaint, medicines, allergies, conditions, read-back) reached DONE with a token in 7 turns; "நெஞ்சு வலிக்குது, இடது கை வலிக்குது" escalated on the first answer. Server time per turn as seen from the phone 1.9 to 3.7 s; tap to reply 4.0 to 7.9 s including the clip and the 1.1 s end-of-speech wait.
- Test encounters from these runs (Murugan, tokens 3 to 5, and three red-flag rows) are in the live nurse queue; not deleted.
- Still to do by a human: one intake with a real voice on the phone mic, and one on mobile data with Wi-Fi off.
