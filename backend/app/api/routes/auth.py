from fastapi import APIRouter, Request, Response, status

from app.api.deps import DB, CurrentAdmin, client_key
from app.core.config import get_settings
from app.schemas import AdminOut, ChangePasswordIn, LoginIn
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_cookie(response: Response, token: str, max_age: int) -> None:
    s = get_settings()
    response.set_cookie(
        s.cookie_name, token, max_age=max_age, httponly=True, secure=s.cookie_secure, samesite="strict", path="/"
    )


@router.post("/login", response_model=AdminOut)
def login(body: LoginIn, request: Request, response: Response, db: DB):
    user, token, ttl = AuthService(db).login(body.username, body.password, client_key(request))
    _set_cookie(response, token, ttl)
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response):
    response.delete_cookie(get_settings().cookie_name, path="/")


@router.get("/me", response_model=AdminOut)
def me(admin: CurrentAdmin):
    return admin


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(body: ChangePasswordIn, admin: CurrentAdmin, response: Response, db: DB):
    AuthService(db).change_password(admin, body.current_password, body.new_password)
    response.delete_cookie(get_settings().cookie_name, path="/")
