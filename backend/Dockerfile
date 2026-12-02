# API image. Build from backend/:  docker build -t rayume-api backend
# The root compose.yaml runs it three ways: migrate (alembic upgrade head), api and dispatcher.
FROM python:3.14-slim

COPY --from=ghcr.io/astral-sh/uv:0.13.4 /uv /bin/uv

# the venv lives outside /app, so compose can mount the source over /app/src without hiding it
ENV UV_PROJECT_ENVIRONMENT=/opt/venv UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy PATH=/opt/venv/bin:$PATH
WORKDIR /app

# dependencies first, so a code change doesn't reinstall them
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-install-project

COPY . .
RUN uv sync --locked --no-dev

EXPOSE 8000
# no --port: fastapi reads PORT (Render sets it), else 8000
CMD ["fastapi", "run", "src/backend/main.py", "--host", "0.0.0.0"]
