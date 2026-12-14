import logging
from html import escape
from pathlib import Path

import httpx

from .config import settings

log = logging.getLogger(__name__)

# the designed versions; `text` below is the plain one for clients that don't show HTML
EMAILS = Path(__file__).parent / "emails"
RESET_HTML = (EMAILS / "password_reset.html").read_text()
VERIFY_HTML = (EMAILS / "verify_email.html").read_text()


def send(to: str, subject: str, html: str, text: str, link: str, idempotency_key: str) -> None:
    """Email `link` through Resend. Runs as a background task, so it logs a failure instead of raising."""
    if not settings.resend_api_key:
        # the link only on a local run: anywhere else it's a live token in the host's logs
        if settings.frontend_url.startswith(("http://localhost", "http://127.0.0.1")):
            log.warning("RESEND_API_KEY is unset, so the link goes here: %s", link)
        else:
            log.error("RESEND_API_KEY is unset: %r email not sent", subject)
        return
    try:
        res = httpx.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {settings.resend_api_key}", "Idempotency-Key": idempotency_key},
            json={
                "from": settings.email_from,
                "to": [to],
                "subject": subject,
                "html": html.replace("{{link}}", escape(link)),
                "text": text,
            },
            timeout=10,
        )
        res.raise_for_status()
    except httpx.HTTPError as exc:
        # shortcut: no retry; the person can ask for another link. Add backoff on 429/5xx if this shows in logs.
        log.error("%r email failed: %s", subject, exc)


def send_password_reset(to: str, link: str, idempotency_key: str) -> None:
    text = (
        "Someone asked to reset the password of your Rayume account.\n\n"
        f"Choose a new one here (the link works for 30 minutes, once):\n{link}\n\n"
        "If it wasn't you, ignore this email. Your password stays as it is."
    )
    send(to, "Reset your Rayume password", RESET_HTML, text, link, idempotency_key)


def send_email_verification(to: str, link: str, idempotency_key: str) -> None:
    text = (
        "Confirm this is your email to finish setting up your Rayume account.\n\n"
        f"Confirm it here (the link works for 24 hours):\n{link}\n\n"
        "If you didn't sign up for Rayume, ignore this email."
    )
    send(to, "Confirm your Rayume email", VERIFY_HTML, text, link, idempotency_key)
