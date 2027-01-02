<img width="1200" height="400" alt="Rough notes like 'made an app with the bandejão menu, ~2k students use it' turn into a real Rayume resume, written line by line." src="docs/assets/banner.gif" />

# Rayume

**Tell it what you did. Get a resume that reads like it matters.**

Rayume writes resumes for tech students and early-career developers. You describe your projects and jobs the way you'd tell a friend. AI rewrites them into strong resume lines, tailors them to the job you want, and sets them in a clean, professional layout you can download as a PDF.

Try it at [rayume.com](https://rayume.com).

## Why we built it

Most students have done more than their resume shows. The Discord bot half the campus uses, the hackathon you helped run, the group project you quietly carried. It all ends up as "Python, React, teamwork" on a page that looks like everyone else's.

Today you pick one of three bad options:

- **Word or Canva.** Easy, but you write everything yourself, and the fancy layouts often confuse the software companies use to screen applicants.
- **Overleaf.** Beautiful output, as long as you're happy to learn LaTeX first.
- **ChatGPT.** Fast, but generic, and you still have to format it all yourself.

Rayume puts the three together. You bring the facts, AI does the writing, and a real typesetting engine handles the layout. You never touch any code.

## How it works

1. **Write your Master Resume.** Add everything you've done, in your own words. AI turns it into resume bullets and pulls out your skills, including soft skills like leadership that usually get lost.
2. **Pick a job.** Paste a job description, or save it straight from LinkedIn with our browser extension. Rayume builds a version of your resume aimed at that job.
3. **Pick a look.** Browse the template gallery. Every template shows your own resume, not lorem ipsum.
4. **Download the PDF.** It's clean and easy for screening software to read.

Your facts stay yours: names, dates, employers and links always come from what you entered, never from the AI.

## Words you'll see around here

| Term | What it means |
|------|---------------|
| **ATS** | Applicant Tracking System. The software that reads and filters resumes before a person sees them. Fancy layouts with columns and graphics often confuse it, so Rayume's templates keep things readable. |
| **LaTeX** | The typesetting system scientists and engineers use for papers. It produces sharp, consistent documents but is written like code. Rayume writes the LaTeX for you. |
| **Master Resume** | Your full record: every job, project and skill. Each tailored resume is built from it. |
| **Tailoring** | Rewriting and reordering your resume for one specific job, so the most relevant work comes first and uses the job's own terms. |
| **Template** | A layout for the resume. The content stays the same; only the design changes. |
| **Structured output** | We ask the AI to answer in a fixed format (JSON) instead of free text, so its answers can be checked before anything is saved. |
| **Render** | Turning the LaTeX into a PDF. This happens on our server, inside a locked-down sandbox. |
| **Sandbox** | An isolated box with no internet and no secrets. If someone tried to sneak harmful commands into a resume, they'd hit a wall there. |
| **JWT** | JSON Web Token. A short-lived signed pass that proves you're signed in. We built our own sign-in system instead of using a library. |
| **Browser extension** | A small add-on for your browser that grabs the job you're looking at on LinkedIn, so you don't have to copy and paste it. |

## Where it stands

Rayume began as a university project at PUCTech by **Raul Kolaric, Lorenzo Cunha and Thierry Nadjarian**, and Raul is now building it into a product. It runs at [rayume.com](https://rayume.com), free while in beta. What it's for is in [`docs/direction.md`](docs/direction.md), and what comes next in [`docs/roadmap.md`](docs/roadmap.md).

On purpose, Rayume is not a job board, a recruiting tool or an auto-apply bot. It does one thing: help you show what you've done.

---

## For developers

| Folder | What it is |
|--------|------------|
| `frontend/` | The web app: Next.js 16, React 19, Tailwind 4 |
| `backend/` | The API: Python, FastAPI, PostgreSQL, OpenRouter for the AI |
| `latex-worker/` | The sandboxed LaTeX compiler (Tectonic in bubblewrap, seccomp and AppArmor) |
| `extension/` | The browser extension: Vite, React, Manifest V3 |
| `postman/` | Requests for every API route, plus the local setup guide |
| `docs/` | What Rayume is for, what comes next, and the rules the code can't show |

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

The full guide (ports, Postman, the render dispatcher, troubleshooting) is [`postman/documents/Local Docs.md`](postman/documents/Local%20Docs.md). Start with [`docs/PROJECT.md`](docs/PROJECT.md) for the scope and stack.

To report a bug or send a change, read [`CONTRIBUTING.md`](CONTRIBUTING.md). For a security problem, read [`SECURITY.md`](SECURITY.md) first.

## License

Rayume's code is under the [GNU Affero General Public License, version 3](LICENSE). You can use, change and share it, even commercially. If you offer a changed version to others, including as a website, you have to offer them its source under the same license.

These keep their own terms:

- **Resume templates** in `frontend/resumes/`: each belongs to its author, under the license named in the file, in [`seed.py`](backend/src/backend/seed.py) or on the template's page on [rayume.com](https://rayume.com/templates).
- **Fonts, photos, and other companies' names and logos** belong to their owners.
- **The Rayume name and logo** aren't covered: give your version another name.
