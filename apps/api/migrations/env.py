from alembic import context

from app.db import Base, database_engine


if context.is_offline_mode():
    raise RuntimeError("Для миграции нужен файл SQLite.")

with database_engine().connect() as connection:
    # SQLite table replacement requires suspending FK enforcement on this connection only.
    connection.exec_driver_sql("PRAGMA foreign_keys=OFF")
    connection.commit()
    with connection.begin():
        connection.exec_driver_sql("BEGIN IMMEDIATE")
        context.configure(connection=connection, target_metadata=Base.metadata)
        context.run_migrations()
        if connection.exec_driver_sql("PRAGMA foreign_key_check").first() is not None:
            raise RuntimeError("После миграции обнаружены нарушенные ссылки в SQLite.")
