import logging
import re
from html import escape
from pathlib import Path

import httpx

from .config import settings

log = logging.getLogger(__name__)

# users.language: "en" or "pt-BR". A language we don't have falls back to English
LANGUAGES = ("en", "pt-BR")
LAYOUT = (Path(__file__).parent / "emails" / "layout.html").read_text()

# A box for the code (one cell, so it copies as one string) and a pill for the link
CODE = """<div style="padding: 20px 12px; background-color: #ffffff; border: 2px solid #4338f5; border-radius: 12px; font-size: 36px; font-weight: 500; line-height: 1; letter-spacing: 0.22em; text-indent: 0.22em; text-align: center; color: #0c0e14">{secret}</div>"""
BUTTON = """<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#271bf4" style="background-color: #271bf4; border-radius: 999px"><a href="{secret}" style="display: inline-block; padding: 16px 28px; font-size: 16px; font-weight: 500; line-height: 1; color: #ffffff; text-decoration: none; border-radius: 999px">{button}</a></td></tr></table>"""
NOTE = """<p style="margin: {top}px 0 0; font-size: 14px; line-height: 1.55; color: #55565b">{note}</p>"""

# subject, title, lead, the inbox preview, the button (None: the secret is a code), the notes under it, why it came
Email = tuple[str, str, str, str, str | None, tuple[str, ...], str]
RESET: dict[str, Email] = {
    "en": (
        "Reset your Rayume password", "Reset your password", "Enter this code on Rayume to choose a new password.",
        "Your code is {secret}. It expires in 15 minutes.", None,
        ("It expires in 15 minutes. A new password signs you out on all your devices.",
         "Didn't ask for this? Ignore this email. Your password won't change."),
        "You're getting this because someone asked to reset the password of your Rayume account.",
    ),
    "pt-BR": (
        "Redefina sua senha do Rayume", "Redefina sua senha", "Digite este código no Rayume para escolher uma nova senha.",
        "Seu código é {secret}. Ele expira em 15 minutos.", None,
        ("Ele expira em 15 minutos. Uma senha nova encerra a sessão em todos os seus dispositivos.",
         "Não foi você? Ignore este email. Sua senha não muda."),
        "Você recebeu isto porque pediram para redefinir a senha da sua conta no Rayume.",
    ),
}
SIGN_IN: dict[str, Email] = {
    "en": (
        "Your Rayume sign-in code", "Your sign-in code", "Enter this code on Rayume to finish signing in.",
        "Your code is {secret}. It expires in 15 minutes.", None,
        ("It expires in 15 minutes. Never give it to anyone: we don't ask for it by message or phone.",
         "Wasn't you? Someone knows your password. Change it at https://rayume.com/forgot-password"),
        "You're getting this because two-step sign-in is on for your Rayume account.",
    ),
    "pt-BR": (
        "Seu código para entrar no Rayume", "Seu código para entrar", "Digite este código no Rayume para terminar de entrar.",
        "Seu código é {secret}. Ele expira em 15 minutos.", None,
        ("Ele expira em 15 minutos. Não passe o código para ninguém: nunca pedimos por mensagem ou telefone.",
         "Não foi você? Alguém sabe sua senha. Troque em https://rayume.com/forgot-password?lang=pt-br"),
        "Você recebeu isto porque a entrada em duas etapas está ligada na sua conta no Rayume.",
    ),
}
VERIFY: dict[str, Email] = {
    "en": (
        "Confirm your Rayume email", "Confirm your email", "Once we know this address is yours, you can always get back in if you forget your password.",
        "The link works for 24 hours.", "Confirm my email",
        ("The link works for 24 hours.", "If the button doesn't work, use this link: {secret}",
         "Didn't sign up for Rayume? Ignore this email."),
        "You're getting this because this address was used to sign up for Rayume.",
    ),
    "pt-BR": (
        "Confirme seu email do Rayume", "Confirme seu email", "Sabendo que este endereço é seu, você sempre consegue voltar se esquecer a senha.",
        "O link funciona por 24 horas.", "Confirmar meu email",
        ("O link funciona por 24 horas.", "Se o botão não funcionar, use este link: {secret}",
         "Não criou uma conta no Rayume? Ignore este email."),
        "Você recebeu isto porque este endereço foi usado para criar uma conta no Rayume.",
    ),
}
PASSKEY: dict[str, Email] = {
    "en": (
        "A passkey was added to your Rayume account", "You have a new passkey", "Your fingerprint, face or screen lock now signs you in to Rayume, on that device or wherever you sync it.",
        "If it wasn't you, remove it in Settings.", "See your passkeys",
        ("Wasn't you? Remove it there, then change your password.",),
        "You're getting this because a passkey can open your Rayume account.",
    ),
    "pt-BR": (
        "Uma chave de acesso foi adicionada à sua conta no Rayume", "Você tem uma nova chave de acesso", "Sua digital, seu rosto ou o bloqueio de tela agora abrem sua conta no Rayume, naquele dispositivo ou onde você sincroniza.",
        "Se não foi você, remova nas Configurações.", "Ver suas chaves",
        ("Não foi você? Remova por lá e depois mude sua senha.",),
        "Você recebeu isto porque uma chave de acesso (passkey) pode abrir sua conta no Rayume.",
    ),
}
FOOT = {"en": {"privacy": "Privacy", "terms": "Terms"}, "pt-BR": {"privacy": "Privacidade", "terms": "Termos"}}


