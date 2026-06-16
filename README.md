# Learn Neuro Study Prep (Django Stack)

This project is now built on **Django** with:

- Preview marketing page at `/` (or `/preview`)
- Student workspace at `/student`
- Super-user admin at `/admin`
- Backend APIs at `/api/...`
- Study material stored in `data/study-material.json` (seeded into the database on first request)

## Project stack

- Python 3.7+ (3.8+ recommended)
- Django
- SQLite (default, file-based local DB)

## Setup

```bash
cd /Users/Amelia_1/Documents/Codex/2026-06-11/make-an-app-learn-neuro-study
python3 -m pip install -r requirements.txt
python3 manage.py migrate
python3 manage.py seed_topics
python3 manage.py createsuperuser  # for /admin
python3 manage.py runserver 5173
```

One-command bootstrap:

```bash
cd /Users/Amelia_1/Documents/Codex/2026-06-11/make-an-app-learn-neuro-study
./scripts/bootstrap.sh
```

Open in browser:

- `http://127.0.0.1:5173/` (preview / landing page)
- `http://127.0.0.1:5173/preview`
- `http://127.0.0.1:5173/student` (student workspace)
- `http://127.0.0.1:5173/admin` (super-user admin)

## Data model

- `Topic`: neurology modules (title, level, access tier, audiences, points, qna)
- `Student`: student profile and credentials
- `StudentSessionToken`: token sessions used by the student workspace
- `LeadCapture`: preview lead capture records

## API endpoints

- `GET /api/topics`
- `POST /api/student/register`
- `POST /api/student/login`
- `GET /api/student/me`
- `POST /api/preview/lead`

## Management commands

- `python3 manage.py seed_topics` (seed/update topics from `data/study-material.json`)

## Notes

- Existing admin content editing is handled by Django admin after login.

## Deploy this app to a public URL

### Option A: Render (recommended)

1. Create a new public GitHub repository and connect it to Render.
2. Deploy with the included `render.yaml` and `Procfile`.
3. Add `DJANGO_ALLOWED_HOSTS`, `SECRET_KEY`, and optional `DJANGO_DEBUG=false` in Render environment variables.
4. Set the build/start commands (pre-filled by `render.yaml`) to:
   - build: `pip install -r requirements.txt && python3 manage.py collectstatic --noinput`
   - start: `gunicorn learn_neuro_project.wsgi:application`

### Option B: any Docker-based host

- Use `requirements.txt`, `Procfile`, and `runtime.txt`.
- Add build command: `pip install -r requirements.txt && python3 manage.py collectstatic --noinput`
- Add command: `python3 manage.py migrate && gunicorn learn_neuro_project.wsgi:application`

## Git push workflow

```bash
cd /Users/Amelia_1/Documents/Codex/2026-06-11/make-an-app-learn-neuro-study

git init
git add .
git commit -m "Init Learn Neuro Django app"
git remote add origin <YOUR_GITHUB_REPO_URL>
git push -u origin main
```

Replace `<YOUR_GITHUB_REPO_URL>` with your repo URL.
