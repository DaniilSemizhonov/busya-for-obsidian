from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from secrets import randbits

from telethon import functions, types, utils


class TelegramCheckError(Exception):
    pass


MIN_LEAD = timedelta(minutes=2)


@dataclass(frozen=True)
class Quiz:
    question: str
    answers: tuple[str, ...]
    correct: int
    explanation: str


def quiz_request(peer, quiz: Quiz, scheduled_at: datetime, random_id: int):
    if scheduled_at.utcoffset() is None or scheduled_at < datetime.now(timezone.utc) + MIN_LEAD:
        raise TelegramCheckError("До публикации должно оставаться не менее двух минут.")
    # TDLib sends input answers and lets Telegram assign the output option IDs.
    answers = [
        types.InputPollAnswer(text=types.TextWithEntities(text=answer, entities=[]))
        for answer in quiz.answers
    ]
    poll = types.Poll(
        id=0,
        hash=0,
        question=types.TextWithEntities(text=quiz.question, entities=[]),
        answers=answers,
        quiz=True,
    )
    return functions.messages.SendMediaRequest(
        peer=peer,
        media=types.InputMediaPoll(
            poll=poll,
            correct_answers=[quiz.correct],
            solution=quiz.explanation,
            solution_entities=[],
        ),
        message="",
        random_id=random_id,
        schedule_date=scheduled_at,
    )


def new_random_id():
    return randbits(63) or 1


async def publishable_channels(client):
    async for dialog in client.iter_dialogs():
        channel = dialog.entity
        if (
            isinstance(channel, types.Channel)
            and channel.broadcast
            and (channel.creator or (channel.admin_rights and channel.admin_rights.post_messages))
        ):
            yield utils.get_peer_id(channel), channel


async def test_channel(client, channel_id, allowed):
    if channel_id not in allowed:
        raise TelegramCheckError("Канал отсутствует в TELEGRAM_ALLOWED_CHANNEL_IDS.")
    async for peer_id, channel in publishable_channels(client):
        if peer_id == channel_id:
            return channel
    raise TelegramCheckError("Канал недоступен или у аккаунта нет права публикации.")


async def scheduled_history(client, peer):
    response = await client(functions.messages.GetScheduledHistoryRequest(peer=peer, hash=0))
    if not hasattr(response, "messages"):
        raise TelegramCheckError("Telegram не вернул содержимое отложки.")
    return response.messages


def response_scheduled_id(response, peer_id, random_id):
    updates = getattr(response, "updates", ())
    mapped = {
        update.id for update in updates
        if isinstance(update, types.UpdateMessageID) and update.random_id == random_id
    }
    scheduled = {
        update.message.id for update in updates
        if isinstance(update, types.UpdateNewScheduledMessage)
        and utils.get_peer_id(update.message.peer_id) == peer_id
    }
    candidates = mapped & scheduled if mapped and scheduled else mapped or scheduled
    return next(iter(candidates)) if len(candidates) == 1 else None


def verify_scheduled_quiz(messages, peer_id, quiz, scheduled_at, expected_id=None):
    matches = []
    for message in messages:
        if not isinstance(message, types.Message) or utils.get_peer_id(message.peer_id) != peer_id:
            continue
        if message.date != scheduled_at or (expected_id is not None and message.id != expected_id):
            continue
        media = message.media
        if not isinstance(media, types.MessageMediaPoll):
            continue
        if media.poll.question.text.split() != quiz.question.split():
            continue
        matches.append(message)
    if len(matches) != 1:
        raise TelegramCheckError("В отложке не найдено ровно одно соответствующее сообщение.")
    message = matches[0]
    return check_quiz_content(message, quiz)


def check_quiz_content(message, quiz):
    if not isinstance(message.media, types.MessageMediaPoll):
        raise TelegramCheckError("Тип сообщения отличается: ожидалась викторина.")
    poll = message.media.poll
    results = message.media.results
    if poll.question.text.split() != quiz.question.split():
        raise TelegramCheckError("Текст вопроса в Telegram отличается от текста в подборке.")
    if tuple(answer.text.text for answer in poll.answers) != quiz.answers:
        raise TelegramCheckError("Варианты ответа в Telegram отличаются от вариантов в подборке.")
    if (
        not poll.quiz
        or poll.public_voters
        or poll.multiple_choice
        or poll.closed
        or poll.close_period is not None
        or poll.close_date is not None
    ):
        raise TelegramCheckError("Параметры викторины в Telegram отличаются от отправленных.")

    checked = []
    if results.solution is not None:
        if results.solution != quiz.explanation:
            raise TelegramCheckError("Пояснение в Telegram отличается от отправленного.")
        checked.append("пояснение")
    correct = [result.option for result in (results.results or []) if result.correct]
    if correct:
        if correct != [poll.answers[quiz.correct].option]:
            raise TelegramCheckError("Правильный ответ в Telegram отличается от отправленного.")
        checked.append("правильный ответ")
    return message.id, checked
