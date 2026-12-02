"""CRUD business logic shared by every portfolio resource."""

from typing import Any, Generic, TypeVar

from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import BadRequestError, ConflictError, NotFoundError
from app.models import (
    ActivityPhoto,
    Award,
    Base,
    Certificate,
    Education,
    Experience,
    Profile,
    Project,
    ProjectLink,
    SkillCategory,
    SocialLink,
    Technology,
)
from app.repositories.base import Repository
from app.services import upload_service

M = TypeVar("M", bound=Base)


class CrudService(Generic[M]):
    model: type[M]
    label: str = "Item"
    asset_fields: tuple[str, ...] = ()

    def __init__(self, db: Session):
        self.db = db
        self.repo = Repository(self.model, db)

    # -- hooks --------------------------------------------------------------
    def _validate(self, data: dict[str, Any]) -> None:  # pragma: no cover - default no-op
        pass

    def _apply(self, obj: M, data: dict[str, Any]) -> None:
        for key, value in data.items():
            setattr(obj, key, value)

    # -- queries ------------------------------------------------------------
    def list(self, *, published_only: bool = False) -> list[M]:
        return self.repo.list(published_only=published_only)

    def get(self, id_: int) -> M:
        obj = self.repo.get(id_)
        if obj is None:
            raise NotFoundError(f"{self.label} {id_} not found")
        return obj

    # -- commands -----------------------------------------------------------
    def _commit(self) -> None:
        try:
            self.db.commit()
        except IntegrityError as exc:
            self.db.rollback()
            raise ConflictError(f"{self.label} conflicts with existing data") from exc

    def create(self, payload: BaseModel) -> M:
        data = payload.model_dump()
        self._validate(data)
        obj = self.model()
        self._apply(obj, data)
        self.repo.add(obj)
        self._commit()
        self.db.refresh(obj)
        return obj

    def update(self, id_: int, payload: BaseModel) -> M:
        obj = self.get(id_)
        data = payload.model_dump()
        self._validate(data)
        old_assets = [getattr(obj, f) for f in self.asset_fields]
        self._apply(obj, data)
        self.db.flush()
        upload_service.remove_if_orphaned(self.db, *old_assets)
        self._commit()
        self.db.refresh(obj)
        return obj

    def set_published(self, id_: int, published: bool) -> M:
        obj = self.get(id_)
        obj.published = published  # type: ignore[attr-defined]
        self._commit()
        self.db.refresh(obj)
        return obj

    def delete(self, id_: int) -> None:
        obj = self.get(id_)
        old_assets = [getattr(obj, f) for f in self.asset_fields]
        self.repo.delete(obj)
        upload_service.remove_if_orphaned(self.db, *old_assets)
        self._commit()


class ProjectService(CrudService[Project]):
    model = Project
    label = "Project"
    asset_fields = ("image_url",)

    def _apply(self, obj: Project, data: dict[str, Any]) -> None:
        links = data.pop("links", None)
        super()._apply(obj, data)
        if links is not None:
            obj.links = [ProjectLink(label=l["label"], url=l["url"], sort_order=i) for i, l in enumerate(links)]


class TechnologyService(CrudService[Technology]):
    model = Technology
    label = "Technology"
    asset_fields = ("logo_url",)

    def _validate(self, data: dict[str, Any]) -> None:
        if "category_id" in data and self.db.get(SkillCategory, data["category_id"]) is None:
            raise BadRequestError("Selected skill category does not exist")


class SkillCategoryService(CrudService[SkillCategory]):
    model = SkillCategory
    label = "Skill category"

    def delete(self, id_: int) -> None:
        if Repository(Technology, self.db).count_where(category_id=id_):
            raise ConflictError("Move or delete the technologies in this category first")
        super().delete(id_)


class CertificateService(CrudService[Certificate]):
    model = Certificate
    label = "Certificate"
    asset_fields = ("image_url",)


class AwardService(CrudService[Award]):
    model = Award
    label = "Award"
    asset_fields = ("image_url",)


class ActivityPhotoService(CrudService[ActivityPhoto]):
    model = ActivityPhoto
    label = "Activity photo"
    asset_fields = ("image_url",)


class EducationService(CrudService[Education]):
    model = Education
    label = "Education"


class ExperienceService(CrudService[Experience]):
    model = Experience
    label = "Experience"


class SocialLinkService(CrudService[SocialLink]):
    model = SocialLink
    label = "Social link"


class ProfileService:
    def __init__(self, db: Session):
        self.db = db

    def get(self) -> Profile:
        profile = self.db.get(Profile, 1)
        if profile is None:
            raise NotFoundError("Profile has not been created")
        return profile

    def update(self, payload: BaseModel) -> Profile:
        profile = self.db.get(Profile, 1) or Profile(id=1)
        old = [profile.photo_url, profile.cv_url]
        for key, value in payload.model_dump().items():
            setattr(profile, key, value)
        self.db.add(profile)
        self.db.flush()
        upload_service.remove_if_orphaned(self.db, *old)
        self.db.commit()
        self.db.refresh(profile)
        return profile


# name used in URLs -> service class
RESOURCE_SERVICES: dict[str, type[CrudService]] = {
    "projects": ProjectService,
    "technologies": TechnologyService,
    "skill-categories": SkillCategoryService,
    "certificates": CertificateService,
    "awards": AwardService,
    "activities": ActivityPhotoService,
    "education": EducationService,
    "experiences": ExperienceService,
    "social-links": SocialLinkService,
}
