import io

import pytest
from PIL import Image

# --------------------------------------------------------------------------- migrated content


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok", "database": "ok"}


def test_existing_content_was_migrated(client):
    data = client.get("/api/public/portfolio").json()
    p = data["profile"]
    assert p["name"] == "Los"
    assert p["email"] == "loslot100604@gmail.com"
    assert p["roles"] == ["Full-Stack Developer", "Computer Science", "AI Engineering"]
    assert p["photo_url"] == "/profile/photo.png"
    assert p["cv_url"] is None  # the legacy /cv.pdf never existed; migration 0004 clears it
    assert [s["label"] for s in data["social_links"]] == ["GitHub", "Telegram", "Facebook", "LinkedIn"]
    assert [g["name"] for g in data["skills"]] == [
        "machine_learning", "languages", "web_frontend", "backend_services", "databases", "desktop_and_tools",
    ]
    assert sum(len(g["technologies"]) for g in data["skills"]) == 32
    assert [x["name"] for x in data["projects"]] == [
        "DengMun ដឹងមុន", "SastraCode", "JobZ", "LOSA SuperMart", "IT Asset Tracker", "Fantasy Realm",
    ]
    assert data["projects"][0]["links"][0] == {"id": data["projects"][0]["links"][0]["id"], "label": "Site", "url": "#"}
    assert len(data["certificates"]) == 9
    assert [e["short_name"] for e in data["education"]] == ["NU", "ISTAD"]
    assert [e["period"] for e in data["experiences"]] == ["2024", "2025", "2026", "Now"]
    assert data["awards"] == []


# --------------------------------------------------------------------------- auth


def test_admin_endpoints_require_login(client):
    assert client.get("/api/admin/projects").status_code == 401
    assert client.post("/api/admin/projects", json={}).status_code == 401
    assert client.get("/api/admin/projects", headers={"Authorization": "Bearer nope"}).status_code == 401


def test_wrong_password_rejected(client):
    r = client.post("/api/auth/login", json={"username": "admin", "password": "wrong"})
    assert r.status_code == 401


def test_cookie_writes_need_csrf_header(admin):
    r = admin.post("/api/admin/awards", json={"title": "x", "issuer": "y"}, headers={"X-Requested-With": ""})
    assert r.status_code == 401


def test_me(admin):
    assert admin.get("/api/auth/me").json()["username"] == "admin"


# --------------------------------------------------------------------------- CRUD for each resource

CASES = {
    "projects": (
        {"name": "Test Project", "category": "Web", "description": "Desc", "stack": ["Next.js", "Next.js", " FastAPI "],
         "links": [{"label": "Code", "url": "https://github.com/x/y"}]},
        {"description": "Updated description"},
    ),
    "certificates": ({"title": "Cert", "issuer": "Org", "year": "2026"}, {"title": "Cert v2"}),
    "awards": ({"title": "Award", "issuer": "Org", "year": "2025", "url": "https://example.org"}, {"year": "2026"}),
    "education": ({"short_name": "X", "full_name": "X Uni", "description": "Studying", "is_current": True},
                  {"is_current": False}),
    "experiences": ({"period": "2027", "title": "Next", "items": ["One", "Two"]}, {"items": ["Only"]}),
    "social-links": ({"label": "Site", "url": "https://example.com"}, {"label": "Website"}),
    "activities": ({"title": "Hackathon", "date": "2026", "image_url": "/uploads/photo.jpg"}, {"caption": "Team day"}),
}


@pytest.mark.parametrize("resource", CASES)
def test_crud_cycle(admin, client, resource):
    create, patch = CASES[resource]

    r = admin.post(f"/api/admin/{resource}", json=create)
    assert r.status_code == 201, r.text
    item = r.json()
    item_id = item["id"]
    assert item["published"] is True

    assert admin.get(f"/api/admin/{resource}/{item_id}").json()["id"] == item_id
    assert any(x["id"] == item_id for x in admin.get(f"/api/admin/{resource}").json())

    r = admin.patch(f"/api/admin/{resource}/{item_id}", json=patch)
    assert r.status_code == 200, r.text
    for k, v in patch.items():
        assert r.json()[k] == v

    full = {**create, **patch}
    r = admin.put(f"/api/admin/{resource}/{item_id}", json=full)
    assert r.status_code == 200, r.text

    key = resource.replace("-", "_")
    assert any(x["id"] == item_id for x in client.get("/api/public/portfolio").json()[key])
    r = admin.post(f"/api/admin/{resource}/{item_id}/publish", json={"published": False})
    assert r.json()["published"] is False
    assert not any(x["id"] == item_id for x in client.get("/api/public/portfolio").json()[key])

    assert admin.delete(f"/api/admin/{resource}/{item_id}").status_code == 204
    assert admin.get(f"/api/admin/{resource}/{item_id}").status_code == 404
    assert admin.delete(f"/api/admin/{resource}/{item_id}").status_code == 404


