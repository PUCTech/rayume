"""The dispatcher's only call into the LaTeX worker: POST /compile (docs/backend/architecture/render-worker.md).

Errors come back as a status code and, for 422, the worker's error lines. Timeouts and connection errors
raise httpx exceptions for the caller to map. The token is sent in the header and never logged.
`url` is http://host:port, or unix:/path/to/socket for the VM's worker, which has no network.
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


def compile_pdf(
    *,
    url: str,
    token: str,
    template: str,
    tex: str,
    body: str,
    timeout: float,
    transport: httpx.BaseTransport | None = None,
) -> CompileResult:
    if url.startswith("unix:"):
        transport = transport or httpx.HTTPTransport(uds=url.removeprefix("unix:"))
        url = "http://latex-worker"
    with httpx.Client(timeout=timeout, transport=transport) as client:
        response = client.post(
            f"{url.rstrip('/')}/compile",
            json={"template": template, "tex": tex, "body": body},
            headers={"Authorization": f"Bearer {token}"},
        )
    if response.status_code == 200:
        return CompileResult(200, pdf=response.content)
    lines = []
    if response.status_code == 422:
        # the worker only sends error lines; keep only those in case it ever sends more
        lines = [line for line in response.text.splitlines() if ERROR_LINE.match(line)][:20]
    return CompileResult(response.status_code, error_lines=lines)
