import httpx

from backend import mail


def test_sends_through_resend_with_the_idempotency_key(monkeypatch):
    calls = []

    def post(url, **kw):
        calls.append((url, kw))
        return httpx.Response(200, json={"id": "e1"}, request=httpx.Request("POST", url))

    monkeypatch.setattr(mail.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(mail.httpx, "post", post)
    mail.send_password_reset("ana@example.com", "https://rayume.com/reset-password#token=t", "password-reset/1")
    url, kw = calls[0]
    assert url == "https://api.resend.com/emails"
    assert kw["headers"] == {"Authorization": "Bearer re_test", "Idempotency-Key": "password-reset/1"}
    assert kw["json"]["to"] == ["ana@example.com"]
    assert "#token=t" in kw["json"]["text"]
    html = kw["json"]["html"]
    assert 'href="https://rayume.com/reset-password#token=t"' in html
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
    assert "{{" not in sent["html"]


def test_emails_go_out_in_the_accounts_language(monkeypatch):
    calls = []
    monkeypatch.setattr(mail.settings, "resend_api_key", "re_test")
    monkeypatch.setattr(mail.httpx, "post", lambda url, **kw: calls.append(kw["json"]) or httpx.Response(200, request=httpx.Request("POST", url)))
    mail.send_password_reset("ana@example.com", "https://rayume.com/pt-br/reset-password#token=t", "k1", "pt-BR")
    mail.send_email_verification("ana@example.com", "https://rayume.com/pt-br/verify-email#token=t", "k2", "pt-BR")
    reset, verify = calls
    assert reset["subject"] == "Redefina sua senha do Rayume"
    assert "Escolha uma nova" in reset["text"] and "#token=t" in reset["text"]
    assert '<html lang="pt-BR">' in reset["html"] and "Escolher uma nova senha" in reset["html"]
    assert verify["subject"] == "Confirme seu email do Rayume"
    assert "Confirmar meu email" in verify["html"]
    for sent in calls:
        assert "{{" not in sent["html"] and 'href="https://rayume.com/pt-br/' in sent["html"]
    # a language we don't have is English
    mail.send_password_reset("ana@example.com", "link", "k3", "fr")
    assert calls[-1]["subject"] == "Reset your Rayume password"


def test_frontend_page_is_the_pages_address_in_the_language(monkeypatch):
    monkeypatch.setattr(mail.settings, "frontend_url", "https://rayume.com")
    assert mail.frontend_page("/reset-password#token=t", "pt-BR") == "https://rayume.com/pt-br/reset-password#token=t"
    assert mail.frontend_page("/reset-password#token=t", "en") == "https://rayume.com/reset-password#token=t"
    assert mail.frontend_page("/verify-email", None) == "https://rayume.com/verify-email"
