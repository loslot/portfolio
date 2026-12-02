"""Migrate the content of the original static site (legacy/index.html) into the database.

Every value below is copied verbatim from legacy/index.html so the new site shows exactly
the same information. Runs once; after that the admin dashboard is the source of truth.

Revision ID: 0002
Revises: 0001
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def dv(name: str, variant: str = "original") -> str:
    return f"https://cdn.jsdelivr.net/gh/devicons/devicon@v2.16.0/icons/{name}/{name}-{variant}.svg"


def si(name: str) -> str:
    return f"https://cdn.jsdelivr.net/npm/simple-icons@11.0.0/icons/{name}.svg"


PROFILE = {
    "id": 1,
    "name": "Los",
    "site_title": "lotlos-portfolio",
    "meta_description": "Portfolio of Los, a full-stack developer and ISTAD student from Cambodia.",
    "roles": ["Full-Stack Developer", "Computer Science", "AI Engineering"],
    "intro": (
        "Student at NU & ISTAD in Cambodia majoring in IT field. I am passionate about creating innovative "
        "solutions and continuously expanding my knowledge in the field of technology."
    ),
    "about": (
        "I’m a [[Full-Stack Developer]] and aspiring [[AI Engineer]] from Cambodia. I build modern web "
        "applications, desktop tools, and intelligent systems, combining software engineering with AI "
        "technologies to solve real-world problems."
    ),
    "focus_items": [
        "building scalable full-stack applications",
        "exploring AI, machine learning, and intelligent systems",
        "integrating AI into practical software solutions",
        "designing clean, intuitive user experiences",
        "turning ideas into real-world products",
    ],
    "photo_url": "/profile/photo.png",
    "cv_url": "/cv.pdf",
    "cv_filename": "Los-CV.pdf",
    "email": "loslot100604@gmail.com",
    "timeline_title": "My timeline",
}

SOCIAL_LINKS = [
    ("GitHub", "https://github.com/loslot"),
    ("Telegram", "https://t.me/your-username"),
    ("Facebook", "https://facebook.com/your-username"),
    ("LinkedIn", "https://linkedin.com/in/your-username"),
]

# (category, [(name, level, logo, invert_logo)])  — 1 = Learning, 2 = Comfortable, 3 = Strong
SKILLS = [
    ("machine_learning", [("Pandas", 3, dv("pandas"), True), ("NumPy", 2, dv("numpy"), False),
                          ("Scikit-learn", 2, dv("scikitlearn"), False), ("Pytorch", 2, dv("pytorch"), False)]),
    ("languages", [("Python", 3, dv("python"), False), ("C++", 2, dv("cplusplus"), False),
                   ("JavaScript", 2, dv("javascript"), False), ("Java", 2, dv("java"), False)]),
    ("web_frontend", [("HTML", 3, dv("html5"), False), ("CSS", 3, dv("css3"), False),
                      ("Tailwind CSS", 2, dv("tailwindcss"), False), ("Next.js", 2, dv("nextjs"), False),
                      ("Bootstrap", 2, dv("bootstrap"), False), ("React", 2, dv("react"), False),
                      ("Vue.js", 2, dv("vuejs"), False), ("Redux", 2, dv("redux"), False),
                      ("Motion", 2, dv("motion"), False)]),
    ("backend_services", [("FastAPI", 2, dv("fastapi"), False), ("Flask", 2, dv("flask"), True),
                          ("REST APIs", 2, None, False)]),
    ("databases", [("PostgreSQL", 2, dv("postgresql"), False), ("PHP", 2, dv("php"), False),
                   ("Laravel", 2, dv("laravel"), False), ("Google Sheets", 2, si("googlesheets"), True)]),
    ("desktop_and_tools", [("PyQt6", 2, dv("qt"), False), ("Git", 2, dv("git"), False),
                           ("GitHub", 2, dv("github"), True), ("Arch Linux", 1, dv("archlinux"), False),
                           ("Vscode", 3, dv("vscode"), False), ("Intellij IDEA", 1, dv("intellij"), False),
                           ("Kaggle", 1, dv("kaggle"), False), ("Gitlab", 1, dv("gitlab"), False)]),
]

# The original list repeats these three certificates three times; kept as-is so nothing is lost.
_CERTS = [
    ("Full-Stack Web Development", "ISTAD", "2026", "/certs/full-stack.png"),
    ("YLP Graduation", "JCI Phnom Penh", "2026", "/certs/jci.png"),
    ("YLP Graduation", "JCI Phnom Penh", "2026", "/certs/ylp.png"),
]
CERTIFICATES = _CERTS * 3

PROJECTS = [
    ("DengMun ដឹងមុន", "Web", "/project/dengmun.png",
     "A Khmer-first scam checker. Paste a message, link, or number and see whether it looks like a scam.",
     ["Next.js", "FastAPI", "PostgreSQL"], [("Site", "#"), ("Code", "#")]),
    ("SastraCode", "Web", "/project/sastracode.png",
     "A Khmer-language coding education platform with its own branding and presentation decks.",
     ["Next.js", "Spring Boot", "PostgreSQL"], [("Site", "#")]),
    ("JobZ", "Web", "/project/jobz.png",
     "A job board with a homepage, reusable components, and custom styling.",
     ["Next.js", "API"], [("Site", "#"), ("Code", "#")]),
    ("LOSA SuperMart", "Web", "/project/losa-supermart.png",
     "A full-stack supermarket management system for products, sales, and records.",
     ["Flask", "Oracle XE", "Access"], [("Code", "#")]),
    ("IT Asset Tracker", "Desktop", "/project/it-asset-tracker.png",
     "A desktop tool that tracks IT equipment and syncs it to Google Sheets through an Apps Script REST API.",
     ["C++", "Google Sheets"], [("Code", "#")]),
    ("Fantasy Realm", "Game", "/project/fantasy-realm.png",
     "A fantasy RPG with combat, saved progress, and an admin mode.",
     ["Python", "PyQt6"], [("Code", "#")]),
]

EDUCATION = [
    ("NU", "Norton University(3rd Year Student)",
     "I am currently pursuing my bachelor's degree of computer science at Norton University.", True),
    ("ISTAD", "Institute of Science and Technology Advanced Development(ITE 3rd Generation)",
     "Current student at ISTAD, study Full-stack Web Development & AI Engineering.", True),
]

EXPERIENCES = [
    ("2024", "Starting out", ["Wrote my first lines of code."]),
    ("2025", "Learning the web", ["HTML, CSS, and JavaScript."]),
    ("2026", "Full-stack projects", ["Java, Spring Boot, Next.js, PostgreSQL and Docker Compose."]),
    ("Now", "ISTAD", ["AI Engineering, ML, DL, LLM, NLP, CNN, RNN, python, PyTorch, Pandas, NumPy, "
                      "Scikit-learn, FastAPI, Next.js."]),
]


def _t(name: str, *cols: str) -> sa.Table:
    return sa.table(name, *(sa.column(c) for c in cols))


def upgrade() -> None:
    conn = op.get_bind()

    op.bulk_insert(_t("profile", *PROFILE), [PROFILE])

    op.bulk_insert(_t("social_links", "label", "url", "sort_order", "published"),
                   [{"label": l, "url": u, "sort_order": i, "published": True} for i, (l, u) in enumerate(SOCIAL_LINKS)])

    for ci, (category, techs) in enumerate(SKILLS):
        cat_id = conn.execute(
            sa.text("INSERT INTO skill_categories (name, sort_order) VALUES (:n, :o) RETURNING id"),
            {"n": category, "o": ci},
        ).scalar_one()
        op.bulk_insert(
            _t("technologies", "name", "level", "logo_url", "invert_logo", "category_id", "sort_order", "published"),
            [{"name": n, "level": lv, "logo_url": logo, "invert_logo": inv, "category_id": cat_id,
              "sort_order": i, "published": True} for i, (n, lv, logo, inv) in enumerate(techs)],
        )

    op.bulk_insert(_t("certificates", "title", "issuer", "year", "image_url", "sort_order", "published"),
                   [{"title": t, "issuer": iss, "year": y, "image_url": img, "sort_order": i, "published": True}
                    for i, (t, iss, y, img) in enumerate(CERTIFICATES)])

    for pi, (name, cat, img, desc, stack, links) in enumerate(PROJECTS):
        pid = conn.execute(
            sa.text("INSERT INTO projects (name, category, image_url, description, stack, sort_order, published) "
                    "VALUES (:n, :c, :img, :d, :s, :o, true) RETURNING id"),
            {"n": name, "c": cat, "img": img, "d": desc, "s": stack, "o": pi},
        ).scalar_one()
        op.bulk_insert(_t("project_links", "project_id", "label", "url", "sort_order"),
                       [{"project_id": pid, "label": l, "url": u, "sort_order": i} for i, (l, u) in enumerate(links)])

    op.bulk_insert(_t("education", "short_name", "full_name", "description", "is_current", "sort_order", "published"),
                   [{"short_name": s, "full_name": f, "description": d, "is_current": c, "sort_order": i, "published": True}
                    for i, (s, f, d, c) in enumerate(EDUCATION)])

    op.bulk_insert(_t("experiences", "period", "title", "items", "sort_order", "published"),
                   [{"period": p, "title": t, "items": items, "sort_order": i, "published": True}
                    for i, (p, t, items) in enumerate(EXPERIENCES)])


def downgrade() -> None:
    for table in ("project_links", "projects", "technologies", "skill_categories", "certificates", "awards",
                  "education", "experiences", "social_links", "profile"):
        op.execute(f"DELETE FROM {table}")
