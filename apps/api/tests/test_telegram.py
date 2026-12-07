import io
import tempfile
import unittest
from copy import copy
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from telethon import functions, types, utils
from telethon.extensions import BinaryReader
from telethon.tl.alltlobjects import LAYER

from app.cli import smoke_quiz, smoke_test
from app.session import session_lock
from app.telegram import TelegramCheckError, quiz_request, verify_scheduled_quiz


PEER = types.InputPeerChannel(channel_id=123, access_hash=456)
PEER_ID = utils.get_peer_id(PEER)


def future_date():
    return datetime.now(timezone.utc).replace(microsecond=0) + timedelta(minutes=15)


def scheduled_message(request, results=None):
    poll = copy(request.media.poll)
    poll.answers = [
        types.PollAnswer(text=answer.text, option=bytes([48 + index]))
        for index, answer in enumerate(poll.answers)
    ]
    return types.Message(
        id=42,
        peer_id=types.PeerChannel(channel_id=PEER.channel_id),
        date=request.schedule_date,
        message="",
        media=types.MessageMediaPoll(
            poll=poll,
            results=results if results is not None else types.PollResults(),
        ),
    )


class SchemaTest(unittest.TestCase):
    def test_telethon_layer_and_wire_roundtrip(self):
        quiz = smoke_quiz("schema")
        date = future_date()
        request = quiz_request(PEER, quiz, date, 12345)
        with BinaryReader(bytes(request)) as reader:
            actual = reader.tgread_object()
        self.assertEqual(LAYER, 229)
        self.assertEqual(actual.media.CONSTRUCTOR_ID, 0x883A4108)
        self.assertEqual(actual.media.correct_answers, [1])
        self.assertEqual(actual.media.solution, quiz.explanation)
        self.assertEqual(actual.media.solution_entities, [])
        self.assertEqual(actual.media.poll.question.text, quiz.question)
        self.assertEqual(tuple(item.text.text for item in actual.media.poll.answers), quiz.answers)
        self.assertTrue(all(isinstance(item, types.InputPollAnswer) for item in actual.media.poll.answers))
        self.assertTrue(actual.media.poll.quiz)
        self.assertFalse(actual.media.poll.public_voters)
        self.assertIsNone(actual.media.poll.close_date)
        self.assertEqual(actual.schedule_date, date)
        self.assertEqual(actual.random_id, 12345)

    def test_rejects_past_short_lead_and_naive_dates(self):
        quiz = smoke_quiz("time")
        for date in (future_date().replace(tzinfo=None), datetime.now(timezone.utc) - timedelta(seconds=5),
                     datetime.now(timezone.utc) + timedelta(seconds=90)):
            with self.subTest(date=date), self.assertRaises(TelegramCheckError):
                quiz_request(PEER, quiz, date, 1)

    def test_checks_history_and_visible_result_fields(self):
        quiz = smoke_quiz("history")
        date = future_date()
        request = quiz_request(PEER, quiz, date, 1)
        message = scheduled_message(request)
        options = message.media.poll.answers
        result = types.PollResults(
            solution=quiz.explanation,
            results=[types.PollAnswerVoters(option=options[1].option, correct=True)],
        )
        message.media.results = result
        self.assertEqual(
            verify_scheduled_quiz([message], PEER_ID, quiz, date, 42),
            (42, ["пояснение", "правильный ответ"]),
        )
        for peer, time, message_id in ((PEER_ID, date, 43), (0, date, 42),
                                      (PEER_ID, date + timedelta(seconds=1), 42)):
            with self.assertRaises(TelegramCheckError):
                verify_scheduled_quiz([message], peer, quiz, time, message_id)
        result.solution = "Другое пояснение"
        with self.assertRaises(TelegramCheckError):
            verify_scheduled_quiz([message], PEER_ID, quiz, date)
        result.solution = None
        result.results[0].option = options[0].option
        with self.assertRaises(TelegramCheckError):
            verify_scheduled_quiz([message], PEER_ID, quiz, date)

    def test_session_lock_excludes_second_sender(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory).resolve() / "account.session"
            with session_lock(path), self.assertRaisesRegex(TelegramCheckError, "другим процессом"):
                with session_lock(path):
                    self.fail("Вторая блокировка не должна быть получена")


