"""Persist a confirmed scheduled poll replacement across worker restarts."""

from alembic import op
import sqlalchemy as sa


revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("scheduled_messages", sa.Column("replacement", sa.JSON(none_as_null=True), nullable=True))


def downgrade():
    op.drop_column("scheduled_messages", "replacement")
