import asyncio
import json
import logging
import os
from datetime import datetime, timezone

from sqlalchemy import select
from telethon import errors, functions, types, utils

from .auth_qr import local_listener
from .cli import RPC_MESSAGES, SEND_REJECTIONS, account, allowed_channels
from .db import Account, Batch, Channel, Image, Message, database_sessions, set_message, utc_stamp
from .media import render_task_png, validate_image
from .moderation import ModerationRules, moderate
from .planning import PlanError, digest, photo_caption
from .queue import delete_task, matches_task, message_content, queue_entry, refresh_queue, visible_messages
from .rich import input_rich_message
from .session import SessionInUse, connected_client, session_path
from .telegram import (
    MIN_LEAD, TelegramCheckError, new_random_id, publishable_channels, quiz_request, response_scheduled_id,
    scheduled_history, check_quiz_content,
)
from .telegram_login import TelegramLogin, login_socket_path


LOG = logging.getLogger("publisher")
CHANNEL_REFRESH = 30
CALL_TIMEOUT = 25
ACTIONABLE = ("pending", "ready", "retryable_error")
FINISHED = ("scheduled", "blocked", "uncertain", "removed", "published")


def when(row):
    return datetime.fromtimestamp(row.scheduled_at, timezone.utc)


def log_event(event, **fields):
    LOG.info(json.dumps({"event": event, **fields}, ensure_ascii=False))


def store_account(sessions, status, user_id=None, flood_until=None):
    with sessions.begin() as db:
        state = db.get(Account, 1)
        if state is None:
            state = Account(id=1)
            db.add(state)
        if user_id is not None:
            if state.telegram_user_id is not None and state.telegram_user_id != user_id:
                raise TelegramCheckError("База привязана к другому аккаунту Telegram.")
            state.telegram_user_id = user_id
        state.status = status
        state.checked_at = utc_stamp()
        state.flood_until = flood_until


def outstanding_flood_wait(sessions):
    with sessions() as db:
        account_state = db.get(Account, 1)
        if account_state and account_state.flood_until:
            return max(0, account_state.flood_until - utc_stamp())
        return 0


def status(sessions, message_id, value, **changes):
    with sessions.begin() as db:
        if value == "scheduled":
            changes.setdefault("replacement", None)
        set_message(db, message_id, value, **changes)
    log_event("message_state", message_id=message_id, status=value)


def recover(sessions):
    with sessions.begin() as db:
        for row in db.scalars(select(Message).where(Message.status.in_(("rendering", "scheduling", "verifying")))):
            if row.status == "rendering":
                set_message(db, row.id, "pending")
            else:
                batch = db.get(Batch, row.batch_id)
                batch.reconcile = True
                set_message(db, row.id, "uncertain", error="Процесс завершился до подтверждения Telegram.")


def sync_history(sessions, peer_id, history):
    messages = [queue_entry(message) for message in visible_messages(history)]
    with sessions.begin() as db:
        channel = db.get(Channel, peer_id)
        channel.history = messages
        channel.history_at = utc_stamp()


async def refresh(client, sessions):
    allowed = allowed_channels()
    accessible = {
        peer_id: channel
        async for peer_id, channel in publishable_channels(client)
        if peer_id in allowed
    }
    now = utc_stamp()
    with sessions.begin() as db:
        for channel in db.scalars(select(Channel)):
            if channel.peer_id not in accessible:
                channel.available = False
                channel.checked_at = now
        for peer_id, entity in accessible.items():
            channel = db.get(Channel, peer_id)
            if channel is None:
                channel = Channel(peer_id=peer_id)
                db.add(channel)
            channel.title = entity.title
            channel.username = entity.username
            channel.available = True
            channel.checked_at = now
    peers = {peer_id: utils.get_input_peer(entity) for peer_id, entity in accessible.items()}
    for peer_id, peer in peers.items():
        try:
            await refresh_queue(client, sessions, peer_id, peer, CALL_TIMEOUT)
        except (errors.ForbiddenError, errors.BadRequestError):
            log_event("history_unavailable", channel_id=peer_id)
    return peers


async def history_for(client, sessions, peer_id, peer):
    history = await asyncio.wait_for(scheduled_history(client, peer), CALL_TIMEOUT)
    sync_history(sessions, peer_id, history)
    return history


