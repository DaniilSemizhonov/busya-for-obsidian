import argparse
import os
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

from sqlalchemy.engine import make_url


def sqlite_path():
    url = make_url(os.environ.get("DATABASE_URL", "sqlite:///./publisher.sqlite3"))
    if url.get_backend_name() != "sqlite" or url.database in {None, "", ":memory:"}:
        raise ValueError
    return Path(url.database).resolve()


def copy_database(source, destination, *, restore=False):
    if source.resolve() == destination.resolve():
        raise ValueError
    fd = os.open(destination, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    os.close(fd)
    try:
        with closing(sqlite3.connect(source.resolve().as_uri() + "?mode=ro", uri=True)) as current:
            with closing(sqlite3.connect(destination)) as copy:
                current.backup(copy)
                if copy.execute("PRAGMA quick_check").fetchall() != [("ok",)]:
                    raise ValueError
                if restore:
                    with copy:
                        # A stale copy can predate a successful send to Telegram.
                        copy.execute("""
                            UPDATE scheduled_messages SET status = 'uncertain',
                            error = 'База восстановлена из копии. Требуется сверка с Telegram.'
                            WHERE status NOT IN ('draft', 'scheduled', 'blocked')
                        """)
                        copy.execute("UPDATE batches SET reconcile = 1 WHERE status != 'draft'")
    except BaseException:
        destination.unlink(missing_ok=True)
        raise


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser(description="Резервное копирование SQLite.")
    parser.add_argument("operation", choices=["backup", "restore"])
    parser.add_argument("file", type=Path)
    args = parser.parse_args()
    try:
        database = sqlite_path()
        if args.operation == "restore":
            copy_database(args.file, database, restore=True)
            print("База восстановлена. Перед созданием подборок проверьте отложку Telegram.")
        else:
            copy_database(database, args.file)
            print("Резервная копия базы создана.")
    except (OSError, ValueError, sqlite3.Error):
        print("Операция не выполнена. Проверьте исходный файл и укажите новый путь назначения.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
