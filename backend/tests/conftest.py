"""Tests run against a real PostgreSQL database given by TEST_DATABASE_URL.

The database is wiped and migrated from scratch, so never point this at real data:

    TEST_DATABASE_URL=postgresql://portfolio:pw@localhost:5432/portfolio_test uv run pytest
"""

import os
import secrets
import tempfile

import pytest

TEST_DB = os.environ.get("TEST_DATABASE_URL")
if not TEST_DB:
    pytest.skip("TEST_DATABASE_URL is not set", allow_module_level=True)

os.environ.update(
    DATABASE_URL=TEST_DB,
    SECRET_KEY=secrets.token_hex(32),
    ADMIN_USERNAME="admin",
    ADMIN_PASSWORD="correct-horse-battery",
    COOKIE_SECURE="false",
    UPLOAD_DIR=tempfile.mkdtemp(prefix="portfolio-uploads-"),
)

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def migrated_db():
    cfg = Config(os.path.join(os.path.dirname(__file__), "..", "alembic.ini"))
    cfg.set_main_option("script_location", os.path.join(os.path.dirname(__file__), "..", "alembic"))
    command.downgrade(cfg, "base")
    command.upgrade(cfg, "head")
    yield


@pytest.fixture(scope="session")
def client(migrated_db):
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="session")
def admin(client):
    """A client that is logged in, sending the CSRF header like the frontend does."""
    with TestClient(app, headers={"X-Requested-With": "XMLHttpRequest"}) as c:
        r = c.post("/api/auth/login", json={"username": "admin", "password": "correct-horse-battery"})
        assert r.status_code == 200, r.text
        yield c
