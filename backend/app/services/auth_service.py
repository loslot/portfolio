"""Authentication business logic: login, throttling, bootstrap of the first admin."""

import logging
import threading
import time

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import AuthError, BadRequestError, RateLimitedError
from app.core.security import DUMMY_HASH, create_access_token, decode_access_token, hash_password, verify_password
from app.models import AdminUser
from app.repositories.base import Repository

log = logging.getLogger(__name__)

MAX_FAILURES = 5
WINDOW_SECONDS = 15 * 60


class _LoginThrottle:
    """In-memory failed-login counter per (client, username)."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._failures: dict[str, list[float]] = {}

    def _recent(self, key: str) -> list[float]:
        now = time.monotonic()
        hits = [t for t in self._failures.get(key, []) if now - t < WINDOW_SECONDS]
        self._failures[key] = hits
        return hits

    def check(self, key: str) -> None:
        with self._lock:
            if len(self._recent(key)) >= MAX_FAILURES:
                raise RateLimitedError("Too many failed login attempts. Try again in 15 minutes.")

    def fail(self, key: str) -> None:
        with self._lock:
            self._recent(key).append(time.monotonic())

    def reset(self, key: str) -> None:
        with self._lock:
            self._failures.pop(key, None)


throttle = _LoginThrottle()


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = Repository(AdminUser, db)

    def login(self, username: str, password: str, client: str) -> tuple[AdminUser, str, int]:
        key = f"{client}|{username.lower()}"
        throttle.check(key)
        user = self.repo.get_by(username=username)
        ok = verify_password(password, user.password_hash if user else DUMMY_HASH)
        if not user or not ok:
            throttle.fail(key)
            raise AuthError("Invalid username or password")
        throttle.reset(key)
        token, ttl = create_access_token(user.username, user.token_version)
        return user, token, ttl

    def user_from_token(self, token: str | None) -> AdminUser:
        payload = decode_access_token(token) if token else None
        if not payload:
            raise AuthError("Not authenticated")
        user = self.repo.get_by(username=payload["sub"])
        if not user or user.token_version != payload.get("ver"):
            raise AuthError("Session expired")
        return user

    def change_password(self, user: AdminUser, current: str, new: str) -> None:
        if not verify_password(current, user.password_hash):
            raise BadRequestError("Current password is incorrect")
        if len(new.encode()) > 72:
            raise BadRequestError("Password is too long")
        user.password_hash = hash_password(new)
        user.token_version += 1
        self.db.commit()

    def ensure_admin(self, username: str, password: str, *, reset: bool = False) -> str:
        """Create the admin account (or reset its password). Returns what happened."""
        if len(password) < 10 or len(password.encode()) > 72:
            raise BadRequestError("Admin password must be 10–72 bytes long")
        user = self.repo.get_by(username=username)
        if user and not reset:
            return "exists"
        if user:
            user.password_hash = hash_password(password)
            user.token_version += 1
            self.db.commit()
            return "reset"
        self.repo.add(AdminUser(username=username, password_hash=hash_password(password)))
        self.db.commit()
        return "created"


def bootstrap_admin(db: Session) -> None:
    """On startup, create the first admin from ADMIN_USERNAME / ADMIN_PASSWORD if no admin exists."""
    settings = get_settings()
    if Repository(AdminUser, db).count():
        return
    if not (settings.admin_username and settings.admin_password):
        log.warning("No admin account exists. Set ADMIN_USERNAME and ADMIN_PASSWORD, or run `python -m app.cli create-admin`.")
        return
    AuthService(db).ensure_admin(settings.admin_username, settings.admin_password)
    log.info("Created admin account %r", settings.admin_username)
