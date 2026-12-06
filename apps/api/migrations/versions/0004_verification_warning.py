"""Keep differences reported for confirmed scheduled messages."""

from alembic import op
import sqlalchemy as sa


revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("scheduled_messages", sa.Column("warning", sa.String(), nullable=True))


def downgrade():
    op.drop_column("scheduled_messages", "warning")