def test_project_tags_cleaned_and_links_replaced(admin):
    p = admin.post("/api/admin/projects", json=CASES["projects"][0]).json()
    assert p["stack"] == ["Next.js", "FastAPI"]
    r = admin.patch(f"/api/admin/projects/{p['id']}", json={"links": [{"label": "Site", "url": "https://a.dev"}]})
    assert [l["label"] for l in r.json()["links"]] == ["Site"]
    admin.delete(f"/api/admin/projects/{p['id']}")


def test_technology_and_category_crud(admin, client):
    cat = admin.post("/api/admin/skill-categories", json={"name": "test_category", "sort_order": 99}).json()
    r = admin.post("/api/admin/technologies", json={"name": "Docker", "level": 2, "category_id": cat["id"]})
    assert r.status_code == 201, r.text
    tech = r.json()
    groups = client.get("/api/public/portfolio").json()["skills"]
    assert groups[-1]["name"] == "test_category" and groups[-1]["technologies"][0]["name"] == "Docker"

    # category with technologies can't be deleted
    assert admin.delete(f"/api/admin/skill-categories/{cat['id']}").status_code == 409
    assert admin.post("/api/admin/technologies", json={"name": "X", "category_id": 99999}).status_code == 400
    assert admin.patch(f"/api/admin/technologies/{tech['id']}", json={"level": 3}).json()["level"] == 3
    assert admin.patch(f"/api/admin/technologies/{tech['id']}", json={"level": 4}).status_code == 422
    assert admin.delete(f"/api/admin/technologies/{tech['id']}").status_code == 204
    assert admin.delete(f"/api/admin/skill-categories/{cat['id']}").status_code == 204


@pytest.mark.parametrize(
    "payload",
    [
        {"category": "Web", "description": "no name"},
        {"name": "", "category": "Web", "description": "d"},
        {"name": "x", "category": "Web", "description": "d", "image_url": "javascript:alert(1)"},
        {"name": "x", "category": "Web", "description": "d", "links": [{"label": "a", "url": "javascript:x"}]},
        {"name": "x", "category": "Web", "description": "d", "unknown": 1},
    ],
)
def test_validation_errors(admin, payload):
    r = admin.post("/api/admin/projects", json=payload)
    assert r.status_code == 422
    assert isinstance(r.json()["detail"], list)


def test_patch_cannot_blank_required_field(admin):
    pid = admin.get("/api/admin/projects").json()[0]["id"]
    assert admin.patch(f"/api/admin/projects/{pid}", json={"name": None}).status_code == 422


# --------------------------------------------------------------------------- profile


def test_profile_update_roundtrip(admin, client):
    original = admin.get("/api/admin/profile").json()
    body = {k: original[k] for k in original if k != "updated_at"}
    r = admin.put("/api/admin/profile", json={**body, "roles": [*body["roles"], "Tester"]})
    assert r.status_code == 200, r.text
    assert client.get("/api/public/portfolio").json()["profile"]["roles"][-1] == "Tester"
    assert admin.put("/api/admin/profile", json={**body, "email": "not-an-email"}).status_code == 422
    assert admin.put("/api/admin/profile", json=body).status_code == 200


# --------------------------------------------------------------------------- uploads


def _png() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (8, 8), "green").save(buf, "PNG")
    return buf.getvalue()


