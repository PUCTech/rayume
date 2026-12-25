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
SIGN_IN_HTML = {lang: (EMAILS / f"sign_in_code{'' if lang == 'en' else '.' + lang}.html").read_text() for lang in LANGUAGES}

RESET = {
    "en": (
        "Reset your Rayume password",
        "Enter this code on Rayume to choose a new password:\n\n{code}\n\n"
        "It expires in 15 minutes. A new password signs you out on all your devices.\n\n"
        "Didn't ask for this? Ignore this email. Your password won't change.",
    ),
    "pt-BR": (
        "Redefina sua senha do Rayume",
        "Digite este código no Rayume para escolher uma nova senha:\n\n{code}\n\n"
        "Ele expira em 15 minutos. Uma senha nova encerra a sessão em todos os seus dispositivos.\n\n"
        "Não foi você? Ignore este email. Sua senha não muda.",
    ),
}
SIGN_IN = {
    "en": (
        "Your Rayume sign-in code",
        "Enter this code on Rayume to finish signing in:\n\n{code}\n\n"
        "It expires in 15 minutes. Never give it to anyone: we don't ask for it by message or phone.\n\n"
        "Wasn't you? Someone knows your password. Change it at https://rayume.com/forgot-password",
    ),
    "pt-BR": (
        "Seu código para entrar no Rayume",
        "Digite este código no Rayume para terminar de entrar:\n\n{code}\n\n"
        "Ele expira em 15 minutos. Não passe o código para ninguém: nunca pedimos por mensagem ou telefone.\n\n"
        "Não foi você? Alguém sabe sua senha. Troque em https://rayume.com/forgot-password?lang=pt-br",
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


def send(to: str, subject: str, html: str, text: str, secret: str, idempotency_key: str) -> None:
    """Email `secret` (a link, or a reset code) through Resend; the HTML takes it as {{link}} or {{code}}. Runs as a
    background task, so it logs a failure instead of raising."""
    if not settings.resend_api_key:
        # only on a local run: anywhere else it's a live secret in the host's logs
        if settings.frontend_url.startswith(("http://localhost", "http://127.0.0.1")):
            log.warning("RESEND_API_KEY is unset, so %s's goes here: %s", to, secret)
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
                "html": html.replace("{{link}}", escape(secret)).replace("{{code}}", escape(secret)),
                "text": text,
            },
            timeout=10,
        )
        res.raise_for_status()
    except httpx.HTTPError as exc:
        # shortcut: no retry; the person can ask for another one. Add backoff on 429/5xx if this shows in logs.
        log.error("%r email failed: %s", subject, exc)


def send_password_reset(to: str, code: str, idempotency_key: str, language: str | None = "en") -> None:
    lang = _lang(language)
    subject, text = RESET[lang]
    send(to, subject, RESET_HTML[lang], text.format(code=code), code, idempotency_key)


def send_sign_in_code(to: str, code: str, idempotency_key: str, language: str | None = "en") -> None:
    lang = _lang(language)
    subject, text = SIGN_IN[lang]
    send(to, subject, SIGN_IN_HTML[lang], text.format(code=code), code, idempotency_key)


def send_email_verification(to: str, link: str, idempotency_key: str, language: str | None = "en") -> None:
    lang = _lang(language)
    subject, text = VERIFY[lang]
    send(to, subject, VERIFY_HTML[lang], text.format(link=link), link, idempotency_key)


def frontend_page(path: str, language: str | None) -> str:
    """The site's address of a page in a language: /reset-password, or /reset-password?lang=pt-br (before any #)."""
    page, sep, fragment = path.partition("#")
    query = "?lang=pt-br" if _lang(language) == "pt-BR" else ""
    return f"{settings.frontend_url}{page}{query}{sep}{fragment}"
