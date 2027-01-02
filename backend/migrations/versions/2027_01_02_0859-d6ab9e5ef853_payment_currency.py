"""payment currency

Revision ID: d6ab9e5ef853
Revises: e5a1c09d7b34
Create Date: 2027-01-02 08:59:31.812043+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd6ab9e5ef853'
down_revision: Union[str, Sequence[str], None] = 'e5a1c09d7b34'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('payments', sa.Column('currency', sa.Text(), server_default='brl', nullable=False))
    op.create_check_constraint('ck_payments_currency', 'payments', "currency IN ('brl', 'eur', 'usd')")


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_constraint('ck_payments_currency', 'payments', type_='check')
    op.drop_column('payments', 'currency')
