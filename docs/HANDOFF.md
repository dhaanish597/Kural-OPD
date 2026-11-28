# Handoff

## State on Sat 28 Nov, evening (environment setup by Claude Code)

No application code exists yet. Next step: Phase 0 of the implementation plan.

### Ready

- `.env` holds `SARVAM_API_KEY`, `GEMINI_API_KEY` (free tier), `GROQ_API_KEY` and
  `NEON_DATABASE_URL`. All four passed `check_keys.py` on 28 Nov.
- `scripts/check_keys.py` tests keys without printing them. `scripts/set_key.sh` saves one.
- `.gitignore` covers `.env` and recordings. Git identity is set for this repository.
- Docker, Compose, ffmpeg, psql, pdftotext, gcloud, gh (signed in), uv and Python 3.12 are installed.
- Neon project `kural-opd` exists (id `summer-voice-76768658`, Singapore).
- Provider facts and model overrides: `docs/PROVIDERS.md`.

### Open items for the human

- Choose the Tamil TTS speaker by listening (Phase 0).
- Record two phone clips into `eval/audio/` for the spike, if possible.
- `docs/BUILD_BY_VOICE.md`: Wispr Flow start screenshot and dictation log.
- Hosting decision on 29 Nov: reopen Google Cloud billing, or Render. `gcloud auth login` is not done.
- Phase 3 field session, native-speaker check of the Tamil copy, video, submission.

### Work split

- Gemini, 28 Nov: Phases 0, 1, 2, 4, then Tasks 5.1, 6.1, 6.2 and draft docs.
- Claude Code, 29 and 30 Nov: review of Gemini's work, field follow-ups, deploy (5.2), real usage and
  evaluation numbers, final docs, video support, pitch deck, pre-submit checklist.
