import logging
from html import escape
from pathlib import Path

import httpx

from .config import settings

log = logging.getLogger(__name__)

# the designed version; `text` below is the plain one for clients that don't show HTML
RESET_HTML = (Path(__file__).parent / "emails" / "password_reset.html").read_text()


def send_password_reset(to: str, link: str, idempotency_key: str) -> None:
    """Email a reset link through Resend. Runs as a background task, so it logs a failure instead of raising."""
    if not settings.resend_api_key:
        # the link only on a local run: anywhere else it's a live token in the host's logs
        if settings.frontend_url.startswith(("http://localhost", "http://127.0.0.1")):
            log.warning("RESEND_API_KEY is unset, so the reset link goes here: %s", link)
        else:
            log.error("RESEND_API_KEY is unset: reset email not sent")
        return
    text = (
        "Someone asked to reset the password of your Rayume account.\n\n"
        f"Choose a new one here (the link works for 30 minutes, once):\n{link}\n\n"
        "If it wasn't you, ignore this email. Your password stays as it is."
    )
    try:
        res = httpx.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {settings.resend_api_key}", "Idempotency-Key": idempotency_key},
            json={
                "from": settings.email_from,
                "to": [to],
                "subject": "Reset your Rayume password",
                "html": RESET_HTML.replace("{{link}}", escape(link)),
                "text": text,
            },
            timeout=10,
        )
        res.raise_for_status()
    except httpx.HTTPError as exc:
        # shortcut: no retry; the person can ask for another link. Add backoff on 429/5xx if this shows in logs.
        log.error("password reset email failed: %s", exc)
