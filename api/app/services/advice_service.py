from __future__ import annotations

import re
import secrets
from uuid import UUID

from pydantic import BaseModel, ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.services.advice_checks import negation_issues, unit_issues
from app.audio.convert import to_wav16k
from app.config import Settings
from app.db.models import Encounter
from app.domain.domain_terms import KEYTERMS
from app.domain.prompts import ADVICE_SYSTEM_PROMPT
from app.providers.base import ProviderError, Providers
from app.providers.llm_router import LLMRouter
from app.services.tts_cache import speak_cached
from app.services.usage import record_usage

NUMBER_RE = re.compile(r"\b\d+(?:\.\d+)?\b")
WORD_RE = re.compile(r"\b[A-Za-z][A-Za-z0-9-]{3,}\b")

FREQ_WORD_NUMBERS = {"once": "1", "twice": "2", "thrice": "3"}
COMMON_NON_DRUG_WORDS = {
    "take", "after", "before", "food", "meal", "meals", "days", "daily", "morning",
    "night", "evening", "water", "warm", "tablet", "tablets", "capsule", "capsules",
    "syrup", "drops", "once", "twice", "thrice", "times", "avoid", "rest", "drink",
    "please", "return", "come", "back", "clinic", "hospital", "doctor", "hours",
    "hour", "week", "weeks", "fever", "pain", "cough", "cold", "headache", "with",
    "without", "empty", "stomach", "continue", "stop", "regular", "normal", "plenty",
    "fluids", "check", "again", "next", "visit", "immediately", "emergency", "salt",
    "sugar", "spicy", "oily", "sleep", "well", "your", "this", "that", "from", "into",
    "every", "each", "both", "half", "full", "dose", "doses", "medicine", "medicines",
}


class AdviceSafetyError(Exception):
    """Raised when Tamil advice drops or invents drug names or numbers."""


class AdviceNotFoundError(Exception):
    """Raised when an encounter or advice code does not exist."""


class AdviceDraftLLM(BaseModel):
    advice_ta: str
    back_translation_en: str


class AdviceDraftResponse(BaseModel):
    advice_en: str
    advice_ta: str
    back_translation_en: str
    safety_issues: list[str]
    can_send: bool


class AdviceSendResponse(BaseModel):
    advice_code: str
    url: str


class PublicAdviceResponse(BaseModel):
    advice_ta: str
    audio_id: str | None


def _extract_numbers(text: str) -> set[str]:
    return {m.group(0) for m in NUMBER_RE.finditer(text)}


def _allowed_source_numbers(advice_en: str) -> set[str]:
    nums = _extract_numbers(advice_en)
    lower = advice_en.lower()
    for word, digit in FREQ_WORD_NUMBERS.items():
        if re.search(rf"\b{word}\b", lower):
            nums.add(digit)
    return nums


def _extract_drug_tokens(text: str) -> set[str]:
    tokens: set[str] = set()
    for match in WORD_RE.finditer(text):
        word = match.group(0)
        low = word.lower()
        if low in COMMON_NON_DRUG_WORDS:
            continue
        if word[0].isupper() or low in {k.lower() for k in KEYTERMS}:
            tokens.add(low)
    return tokens


def _tamil_issues(
    advice_en: str, advice_ta: str, allowed_nums: set[str], src_drugs: set[str]
) -> list[str]:
    issues: list[str] = []
    src_nums = _extract_numbers(advice_en)
    ta_nums = _extract_numbers(advice_ta)

    missing_nums = sorted(src_nums - ta_nums)
    if missing_nums:
        issues.append(f"Missing numbers in Tamil advice: {', '.join(missing_nums)}")

    extra_ta_nums = sorted(ta_nums - allowed_nums)
    if extra_ta_nums:
        issues.append(f"Unrequested numbers added in Tamil advice: {', '.join(extra_ta_nums)}")

    ta_lower = advice_ta.lower()
    missing_drugs = sorted(d for d in src_drugs if d not in ta_lower)
    if missing_drugs:
        issues.append(f"Missing drug names in Tamil advice: {', '.join(missing_drugs)}")

    extra_ta_drugs = sorted(_extract_drug_tokens(advice_ta) - src_drugs)
    if extra_ta_drugs:
        issues.append(f"Unrequested drug names added in Tamil advice: {', '.join(extra_ta_drugs)}")
    return issues


def _back_translation_issues(
    back_translation_en: str, allowed_nums: set[str], src_drugs: set[str]
) -> list[str]:
    issues: list[str] = []
    extra_bt_nums = sorted(_extract_numbers(back_translation_en) - allowed_nums)
    if extra_bt_nums:
        issues.append(f"Unrequested numbers in back-translation: {', '.join(extra_bt_nums)}")
    extra_bt_drugs = sorted(_extract_drug_tokens(back_translation_en) - src_drugs)
    if extra_bt_drugs:
        issues.append(f"Unrequested drug names in back-translation: {', '.join(extra_bt_drugs)}")
    return issues


def verify_advice_fidelity(
    advice_en: str,
    advice_ta: str,
    back_translation_en: str | None = None,
) -> list[str]:
    """Check that all drug names and numbers survive unchanged and none are invented."""
    allowed_nums = _allowed_source_numbers(advice_en)
    src_drugs = _extract_drug_tokens(advice_en)
    issues = [
        *_tamil_issues(advice_en, advice_ta, allowed_nums, src_drugs),
        *unit_issues(advice_en, advice_ta),
        *negation_issues(advice_en, advice_ta),
    ]
    if back_translation_en:
        issues = [*issues, *_back_translation_issues(back_translation_en, allowed_nums, src_drugs)]
    return issues


