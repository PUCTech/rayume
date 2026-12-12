"""template gallery metadata

Revision ID: c1d9e2a7b3f4
Revises: ccff451247d9
Create Date: 2026-12-12 00:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c1d9e2a7b3f4'
down_revision: Union[str, Sequence[str], None] = 'ccff451247d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # The gallery shows each template's attribution and shape, which until now lived hardcoded in the
    # frontend (app/templates/data.ts). Moving them to the table lets the API be the single source of truth.
    op.add_column('templates', sa.Column('author', sa.Text(), nullable=True))
    op.add_column('templates', sa.Column('license', sa.Text(), nullable=True))
    op.add_column('templates', sa.Column('abstract', sa.Text(), nullable=True))
    op.add_column('templates', sa.Column('source', sa.Text(), nullable=True))
    op.add_column('templates', sa.Column('layout', sa.Text(), nullable=True))
    op.add_column('templates', sa.Column('color', sa.Text(), nullable=True))
    op.add_column('templates', sa.Column('density', sa.Text(), nullable=True))
    op.add_column('templates', sa.Column('ats', sa.Boolean(), server_default=sa.text('false'), nullable=False))
    op.add_column('templates', sa.Column('popular', sa.Integer(), server_default=sa.text('0'), nullable=False))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('templates', 'popular')
    op.drop_column('templates', 'ats')
    op.drop_column('templates', 'density')
    op.drop_column('templates', 'color')
    op.drop_column('templates', 'layout')
    op.drop_column('templates', 'source')
    op.drop_column('templates', 'abstract')
    op.drop_column('templates', 'license')
    op.drop_column('templates', 'author')
