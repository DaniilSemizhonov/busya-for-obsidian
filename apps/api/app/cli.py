import argparse
import asyncio
import getpass
import json
import logging
import os
import re
import sys
import warnings
from contextlib import suppress
from datetime import datetime, timedelta, timezone
from pathlib import Path
from secrets import token_hex
from tempfile import NamedTemporaryFile

import qrcode
from telethon import errors, functions, types, utils

from .auth_qr import share_qr
from .session import connected_client, session_lock, session_path
from .telegram import (
    Quiz,
    TelegramCheckError,
    new_random_id,
    publishable_channels,
    quiz_request,
    response_scheduled_id,
    scheduled_history,
    test_channel,
    verify_scheduled_quiz,
)


RPC_MESSAGES = {
    "ScheduleTooMuchError": "Отложка Telegram заполнена.",
    "ScheduleDateTooLateError": "Дата публикации слишком далека.",
    "ScheduleBotNotAllowedError": "Telegram отклонил постановку для бот-сессии.",
    "ChatAdminRequiredError": "У аккаунта нет права публикации в канале.",
    "ChatWriteForbiddenError": "Telegram запретил публикацию в канале.",
    "PeerIdInvalidError": "Telegram не распознал канал.",
    "ChannelPrivateError": "Канал недоступен аккаунту.",
    "RandomIdDuplicateError": "Telegram уже видел ID запроса. Требуется сверка с отложкой.",
    "AuthKeyUnregisteredError": "Сессия Telegram недействительна.",
    "SessionRevokedError": "Сессия Telegram отозвана.",
    "PhoneCodeInvalidError": "Неверный код входа.",
    "PhoneCodeExpiredError": "Код входа истёк.",
    "PasswordHashInvalidError": "Неверный пароль двухэтапной аутентификации.",
    "ApiIdInvalidError": "Telegram отклонил API ID или API Hash.",
    "PhoneNumberInvalidError": "Неверный формат номера телефона.",
    "PollAnswersInvalidError": "Telegram отклонил варианты викторины.",
    "QuizCorrectAnswersTooMuchError": "Telegram отклонил число правильных ответов.",
    "QuizCorrectAnswerInvalidError": "Telegram отклонил индекс правильного ответа.",
}
SEND_REJECTIONS = {
    "ScheduleTooMuchError", "ScheduleDateTooLateError", "ScheduleBotNotAllowedError",
    "ChatAdminRequiredError", "ChatWriteForbiddenError", "PeerIdInvalidError",
    "ChannelPrivateError", "PollAnswersInvalidError", "QuizCorrectAnswersTooMuchError",
    "QuizCorrectAnswerInvalidError",
}


CODE_DELIVERY = {
    types.auth.SentCodeTypeApp: "Проверьте служебный чат Telegram на устройстве, где уже открыт этот аккаунт.",
    types.auth.SentCodeTypeEmailCode: "Проверьте почту, привязанную к входу в Telegram, включая папку «Спам».",
    types.auth.SentCodeTypeSms: "Telegram отправил код по SMS.",
    types.auth.SentCodeTypeSmsWord: "Telegram отправил кодовое слово по SMS.",
    types.auth.SentCodeTypeSmsPhrase: "Telegram отправил кодовую фразу по SMS.",
    types.auth.SentCodeTypeCall: "Telegram продиктует код по телефону.",
    types.auth.SentCodeTypeMissedCall: "Telegram сделает короткий звонок. Код — последние цифры номера звонящего.",
    types.auth.SentCodeTypeFlashCall: "Telegram сделает короткий звонок. Код — номер звонящего.",
}

UNSUPPORTED_CODE_DELIVERY = {
    types.auth.SentCodeTypeSetUpEmailRequired: "Telegram требует настроить почту для входа в официальном приложении.",
    types.auth.SentCodeTypeFirebaseSms: "Telegram выбрал способ доставки SMS, доступный в официальном мобильном приложении.",
    types.auth.SentCodeTypeFragmentSms: "Telegram выбрал доставку кода через Fragment. Завершите этот вход в официальном приложении.",
}


def code_delivery_hint(sent):
    if not isinstance(sent, types.auth.SentCode):
        raise TelegramCheckError("Telegram запросил способ подтверждения, который эта команда не поддерживает.")
    delivery = type(sent.type)
    if delivery in UNSUPPORTED_CODE_DELIVERY:
        raise TelegramCheckError(UNSUPPORTED_CODE_DELIVERY[delivery])
    return CODE_DELIVERY.get(delivery, "Telegram принял запрос. Проверьте сообщения, SMS и почту для входа.")


def secret_input(prompt):
    if not sys.stdin.isatty():
        raise TelegramCheckError("Для входа откройте интерактивный терминал.")
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        try:
            return getpass.getpass(prompt)
        except getpass.GetPassWarning:
            raise TelegramCheckError("Терминал не поддерживает скрытый ввод.") from None


