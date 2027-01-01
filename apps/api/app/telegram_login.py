import asyncio
import json
from base64 import b64encode
from uuid import uuid4

import qrcode
from telethon import errors, types

from .auth_qr import qr_png, socket_path
from .session import SessionInUse, connected_client
from .telegram import TelegramCheckError


def login_socket_path():
    return socket_path().with_name("telegram-login.sock")


async def login_request(action, **fields):
    async with asyncio.timeout(3):
        reader, writer = await asyncio.open_unix_connection(login_socket_path())
        try:
            writer.write(json.dumps({"action": action, **fields}).encode() + b"\n")
            await writer.drain()
            return json.loads(await reader.readline())
        finally:
            writer.close()


class TelegramLogin:
    def __init__(self, path, expected_account):
        self.path = path
        self.expected_account = expected_account
        self.attempt = None
        self.task = None
        self.password = None

    def update(self, status, **fields):
        self.attempt = {"id": self.attempt["id"], "status": status, **fields}

    def dispatch(self, command):
        action = command["action"]
        if action == "start":
            if self.task and not self.task.done():
                return {"error": 409, "detail": "Вход уже запущен. Дождитесь окончания попытки."}
            self.attempt = {"id": str(uuid4()), "status": "starting"}
            self.task = asyncio.create_task(self.run())
        elif not self.attempt or command["id"] != self.attempt["id"]:
            return {"error": 404, "detail": "Попытка входа завершилась. Запустите новую."}
        elif action == "password" and self.task and not self.task.done():
            if self.attempt["status"] != "password" or not self.password or self.password.done():
                return {"error": 409, "detail": "Telegram сейчас не ожидает пароль."}
            self.update("checking_password")
            self.password.set_result(command["password"])
        elif action == "cancel" and self.task and not self.task.done() and not self.task.cancelling():
            self.update("cancelled")
            self.task.cancel()
        return self.attempt

    async def handle(self, reader, writer):
        try:
            async with asyncio.timeout(2):
                command = json.loads(await reader.readline())
                reply = self.dispatch(command)
                if command["action"] == "cancel" and reply.get("status") == "cancelled":
                    await asyncio.shield(asyncio.gather(self.task, return_exceptions=True))
                writer.write(json.dumps(reply).encode() + b"\n")
                await writer.drain()
        except (ConnectionError, TimeoutError, ValueError, KeyError, TypeError):
            pass
        finally:
            writer.close()

    async def run(self):
        try:
            async with asyncio.timeout(180):
                async with connected_client(self.path, auth=True, receive_updates=True) as client:
                    expected = self.expected_account()
                    existing = await client.get_me()
                    me = existing if existing is not None else await self.scan(client)
                    if not isinstance(me, types.User) or me.bot or (expected is not None and me.id != expected):
                        if existing is None:
                            await client.log_out()
                        self.update("failed", detail="Нужен личный аккаунт Telegram, к которому привязан сервер.")
                        return
                self.update("authorized")
        except SessionInUse:
            self.update("failed", detail="Worker уже подключён к Telegram или сессия занята. Проверьте подключение и при необходимости повторите.")
        except TimeoutError:
            self.update("expired", detail="Срок действия попытки истёк. Запустите вход снова.")
        except errors.FloodWaitError as exc:
            self.update("failed", detail=f"Telegram просит подождать {exc.seconds} с.")
        except TelegramCheckError as exc:
            self.update("failed", detail=str(exc))
        except (errors.RPCError, OSError, TypeError, ValueError):
            self.update("failed", detail="Вход в Telegram не завершился. Проверьте настройки worker или повторите попытку.")

    async def scan(self, client):
        login = await client.qr_login()
        code = qrcode.QRCode()
        code.add_data(login.url)
        png = b64encode(qr_png(code)).decode("ascii")
        try:
            # The task subscribes to approval before the worker can return the QR to a caller.
            confirmation = asyncio.create_task(login.wait())
            self.update("scan", png=png)
            return await confirmation
        except errors.SessionPasswordNeededError:
            detail = "Telegram запросил пароль двухэтапной аутентификации."
            while True:
                self.password = asyncio.get_running_loop().create_future()
                self.update("password", detail=detail)
                try:
                    return await client.sign_in(password=await self.password)
                except errors.PasswordHashInvalidError:
                    detail = "Неверный пароль двухэтапной аутентификации. Попробуйте ещё раз."
                finally:
                    self.password = None

    async def close(self):
        if self.task and not self.task.done():
            if not self.task.cancelling():
                self.task.cancel()
            await asyncio.gather(self.task, return_exceptions=True)
