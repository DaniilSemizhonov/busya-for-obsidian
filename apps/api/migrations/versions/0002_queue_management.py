"""Keep removed messages in history while releasing their reservations."""

from alembic import op
import sqlalchemy as sa


revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

NAMING = {"uq": "uq_%(table_name)s_%(column_0_N_name)s"}


def upgrade():
    op.add_column("channels", sa.Column("published", sa.JSON(), nullable=True))
    op.add_column("channels", sa.Column("refresh_requested", sa.Boolean(), server_default="0", nullable=False))
    with op.batch_alter_table("scheduled_messages", recreate="always", naming_convention=NAMING) as batch:
        batch.drop_constraint("uq_scheduled_messages_channel_id_scheduled_at", type_="unique")
        batch.drop_constraint("uq_scheduled_messages_channel_id_source_file_external_id_kind", type_="unique")
        batch.add_column(sa.Column("delete_requested", sa.Boolean(), server_default="0", nullable=False))
    active = sa.text("status <> 'removed'")
    op.create_index("uq_active_task_message", "scheduled_messages",
                    ["channel_id", "source_file", "external_id", "kind"], unique=True, sqlite_where=active)
    op.create_index("uq_active_message_time", "scheduled_messages", ["channel_id", "scheduled_at"],
                    unique=True, sqlite_where=active)


def downgrade():
    raise RuntimeError("Для отката этой миграции восстановите резервную копию SQLite.")
