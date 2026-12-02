"""FastAPI application tier."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import ValidationError
from sqlalchemy import text

from app.api.routes import admin, auth, public
from app.core.config import get_settings
from app.core.errors import AppError
from app.db.session import SessionLocal
from app.services.auth_service import bootstrap_admin
from app.services.upload_service import get_upload

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
log = logging.getLogger("app")


@asynccontextmanager
async def lifespan(_: FastAPI):
    with SessionLocal() as db:
        bootstrap_admin(db)
    yield


settings = get_settings()
app = FastAPI(
    title="Los Portfolio API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    redoc_url=None,
)

if settings.cors_origin_list:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


@app.exception_handler(AppError)
async def app_error_handler(_: Request, exc: AppError):
    return JSONResponse({"detail": exc.message}, status_code=exc.status_code)


@app.exception_handler(ValidationError)
async def pydantic_error_handler(_: Request, exc: ValidationError):
    errors = jsonable_encoder(exc.errors(include_url=False, include_context=False))
    return JSONResponse({"detail": errors}, status_code=422)


@app.exception_handler(RequestValidationError)
async def request_validation_handler(_: Request, exc: RequestValidationError):
    errors = jsonable_encoder([{k: v for k, v in e.items() if k in ("loc", "msg", "type")} for e in exc.errors()])
    return JSONResponse({"detail": errors}, status_code=422)


@app.exception_handler(Exception)
async def unhandled_handler(_: Request, exc: Exception):
    log.exception("Unhandled error", exc_info=exc)
    return JSONResponse({"detail": "Internal server error"}, status_code=500)


app.include_router(public.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(admin.router, prefix="/api")


@app.get("/api/health", tags=["health"])
def health():
    with SessionLocal() as db:
        db.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}


@app.get("/uploads/{name}", tags=["uploads"], include_in_schema=False)
def serve_upload(name: str, request: Request):
    with SessionLocal() as db:
        item = get_upload(db, name)
        if item is None:
            return JSONResponse({"detail": "Not found"}, status_code=404)
        # Names are random and never reused, so the content behind a URL never changes.
        headers = {
            "Cache-Control": "public, max-age=31536000, immutable",
            "ETag": f'"{item.name}"',
            "X-Content-Type-Options": "nosniff",
        }
        if request.headers.get("if-none-match") == headers["ETag"]:
            return Response(status_code=304, headers=headers)
        return Response(content=item.data, media_type=item.content_type, headers=headers)
