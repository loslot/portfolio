"""document settings (CV / cover letter defaults) + clear the dead /cv.pdf link

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-02 14:00:00
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "document_settings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("cv", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("cover_letter", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    # The legacy site pointed at /cv.pdf, a file that never existed: the download returned a 404 page.
    op.execute("UPDATE profile SET cv_url = NULL WHERE cv_url = '/cv.pdf'")


def downgrade() -> None:
    op.drop_table("document_settings")
