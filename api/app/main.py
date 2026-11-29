from __future__ import annotations

from collections.abc import Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.config import Settings
from app.db.session import create_db_engine, init_db, make_session_factory
from app.providers.base import Providers, build_providers
from app.routes.advice import create_advice_router
from app.routes.sessions import create_sessions_router
from app.routes.staff import create_staff_router
from app.routes.system import check_db, create_system_router
from app.services.daily_caps import DailyCaps
from app.services.advice_service import AdviceService
from app.services.turn_service import TurnService


def create_app(
    settings: Settings | None = None,
    check_db_fn: Callable[[str], bool] = check_db,
    session_factory: sessionmaker[Session] | None = None,
    providers: Providers | None = None,
) -> FastAPI:
    """Create and configure the Kural OPD FastAPI application."""
    resolved = settings if settings is not None else Settings()
    engine = None
    if session_factory is None:
        engine = create_db_engine(resolved.database_url)
        session_factory = make_session_factory(engine)
    resolved_providers = providers if providers is not None else build_providers(resolved)
    turn_service = TurnService(resolved, session_factory, resolved_providers)
    advice_service = AdviceService(resolved, session_factory, resolved_providers)
    caps = DailyCaps(resolved, session_factory)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        if engine is not None:
            try:
                init_db(engine)
            except (SQLAlchemyError, OSError):
                pass
        yield
        if engine is not None:
            engine.dispose()

    app = FastAPI(title="Kural OPD API", version="0.1.0", lifespan=lifespan)
    app.state.settings = resolved
    app.state.turn_service = turn_service
    app.state.advice_service = advice_service
    app.include_router(
        create_system_router(resolved, check_db_fn=check_db_fn, session_factory=session_factory)
    )
    app.include_router(create_sessions_router(turn_service, caps))
    app.include_router(create_staff_router(resolved, session_factory))
    app.include_router(create_advice_router(resolved, advice_service, caps))
    return app


app = create_app()