def verify(row, task, history, *, caption_above=False):
    if row.telegram_id is None:
        raise TelegramCheckError("Telegram не вернул ID сообщения. Нужна ручная сверка отложки.")
    if row.kind == "poll":
        matches = [msg for msg in history if isinstance(msg, types.Message)
                   and msg.id == row.telegram_id and utils.get_peer_id(msg.peer_id) == row.channel_id]
        if len(matches) != 1:
            raise TelegramCheckError(f"Не удалось подтвердить ID {row.telegram_id} в отложке канала. "
                                     "Проверьте отложку и выполните сверку.")
        message = matches[0]
        differences = []
        if message.date != when(row):
            differences.append(f"Время в Telegram: {message.date:%d.%m.%Y %H:%M:%S %z}, "
                               f"в подборке: {when(row):%d.%m.%Y %H:%M:%S %z}.")
        try:
            check_quiz_content(message, task.quiz())
        except TelegramCheckError as exc:
            differences.append(str(exc))
        return " ".join(differences) or None
    if not any(
        isinstance(message, types.Message) and message.id == row.telegram_id and message.date == when(row)
        and utils.get_peer_id(message.peer_id) == row.channel_id
        and matches_task(row, task, message, caption_above=caption_above)
        and (not caption_above or row.kind != "photo" or message.invert_media)
        for message in history
    ):
        if row.kind == "photo" and caption_above:
            raise TelegramCheckError("Telegram не подтвердил изображение с подписью сверху в отложке.")
        raise TelegramCheckError("Сообщение с ожидаемым ID, временем и текстом не найдено в отложке.")


async def confirm(client, sessions, row, task, peer, *, caption_above=False):
    try:
        history = await history_for(client, sessions, row.channel_id, peer)
        warning = verify(row, task, history, caption_above=caption_above)
    except TelegramCheckError as exc:
        status(sessions, row.id, "uncertain", error=str(exc))
    except (TimeoutError, OSError, errors.RPCError):
        status(sessions, row.id, "uncertain", error="Не удалось сверить сообщение с отложкой Telegram.")
        raise
    else:
        restored = (row.replacement or {}).get("restore_reason")
        error = f"Замена не выполнена. Исходная викторина восстановлена. Причина: {restored}" if restored else None
        status(sessions, row.id, "scheduled", verified_at=utc_stamp(), warning=warning, error=error)


def assert_lead(row):
    if when(row) < datetime.now(timezone.utc) + MIN_LEAD:
        raise TelegramCheckError("До публикации осталось меньше двух минут.")


async def photo_request(client, sessions, row, task, theme, peer, *, caption_above=False):
    status(sessions, row.id, "rendering")
    if task.code:
        data = validate_image(await render_task_png(task.code, theme, row.position))
    else:
        with sessions() as db:
            image = db.get(Image, task.image)
            if image is None:
                raise PlanError("Изображение не найдено.")
            data = image.data
    assert_lead(row)
    uploaded = await asyncio.wait_for(client.upload_file(data, file_name="quiz.jpg"), CALL_TIMEOUT)
    media = types.InputMediaUploadedPhoto(file=uploaded)
    if row.kind == "rich":
        result = await asyncio.wait_for(client(functions.messages.UploadMediaRequest(peer=peer, media=media)), CALL_TIMEOUT)
        if not isinstance(result, types.MessageMediaPhoto) or not isinstance(result.photo, types.Photo):
            raise PlanError("Telegram не вернул изображение для Rich Message.")
        return functions.messages.SendMessageRequest(
            peer=peer, message="",
            rich_message=input_rich_message(task, utils.get_input_photo(result.photo), caption_above=caption_above),
            random_id=row.random_id, schedule_date=when(row),
        )
    caption, entities = photo_caption(task)
    return functions.messages.SendMediaRequest(
        peer=peer, media=media, message=caption, entities=entities or None,
        random_id=row.random_id, schedule_date=when(row), invert_media=caption_above,
    )


