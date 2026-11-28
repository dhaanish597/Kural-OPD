"""Seeded demo encounters must not reuse a token number already given out today."""

from __future__ import annotations

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT))

from app.db.models import Encounter, utcnow
from app.db.session import make_session_factory
from tests.db_helpers import fresh_test_engine


def test_seed_continues_after_existing_tokens_today() -> None:
    from scripts.seed_demo import seed_database

    factory = make_session_factory(fresh_test_engine())
    with factory() as db:
        now = utcnow()
        db.add(Encounter(status="AWAITING_DOCTOR", token_no=1, channel="web", reply_lang="ta",
                         state={"phase": "DONE", "filled": {"name": "Real intake"}},
                         red_flags=[], quotes=[], created_at=now, updated_at=now))
        db.commit()

    assert seed_database(factory, seed_demo=1) == 3

    with factory() as db:
        tokens = sorted(t for (t,) in db.query(Encounter.token_no).all() if t is not None)
    assert tokens == [1, 2, 3]
