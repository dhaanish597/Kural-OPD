from __future__ import annotations

from collections.abc import Callable

from fastapi import FastAPI

from app.config import Settings
from app.routes.system import check_db, create_system_router


def create_app(
    settings: Settings | None = None,
    check_db_fn: Callable[[str], bool] = check_db,
) -> FastAPI:
    """Create and configure the Kural OPD FastAPI application."""
    resolved = settings if settings is not None else Settings()
    app = FastAPI(title="Kural OPD API", version="0.1.0")
    app.state.settings = resolved
    app.include_router(create_system_router(resolved, check_db_fn=check_db_fn))
    return app


app = create_app()
