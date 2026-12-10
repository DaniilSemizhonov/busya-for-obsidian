import io
import os
import tempfile
import unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from PIL import Image as PillowImage
from sqlalchemy import select
from telethon import errors, functions, types
from telethon.extensions import BinaryReader

from app.api import create_app
from app.db import Channel, Image, Message, database_sessions, utc_stamp
from app.markdown import parse_note
from app.media import PREVIEW_TTL, put_image, put_preview
from app.planning import BatchInput, PlanError, plan
from app.queue import delete_task, refresh_queue
from app.worker import process_one, recompute, reconcile_one, recover
from test_telegram import FakeTelegram, PEER, PEER_ID


def payload():
    day = (datetime.now(timezone.utc) + timedelta(days=2)).date()
    return {
        "source_file": "Викторины/Пример.md", "channel_id": PEER_ID, "timezone": "Europe/Moscow",
        "date": str(day), "start": "23:56",
        "tasks": [{"external_id": "bits", "title": "Сколько бит в байте?",
                   "question": "Сколько бит в байте?", "options": ["4", "8"],
                   "correct_index": 1, "explanation": "В байте восемь бит."}],
    }


class PlanningTest(unittest.TestCase):
    def test_midnight_and_message_order(self):
        body = payload()
        body["tasks"][0]["code"] = {"source": "print(8)", "language": "python"}
        body["tasks"].append({**body["tasks"][0], "external_id": "next", "code": None})
        batch = BatchInput.model_validate(body)
        items = plan(batch)
        self.assertEqual([item.kind for item in items], ["photo", "poll", "poll"])
        self.assertEqual([item.scheduled_at.strftime("%H:%M") for item in items], ["20:56", "20:57", "21:04"])

    def test_dst_gap_and_overlap(self):
        body = {**payload(), "timezone": "Europe/Berlin", "start": "02:30"}
        for day in [date(2027, 3, 28), date(2027, 10, 31)]:
            with self.subTest(day=day), self.assertRaisesRegex(PlanError, "перевода часов"):
                plan(BatchInput.model_validate({**body, "date": day}), now=datetime(2027, 1, 1, tzinfo=timezone.utc))

    def test_parses_all_three_types_with_stable_ids_and_ignores_code_checkboxes(self):
        note = """---
telegram:
  timezone: Europe/Moscow
---
## 1. Код
<!-- telegram-id: code1 -->

```python
# - [x] this is code
print(1)
```

**Викторина:** Что выведет программа?

- [x] 1
- [ ] 2

**Пояснение:** Первая строка
и вторая.

## 2. Без медиа

- [x] Да
- [ ] Нет

**Пояснение:** Пример.

## 3. Изображение

![[Картинка.png|400]]

- [ ] Да
- [x] Нет

**Пояснение:** Пример.
"""
        metadata, tasks, errors, warnings = parse_note(note, {"Картинка.png": "a" * 64})
        self.assertEqual(metadata["timezone"], "Europe/Moscow")
        self.assertEqual(errors, [])
        self.assertEqual(warnings, [])
        self.assertNotEqual(tasks[0].external_id, "code1")
        self.assertIn("- [x]", tasks[0].code.source)
        self.assertEqual(tasks[0].explanation, "Первая строка\nи вторая.")
        self.assertIsNone(tasks[1].code)
        self.assertEqual(tasks[2].image, "a" * 64)
        changed = note.replace("## 2. Без медиа", "## 9. Без медиа")
        self.assertEqual(parse_note(changed, {"Картинка.png": "a" * 64})[1][1].external_id, tasks[1].external_id)
        markdown_link = note.replace("![[Картинка.png|400]]", "![Рисунок](Картинка.png)")
        self.assertEqual(parse_note(markdown_link, {"Картинка.png": "a" * 64})[1][2].image, "a" * 64)

    def test_repeated_titles_distinguish_code_without_note_ids(self):
        def section(code):
            return (
                "## Что выведет программа?\n\n"
                f"```python\n{code}\n```\n\n"
                "**Викторина:** Что выведет программа?\n"
                "- [ ] 1\n- [x] 2\n\n**Пояснение:** Ответ два.\n\n"
            )

        first, second = section("print(2)"), section("print(1 + 1)")
        _, tasks, errors, _ = parse_note(first + second, {})
        self.assertEqual(errors, [])
        self.assertNotEqual(tasks[0].external_id, tasks[1].external_id)
        _, reversed_tasks, errors, _ = parse_note(second + first, {})
        self.assertEqual(errors, [])
        self.assertEqual([t.external_id for t in tasks], [t.external_id for t in reversed(reversed_tasks)])

        _, _, errors, _ = parse_note(first + first, {})
        self.assertEqual(errors[0]["task"], 2)

    def test_numbered_headings_are_preserved_in_caption_and_default_poll(self):
        suffix = "\n\n- [ ] 4\n- [x] 8\n\n**Пояснение:** Восемь.\n"
        _, original, _, _ = parse_note("## Сколько бит?" + suffix, {})
        _, numbered, errors, _ = parse_note("## 1. Сколько бит?" + suffix, {})
        self.assertEqual(errors, [])
        self.assertEqual(numbered[0].title, "1. Сколько бит?")
        self.assertEqual(numbered[0].question, "1. Сколько бит?")
        self.assertEqual(numbered[0].external_id, original[0].external_id)
        _, custom, errors, _ = parse_note("## 1. Сколько бит?\n\n**Викторина:** Сколько?" + suffix, {})
        self.assertEqual(errors, [])
        self.assertEqual(custom[0].title, "1. Сколько бит?")
        self.assertEqual(custom[0].question, "Сколько?")

    def test_rejects_ambiguous_options(self):
        body = payload()
        body["tasks"][0]["options"] = ["ПРИВЕТ", "привет "]
        with self.assertRaisesRegex(ValueError, "должны различаться"):
            BatchInput.model_validate(body)


