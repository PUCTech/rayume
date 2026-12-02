"""Alembic environment: how `alembic` finds the database and the models.

The URL comes from `backend.config.settings` (env var > backend/.env > default),
never from alembic.ini, so there is one place that knows the connection string.
"""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool

from backend import models  # noqa: F401  (importing registers every table on Base.metadata)
from backend.config import settings
from backend.db import Base

config = context.config
# configparser treats % as interpolation, so escape it (Supabase passwords are URL-encoded)
config.set_main_option("sqlalchemy.url", settings.database_url.replace("%", "%%"))

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# What `alembic revision --autogenerate` and `alembic check` compare the database against
target_metadata = Base.metadata

# Shared by both modes. compare_type makes autogenerate notice a changed column type.
CONTEXT_OPTS = {
    "target_metadata": target_metadata,
    "compare_type": True,
    "compare_server_default": True,
}


def run_migrations_offline() -> None:
    """Emit the SQL as text (`alembic upgrade head --sql`) instead of running it."""
    context.configure(
        url=config.get_main_option("sqlalchemy.url"),
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        **CONTEXT_OPTS,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Connect to the database and run the migrations."""
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(connection=connection, **CONTEXT_OPTS)

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
