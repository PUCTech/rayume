import os

# Settings require a JWT secret; tests shouldn't depend on one being in backend/.env
os.environ.setdefault("JWT_SECRET", "test-secret-" + "x" * 32)
# Same for the signed-URL key (required setting, see config.py)
os.environ.setdefault("FILE_URL_SECRET", "test-file-url-secret-" + "y" * 32)
# Never the real bucket: an R2_BUCKET in backend/.env would send test files to production storage.
# Env vars beat .env, so this wins; the R2 tests build their own stubbed client.
os.environ["R2_BUCKET"] = ""
# Same for Resend: tests never send real email
os.environ["RESEND_API_KEY"] = ""
# Same for the LaTeX worker: it is production's
os.environ["RENDER_WORKER_URL"] = ""
# Same for Stripe. The plan tests set their own keys, and no test reaches the network
os.environ["STRIPE_SECRET_KEY"] = os.environ["STRIPE_WEBHOOK_SECRET"] = ""

import pytest
from sqlalchemy import select

from backend.models import AiCall


@pytest.fixture
def fake_ai(monkeypatch):
    """Stands in for ai.generate_json: set `.return_value.text` (the model's JSON) and `.tokens` (input), or `.side_effect` to
    fail like the network. `call_args.kwargs` are what generate_json got (system, contents, schema, max_tokens)."""
    from unittest.mock import MagicMock

    from backend import ai
    call = MagicMock(tokens=1)
    monkeypatch.setattr(ai, "generate_json", lambda **kw: (call(**kw).text, ai.Usage(call.tokens, 1, None, "zz")))
    return call


DECISION = {"score": {"type": "score", "score": 3.0}, "stack": {"noul": 0.9}, "level": {"noul": 0.8},
            "education": {"noul": 0.2}, "seniority": {"choice": "intern"}}


def decision(*, questions, **_):
    """DECISION, plus a yes to each skill question (k0, k1, ...) of job_fit.shows."""
    return DECISION | {k: {"noul": 0.9} for k in questions if k not in DECISION}


@pytest.fixture(autouse=True)
def fake_decide(monkeypatch):
    """No test reaches OpenRouter's Decisions API: ai.decide answers a 75 fit with every skill shown. Set `.side_effect` to fail
    it; `call_args.kwargs` has the state and questions sent."""
    from unittest.mock import MagicMock

    from backend import ai
    call = MagicMock(side_effect=decision)
    monkeypatch.setattr(ai, "decide", lambda **kw: (call(**kw), ai.Usage(1, 0, None, "zz")))
    return call


def asks(*labels, **over):
    """What the keyword call answers for a posting asking for these: tools whose names are the label's, unless `over`."""
    import json
    return json.dumps({"skills": [{"label": x, "key": x.lower().replace(" ", "-"), "kind": "tool", "en": x, "pt": x} | over for x in labels]})


def calls(db, user, *purposes):
    """The user's ai_calls rows, oldest first."""
    where = [AiCall.purpose.in_(purposes)] if purposes else []
    return db.scalars(select(AiCall).where(AiCall.user_id == user.id, *where).order_by(AiCall.started_at)).all()
