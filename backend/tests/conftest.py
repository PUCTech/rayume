import os

# Settings require a JWT secret; tests shouldn't depend on one being in backend/.env
os.environ.setdefault("JWT_SECRET", "test-secret-" + "x" * 32)
# Same for the signed-URL key (required setting, see config.py)
os.environ.setdefault("FILE_URL_SECRET", "test-file-url-secret-" + "y" * 32)

from argon2 import PasswordHasher  # noqa: E402

from backend import security  # noqa: E402

# Production cost makes a third of the suite's time; tests only need real argon2 hashes, not slow ones
security.hasher = PasswordHasher(time_cost=1, memory_cost=8, parallelism=1)
