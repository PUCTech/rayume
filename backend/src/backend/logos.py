"""Company logos for saved jobs, copied once from LinkedIn's image host into our storage.

The extension reads the logo's URL off the LinkedIn job it saves. LinkedIn's image links are signed and expire,
and loading them would tell LinkedIn every time someone opens /jobs, so the API fetches the image once, checks it
is a real small picture, and keeps a clean WebP copy served from GET /logos/{name} (routers/job_postings.py).

This is the one place the API fetches a URL a client sent (docs/security/README.md, SSRF): https only, the one
host below, no redirects, a short timeout and a byte cap. Anything else, or any failure, means no logo: the job
still saves and shows its initial.
"""

import re
import secrets
from io import BytesIO

import httpx
from PIL import Image

from .config import settings
from .storage import get_storage

LOGO_HOST = "media.licdn.com"
MAX_LOGO_BYTES = 512 * 1024
MAX_LOGO_PIXELS = 2048 * 2048
LOGO_SIDE = 128
LOGO_FORMATS = ("JPEG", "PNG", "WEBP")
LOGO_NAME = re.compile(r"^[A-Za-z0-9_-]{22}\.webp$")


def logo_base() -> str:
    return f"{settings.api_public_url.rstrip('/')}/logos/"


def fetch(url: httpx.URL) -> bytes | None:
    """The image's bytes, or None past the cap or on any answer but 200."""
    with httpx.stream("GET", url, timeout=5, follow_redirects=False) as res:
        if res.status_code != 200:
            return None
        data = bytearray()
        for chunk in res.iter_bytes():
            data += chunk
            if len(data) > MAX_LOGO_BYTES:
                return None
        return bytes(data)


def copy_logo(source: str | None) -> str | None:
    """Our URL for a copy of the logo at `source`, or None when it isn't LinkedIn's or isn't a usable image."""
    if not source:
        return None
    url = httpx.URL(source)
    if url.scheme != "https" or url.host != LOGO_HOST or url.port not in (None, 443):
        return None
    try:
        data = fetch(url)
        if data is None:
            return None
        with Image.open(BytesIO(data), formats=LOGO_FORMATS) as img:
            if img.width * img.height > MAX_LOGO_PIXELS:
                return None
            img.verify()
        # re-encoded from the pixels only, so nothing else the file carried survives
        with Image.open(BytesIO(data), formats=LOGO_FORMATS) as img:
            img = img.convert("RGBA" if img.mode in ("RGBA", "LA", "P") else "RGB")
            img.thumbnail((LOGO_SIDE, LOGO_SIDE))
            out = BytesIO()
            img.save(out, format="WEBP", quality=85)
    except (httpx.HTTPError, OSError, SyntaxError, ValueError, Image.DecompressionBombError):
        return None
    name = f"{secrets.token_urlsafe(16)}.webp"
    get_storage().put(f"logos/{name}", out.getvalue())
    return logo_base() + name


def drop_logo(url: str | None) -> None:
    """Delete a stored copy; a URL that isn't ours is left alone."""
    if url and url.startswith(logo_base()):
        name = url.removeprefix(logo_base())
        if LOGO_NAME.fullmatch(name):
            get_storage().delete(f"logos/{name}")
