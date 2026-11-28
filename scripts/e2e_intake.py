"""End-to-end intake verification over HTTP using synthetic Tamil audio from Sarvam TTS.

Runs:
1. One complete intake (consent -> symptoms/details -> read-back -> confirm yes -> token + summary).
2. One red-flag intake ("நெஞ்சு வலிக்குது" -> immediate RED_FLAG escalation).

Uses --base-url (e.g. http://localhost:8000 for Docker Compose) or runs in-process
against the FastAPI ASGI app with real Sarvam + Gemini/Groq providers if --in-process is passed.
Never prints API keys.
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from pathlib import Path

import httpx

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "api"))

from app.config import Settings
from app.db.session import create_db_engine, init_db, make_session_factory
from app.main import create_app
from app.providers.sarvam import SarvamTTS


async def synth(tts: SarvamTTS, text: str) -> bytes:
    res = await tts.speak(text, "ta")
    return res.wav


async def run_flows(client: httpx.AsyncClient, tts: SarvamTTS) -> None:
    print("=== E2E FLOW 1: COMPLETE INTAKE (SYNTHETIC TAMIL/TANGLISH AUDIO) ===")
    r = await client.post("/api/sessions", json={"channel": "web"})
    r.raise_for_status()
    sid = r.json()["session_id"]
    print(f"start: session={sid} phase={r.json()['state']['phase']} reply={r.json()['reply']['text']!r}")

    turns = [
        "ஆமா சரியா இருக்கு, பேசலாம்",
        "என் பேரு முருகன், வயசு 64. ரெண்டு நாளா காய்ச்சல் இருக்கு, மிதமா இருக்கு. வேற தொந்தரவு இல்ல. டோலோ மாத்திரை சாப்பிடுறேன், எதுவும் மிஸ் பண்ணல. அலர்ஜி எதுவும் இல்ல. சுகர் பிரஷர் எதுவும் இல்ல.",
        "சரி, எல்லாம் சரியா இருக்கு",
    ]
    for i, spoken in enumerate(turns, start=1):
        wav = await synth(tts, spoken)
        resp = await client.post(
            f"/api/sessions/{sid}/turns",
            files={"audio": (f"turn_{i}.wav", wav, "audio/wav")},
        )
        resp.raise_for_status()
        body = resp.json()
        print(
            f"turn {i}: heard={body['heard_text']!r} -> phase={body['state']['phase']} "
            f"slot={body['state']['current_slot']} token={body['state']['token_no']} "
            f"done={body['state']['done']} reply={body['reply']['text']!r}"
        )
        if body["state"]["done"]:
            break
        # If more follow-up slots are still open before readback, answer cleanly
        if i == 2 and body["state"]["phase"] == "INTAKE":
            for extra in ["வேற எதுவும் இல்ல, மாத்திரை டோலோ மட்டும், அலர்ஜி இல்ல, சுகர் பிரஷர் இல்ல", "சரி"]:
                wav2 = await synth(tts, extra)
                resp2 = await client.post(
                    f"/api/sessions/{sid}/turns",
                    files={"audio": ("extra.wav", wav2, "audio/wav")},
                )
                resp2.raise_for_status()
                b2 = resp2.json()
                print(
                    f"extra: heard={b2['heard_text']!r} -> phase={b2['state']['phase']} "
                    f"token={b2['state']['token_no']} done={b2['state']['done']}"
                )
                if b2["state"]["done"]:
                    break
            break

    print("\n=== E2E FLOW 2: RED-FLAG ESCALATION (SYNTHETIC TAMIL AUDIO) ===")
    r_rf = await client.post("/api/sessions", json={"channel": "web"})
    r_rf.raise_for_status()
    sid_rf = r_rf.json()["session_id"]
    wav_rf = await synth(tts, "அம்மா எனக்கு நெஞ்சு வலிக்குது")
    resp_rf = await client.post(
        f"/api/sessions/{sid_rf}/turns",
        files={"audio": ("redflag.wav", wav_rf, "audio/wav")},
    )
    resp_rf.raise_for_status()
    body_rf = resp_rf.json()
    print(
        f"redflag: heard={body_rf['heard_text']!r} -> phase={body_rf['state']['phase']} "
        f"red_flag={body_rf['state']['red_flag']} done={body_rf['state']['done']} "
        f"reply={body_rf['reply']['text']!r}"
    )


async def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://localhost:8000")
    parser.add_argument("--in-process", action="store_true")
    args = parser.parse_args()

    settings = Settings(_env_file=REPO_ROOT / ".env")
    tts = SarvamTTS(
        api_key=settings.sarvam_api_key,
        model=settings.sarvam_tts_model,
        speakers={"ta": settings.sarvam_tts_speaker_ta, "en": settings.sarvam_tts_speaker_en},
    )

    if args.in_process:
        engine = create_db_engine("sqlite:///:memory:")
        init_db(engine)
        app = create_app(
            settings=settings,
            check_db_fn=lambda _: True,
            session_factory=make_session_factory(engine),
        )
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test", timeout=60) as client:
            await run_flows(client, tts)
    else:
        async with httpx.AsyncClient(base_url=args.base_url, timeout=60) as client:
            await run_flows(client, tts)
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
