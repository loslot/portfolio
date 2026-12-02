"""uploads: store uploaded files in the database instead of on disk

Hosts like Render have no persistent disk on the free plan, so files written to /app/uploads
vanish on every redeploy. Uploads now live in the `uploads` table. Any files already in
UPLOAD_DIR are imported so existing /uploads/<name> URLs keep working.

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-02 16:00:00
"""
import re
from collections.abc import Sequence
from pathlib import Path

import sqlalchemy as sa

from alembic import op
from app.core.config import get_settings

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

CONTENT_TYPES = {".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".pdf": "application/pdf"}
NAME = re.compile(r"^[0-9a-f]{32}\.(png|jpg|webp|gif|pdf)$")


def upgrade() -> None:
    uploads = op.create_table(
        "uploads",
        sa.Column("name", sa.String(64), primary_key=True),
        sa.Column("content_type", sa.String(64), nullable=False),
        sa.Column("size", sa.Integer(), nullable=False),
        sa.Column("data", sa.LargeBinary(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    folder = Path(get_settings().upload_dir)
    if not folder.is_dir():
        return
    rows = []
    for f in sorted(folder.iterdir()):
        if f.is_file() and NAME.match(f.name):
            data = f.read_bytes()
            rows.append({"name": f.name, "content_type": CONTENT_TYPES[f.suffix], "size": len(data), "data": data})
    if rows:
        op.bulk_insert(uploads, rows)


def downgrade() -> None:
    op.drop_table("uploads")
