import asyncio

from sqlalchemy import select
from telethon import errors, functions, types, utils

from .db import Batch, Channel, Message, set_message, utc_stamp
from .planning import BatchInput, digest, photo_caption
from .rich import matches_rich, rich_summary
from .telegram import MIN_LEAD, TelegramCheckError, new_random_id, scheduled_history, verify_scheduled_quiz


# Leave time for Telegram to process the delete before the scheduled send.
DELETE_LEAD = 60
REPLACE_LEAD = int(MIN_LEAD.total_seconds()) + 60
HISTORY_LIMIT = 100


async def read_recent(client, peer):
    return [message async for message in client.iter_messages(peer, limit=HISTORY_LIMIT)]


def queue_entry(message):
    poll = message.media if isinstance(message.media, types.MessageMediaPoll) else None
    if poll:
        kind = "poll"
    elif message.rich_message is not None:
        kind = "rich"
    elif isinstance(message.media, types.MessageMediaPhoto):
        kind = "photo"
    elif message.message and (message.media is None or isinstance(message.media, (types.MessageMediaEmpty, types.MessageMediaWebPage))):
        kind = "text"
    else:
        kind = "other"
    return {
        "id": message.id, "scheduled_at": int(message.date.timestamp()),
        "kind": kind,
        "text": (poll.poll.question.text if poll else
                 rich_summary(message.rich_message) if kind == "rich" else message.message),
    }


def visible_messages(messages):
    return [message for message in messages if isinstance(message, types.Message) and message.date is not None]


def message_content(row, payload):
    if row.kind == "text" and "text" in payload:
        return payload["text"]
    batch = BatchInput.model_validate(payload)
    task = batch.tasks[row.position]
    return task.text_post(batch.code_as_image) if row.kind == "text" else task


def matches_task(row, task, message, *, caption_above=False):
    if row.kind == "text":
        entry = queue_entry(message)
        return entry["kind"] == "text" and entry["text"] == task
    if row.kind == "photo":
        if not isinstance(message.media, types.MessageMediaPhoto):
            return False
        # Already scheduled cards may still have the original Markdown as their caption.
        return message.message == task.caption or message.message == photo_caption(task)[0]
    if row.kind == "rich":
        return matches_rich(task, message.rich_message, caption_above=caption_above)
    try:
        verify_scheduled_quiz([message], row.channel_id, task.quiz(), message.date, message.id)
    except TelegramCheckError:
        return False
    return True


def mark_removed(db, row):
    if row.delete_requested and row.replacement is not None:
        batch = db.get(Batch, row.batch_id)
        tasks = list(batch.payload["tasks"])
        replacement = row.replacement
        original = {key: tasks[row.position][key] for key in replacement}
        tasks[row.position] = {**tasks[row.position], **replacement}
        batch.payload = {**batch.payload, "tasks": tasks}
        batch.fingerprint = digest(["replaced", batch.id])
        batch.status = "processing"
        set_message(db, row.id, "pending", delete_requested=False, telegram_id=None,
                     verified_at=None, random_id=new_random_id(), retry_at=None, error=None,
                     replacement={"original": original},
                     content_hash=digest({"task": tasks[row.position], "theme": batch.payload["theme"]}))
        return
    set_message(db, row.id, "removed", delete_requested=False, error=None)
    batch = db.get(Batch, row.batch_id)
    # Preserve the old batch and its logs while permitting a new identical submission.
    batch.fingerprint = digest(["removed", batch.id])
    siblings = db.scalars(select(Message).where(
        Message.batch_id == row.batch_id, Message.position == row.position,
        Message.status != "removed",
    )).all()
    if all(sibling.status == "blocked" and sibling.telegram_id is None for sibling in siblings):
        for sibling in siblings:
            set_message(db, sibling.id, "removed", delete_requested=False, error=None)


