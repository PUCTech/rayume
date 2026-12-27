from pathlib import Path
from typing import Literal
from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # backend/.env, found from this file so it works whatever folder you run from
    model_config = SettingsConfigDict(env_file=Path(__file__).parents[2] / ".env")

    database_url: str
    # every AI call goes through OpenRouter (ai.py); the model is any OpenRouter slug with structured outputs
    # and a reasoning effort of "low" and "none"
    openrouter_api_key: str = ""
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    ai_model: str = "anthropic/claude-haiku-5.5"
    # the GitHub import: it reads the most code, so the cheapest by input. AI_MODEL takes over when no host of it answers
    github_model: str = "deepseek/deepseek-v4.1-flash-1214"
    # the job fit score (job_fit.py): an OpenRouter Decisions model, which answers typed questions, never text
    decision_model: str = "liquid/d1.3-ultra"
    # the landing FAQ's public "ask a question" box (routers/faq.py): small and cheap, since anyone can call it
    faq_model: str = "anthropic/claude-haiku-5.5"
    # frontend origins allowed by CORS; in env as JSON: CORS_ORIGINS='["https://rayume.app"]'
    cors_origins: list[str] = ["http://localhost:3000"]
    jwt_secret: str = Field(min_length=32)
    access_token_ttl_seconds: int = 900 # 15 minutes
    refresh_token_ttl_days: int = 30  # a session ends this long after its last use
    session_max_days: int = 180  # and this long after sign-in, however often it's used
    refresh_reuse_grace_seconds: int = 10  # two clients racing: within this, the slower one keeps the cookie it has
    # signing algorithm; the decoder only accepts this one, never the token's own `alg`
    jwt_algorithm: Literal["HS256", "HS384", "HS512"] = "HS256"
    # `iss` claim: who issued the token
    jwt_issuer: str = "rayume"
    # `aud` claim: which API the token is for
    jwt_audience: str = "rayume-api"
    # OAuth apps (docs/backend/api.md); a provider with an empty id or secret answers 503
    github_client_id: str = ""
    github_client_secret: str = ""
    github_api_url: str = "https://api.github.com"  # public repositories (github_import.py); the browser tests point it at their own
    github_redirect_uri: str = "http://localhost:8000/auth/github/callback"
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/auth/google/callback"
    linkedin_client_id: str = ""
    linkedin_client_secret: str = ""
    linkedin_redirect_uri: str = "http://localhost:8000/auth/linkedin/callback"
    # where the OAuth callback sends the browser back to (redirect_to is a path under it)
    frontend_url: str = "http://localhost:3000"
    # Resend (docs/backend/api.md): a sending-only key. Empty means reset links are
    # printed to the console instead of emailed, for local runs and tests.
    resend_api_key: str = ""
    # must be on a domain verified in Resend; onboarding@resend.dev only delivers to the Resend account's owner
    email_from: str = "Rayume <onboarding@resend.dev>"
    # limits on sign-in tries, sign-ups, codes and the FAQ (rate_limits.py); set false only on a local machine (Postman reruns)
    rate_limits_enabled: bool = True
    # header the hosting proxy writes the visitor's IP into (Render: CF-Connecting-IP), for those limits and
    # logs.ip. Empty means the direct connection, for local runs. Set it only where every request passes through
    # that proxy, which overwrites the header; anywhere else a client could forge it.
    client_ip_header: str = ""
    # renders a user may have waiting in the queue (status queued) at once; more returns 429
    render_queue_limit_per_user: int = 10
    # LaTeX worker (docs/backend/render-worker.md), called with the shared token by the dispatcher
    # and by the API's live preview (POST /renders/live). Empty means the dispatcher refuses to start and the
    # live preview answers 503; the rest of the API doesn't need either.
    render_worker_url: str = ""
    compile_token: str = ""
    # AI calls in 24 hours, for one user and for everyone together: they cap what we spend (ai_calls.py)
    ai_calls_per_day: int = Field(default=200, ge=1)
    ai_calls_per_day_total: int = Field(default=5000, ge=1)
    # live preview: compiles a user may ask for, per second and in a burst (per API process), and how long one waits
    live_preview_per_second: float = Field(default=10, gt=0)
    live_preview_burst: int = Field(default=20, ge=1)
    live_preview_timeout_seconds: float = 30
    # seconds the dispatcher waits for one compile; the worker kills its own at 25 s
    render_timeout_seconds: float = 40
    # a render left `running` this long (dispatcher crashed) goes back to `queued`
    render_stale_seconds: int = 300
    # idle sleep between queue polls
    render_poll_seconds: float = 1.0
    # the dispatcher's dead-man's switch (Better Stack heartbeat): pinged at most once a minute while its loop runs
    # and reaches the database; empty means no pings
    dispatcher_heartbeat_url: str = ""
    # Better Stack log source "rayume-dispatcher" (HTTP): one line per finished render (outcome, template, time), for
    # the status page's chart. Empty token means nothing is sent
    render_logs_url: str = ""
    render_logs_token: str = ""
    # where compiled PDFs are kept when R2_BUCKET is empty (the local-disk storage backend)
    render_storage_dir: Path = Path(__file__).parents[2] / "storage"
    # Cloudflare R2 (docs/backend/README.md): set R2_BUCKET and PDFs go there instead.
    # The key must be an R2 API token limited to that one bucket (Object Read & Write)
    r2_bucket: str = ""
    r2_account_id: str = ""
    r2_access_key_id: str = ""
    r2_secret_access_key: str = ""
    # days a stored PDF is kept; must match the bucket's lifecycle rule. An older `ok` render reads as expired
    render_retention_days: int = Field(default=90, ge=2)
    # HMAC key for signed file URLs; separate from the JWT key. Required, like jwt_secret
    file_url_secret: str = Field(min_length=32)
    # how long a signed render URL stays valid
    file_url_ttl_seconds: int = 300
    # Stripe (docs/services/README.md). Both or neither: with them Plus and Pro are on sale and the monthly tailoring
    # limit applies, without them neither is true
    stripe_secret_key: str = ""
    stripe_webhook_secret: str = ""
    stripe_api_url: str = "https://api.stripe.com"  # the browser tests point it at their own
    # what OpenAI's plugin page gives to prove api.rayume.com is ours (routers/oauth.py); not a secret
    openai_apps_challenge: str = ""
    # the API's public base URL, for the absolute signed URLs in responses
    api_public_url: str = "http://localhost:8000"

    # Values that go into HTTP headers or URLs: a newline pasted into a dashboard with the value makes httpx refuse
    # the header ("Illegal header value"), so every live preview fails before it leaves the API.
    @field_validator("compile_token", "render_worker_url", "resend_api_key", "dispatcher_heartbeat_url", "render_logs_url", "render_logs_token",
                     "stripe_secret_key", "stripe_webhook_secret", "openai_apps_challenge")
    @classmethod
    def strip_pasted_whitespace(cls, v: str) -> str:
        return v.strip()

    @field_validator("render_storage_dir")
    @classmethod
    def from_backend(cls, v: Path) -> Path:
        return Path(__file__).parents[2] / v

    @model_validator(mode="after")
    def r2_is_complete(self):
        # fail at start, not on the first upload
        if self.r2_bucket and not (self.r2_account_id and self.r2_access_key_id and self.r2_secret_access_key):
            raise ValueError("R2_BUCKET needs R2_ACCOUNT_ID, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY")
        return self

    @model_validator(mode="after")
    def stripe_is_complete(self):
        # a key alone would take money and never give the plan
        if bool(self.stripe_secret_key) != bool(self.stripe_webhook_secret):
            raise ValueError("STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET go together")
        return self

    @property
    def plans_on_sale(self) -> bool:
        return bool(self.stripe_secret_key)


settings = Settings()

