"""ASGI middlewares around every route: a crash the site can read, and a cap on what a request may send."""

from fastapi import HTTPException
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

MAX_BODY = 1_000_000
MAX_UPLOAD = 2_500_000  # PUT /me/picture takes 2 MB, and the form around it
UPLOADS = {"/me/picture"}


class ReadableCrash:
    """An unhandled error answers 500 internal_error from inside CORSMiddleware, so the browser lets the site read it.
    It's raised again, for the server to log."""

    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        started = False

        async def sending(message: Message):
            nonlocal started
            started = started or message["type"] == "http.response.start"
            await send(message)

        try:
            await self.app(scope, receive, sending)
        except Exception:
            if not started:
                await JSONResponse({"detail": "internal_error"}, 500)(scope, receive, send)
            raise


class BodyLimit:
    """413 too_large past the cap, by Content-Length or, without one, by what arrives."""

    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        cap = MAX_UPLOAD if scope["path"] in UPLOADS else MAX_BODY
        length = dict(scope["headers"]).get(b"content-length", b"")
        if length.isdigit() and int(length) > cap:
            return await JSONResponse({"detail": "too_large"}, 413)(scope, receive, send)
        got = 0

        async def receiving() -> Message:
            nonlocal got
            message = await receive()
            got += len(message.get("body", b""))
            if got > cap:
                raise HTTPException(413, "too_large")
            return message

        await self.app(scope, receiving, send)