def _strip_em_dash(text: str) -> str:
    return text.replace("\u2014", " ").strip()


def _parse_encounter_id(encounter_id: str) -> UUID:
    try:
        return UUID(encounter_id)
    except ValueError as exc:
        raise AdviceNotFoundError("Encounter not found") from exc


class AdviceService:
    def __init__(
        self,
        settings: Settings,
        session_factory: sessionmaker[Session],
        providers: Providers,
    ) -> None:
        self._settings = settings
        self._session_factory = session_factory
        self._providers = providers

    def _router(self, db: Session, encounter_id: UUID) -> LLMRouter:
        base: LLMRouter = self._providers.llm

        def on_attempt(provider: str, model: str, ok: bool, ms: int) -> None:
            record_usage(
                db,
                provider=provider,
                op="llm",
                model=model,
                ok=ok,
                ms=ms,
                units=1,
                encounter_id=encounter_id,
            )

        return LLMRouter(primary=base.primary, fallback=base.fallback, on_attempt=on_attempt)

    async def _dictation_text(
        self, db: Session, encounter_id: UUID, audio: bytes, mime: str
    ) -> str:
        """Transcribe the doctor's dictated advice and log the STT call."""
        wav16k = await to_wav16k(audio, mime=mime)
        stt_res = await self._providers.stt.transcribe(wav16k, KEYTERMS)
        record_usage(
            db,
            provider=self._providers.stt.provider_name,
            op="stt",
            model=self._providers.stt.model_name,
            ok=True,
            ms=stt_res.ms,
            units=len(wav16k),
            encounter_id=encounter_id,
        )
        return stt_res.transcript.strip()

    async def _translate(
        self, db: Session, encounter_id: UUID, text_en: str
    ) -> tuple[str, str]:
        """Ask the LLM for Tamil advice and an English back-translation."""
        router = self._router(db, encounter_id)
        raw, _, _ = await router.json(
            ADVICE_SYSTEM_PROMPT,
            f"Doctor advice (English): {text_en}",
            AdviceDraftLLM,
        )
        try:
            parsed = AdviceDraftLLM.model_validate(raw)
        except ValidationError as exc:
            raise ProviderError(f"Invalid advice draft JSON: {exc}") from exc
        return _strip_em_dash(parsed.advice_ta), _strip_em_dash(parsed.back_translation_en)

    async def draft(
        self,
        encounter_id: str,
        advice_en: str | None = None,
        audio: bytes | None = None,
        mime: str = "audio/wav",
    ) -> AdviceDraftResponse:
        uid = _parse_encounter_id(encounter_id)
        text_en = (advice_en or "").strip()
        with self._session_factory() as db:
            enc = db.get(Encounter, uid)
            if enc is None:
                raise AdviceNotFoundError("Encounter not found")
            if not text_en and audio is not None:
                text_en = await self._dictation_text(db, enc.id, audio, mime)
            if not text_en:
                raise ValueError("Advice text or audio dictation is required")

            advice_ta, back_en = await self._translate(db, enc.id, text_en)
            issues = verify_advice_fidelity(text_en, advice_ta, back_en)
            # Only the draft source is stored. advice_ta is the SENT text the patient page shows.
            enc.advice_en = text_en
            db.commit()
            return AdviceDraftResponse(
                advice_en=text_en,
                advice_ta=advice_ta,
                back_translation_en=back_en,
                safety_issues=issues,
                can_send=len(issues) == 0,
            )

    async def send(self, encounter_id: str, advice_ta: str) -> AdviceSendResponse:
        uid = _parse_encounter_id(encounter_id)
        cleaned_ta = _strip_em_dash(advice_ta)
        if not cleaned_ta:
            raise AdviceSafetyError("Tamil advice cannot be empty")

        with self._session_factory() as db:
            enc = db.get(Encounter, uid)
            if enc is None:
                raise AdviceNotFoundError("Encounter not found")

            if not enc.advice_en:
                raise AdviceSafetyError("Draft the advice first so it can be checked before sending")
            issues = verify_advice_fidelity(enc.advice_en, cleaned_ta)
            if issues:
                raise AdviceSafetyError("; ".join(issues))

            _, audio_id, _ = await speak_cached(
                db,
                self._providers.tts,
                cleaned_ta,
                "ta",
                self._settings.sarvam_tts_speaker_ta,
                encounter_id=enc.id,
            )
            code = enc.advice_code or secrets.token_urlsafe(9)
            enc.advice_ta = cleaned_ta
            enc.advice_code = code
            enc.advice_audio_id = audio_id
            enc.status = "ADVICE_SENT"
            db.commit()

            base = self._settings.public_base_url.rstrip("/")
            return AdviceSendResponse(advice_code=code, url=f"{base}/a/{code}")

    def get_public_advice(self, code: str) -> PublicAdviceResponse:
        with self._session_factory() as db:
            enc = db.scalar(select(Encounter).where(Encounter.advice_code == code))
            if enc is None or not enc.advice_ta:
                raise AdviceNotFoundError("Advice link not found")
            return PublicAdviceResponse(
                advice_ta=enc.advice_ta,
                audio_id=str(enc.advice_audio_id) if enc.advice_audio_id else None,
            )
