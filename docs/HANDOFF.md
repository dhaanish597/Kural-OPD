# Handoff

## State on Sat 28 Nov, evening (Phase 4 completed by Gemini; host browser & push remaining)

Phase 4 (Tasks 4.1, 4.2, and 4.3: Nurse Queue, Doctor Card, Tamil Advice Loop, `STAFF_PIN`,
audio endpoint, and advice drug/number safety guardrail) is implemented and verified with TDD.

### Phase 4 commits (local `main`, ready to push)

- Backend (`feat(api): add staff queue, doctor card, audio endpoint, STAFF_PIN and advice safety guardrail`)
- Frontend + E2E + Handoff (committed in this turn)

### Verified outputs (real runs on Sat 28 Nov 2026)

1. **Backend pytest suite (`cd api && .venv/bin/pytest -v --cov=app`):**
   - **69 passed, 0 failed**, **>91% overall coverage** on `api/app`.
   - Verified: IST today-only newest-first `/api/queue`, red-flag flagging + `/dismiss-alert`, constant-time `STAFF_PIN` enforcement (401/200) on `/api/queue` and `/api/encounters/*`, full `EncounterCard` sections, `/api/audio/{audio_id}` raw bytes + MIME, English advice dictation + `ADVICE_SYSTEM_PROMPT` draft + back-translation, deterministic drug-name & number fidelity guardrail blocking Send with HTTP 422 on dropped/invented drugs or numbers, 12-char (`secrets.token_urlsafe(9)`, 72-bit) unguessable `advice_code`, and login-free `/api/advice/{code}` exposing ONLY `{"advice_ta", "audio_id"}` with zero patient PII.
2. **Frontend Vitest suite (`cd web && npx vitest run --coverage`):**
   - **15 passed, 0 failed** across `lib/api.test.ts`, `lib/useRecorder.test.ts`, `components/KioskPage.test.tsx`, and `components/StaffPages.test.tsx`.
3. **TypeScript & Next.js production build (`cd web && npm run typecheck && npm run build`):**
   - **0 TypeScript errors**, standalone build passed cleanly for `/`, `/kiosk`, `/nurse`, `/doctor/[id]`, `/a/[code]`, and `/api/[...path]`.
4. **File size check (`wc -l`):**
   - Every Python file in `api/app/` and every TSX/TS file in `web/` is strictly under 300 lines.
5. **Secret scan:**
   - `git log -p | grep -nE "(AIza[0-9A-Za-z_-]{30}|AQ\.[0-9A-Za-z_-]{30}|gsk_[0-9A-Za-z]{30}|sk_[0-9A-Za-z_]{20}|postgres(ql)?://[^ ]*neon\.tech)"` returned **0 matches**.

### Untested / sandbox blockers (run on host terminal to close Gate 4)

- **Playwright Chromium launch:** Still blocked inside Gemini's macOS sandbox (`MachPortRendezvousServer: Permission denied (1100)`). Run both specs on your host terminal to verify and capture all screenshots:
  ```bash
  cd web && npm run start -- -H 127.0.0.1 -p 3000 &
  npx playwright test e2e/kiosk.spec.ts e2e/full-loop.spec.ts --reporter=list
  ```
- **`git push`:** Still blocked inside Gemini's macOS sandbox (`fatal: failed to get: -50` Keychain error). Run `git push` from your host terminal.

### Manual Gate 4 check (host browser + Docker Compose)

1. Run `docker compose up --build` (with `.env` keys).
2. Open two windows: `http://localhost:3000/kiosk` and `http://localhost:3000/nurse` (click **Enable Sound** on `/nurse`).
3. Complete a kiosk intake -> confirm row appears on `/nurse` -> click row to open `/doctor/[id]` -> play patient audio -> draft English advice -> verify Tamil + back-translation -> click Send -> open the `/a/[code]` link (or scan QR on phone) and play Tamil audio.
4. Run a red-flag intake (`"நெஞ்சு வலிக்குது"`) on `/kiosk` -> confirm `/nurse` pins the red row and beeps.

### Exact next step

Run `git push` and host Gate 4 checks, complete tomorrow's **Phase 3 field session**, and then continue with **Tasks 5.1, 6.1, 6.2, and draft docs**.
