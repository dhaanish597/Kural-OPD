"""Fixes from the Sat 28 Nov security review (PIN guard, ffmpeg, slot shapes, spoken read-back)."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi import HTTPException

import app.audio.convert as convert
from app.audio.convert import AudioError, to_wav16k
from app.config import Settings
from app.domain.extraction import write_readback_ta
from app.domain.slots import MAX_LIST_ITEMS, MAX_TEXT_CHARS, IntakeState, apply_updates
from app.providers.fakes import FakeLLM
from app.providers.llm_router import LLMRouter
from app.routes.auth import make_staff_pin_guard


def test_pin_guard_rejects_non_ascii_pin_with_401_not_500() -> None:
    verify = make_staff_pin_guard(Settings(_env_file=None, staff_pin="123456"))
    with pytest.raises(HTTPException) as exc:
        verify("é")
    assert exc.value.status_code == 401


async def test_ffmpeg_that_hangs_times_out_as_audio_error(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    slow = tmp_path / "slow-ffmpeg"
    slow.write_text("#!/bin/sh\nsleep 5\n")
    slow.chmod(0o755)
    monkeypatch.setattr(convert, "_ffmpeg_path", lambda: str(slow))
    monkeypatch.setattr(convert, "FFMPEG_TIMEOUT_S", 0.2)
    with pytest.raises(AudioError, match="timed out"):
        await to_wav16k(b"RIFFxxxx", "audio/wav")


async def test_corrupt_audio_error_does_not_echo_ffmpeg_stderr() -> None:
    with pytest.raises(AudioError) as exc:
        await to_wav16k(b"not audio at all", "audio/wav")
    assert str(exc.value) == "Corrupt or unreadable audio"


def test_medication_strings_are_normalised_and_junk_dropped() -> None:
    state = IntakeState(phase="INTAKE", current_slot="medications")
    apply_updates(state, {"medications": ["Dolo 650", {"name": "Metformin", "missed": True}, 5, {"x": 1}]})
    assert state.filled["medications"] == [
        {"name": "Dolo 650", "missed": None},
        {"name": "Metformin", "missed": True},
    ]


def test_list_slots_are_capped_in_length_and_size() -> None:
    state = IntakeState(phase="INTAKE", current_slot="allergies")
    apply_updates(state, {"allergies_en": ["x" * 500] * 30})
    assert len(state.filled["allergies_en"]) == MAX_LIST_ITEMS
    assert all(len(a) == MAX_TEXT_CHARS for a in state.filled["allergies_en"])


def test_long_name_is_truncated() -> None:
    state = IntakeState(phase="INTAKE", current_slot="name_age")
    apply_updates(state, {"name": "A" * 1000, "age": 40})
    assert len(state.filled["name"]) == MAX_TEXT_CHARS


def _readback_state() -> IntakeState:
    return IntakeState(
        filled={"name": "முருகன்", "age": 64, "chief_complaint_en": "fever", "duration_days": 2},
        reply_lang="ta",
    )


async def test_readback_that_adds_a_disease_or_dose_falls_back_to_template() -> None:
    injected = "முருகன், உங்களுக்கு dengue இருக்கு, paracetamol 500 சாப்பிடுங்க. சரியா?"
    llm = FakeLLM(result={"readback": injected})
    text = await write_readback_ta(LLMRouter(primary=llm, fallback=None), _readback_state())
    assert "dengue" not in text and "500" not in text
    assert text.startswith("நான் குறிச்சுக்கிட்டது")


async def test_grounded_readback_is_spoken_as_written() -> None:
    grounded = "முருகன், 64 வயசு, 2 நாளா fever இருக்கு. சரியா?"
    llm = FakeLLM(result={"readback": grounded})
    text = await write_readback_ta(LLMRouter(primary=llm, fallback=None), _readback_state())
    assert text == grounded
