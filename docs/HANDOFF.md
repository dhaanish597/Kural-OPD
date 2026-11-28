# Handoff

## State on Sat 28 Nov, evening (Phase 2 completed by Gemini; host browser/mic check & push remaining)

Phase 2 (Tasks 2.1 and 2.2) is implemented, unit/component-tested, typechecked, built for
production, and ready for host Playwright screenshot/E2E verification and manual mic testing.

### Phase 2 commits (local `main`, ready to push)

- `4b7ab71` `feat(web): add useRecorder hook and typed session api client with TDD`
- (plus Task 2.2 Kiosk UI, component tests, Playwright E2E spec, and this handoff commit)

### Verified outputs (real runs on Sat 28 Nov 2026)

1. **Vitest unit & component tests (`cd web && npx vitest run --coverage`):**
   - **13 passed, 0 failed** across `lib/api.test.ts` (3), `lib/useRecorder.test.ts` (4), and `components/KioskPage.test.tsx` (6).
   - **Coverage on `web/lib`:** **89.85%** (`api.ts` 85.24%, `useRecorder.ts` 91.78%).
   - Verified: iOS Safari `audio/mp4` MIME fallback, Review Focus 1 permission-denied bilingual banner + Try again button, 1500 ms silence auto-stop after >=400 ms speech, 90 s max cap, 6 s replay / 15 s final handoff timers, 3 s "One moment" / 25 s retry slow-network notices, missing-key banner disabling mic, red-flag emergency screen, done token screen.
2. **TypeScript & Next.js build (`cd web && npm run typecheck && npm run build`):**
   - **0 TypeScript errors**, Next.js 15.5.29 standalone build succeeded cleanly (`/`, `/kiosk`, dynamic `/api/[...path]`).
3. **File size check (`wc -l`):**
   - Every source file in `web/app/kiosk/`, `web/components/`, and `web/lib/` is strictly under 300 lines (`app/kiosk/page.tsx` is 287 lines).
4. **Playwright E2E suite saved (`web/e2e/kiosk.spec.ts`):**
   - Covers all 5 scenarios (full intake, correction, red flag, mic denied, silence timeout) plus missing-keys check, capturing 375 px and 1440 px screenshots into `web/test-results/screenshots/`.
5. **Secret scan:**
   - `git log -p | grep -nE "(AIza[0-9A-Za-z_-]{30}|AQ\.[0-9A-Za-z_-]{30}|gsk_[0-9A-Za-z]{30}|sk_[0-9A-Za-z_]{20}|postgres(ql)?://[^ ]*neon\.tech)"` returned **0 matches**.

### Untested / sandbox blockers (run on host terminal to close Gate 2)

- **Playwright Chromium launch:** Blocked inside Gemini's macOS sandbox with:
  `bootstrap_check_in org.chromium.Chromium.MachPortRendezvousServer: Permission denied (1100)`.
  Run on your host terminal to execute the full E2E suite with fake Tamil WAV capture and generate all 375 px and 1440 px screenshots:
  ```bash
  cd web && npm run start -- -H 127.0.0.1 -p 3000 &
  npx playwright test e2e/kiosk.spec.ts --reporter=list
  ```
- **`git push`:** Blocked inside Gemini's macOS sandbox (`fatal: failed to get: -50` Keychain error). Run `git push` from your host terminal.

### Manual checks required by human with a real microphone (Gate 2)

1. Start `docker compose up --build` (with `.env` keys) and open `http://localhost:3000/kiosk` in Chrome (and on iOS Safari if available).
2. Complete one full Tanglish intake by real voice and confirm you receive Token 1 and median turn time feels under ~4 s.
3. Test **barge-in**: tap the giant dark ink mic button while Kural is speaking and confirm playback stops immediately and recording begins.
4. Test **silence auto-stop**: speak for >0.5 s and pause for 1.5 s; confirm recording stops automatically and uploads.
5. Test **red flag**: say `"நெஞ்சு வலிக்குது"` at any turn and confirm the full-bleed red screen appears.
6. Test **mic denied**: deny microphone permission in Chrome site settings and confirm the bilingual Tamil/English guidance and Try again button work.
7. Test **iOS Safari**: confirm the tap-to-hear button unlocks audio playback if autoplay is blocked, and that `audio/mp4` recording transcribes cleanly on the backend.
8. Inspect the generated 375 px and 1440 px screenshots in `web/test-results/screenshots/` after running Playwright on host.

### Exact next step

Run the host Playwright E2E + manual mic checks for Gate 2 and `git push`, then proceed to **Phase 3 (Field session)** or **Phase 4 (Staff side: nurse queue, doctor card, advice loop)**.