class BackendTest(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        url = f"sqlite:///{directory}/test.sqlite3"
        self.enterContext(patch.dict("os.environ", {
            "DATABASE_URL": url, "TELEGRAM_ALLOWED_CHANNEL_IDS": str(PEER_ID),
        }))
        command.upgrade(Config(str(Path(__file__).resolve().parents[1] / "alembic.ini")), "head")
        self.sessions = database_sessions(url)
        with self.sessions.begin() as db:
            db.add(Channel(peer_id=PEER_ID, title="Тест", available=True, checked_at=utc_stamp()))
        self.client = self.enterContext(TestClient(create_app(self.sessions, "testing-token")))
        self.headers = {"Authorization": "Bearer testing-token"}

    def enqueue(self):
        body = payload()
        first = self.client.post("/api/v1/batches", json=body, headers=self.headers)
        self.assertEqual(first.status_code, 200, first.text)
        batch_id = first.json()["id"]
        repeat = self.client.post("/api/v1/batches", json=body, headers=self.headers)
        self.assertEqual(repeat.json()["id"], batch_id)
        for _ in range(2):
            response = self.client.post(f"/api/v1/batches/{batch_id}/schedule", headers=self.headers)
            self.assertEqual(response.json()["status"], "queued")
        return batch_id

    async def test_same_note_can_be_scheduled_again_even_with_an_uncertain_old_record(self):
        body = payload()
        saved = self.client.post("/api/v1/batches", json=body, headers=self.headers)
        self.assertEqual(saved.status_code, 200, saved.text)
        with self.sessions.begin() as db:
            db.scalar(select(Message)).status = "uncertain"
        moved = {**body, "start": "23:48"}
        repeat = self.client.post("/api/v1/batches?enqueue_now=true", json=moved, headers=self.headers)
        self.assertEqual(repeat.status_code, 200, repeat.text)
        self.assertNotEqual(repeat.json()["id"], saved.json()["id"])
        duplicate = self.client.post("/api/v1/batches?enqueue_now=true", json=moved, headers=self.headers)
        self.assertEqual(duplicate.json()["id"], repeat.json()["id"])
        conflict = self.client.post("/api/v1/batches", json={**moved, "source_file": "Other.md"}, headers=self.headers)
        self.assertEqual(conflict.status_code, 409, conflict.text)

    async def test_manual_telegram_removal_releases_same_note_and_time(self):
        first_batch = self.enqueue()
        client = FakeTelegram()
        await process_one(client, self.sessions, {PEER_ID: PEER})
        client.message = None
        await refresh_queue(client, self.sessions, PEER_ID, PEER, 1)
        recompute(self.sessions)
        self.assertEqual(self.client.get(f"/api/v1/batches/{first_batch}", headers=self.headers).json()["status"], "removed")
        replacement = self.client.post("/api/v1/batches", json=payload(), headers=self.headers)
        self.assertEqual(replacement.status_code, 200, replacement.text)
        self.assertNotEqual(replacement.json()["id"], first_batch)

    async def test_repeat_publication_does_not_claim_a_different_reserved_slot(self):
        batch_id = self.enqueue()
        client = FakeTelegram()
        await process_one(client, self.sessions, {PEER_ID: PEER})
        later = {**payload(), "start": "23:59"}
        repeat = self.client.post("/api/v1/batches", json=later, headers=self.headers)
        self.assertEqual(repeat.status_code, 200, repeat.text)
        published = client.message
        published.id = 730
        published.date += timedelta(minutes=3)
        published.from_scheduled = True
        client.message = None
        client.published = [published]
        await refresh_queue(client, self.sessions, PEER_ID, PEER, 1)
        rows = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        self.assertEqual(rows[0]["status"], "removed")

    async def test_queue_delete_is_confirmed_and_keeps_published_items(self):
        batch_id = self.enqueue()
        client = FakeTelegram()
        await process_one(client, self.sessions, {PEER_ID: PEER})
        message = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()[0]
        request = self.client.post(f"/api/v1/scheduled/{PEER_ID}/delete/{message['id']}", headers=self.headers)
        self.assertEqual(request.status_code, 202, request.text)
        await delete_task(client, self.sessions, {PEER_ID: PEER}, 1)
        self.assertIsNone(client.message)
        messages = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        self.assertEqual(messages[0]["status"], "removed")

        batch_id = self.enqueue()
        await process_one(client, self.sessions, {PEER_ID: PEER})
        client.message.from_scheduled = True
        client.message.id = 730
        media = client.message.media
        media.results.solution = payload()["tasks"][0]["explanation"]
        media.results.results = [types.PollAnswerVoters(option=media.poll.answers[1].option, correct=True)]
        client.published = [client.message]
        client.message = None
        await refresh_queue(client, self.sessions, PEER_ID, PEER, 1)
        queue = self.client.get(f"/api/v1/scheduled?channel_id={PEER_ID}", headers=self.headers).json()
        self.assertEqual([item["id"] for item in queue["published"]], [730])
        self.assertEqual(queue["published"][0]["quiz"], {
            "options": ["4", "8"], "correct_index": 1, "explanation": media.results.solution,
        })
        messages = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        self.assertEqual(messages[0]["status"], "published")
        denied = self.client.post(f"/api/v1/scheduled/{PEER_ID}/delete/{messages[0]['id']}", headers=self.headers)
        self.assertEqual(denied.status_code, 409)

    async def test_confirm_by_channel_and_id_reports_differences_without_resending(self):
        batch_id = self.enqueue()
        peers = {PEER_ID: PEER}
        client = FakeTelegram()
        await process_one(client, self.sessions, peers)
        path = f"/api/v1/batches/{batch_id}"
        original_date = client.message.date
        original_text = client.message.media.poll.question.text
        client.message.date += timedelta(minutes=6)
        client.message.media.poll.question.text = "Отредактированный вопрос?"

        async def reconcile():
            self.client.post(path + "/reconcile", headers=self.headers)
            await reconcile_one(client, self.sessions, peers)
            return self.client.get(path + "/messages", headers=self.headers).json()[0]

        with patch("app.queue.read_recent", side_effect=AssertionError("Достаточно отложки")):
            row = await reconcile()
            self.assertEqual(row["status"], "scheduled")
            self.assertIsNone(row["last_error"])
            self.assertIn("Время", row["warning"])
            self.assertIn("Текст вопроса", row["warning"])
            response = self.client.post(f"/api/v1/scheduled/{PEER_ID}/delete/{row['id']}", headers=self.headers)
            self.assertEqual(response.status_code, 409)
            client.message.date = original_date
            client.message.media.poll.question.text = original_text
            self.assertIsNone((await reconcile())["warning"])
            client.message.peer_id = types.PeerChannel(channel_id=999)
            self.assertEqual((await reconcile())["status"], "uncertain")
        self.assertEqual(client.send_count, 1)

    async def test_reconcile_published_poll_after_initial_check_failed(self):
        batch_id = self.enqueue()
        client = FakeTelegram()
        peers = {PEER_ID: PEER}
        await process_one(client, self.sessions, peers)
        with self.sessions.begin() as db:
            row = db.scalar(select(Message))
            row.status, row.verified_at, row.error = "uncertain", None, "Ошибка сверки"
        msg = client.message
        client.message = None
        msg.from_scheduled = True
        msg.id = 730
        msg.media.poll.question.text = msg.media.poll.question.text.replace(" ", "\n", 1)
        client.published = [msg]
        path = f"/api/v1/batches/{batch_id}"
        self.client.post(path + "/reconcile", headers=self.headers)
        await reconcile_one(client, self.sessions, peers)
        recompute(self.sessions)
        self.assertEqual(self.client.get(path, headers=self.headers).json()["status"], "published")
        result = self.client.get(path + "/messages", headers=self.headers).json()[0]
        self.assertIsNone(result["last_error"])
        self.assertEqual(client.send_count, 1)

    async def test_edit_replaces_only_confirmed_poll_in_same_time_slot(self):
        batch_id = self.enqueue()
        client = FakeTelegram()
        await process_one(client, self.sessions, {PEER_ID: PEER})
        before = client.message.date
        route = f"/api/v1/batches/{batch_id}/messages"
        message = self.client.get(route, headers=self.headers).json()[0]
        edit = f"/api/v1/scheduled/{PEER_ID}/replace/{message['id']}"
        body = {
            "expected_telegram_id": 42, "question": "Обновлённый вопрос?",
            "options": ["8", "4"], "correct_index": 0, "explanation": "Восемь бит.",
        }
        stale = self.client.post(edit, json={**body, "expected_telegram_id": 43}, headers=self.headers)
        self.assertEqual(stale.status_code, 409)
        accepted = self.client.post(edit, json=body, headers=self.headers)
        self.assertEqual(accepted.status_code, 202, accepted.text)
        self.assertEqual(self.client.post(edit, json=body, headers=self.headers).status_code, 409)
        await delete_task(client, self.sessions, {PEER_ID: PEER}, 1)
        self.assertIsNone(client.message)
        recover(self.sessions)
        await process_one(client, self.sessions, {PEER_ID: PEER})
        self.assertEqual(client.send_count, 2)
        self.assertEqual(client.message.date, before)
        self.assertEqual(client.message.media.poll.question.text, body["question"])
        self.assertEqual(self.client.get(route, headers=self.headers).json()[0]["status"], "scheduled")

    async def test_poll_replacement_waits_for_telegram_delete_confirmation(self):
        batch_id = self.enqueue()
        client = FakeTelegram()
        await process_one(client, self.sessions, {PEER_ID: PEER})
        message, = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        body = {
            "expected_telegram_id": 42, "question": "Обновлённый вопрос?",
            "options": ["8", "4"], "correct_index": 0, "explanation": "Восемь бит.",
        }
        route = f"/api/v1/scheduled/{PEER_ID}/replace/{message['id']}"
        self.assertEqual(self.client.post(route, json=body, headers=self.headers).status_code, 202)
        client.delete_confirmation = False
        await delete_task(client, self.sessions, {PEER_ID: PEER}, 1)
        with self.sessions() as db:
            row = db.get(Message, message["id"])
            self.assertEqual(row.status, "uncertain")
            self.assertEqual(row.telegram_id, 42)
            self.assertIsNone(row.replacement)
            self.assertIsNotNone(row.error)
        self.assertEqual(client.send_count, 1)

    async def test_cancel_draft_releases_time_and_cannot_cancel_queued_batch(self):
        body = payload()
        created = self.client.post("/api/v1/batches", json=body, headers=self.headers)
        self.assertEqual(created.status_code, 200, created.text)
        batch_id = created.json()["id"]
        cancelled = self.client.post(f"/api/v1/batches/{batch_id}/cancel", headers=self.headers)
        self.assertEqual(cancelled.status_code, 200, cancelled.text)
        self.assertEqual(cancelled.json()["status"], "removed")
        self.assertEqual(self.client.post(f"/api/v1/batches/{batch_id}/schedule", headers=self.headers).status_code, 409)
        message, = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        self.assertEqual(message["status"], "removed")
        recreated = self.client.post("/api/v1/batches", json=body, headers=self.headers)
        self.assertEqual(recreated.status_code, 200, recreated.text)
        self.assertNotEqual(recreated.json()["id"], batch_id)
        self.client.post(f"/api/v1/batches/{recreated.json()['id']}/schedule", headers=self.headers)
        conflict = self.client.post(f"/api/v1/batches/{recreated.json()['id']}/cancel", headers=self.headers)
        self.assertEqual(conflict.status_code, 409)

    async def test_reschedule_draft_and_submit_atomically(self):
        body = payload()
        created = self.client.post("/api/v1/batches", json=body, headers=self.headers)
        batch_id = created.json()["id"]
        route = f"/api/v1/batches/{batch_id}/reschedule"
        moved = self.client.post(route, json={"date": body["date"], "start": "23:50"}, headers=self.headers)
        self.assertEqual(moved.status_code, 200, moved.text)
        self.assertEqual(moved.json()["status"], "draft")
        self.assertEqual(moved.json()["payload"]["start"], "23:50:00")
        for _ in range(2):
            sent = self.client.post("/api/v1/batches?enqueue_now=true", json=moved.json()["payload"], headers=self.headers)
            self.assertEqual(sent.status_code, 200, sent.text)
            self.assertEqual((sent.json()["id"], sent.json()["status"]), (batch_id, "queued"))
        message, = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        self.assertEqual((message["status"], message["scheduled_at"][11:16]), ("pending", "20:50"))
        self.assertEqual(self.client.post(route, json={"date": body["date"], "start": "23:51"},
                                          headers=self.headers).status_code, 409)

        fresh = {**body, "source_file": "Другая заметка.md"}
        for _ in range(2):
            response = self.client.post("/api/v1/batches?enqueue_now=true", json=fresh, headers=self.headers)
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()["status"], "queued")
        with self.sessions() as db:
            rows = db.scalars(select(Message).where(Message.source_file == fresh["source_file"])).all()
            self.assertEqual([row.status for row in rows], ["pending"])

    async def test_preview_expires_without_removing_publication_attachment(self):
        now = utc_stamp()
        with patch("app.media.utc_stamp", return_value=now), self.sessions.begin() as db:
            attachment = put_image(db, b"attachment", "image/jpeg")
            preview = put_preview(db, b"preview")
        self.assertEqual(self.client.get(f"/api/v1/images/{preview}", headers=self.headers).status_code, 200)
        later = now + PREVIEW_TTL
        with patch("app.api.utc_stamp", return_value=later):
            self.assertEqual(self.client.get(f"/api/v1/images/{preview}", headers=self.headers).status_code, 404)
            self.assertEqual(self.client.get(f"/api/v1/images/{attachment}", headers=self.headers).status_code, 200)
        with patch("app.media.utc_stamp", return_value=later), self.sessions.begin() as db:
            put_preview(db, b"another preview")
            self.assertIsNone(db.get(Image, preview))

    async def test_rejected_replacement_restores_original_poll(self):
        class RejectReplacement(FakeTelegram):
            async def __call__(self, request):
                if (isinstance(request, functions.messages.SendMediaRequest)
                        and request.media.poll.question.text == "Обновлённый вопрос?"):
                    raise errors.PollAnswersInvalidError(request)
                return await super().__call__(request)

        batch_id = self.enqueue()
        client = RejectReplacement()
        peers = {PEER_ID: PEER}
        await process_one(client, self.sessions, peers)
        route = f"/api/v1/batches/{batch_id}/messages"
        message, = self.client.get(route, headers=self.headers).json()
        revision = {"expected_telegram_id": 42, "question": "Обновлённый вопрос?",
                    "options": ["8", "4"], "correct_index": 0, "explanation": "Восемь бит."}
        replacement = self.client.post(f"/api/v1/scheduled/{PEER_ID}/replace/{message['id']}",
                                       json=revision, headers=self.headers)
        self.assertEqual(replacement.status_code, 202, replacement.text)
        await delete_task(client, self.sessions, peers, 1)
        await process_one(client, self.sessions, peers)
        await process_one(client, self.sessions, peers)
        self.assertEqual(client.message.media.poll.question.text, payload()["tasks"][0]["question"])
        restored, = self.client.get(route, headers=self.headers).json()
        self.assertEqual(restored["status"], "scheduled")
        self.assertIn("Исходная викторина восстановлена", restored["last_error"])

    async def test_text_post_is_scheduled_once_and_can_be_deleted(self):
        client = FakeTelegram()
        await refresh_queue(client, self.sessions, PEER_ID, PEER, 1)
        route = "/api/v1/posts"
        queue_route = f"/api/v1/scheduled?channel_id={PEER_ID}"
        body = payload()
        body = {key: body[key] for key in ("channel_id", "timezone", "date", "start")}
        body["text"] = "Обычный пост\nВторая строка"
        self.assertEqual(self.client.post(route, json=body).status_code, 401)
        self.assertEqual(self.client.post(route, json={**body, "text": " "}, headers=self.headers).status_code, 422)
        first = self.client.post(route, json=body, headers=self.headers)
        self.assertEqual(first.status_code, 202, first.text)
        second = self.client.post(route, json=body, headers=self.headers)
        self.assertEqual(second.json()["id"], first.json()["id"])
        conflict = self.client.post("/api/v1/batches", json=payload(), headers=self.headers)
        self.assertEqual(conflict.status_code, 409, conflict.text)
        queue = self.client.get(queue_route, headers=self.headers).json()
        self.assertEqual([item["status"] for item in queue["post_submissions"]], ["pending"])

        self.assertTrue(await process_one(client, self.sessions, {PEER_ID: PEER}))
        self.assertFalse(await process_one(client, self.sessions, {PEER_ID: PEER}))
        self.assertEqual(client.send_count, 1)
        queue = self.client.get(queue_route, headers=self.headers).json()
        self.assertEqual(queue["post_submissions"], [])
        message, = queue["messages"]
        self.assertEqual(message["kind"], "text")
        self.assertEqual(message["text"], body["text"])
        self.assertEqual(datetime.fromisoformat(message["scheduled_at"]),
                         datetime.fromisoformat(f"{body['date']}T20:56:00+00:00"))
        removed = self.client.post(f"/api/v1/scheduled/{PEER_ID}/delete/{message['managed_id']}", headers=self.headers)
        self.assertEqual(removed.status_code, 202, removed.text)
        await delete_task(client, self.sessions, {PEER_ID: PEER}, 1)
        self.assertIsNone(client.message)
        self.assertEqual(self.client.get(queue_route, headers=self.headers).json()["messages"], [])
        rescheduled = self.client.post(route, json=body, headers=self.headers)
        self.assertEqual(rescheduled.status_code, 202, rescheduled.text)
        self.assertNotEqual(rescheduled.json()["id"], first.json()["id"])

    async def test_quiz_text_code_is_scheduled_as_a_telegram_code_block(self):
        body = {**payload(), "code_as_image": False}
        condition = "🐈 Что выведет программа?"
        source = 'if True:\n    print("🐾")'
        body["tasks"][0].update(preamble=condition, code={"source": source, "language": "python"})
        with patch("app.api.renderer_languages", side_effect=AssertionError("Text does not need a renderer")):
            preview = self.client.post("/api/v1/batches/preview", json=body, headers=self.headers)
            self.assertEqual(preview.status_code, 200, preview.text)
            self.assertEqual([item["kind"] for item in preview.json()["messages"]], ["text", "poll"])
            saved = self.client.post("/api/v1/batches", json=body, headers=self.headers)
            self.assertEqual(saved.status_code, 200, saved.text)
        batch_id = saved.json()["id"]
        queued = self.client.post(f"/api/v1/batches/{batch_id}/schedule", headers=self.headers)
        self.assertEqual(queued.status_code, 200, queued.text)
        client = FakeTelegram()
        await refresh_queue(client, self.sessions, PEER_ID, PEER, 1)
        queue = self.client.get(f"/api/v1/scheduled?channel_id={PEER_ID}", headers=self.headers).json()
        expected = condition + "\n\n" + source
        self.assertEqual(queue["post_submissions"][0]["text"], expected)

        self.assertTrue(await process_one(client, self.sessions, {PEER_ID: PEER}))
        self.assertEqual(client.message.message, expected)
        entity, = client.message.entities
        self.assertIsInstance(entity, types.MessageEntityPre)
        self.assertEqual((entity.offset, entity.length, entity.language), (len(condition) + 3, len(source) + 1, "python"))
        self.assertTrue(await process_one(client, self.sessions, {PEER_ID: PEER}))
        self.assertEqual(client.message.media.poll.question.text, body["tasks"][0]["question"])

    async def test_batch_caption_position_applies_to_every_photo(self):
        class PhotoTelegram(FakeTelegram):
            def __init__(self):
                super().__init__()
                self.photos = []

            async def upload_file(self, data, file_name):
                return types.InputFile(id=1, parts=1, name=file_name, md5_checksum="")

            async def __call__(self, request):
                if isinstance(request, functions.messages.GetScheduledHistoryRequest):
                    history = await super().__call__(request)
                    return SimpleNamespace(messages=self.photos + history.messages)
                if isinstance(request, functions.messages.SendMediaRequest) and isinstance(
                    request.media, types.InputMediaUploadedPhoto
                ):
                    with BinaryReader(bytes(request)) as reader:
                        sent = reader.tgread_object()
                    photo = types.Message(
                        id=100 + len(self.photos), peer_id=types.PeerChannel(channel_id=PEER.channel_id),
                        date=sent.schedule_date, message=sent.message, media=types.MessageMediaPhoto(),
                        invert_media=sent.invert_media,
                    )
                    self.photos.append(photo)
                    return SimpleNamespace(updates=[types.UpdateNewScheduledMessage(photo)])
                return await super().__call__(request)

        image_digest = "a" * 64
        with self.sessions.begin() as db:
            db.add(Image(digest=image_digest, mime="image/jpeg", data=b"test image"))
        for above, start in [(True, "23:56"), (False, "23:20")]:
            with self.subTest(above=above):
                body = {**payload(), "source_file": f"Викторина {above}.md", "start": start, "caption_above": above}
                task = {**body["tasks"][0], "image": image_digest}
                body["tasks"] = [task, {**task, "external_id": "second", "title": "Второе задание"}]
                saved = self.client.post("/api/v1/batches", json=body, headers=self.headers)
                self.assertEqual(saved.status_code, 200, saved.text)
                batch_id = saved.json()["id"]
                scheduled = self.client.post(f"/api/v1/batches/{batch_id}/schedule", headers=self.headers)
                self.assertEqual(scheduled.status_code, 200, scheduled.text)
                client = PhotoTelegram()
                for _ in range(4):
                    self.assertTrue(await process_one(client, self.sessions, {PEER_ID: PEER}))
                messages = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
                self.assertEqual([item["status"] for item in messages], ["scheduled"] * 4)
                self.assertEqual([photo.message for photo in client.photos], [item["title"] for item in body["tasks"]])
                self.assertEqual([photo.invert_media for photo in client.photos], [above, above])

    async def test_minus_error_schedules_one_message_per_task_with_a_native_table(self):
        markdown = """## Минус ошибка

### Задача 1

МИНУС ОШИБКА

Найди ошибку в подсчёте десятков.

Ввод 🔢
**Программа выводит** 7

```python
n = 47
print(n % 10)
```

### Задача 2

Программа определяет оценку по баллам.

| Баллы | Оценка |
| ----- | ------ |
| 20    | Пятерка |
| 15    | Четверка |
| 10    | Тройка |
| <10   | Двойка |

Найди ошибку.

```python
x = 23
if x >= 15:
    print(4)
elif x >= 20:
    print(5)
```

## Другой раздел
### Задача 3
Пропускается.
"""
        parsed = self.client.post("/api/v1/notes/parse", json={"markdown": markdown, "minus_error": True},
                                  headers=self.headers).json()
        self.assertEqual(parsed["errors"], [])
        self.assertEqual(len(parsed["tasks"]), 2)
        self.assertEqual(parsed["tasks"][0]["blocks"], [
            "МИНУС ОШИБКА", "Задача 1",
            "Найди ошибку в подсчёте десятков.\n\nВвод 🔢\n**Программа выводит** 7",
        ])
        rows = [["Баллы", "Оценка"], ["20", "Пятерка"], ["15", "Четверка"],
                ["10", "Тройка"], ["<10", "Двойка"]]
        self.assertEqual(parsed["tasks"][1]["blocks"][3], {"rows": rows})

        body = {**payload(), "theme": "minus-error", "interval": 1, "tasks": parsed["tasks"], "caption_above": True}
        png = io.BytesIO()
        PillowImage.new("RGB", (100, 60), "purple").save(png, "PNG")
        preview_path = "/api/v1/batches/preview"
        with patch("app.api.renderer_languages", return_value={"python"}), \
             patch("app.api.render_task_png", return_value=png.getvalue()):
            preview = self.client.post(preview_path, json=body, headers=self.headers)
            self.assertEqual(preview.status_code, 200, preview.text)
            messages = preview.json()["messages"]
            self.assertEqual([item["kind"] for item in messages], ["photo", "rich"])
            self.assertEqual([item["scheduled_at"][11:16] for item in messages], ["20:56", "20:57"])
            self.assertTrue(all(item["image_url"] for item in messages))
            saved = self.client.post("/api/v1/batches", json=body, headers=self.headers)
        self.assertEqual(saved.status_code, 200, saved.text)
        batch_id = saved.json()["id"]
        scheduled = self.client.post(f"/api/v1/batches/{batch_id}/schedule", headers=self.headers)
        self.assertEqual(scheduled.status_code, 200, scheduled.text)

        class RichTelegram:
            def __init__(self):
                self.messages = []
                self.photo = types.Photo(id=17, access_hash=21, file_reference=b"ref", date=None, sizes=[], dc_id=1)

            async def upload_file(self, data, file_name):
                return types.InputFile(id=1, parts=1, name=file_name, md5_checksum="")

            async def __call__(self, request):
                if isinstance(request, functions.messages.GetScheduledHistoryRequest):
                    return SimpleNamespace(messages=self.messages)
                if isinstance(request, functions.messages.UploadMediaRequest):
                    return types.MessageMediaPhoto(photo=self.photo)
                with BinaryReader(bytes(request)) as reader:
                    sent = reader.tgread_object()
                rich = None
                media = None
                if isinstance(sent, functions.messages.SendMessageRequest):
                    rich = types.RichMessage(blocks=sent.rich_message.blocks, photos=[self.photo], documents=[])
                else:
                    assert isinstance(sent.media, types.InputMediaUploadedPhoto)
                    media = types.MessageMediaPhoto(photo=self.photo)
                message = types.Message(
                    id=100 + len(self.messages), peer_id=types.PeerChannel(channel_id=PEER.channel_id),
                    date=sent.schedule_date, message=sent.message, media=media, rich_message=rich,
                    entities=sent.entities, invert_media=sent.invert_media,
                )
                self.messages.append(message)
                return SimpleNamespace(updates=[types.UpdateNewScheduledMessage(message)])

        telegram = RichTelegram()
        with patch("app.worker.render_task_png", return_value=png.getvalue()):
            self.assertTrue(await process_one(telegram, self.sessions, {PEER_ID: PEER}))
            self.assertTrue(await process_one(telegram, self.sessions, {PEER_ID: PEER}))
            self.assertFalse(await process_one(telegram, self.sessions, {PEER_ID: PEER}))
        self.assertTrue(telegram.messages[0].invert_media)
        caption = telegram.messages[0].message
        self.assertTrue(caption.endswith("Ввод 🔢\nПрограмма выводит 7"))
        bold, = telegram.messages[0].entities
        self.assertIsInstance(bold, types.MessageEntityBold)
        caption_utf16 = caption.encode("utf-16-le")
        self.assertEqual(caption_utf16[2 * bold.offset:2 * (bold.offset + bold.length)].decode("utf-16-le"),
                         "Программа выводит")
        rich = telegram.messages[1].rich_message
        self.assertIsInstance(rich.blocks[-1], types.PageBlockPhoto)
        table = next(block for block in rich.blocks if isinstance(block, types.PageBlockTable))
        self.assertEqual([[cell.text.text for cell in row.cells] for row in table.rows], rows)
        messages = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        self.assertEqual([item["status"] for item in messages], ["scheduled", "scheduled"])
        queue = self.client.get(f"/api/v1/scheduled?channel_id={PEER_ID}", headers=self.headers).json()
        self.assertEqual([item["kind"] for item in queue["messages"]], ["photo", "rich"])

    async def test_auth_upload_and_scheduling(self):
        self.assertEqual(self.client.get("/api/v1/health").status_code, 200)
        self.assertEqual(self.client.get("/api/v1/channels").status_code, 401)
        bad = self.client.post("/api/v1/uploads", files={"image": ("file.png", b"bad")}, headers=self.headers)
        self.assertEqual(bad.status_code, 422)
        image = io.BytesIO()
        PillowImage.new("RGBA", (100, 60), "blue").save(image, "PNG")
        uploaded = self.client.post("/api/v1/uploads", files={"image": ("../../file.png", image.getvalue())},
                                    headers=self.headers)
        self.assertEqual(uploaded.status_code, 200, uploaded.text)
        key = uploaded.json()["digest"]
        self.assertEqual(self.client.get(f"/api/v1/images/{key}", headers=self.headers).headers["content-type"], "image/jpeg")

        batch_id = self.enqueue()
        client = FakeTelegram()
        self.assertTrue(await process_one(client, self.sessions, {PEER_ID: PEER}))
        self.assertFalse(await process_one(client, self.sessions, {PEER_ID: PEER}))
        recompute(self.sessions)
        messages = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        self.assertEqual(messages[0]["status"], "scheduled")
        self.assertEqual(messages[0]["telegram_scheduled_id"], 42)
        self.assertEqual(client.send_count, 1)

    @unittest.skipUnless(os.environ.get("TEST_LIVE_RENDERER"), "Для проверки запустите рендерер.")
    async def test_preview_uses_live_renderer_and_serves_png(self):
        body = payload()
        body["tasks"][0]["code"] = {"source": 'print("Привет")', "language": "python"}
        for theme in ("sand", "shkolkovo-gradient", "shkolkovo-stripes"):
            with self.subTest(theme=theme):
                response = self.client.post("/api/v1/batches/preview?preview_images=true",
                                            json={**body, "theme": theme}, headers=self.headers)
                self.assertEqual(response.status_code, 200, response.text)
                messages = response.json()["messages"]
                self.assertEqual([item["kind"] for item in messages], ["photo", "poll"])
                image = self.client.get(messages[0]["image_url"], headers=self.headers)
                self.assertEqual(image.headers["content-type"], "image/png")
                self.assertTrue(image.content.startswith(b"\x89PNG"))
                if theme.startswith("shkolkovo-"):
                    direct = self.client.post("/api/v1/render", json={
                        **body["tasks"][0]["code"], "theme": theme, "title": "Задание 1",
                    }, headers=self.headers)
                    self.assertEqual(direct.status_code, 200, direct.text if direct.status_code != 200 else "")
                    self.assertEqual(image.content, direct.content)

    async def test_quiz_condition_is_scheduled_and_verified_with_poll(self):
        body = payload()
        body["tasks"][0]["preamble"] = "Общее условие задачи"
        saved = self.client.post("/api/v1/batches", json=body, headers=self.headers)
        self.assertEqual(saved.status_code, 200, saved.text)
        batch_id = saved.json()["id"]
        response = self.client.post(f"/api/v1/batches/{batch_id}/schedule", headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        client = FakeTelegram()
        for _ in range(2):
            self.assertTrue(await process_one(client, self.sessions, {PEER_ID: PEER}))
        messages = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        self.assertEqual([item["kind"] for item in messages], ["text", "poll"])
        self.assertEqual([item["status"] for item in messages], ["scheduled", "scheduled"])

    async def test_timeout_persists_uncertain_and_restart_does_not_send(self):
        batch_id = self.enqueue()
        client = FakeTelegram(timeout=True)
        with self.assertRaises(TimeoutError):
            await process_one(client, self.sessions, {PEER_ID: PEER})
        recover(self.sessions)
        self.assertFalse(await process_one(client, self.sessions, {PEER_ID: PEER}))
        messages = self.client.get(f"/api/v1/batches/{batch_id}/messages", headers=self.headers).json()
        self.assertEqual(messages[0]["status"], "uncertain")
        self.assertEqual(client.send_count, 1)

    async def test_restart_recovers_in_flight_send_without_requeueing(self):
        self.enqueue()
        with self.sessions.begin() as db:
            row = db.scalar(select(Message))
            row.status = "scheduling"
        recover(self.sessions)
        with self.sessions() as db:
            self.assertEqual(db.scalar(select(Message)).status, "uncertain")
