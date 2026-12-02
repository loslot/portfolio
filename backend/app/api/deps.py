from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import AuthError
from app.db.session import get_db
from app.models import AdminUser
from app.services.auth_service import AuthService

DB = Annotated[Session, Depends(get_db)]

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}
CSRF_HEADER = "x-requested-with"


def get_current_admin(request: Request, db: DB) -> AdminUser:
    """Accept the session cookie (browser) or a Bearer token (scripts)."""
    auth = request.headers.get("authorization", "")
    if auth.lower().startswith("bearer "):
        return AuthService(db).user_from_token(auth[7:].strip())

    token = request.cookies.get(get_settings().cookie_name)
    user = AuthService(db).user_from_token(token)
    # Cookie sessions are SameSite=Strict; additionally require a custom header on writes,
    # which cross-site HTML forms cannot send.
    if request.method not in SAFE_METHODS and not request.headers.get(CSRF_HEADER):
        raise AuthError("Missing X-Requested-With header")
    return user


CurrentAdmin = Annotated[AdminUser, Depends(get_current_admin)]


def client_key(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"
