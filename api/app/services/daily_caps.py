"""Daily spend guards for the public demo: new sessions and paid provider calls per IST day."""

from __future__ import annotations

from collections.abc import Callable

from sqlalchemy.orm import Session

from app.config import Settings
from app.db.repo import EncounterRepo

SESSION_LIMIT_DETAIL = "Daily demo session limit reached. Please try again tomorrow (IST)."
PROVIDER_LIMIT_DETAIL = "Daily demo usage limit reached. Please try again tomorrow (IST)."


class DailyLimitError(Exception):
    """Raised when a daily demo cap is reached; routes map it to HTTP 429."""


class DailyCaps:
    def __init__(self, settings: Settings, session_factory: Callable[[], Session]) -> None:
        self._settings = settings
        self._session_factory = session_factory

    def check_sessions(self) -> None:
        with self._session_factory() as db:
            used = EncounterRepo(db).count_encounters_for_ist_day()
        if used >= self._settings.daily_session_limit:
            raise DailyLimitError(SESSION_LIMIT_DETAIL)

    def check_provider_calls(self) -> None:
        with self._session_factory() as db:
            used = EncounterRepo(db).count_usage_events_for_ist_day()
        if used >= self._settings.daily_provider_call_limit:
            raise DailyLimitError(PROVIDER_LIMIT_DETAIL)
