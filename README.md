## Rayume
<img width="1200" height="400" alt="v0Artboard 6 copy@2x (2)" src="https://github.com/user-attachments/assets/f4e4519a-f396-4f0e-a03c-02e58d3fa346" />

Rayume writes ATS-friendly LaTeX resumes for tech students and early-career developers. AI writes and tailors the content; nobody touches LaTeX. Live at [rayume.com](https://rayume.com).

### Quick start

You need [uv](https://docs.astral.sh/uv/), Node 24 and Docker (Docker Desktop or Colima).

```bash
docker compose up -d --wait                       # Postgres on :5432

cd backend
cp .env.example .env
uv sync
uv run alembic upgrade head                       # create the tables
uv run python -m backend.seed                     # templates and a demo resume
uv run fastapi dev src/backend/main.py            # API on :8000, docs at /docs

cd ../frontend                                    # in a second terminal
cp .env.example .env.local
npm ci
npm run dev                                       # app on :3000
```

Tests: `cd backend && uv run pytest -q` and `cd frontend && npm test`.

The full guide (ports, Postman, the render dispatcher, troubleshooting) is [`postman/documents/Local Docs.md`](postman/documents/Local%20Docs.md). Read [`docs/PROJECT.md`](docs/PROJECT.md) for the scope and stack, [`docs/legacy.md`](docs/legacy.md) for the original PUCTech proposal (pt-BR), and [`docs/`](docs/) for the architecture, API, design system and security.

| Folder | What it is |
|--------|------------|
| `backend/` | FastAPI API, SQLAlchemy models, Alembic migrations, render dispatcher |
| `frontend/` | Next.js 16 app |
| `latex-worker/` | Sandboxed LaTeX compiler (bubblewrap, seccomp, AppArmor) |
| `extension/` | Browser extension for tailoring from LinkedIn |
| `postman/` | API requests and the local setup guide |
| `docs/` | Everything above, written down |
