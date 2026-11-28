from __future__ import annotations

import asyncio
import shutil

MAX_AUDIO_BYTES = 5 * 1024 * 1024
ALLOWED_MIMES = {
    "audio/webm",
    "audio/ogg",
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/mp4",
    "audio/mpeg",
    "audio/mp3",
}


class AudioError(Exception):
    """Raised when uploaded audio is unsupported, oversized, empty, or corrupt."""


def _ffmpeg_path() -> str:
    return shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"


async def to_wav16k(data: bytes, mime: str = "audio/wav") -> bytes:
    """Validate audio mime/size and convert to 16 kHz mono WAV trimmed to 28 s via ffmpeg."""
    base_mime = mime.split(";", 1)[0].strip().lower()
    if base_mime not in ALLOWED_MIMES:
        raise AudioError(f"Unsupported audio MIME type: {mime}")
    if not data:
        raise AudioError("Empty audio upload")
    if len(data) > MAX_AUDIO_BYTES:
        raise AudioError("Audio upload exceeds 5 MB limit")

    proc = await asyncio.create_subprocess_exec(
        _ffmpeg_path(),
        "-nostdin",
        "-loglevel",
        "error",
        "-i",
        "pipe:0",
        "-ar",
        "16000",
        "-ac",
        "1",
        "-t",
        "28",
        "-f",
        "wav",
        "pipe:1",
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    stdout, stderr = await proc.communicate(input=data)
    if proc.returncode != 0 or not stdout:
        err = stderr.decode(errors="replace").strip()
        raise AudioError(f"Corrupt or unreadable audio: {err or 'ffmpeg failed'}")
    return stdout
