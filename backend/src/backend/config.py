from pathlib import Path
from typing import Literal
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # backend/.env, found from this file so it works whatever folder you run from
    model_config = SettingsConfigDict(env_file=Path(__file__).parents[2] / ".env")

    database_url: str
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    # frontend origins allowed by CORS; in env as JSON: CORS_ORIGINS='["https://rayume.app"]'
    cors_origins: list[str] = ["http://localhost:3000"]
    jwt_secret: str = Field(min_length=32)
    access_token_ttl_seconds: int = 900 # 15 minutes
    refresh_token_ttl_days: int = 30
    # signing algorithm; the decoder only accepts this one, never the token's own `alg`
    jwt_algorithm: Literal["HS256", "HS384", "HS512"] = "HS256"
    # `iss` claim: who issued the token
    jwt_issuer: str = "rayume"
    # `aud` claim: which API the token is for
    jwt_audience: str = "rayume-api"
    # OAuth apps (docs/backend/endpoints/auth.md); a provider with an empty id or secret answers 503
    github_client_id: str = ""
    github_client_secret: str = ""
    github_redirect_uri: str = "http://localhost:8000/auth/github/callback"
    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/auth/google/callback"
    # where the OAuth callback sends the browser back to (redirect_to is a path under it)
    frontend_url: str = "http://localhost:3000"
    # per-IP limits on login failures and registrations; set false only on a local machine (Postman reruns)
    rate_limits_enabled: bool = True
    # header the hosting proxy writes the visitor's IP into (Render: CF-Connecting-IP), for those limits and
    # logs.ip. Empty means the direct connection, for local runs. Set it only where every request passes through
    # that proxy, which overwrites the header; anywhere else a client could forge it.
    client_ip_header: str = ""
    # renders a user may have waiting in the queue (status queued) at once; more returns 429
    render_queue_limit_per_user: int = 10
    # LaTeX worker (docs/backend/architecture/render-worker.md): the dispatcher calls it with the shared token.
    # Empty means the dispatcher refuses to start; the API doesn't need either.
    render_worker_url: str = ""
    compile_token: str = ""
    # seconds the dispatcher waits for one compile; the worker kills its own at 25 s
    render_timeout_seconds: float = 40
    # a render left `running` this long (dispatcher crashed) goes back to `queued`
    render_stale_seconds: int = 300
    # idle sleep between queue polls
    render_poll_seconds: float = 1.0
    # where compiled PDFs are kept (the local-disk storage backend)
    render_storage_dir: Path = Path(__file__).parents[2] / "storage"
    # HMAC key for signed file URLs; separate from the JWT key. Required, like jwt_secret
    file_url_secret: str = Field(min_length=32)
    # how long a signed render URL stays valid
    file_url_ttl_seconds: int = 300
    # the API's public base URL, for the absolute signed URLs in responses
    api_public_url: str = "http://localhost:8000"


settings = Settings()

