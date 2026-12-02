"""Password hashing and JWT session tokens."""

from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.core.config import get_settings

ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=12)).decode()


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode()[:72], password_hash.encode())
    except ValueError:
        return False


# A valid hash to compare against when the user does not exist (keeps timing uniform).
DUMMY_HASH = hash_password("timing-equaliser")


def create_access_token(username: str, token_version: int) -> tuple[str, int]:
    settings = get_settings()
    ttl = settings.access_token_expire_minutes * 60
    now = datetime.now(UTC)
    payload = {"sub": username, "ver": token_version, "iat": now, "exp": now + timedelta(seconds=ttl)}
    return jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM), ttl


def decode_access_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, get_settings().secret_key, algorithms=[ALGORITHM], options={"require": ["exp", "sub"]})
    except jwt.PyJWTError:
        return None
