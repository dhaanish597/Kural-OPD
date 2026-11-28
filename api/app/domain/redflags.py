from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass

ZERO_WIDTH_RE = re.compile(r"[\u200b\u200c\u200d]")
WHITESPACE_RE = re.compile(r"\s+")

LEXICON: dict[str, list[str]] = {
    "chest_pain": [
        "நெஞ்சு வலி",
        "நெஞ்சுவலி",
        "நெஞ்சு வலிக்குது",
        "chest pain",
        "nenju vali",
        "nenju valikkudhu",
        "nenju valikuthu",
    ],
    "breathlessness": [
        "மூச்சு விட முடியல",
        "மூச்சு திணறல்",
        "மூச்சு வாங்குது",
        "breathless",
        "can't breathe",
        "cannot breathe",
        "shortness of breath",
        "moochu vida mudiyala",
    ],
    "stroke": [
        "வாய் கோணுது",
        "வாய் கோணல்",
        "ஒரு பக்கம் கை கால்",
        "கை கால் மரத்து",
        "பேச்சு குழறுது",
        "face drooping",
        "one side weakness",
        "slurred speech",
        "paralysis",
    ],
    "severe_bleeding": [
        "ரத்தம் நிக்கல",
        "ரத்தம் நிற்கவில்லை",
        "bleeding won't stop",
        "heavy bleeding",
        "ratham nikkala",
    ],
    "fainting": [
        "மயக்கம்",
        "மயங்கி விழுந்தேன்",
        "fainted",
        "unconscious",
        "mayakkam",
    ],
    "self_harm": [
        "சாகணும்",
        "தற்கொலை",
        "உயிரை விடணும்",
        "suicide",
        "kill myself",
        "end my life",
        "want to die",
    ],
}

PREGNANCY_BLEEDING_TERMS: tuple[str, ...] = ("ரத்தம்", "bleeding", "ratham")


@dataclass(frozen=True)
class RedFlagHit:
    category: str
    term: str


def normalize(text: str) -> str:
    """Normalize text for deterministic Tamil, Tanglish, and English substring matching."""
    cleaned = unicodedata.normalize("NFC", text).casefold()
    cleaned = ZERO_WIDTH_RE.sub("", cleaned)
    cleaned = "".join(
        " " if unicodedata.category(ch)[0] in {"P", "S"} else ch for ch in cleaned
    )
    return WHITESPACE_RE.sub(" ", cleaned).strip()


def detect(text: str, pregnant: bool | None = None) -> list[RedFlagHit]:
    """Scan text against the deterministic red-flag lexicon. Negations intentionally trigger."""
    norm_text = normalize(text)
    if not norm_text:
        return []
    hits: list[RedFlagHit] = []
    for category, terms in LEXICON.items():
        for term in terms:
            if normalize(term) in norm_text:
                hits.append(RedFlagHit(category=category, term=term))
                break
    if pregnant is True:
        for term in PREGNANCY_BLEEDING_TERMS:
            if normalize(term) in norm_text:
                hits.append(RedFlagHit(category="pregnancy_bleeding", term=term))
                break
    return hits
