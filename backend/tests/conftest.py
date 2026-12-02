import os

# Settings require a JWT secret; tests shouldn't depend on one being in backend/.env
os.environ.setdefault("JWT_SECRET", "test-secret-" + "x" * 32)
# Same for the signed-URL key (required setting, see config.py)
os.environ.setdefault("FILE_URL_SECRET", "test-file-url-secret-" + "y" * 32)
