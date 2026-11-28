"""Test database selection: in-memory SQLite by default, real Postgres when asked.

Run the suite against Postgres 16 with:
    KURAL_TEST_DATABASE_URL=postgresql+psycopg://kural:kural@localhost:55432/kural pytest -q
"""

from __future__ import annotations

import os

from sqlalchemy import Engine

from app.db.models import Base
from app.db.session import create_db_engine, init_db

TEST_DB_ENV = "KURAL_TEST_DATABASE_URL"
SQLITE_MEMORY_URL = "sqlite:///:memory:"

_previous: list[Engine] = []


def _dispose_previous() -> None:
    """Close engines from earlier tests so drop_all never waits on their connections."""
    while _previous:
        _previous.pop().dispose()


def fresh_test_engine() -> Engine:
    """Return an engine with an empty schema. Postgres tables are dropped and recreated."""
    url = os.environ.get(TEST_DB_ENV) or SQLITE_MEMORY_URL
    engine = create_db_engine(url)
    if not url.startswith("sqlite"):
        _dispose_previous()
        Base.metadata.drop_all(bind=engine)
        _previous.append(engine)
    init_db(engine)
    return engine
