from __future__ import annotations

import hmac

from fastapi import Header, HTTPException

from app.config import Settings


def make_staff_pin_guard(settings: Settings):
    """Return a FastAPI dependency enforcing X-Staff-Pin when STAFF_PIN is configured."""

    def verify_pin(x_staff_pin: str | None = Header(default=None, alias="X-Staff-Pin")) -> None:
        if not settings.staff_pin:
            return
        if not x_staff_pin or not hmac.compare_digest(x_staff_pin, settings.staff_pin):
            raise HTTPException(status_code=401, detail="Invalid or missing staff PIN")

    return verify_pin
