"""Phase 0.2 spike: verify Sarvam STT (saaras:v4) and TTS (bulbul:v3) with project key.

Uses human recordings in eval/audio/spike_* if present; otherwise generates clearly
labelled synthetic Tamil/Tanglish audio via Sarvam TTS and saves at least three
bulbul:v3 Tamil speaker samples under eval/audio/ for human listening.
Never prints API keys.
"""

from __future__ import annotations

import base64
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

import httpx

REPO_ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = REPO_ROOT / ".env"
AUDIO_DIR = REPO_ROOT / "eval" / "audio"

CONSENT_TA = (
    "வணக்கம், நான் குரல். டாக்டருக்கு உங்க உடம்பு பத்தி சொல்ல உதவுவேன். "
    "இது பதிவு ஆகும், டாக்டர் மட்டும் கேப்பாங்க. சரியா?"
)
CONSENT_EN = (
    "Hello, I am Kural. I will help you tell the doctor about your health. "
    "This is recorded and only the doctor will hear it. Is that okay?"
)
SYNTHETIC_CLIPS = [
    ("synthetic_tanglish", "ரெண்டு நாளா fever இருக்கு, night-la ரொம்ப cough"),
    ("synthetic_tamil", "மூணு நாளா தலைவலி மற்றும் காய்ச்சல் இருக்கு"),
]
TAMIL_SPEAKERS = ["priya", "kavitha", "shruti", "anand"]
KEYTERMS = ["Dolo", "Paracetamol", "Metformin", "fever", "cough", "சுகர்", "பிரஷர்"]


def load_env(path: Path) -> dict[str, str]:
    if not path.exists():
        return {}
    out: dict[str, str] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.startswith("#"):
            k, v = line.split("=", 1)
            out[k.strip()] = v.strip()
    return out


def to_wav16k(src: Path) -> bytes:
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        dst = Path(tmp.name)
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(src), "-ar", "16000", "-ac", "1", "-t", "28", str(dst)],
            check=True,
            capture_output=True,
        )
        return dst.read_bytes()
    finally:
        dst.unlink(missing_ok=True)


def call_tts(
    client: httpx.Client,
    key: str,
    text: str,
    lang: str,
    speaker: str,
    model: str = "bulbul:v3",
) -> tuple[bytes, int]:
    t0 = time.perf_counter()
    resp = client.post(
        "https://api.sarvam.ai/text-to-speech",
        headers={"api-subscription-key": key},
        json={
            "text": text,
            "language_code": lang,
            "model": model,
            "speaker": speaker,
            "pace": 0.9,
            "speech_sample_rate": 22050,
        },
        timeout=30,
    )
    ms = int((time.perf_counter() - t0) * 1000)
    resp.raise_for_status()
    audio_b64 = resp.json()["audios"][0]
    return base64.b64decode(audio_b64), ms


def call_stt(
    client: httpx.Client,
    key: str,
    wav_bytes: bytes,
    mode: str,
    model: str = "saaras:v4",
) -> tuple[dict, int]:
    t0 = time.perf_counter()
    resp = client.post(
        "https://api.sarvam.ai/speech-to-text",
        headers={"api-subscription-key": key},
        files={"file": ("clip.wav", wav_bytes, "audio/wav")},
        data={
            "model": model,
            "mode": mode,
            "language_code": "unknown",
            "keyterms": json.dumps(KEYTERMS),
        },
        timeout=30,
    )
    ms = int((time.perf_counter() - t0) * 1000)
    resp.raise_for_status()
    return resp.json(), ms


def find_or_generate_clips(client: httpx.Client, key: str) -> tuple[list[tuple[str, Path]], bool]:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    human = sorted(
        p for p in AUDIO_DIR.glob("spike_*") if p.suffix.lower() in {".m4a", ".wav", ".mp3", ".ogg", ".webm"}
    )
    if human:
        return [(p.stem, p) for p in human], False

    generated: list[tuple[str, Path]] = []
    for label, text in SYNTHETIC_CLIPS:
        wav, ms = call_tts(client, key, text, "ta-IN", "priya")
        out_path = AUDIO_DIR / f"{label}.wav"
        out_path.write_bytes(wav)
        print(f"[synthetic input] generated {out_path.name} ({len(wav)} bytes, {ms} ms)")
        generated.append((label, out_path))
    return generated, True


def main() -> int:
    env = load_env(ENV_FILE)
    key = env.get("SARVAM_API_KEY", "")
    if not key:
        print("ERROR: SARVAM_API_KEY missing in .env", file=sys.stderr)
        return 1

    with httpx.Client() as client:
        clips, is_synthetic = find_or_generate_clips(client, key)
        print(f"\n=== SARVAM STT SPIKE (saaras:v4, synthetic={is_synthetic}) ===")
        for label, path in clips:
            wav16k = to_wav16k(path)
            for mode in ("codemix", "transcribe", "translate"):
                data, ms = call_stt(client, key, wav16k, mode=mode)
                print(
                    f"clip={label} mode={mode} ms={ms} lang={data.get('language_code')} "
                    f"prob={data.get('language_probability')} transcript={data.get('transcript')!r}"
                )

        print("\n=== SARVAM TTS SPEAKER SAMPLES (bulbul:v3, CONSENT) ===")
        for speaker in TAMIL_SPEAKERS:
            wav, ms = call_tts(client, key, CONSENT_TA, "ta-IN", speaker)
            out_path = AUDIO_DIR / f"tts_bulbul_v3_ta_{speaker}.wav"
            out_path.write_bytes(wav)
            print(f"speaker={speaker} lang=ta-IN ms={ms} bytes={len(wav)} file={out_path.relative_to(REPO_ROOT)}")

        wav_en, ms_en = call_tts(client, key, CONSENT_EN, "en-IN", "priya")
        out_en = AUDIO_DIR / "tts_bulbul_v3_en_priya.wav"
        out_en.write_bytes(wav_en)
        print(f"speaker=priya lang=en-IN ms={ms_en} bytes={len(wav_en)} file={out_en.relative_to(REPO_ROOT)}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
