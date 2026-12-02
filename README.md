# portfolio

Personal portfolio of **Los** — a full-stack developer and aspiring AI engineer from Cambodia —
built as a three-tier application with an authenticated admin dashboard for managing all content.

```
 Browser ──► Tier 1: frontend/  Next.js 16 · TypeScript · shadcn/ui · React Bits · Motion
              │  public portfolio (server-rendered) + /admin dashboard
              │  /api/* and /uploads/* are proxied server-side ──┐
              ▼                                                  │
            Tier 2: backend/   FastAPI · SQLAlchemy · Alembic · JWT cookie auth
              │  REST API: routes → services → repositories → models
              ▼
            Tier 3: database/  PostgreSQL 17 (Docker volume `pgdata`, or Neon in production)
```

The browser only ever talks to the Next.js server. The backend URL, database credentials and
JWT secret stay on the server side; nothing secret is bundled into frontend code.

## Repository layout

| Path | What it is |
| --- | --- |
| `frontend/` | Next.js app. `src/app/page.tsx` (public site), `src/app/admin/**` (dashboard), `src/app/api/[...path]` + `src/app/uploads/[...path]` (REST proxy to FastAPI), `src/lib/api/` (typed API client), `src/components/site/` (portfolio sections), `src/components/admin/` (CRUD UI), `src/components/reactbits/` (React Bits components), `src/components/ui/` (shadcn/ui). Original images live in `public/` at their original URLs. |
| `backend/` | FastAPI app. `app/api/routes` (HTTP), `app/services` (business logic), `app/repositories` (queries), `app/schemas` (Pydantic validation), `app/models` (SQLAlchemy), `alembic/` (migrations), `tests/`. |
| `database/` | Schema documentation (ERD), backup/restore scripts. |
| `legacy/index.html` | The original static site, kept for reference. All of its content was migrated into the database by migration `0002`. |
| `docker-compose.yml`, `.env.example` | Runs all three tiers locally or on a server. |

## Quick start (Docker)

```bash
cp .env.example .env
# edit .env: set POSTGRES_PASSWORD, SECRET_KEY (openssl rand -hex 32), ADMIN_PASSWORD
docker compose up -d --build
```

- Portfolio: http://localhost:3000
- Admin dashboard: http://localhost:3000/admin, signing in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`
- API docs (Swagger): http://localhost:8000/api/docs, or the port set in `BACKEND_HOST_PORT` (bound to localhost only)

On first start the backend runs `alembic upgrade head`. This creates the tables and imports the
original portfolio content once. It also creates the admin account if none exists yet. After that
you can remove `ADMIN_PASSWORD` from `.env` and change the password under **Admin → Account**.

Content survives `docker compose down` / `up`, rebuilds and restarts because it lives in the named
volume `pgdata`. Uploaded images and CV files are stored in the database too (table `uploads`), so
the backend needs no persistent disk. **Do not use `docker compose down -v`**, which deletes the
database volume.

## Admin dashboard

`/admin` is protected server-side. Each request checks the session with FastAPI, and each API call
is authorised again by the backend. Features:

- Summary statistics (total, published and hidden counts per section, plus uploaded files).
- Full CRUD for **Projects, Technologies (+ skill categories), Certificates, Awards, Education,
  Experience (timeline) and Social links**, plus editing of the **Profile** (name, roles, intro,
  about text, photo, CV file, email).
- Add and edit in dialogs with validation (zod on the client, Pydantic on the server). Server
  validation errors are shown on the matching field.
- Delete always asks for confirmation (alert dialog).
- Publish / unpublish switch on every row. Unpublished items disappear from the public site at once.
- Image upload for screenshots, certificates, logos and the profile photo, plus PDF upload for the
  CV. Files are checked by content (PNG/JPEG/WebP/GIF/PDF, max 8 MB). Uploads that no record uses
  any more are deleted automatically.
- Success and error toasts. An expired session sends you back to the login page.

The public page is rendered on every request from the API, so changes are visible on the next page load.

### Security notes

- Passwords are hashed with bcrypt. Sessions are HS256 JWTs in an `HttpOnly`, `SameSite=Strict`
  cookie (`Secure` when `COOKIE_SECURE=true`).
- State-changing requests also need an `X-Requested-With` header as CSRF defence in depth.
- Failed logins are throttled: 5 failures per 15 minutes per client and username.
- Changing the password signs out all existing sessions.
- Command-line account management:
  `docker compose exec backend python -m app.cli reset-password admin`

