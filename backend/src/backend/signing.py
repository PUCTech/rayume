"""Short-lived signed URLs for stored renders: GET /files/{token}.

The token carries the render's id, never its storage key: `<render_id>.<expires_unix>.<hmac_sha256_hex>`.
The route looks the id up in the database, so a leaked URL shows nothing but the file it was made for, until it expires.
"""

import hashlib
import hmac
import time
import uuid

from .config import settings


def _mac(payload: str) -> str:
    return hmac.new(settings.file_url_secret.encode(), payload.encode(), hashlib.sha256).hexdigest()


def sign(render_id: uuid.UUID, expires_at: int) -> str:
    payload = f"{render_id}.{expires_at}"
    return f"{payload}.{_mac(payload)}"


def verify(token: str, now: int | None = None) -> uuid.UUID | None:
    """The render id if the token is genuine and not expired; None otherwise. Nothing says which check failed."""
    now = int(time.time()) if now is None else now
    try:
        render_id, expires, mac = token.split(".")
        render_uuid = uuid.UUID(render_id)
        expires_at = int(expires)
    except ValueError:
        return None
    # bytes: compare_digest raises TypeError on a non-ASCII str, which would be a 500 instead of a 404
    if not hmac.compare_digest(mac.encode(), _mac(f"{render_id}.{expires}").encode()):
        return None
    if expires_at <= now:
        return None
    return render_uuid


def file_url(render_id: uuid.UUID, now: int | None = None) -> str:
    now = int(time.time()) if now is None else now
    token = sign(render_id, now + settings.file_url_ttl_seconds)
    return f"{settings.api_public_url.rstrip('/')}/files/{token}"
