from io import BytesIO

import pytest
from PIL import Image

from backend import storage
from backend.config import settings
from backend.routers import users
from test_auth import client, db, register  # noqa: F401 (fixtures)


@pytest.fixture(autouse=True)
def local_storage(tmp_path, monkeypatch):
    # every picture into a throwaway folder, never a real bucket
    monkeypatch.setattr(settings, "r2_bucket", "")
    monkeypatch.setattr(settings, "render_storage_dir", tmp_path)


def png(size=(8, 8), exif=False):
    data = BytesIO()
    img = Image.new("RGB", size, (67, 56, 245))
    if exif:
        e = Image.Exif()
        e[0x010F] = "SecretCamera"  # Make
        img.save(data, format="JPEG", exif=e)
    else:
        img.save(data, format="PNG")
    return data.getvalue()


def bearer(res):
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


@pytest.mark.parametrize(("size", "expected"), [((2, 2), 200), ((3, 2), 422)])
def test_picture_pixel_limit(client, monkeypatch, size, expected):
    monkeypatch.setattr(users, "MAX_PICTURE_PIXELS", 4)
    res = register(client)
    assert client.put("/me/picture", headers=bearer(res), files={"file": ("a.png", png(size))}).status_code == expected


def test_upload_stores_a_clean_webp_and_serves_it(client):
    res = register(client)
    out = client.put("/me/picture", headers=bearer(res), files={"file": ("a.jpg", png((1200, 900), exif=True))})
    assert out.status_code == 200
    url = out.json()["picture_url"]
    assert url.startswith(users.picture_base())
    got = client.get("/pictures/" + url.rsplit("/", 1)[1])
    assert got.status_code == 200 and got.headers["content-type"] == "image/webp" and "immutable" in got.headers["cache-control"]
    with Image.open(BytesIO(got.content)) as img:
        assert img.format == "WEBP" and max(img.size) == 512 and not img.getexif()


def test_a_new_upload_deletes_the_old_one_and_remove_clears_it(client, tmp_path):
    res = register(client)
    first = client.put("/me/picture", headers=bearer(res), files={"file": ("a.png", png())}).json()["picture_url"]
    second = client.put("/me/picture", headers=bearer(res), files={"file": ("b.png", png())}).json()["picture_url"]
    assert first != second
    assert client.get("/pictures/" + first.rsplit("/", 1)[1]).status_code == 404
    assert client.delete("/me/picture", headers=bearer(res)).json()["picture_url"] is None
    assert client.get("/pictures/" + second.rsplit("/", 1)[1]).status_code == 404


@pytest.mark.parametrize("name", ["../../etc/passwd", "x.webp", "a" * 22 + ".png", "a" * 22])
def test_picture_names_are_checked(client, name):
    assert client.get(f"/pictures/{name}").status_code == 404


def test_upload_needs_a_token_and_a_real_image(client):
    assert client.put("/me/picture", files={"file": ("a.png", png())}).status_code == 401
    res = register(client)
    assert client.put("/me/picture", headers=bearer(res), files={"file": ("a.png", b"not an image")}).status_code == 422


def test_storage_refuses_keys_outside_its_folders():
    with pytest.raises(ValueError):
        storage.check_key("pictures/../renders/x.webp")
