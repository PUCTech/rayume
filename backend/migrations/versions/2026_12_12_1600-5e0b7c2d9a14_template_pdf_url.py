"""template pdf url and language

Revision ID: 5e0b7c2d9a14
Revises: c1d9e2a7b3f4
Create Date: 2026-12-12 16:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5e0b7c2d9a14'
down_revision: Union[str, Sequence[str], None] = 'c1d9e2a7b3f4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('templates', sa.Column('pdf_url', sa.Text(), nullable=True))
    op.add_column('templates', sa.Column('language', sa.Text(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('templates', 'language')
    op.drop_column('templates', 'pdf_url')
