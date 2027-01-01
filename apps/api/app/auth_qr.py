import asyncio
import fcntl
import os
import stat
from contextlib import asynccontextmanager, suppress
from io import BytesIO
from pathlib import Path

from .telegram import TelegramCheckError


def socket_path():
    return Path(os.environ.get("TELEGRAM_QR_SOCKET", "/data/telegram-auth-qr.sock"))


@asynccontextmanager
async def local_listener(path, handler):
    directory = path.parent.stat()
    if directory.st_uid != os.getuid() or stat.S_IMODE(directory.st_mode) & 0o077:
        raise TelegramCheckError("Для QR нужен закрытый каталог API и worker с правами 0700.")
    lock = os.open(path.with_suffix(".lock"), os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    try:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise TelegramCheckError("Сокет входа в Telegram уже используется.") from None
        # A previous process may have exited without unlinking its socket.
        with suppress(FileNotFoundError):
            if not stat.S_ISSOCK(path.lstat().st_mode):
                raise TelegramCheckError("Путь для QR занят другим файлом.")
            path.unlink()
        try:
            server = await asyncio.start_unix_server(handler, path=path)
            async with server:
                yield
        finally:
            path.unlink(missing_ok=True)
    finally:
        os.close(lock)


def qr_png(code):
    buffer = BytesIO()
    code.make_image().save(buffer, format="PNG")
    return buffer.getvalue()


@asynccontextmanager
async def share_qr(code):
    png = qr_png(code)

    def send(_reader, writer):
        writer.write(png)
        writer.close()

    async with local_listener(socket_path(), send):
        yield


async def read_qr():
    try:
        async with asyncio.timeout(1):
            reader, writer = await asyncio.open_unix_connection(socket_path())
            try:
                return await reader.read()
            finally:
                writer.close()
    except (FileNotFoundError, ConnectionError, TimeoutError):
        return None