async def authenticate_by_qr(client, *, obsidian=False):
    if not sys.stdin.isatty() or not sys.stdout.isatty():
        raise TelegramCheckError("Для входа по QR откройте интерактивную консоль.")
    login = await client.qr_login()
    code = qrcode.QRCode()
    code.add_data(login.url)
    code.make()
    print("В Telegram откройте Настройки → Устройства → Подключить устройство и отсканируйте QR.")
    confirmation = asyncio.create_task(login.wait())
    try:
        # Telethon должен подписаться на подтверждение до показа QR.
        await asyncio.sleep(0)
        if obsidian:
            async with share_qr(code):
                print("QR доступен в Obsidian: Настройки → Busya → Telegram → Показать QR.")
                return await confirmation
        code.print_ascii(tty=True)
        return await confirmation
    except TimeoutError:
        raise TelegramCheckError("Срок действия QR истёк. Запустите auth-qr ещё раз.") from None
    except errors.SessionPasswordNeededError:
        return await client.sign_in(password=secret_input("Пароль двухэтапной аутентификации: "))
    except TypeError:
        # Не выводим неожиданный ответ библиотеки: он может содержать токен.
        raise TelegramCheckError("Telegram вернул неожиданный ответ при подтверждении QR.") from None
    finally:
        if not confirmation.done():
            confirmation.cancel()
            with suppress(asyncio.CancelledError):
                await confirmation


async def account(client, *, authenticate=False, qr=False, obsidian=False):
    me = await client.get_me()
    if me is None and authenticate:
        if not sys.stdin.isatty():
            raise TelegramCheckError("Для входа откройте интерактивный терминал.")
        phone = input("Номер телефона с кодом страны (например, +7…): ").strip()
        sent = await client.send_code_request(phone)
        print(code_delivery_hint(sent))
        code = secret_input("Код входа: ").strip()
        try:
            me = await client.sign_in(phone=phone, code=code, phone_code_hash=sent.phone_code_hash)
        except errors.SessionPasswordNeededError:
            me = await client.sign_in(password=secret_input("Пароль двухэтапной аутентификации: "))
    elif me is None and qr:
        me = await authenticate_by_qr(client, obsidian=obsidian)
    if not isinstance(me, types.User) or me.bot:
        raise TelegramCheckError("Требуется авторизация личного аккаунта. Выполните auth.")
    return me


def channel_id(value):
    if re.fullmatch(r"-100[0-9]{1,16}", value):
        marked_id = int(value)
        raw_id, peer_type = utils.resolve_id(marked_id)
        if 0 < raw_id and -(2**63) <= marked_id and peer_type is types.PeerChannel:
            return marked_id
    raise argparse.ArgumentTypeError("Укажите числовой ID канала в формате -100…")


def allowed_channels():
    entries = os.environ.get("TELEGRAM_ALLOWED_CHANNEL_IDS", "").split(",")
    try:
        return {channel_id(entry.strip()) for entry in entries if entry.strip()}
    except argparse.ArgumentTypeError:
        raise TelegramCheckError("Проверьте формат TELEGRAM_ALLOWED_CHANNEL_IDS.") from None


def save_attempt(path: Path, attempt: dict):
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as file:
        temporary = Path(file.name)
        try:
            json.dump(attempt, file)
            file.flush()
            os.fsync(file.fileno())
            temporary.replace(path)
        finally:
            temporary.unlink(missing_ok=True)
    fd = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def smoke_quiz(marker):
    return Quiz(
        question=f"Тест отложки {marker}. Сколько бит в байте?",
        answers=("4", "8", "16", "32"),
        correct=1,
        explanation="Один байт содержит восемь бит.",
    )


