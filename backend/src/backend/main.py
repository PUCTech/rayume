from contextlib import asynccontextmanager

from anyio.to_thread import current_default_thread_limiter
from fastapi import FastAPI
from fastapi.responses import RedirectResponse
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routers import templates, auth, renders, resumes, files, users, job_postings, experiences, live, passkeys, chat, tokens, oauth, faq, events, skills, master_texts, calendar, plans, news
from . import mcp_server
from .guards import BodyLimit, ReadableCrash


THREADS = 300  # mostly asleep, waiting for the database, a model or a compile


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # A request waiting for a database connection holds a thread, and one that has a connection needs a thread to go on.
    # With anyio's 40, a burst of 50 requests left none for those: nothing moved for 30 s, then every one failed.
    current_default_thread_limiter().total_tokens = THREADS
    # a mounted app's own lifespan never runs, so the MCP server is started here
    async with mcp_server.running():
        yield


app = FastAPI(
    lifespan=lifespan,
    title="Rayume API",
    version="0.1.0",
    description=(
        "ATS-friendly LaTeX resumes, written and tailored by AI.\n\n"
        "Private routes take `Authorization: Bearer <access token>` (Authorize, top right). "
        "Log in or register to get one; `POST /auth/refresh` swaps the `refresh_token` cookie for a new one. "
        'Errors are `{"detail": "<code>"}`.'
    ),
    openapi_tags=[
        {"name": "Auth", "description": "Email and password, GitHub and Google sign-in, and the refresh cookie."},
        {"name": "Users", "description": "The signed-in account (`/me`) and public profiles."},
        {"name": "Experiences", "description": "The Master Resume entries, structured by the AI from what the user typed."},
        {"name": "Job postings", "description": "Saved and applied jobs, with keywords extracted by the AI and a fit score."},
        {"name": "Calendar", "description": "Interviews, follow-ups and deadlines of saved jobs, and the private address other calendars subscribe to."},
        {"name": "Skills", "description": "What the user's jobs ask for, each skill once, and whether the Master Resume shows it."},
        {"name": "Resumes", "description": "Resumes written and tailored by the AI, and their immutable versions."},
        {"name": "Templates", "description": "The public template gallery. No auth."},
        {"name": "Renders", "description": "Queued PDF and preview compiles, the signed URLs to download them, and the editor's live preview."},
        {"name": "Events", "description": "Which features the user uses, never what they write. Off with one switch in Settings."},
        {"name": "OAuth", "description": "Connect Rayume from an AI app (the MCP server's sign-in): register, approve, swap a code for a token."},
        {"name": "Plans", "description": "Plus and Pro: whether they're on sale, the user's plan and what's left, a checkout, and Stripe's webhook."},
        {"name": "Health", "description": "Liveness."},
    ],
)

app.add_middleware(BodyLimit)
app.add_middleware(ReadableCrash)
# the frontend runs on another origin (:3000 locally), so browser calls here need CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    # the refresh token is a cookie, sent with fetch(..., { credentials: "include" })
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    # the sign-in forms say how long to wait after a 429
    expose_headers=["Retry-After"],
    # a preflight is a full round trip to the API before the request; browsers keep it this long (Chrome caps it at 2 h)
    max_age=86400,
)

app.include_router(users.router)
app.include_router(tokens.router)
app.include_router(experiences.router)
app.include_router(master_texts.router)
app.include_router(job_postings.router)
app.include_router(news.router)
app.include_router(job_postings.logos)
app.include_router(calendar.router)
app.include_router(skills.router)
app.include_router(templates.router)
app.include_router(faq.router)
app.include_router(plans.router)

app.include_router(passkeys.router)  # before auth, whose /auth/{provider} would take /auth/passkeys
app.include_router(auth.router)
app.include_router(oauth.router)

app.include_router(resumes.router)
app.include_router(chat.router)
app.include_router(chat.chats)
app.include_router(events.router)
app.include_router(renders.router)
app.include_router(live.router)

app.include_router(files.router)

# the MCP server for AI apps (docs/backend/mcp.md), authenticated with an API token, not the session
app.mount("/mcp", mcp_server.asgi)
app.add_middleware(mcp_server.ExactPath)


@app.get("/", include_in_schema=False)
def root():
    """The bare API address opens the Swagger docs."""
    return RedirectResponse("/docs")


@app.get("/health", tags=["Health"], summary="Health")
def health():
    """Liveness check for the API process."""
    return {"ok": True}