async def send_message(client, sessions, row, payload, peer):
    if peer is None or row.channel_id not in allowed_channels():
        status(sessions, row.id, "blocked", error="Канал недоступен или исключён из списка разрешённых.")
        return
    task = message_content(row, payload)
    caption_above = payload.get("caption_above", False)
    try:
        assert_lead(row)
        if row.kind in {"photo", "rich"}:
            request = await photo_request(client, sessions, row, task, payload["theme"], peer, caption_above=caption_above)
        elif row.kind == "text":
            entities = None
            if payload.get("code_as_image") is False:
                code = payload["tasks"][row.position].get("code")
                if code:
                    length = len(code["source"].rstrip().encode("utf-16-le")) // 2
                    offset = len(task.encode("utf-16-le")) // 2 - length
                    entities = [types.MessageEntityPre(offset=offset, length=length, language=code["language"])]
            request = functions.messages.SendMessageRequest(
                peer=peer, message=task, no_webpage=True, random_id=row.random_id, schedule_date=when(row),
                entities=entities,
            )
        else:
            request = quiz_request(peer, task.quiz(), when(row), row.random_id)
        history = await history_for(client, sessions, row.channel_id, peer)
        if any(getattr(message, "date", None) == when(row) for message in history):
            raise TelegramCheckError("В Telegram уже есть сообщение на это время.")
        assert_lead(row)
    except errors.FloodWaitError as exc:
        status(sessions, row.id, "retryable_error", retry_at=utc_stamp() + exc.seconds,
               error=f"Telegram просит подождать {exc.seconds} с.")
        raise
    except (PlanError, TelegramCheckError) as exc:
        status(sessions, row.id, "blocked", error=str(exc))
        return
    except (TimeoutError, OSError, errors.RPCError):
        status(sessions, row.id, "blocked", error="Не удалось подготовить или загрузить сообщение в Telegram.")
        raise

    status(sessions, row.id, "scheduling", attempts=row.attempts + 1, error=None)
    try:
        assert_lead(row)
    except TelegramCheckError as exc:
        status(sessions, row.id, "blocked", error=str(exc))
        return
    try:
        response = await asyncio.wait_for(client(request), CALL_TIMEOUT)
    except errors.FloodWaitError as exc:
        status(sessions, row.id, "retryable_error", retry_at=utc_stamp() + exc.seconds,
               error=f"Telegram просит подождать {exc.seconds} с.")
        raise
    except errors.RPCError as exc:
        name = type(exc).__name__
        if name in SEND_REJECTIONS:
            original = (row.replacement or {}).get("original")
            if original and row.kind == "poll" and when(row) >= datetime.now(timezone.utc) + MIN_LEAD:
                with sessions.begin() as db:
                    batch = db.get(Batch, row.batch_id)
                    tasks = list(batch.payload["tasks"])
                    tasks[row.position] = {**tasks[row.position], **original}
                    batch.payload = {**batch.payload, "tasks": tasks}
                    set_message(db, row.id, "pending", random_id=new_random_id(), retry_at=None,
                                content_hash=digest({"task": tasks[row.position], "theme": batch.payload["theme"]}),
                                replacement={"restore_reason": RPC_MESSAGES[name]},
                                error="Telegram отклонил замену. Восстанавливаю исходную викторину.")
                return
            status(sessions, row.id, "blocked", error=RPC_MESSAGES[name])
            return
        if row.kind == "rich" and isinstance(exc, errors.BadRequestError):
            status(sessions, row.id, "blocked", error=f"Telegram отклонил Rich Message ({exc.message}).")
            return
        if (row.replacement or {}).get("original") and row.kind == "poll":
            status(sessions, row.id, "uncertain", error="Telegram не подтвердил замену. Выполните сверку; исходная викторина сохранена.")
            return
        status(sessions, row.id, "uncertain", error=RPC_MESSAGES.get(name, "Telegram вернул неизвестный результат."))
        return
    except (TimeoutError, OSError):
        status(sessions, row.id, "uncertain", error="Связь оборвалась во время отправки. Нужна сверка.")
        raise

    row.telegram_id = response_scheduled_id(response, row.channel_id, row.random_id)
    status(sessions, row.id, "verifying", telegram_id=row.telegram_id)
    await confirm(client, sessions, row, task, peer, caption_above=caption_above)


def recompute(sessions):
    with sessions.begin() as db:
        for batch in db.scalars(select(Batch).where(Batch.status.in_(("queued", "processing", "partial", "scheduled", "blocked")))):
            rows = db.scalars(select(Message).where(Message.batch_id == batch.id)).all()
            statuses = {row.status for row in rows}
            if statuses == {"scheduled"}:
                batch.status = "scheduled"
            elif statuses == {"blocked"}:
                batch.status = "blocked"
            elif statuses == {"removed"}:
                batch.status = "removed"
            elif statuses == {"published"}:
                batch.status = "published"
            elif statuses <= set(FINISHED):
                batch.status = "partial"
            else:
                batch.status = "processing"


async def reconcile_one(client, sessions, peers):
    with sessions() as db:
        batch = db.scalar(select(Batch).where(Batch.reconcile.is_(True)).order_by(Batch.created_at))
        if batch is None:
            return
        rows = db.scalars(select(Message).where(
            Message.batch_id == batch.id, Message.status.in_(("scheduled", "uncertain", "verifying")),
        )).all()
    peer = peers.get(batch.channel_id)
    if peer is None:
        with sessions.begin() as db:
            db.get(Batch, batch.id).reconcile = False
        return
    history = await history_for(client, sessions, batch.channel_id, peer)
    ids = {message.id for message in history}
    if any(row.telegram_id not in ids for row in rows):
        await refresh_queue(client, sessions, batch.channel_id, peer, CALL_TIMEOUT, scheduled=history)
    with sessions.begin() as db:
        for row in rows:
            current = db.get(Message, row.id)
            if current.delete_requested or current.status in {"removed", "published"}:
                continue
            try:
                warning = verify(row, message_content(row, batch.payload), history,
                                 caption_above=batch.payload.get("caption_above", False))
            except TelegramCheckError as exc:
                set_message(db, row.id, "uncertain", error=str(exc))
            else:
                set_message(db, row.id, "scheduled", verified_at=utc_stamp(), replacement=None, warning=warning, error=None)
        db.get(Batch, batch.id).reconcile = False