async def refresh_queue(client, sessions, peer_id, peer, timeout, *, scheduled=None):
    if scheduled is None:
        scheduled = await asyncio.wait_for(scheduled_history(client, peer), timeout)
    checked_at = utc_stamp()
    recent = await asyncio.wait_for(read_recent(client, peer), timeout)
    visible = visible_messages(recent)
    ids = {message.id for message in scheduled}
    published = [
        published_quiz(message) for message in visible
        if isinstance(message.media, types.MessageMediaPoll) and message.media.poll.quiz
    ]
    oldest = min((int(message.date.timestamp()) for message in visible), default=checked_at)
    with sessions.begin() as db:
        channel = db.get(Channel, peer_id)
        channel.history = [queue_entry(message) for message in visible_messages(scheduled)]
        channel.history_at = checked_at
        channel.published = published
        channel.refresh_requested = False
        rows = db.scalars(select(Message).where(
            Message.channel_id == peer_id,
            Message.telegram_id.is_not(None), Message.status.in_(("scheduled", "uncertain")),
        )).all()
        tracked_ids = {row.telegram_id for row in rows}
        untracked = [message for message in visible_messages(scheduled) if message.id not in tracked_ids]
        reserved_times = set(db.execute(select(Message.scheduled_at, Message.kind).where(
            Message.channel_id == peer_id, Message.status != "removed",
        )).tuples())
        for row in rows:
            if row.telegram_id in ids:
                continue
            payload = db.get(Batch, row.batch_id).payload
            task = message_content(row, payload)
            caption_above = payload.get("caption_above", False)
            # Without an earlier verification, only trust the original time slot.
            candidates = [
                message for message in visible if message.from_scheduled
                and (int(message.date.timestamp()) == row.scheduled_at if row.verified_at is None
                     else int(message.date.timestamp()) >= row.verified_at)
                # Another run of the same note may already have published at its own reserved time.
                and (int(message.date.timestamp()) == row.scheduled_at
                     or (int(message.date.timestamp()), row.kind) not in reserved_times)
                and matches_task(row, task, message, caption_above=caption_above)
            ]
            if len(candidates) == 1:
                set_message(db, row.id, "published", delete_requested=False, replacement=None, error=None)
            elif row.verified_at is None:
                continue
            elif row.delete_requested and row.replacement is not None:
                continue
            elif not row.warning and row.scheduled_at > checked_at + DELETE_LEAD and (
                len(recent) < HISTORY_LIMIT or oldest < row.verified_at
            ) and not any(matches_task(row, task, message, caption_above=caption_above) for message in untracked):
                mark_removed(db, row)
            elif row.status != "uncertain" or row.delete_requested:
                set_message(db, row.id, "uncertain", delete_requested=False, replacement=None,
                            error="Сообщения нет в отложке. Telegram не подтвердил его удаление или публикацию.")
    return scheduled


def published_quiz(message):
    poll, results = message.media.poll, message.media.results
    correct = {answer.option for answer in results.results or [] if answer.correct}
    return {
        **queue_entry(message),
        "quiz": {
            "options": [answer.text.text for answer in poll.answers],
            "correct_index": next((i for i, answer in enumerate(poll.answers) if answer.option in correct), -1)
            if len(correct) == 1 else -1,
            "explanation": results.solution or "",
        },
    }


async def delete_task(client, sessions, peers, timeout):
    with sessions() as db:
        first = db.scalar(select(Message).where(Message.delete_requested.is_(True)).order_by(Message.scheduled_at))
        if first is None:
            return
        rows = db.scalars(select(Message).where(
            Message.batch_id == first.batch_id, Message.position == first.position,
            Message.delete_requested.is_(True),
        )).all()
        original = (BatchInput.model_validate(db.get(Batch, first.batch_id).payload).tasks[first.position]
                    if first.replacement is not None else None)
    peer = peers.get(first.channel_id)
    problem = None
    missing_original = False
    if peer is None:
        problem = "Нет доступа к отложке этого канала."
    else:
        scheduled = await refresh_queue(client, sessions, first.channel_id, peer, timeout)
        # Compare the scheduled ID, time and media kind before sending a delete.
        keys = {(item["id"], item["scheduled_at"], item["kind"]) for item in map(queue_entry, visible_messages(scheduled))}
        targets = [
            row for row in rows
            if (row.telegram_id, row.scheduled_at, row.kind) in keys
        ]
        missing_original = original is not None and not targets
        if original is not None and targets and not any(
            message.id == first.telegram_id and matches_task(first, original, message)
            for message in visible_messages(scheduled)
        ):
            problem = "Старая викторина изменилась в Telegram. Замена отменена."
        elif any(row.scheduled_at <= utc_stamp() + (REPLACE_LEAD if row.replacement else DELETE_LEAD)
               for row in targets):
            problem = "До публикации осталось слишком мало времени. Изменение отменено."
        elif targets:
            try:
                result = await asyncio.wait_for(client(functions.messages.DeleteScheduledMessagesRequest(
                    peer=peer, id=[row.telegram_id for row in targets],
                )), timeout)
            except (errors.ForbiddenError, errors.BadRequestError):
                problem = "Telegram отклонил запрос удаления."
            else:
                acknowledged = {
                    message_id for update in getattr(result, "updates", ())
                    if isinstance(update, types.UpdateDeleteScheduledMessages)
                    and utils.get_peer_id(update.peer) == first.channel_id and not update.sent_messages
                    for message_id in update.messages
                }
                if acknowledged:
                    with sessions.begin() as db:
                        for target in targets:
                            if target.telegram_id in acknowledged:
                                current = db.get(Message, target.id)
                                if current.delete_requested and current.telegram_id == target.telegram_id:
                                    mark_removed(db, current)
                if original is not None and first.telegram_id not in acknowledged:
                    problem = "Telegram не подтвердил удаление старого опроса. Проверьте отложку перед повтором."
                latest = await refresh_queue(client, sessions, first.channel_id, peer, timeout)
                missing_original = original is not None and first.telegram_id not in {msg.id for msg in latest}
    with sessions.begin() as db:
        for candidate in rows:
            row = db.get(Message, candidate.id)
            if row.delete_requested:
                if missing_original:
                    set_message(db, row.id, "uncertain", delete_requested=False, replacement=None, verified_at=None,
                                error=problem or "Старый опрос отсутствует в отложке. Замена остановлена до сверки.")
                else:
                    row.delete_requested = False
                    row.replacement = None
                    row.error = problem or "Telegram пока не подтвердил удаление."
