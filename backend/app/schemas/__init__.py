"""Pydantic schemas: request validation and response serialisation."""

import re
from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, EmailStr, Field

# --------------------------------------------------------------------------- helpers

_URL_RE = re.compile(r"^(https?://[^\s<>\"']+|mailto:[^\s<>\"']+|#[\w-]*|/(?!/)[^\s<>\"']*)$", re.I)
_ASSET_RE = re.compile(r"^(https?://[^\s<>\"']+|/(?!/)[^\s<>\"']*)$", re.I)


def _blank_to_none(v: object) -> object:
    if isinstance(v, str) and not v.strip():
        return None
    return v


def _check_link(v: str) -> str:
    if not _URL_RE.match(v):
        raise ValueError("must be an http(s) URL, a mailto: link, a #anchor or a /path")
    return v


def _check_asset(v: str) -> str:
    if not _ASSET_RE.match(v):
        raise ValueError("must be an http(s) URL or a /path")
    return v


def _clean_list(v: list[str]) -> list[str]:
    seen: list[str] = []
    for item in v:
        item = item.strip()
        if item and item not in seen:
            seen.append(item)
    return seen


Link = Annotated[str, Field(min_length=1, max_length=500), AfterValidator(_check_link)]
OptLink = Annotated[Link | None, BeforeValidator(_blank_to_none)]
OptAsset = Annotated[
    Annotated[str, Field(max_length=500), AfterValidator(_check_asset)] | None,
    BeforeValidator(_blank_to_none),
]
def OptStr(max_length: int):  # noqa: N802 - type factory
    return Annotated[Annotated[str, Field(max_length=max_length)] | None, BeforeValidator(_blank_to_none)]
Tag = Annotated[str, Field(max_length=60)]
TagList = Annotated[list[Tag], Field(max_length=30), AfterValidator(_clean_list)]
TextList = Annotated[list[Annotated[str, Field(max_length=2000)]], Field(max_length=50), AfterValidator(_clean_list)]


class In(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ContentIn(In):
    sort_order: int = Field(0, ge=-10000, le=10000)
    published: bool = True


class ContentOut(Out):
    id: int
    sort_order: int
    published: bool
    created_at: datetime
    updated_at: datetime


class PublishIn(In):
    published: bool


# --------------------------------------------------------------------------- auth


class LoginIn(In):
    username: str = Field(min_length=1, max_length=64)
    password: str = Field(min_length=1, max_length=128)


class AdminOut(Out):
    id: int
    username: str


class ChangePasswordIn(In):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=10, max_length=72)


# --------------------------------------------------------------------------- profile


class ProfileIn(In):
    name: str = Field(min_length=1, max_length=120)
    site_title: str = Field(min_length=1, max_length=160)
    meta_description: str = Field(min_length=1, max_length=500)
    roles: TextList = []
    intro: str = Field(min_length=1, max_length=2000)
    about: str = Field(min_length=1, max_length=5000)
    focus_items: TextList = []
    photo_url: OptAsset = None
    cv_url: OptAsset = None
    cv_filename: OptStr(160) = None
    email: Annotated[EmailStr | None, BeforeValidator(_blank_to_none)] = None
    timeline_title: str = Field("My timeline", min_length=1, max_length=160)


class ProfileOut(Out):
    name: str
    site_title: str
    meta_description: str
    roles: list[str]
    intro: str
    about: str
    focus_items: list[str]
    photo_url: str | None
    cv_url: str | None
    cv_filename: str | None
    email: str | None
    timeline_title: str
    updated_at: datetime


# --------------------------------------------------------------------------- social links


class SocialLinkIn(ContentIn):
    label: str = Field(min_length=1, max_length=60)
    url: Link


class SocialLinkOut(ContentOut):
    label: str
    url: str


# --------------------------------------------------------------------------- skills


class SkillCategoryIn(In):
    name: str = Field(min_length=1, max_length=80)
    sort_order: int = Field(0, ge=-10000, le=10000)


class SkillCategoryOut(Out):
    id: int
    name: str
    sort_order: int


class TechnologyIn(ContentIn):
    name: str = Field(min_length=1, max_length=80)
    level: int = Field(2, ge=1, le=3)
    logo_url: OptAsset = None
    invert_logo: bool = False
    category_id: int = Field(gt=0)


class TechnologyOut(ContentOut):
    name: str
    level: int
    logo_url: str | None
    invert_logo: bool
    category_id: int


class SkillGroupOut(SkillCategoryOut):
    technologies: list[TechnologyOut]


# --------------------------------------------------------------------------- projects


class ProjectLinkIn(In):
    label: str = Field(min_length=1, max_length=40)
    url: Link


class ProjectLinkOut(Out):
    id: int
    label: str
    url: str


class ProjectIn(ContentIn):
    name: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=60)
    image_url: OptAsset = None
    description: str = Field(min_length=1, max_length=4000)
    stack: TagList = []
    links: Annotated[list[ProjectLinkIn], Field(max_length=10)] = []


class ProjectOut(ContentOut):
    name: str
    category: str
    image_url: str | None
    description: str
    stack: list[str]
    links: list[ProjectLinkOut]


# --------------------------------------------------------------------------- certificates / awards

Year = Annotated[
    Annotated[str, Field(max_length=20, pattern=r"^[\w .\-–—/]+$")] | None, BeforeValidator(_blank_to_none)
]


class CertificateIn(ContentIn):
    title: str = Field(min_length=1, max_length=160)
    issuer: str = Field(min_length=1, max_length=160)
    year: Year = None
    image_url: OptAsset = None
    credential_url: OptLink = None


