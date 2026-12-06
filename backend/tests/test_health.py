from fastapi.testclient import TestClient

from backend.main import app


def test_health():
    res = TestClient(app).get("/health")
    assert res.status_code == 200
    assert res.json() == {"ok": True}


def test_root_redirects_to_docs():
    res = TestClient(app).get("/", follow_redirects=False)
    assert res.status_code == 307 and res.headers["location"] == "/docs"
