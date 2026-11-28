from __future__ import annotations

import hmac
from collections.abc import Callable

from fastapi import Header, HTTPException

from app.config import Settings


def make_staff_pin_guard(settings: Settings) -> Callable[[str | None], None]:
    """Return a FastAPI dependency enforcing X-Staff-Pin when STAFF_PIN is configured."""

    def verify_pin(x_staff_pin: str | None = Header(default=None, alias="X-Staff-Pin")) -> None:
        if not settings.staff_pin:
            return
        # Compare bytes: compare_digest raises TypeError on non-ASCII str, which became a 500.
        given = (x_staff_pin or "").encode("utf-8")
        if not given or not hmac.compare_digest(given, settings.staff_pin.encode("utf-8")):
            raise HTTPException(status_code=401, detail="Invalid or missing staff PIN")

    return verify_pin
