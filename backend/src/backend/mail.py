import logging
from html import escape
from pathlib import Path

import httpx

from .config import settings

log = logging.getLogger(__name__)

# the designed versions, one per language (users.language: "en" or "pt-BR"); `text` below is the plain one for
# clients that don't show HTML. A language we don't have falls back to English.
EMAILS = Path(__file__).parent / "emails"
LANGUAGES = ("en", "pt-BR")
RESET_HTML = {lang: (EMAILS / f"password_reset{'' if lang == 'en' else '.' + lang}.html").read_text() for lang in LANGUAGES}
VERIFY_HTML = {lang: (EMAILS / f"verify_email{'' if lang == 'en' else '.' + lang}.html").read_text() for lang in LANGUAGES}

RESET = {
    "en": (
        "Reset your Rayume password",
        "Someone asked to reset the password of your Rayume account.\n\n"
        "Choose a new one here (the link works for 30 minutes, once):\n{link}\n\n"
        "If it wasn't you, ignore this email. Your password stays as it is.",
    ),
    "pt-BR": (
        "Redefina sua senha do Rayume",
        "Alguém pediu para redefinir a senha da sua conta no Rayume.\n\n"
        "Escolha uma nova aqui (o link funciona uma vez, por 30 minutos):\n{link}\n\n"
        "Se não foi você, ignore este email. Sua senha continua a mesma.",
    ),
}
VERIFY = {
    "en": (
        "Confirm your Rayume email",
        "Confirm this is your email to finish setting up your Rayume account.\n\n"
        "Confirm it here (the link works for 24 hours):\n{link}\n\n"
        "If you didn't sign up for Rayume, ignore this email.",
    ),
    "pt-BR": (
        "Confirme seu email do Rayume",
        "Confirme que este é o seu email para terminar de criar sua conta no Rayume.\n\n"
        "Confirme aqui (o link funciona por 24 horas):\n{link}\n\n"
        "Se você não criou uma conta no Rayume, ignore este email.",
    ),
}


def _lang(language: str | None) -> str:
    return language if language in LANGUAGES else "en"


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


def send_password_reset(to: str, link: str, idempotency_key: str, language: str | None = "en") -> None:
    lang = _lang(language)
    subject, text = RESET[lang]
    send(to, subject, RESET_HTML[lang], text.format(link=link), link, idempotency_key)


def send_email_verification(to: str, link: str, idempotency_key: str, language: str | None = "en") -> None:
    lang = _lang(language)
    subject, text = VERIFY[lang]
    send(to, subject, VERIFY_HTML[lang], text.format(link=link), link, idempotency_key)


def frontend_page(path: str, language: str | None) -> str:
    """The site's address of a public page in a language: /reset-password, or /pt-br/reset-password."""
    return f"{settings.frontend_url}{'/pt-br' if _lang(language) == 'pt-BR' else ''}{path}"