def test_upload_attach_and_cleanup(admin, client):
    r = admin.post("/api/admin/uploads", files={"file": ("shot.png", _png(), "image/png")})
    assert r.status_code == 201, r.text
    url = r.json()["url"]
    assert url.startswith("/uploads/") and url.endswith(".png")
    got = client.get(url)
    assert got.status_code == 200 and got.headers["content-type"] == "image/png" and got.content == _png()
    assert client.get(url, headers={"If-None-Match": got.headers["etag"]}).status_code == 304

    cert = admin.post("/api/admin/certificates", json={"title": "C", "issuer": "I", "image_url": url}).json()
    stats = admin.get("/api/admin/stats").json()
    assert stats["uploads"] >= 1 and stats["counts"]["projects"]["total"] >= 6

    # deleting the only record that uses the upload removes the stored file
    admin.delete(f"/api/admin/certificates/{cert['id']}")
    assert client.get(url).status_code == 404
    assert admin.get("/api/admin/stats").json()["uploads"] == stats["uploads"] - 1


def test_upload_rejects_non_images(admin):
    r = admin.post("/api/admin/uploads", files={"file": ("x.png", b"<svg onload=alert(1)>", "image/png")})
    assert r.status_code == 400
    assert admin.post("/api/admin/uploads", files={"file": ("pdf.pdf", b"%PDF-1.4 test", "application/pdf")}).status_code == 201


# --------------------------------------------------------------------------- logout last


def test_change_password_invalidates_session(client):
    from fastapi.testclient import TestClient

    from app.main import app

    with TestClient(app, headers={"X-Requested-With": "XMLHttpRequest"}) as c:
        c.post("/api/auth/login", json={"username": "admin", "password": "correct-horse-battery"})
        old_cookie = dict(c.cookies)
        r = c.post("/api/auth/change-password",
                   json={"current_password": "correct-horse-battery", "new_password": "another-long-password"})
        assert r.status_code == 204
        with TestClient(app, cookies=old_cookie) as stale:
            assert stale.get("/api/auth/me").status_code == 401
        assert c.post("/api/auth/login", json={"username": "admin", "password": "another-long-password"}).status_code == 200
        c.post("/api/auth/change-password",
               json={"current_password": "another-long-password", "new_password": "correct-horse-battery"})


def test_documents_defaults_and_admin_save(admin, client):
    # earlier tests rotate the password (ending sessions), so log in afresh
    assert admin.post("/api/auth/login", json={"username": "admin", "password": "correct-horse-battery"}).status_code == 200
    empty = client.get("/api/public/documents")
    assert empty.status_code == 200

    # visitors cannot save
    assert client.put("/api/admin/documents", json={"cv": {"name": "X"}}, headers={"X-Requested-With": "x"}).status_code == 401

    body = {
        "cv": {"name": "Los", "role": "Developer", "skills": [{"name": "Python", "level": 90}], "expertise": ["APIs"]},
        "cover_letter": {"sender_name": "Los", "paragraphs": ["Hello", "World"]},
    }
    r = admin.put("/api/admin/documents", json=body)
    assert r.status_code == 200, r.text
    saved = client.get("/api/public/documents").json()
    assert saved["cv"]["skills"] == [{"name": "Python", "level": 90}]
    assert saved["cover_letter"]["paragraphs"] == ["Hello", "World"]

    # partial save keeps the other document; validation rejects bad levels
    admin.put("/api/admin/documents", json={"cv": {"name": "Los 2"}})
    again = client.get("/api/public/documents").json()
    assert again["cv"]["name"] == "Los 2" and again["cover_letter"]["paragraphs"] == ["Hello", "World"]
    bad = admin.put("/api/admin/documents", json={"cv": {"skills": [{"name": "x", "level": 150}]}})
    assert bad.status_code == 422

    # certificate selection + hidden CV sections round-trip; bad keys/sections are rejected
    sel = [{"key": "c1", "include": True, "title": "Cert"}, {"key": "a2", "include": False}]
    r = admin.put("/api/admin/documents", json={"certificates": sel, "cv": {"name": "Los", "hidden": ["references"]}})
    assert r.status_code == 200, r.text
    doc = client.get("/api/public/documents").json()
    assert [c["key"] for c in doc["certificates"]] == ["c1", "a2"] and doc["cv"]["hidden"] == ["references"]
    assert admin.put("/api/admin/documents", json={"certificates": [{"key": "x1"}]}).status_code == 422
    assert admin.put("/api/admin/documents", json={"cv": {"hidden": ["secrets"]}}).status_code == 422
