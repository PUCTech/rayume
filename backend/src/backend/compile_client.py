"""The calls into the LaTeX worker: POST /compile (docs/backend/architecture/render-worker.md), from the
dispatcher (stored renders) and from POST /renders/live (the editor's live preview).

Errors come back as a status code and, for 422, the worker's error lines. Timeouts and connection errors
raise httpx exceptions for the caller to map. The token is sent in the header and never logged.
`url` is http(s)://host[:port], or unix:/path/to/socket for the VM's worker, which has no network.
`client`, when given, is kept open across calls (the live preview's, so each keystroke doesn't pay for a new
TLS connection); it must already speak to the socket when `url` is a unix: one (see `worker_client`).
"""

import re
from dataclasses import dataclass, field

import httpx

ERROR_LINE = re.compile(r"^error: .+\.tex:\d+: .*$")


@dataclass
class CompileResult:
    status_code: int
    pdf: bytes | None = None
    error_lines: list[str] = field(default_factory=list)


def worker_client(url: str, timeout: float) -> httpx.Client:
    """A client for the worker at `url`, over its socket file when it's a unix: URL."""
    transport = httpx.HTTPTransport(uds=url.removeprefix("unix:")) if url.startswith("unix:") else None
    return httpx.Client(timeout=timeout, transport=transport)


def compile_pdf(
    *,
    url: str,
    token: str,
    template: str,
    tex: str,
    body: str | None,
    timeout: float,
    transport: httpx.BaseTransport | None = None,
    session: str | None = None,
    client: httpx.Client | None = None,
) -> CompileResult:
    payload = {"template": template, "tex": tex, "body": body}
    if session is not None:
        payload["session"] = session
    endpoint = f"{'http://latex-worker' if url.startswith('unix:') else url.rstrip('/')}/compile"
    headers = {"Authorization": f"Bearer {token}"}
    if client is not None:
        response = client.post(endpoint, json=payload, headers=headers, timeout=timeout)
    else:
        if url.startswith("unix:"):
            transport = transport or httpx.HTTPTransport(uds=url.removeprefix("unix:"))
        with httpx.Client(timeout=timeout, transport=transport) as own:
            response = own.post(endpoint, json=payload, headers=headers)
    if response.status_code == 200:
        return CompileResult(200, pdf=response.content)
    lines = []
    if response.status_code == 422:
        # the worker only sends error lines; keep only those in case it ever sends more
        lines = [line for line in response.text.splitlines() if ERROR_LINE.match(line)][:20]
    return CompileResult(response.status_code, error_lines=lines)
