"""The views Claude, ChatGPT and other apps draw beside a tool call (docs/backend/mcp.md, Views).

Each one is a single HTML page, put together here from the files in this folder: an app's sandbox loads no file of ours,
only what `meta` declares. A changed view gets a new address, or apps keep drawing the old one."""

from base64 import b64encode
from functools import cache
from pathlib import Path
from urllib.parse import urlsplit

from ..config import settings

HERE = Path(__file__).parent
RESUME, SEARCH = "ui://rayume/resume-v7.html", "ui://rayume/search-v1.html"
MIME = "text/html;profile=mcp-app"
# pdf.js and the site's fonts
CDN = "https://cdn.jsdelivr.net"
ICON = "data:image/png;base64," + b64encode((HERE / "icon.png").read_bytes()).decode()

# what both views share comes first
SCRIPTS = {"resume": ("host.js", "words.js", "pages.js", "resume.js"), "search": ("host.js", "words.js", "pages.js", "search.js")}


def _origin(url: str) -> str:
    parts = urlsplit(url)
    return f"{parts.scheme}://{parts.netloc}"


def meta(description: str) -> dict:
    """A view's meta: what it says it does, and the only places it loads from: the CDN, the templates' pictures on the
    site and the companies' logos on the API. It connects to none: every call goes through the app."""
    origins = list(dict.fromkeys([CDN, _origin(settings.frontend_url), _origin(settings.api_public_url)]))
    return {"ui": {"prefersBorder": False, "csp": {"resourceDomains": origins, "connectDomains": []}},
            "openai/widgetDescription": description, "openai/widgetPrefersBorder": False,
            # ChatGPT's directory needs it. Never as ui.domain: Claude refuses to draw a view whose ui.domain isn't its own hash
            "openai/widgetDomain": _origin(settings.frontend_url),
            "openai/widgetCSP": {"resource_domains": origins, "connect_domains": []}}


@cache
def page(view: str) -> str:
    read = lambda name: (HERE / name).read_text()  # noqa: E731
    script = "\n".join(read(name) for name in SCRIPTS[view])
    return read("page.html").replace("/*STYLE*/", read("style.css") + read(f"{view}.css")).replace("/*SCRIPT*/", script).replace("{VIEW}", view)
