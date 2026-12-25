import httpx

from backend import mail


def test_sends_through_resend_with_the_idempotency_key(monkeypatch):
    calls = []

    def post(url, **kw):
        calls.append((url, kw))
        return httpx.Response(200, json={"id": "e1"}, request=httpx.Request("POST", url))

    monkeypatch.setattr(mail.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(mail.httpx, "post", post)
    mail.send_password_reset("ana@example.com", "482913", "password-reset/1")
    url, kw = calls[0]
    assert url == "https://api.resend.com/emails"
    assert kw["headers"] == {"Authorization": "Bearer re_test", "Idempotency-Key": "password-reset/1"}
    assert kw["json"]["to"] == ["ana@example.com"]
    assert "482913" in kw["json"]["text"]
    html = kw["json"]["html"]
    assert ">482913</div>" in html and "Your code is 482913" in html  # the code, and the inbox preview
    assert "{{" not in html  # every placeholder filled


def test_a_failed_send_is_logged_not_raised(monkeypatch, caplog):
    monkeypatch.setattr(mail.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(mail.httpx, "post", lambda url, **kw: httpx.Response(500, request=httpx.Request("POST", url)))
    mail.send_password_reset("ana@example.com", "link", "k")
    assert "failed" in caplog.text


def test_without_a_key_the_link_goes_to_the_console_only_locally(monkeypatch, caplog):
    monkeypatch.setattr(mail.settings, "resend_api_key", "")
    monkeypatch.setattr(mail.httpx, "post", lambda *a, **kw: (_ for _ in ()).throw(AssertionError("sent")))
    monkeypatch.setattr(mail.settings, "frontend_url", "http://localhost:3000")
    mail.send_password_reset("ana@example.com", "the-link", "k")
    assert "the-link" in caplog.text
    caplog.clear()
    monkeypatch.setattr(mail.settings, "frontend_url", "https://rayume.com")
    mail.send_password_reset("ana@example.com", "the-live-link", "k")
    assert "the-live-link" not in caplog.text
    assert "not sent" in caplog.text


def test_verification_email_fills_its_link(monkeypatch):
    calls = []
    monkeypatch.setattr(mail.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(mail.httpx, "post", lambda url, **kw: calls.append(kw) or httpx.Response(200, request=httpx.Request("POST", url)))
    mail.send_email_verification("ana@example.com", "https://rayume.com/verify-email#token=t", "email-verify/1")
    sent = calls[0]["json"]
    assert sent["subject"] == "Confirm your Rayume email"
    assert 'href="https://rayume.com/verify-email#token=t"' in sent["html"]
    assert "{{" not in sent["html"] and sent["text"].count("https://rayume.com/verify-email#token=t") == 1


def test_emails_go_out_in_the_accounts_language(monkeypatch):
    calls = []
    monkeypatch.setattr(mail.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(mail.httpx, "post", lambda url, **kw: calls.append(kw["json"]) or httpx.Response(200, request=httpx.Request("POST", url)))
    mail.send_password_reset("ana@example.com", "482913", "k1", "pt-BR")
    mail.send_email_verification("ana@example.com", "https://rayume.com/verify-email?lang=pt-br#token=t", "k2", "pt-BR")
    mail.send_sign_in_code("ana@example.com", "482913", "k3", "pt-BR")
    mail.send_passkey_added("ana@example.com", "https://rayume.com/settings/account/sign-in?lang=pt-br", "k5", "pt-BR")
    reset, verify, sign_in, passkey = calls
    assert "Não foi você?" in passkey["text"] and 'href="https://rayume.com/settings/account/sign-in?lang=pt-br"' in passkey["html"]
    assert sign_in["subject"] == "Seu código para entrar no Rayume" and "482913" in sign_in["text"]
    assert 'href="https://rayume.com/forgot-password?lang=pt-br"' in sign_in["html"]
    assert reset["subject"] == "Redefina sua senha do Rayume"
    assert "482913" in reset["text"] and "Digite este código" in reset["text"]
    assert '<html lang="pt-BR">' in reset["html"] and "Redefina sua senha" in reset["html"] and "482913" in reset["html"]
    assert verify["subject"] == "Confirme seu email do Rayume"
    assert "Confirmar meu email" in verify["html"]
    for sent in calls:
        assert "{{" not in sent["html"]
    assert '?lang=pt-br"' in verify["html"]
    # a language we don't have is English
    mail.send_password_reset("ana@example.com", "link", "k4", "fr")
    assert calls[-1]["subject"] == "Reset your Rayume password"


def test_frontend_page_is_the_pages_address_in_the_language(monkeypatch):
    monkeypatch.setattr(mail.settings, "frontend_url", "https://rayume.com")
    assert mail.frontend_page("/reset-password#token=t", "pt-BR") == "https://rayume.com/reset-password?lang=pt-br#token=t"
    assert mail.frontend_page("/reset-password#token=t", "en") == "https://rayume.com/reset-password#token=t"
    assert mail.frontend_page("/verify-email", None) == "https://rayume.com/verify-email"
