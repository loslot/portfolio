"""Image / document uploads, stored in the `uploads` table and served at /uploads/<name>."""

import io
import secrets

from PIL import Image, UnidentifiedImageError
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import BadRequestError
from app.models import (
    ActivityPhoto,
    Award,
    Certificate,
    Profile,
    Project,
    Technology,
    Upload,
)

UPLOAD_PREFIX = "/uploads/"
IMAGE_FORMATS = {"PNG": ".png", "JPEG": ".jpg", "WEBP": ".webp", "GIF": ".gif"}
CONTENT_TYPES = {".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".pdf": "application/pdf"}

# Every column that may point at an uploaded file.
ASSET_COLUMNS = [
    Project.image_url,
    Certificate.image_url,
    Award.image_url,
    ActivityPhoto.image_url,
    Technology.logo_url,
    Profile.photo_url,
    Profile.cv_url,
]



def _detect(data: bytes) -> str:
    """Return the file extension for allowed content, judged by the bytes — never by the client's claim."""
    if data.startswith(b"%PDF-"):
        return ".pdf"
    try:
        with Image.open(io.BytesIO(data)) as img:
            fmt = img.format
            img.verify()
    except (UnidentifiedImageError, OSError, SyntaxError) as exc:
        raise BadRequestError("Unsupported file. Upload a PNG, JPEG, WebP, GIF image or a PDF.") from exc
    if fmt not in IMAGE_FORMATS:
        raise BadRequestError(f"Unsupported image format {fmt}. Use PNG, JPEG, WebP or GIF.")
    return IMAGE_FORMATS[fmt]


def save_upload(db: Session, data: bytes) -> tuple[str, str]:
    limit = get_settings().max_upload_mb * 1024 * 1024
    if not data:
        raise BadRequestError("The file is empty.")
    if len(data) > limit:
        raise BadRequestError(f"File is larger than {get_settings().max_upload_mb} MB.")
    ext = _detect(data)
    name = secrets.token_hex(16) + ext
    db.add(Upload(name=name, content_type=CONTENT_TYPES[ext], size=len(data), data=data))
    db.commit()
    return UPLOAD_PREFIX + name, name


def get_upload(db: Session, name: str) -> Upload | None:
    return db.get(Upload, name)


def count_uploads(db: Session) -> int:
    return db.scalar(select(func.count()).select_from(Upload)) or 0


def _is_referenced(db: Session, url: str) -> bool:
    for col in ASSET_COLUMNS:
        if db.scalar(select(func.count()).where(col == url)):
            return True
    return False


def remove_if_orphaned(db: Session, *urls: str | None) -> None:
    """Delete uploads that no record references any more. Call after the change is flushed; the
    delete is part of the caller's transaction."""
    for url in urls:
        if not url or not url.startswith(UPLOAD_PREFIX):
            continue
        if _is_referenced(db, url):
            continue
        db.execute(delete(Upload).where(Upload.name == url.removeprefix(UPLOAD_PREFIX)))