def _lang(language: str | None) -> str:
    return language if language in LANGUAGES else "en"


def _links(text: str) -> str:
    """Escaped for HTML, with its addresses as links that show only the site and page, not a token."""
    return re.sub(r"https?://([^\s?#]+)\S*", r'<a href="\g<0>" style="color: #180bea; text-decoration: underline">\1</a>', escape(text))


def draw(email: Email, lang: str, secret: str) -> tuple[str, str]:
    """An email as HTML and as plain text, from the same words."""
    _, title, lead, preview, button, notes, why = email
    slots = {
        "lang": lang, "query": "?lang=pt-br" if lang == "pt-BR" else "", **FOOT[lang],
        "title": escape(title), "lead": escape(lead), "preview": escape(preview.format(secret=secret)), "why": escape(why),
        "action": (BUTTON if button else CODE).format(secret=escape(secret), button=button),
        "notes": "".join(NOTE.format(top=12 if n else 24, note=_links(note.format(secret=secret))) for n, note in enumerate(notes)),
    }
    html = re.sub(r"\{\{(\w+)\}\}", lambda slot: slots[slot[1]], LAYOUT)
    return html, "\n\n".join((lead, f"{button}: {secret}" if button else secret, *(n for n in notes if "{secret}" not in n)))


def send(to: str, email: Email, lang: str, secret: str, idempotency_key: str) -> None:
    """Email `secret` (a link or a code) through Resend. Runs as a background task, so it logs a failure instead of raising."""
    subject = email[0]
    if not settings.resend_api_key:
        # only on a local run: anywhere else it's a live secret in the host's logs
        if settings.frontend_url.startswith(("http://localhost", "http://127.0.0.1")):
            log.warning("RESEND_API_KEY is unset, so %s's goes here: %s", to, secret)
        else:
            log.error("RESEND_API_KEY is unset: %r email not sent", subject)
        return
    html, text = draw(email, lang, secret)
    try:
        res = httpx.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {settings.resend_api_key}", "Idempotency-Key": idempotency_key},
            json={
                "from": settings.email_from,
                "to": [to],
                "subject": subject,
                "html": html,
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
    send(to, RESET[lang], lang, code, idempotency_key)


def send_sign_in_code(to: str, code: str, idempotency_key: str, language: str | None = "en") -> None:
    lang = _lang(language)
    send(to, SIGN_IN[lang], lang, code, idempotency_key)


def send_passkey_added(to: str, link: str, idempotency_key: str, language: str | None = "en") -> None:
    lang = _lang(language)
    send(to, PASSKEY[lang], lang, link, idempotency_key)


def send_email_verification(to: str, link: str, idempotency_key: str, language: str | None = "en") -> None:
    lang = _lang(language)
    send(to, VERIFY[lang], lang, link, idempotency_key)


def frontend_page(path: str, language: str | None) -> str:
    """The site's address of a page in a language: /reset-password, or /reset-password?lang=pt-br (before any #)."""
    page, sep, fragment = path.partition("#")
    query = "?lang=pt-br" if _lang(language) == "pt-BR" else ""
    return f"{settings.frontend_url}{page}{query}{sep}{fragment}"
