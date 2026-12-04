import unittest
from asyncio import Event
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from telethon import errors, types

from app.cli import account, code_delivery_hint
from app.telegram import TelegramCheckError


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
