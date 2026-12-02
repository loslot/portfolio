"""Read model for the public site and the admin dashboard summary."""

from sqlalchemy.orm import Session

from app.models import ActivityPhoto, Award, Certificate, Education, Experience, Project, SkillCategory, SocialLink, Technology
from app.repositories.base import Repository
from app.schemas import (
    ActivityPhotoOut,
    AwardOut,
    CertificateOut,
    EducationOut,
    ExperienceOut,
    PortfolioOut,
    ProfileOut,
    ProjectOut,
    ResourceCount,
    SkillGroupOut,
    SocialLinkOut,
    StatsOut,
    TechnologyOut,
)
from app.services import upload_service
from app.services.content_service import ProfileService

STAT_MODELS = {
    "projects": Project,
    "technologies": Technology,
    "certificates": Certificate,
    "awards": Award,
    "activities": ActivityPhoto,
    "education": Education,
    "experiences": Experience,
    "social-links": SocialLink,
}


class PortfolioService:
    def __init__(self, db: Session):
        self.db = db

    def public_portfolio(self) -> PortfolioOut:
        published = lambda model: Repository(model, self.db).list(published_only=True)  # noqa: E731

        techs = published(Technology)
        groups: list[SkillGroupOut] = []
        for cat in Repository(SkillCategory, self.db).list():
            items = [TechnologyOut.model_validate(t) for t in techs if t.category_id == cat.id]
            if items:
                groups.append(SkillGroupOut(id=cat.id, name=cat.name, sort_order=cat.sort_order, technologies=items))

        return PortfolioOut(
            profile=ProfileOut.model_validate(ProfileService(self.db).get()),
            social_links=[SocialLinkOut.model_validate(x) for x in published(SocialLink)],
            skills=groups,
            projects=[ProjectOut.model_validate(x) for x in published(Project)],
            certificates=[CertificateOut.model_validate(x) for x in published(Certificate)],
            awards=[AwardOut.model_validate(x) for x in published(Award)],
            activities=[ActivityPhotoOut.model_validate(x) for x in published(ActivityPhoto)],
            education=[EducationOut.model_validate(x) for x in published(Education)],
            experiences=[ExperienceOut.model_validate(x) for x in published(Experience)],
        )

    def stats(self) -> StatsOut:
        counts = {}
        for name, model in STAT_MODELS.items():
            repo = Repository(model, self.db)
            counts[name] = ResourceCount(total=repo.count(), published=repo.count(published_only=True))
        return StatsOut(counts=counts, uploads=upload_service.count_uploads(self.db))