## How to run

### Option A: everything in Docker

```bash
docker compose up -d --build     # start db + backend + frontend
docker compose ps                # check status
docker compose logs -f backend   # follow backend logs
docker compose down              # stop (keeps data)
```

### Option B: local development (hot reload)

The database runs in Docker, while the backend and frontend run on your machine. Use three terminals.

**One-time setup**

```bash
cp backend/.env.example backend/.env   # then set the password and SECRET_KEY in it
cd backend && uv sync && cd ..
cd frontend && npm install && cd ..
```

**1. Database**

```bash
docker compose up -d db
docker compose stop backend frontend   # only if the full Docker stack is running
```

**2. Backend:** http://localhost:8010/api/docs

```bash
cd backend
source .venv/bin/activate
alembic upgrade head
uvicorn app.main:app --reload --port 8010
```

**3. Frontend:** http://localhost:3000

```bash
cd frontend
BACKEND_URL=http://localhost:8010 npm run dev
```

### Tests and checks

```bash
# backend: needs an EMPTY throwaway database, which gets wiped
createdb portfolio_test   # or: docker compose exec db createdb -U portfolio portfolio_test
cd backend && TEST_DATABASE_URL=postgresql://portfolio:<pw>@localhost:5432/portfolio_test uv run pytest

# frontend
cd frontend && npx tsc --noEmit && npm run lint && npm run build
```

### Database migrations

See [`database/README.md`](database/README.md) for the schema, migration commands and backups.
To change the schema, edit `backend/app/models` and then run
`uv run alembic revision --autogenerate -m "..."`.

## Deployment

Two ways to host it:

- **One VPS with Docker:** install Docker, clone the repo, create `.env` with strong secrets and
  `COOKIE_SECURE=true`, run `docker compose up -d --build`, and put an HTTPS reverse proxy (Caddy,
  nginx or Traefik) in front of port `3000`.
- **Free hosting (Vercel + Render + Neon):** follow the step-by-step guide at the end of this file.

## Things to fill in

These existed in the original site and were migrated exactly as they were:

- **CV**: the "Download CV" button points to `/cv.pdf`, but no `cv.pdf` was ever committed (the live
  site returns 404 too). Upload your CV under **Admin → Profile → CV file**, or add
  `frontend/public/cv.pdf`.
- **Social links**: Telegram, Facebook and LinkedIn still use the `your-username` placeholders.
  Edit them under **Admin → Social links**.
- **Project links**: the Site/Code links are `#` placeholders. Edit them per project.
- **Certificates**: the original list showed the same 3 certificates three times (9 cards). All 9
  were kept. Delete the duplicates under **Admin → Certificates** if they weren't intended.

## Keep these secret

Never commit these values, paste them into chats or issues, or put them in frontend code. Store them
only in your local `.env` files (git-ignored) and in the hosting dashboards' environment variables.

| Secret | Where it is used | Why it matters |
| --- | --- | --- |
| `SECRET_KEY` | Render (backend), local `.env` / `backend/.env` | Signs admin login sessions. Anyone with it can log in as admin. Generate a **new** one for production: `openssl rand -hex 32`. |
| `DATABASE_URL` | Render (backend), local `backend/.env` | Contains the database password. Full read/write access to all content and the admin account. |
| `ADMIN_PASSWORD` | Render (first start only), local `.env` | The admin login. Use a long, unique password. Delete it from Render after the first login and change it under **Admin → Account**. |
| `POSTGRES_PASSWORD` | local `.env` (Docker only) | Password of the local database. |
| Neon, Render, Vercel and GitHub accounts | their websites | Turn on two-factor authentication. Anyone with these accounts can read every secret above. |

Not secret, but server-side only: `BACKEND_URL` (set in Vercel, never named `NEXT_PUBLIC_…`).

Files that must stay out of git (already in `.gitignore`): `.env`, `backend/.env`,
`frontend/.env.local`, `backend/uploads/`, `database/backups/`, `*.dump`.

If a secret ever leaks: generate a new one, update it in Render, and redeploy. A new `SECRET_KEY`
signs everybody out. For the database, reset the password in Neon and update `DATABASE_URL`.

## Step-by-step: GitHub → Neon → Render → Vercel

The frontend runs on **Vercel**, the FastAPI backend on **Render** (free web service) and the
database on **Neon** (free PostgreSQL that does not expire). Uploaded files are stored in the
database, so nothing is lost when Render restarts.

