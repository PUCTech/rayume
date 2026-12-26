"""OAuth for the MCP server: "Connect Rayume" from Claude, ChatGPT and other apps that connect by URL
(docs/backend/mcp.md, step 2). In-house, like the rest of our auth.

Public clients only (no secrets), registered by the app itself (RFC 7591); authorization code with PKCE S256; the
token is a normal API token (`rym_...`), listed and revocable on Settings -> Connected apps. We never fetch a URL a
client gives us, so client ID metadata documents aren't offered.
"""

import base64
import re
import secrets
from datetime import UTC, datetime, timedelta
from hashlib import sha256
from typing import Annotated
from urllib.parse import urlencode, urlparse

from fastapi import APIRouter, Depends, Form, HTTPException, Query, Request
from fastapi.responses import JSONResponse, PlainTextResponse, RedirectResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..db import get_db
from ..dependencies import CurrentUser, client_ip
from ..models import ApiToken, Log, LogLevel, OAuthClient, OAuthCode, User
from ..rate_limits import by_ip, count_try
from .tokens import hash_token, issue_token

router = APIRouter(tags=["OAuth"])
DbSession = Annotated[Session, Depends(get_db)]

CODE_TTL = timedelta(seconds=60)
REGISTER_LIMIT = (20, timedelta(hours=1))  # per IP
TOKEN_LIMIT = (60, timedelta(minutes=10))  # per IP, failed and good alike
# custom schemes desktop apps use (cursor://...), but never ones a browser runs or reads files with
BLOCKED_SCHEMES = {"javascript", "data", "file", "vbscript", "about", "blob"}


def api() -> str:
    return settings.api_public_url.rstrip("/")


def resource() -> str:
    return f"{api()}/mcp"


# ---- discovery -------------------------------------------------------------------------------------------------------

@router.get("/.well-known/oauth-protected-resource", include_in_schema=False)
@router.get("/.well-known/oauth-protected-resource/mcp", include_in_schema=False)
def protected_resource():
    """RFC 9728: /mcp is protected by our own authorization server."""
    return {"resource": resource(), "authorization_servers": [api()], "bearer_methods_supported": ["header"],
            "resource_name": "Rayume"}


@router.get("/.well-known/oauth-authorization-server", include_in_schema=False)
def authorization_server():
    """RFC 8414."""
    return {
        "issuer": api(),
        "authorization_endpoint": f"{api()}/oauth/authorize",
        "token_endpoint": f"{api()}/oauth/token",
        "registration_endpoint": f"{api()}/oauth/register",
        "response_types_supported": ["code"],
        "grant_types_supported": ["authorization_code"],
        "code_challenge_methods_supported": ["S256"],
        "token_endpoint_auth_methods_supported": ["none"],
        "authorization_response_iss_parameter_supported": True,
    }


@router.get("/.well-known/openai-apps-challenge", include_in_schema=False)
def openai_challenge():
    """OpenAI reads its token here to check that the MCP server's domain is ours (connectors/chatgpt)."""
    if not settings.openai_apps_challenge:
        raise HTTPException(status_code=404, detail="Not Found")
    return PlainTextResponse(settings.openai_apps_challenge)


# ---- registration ----------------------------------------------------------------------------------------------------

LOOPBACK = ("localhost", "127.0.0.1", "::1")


def redirect_ok(uri: str) -> bool:
    """https anywhere, http only to this machine, or an app's own scheme; never a fragment or a browser-run scheme."""
    if len(uri) > 500 or "#" in uri:
        return False
    u = urlparse(uri)
    if u.scheme == "https":
        return bool(u.netloc)
    if u.scheme == "http":
        return u.hostname in LOOPBACK
    return bool(re.fullmatch(r"[a-z][a-z0-9+.-]*", u.scheme)) and u.scheme not in BLOCKED_SCHEMES


class Registration(BaseModel):
    """RFC 7591's request; fields we don't use are accepted and ignored."""
    model_config = ConfigDict(extra="ignore")

    redirect_uris: list[str] = Field(min_length=1, max_length=5)
    client_name: str | None = Field(default=None, max_length=100)


