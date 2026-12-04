import fcntl
import os
import stat
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path

from telethon import TelegramClient

from .telegram import TelegramCheckError


class SessionInUse(TelegramCheckError):
    pass


def session_path():
    return Path(os.environ.get("TELEGRAM_SESSION_PATH", ".data/telegram.session")).expanduser().absolute()


@contextmanager
def session_lock(path, *, create=False):
    if path.suffix != ".session":
        raise TelegramCheckError("Путь к сессии должен заканчиваться на .session.")
    if create:
        path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    if not path.parent.is_dir():
        raise TelegramCheckError("Сессии ещё нет. Сначала выполните auth.")
    if path.parent.resolve() != path.parent or path.parent.stat().st_uid != os.getuid():
        raise TelegramCheckError("Для сессии нужен отдельный локальный каталог пользователя.")
    if stat.S_IMODE(path.parent.stat().st_mode) & 0o077:
        raise TelegramCheckError("Ограничьте права каталога сессии до 0700.")
    lock_file = path.with_suffix(".session.lock")
    fd = os.open(lock_file, os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    try:
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise SessionInUse("Сессия уже используется другим процессом.") from None
        for suffix in ("", "-journal", "-wal", "-shm"):
            file = path.with_name(path.name + suffix)
            if file.is_symlink():
                raise TelegramCheckError("Символьная ссылка для файла сессии запрещена.")
            if file.exists() and (
                not file.is_file()
                or file.stat().st_uid != os.getuid()
                or stat.S_IMODE(file.stat().st_mode) & 0o077
            ):
                raise TelegramCheckError("Файлы сессии должны принадлежать вам и иметь права 0600.")
        yield
    finally:
        os.close(fd)


@asynccontextmanager
async def connected_client(path, *, auth=False, receive_updates=False):
    api_hash = os.environ.get("TELEGRAM_API_HASH", "").strip()
    try:
        api_id = int(os.environ.get("TELEGRAM_API_ID", ""))
    except ValueError:
        api_id = 0
    if not 0 < api_id < 2**31 or not api_hash:
        raise TelegramCheckError("Задайте TELEGRAM_API_ID и TELEGRAM_API_HASH в окружении.")
    with session_lock(path, create=auth):
        if not auth and not path.is_file():
            raise TelegramCheckError("Сессии ещё нет. Сначала выполните auth.")
        client = TelegramClient(
            str(path), api_id, api_hash,
            request_retries=2 if auth else 0, flood_sleep_threshold=0, auto_reconnect=False,
            receive_updates=receive_updates, raise_last_call_error=True, timeout=15,
        )
        try:
            await client.connect()
            yield client
        finally:
            await client.disconnect()
