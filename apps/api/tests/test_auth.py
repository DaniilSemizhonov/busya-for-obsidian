import unittest
import os
from asyncio import Event, create_task, sleep, wait_for
from contextlib import asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from unittest.mock import AsyncMock, call, patch

import httpx
from telethon import errors, types

from app.api import create_app
from app.auth_qr import local_listener
from app.cli import account, code_delivery_hint
from app.telegram import TelegramCheckError
from app.telegram_login import TelegramLogin


class AuthTest(unittest.IsolatedAsyncioTestCase):
    async def test_phone_uses_visible_input_and_code_uses_hidden_input(self):
        client = AsyncMock()
        client.get_me.return_value = None
        client.send_code_request.return_value = types.auth.SentCode(
            type=types.auth.SentCodeTypeApp(length=5), phone_code_hash="test",
        )
        client.sign_in.return_value = types.User(id=123)
        with (
            patch("sys.stdin.isatty", return_value=True),
            patch("builtins.input", return_value=" +12345678901 ") as visible,
            patch("app.cli.secret_input", return_value="54321") as hidden,
            patch("builtins.print") as output,
        ):
            self.assertEqual((await account(client, authenticate=True)).id, 123)
        visible.assert_called_once()
        hidden.assert_called_once_with("Код входа: ")
        output.assert_called_once_with(
            "Проверьте служебный чат Telegram на устройстве, где уже открыт этот аккаунт."
        )
        client.send_code_request.assert_awaited_once_with("+12345678901")
        client.sign_in.assert_awaited_once_with(phone="+12345678901", code="54321", phone_code_hash="test")

    def test_unsupported_email_setup_explains_why_no_code_was_sent(self):
        sent = types.auth.SentCode(type=types.auth.SentCodeTypeSetUpEmailRequired(), phone_code_hash="test")
        with self.assertRaisesRegex(TelegramCheckError, "настроить почту"):
            code_delivery_hint(sent)

    async def test_qr_starts_waiting_before_display_and_uses_same_account(self):
        client = AsyncMock()
        client.get_me.return_value = None
        registered = Event()
        scanned = Event()

        async def wait():
            registered.set()
            await scanned.wait()
            return types.User(id=456)

        def display(*, tty):
            self.assertTrue(registered.is_set())
            self.assertTrue(tty)
            scanned.set()

        client.qr_login.return_value = SimpleNamespace(url="tg://login?token=test", wait=wait)
        with (
            patch("sys.stdin.isatty", return_value=True),
            patch("sys.stdout.isatty", return_value=True),
            patch("builtins.print"),
            patch("qrcode.QRCode.print_ascii", side_effect=display),
        ):
            self.assertEqual((await account(client, qr=True)).id, 456)
        client.send_code_request.assert_not_called()

    async def test_qr_asks_for_2fa_when_required(self):
        client = AsyncMock()
        client.get_me.return_value = None
        client.qr_login.return_value = SimpleNamespace(
            url="tg://login?token=test",
            wait=AsyncMock(side_effect=errors.SessionPasswordNeededError(request=None)),
        )
        client.sign_in.return_value = types.User(id=789)
        with (
            patch("sys.stdin.isatty", return_value=True),
            patch("sys.stdout.isatty", return_value=True),
            patch("builtins.print"),
            patch("qrcode.QRCode.print_ascii"),
            patch("app.cli.secret_input", return_value="test-password"),
        ):
            self.assertEqual((await account(client, qr=True)).id, 789)
        client.sign_in.assert_awaited_once_with(password="test-password")

    async def test_obsidian_qr_requires_api_token_and_disappears_after_scan(self):
        client = AsyncMock()
        client.get_me.return_value = None
        ready = Event()
        scanned = Event()

        async def wait():
            await scanned.wait()
            return types.User(id=456)

        client.qr_login.return_value = SimpleNamespace(url="tg://login?token=test", wait=wait)
        endpoint = "/api/v1/telegram/auth-qr"
        headers = {"Authorization": "Bearer testing-token"}
        app = create_app(sessions=object(), token="testing-token")
        with (
            TemporaryDirectory(prefix="qr-") as directory,
            patch("sys.stdin.isatty", return_value=True),
            patch("sys.stdout.isatty", return_value=True),
            patch("builtins.print", side_effect=lambda text: ready.set() if "Obsidian" in text else None),
            patch("qrcode.QRCode.print_ascii") as console_qr,
        ):
            socket = Path(directory) / "qr"
            with patch("app.auth_qr.socket_path", return_value=socket):
                async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as api:
                    self.assertEqual((await api.get(endpoint, headers=headers)).status_code, 204)
                    login = create_task(account(client, qr=True, obsidian=True))
                    try:
                        await wait_for(ready.wait(), timeout=2)
                        self.assertEqual((await api.get(endpoint)).status_code, 401)
                        response = await api.get(endpoint, headers=headers)
                        self.assertEqual(response.status_code, 200)
                        self.assertEqual(response.headers["Content-Type"], "image/png")
                        self.assertEqual(response.headers["Cache-Control"], "no-store")
                        self.assertTrue(response.content.startswith(b"\x89PNG\r\n\x1a\n"))
                    finally:
                        scanned.set()
                        self.assertEqual((await wait_for(login, timeout=2)).id, 456)
                    self.assertEqual((await api.get(endpoint, headers=headers)).status_code, 204)
                    self.assertFalse(socket.exists())
            console_qr.assert_not_called()

    async def test_login_started_in_obsidian_supports_2fa_and_cancellation(self):
        client = AsyncMock()
        client.get_me.return_value = None
        scanned = Event()
        client.sign_in.side_effect = [errors.PasswordHashInvalidError(request=None), types.User(id=456)]

        async def scan():
            await scanned.wait()
            raise errors.SessionPasswordNeededError(request=None)

        client.qr_login.return_value = SimpleNamespace(url="tg://login?token=test", wait=scan)

        @asynccontextmanager
        async def connect(*_args, **_kwargs):
            yield client

        login = TelegramLogin("test.session", expected_account=lambda: 456)
        endpoint = "/api/v1/telegram/login"
        headers = {"Authorization": "Bearer login-token"}

        async def until_status(api, attempt, status):
            while True:
                response = await api.get(attempt, headers=headers)
                self.assertEqual(response.status_code, 200)
                data = response.json()
                if data["status"] == status:
                    return data
                await sleep(0.01)

        with (
            TemporaryDirectory(prefix="login-") as directory,
            patch.dict(os.environ, {"TELEGRAM_LOGIN_TOKEN": "login-token"}),
            patch("app.telegram_login.connected_client", connect),
        ):
            socket = Path(directory) / "login"
            with patch("app.telegram_login.login_socket_path", return_value=socket):
                app = create_app(sessions=object(), token="publishing-token")
                async with (
                    local_listener(socket, login.handle),
                    httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as api,
                ):
                    try:
                        denied = await api.post(endpoint, headers={"Authorization": "Bearer publishing-token"})
                        self.assertEqual(denied.status_code, 401)
                        started = await api.post(endpoint, headers=headers)
                        self.assertEqual(started.headers["Cache-Control"], "no-store")
                        attempt = endpoint + "/" + started.json()["id"]
                        state = await wait_for(until_status(api, attempt, "scan"), 2)
                        self.assertTrue(state["png"].startswith("iVBOR"))
                        self.assertEqual((await api.post(endpoint, headers=headers)).status_code, 409)

                        scanned.set()
                        state = await wait_for(until_status(api, attempt, "password"), 2)
                        self.assertNotIn("png", state)
                        password = attempt + "/password"
                        await api.post(password, headers=headers, json={"password": "wrong"})
                        state = await wait_for(until_status(api, attempt, "password"), 2)
                        self.assertIn("Неверный пароль", state["detail"])
                        await api.post(password, headers=headers, json={"password": "correct"})
                        await wait_for(until_status(api, attempt, "authorized"), 2)
                        self.assertEqual(client.sign_in.await_args_list, [call(password="wrong"), call(password="correct")])

                        scanned.clear()
                        restarted = await api.post(endpoint, headers=headers)
                        attempt = endpoint + "/" + restarted.json()["id"]
                        await wait_for(until_status(api, attempt, "scan"), 2)
                        cancelled = await api.delete(attempt, headers=headers)
                        self.assertEqual(cancelled.json()["status"], "cancelled")
                        self.assertNotIn("png", cancelled.json())
                        self.assertTrue(login.task.done())
                    finally:
                        await login.close()