class CertificateOut(ContentOut):
    title: str
    issuer: str
    year: str | None
    image_url: str | None
    credential_url: str | None


class AwardIn(ContentIn):
    title: str = Field(min_length=1, max_length=160)
    issuer: str = Field(min_length=1, max_length=160)
    year: Year = None
    description: OptStr(4000) = None
    image_url: OptAsset = None
    url: OptLink = None


class AwardOut(ContentOut):
    title: str
    issuer: str
    year: str | None
    description: str | None
    image_url: str | None
    url: str | None


# --------------------------------------------------------------------------- social activities (photo book)

RequiredAsset = Annotated[str, Field(min_length=1, max_length=500), AfterValidator(_check_asset)]


class ActivityPhotoIn(ContentIn):
    title: str = Field(min_length=1, max_length=160)
    date: Year = None
    caption: OptStr(1000) = None
    image_url: RequiredAsset


class ActivityPhotoOut(ContentOut):
    title: str
    date: str | None
    caption: str | None
    image_url: str


# --------------------------------------------------------------------------- education / experience


class EducationIn(ContentIn):
    short_name: str = Field(min_length=1, max_length=60)
    full_name: str = Field(min_length=1, max_length=255)
    description: str = Field(min_length=1, max_length=4000)
    is_current: bool = False


class EducationOut(ContentOut):
    short_name: str
    full_name: str
    description: str
    is_current: bool


class ExperienceIn(ContentIn):
    period: str = Field(min_length=1, max_length=40)
    title: str = Field(min_length=1, max_length=160)
    items: TextList = []


class ExperienceOut(ContentOut):
    period: str
    title: str
    items: list[str]


# --------------------------------------------------------------------------- generated documents (CV / cover letter)


def _S(n: int):  # noqa: N802 - bounded, trimmed string with a default
    return Annotated[str, Field(max_length=n)]


class _Doc(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="ignore")


class CvLevelItem(_Doc):
    name: _S(80) = ""
    level: int = Field(default=70, ge=0, le=100)


class CvExperience(_Doc):
    organization: _S(160) = ""
    role: _S(160) = ""
    location: _S(120) = ""
    start: _S(40) = ""
    end: _S(40) = ""
    description: _S(2000) = ""


class CvEducation(_Doc):
    institution: _S(200) = ""
    degree: _S(200) = ""
    start: _S(40) = ""
    end: _S(40) = ""
    details: _S(600) = ""


class CvReference(_Doc):
    name: _S(120) = ""
    title: _S(160) = ""
    company: _S(160) = ""
    phone: _S(60) = ""
    email: _S(160) = ""


CvSection = Literal["about", "contact", "languages", "expertise", "interests", "experience", "education", "skills", "references"]


class CvDocument(_Doc):
    hidden: list[CvSection] = Field(default=[], max_length=9)
    name: _S(120) = ""
    role: _S(160) = ""
    about: _S(2000) = ""
    phone: _S(60) = ""
    email: _S(160) = ""
    location: _S(200) = ""
    website: _S(200) = ""
    languages: list[CvLevelItem] = Field(default=[], max_length=10)
    expertise: list[_S(80)] = Field(default=[], max_length=20)
    interests: list[_S(80)] = Field(default=[], max_length=20)
    experience: list[CvExperience] = Field(default=[], max_length=15)
    education: list[CvEducation] = Field(default=[], max_length=10)
    skills: list[CvLevelItem] = Field(default=[], max_length=30)
    references: list[CvReference] = Field(default=[], max_length=4)


class CoverLetterDocument(_Doc):
    sender_name: _S(120) = ""
    sender_role: _S(160) = ""
    phone: _S(60) = ""
    email: _S(160) = ""
    address: _S(300) = ""
    website: _S(200) = ""
    date: _S(60) = ""
    recipient_name: _S(120) = ""
    recipient_title: _S(160) = ""
    recipient_company: _S(160) = ""
    recipient_address: _S(300) = ""
    salutation: _S(160) = ""
    paragraphs: list[_S(3000)] = Field(default=[], max_length=12)
    closing: _S(80) = ""
    signature_name: _S(120) = ""


class CertificateSetting(_Doc):
    key: str = Field(pattern=r"^[ca]\d{1,9}$")  # c<id> = certificate, a<id> = award
    include: bool = True
    title: _S(200) = ""
    issuer: _S(200) = ""
    date: _S(40) = ""
    notes: _S(1000) = ""


class DocumentsIn(BaseModel):
    cv: CvDocument | None = None
    cover_letter: CoverLetterDocument | None = None
    certificates: list[CertificateSetting] | None = Field(default=None, max_length=100)


class DocumentsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    cv: CvDocument | None = None
    cover_letter: CoverLetterDocument | None = None
    certificates: list[CertificateSetting] | None = None
    updated_at: datetime | None = None


# --------------------------------------------------------------------------- aggregate


class PortfolioOut(BaseModel):
    profile: ProfileOut
    social_links: list[SocialLinkOut]
    skills: list[SkillGroupOut]
    projects: list[ProjectOut]
    certificates: list[CertificateOut]
    awards: list[AwardOut]
    activities: list[ActivityPhotoOut]
    education: list[EducationOut]
    experiences: list[ExperienceOut]


class ResourceCount(BaseModel):
    total: int
    published: int


class StatsOut(BaseModel):
    counts: dict[str, ResourceCount]
    uploads: int


class UploadOut(BaseModel):
    url: str
    filename: str
    size: int