class FakeTelegram:
    def __init__(self, *, timeout=False):
        self.message = None
        self.send_count = 0
        self.timeout = timeout
        self.published = []
        self.delete_confirmation = True

    async def iter_messages(self, peer, limit):
        for message in self.published[:limit]:
            yield message

    async def iter_dialogs(self):
        yield SimpleNamespace(entity=types.Channel(
            id=PEER.channel_id, title="Тестовый канал", photo=types.ChatPhotoEmpty(),
            date=None, creator=True, broadcast=True, access_hash=PEER.access_hash,
        ))

    async def __call__(self, request):
        if isinstance(request, functions.messages.GetScheduledHistoryRequest):
            return SimpleNamespace(messages=[self.message] if self.message else [])
        if isinstance(request, (functions.messages.SendMediaRequest, functions.messages.SendMessageRequest)):
            self.send_count += 1
            if isinstance(request, functions.messages.SendMessageRequest):
                self.message = types.Message(
                    id=42, peer_id=types.PeerChannel(channel_id=PEER.channel_id),
                    date=request.schedule_date, message=request.message, entities=request.entities,
                )
            else:
                self.message = scheduled_message(request)
            if self.timeout:
                raise TimeoutError
            return SimpleNamespace(updates=[
                types.UpdateMessageID(self.message.id, request.random_id),
                types.UpdateNewScheduledMessage(self.message),
            ])
        if isinstance(request, functions.messages.DeleteScheduledMessagesRequest):
            if self.message is None or request.id != [self.message.id]:
                raise AssertionError("Попытка удалить другое сообщение")
            self.message = None
            if not self.delete_confirmation:
                return None
            return SimpleNamespace(updates=[types.UpdateDeleteScheduledMessages(
                peer=types.PeerChannel(channel_id=PEER.channel_id), messages=request.id, sent_messages=False,
            )])
        raise AssertionError(type(request))


class SmokeTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.path = Path(directory) / "account.session"
        self.output = self.enterContext(patch("sys.stdout", new_callable=io.StringIO))
        self.enterContext(patch.dict("os.environ", {"TELEGRAM_ALLOWED_CHANNEL_IDS": str(PEER_ID)}))
        self.args = SimpleNamespace(channel_id=PEER_ID, minutes=15, reconcile_only=False)

    async def test_schedule_verify_and_delete(self):
        client = FakeTelegram()
        with patch("builtins.input", side_effect=[str(PEER_ID), "д"]):
            await smoke_test(client, self.args, self.path)
        self.assertEqual(client.send_count, 1)
        self.assertIsNone(client.message)
        self.assertIn("Scheduled message ID 42", self.output.getvalue())

    async def test_restart_reconciles_uncertain_send_without_resend(self):
        client = FakeTelegram(timeout=True)
        with patch("builtins.input", return_value=str(PEER_ID)), self.assertRaises(TimeoutError):
            await smoke_test(client, self.args, self.path)
        self.args.reconcile_only = True
        with patch("builtins.input", return_value=""):
            await smoke_test(client, self.args, self.path)
        self.assertEqual(client.send_count, 1)
        self.assertIn("Scheduled message ID 42", self.output.getvalue())

    async def test_unresolved_attempt_stays_blocked(self):
        client = FakeTelegram(timeout=True)
        with patch("builtins.input", return_value=str(PEER_ID)), self.assertRaises(TimeoutError):
            await smoke_test(client, self.args, self.path)
        client.message = None
        with self.assertRaisesRegex(TelegramCheckError, "В отложке не найдено"):
            await smoke_test(client, self.args, self.path)
        self.assertEqual(client.send_count, 1)

    async def test_requires_allowlist_and_confirmation(self):
        client = FakeTelegram()
        with patch.dict("os.environ", {"TELEGRAM_ALLOWED_CHANNEL_IDS": ""}), self.assertRaisesRegex(
            TelegramCheckError, "TELEGRAM_ALLOWED_CHANNEL_IDS"
        ):
            await smoke_test(client, self.args, self.path)
        with patch("builtins.input", return_value=""):
            await smoke_test(client, self.args, self.path)
        self.assertEqual(client.send_count, 0)
