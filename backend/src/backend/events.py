"""What people do in Rayume, for product analysis (docs/database/README.md, events). Never what they write.

This module is the whole list: a name or a field that isn't here can't be recorded. `record` adds the row to the
caller's transaction, so an action that fails leaves no event."""

import re
from datetime import datetime, time, timezone

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .models import AiCall, Base, Event, User

LANGUAGES = {"en", "pt-BR"}
STAGES = {"saved", "applied", "interviewing", "offer", "rejected", "withdrawn"}
HOST = re.compile(r"[a-z0-9.-]{1,100}")
ID = re.compile(r"[A-Za-z0-9_-]{1,100}")

# each event's fields, and what each may hold: one of a set, a type, or text in a shape no sentence fits
EVENTS: dict[str, dict[str, set | type | re.Pattern]] = {
    "account.created": {"method": {"email", "github", "google", "linkedin"}, "language": LANGUAGES, "came_from": HOST},
    "account.deleted": {},
    "onboarding.finished": {},
    "visit": {},  # once a day from each client
    "experience.added": {"how": {"form", "ai", "import"}, "count": int},
    "suggestion.shown": {"suggestion": ID},
    "suggestion.added": {"suggestion": ID, "edited": bool},
    "suggestion.undone": {"suggestion": ID},
    "job.saved": {},
    "job.stage_changed": {"from": STAGES, "to": STAGES},
    "resume.created": {"how": {"ai", "duplicate"}, "tailored": bool, "template": ID},
    "resume.downloaded": {},
}


def agreed(user: User) -> bool:
    """New accounts start on. One from before the policy said so stays off until its owner answers the notice."""
    return (user.preferences or {}).get("usage_events") is True


def fits(value: object, rule: set | type | re.Pattern) -> bool:
    if isinstance(rule, set):
        return value in rule
    if isinstance(rule, type):
        return type(value) is rule
    return isinstance(value, str) and rule.fullmatch(value) is not None


def record(db: Session, user: User, name: str, entity: Base | None = None, call: AiCall | None = None, **props) -> None:
    """Add an event, or nothing for an account that hasn't agreed. A field that is None is left out."""
    rules = EVENTS[name]
    props = {k: v for k, v in props.items() if v is not None}
    for key, value in props.items():
        if key not in rules or not fits(value, rules[key]):
            raise ValueError(f"{name} can't carry {key}")
    if not agreed(user):
        return
    db.add(Event(user_id=user.id, name=name, props=props, ai_call_id=call and call.id,
                 # who is asking: get_current_user, start_session, refresh_session and the MCP server say so on the session
                 session_id=db.info.get("session_id"), source=db.info.get("source", "web"),
                 entity_type=entity and entity.__tablename__, entity_id=entity and entity.id))


def visit(db: Session, user: User) -> None:
    """Once a day (UTC) from each client."""
    if not agreed(user):
        return
    today = datetime.combine(datetime.now(timezone.utc).date(), time.min, timezone.utc)
    seen = select(Event.id).where(Event.user_id == user.id, Event.created_at >= today, Event.name == "visit",
                                  Event.source == db.info.get("source", "web"))
    if db.scalar(seen.limit(1)) is None:
        record(db, user, "visit")


def forget(db: Session, user: User) -> None:
    db.execute(delete(Event).where(Event.user_id == user.id))
