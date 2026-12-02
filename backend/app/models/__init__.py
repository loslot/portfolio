"""SQLAlchemy ORM models — the shape of the data tier (PostgreSQL)."""

from datetime import datetime

from sqlalchemy import (
    ARRAY,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    LargeBinary,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class ContentMixin(TimestampMixin):
    """Fields shared by every item shown on the public portfolio."""

    id: Mapped[int] = mapped_column(primary_key=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    published: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true", index=True)


class AdminUser(TimestampMixin, Base):
    __tablename__ = "admin_users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String(64), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    # Bumped on password change so existing sessions are invalidated.
    token_version: Mapped[int] = mapped_column(Integer, default=0, server_default="0")


class Profile(TimestampMixin, Base):
    """Single row (id = 1): hero, about and contact information."""

    __tablename__ = "profile"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    site_title: Mapped[str] = mapped_column(String(160))
    meta_description: Mapped[str] = mapped_column(Text)
    roles: Mapped[list[str]] = mapped_column(ARRAY(String(120)), default=list)
    intro: Mapped[str] = mapped_column(Text)
    # [[text]] marks a highlighted phrase.
    about: Mapped[str] = mapped_column(Text)
    focus_items: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)
    photo_url: Mapped[str | None] = mapped_column(String(500))
    cv_url: Mapped[str | None] = mapped_column(String(500))
    cv_filename: Mapped[str | None] = mapped_column(String(160))
    email: Mapped[str | None] = mapped_column(String(254))
    timeline_title: Mapped[str] = mapped_column(String(160), default="My timeline")


class DocumentSettings(TimestampMixin, Base):
    """Single row (id = 1): saved defaults for the generated CV and cover letter (validated JSON)."""

    __tablename__ = "document_settings"

    id: Mapped[int] = mapped_column(primary_key=True)
    cv: Mapped[dict | None] = mapped_column(JSONB)
    cover_letter: Mapped[dict | None] = mapped_column(JSONB)
    # Which certificates / awards the "Certificates" PDF contains, in order, with optional edits.
    certificates: Mapped[list | None] = mapped_column(JSONB)


class SocialLink(ContentMixin, Base):
    __tablename__ = "social_links"

    label: Mapped[str] = mapped_column(String(60))
    url: Mapped[str] = mapped_column(String(500))


class SkillCategory(TimestampMixin, Base):
    __tablename__ = "skill_categories"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, server_default="0")

    technologies: Mapped[list["Technology"]] = relationship(
        back_populates="category", order_by="Technology.sort_order"
    )


class Technology(ContentMixin, Base):
    __tablename__ = "technologies"
    __table_args__ = (CheckConstraint("level BETWEEN 1 AND 3", name="ck_technologies_level"),)

    name: Mapped[str] = mapped_column(String(80))
    # 1 = Learning, 2 = Comfortable, 3 = Strong
    level: Mapped[int] = mapped_column(Integer, default=2)
    logo_url: Mapped[str | None] = mapped_column(String(500))
    invert_logo: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    category_id: Mapped[int] = mapped_column(ForeignKey("skill_categories.id", ondelete="RESTRICT"), index=True)

    category: Mapped[SkillCategory] = relationship(back_populates="technologies")


class Project(ContentMixin, Base):
    __tablename__ = "projects"

    name: Mapped[str] = mapped_column(String(160))
    category: Mapped[str] = mapped_column(String(60))
    image_url: Mapped[str | None] = mapped_column(String(500))
    description: Mapped[str] = mapped_column(Text)
    stack: Mapped[list[str]] = mapped_column(ARRAY(String(60)), default=list)

    links: Mapped[list["ProjectLink"]] = relationship(
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="ProjectLink.sort_order",
        lazy="selectin",
    )


class ProjectLink(Base):
    __tablename__ = "project_links"

    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    label: Mapped[str] = mapped_column(String(40))
    url: Mapped[str] = mapped_column(String(500))
    sort_order: Mapped[int] = mapped_column(Integer, default=0, server_default="0")

    project: Mapped[Project] = relationship(back_populates="links")


class Certificate(ContentMixin, Base):
    __tablename__ = "certificates"

    title: Mapped[str] = mapped_column(String(160))
    issuer: Mapped[str] = mapped_column(String(160))
    year: Mapped[str | None] = mapped_column(String(20))
    image_url: Mapped[str | None] = mapped_column(String(500))
    credential_url: Mapped[str | None] = mapped_column(String(500))


class Award(ContentMixin, Base):
    __tablename__ = "awards"

    title: Mapped[str] = mapped_column(String(160))
    issuer: Mapped[str] = mapped_column(String(160))
    year: Mapped[str | None] = mapped_column(String(20))
    description: Mapped[str | None] = mapped_column(Text)
    image_url: Mapped[str | None] = mapped_column(String(500))
    url: Mapped[str | None] = mapped_column(String(500))


class ActivityPhoto(ContentMixin, Base):
    """A photo from a social activity or event, shown as a page of the photo book."""

    __tablename__ = "activity_photos"

    title: Mapped[str] = mapped_column(String(160))
    date: Mapped[str | None] = mapped_column(String(20))
    caption: Mapped[str | None] = mapped_column(Text)
    image_url: Mapped[str] = mapped_column(String(500))


class Education(ContentMixin, Base):
    __tablename__ = "education"

    short_name: Mapped[str] = mapped_column(String(60))
    full_name: Mapped[str] = mapped_column(String(255))
    description: Mapped[str] = mapped_column(Text)
    is_current: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")


class Experience(ContentMixin, Base):
    """An entry of the experience timeline (e.g. "2024 — Starting out")."""

    __tablename__ = "experiences"

    period: Mapped[str] = mapped_column(String(40))
    title: Mapped[str] = mapped_column(String(160))
    items: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list)


class Upload(Base):
    """An uploaded image or PDF, stored in the database so it survives redeploys on hosts without a
    persistent disk (e.g. Render). Served at /uploads/<name>."""

    __tablename__ = "uploads"

    name: Mapped[str] = mapped_column(String(64), primary_key=True)
    content_type: Mapped[str] = mapped_column(String(64))
    size: Mapped[int] = mapped_column(Integer)
    data: Mapped[bytes] = mapped_column(LargeBinary)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