@router.post("/oauth/register", status_code=201, summary="Register an app")
def register(body: Registration, request: Request, db: DbSession):
    """An app registers itself for "Connect Rayume". Answers its client_id; there is no secret (PKCE instead)."""
    ip = client_ip(request)
    count_try(db, by_ip("oauth-register", request), REGISTER_LIMIT)
    bad = [u for u in body.redirect_uris if not redirect_ok(u)]
    if bad:
        return JSONResponse({"error": "invalid_redirect_uri", "error_description": "https, a loopback http address, or an app's own scheme"}, status_code=400)
    name = (body.client_name or "").strip() or urlparse(body.redirect_uris[0]).hostname or "An app"
    client = OAuthClient(client_id="rc_" + secrets.token_urlsafe(18), name=name, redirect_uris=body.redirect_uris)
    db.add(client)
    db.add(Log(level=LogLevel.info, event="oauth.registered", entity_type="oauth_client", ip=ip, data={"name": name[:100]}))
    db.commit()
    return {"client_id": client.client_id, "client_name": client.name, "redirect_uris": client.redirect_uris,
            "grant_types": ["authorization_code"], "response_types": ["code"], "token_endpoint_auth_method": "none",
            "client_id_issued_at": int(datetime.now(UTC).timestamp())}


# ---- authorization ---------------------------------------------------------------------------------------------------

def loopback(uri: str) -> str | None:
    """A redirect to this machine, without its port: a desktop app listens on a new one each time (RFC 8252, 7.3)."""
    u = urlparse(uri)
    return u._replace(netloc=u.hostname).geturl() if u.scheme == "http" and u.hostname in LOOPBACK and "@" not in u.netloc else None


def find_client(db: Session, client_id: str, redirect_uri: str) -> OAuthClient | None:
    client = db.scalar(select(OAuthClient).where(OAuthClient.client_id == client_id))
    if client is None or not redirect_ok(redirect_uri):
        return None
    local = loopback(redirect_uri)
    return client if redirect_uri in client.redirect_uris or (local and local in map(loopback, client.redirect_uris)) else None


@router.get("/oauth/authorize", summary="Start Connect Rayume", include_in_schema=False)
def authorize(db: DbSession, client_id: str = "", redirect_uri: str = "", response_type: str = "", code_challenge: str = "",
              code_challenge_method: str = "", state: str | None = None, target: Annotated[str | None, Query(alias="resource")] = None):
    """Checks the app and its redirect, then sends the user to the consent page on the site.

    An unknown app or a redirect it didn't register is answered here (never redirected: it could be anyone's URL).
    Anything else wrong goes back to the app as an OAuth error.
    """
    client = find_client(db, client_id, redirect_uri)
    if client is None:
        raise HTTPException(status_code=400, detail="invalid_client_or_redirect_uri")

    def back(error: str):
        return RedirectResponse(redirect_uri + ("&" if "?" in redirect_uri else "?") + urlencode({"error": error, "iss": api(), **({"state": state} if state else {})}), status_code=302)

    if response_type != "code":
        return back("unsupported_response_type")
    if code_challenge_method != "S256" or not re.fullmatch(r"[A-Za-z0-9_-]{43,128}", code_challenge):
        return back("invalid_request")
    if target not in (None, resource(), resource() + "/"):
        return back("invalid_target")
    query = {"client_id": client_id, "redirect_uri": redirect_uri, "code_challenge": code_challenge, **({"state": state} if state else {})}
    return RedirectResponse(f"{settings.frontend_url.rstrip('/')}/connect?{urlencode(query)}", status_code=302)


@router.get("/oauth/clients/{client_id}", summary="App for the consent page", responses={401: {"description": "invalid_token"}, 404: {"description": "client_not_found"}})
def client_info(client_id: str, redirect_uri: str, user: CurrentUser, db: DbSession):
    """What the consent page shows: the app's name and where it will send you back to."""
    client = find_client(db, client_id, redirect_uri)
    if client is None:
        raise HTTPException(status_code=404, detail="client_not_found")
    return {"client_name": client.name, "redirect_uri": redirect_uri}


