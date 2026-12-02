"""activity photos (social activities photo book)

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-02 12:00:00
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "activity_photos",
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("date", sa.String(length=20), nullable=True),
        sa.Column("caption", sa.Text(), nullable=True),
        sa.Column("image_url", sa.String(length=500), nullable=False),
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("sort_order", sa.Integer(), server_default="0", nullable=False),
        sa.Column("published", sa.Boolean(), server_default="true", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_activity_photos_published"), "activity_photos", ["published"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_activity_photos_published"), table_name="activity_photos")
    op.drop_table("activity_photos")
