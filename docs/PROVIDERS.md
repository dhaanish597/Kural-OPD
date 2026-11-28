# Providers: verified facts

Checked on Sat 28 Nov 2026 with the project keys. These override the model defaults written in the
implementation plan. Extended with Phase 0 spike results (`scripts/spike_sarvam.py`,
`scripts/spike_llm.py`).

## Sarvam (speech)

| Item | Result |
|---|---|
| TTS `bulbul:v3`, `ta-IN` | HTTP 200, 1.0 to 2.6 s depending on sentence length (`pace=0.9`, `22050 Hz`) |
| TTS `bulbul:v4-flash`, `ta-IN` | HTTP 200, about 1.1 s |
| STT `saaras:v4`, `mode=codemix`, `language_code=unknown`, `keyterms` | HTTP 200, 353 to 378 ms, `ta-IN`, probability 1.0 |

### Phase 0.2 STT Spike (`scripts/spike_sarvam.py`, 28 Nov 2026)

No human recordings were present in `eval/audio/`, so both inputs were clearly labelled synthetic
clips generated via Sarvam TTS (`bulbul:v3`, `ta-IN`, speaker `priya`) and converted to 16 kHz mono
WAV with `ffmpeg`:
- `eval/audio/synthetic_tanglish.wav` ("ரெண்டு நாளா fever இருக்கு, night-la ரொம்ப cough")
- `eval/audio/synthetic_tamil.wav` ("மூணு நாளா தலைவலி மற்றும் காய்ச்சல் இருக்கு")

| Clip (synthetic) | Mode | Latency | Lang / Prob | Transcript |
|---|---|---|---|---|
| `synthetic_tanglish` | `codemix` | 378 ms | `ta-IN` / 1.0 | `2 நாளா fever இருக்கு, night-ல ரொம்ப cough.` |
| `synthetic_tanglish` | `transcribe` | 360 ms | `ta-IN` / 1.0 | `2 நாளா ஃபீவர் இருக்கு, நைட்ல ரொம்ப கஃப்.` |
| `synthetic_tanglish` | `translate` | 261 ms | `ta-IN` / 1.0 | `I have had a fever for two days. I have a lot of cough at night.` |
| `synthetic_tamil` | `codemix` | 353 ms | `ta-IN` / 1.0 | `மூணு நாளா தலைவலி மற்றும் காய்ச்சல் இருக்கு.` |
| `synthetic_tamil` | `transcribe` | 241 ms | `ta-IN` / 1.0 | `மூணு நாளா தலைவலி மற்றும் காய்ச்சல் இருக்கு.` |
| `synthetic_tamil` | `translate` | 1498 ms | `ta-IN` / 1.0 | `I have had a headache and fever for three days.` |

Pinned STT parameters: `SARVAM_STT_MODEL=saaras:v4`, `SARVAM_STT_MODE=codemix`, `language_code=unknown`.
Note: numbers in Tanglish can arrive as digits (`2 நாளா`), so extraction must handle both Tamil words and digits.

### Phase 0.2 TTS Speaker Samples (`bulbul:v3`, `CONSENT` line, `pace=0.9`, `22050 Hz`)

`bulbul:v3` valid speakers (from API): aditya, ritu, ashutosh, priya, neha, rahul, pooja, rohan,
simran, kavya, amit, dev, ishita, shreya, ratan, varun, manan, sumit, roopa, kabir, aayan, shubh,
advait, anand, tanya, tarun, sunny, mani, gokul, vijay, shruti, suhani, mohit, kavitha, rehan,
soham, rupali.

Saved four Tamil speaker samples and one English sample under `eval/audio/` (gitignored) for human
listening and final selection:

| File | Lang | Speaker | Latency | Size |
|---|---|---|---|---|
| `eval/audio/tts_bulbul_v3_ta_priya.wav` | `ta-IN` | `priya` | 2453 ms | 459,816 B |
| `eval/audio/tts_bulbul_v3_ta_kavitha.wav` | `ta-IN` | `kavitha` | 2573 ms | 450,206 B |
| `eval/audio/tts_bulbul_v3_ta_shruti.wav` | `ta-IN` | `shruti` | 2342 ms | 521,624 B |
| `eval/audio/tts_bulbul_v3_ta_anand.wav` | `ta-IN` | `anand` | 2618 ms | 450,500 B |
| `eval/audio/tts_bulbul_v3_en_priya.wav` | `en-IN` | `priya` | 2083 ms | 404,494 B |

Temporary default in `.env.example` and `Settings`: `priya` (pending human choice after listening).

## LLM

| Plan default | Status |
|---|---|
| `gemini-2.5-flash` | HTTP 404: not available to new users. Do not use. |
| `llama-3.3-70b-versatile` (Groq) | Not in this account's model list. Do not use. |

### Phase 0.3 LLM Spike (`scripts/spike_llm.py`, 28 Nov 2026)

Input transcript: `"2 நாளா fever இருக்கு, night-ல ரொம்ப cough."`

| Provider | Model | Latency | Valid JSON | Extracted key fields |
|---|---|---|---|---|
| Gemini | `gemini-3.5-flash-lite` | 967 ms | Yes | `duration_days=2.0`, `chief_complaint_en="fever, cough"`, `associated_symptoms_en=["cough"]`, `detected_language="mixed"` |
| Groq | `openai/gpt-oss-20b` | 1228 ms | Yes | `duration_days=2`, `chief_complaint_en="fever and cough"`, `associated_symptoms_en=["cough"]`, `detected_language="mixed"` |

Starting defaults: `GEMINI_MODEL=gemini-3.5-flash-lite`, `GROQ_MODEL=openai/gpt-oss-20b`.
Confirm with the Phase 1 extraction eval set (`eval/extraction_cases.jsonl`) before treating them as final.

Note on Gemini SDK TLS in sandboxed macOS: `google-genai` 3.6.1 uses `truststore` / `httpx2` which
fails with `OSStatus -26276` inside sandboxed macOS sessions. Using `httpx` with `certifi.where()`
against the REST `generateContent` endpoint works reliably in both sandboxed macOS and Linux containers.

The Gemini key is on the **free tier**. Check current rate limits, throttle the live eval, and treat
HTTP 429 and 503 as normal: retry once, then fall back to Groq.

## Database and hosting

- Neon project `kural-opd`, AWS `ap-southeast-1` (Singapore). Neon offered no India region, so the
  README and deck must not claim India-region storage while Neon is used.
- Neon URLs start `postgresql://`. SQLAlchemy with psycopg 3 needs `postgresql+psycopg://` (handled
  automatically in `api/app/config.py`).
- All four Google Cloud billing accounts on this Google login show **Closed**, so Cloud Run cannot
  deploy today. Hosting (reopen billing, or Render as the plan's fallback) is decided on 29 Nov.
