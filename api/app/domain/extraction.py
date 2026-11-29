from __future__ import annotations

import json
import re
from typing import Any, Literal

from pydantic import BaseModel, Field, ValidationError

from app.domain.prompts import (
    EXTRACTION_SYSTEM_PROMPT,
    READBACK_SYSTEM_PROMPT,
    SUMMARY_SYSTEM_PROMPT,
)
from app.domain.slots import IntakeState
from app.domain.templates import say
from app.providers.base import ProviderError
from app.providers.llm_router import LLMRouter


class ExtractionResult(BaseModel):
    updates: dict[str, Any]
    gloss_en: str
    quote_ta: str | None = None
    is_medical_question: bool
    consent: Literal["yes", "no", "unclear"] | None = None
    confirm: Literal["yes", "no", "unclear"] | None = None
    detected_language: Literal["ta", "en", "mixed", "other"]


class ReadbackSchema(BaseModel):
    readback: str


class SummarySchema(BaseModel):
    summary_en: str
    quotes: list[dict[str, str]] = Field(default_factory=list)


def _strip_null_updates(raw: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(raw, dict):
        return raw
    updates = raw.get("updates")
    if isinstance(updates, dict):
        cleaned = {k: v for k, v in updates.items() if v is not None}
        return {**raw, "updates": cleaned}
    return raw


# Lowercase or Tamil next to digits only, so capitalised codes like "COVID19" and "H1N1" stay whole.
_GLUED = re.compile(r"(?<=[a-z\u0B80-\u0BFF])(?=\d)|(?<=\d)(?=[a-z\u0B80-\u0BFF])")


def llm_transcript(transcript: str) -> str:
    """Split letters glued to digits by STT ("Danish19" -> "Danish 19") before extraction."""
    return _GLUED.sub(" ", transcript)


async def extract(
    llm: LLMRouter, transcript: str, state: IntakeState
) -> ExtractionResult:
    """Extract structured intake fields from transcript with one validation-repair retry."""
    user_prompt = (
        f"Phase: {state.phase}\n"
        f"Current slot: {state.current_slot}\n"
        f"Already filled keys: {sorted(state.filled.keys())}\n"
        f"Transcript: {llm_transcript(transcript)}"
    )
    raw, _, _ = await llm.json(EXTRACTION_SYSTEM_PROMPT, user_prompt, ExtractionResult)
    try:
        return ExtractionResult.model_validate(_strip_null_updates(raw))
    except ValidationError as first_err:
        repair_prompt = (
            f"{user_prompt}\n\n"
            f"Previous JSON failed validation: {first_err}\n"
            f"Previous output: {json.dumps(raw, ensure_ascii=False)}\n"
            "Return corrected JSON matching the exact schema and field types."
        )
        raw2, _, _ = await llm.json(EXTRACTION_SYSTEM_PROMPT, repair_prompt, ExtractionResult)
        try:
            return ExtractionResult.model_validate(_strip_null_updates(raw2))
        except ValidationError as second_err:
            raise ProviderError(
                f"Extraction validation failed after repair: {second_err}"
            ) from second_err


NOTED_PREFIX: dict[str, str] = {"ta": "நான் குறிச்சுக்கிட்டது", "en": "I noted"}


def template_readback(state: IntakeState) -> str:
    f = state.filled
    suffix = say("READBACK_SUFFIX", state.reply_lang)
    complaint = f.get("chief_complaint_ta") or f.get("chief_complaint_en") or ""
    days = f.get("duration_days")
    if state.reply_lang == "en":
        parts = [p for p in [f.get("name"), complaint, f"for {days:g} days" if days else ""] if p]
        body = ", ".join(str(p) for p in parts) if parts else "Your details are noted"
        return f"{NOTED_PREFIX['en']}: {body}. {suffix}"
    parts = [p for p in [f.get("name"), complaint, f"{days:g} நாளா" if days else ""] if p]
    body = ", ".join(str(p) for p in parts) if parts else "உங்க விவரங்கள் குறிச்சுக்கிட்டேன்"
    return f"{NOTED_PREFIX['ta']}: {body}. {suffix}"


_DIGITS = re.compile(r"\d+")
_LATIN_WORD = re.compile(r"[A-Za-z]{3,}")


def _is_grounded(text: str, filled: dict[str, Any]) -> bool:
    """True when every number and English word in the read-back already appears in the slots.

    Slot values are patient speech, so an LLM that follows an instruction hidden in them
    could otherwise speak a disease name or a dose. Tamil connective words are allowed.
    """
    source = json.dumps(filled, ensure_ascii=False).lower()
    numbers_ok = all(n in _DIGITS.findall(source) for n in _DIGITS.findall(text))
    words_ok = all(w.lower() in source for w in _LATIN_WORD.findall(text))
    return numbers_ok and words_ok


async def write_readback_ta(llm: LLMRouter, state: IntakeState) -> str:
    """Generate a single spoken readback sentence with a deterministic template fallback."""
    suffix = say("READBACK_SUFFIX", state.reply_lang)
    user_prompt = (
        f"lang={state.reply_lang}\n"
        f"slots={json.dumps(state.filled, ensure_ascii=False)}"
    )
    try:
        raw, _, _ = await llm.json(READBACK_SYSTEM_PROMPT, user_prompt, ReadbackSchema)
        parsed = ReadbackSchema.model_validate(raw)
        text = parsed.readback.replace("\u2014", " ").strip()
        if text and len(text.split()) <= 50 and _is_grounded(text, state.filled):
            return text if text.endswith(suffix) else f"{text} {suffix}"
    except (ProviderError, ValidationError):
        pass
    return template_readback(state)


def _fallback_summary(state: IntakeState) -> tuple[str, list[dict[str, str]]]:
    f = state.filled
    name = f.get("name", "Patient")
    age = f"{f['age']}y" if "age" in f else "age unknown"
    cc = f.get("chief_complaint_en", "unspecified complaint")
    dur = f" for {f['duration_days']:g} days" if "duration_days" in f else ""
    summary = f"{name} ({age}) presents with {cc}{dur}."
    return summary, []


async def write_summary_en(
    llm: LLMRouter, state: IntakeState, turns: list[dict[str, Any]]
) -> tuple[str, list[dict[str, str]]]:
    """Generate an English doctor summary and Tamil quotes with deterministic fallback."""
    user_prompt = (
        f"slots={json.dumps(state.filled, ensure_ascii=False)}\n"
        f"turns={json.dumps(turns[-12:], ensure_ascii=False)}"
    )
    try:
        raw, _, _ = await llm.json(SUMMARY_SYSTEM_PROMPT, user_prompt, SummarySchema)
        parsed = SummarySchema.model_validate(raw)
        if parsed.summary_en.strip():
            return parsed.summary_en.strip(), parsed.quotes[:3]
    except (ProviderError, ValidationError):
        pass
    return _fallback_summary(state)
