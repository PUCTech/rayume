import secrets
from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from backend.db import engine, get_db
from backend.main import app
from backend.config import settings
from backend.models import Template
from backend.routers.templates import RETIRED
from backend.seed import RESUMES, upsert
from backend.storage import LocalStorage, check_key, template_pdf_key


@pytest.fixture
def client():
    # everything runs in one transaction that's rolled back, so the dev database is left as it was
    with engine.connect() as conn, conn.begin() as trans:
        db = Session(bind=conn, join_transaction_mode="create_savepoint")
        db.add_all(
            Template(slug=slug, name=name, tags=tags, tex_source=rf"\documentclass{{article}} % {slug}")
            for slug, name, tags in [
                ("zz-gamma", "Zz Gamma", ["one-column"]),
                ("zz-alpha", "Zz Alpha", ["one-column", "ats"]),
                ("zz-beta", "Zz Beta", ["two-column", "ats"]),
            ]
        )
        db.flush()
        app.dependency_overrides[get_db] = lambda: db
        yield TestClient(app)
        app.dependency_overrides.clear()
        trans.rollback()


def slugs(res):
    assert res.status_code == 200
    return [t["slug"] for t in res.json()]


def test_list_is_ordered_by_name_without_tex_source(client):
    res = client.get("/templates", params={"q": "zz"})
    assert slugs(res) == ["zz-alpha", "zz-beta", "zz-gamma"]
    assert "tex_source" not in res.json()[0]


def test_a_retired_template_leaves_the_gallery_but_still_opens(client):
    db = app.dependency_overrides[get_db]()
    if db.scalar(select(Template.id).where(Template.slug == "dtu-sample-resume")) is None:
        db.add(Template(slug="dtu-sample-resume", name="DTU Resume", tags=[], tex_source="x"))
        db.flush()
    assert not RETIRED & set(slugs(client.get("/templates")))
    assert client.get("/templates/dtu-sample-resume").status_code == 200


def test_no_import_rayume_fills_is_retired():
    assert not RETIRED & {p.stem for p in (RESUMES / "overleaf").glob("*.tex")}


def test_seeding_again_moves_updated_at_only_when_the_template_changed():
    old = datetime(2026, 1, 1, tzinfo=UTC)
    row = {c: None for c in ("author", "license", "abstract", "source", "layout", "color", "density", "language", "preview_url", "pdf_url")} | {
        "slug": f"zz-{secrets.token_hex(4)}", "name": "Zz", "tags": ["one-column"], "tex_source": "x", "ats": True, "popular": 1}
    db = Session(engine)  # never committed
    this = Template.slug == row["slug"]
    upsert(db, [row])
    db.execute(update(Template).where(this).values(updated_at=old))
    upsert(db, [row])
    assert db.scalar(select(Template.updated_at).where(this)) == old
    upsert(db, [row | {"tex_source": "y"}])
    assert db.scalar(select(Template.updated_at).where(this)) > old
    db.close()


def test_q_is_case_insensitive(client):
    assert slugs(client.get("/templates", params={"q": "ZZ ALP"})) == ["zz-alpha"]


def test_q_wildcards_match_literally(client):
    assert slugs(client.get("/templates", params={"q": "z%a"})) == []


def test_repeated_tags_must_all_match(client):
    assert slugs(client.get("/templates", params={"q": "zz", "tag": "ats"})) == ["zz-alpha", "zz-beta"]
    assert slugs(client.get("/templates", params={"q": "zz", "tag": ["ats", "one-column"]})) == ["zz-alpha"]


def test_detail_includes_tex_source(client):
    res = client.get("/templates/zz-beta")
    assert res.status_code == 200
    assert res.json()["tex_source"].endswith("zz-beta")
    assert {"slug", "name", "preview_url", "pdf_url", "tags", "created_at", "updated_at"} <= res.json().keys()


def test_unknown_slug_is_404(client):
    assert client.get("/templates/nope").status_code == 404


def test_pdf_is_served_from_storage(client, tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "r2_bucket", "")
    monkeypatch.setattr(settings, "render_storage_dir", tmp_path)
    LocalStorage(tmp_path).put(template_pdf_key("zz-alpha"), b"%PDF-1.7 sample")
    res = client.get("/templates/zz-alpha/pdf")
    assert res.status_code == 200
    assert res.headers["content-type"] == "application/pdf"
    assert res.content == b"%PDF-1.7 sample"
    assert "max-age" in res.headers["cache-control"]


def test_pdf_missing_or_unknown_template_is_404(client, tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "r2_bucket", "")
    monkeypatch.setattr(settings, "render_storage_dir", tmp_path)
    assert client.get("/templates/zz-beta/pdf").status_code == 404  # template exists, no PDF stored
    assert client.get("/templates/nope/pdf").status_code == 404


def test_storage_keys_hold_template_pdfs_but_nothing_else():
    assert check_key("templates/a-designer-cv-2.pdf")
    for bad in ("templates/../x.pdf", "templates/A.pdf", "templates/x.png", "other/x.pdf"):
        with pytest.raises(ValueError):
            check_key(bad)


def test_fills_only_when_the_template_sets_the_shared_body():
    db = Session(engine)  # never committed

    def fills(tex):
        tpl = Template(slug=f"zz-{secrets.token_hex(4)}", name="Zz", tags=[], tex_source=tex)
        db.add(tpl)
        db.flush()
        return tpl.fills
    assert fills("\\newcommand{\\resheader}[2]{#1}\\input{body}") and fills("\\input{common}\\input{body}")
    assert not fills("\\input{body}")  # a raw import with a body.tex of its own
    assert not fills("\\newcommand{\\resheader}[2]{#1}")
    db.close()