```
Visitor ──► Vercel (frontend/)  ──BACKEND_URL──►  Render (backend/)  ──DATABASE_URL──►  Neon (PostgreSQL)
```

### 1. Push the code to GitHub

```bash
git status                     # make sure no .env / dump files are listed
git push origin main
```

### 2. Create the database on Neon

1. Sign up at <https://neon.tech> and click **New project**. Choose PostgreSQL **17** and a region
   close to your Render region (for example *AWS Singapore* with Render *Singapore*).
2. On the project dashboard click **Connect**, turn **Connection pooling off** and copy the
   connection string. It looks like
   `postgresql://neondb_owner:XXXX@ep-xxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`.
   This is your `DATABASE_URL`, so keep it secret.

### 3. (Optional) copy your local content into Neon

Skip this to start with the original portfolio content; the backend creates it on first start.
To bring over everything you edited locally (projects, photos, admin account), run this **before**
step 4, with your local database running (`docker compose up -d db`):

```bash
# 1) export the local database (includes uploaded images)
docker compose exec -T db pg_dump -U portfolio -Fc --no-owner --no-acl portfolio > portfolio.dump

# 2) import into Neon (paste your Neon connection string between the quotes)
docker run --rm -v "$PWD":/backup postgres:17-alpine \
  pg_restore --clean --if-exists --no-owner --no-acl \
  -d "postgresql://neondb_owner:XXXX@ep-xxx.aws.neon.tech/neondb?sslmode=require" /backup/portfolio.dump

# 3) delete the dump file; it contains your data and the admin password hash
rm portfolio.dump
```

Your admin username and password will then be the same as locally.

### 4. Deploy the backend on Render

1. Sign up at <https://render.com> with GitHub. Click **New → Web Service** and pick the
   `portfolio` repository.
2. Settings:
   - **Language:** Docker
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Instance type:** Free
3. Under **Environment Variables** add:

   | Key | Value |
   | --- | --- |
   | `DATABASE_URL` | the Neon connection string from step 2 |
   | `SECRET_KEY` | output of `openssl rand -hex 32` (a new one, not your local one) |
   | `ADMIN_USERNAME` | `admin` (or your choice) |
   | `ADMIN_PASSWORD` | a long, unique password, at least 10 characters |
   | `COOKIE_SECURE` | `true` |
   | `MAX_UPLOAD_MB` | `4` (Vercel rejects request bodies over 4.5 MB) |

4. Set **Health Check Path** to `/api/health`, then click **Deploy Web Service**.
5. When the logs show `Uvicorn running`, open `https://<your-service>.onrender.com/api/health`.
   It should show `{"status":"ok","database":"ok"}`. Copy the service URL; you need it in step 5.

On every deploy the container runs `alembic upgrade head` (creates or updates tables) by itself.

### 5. Deploy the frontend on Vercel

1. Sign in at <https://vercel.com> with GitHub and open the existing project, or click
   **Add New → Project** and import the `portfolio` repository.
2. **Settings → Build & Deployment → Root Directory:** `frontend`. Framework preset: **Next.js**.
   Leave the build command as default (`npm run build`).
3. **Settings → Environment Variables:** add `BACKEND_URL` = `https://<your-service>.onrender.com`
   (no trailing slash) for **Production** and **Preview**.
4. **Deployments → … → Redeploy** so the new settings are used.
5. Open your Vercel URL. The portfolio should load, and `/admin` should let you log in.

### 6. After the first deploy

1. Log in at `https://<your-site>.vercel.app/admin` and change the password under **Admin → Account**.
2. In Render, delete the `ADMIN_PASSWORD` variable (the account already exists) and let it redeploy.
3. Every `git push origin main` now redeploys both Render and Vercel automatically.

### Good to know

- **Free Render services sleep after 15 minutes without visitors.** The first visit afterwards
  takes about 30–60 seconds and shows "Portfolio is starting up…". Refresh after a minute. To keep
  it awake, add a free monitor (for example UptimeRobot) that requests `/api/health` every 10
  minutes, or upgrade the Render instance.
- **Uploads:** keep images and PDFs under 4 MB.
- **The "web-suit" photo effect** loads a 15 MB engine from your own site the first time someone
  hovers the photo. It is copied into `frontend/public/mediapipe/` by `npm run build`, so nothing
  extra is needed on Vercel.
- **Something broken?** Check Render → *Logs* for the backend and Vercel → *Deployments → Logs*
  for the frontend. A 502 "API unavailable" on the site means `BACKEND_URL` is wrong or the Render
  service is still starting.