class Approval(BaseModel):
    model_config = ConfigDict(extra="forbid")

    client_id: str
    redirect_uri: str
    code_challenge: str = Field(pattern=r"^[A-Za-z0-9_-]{43,128}$")
    state: str | None = Field(default=None, max_length=1000)


@router.post("/oauth/approve", summary="Allow an app", responses={401: {"description": "invalid_token"}, 404: {"description": "client_not_found"}})
def approve(body: Approval, user: CurrentUser, db: DbSession):
    """The signed-in user allowed the app: a one-time code (60 s) for it, and where to send the browser."""
    client = find_client(db, body.client_id, body.redirect_uri)
    if client is None:
        raise HTTPException(status_code=404, detail="client_not_found")
    code = secrets.token_urlsafe(32)
    db.add(OAuthCode(code_hash=hash_token(code), client_id=client.id, user_id=user.id, redirect_uri=body.redirect_uri,
                     code_challenge=body.code_challenge, expires_at=datetime.now(UTC) + CODE_TTL))
    db.add(Log(user_id=user.id, level=LogLevel.info, event="oauth.approved", entity_type="oauth_client", entity_id=client.id))
    db.commit()
    query = urlencode({"code": code, **({"state": body.state} if body.state else {}), "iss": api()})
    return {"redirect_to": body.redirect_uri + ("&" if "?" in body.redirect_uri else "?") + query}


# ---- token -----------------------------------------------------------------------------------------------------------

def oauth_error(error: str, status: int = 400) -> JSONResponse:
    return JSONResponse({"error": error}, status_code=status, headers={"Cache-Control": "no-store"})


@router.post("/oauth/token", summary="Swap a code for a token")
def token(request: Request, db: DbSession, grant_type: Annotated[str, Form()] = "", code: Annotated[str, Form()] = "",
          redirect_uri: Annotated[str, Form()] = "", client_id: Annotated[str, Form()] = "", code_verifier: Annotated[str, Form()] = ""):
    """authorization_code with PKCE S256. The token doesn't expire; it's revoked on Settings -> Connected apps.

    A code used twice revokes the token its first use produced (RFC 9700).
    """
    count_try(db, by_ip("oauth-token", request), TOKEN_LIMIT)
    db.commit()
    if grant_type != "authorization_code":
        return oauth_error("unsupported_grant_type")
    row = db.scalar(select(OAuthCode).where(OAuthCode.code_hash == hash_token(code)).with_for_update())
    client = db.scalar(select(OAuthClient).where(OAuthClient.client_id == client_id))
    if row is None or client is None or row.client_id != client.id or row.redirect_uri != redirect_uri:
        return oauth_error("invalid_grant")
    now = datetime.now(UTC)
    if row.used_at is not None:
        if row.token_id is not None:
            issued = db.get(ApiToken, row.token_id)
            if issued is not None and issued.revoked_at is None:
                issued.revoked_at = now
        db.commit()
        return oauth_error("invalid_grant")
    row.used_at = now  # spent whatever happens next
    expected = base64.urlsafe_b64encode(sha256(code_verifier.encode()).digest()).rstrip(b"=").decode()
    if row.expires_at < now or not secrets.compare_digest(expected, row.code_challenge):
        db.commit()
        return oauth_error("invalid_grant")
    user = db.scalar(select(User).where(User.id == row.user_id, User.disabled_at.is_(None)))
    if user is None:
        db.commit()
        return oauth_error("invalid_grant")
    try:
        issued, value = issue_token(db, user, client.name)
    except HTTPException:
        db.commit()
        return oauth_error("access_denied")  # the user's 10 active tokens are used up
    row.token_id = issued.id
    db.commit()
    return JSONResponse({"access_token": value, "token_type": "Bearer"}, headers={"Cache-Control": "no-store"})
