from __future__ import annotations

import asyncio
import logging
import shutil

logger = logging.getLogger(__name__)

MAX_AUDIO_BYTES = 5 * 1024 * 1024
FFMPEG_TIMEOUT_S = 15.0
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
_FFMPEG_ARGS = (
    "-nostdin", "-loglevel", "error", "-protocol_whitelist", "pipe",
    "-i", "pipe:0", "-ar", "16000", "-ac", "1", "-t", "28", "-f", "wav", "pipe:1",
)


class AudioError(Exception):
    """Raised when uploaded audio is unsupported, oversized, empty, or corrupt."""


def _ffmpeg_path() -> str:
    return shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"


def _validate(data: bytes, mime: str) -> None:
    base_mime = mime.split(";", 1)[0].strip().lower()
    if base_mime not in ALLOWED_MIMES:
        raise AudioError(f"Unsupported audio MIME type: {mime}")
    if not data:
        raise AudioError("Empty audio upload")
    if len(data) > MAX_AUDIO_BYTES:
        raise AudioError("Audio upload exceeds 5 MB limit")


async def _run_ffmpeg(data: bytes) -> tuple[int | None, bytes, bytes]:
    proc = await asyncio.create_subprocess_exec(
        _ffmpeg_path(), *_FFMPEG_ARGS,
        stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE,
    )
    try:
        stdout, stderr = await asyncio.wait_for(proc.communicate(input=data), FFMPEG_TIMEOUT_S)
    except asyncio.TimeoutError as exc:
        proc.kill()
        await proc.wait()
        raise AudioError("Audio conversion timed out") from exc
    return proc.returncode, stdout, stderr


async def to_wav16k(data: bytes, mime: str = "audio/wav") -> bytes:
    """Validate audio mime/size and convert to 16 kHz mono WAV trimmed to 28 s via ffmpeg."""
    _validate(data, mime)
    returncode, stdout, stderr = await _run_ffmpeg(data)
    if returncode != 0 or not stdout:
        logger.warning("ffmpeg failed (rc=%s): %s", returncode, stderr.decode(errors="replace")[:300])
        raise AudioError("Corrupt or unreadable audio")
    return stdout