async def smoke_test(client, args, path):
    allowed = allowed_channels()
    channel = await test_channel(client, args.channel_id, allowed)
    peer = utils.get_input_peer(channel)
    journal = path.with_name(f"{path.name}.test-{args.channel_id}.json")
    if journal.exists():
        attempt = json.loads(journal.read_text(encoding="utf-8"))
        quiz = smoke_quiz(attempt["marker"])
        scheduled_at = datetime.fromisoformat(attempt["scheduled_at"])
        print("Найдена незавершённая попытка. Проверяю отложку Telegram.")
    else:
        if args.reconcile_only:
            raise TelegramCheckError("Для этого канала нет незавершённой попытки.")
        quiz = smoke_quiz(marker := token_hex(6))
        scheduled_at = datetime.now(timezone.utc).replace(microsecond=0) + timedelta(minutes=args.minutes)
        print(f"Канал {channel.title!r}, ID {args.channel_id}.")
        print(f"Будет поставлена одна тестовая викторина на {scheduled_at:%Y-%m-%d %H:%M:%S} UTC.")
        if input("Введите ID канала для подтверждения: ").strip() != str(args.channel_id):
            print("Операция отменена.")
            return
        random_id = new_random_id()
        history = await asyncio.wait_for(scheduled_history(client, peer), timeout=20)
        if any(getattr(message, "date", None) == scheduled_at for message in history):
            raise TelegramCheckError("На это время в отложке уже есть сообщение. Выберите другую задержку.")
        attempt = {
            "marker": marker,
            "scheduled_at": scheduled_at.isoformat(),
            "random_id": random_id,
        }
        save_attempt(journal, attempt)
        try:
            # Проверяем запас после чтения истории и записи журнала.
            request = quiz_request(peer, quiz, scheduled_at, random_id)
        except TelegramCheckError:
            journal.unlink()
            raise
        try:
            response = await asyncio.wait_for(client(request), timeout=30)
        except errors.FloodWaitError:
            journal.unlink()
            raise
        except errors.RPCError as exc:
            if type(exc).__name__ in SEND_REJECTIONS:
                journal.unlink()
            raise
        attempt["expected_id"] = response_scheduled_id(response, args.channel_id, random_id)
        save_attempt(journal, attempt)
    history = await asyncio.wait_for(scheduled_history(client, peer), timeout=20)
    message_id, checked = verify_scheduled_quiz(
        history, args.channel_id, quiz, scheduled_at, attempt.get("expected_id")
    )
    journal.unlink()
    print(f"Викторина подтверждена в отложке Telegram. Scheduled message ID {message_id}.")
    for field in ("правильный ответ", "пояснение"):
        result = "проверено" if field in checked else "Telegram не вернул это поле"
        print(f"{field.capitalize()} — {result}.")
    if input("Удалить подтверждённую тестовую викторину из отложки? [д/Н] ").strip().lower() == "д":
        await asyncio.wait_for(
            client(functions.messages.DeleteScheduledMessagesRequest(peer=peer, id=[message_id])),
            timeout=20,
        )
        remaining = await asyncio.wait_for(scheduled_history(client, peer), timeout=20)
        if any(message.id == message_id for message in remaining):
            raise TelegramCheckError("Викторина по-прежнему видна в отложке.")
        print("Викторина отсутствует в отложке после запроса удаления.")
    else:
        print("Викторина осталась в отложке и будет опубликована Telegram в назначенное время.")


async def run(args):
    path = session_path()
    if args.command == "disconnect":
        with session_lock(path):
            if input("Удалить локальный файл сессии Telegram? [д/Н] ").strip().lower() != "д":
                print("Операция отменена.")
                return
            for suffix in ("", "-journal", "-wal", "-shm"):
                path.with_name(path.name + suffix).unlink(missing_ok=True)
            print("Локальная сессия удалена.")
        return
    phone_auth = args.command == "auth"
    qr_auth = args.command == "auth-qr"
    async with connected_client(path, auth=phone_auth or qr_auth, receive_updates=qr_auth) as client:
        if phone_auth or qr_auth:
            me = await account(client, authenticate=phone_auth, qr=qr_auth, obsidian=qr_auth and args.obsidian)
        else:
            me = await asyncio.wait_for(account(client), timeout=30)
        if args.command in {"auth", "auth-qr", "status"}:
            print(f"Личный аккаунт авторизован. ID {me.id}.")
        elif args.command == "channels":
            allowed = allowed_channels()
            async for peer_id, channel in publishable_channels(client):
                label = "разрешён" if peer_id in allowed else "вне списка разрешённых"
                print(f"{peer_id}  {channel.title!r}  ({label})")
        else:
            await smoke_test(client, args, path)


def main():
    os.umask(0o077)
    logging.disable(logging.CRITICAL)
    parser = argparse.ArgumentParser(description="Проверка нативной отложки Telegram.")
    commands = parser.add_subparsers(dest="command", required=True, metavar="команда")
    commands.add_parser("auth", help="авторизовать личный аккаунт по номеру")
    qr = commands.add_parser("auth-qr", help="авторизовать личный аккаунт по QR")
    qr.add_argument("--obsidian", action="store_true", help="показать QR в Busya вместо консоли")
    commands.add_parser("status", help="проверить авторизацию")
    commands.add_parser("channels", help="показать каналы с правом публикации")
    commands.add_parser("disconnect", help="удалить локальную сессию")
    smoke = commands.add_parser("test-schedule", help="проверить отложку на тестовом канале")
    smoke.add_argument("--channel-id", required=True, type=channel_id, help="числовой ID тестового канала")
    smoke.add_argument("--minutes", type=int, choices=range(5, 61), metavar="5–60", default=15)
    smoke.add_argument("--reconcile-only", action="store_true", help="только сверить незавершённую попытку")
    args = parser.parse_args()
    try:
        asyncio.run(run(args))
    except TelegramCheckError as exc:
        print(exc, file=sys.stderr)
    except errors.FloodWaitError as exc:
        print(f"Telegram просит подождать {exc.seconds} с.", file=sys.stderr)
    except errors.RPCError as exc:
        print(RPC_MESSAGES.get(type(exc).__name__, f"Telegram отклонил запрос (код {exc.code})."), file=sys.stderr)
    except (TimeoutError, ConnectionError):
        print("Связь с Telegram прервалась. Для проверки попытки запустите test-schedule --reconcile-only.", file=sys.stderr)
    except (EOFError, KeyboardInterrupt):
        print("Операция прервана.", file=sys.stderr)
    except (OSError, ValueError):
        print("Проверьте локальные файлы сессии, права доступа и настройки окружения.", file=sys.stderr)
    else:
        return 0
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
