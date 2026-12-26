"""payment credit

Revision ID: b41d7c0e9a52
Revises: 6a0a78018731
Create Date: 2026-12-26 05:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b41d7c0e9a52'
down_revision: Union[str, Sequence[str], None] = '6a0a78018731'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('payments', sa.Column('credit', sa.Integer(), server_default='0', nullable=False))
    op.create_check_constraint('ck_payments_credit', 'payments', 'credit >= 0')


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint('ck_payments_credit', 'payments', type_='check')
    op.drop_column('payments', 'credit')
