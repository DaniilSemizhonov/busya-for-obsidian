"""Allow the same note to be scheduled for a new time."""

from alembic import op


revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade():
    op.drop_index("uq_active_task_message", table_name="scheduled_messages")


def downgrade():
    raise RuntimeError("Для отката этой миграции восстановите резервную копию SQLite.")
