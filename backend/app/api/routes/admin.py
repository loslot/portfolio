"""Authenticated admin endpoints: CRUD for every resource, profile, uploads and stats."""

from fastapi import APIRouter, Depends, File, Response, UploadFile, status
from pydantic import BaseModel, create_model

from app.api.deps import DB, CurrentAdmin, get_current_admin
from app.schemas import (
    ActivityPhotoIn,
    ActivityPhotoOut,
    AwardIn,
    AwardOut,
    CertificateIn,
    CertificateOut,
    DocumentsIn,
    DocumentsOut,
    EducationIn,
    EducationOut,
    ExperienceIn,
    ExperienceOut,
    ProfileIn,
    ProfileOut,
    ProjectIn,
    ProjectOut,
    PublishIn,
    SkillCategoryIn,
    SkillCategoryOut,
    SocialLinkIn,
    SocialLinkOut,
    StatsOut,
    TechnologyIn,
    TechnologyOut,
    UploadOut,
)
from app.services import upload_service
from app.services.content_service import RESOURCE_SERVICES, ProfileService
from app.services.document_service import DocumentService
from app.services.portfolio_service import PortfolioService

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(get_current_admin)])


def _partial(model: type[BaseModel]) -> type[BaseModel]:
    """Same fields as `model` but all optional (for PATCH)."""
    fields = {name: (f.annotation | None, None) for name, f in model.model_fields.items()}
    return create_model(f"{model.__name__}Patch", __base__=model.__base__, **fields)  # type: ignore[call-overload]


def register(resource: str, schema_in: type[BaseModel], schema_out: type[BaseModel], *, publishable: bool = True):
    service_cls = RESOURCE_SERVICES[resource]
    schema_patch = _partial(schema_in)
    tag = [f"admin: {resource}"]

    @router.get(f"/{resource}", response_model=list[schema_out], tags=tag, name=f"list_{resource}")
    def list_items(db: DB):
        return service_cls(db).list()

    @router.post(f"/{resource}", response_model=schema_out, status_code=201, tags=tag, name=f"create_{resource}")
    def create_item(body: schema_in, db: DB):  # type: ignore[valid-type]
        return service_cls(db).create(body)

    @router.get(f"/{resource}/{{item_id}}", response_model=schema_out, tags=tag, name=f"get_{resource}")
    def get_item(item_id: int, db: DB):
        return service_cls(db).get(item_id)

    @router.put(f"/{resource}/{{item_id}}", response_model=schema_out, tags=tag, name=f"replace_{resource}")
    def replace_item(item_id: int, body: schema_in, db: DB):  # type: ignore[valid-type]
        return service_cls(db).update(item_id, body)

    @router.patch(f"/{resource}/{{item_id}}", response_model=schema_out, tags=tag, name=f"patch_{resource}")
    def patch_item(item_id: int, body: schema_patch, db: DB):  # type: ignore[valid-type]
        # Merge the sent fields onto the stored record and re-validate the whole thing,
        # so a PATCH can never leave a record in a state a PUT would reject.
        service = service_cls(db)
        current = schema_out.model_validate(service.get(item_id)).model_dump()
        merged = {k: current.get(k) for k in schema_in.model_fields} | body.model_dump(exclude_unset=True)
        if isinstance(merged.get("links"), list):
            merged["links"] = [{"label": l["label"], "url": l["url"]} for l in merged["links"]]
        return service.update(item_id, schema_in.model_validate(merged))

    @router.delete(f"/{resource}/{{item_id}}", status_code=204, tags=tag, name=f"delete_{resource}")
    def delete_item(item_id: int, db: DB):
        service_cls(db).delete(item_id)
        return Response(status_code=status.HTTP_204_NO_CONTENT)

    if publishable:

        @router.post(f"/{resource}/{{item_id}}/publish", response_model=schema_out, tags=tag, name=f"publish_{resource}")
        def publish_item(item_id: int, body: PublishIn, db: DB):
            return service_cls(db).set_published(item_id, body.published)


register("projects", ProjectIn, ProjectOut)
register("technologies", TechnologyIn, TechnologyOut)
register("skill-categories", SkillCategoryIn, SkillCategoryOut, publishable=False)
register("certificates", CertificateIn, CertificateOut)
register("awards", AwardIn, AwardOut)
register("activities", ActivityPhotoIn, ActivityPhotoOut)
register("education", EducationIn, EducationOut)
register("experiences", ExperienceIn, ExperienceOut)
register("social-links", SocialLinkIn, SocialLinkOut)


@router.get("/profile", response_model=ProfileOut, tags=["admin: profile"])
def get_profile(db: DB):
    return ProfileService(db).get()


@router.put("/profile", response_model=ProfileOut, tags=["admin: profile"])
def update_profile(body: ProfileIn, db: DB):
    return ProfileService(db).update(body)


@router.put("/documents", response_model=DocumentsOut, tags=["admin: documents"])
def save_documents(body: DocumentsIn, db: DB):
    """Save the CV / cover letter editor contents as the defaults visitors start from."""
    return DocumentService(db).save(body)


@router.get("/stats", response_model=StatsOut, tags=["admin"])
def stats(db: DB):
    return PortfolioService(db).stats()


@router.post("/uploads", response_model=UploadOut, status_code=201, tags=["admin"])
async def upload(_: CurrentAdmin, db: DB, file: UploadFile = File(...)):
    data = await file.read()
    url, name = upload_service.save_upload(db, data)
    return UploadOut(url=url, filename=name, size=len(data))
