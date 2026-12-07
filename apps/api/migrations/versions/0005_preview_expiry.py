"""Expire generated preview PNGs independently of publication attachments."""

from alembic import op
import sqlalchemy as sa


revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("images", sa.Column("expires_at", sa.Integer(), nullable=True))
    op.execute("""
        UPDATE images SET expires_at = 0
        WHERE mime = 'image/png' AND digest NOT IN (
            SELECT json_extract(task.value, '$.image')
            FROM batches, json_each(batches.payload, '$.tasks') AS task
            WHERE json_extract(task.value, '$.image') IS NOT NULL
        )
    """)


def downgrade():
    op.drop_column("images", "expires_at")
