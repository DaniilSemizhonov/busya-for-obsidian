import os
from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import ForeignKey, Index, Integer, JSON, LargeBinary, String, create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker


def uuid():
    return str(uuid4())


def utc_stamp():
    return int(datetime.now(timezone.utc).timestamp())


class Base(DeclarativeBase):
    pass


class Channel(Base):
    __tablename__ = "channels"

    peer_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    title: Mapped[str]
    username: Mapped[str | None]
    available: Mapped[bool]
    checked_at: Mapped[int]
    history: Mapped[list | None] = mapped_column(JSON)
    history_at: Mapped[int | None]
    published: Mapped[list | None] = mapped_column(JSON)
    refresh_requested: Mapped[bool] = mapped_column(default=False, server_default="0")


class Account(Base):
    __tablename__ = "accounts"

    id: Mapped[int] = mapped_column(primary_key=True, default=1)
    telegram_user_id: Mapped[int | None]
    flood_until: Mapped[int | None]
    status: Mapped[str]
    checked_at: Mapped[int]


class Image(Base):
    __tablename__ = "images"

    digest: Mapped[str] = mapped_column(String(64), primary_key=True)
    mime: Mapped[str]
    data: Mapped[bytes] = mapped_column(LargeBinary)
    expires_at: Mapped[int | None]


class Batch(Base):
    __tablename__ = "batches"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid)
    payload: Mapped[dict] = mapped_column(JSON)
    fingerprint: Mapped[str] = mapped_column(String(64), unique=True)
    channel_id: Mapped[int] = mapped_column(ForeignKey("channels.peer_id"))
    status: Mapped[str] = mapped_column(default="draft")
    reconcile: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[int] = mapped_column(default=utc_stamp)


class Message(Base):
    __tablename__ = "scheduled_messages"
    __table_args__ = (
        Index("uq_active_task_message", "channel_id", "source_file", "external_id", "kind",
              unique=True, sqlite_where=text("status <> 'removed'")),
        Index("uq_active_message_time", "channel_id", "scheduled_at",
              unique=True, sqlite_where=text("status <> 'removed'")),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid)
    batch_id: Mapped[str] = mapped_column(ForeignKey("batches.id"), index=True)
    channel_id: Mapped[int]
    source_file: Mapped[str]
    external_id: Mapped[str]
    position: Mapped[int]
    kind: Mapped[str]
    scheduled_at: Mapped[int]
    telegram_id: Mapped[int | None]
    random_id: Mapped[int] = mapped_column(unique=True)
    idempotency_key: Mapped[str] = mapped_column(String(64), unique=True)
    content_hash: Mapped[str] = mapped_column(String(64))
    status: Mapped[str]
    attempts: Mapped[int] = mapped_column(default=0)
    error: Mapped[str | None]
    warning: Mapped[str | None]
    verified_at: Mapped[int | None]
    retry_at: Mapped[int | None]
    delete_requested: Mapped[bool] = mapped_column(default=False, server_default="0")
    replacement: Mapped[dict | None] = mapped_column(JSON(none_as_null=True))


class OperationLog(Base):
    __tablename__ = "operation_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=uuid)
    batch_id: Mapped[str] = mapped_column(ForeignKey("batches.id"), index=True)
    message_id: Mapped[str] = mapped_column(ForeignKey("scheduled_messages.id"))
    event: Mapped[str]
    created_at: Mapped[int] = mapped_column(default=utc_stamp)


def database_engine(url=None):
    url = url or os.environ.get("DATABASE_URL", "sqlite:///./publisher.sqlite3")
    engine = create_engine(url)
    if engine.dialect.name != "sqlite":
        raise ValueError("В MVP поддерживается SQLite.")

    @event.listens_for(engine, "connect")
    def configure(connection, _record):
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA busy_timeout=5000")
        cursor.close()

    return engine


def database_sessions(url=None):
    return sessionmaker(bind=database_engine(url), expire_on_commit=False)


def set_message(db, message_id, status, **changes):
    message = db.get(Message, message_id)
    message.status = status
    message.warning = None
    for field, value in changes.items():
        setattr(message, field, value)
    db.add(OperationLog(batch_id=message.batch_id, message_id=message.id, event=status))
