import time
from datetime import datetime

from sqlalchemy import DateTime, Text, create_engine, event, exc
from sqlalchemy.orm import DeclarativeBase, Session

from .config import settings

engine = create_engine(
    settings.database_url,
    pool_size=5,
    max_overflow=5,
    # newest first: busy periods reuse the warm connection (no ping) and extra ones go idle and get recycled
    pool_use_lifo=True,
)

# Ping a pooled connection only when it sat idle long enough to have been dropped (the pooler closes idle
# clients), instead of pool_pre_ping's SELECT 1 on every checkout: from a laptop the database is a ~70 ms round trip from
# the API, and a busy pool hands back connections used seconds ago. A failed ping makes the pool open a fresh one.
IDLE_PING_SECONDS = 30


@event.listens_for(engine, "connect")
@event.listens_for(engine, "checkin")
def _mark_idle(dbapi_conn, record):
    record.info["idle_since"] = time.monotonic()


@event.listens_for(engine, "checkout")
def _ping_if_idle(dbapi_conn, record, proxy):
    if time.monotonic() - record.info.get("idle_since", float("inf")) < IDLE_PING_SECONDS:
        return
    try:
        _ping(dbapi_conn)
    except Exception as e:
        raise exc.DisconnectionError() from e  # the pool discards it and checks out another (up to 3 tries)


def _ping(dbapi_conn):
    with dbapi_conn.cursor() as cur:
        cur.execute("SELECT 1")
    if not dbapi_conn.autocommit:
        dbapi_conn.rollback()


class Base(DeclarativeBase):
    # team convention: every str is `text`, every timestamp is `timestamptz`
    type_annotation_map = {str: Text, datetime: DateTime(timezone=True)}

def get_db():
    with Session(engine) as session:
        yield session
