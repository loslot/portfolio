# Data tier — PostgreSQL

All portfolio content lives in PostgreSQL 17 (`db` service in `docker-compose.yml`), stored on
the named Docker volume `pgdata`, so it survives container restarts, rebuilds and redeploys.
Uploaded images / CV files live on the `uploads` volume (mounted into the backend).

The schema is owned by **Alembic migrations** in `backend/alembic/versions/`:

| Revision | What it does |
| --- | --- |
| `0001_initial_schema` | Creates every table, index and constraint below. |
| `0002_migrate_existing_content` | One-time import of everything from the original static site (`legacy/index.html`): profile, social links, 6 skill categories / 32 technologies, 9 certificates, 6 projects + links, 2 schools, 4 timeline entries. |

Migrations run automatically when the backend container starts (`alembic upgrade head`).
Because the content import is a migration, it runs exactly once — deleting an item in the
admin dashboard is never undone by a restart.

## Tables

```mermaid
erDiagram
    profile ||--o{ social_links : "shown in footer"
    skill_categories ||--o{ technologies : "category_id (RESTRICT)"
    projects ||--o{ project_links : "project_id (CASCADE)"

    profile { int id PK "always 1" text name text intro text about "[[x]] = highlight" text_arr roles text_arr focus_items varchar photo_url varchar cv_url varchar email }
    social_links { int id PK varchar label varchar url int sort_order bool published }
    skill_categories { int id PK varchar name UK int sort_order }
    technologies { int id PK varchar name int level "1-3 (CHECK)" varchar logo_url bool invert_logo int category_id FK int sort_order bool published }
    projects { int id PK varchar name varchar category varchar image_url text description varchar_arr stack int sort_order bool published }
    project_links { int id PK int project_id FK varchar label varchar url int sort_order }
    certificates { int id PK varchar title varchar issuer varchar year varchar image_url varchar credential_url int sort_order bool published }
    awards { int id PK varchar title varchar issuer varchar year text description varchar image_url varchar url int sort_order bool published }
    education { int id PK varchar short_name varchar full_name text description bool is_current int sort_order bool published }
    experiences { int id PK varchar period varchar title text_arr items int sort_order bool published }
    admin_users { int id PK varchar username UK varchar password_hash "bcrypt" int token_version }
```

Every content table has `created_at` / `updated_at` timestamps, `sort_order` (display order) and
`published` (indexed; unpublished rows are hidden from the public API).

## Common commands

```bash
# open a psql shell
docker compose exec db psql -U portfolio portfolio

# migration status / apply / roll back one step (inside the backend container)
docker compose exec backend alembic current
docker compose exec backend alembic upgrade head
docker compose exec backend alembic downgrade -1

# create a new migration after changing backend/app/models (local dev)
cd backend && uv run alembic revision --autogenerate -m "describe change"

# backup / restore (database + uploaded files)
./database/scripts/backup.sh
./database/scripts/restore.sh database/backups/portfolio-YYYYmmdd-HHMMSS.sql.gz
```

> `docker compose down -v` deletes the volumes — and with them all content. Use `docker compose down` (without `-v`) to stop the stack.
