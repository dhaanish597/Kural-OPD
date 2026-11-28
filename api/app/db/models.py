from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
from uuid import UUID, uuid4

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, LargeBinary, String, Text, Uuid
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Base(DeclarativeBase):
    pass


class AudioBlob(Base):
    __tablename__ = "audio_blobs"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    mime: Mapped[str] = mapped_column(String(64), nullable=False)
    bytes: Mapped[bytes] = mapped_column(LargeBinary, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class Encounter(Base):
    __tablename__ = "encounters"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    token_no: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[str] = mapped_column(String(32), default="IN_PROGRESS", nullable=False)
    channel: Mapped[str] = mapped_column(String(16), default="web", nullable=False)
    reply_lang: Mapped[str] = mapped_column(String(8), default="ta", nullable=False)
    consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    state: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    red_flags: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    alert_dismissed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    summary_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    quotes: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    advice_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    advice_ta: Mapped[str | None] = mapped_column(Text, nullable=True)
    advice_code: Mapped[str | None] = mapped_column(String(16), unique=True, nullable=True)
    advice_audio_id: Mapped[UUID | None] = mapped_column(
        Uuid, ForeignKey("audio_blobs.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class Turn(Base):
    __tablename__ = "turns"

    id: Mapped[UUID] = mapped_column(Uuid, primary_key=True, default=uuid4)
    encounter_id: Mapped[UUID] = mapped_column(
        Uuid, ForeignKey("encounters.id"), nullable=False, index=True
    )
    idx: Mapped[int] = mapped_column(Integer, nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    lang: Mapped[str | None] = mapped_column(String(16), nullable=True)
    audio_id: Mapped[UUID | None] = mapped_column(
        Uuid, ForeignKey("audio_blobs.id"), nullable=True
    )
    latency_ms: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )


class TtsCache(Base):
    __tablename__ = "tts_cache"

    text_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    lang: Mapped[str] = mapped_column(String(8), nullable=False)
    speaker: Mapped[str] = mapped_column(String(64), nullable=False)
    audio_id: Mapped[UUID] = mapped_column(Uuid, ForeignKey("audio_blobs.id"), nullable=False)


class UsageEvent(Base):
    __tablename__ = "usage_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    provider: Mapped[str] = mapped_column(String(32), nullable=False)
    op: Mapped[str] = mapped_column(String(16), nullable=False)
    model: Mapped[str] = mapped_column(String(64), nullable=False)
    ok: Mapped[bool] = mapped_column(Boolean, nullable=False)
    ms: Mapped[int] = mapped_column(Integer, nullable=False)
    units: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    encounter_id: Mapped[UUID | None] = mapped_column(
        Uuid, ForeignKey("encounters.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
