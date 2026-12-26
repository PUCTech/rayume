"""exam codes: the certifications already saved get theirs, as one added now does

Revision ID: e5a1c09d7b34
Revises: b41d7c0e9a52
Create Date: 2026-12-26 22:00:00.000000+00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

from backend.exam_codes import exam_code


# revision identifiers, used by Alembic.
revision: str = 'e5a1c09d7b34'
down_revision: Union[str, Sequence[str], None] = 'b41d7c0e9a52'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    db = op.get_bind()
    rows = db.execute(sa.text("SELECT id, data FROM experiences WHERE type = 'certification' AND NOT data ? 'code'")).all()
    for id, data in rows:
        if code := exam_code("certification", data):
            db.execute(sa.text("UPDATE experiences SET data = data || jsonb_build_object('code', CAST(:code AS text)) WHERE id = :id"), {"code": code, "id": id})


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("UPDATE experiences SET data = data - 'code' WHERE type = 'certification'")
