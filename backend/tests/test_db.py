"""The pool pings only connections idle long enough to have been dropped, and replaces a dead one. Needs Postgres."""

from sqlalchemy import create_engine, text

from backend import db as dbmod
from backend.db import engine


def test_only_an_idle_connection_is_pinged(monkeypatch):
    pings = []
    real = dbmod._ping
    monkeypatch.setattr(dbmod, "_ping", lambda conn: (pings.append(1), real(conn)))
    with engine.connect() as c:
        c.execute(text("SELECT 1"))
        record = c.connection._connection_record
    with engine.connect() as c:  # used a moment ago: no round trip before the query
        c.execute(text("SELECT 1"))
    assert pings == []
    record.info["idle_since"] = 0
    with engine.connect() as c:  # idle past IDLE_PING_SECONDS: pinged first
        c.execute(text("SELECT 1"))
    assert pings == [1]


def test_an_idle_connection_that_died_is_replaced():
    with engine.connect() as c:
        pid = c.execute(text("SELECT pg_backend_pid()")).scalar()
        record = c.connection._connection_record
    record.info["idle_since"] = 0  # back in the pool: pretend it sat idle for ages
    # the server drops it, as the pooler does with idle clients
    with create_engine(engine.url).connect() as killer:
        killer.execute(text("SELECT pg_terminate_backend(:pid)"), {"pid": pid})
        killer.commit()
    with engine.connect() as c:
        assert c.execute(text("SELECT pg_backend_pid()")).scalar() != pid
