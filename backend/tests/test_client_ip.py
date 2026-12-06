import pytest
from starlette.requests import Request

from backend.config import settings
from backend.dependencies import client_ip


def request(headers: dict[str, str], peer: str = "10.0.0.7") -> Request:
    raw = [(k.lower().encode(), v.encode()) for k, v in headers.items()]
    return Request({"type": "http", "headers": raw, "client": (peer, 1234)})


@pytest.fixture
def behind_proxy(monkeypatch):
    monkeypatch.setattr(settings, "client_ip_header", "CF-Connecting-IP")


def test_local_runs_use_the_connection_and_ignore_the_header():
    assert client_ip(request({"CF-Connecting-IP": "203.0.113.9"})) == "10.0.0.7"


@pytest.mark.parametrize("value, expected", [("203.0.113.9", "203.0.113.9"), (" 2001:db8::1 ", "2001:db8::1")])
def test_behind_the_proxy_the_header_is_the_visitor(behind_proxy, value, expected):
    assert client_ip(request({"CF-Connecting-IP": value})) == expected


def test_x_forwarded_for_is_never_trusted(behind_proxy):
    assert client_ip(request({"X-Forwarded-For": "198.51.100.1", "CF-Connecting-IP": "203.0.113.9"})) == "203.0.113.9"
    assert client_ip(request({"X-Forwarded-For": "198.51.100.1"})) == "10.0.0.7"


@pytest.mark.parametrize("headers", [{}, {"CF-Connecting-IP": "not-an-ip"}, {"CF-Connecting-IP": "1.2.3.4, 5.6.7.8"}])
def test_a_missing_or_bad_header_falls_back_to_the_connection(behind_proxy, headers):
    assert client_ip(request(headers)) == "10.0.0.7"
