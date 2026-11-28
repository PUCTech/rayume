"""compile_pdf against a fake worker (httpx.MockTransport): the status codes, the token and the error lines."""

import json

import httpx
import pytest

from backend.compile_client import compile_pdf


def client_for(handler):
    return httpx.MockTransport(handler)


def call(transport):
    return compile_pdf(url="http://worker.test/", token="tok-" + "t" * 40, template="classic",
                       tex="\\documentclass{article}", body="hello", timeout=5, transport=transport)


def test_200_returns_the_pdf_and_sends_the_token_and_json():
    seen = {}

    def handler(request):
        seen["auth"] = request.headers["authorization"]
        seen["body"] = json.loads(request.content)
        seen["url"] = str(request.url)
        return httpx.Response(200, content=b"%PDF-1.7 fake", headers={"content-type": "application/pdf"})

    result = call(client_for(handler))
    assert result.status_code == 200 and result.pdf == b"%PDF-1.7 fake"
    assert seen["auth"] == "Bearer tok-" + "t" * 40
    assert seen["body"] == {"template": "classic", "tex": "\\documentclass{article}", "body": "hello"}
    assert seen["url"] == "http://worker.test/compile"  # the trailing slash of the base is not doubled


def test_422_keeps_only_tex_error_lines():
    text = "\n".join([
        "apt:x:42:65534::/nonexistent:/usr/sbin/nologin",  # file content must never reach the user
        "error: main.tex:3: Undefined control sequence",
        "error: something bad happened",
        "error: body.tex:12: Missing } inserted",
    ])
    result = call(client_for(lambda r: httpx.Response(422, text=text)))
    assert result.status_code == 422 and result.pdf is None
    assert result.error_lines == ["error: main.tex:3: Undefined control sequence",
                                  "error: body.tex:12: Missing } inserted"]


@pytest.mark.parametrize("status", [400, 401, 413, 429, 500, 503])
def test_other_statuses_come_back_with_no_pdf_and_no_lines(status):
    result = call(client_for(lambda r: httpx.Response(status, text="error: main.tex:1: x")))
    assert result.status_code == status and result.pdf is None and result.error_lines == []


def test_timeout_is_raised_for_the_caller_to_map():
    def handler(request):
        raise httpx.ReadTimeout("too slow", request=request)

    with pytest.raises(httpx.TimeoutException):
        call(client_for(handler))


def test_connection_failure_is_raised_for_the_caller_to_map():
    def handler(request):
        raise httpx.ConnectError("refused", request=request)

    with pytest.raises(httpx.HTTPError):
        call(client_for(handler))