async def process_one(client, sessions, peers):
    with sessions() as db:
        rows = db.scalars(select(Message).where(Message.status.in_(ACTIONABLE)).order_by(Message.scheduled_at)).all()
        for row in rows:
            if row.retry_at is not None and row.retry_at > utc_stamp():
                continue
            if row.kind == "poll" and row.replacement is None:
                photo = db.scalar(select(Message).where(
                    Message.batch_id == row.batch_id, Message.external_id == row.external_id, Message.kind.in_(("photo", "text")),
                ))
                if photo and photo.status not in {"scheduled", "published"}:
                    if photo.status in {"blocked", "removed"} or when(row) < datetime.now(timezone.utc) + MIN_LEAD:
                        status(sessions, row.id, "blocked", error="Постановка условия или изображения не подтверждена.")
                    continue
            batch = db.get(Batch, row.batch_id)
            payload = batch.payload
            break
        else:
            return False
    await send_message(client, sessions, row, payload, peers.get(row.channel_id))
    return True


async def serve(sessions, path):
    try:
        rules = ModerationRules.from_env()
    except ValueError as exc:
        log_event("spam_config_error", error=str(exc))
        rules = None
    if rules:
        log_event("spam_enabled", mode=rules.mode, group_ids=sorted(rules.group_ids))
    while True:
        if wait := outstanding_flood_wait(sessions):
            await asyncio.sleep(wait)
        try:
            async with connected_client(path, receive_updates=rules is not None) as client:
                try:
                    if wait := outstanding_flood_wait(sessions):
                        await asyncio.sleep(wait)
                    me = await asyncio.wait_for(account(client), CALL_TIMEOUT)
                    store_account(sessions, "authorized", me.id)
                    recover(sessions)
                    peers = {}
                    last_refresh = -CHANNEL_REFRESH
                    loop = asyncio.get_running_loop()
                    async with moderate(client, rules, log_event, CALL_TIMEOUT):
                        while True:
                            if loop.time() - last_refresh >= CHANNEL_REFRESH:
                                peers = await asyncio.wait_for(refresh(client, sessions), 90)
                                last_refresh = loop.time()
                                store_account(sessions, "authorized", me.id)
                            with sessions() as db:
                                requested = db.scalars(select(Channel.peer_id).where(Channel.refresh_requested.is_(True))).all()
                            for peer_id in requested:
                                if peer_id in peers:
                                    await refresh_queue(client, sessions, peer_id, peers[peer_id], CALL_TIMEOUT)
                            await delete_task(client, sessions, peers, CALL_TIMEOUT)
                            await reconcile_one(client, sessions, peers)
                            recompute(sessions)
                            if not await process_one(client, sessions, peers):
                                await asyncio.sleep(1)
                except errors.FloodWaitError as exc:
                    log_event("flood_wait", seconds=exc.seconds)
                    store_account(sessions, "flood_wait", flood_until=utc_stamp() + exc.seconds)
        except SessionInUse:
            await asyncio.sleep(5)
        except (TelegramCheckError, errors.RPCError, TimeoutError, OSError) as exc:
            log_event("telegram_unavailable", error_type=type(exc).__name__)
            if not outstanding_flood_wait(sessions):
                store_account(sessions, "unavailable")
            await asyncio.sleep(5)


async def run_worker(sessions, path):
    if os.environ.get("TELEGRAM_LOGIN_ENABLED") != "1":
        await serve(sessions, path)
        return

    def expected_account():
        with sessions() as db:
            state = db.get(Account, 1)
            return state.telegram_user_id if state else None

    login = TelegramLogin(path, expected_account)
    async with local_listener(login_socket_path(), login.handle):
        try:
            await serve(sessions, path)
        finally:
            await login.close()


if __name__ == "__main__":
    os.umask(0o077)
    logging.basicConfig(level=os.environ.get("LOG_LEVEL", "INFO"), format="%(message)s")
    logging.getLogger("telethon").setLevel(logging.CRITICAL + 1)
    try:
        asyncio.run(run_worker(database_sessions(), session_path()))
    except KeyboardInterrupt:
        pass
