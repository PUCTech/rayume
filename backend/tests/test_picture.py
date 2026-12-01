from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from backend.dependencies import get_current_user
from backend.main import app
from backend.routers import users


@pytest.mark.parametrize(("size", "expected"), [((2, 2), 501), ((3, 2), 422)])
def test_picture_pixel_limit(monkeypatch, size, expected):
    monkeypatch.setattr(users, "MAX_PICTURE_PIXELS", 4)
    monkeypatch.setitem(app.dependency_overrides, get_current_user, lambda: object())
    data = BytesIO()
    Image.new("RGB", size).save(data, format="PNG")
    with TestClient(app) as client:
        response = client.put("/me/picture", files={"file": ("avatar.png", data.getvalue())})
    assert response.status_code == expected
