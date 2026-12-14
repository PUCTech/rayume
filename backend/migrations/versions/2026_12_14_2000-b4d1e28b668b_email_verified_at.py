"""email verified at

Revision ID: b4d1e28b668b
Revises: 6652a9ad082a
Create Date: 2026-12-14 20:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b4d1e28b668b'
down_revision: Union[str, Sequence[str], None] = '6652a9ad082a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('users', sa.Column('email_verified_at', sa.DateTime(timezone=True), nullable=True))
    # accounts from before verification existed count as verified, so nobody already signed up gets nagged
    op.execute("UPDATE users SET email_verified_at = created_at")


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('users', 'email_verified_at')
