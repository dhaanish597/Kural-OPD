# Providers: verified facts and sourced pricing

Checked on Sat 28 Nov 2026 with the project keys. These override the model defaults written in the
implementation plan. Extended with Phase 0 spike results (`scripts/spike_sarvam.py`,
`scripts/spike_llm.py`) and official pricing links.

## Verified Pricing (Checked 2026-11-28)

| Provider & Model | Rate | Plan / Tier | Source |
|---|---|---|---|
| Sarvam STT (`saaras:v4`) | INR 0.49 / minute | Pay-as-you-go | [Sarvam API Pricing](https://www.sarvam.ai/api-pricing) |
| Sarvam TTS (`bulbul:v3`) | INR 3.00 / 1,000 chars | Pay-as-you-go | [Sarvam API Pricing](https://www.sarvam.ai/api-pricing) |
| Sarvam TTS (`bulbul:v4-flash`) | INR 2.00 / 1,000 chars | Pay-as-you-go | [Sarvam API Pricing](https://www.sarvam.ai/api-pricing) |
| Google Gemini (`gemini-3.5-flash-lite`) | Free tier on AI Studio; paid $0.30 / 1M input, $2.50 / 1M output (Global) | Free tier (current key) / Paid | [Google AI Studio Pricing](https://aistudio.google.com/docs/pricing), [Model Garden Pricing](https://cloud.google.com/model-garden/pricing) |
| Groq (`openai/gpt-oss-20b`) | $0.075 / 1M input ($0.037 cached), $0.30 / 1M output | Developer / Free tier | [Groq GPT-OSS 20B Docs](https://console.groq.com/docs/model/openai/gpt-oss-20b) |
| Google Cloud Run | Usage-based vCPU-s & GiB-s after monthly free tier (requires active billing account) | Pay-as-you-go + free tier | [Google Cloud Run Pricing](https://cloud.google.com/run/pricing) |
| Neon Postgres | $0/mo (100 CU-hrs/mo, 1 GB storage, 5 GB egress); Launch $0.106/CU-hr, $0.35/GB-mo | Free plan (current project) | [Neon Pricing](https://neon.com/pricing) |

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
Note: numbers in Tanglish can arrive as digits (`2 நாளா`), so extraction handles both Tamil words and digits.

### Phase 0.2 TTS Speaker Samples (`bulbul:v3`, `CONSENT` line, `pace=0.9`, `22050 Hz`)

Saved four Tamil speaker samples (`priya`, `kavitha`, `shruti`, `anand`) and one English sample
(`priya`) under `eval/audio/` (gitignored). Human feedback: all four `bulbul:v3` Tamil samples
sounded unnatural, so final speaker choice is deferred (temporary default remains `priya`; consider
auditioning `bulbul:v4-flash` persona voices tomorrow).

## LLM

| Plan default | Status |
|---|---|
| `gemini-2.5-flash` | HTTP 404: not available to new users. Do not use. |
| `llama-3.3-70b-versatile` (Groq) | Not in this account's model list. Do not use. |

### Phase 1 Live Extraction Eval (`scripts/eval_extraction.py`, 28 Nov 2026)

- **Gemini (`gemini-3.5-flash-lite`):** **31/31 (100.0%)** across 26 cases (`docs/EVALUATION.md`), 0 provider errors when throttled.
- **Groq (`openai/gpt-oss-20b`):** **31/31 (100.0%)** across 26 cases (`docs/EVALUATION.md`), 0 provider errors when throttled.

## Database and hosting

- Neon project `kural-opd`, AWS `ap-southeast-1` (Singapore). Neon offered no India region, so the
  README and deck do not claim India-region storage while Neon is used.
- Neon URLs start `postgresql://`. `api/app/config.py` normalizes them to `postgresql+psycopg://`.
- All four Google Cloud billing accounts on this Google login show **Closed**, so hosting (reopen
  billing or Render) is decided on 29 Nov.

### LLM latency, Sun 29 Nov (extraction prompt, about 1,160 input tokens)

| Provider | 5 calls (ms) | Median |
|---|---|---|
| Gemini `gemini-3.5-flash-lite` (default thinking: minimal) | 3168, 3588, 7973, 6491, 4066 | 4066 ms |
| Groq `openai/gpt-oss-20b`, default effort | 846, 1006, 750, 585, 858 | 846 ms |
| Groq `openai/gpt-oss-20b`, `reasoning_effort=low` | 660 (single call after the rate limit reset) | 660 ms |

Groq free tier on this key: 1,000 requests and 8,000 tokens per minute (`x-ratelimit-limit-tokens: 8000`).
One extraction call uses about 1,250 tokens, so about 6 calls per minute before HTTP 429.
Full-intake timings are in DECISIONS 17.
