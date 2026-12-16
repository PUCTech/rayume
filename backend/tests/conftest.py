import os

# Settings require a JWT secret; tests shouldn't depend on one being in backend/.env
os.environ.setdefault("JWT_SECRET", "test-secret-" + "x" * 32)
# Same for the signed-URL key (required setting, see config.py)
os.environ.setdefault("FILE_URL_SECRET", "test-file-url-secret-" + "y" * 32)
# Never the real bucket: an R2_BUCKET in backend/.env would send test files to production storage.
# Env vars beat .env, so this wins; the R2 tests build their own stubbed client.
os.environ["R2_BUCKET"] = ""
# Same for Resend: tests never send real email
os.environ["RESEND_API_KEY"] = ""

import pytest


@pytest.fixture(autouse=True)
def fresh_gemini_client():
    """ai._client keeps one client per timeout; each test mocks genai.Client, so it starts without one."""
    from backend import ai
    ai._client.cache_clear()
    yield
    ai._client.cache_clear()
