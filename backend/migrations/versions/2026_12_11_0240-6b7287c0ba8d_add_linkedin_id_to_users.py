"""add linkedin id to users

Revision ID: 6b7287c0ba8d
Revises: 9fe87d40f2aa
Create Date: 2026-12-11 02:40:47.217099+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '6b7287c0ba8d'
down_revision: Union[str, Sequence[str], None] = '9fe87d40f2aa'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("linkedin_id", sa.String(), nullable=True))
    op.create_unique_constraint("uq_users_linkedin_id", "users", ["linkedin_id"])


def downgrade() -> None:
    op.drop_constraint("uq_users_linkedin_id", "users", type_="unique")
    op.drop_column("users", "linkedin_id")
