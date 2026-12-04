import unittest
from datetime import timedelta
from types import SimpleNamespace
from app.planning import BatchInput, PlanError, plan
from app.queue import message_content
from test_backend import payload


class PreambleTest(unittest.TestCase):
    def test_condition_precedes_poll_in_same_batch(self):
        body = payload()
        body['tasks'][0]['preamble'] = 'Условие задачи'
        batch = BatchInput.model_validate(body)
        messages = plan(batch)
        self.assertEqual([message.kind for message in messages], ['text', 'poll'])
        self.assertEqual(messages[1].scheduled_at - messages[0].scheduled_at, timedelta(minutes=1))
        self.assertEqual(message_content(SimpleNamespace(kind='text', position=0), batch.stored_payload()), 'Условие задачи')

    def test_old_payload_does_not_gain_empty_preamble(self):
        body = payload()
        self.assertNotIn('preamble', BatchInput.model_validate(body).stored_payload()['tasks'][0])
        self.assertEqual(message_content(SimpleNamespace(kind='text'), {'text': 'Пост'}), 'Пост')

    def test_code_with_condition_can_be_an_image_or_a_text_post(self):
        body = payload()
        body["tasks"][0].update(preamble="Условие задачи", code={"source": "print(8)\n", "language": "python"})
        for as_image, kind in [(True, "photo"), (False, "text")]:
            with self.subTest(as_image=as_image):
                batch = BatchInput.model_validate({**body, "code_as_image": as_image})
                first, poll = plan(batch)
                self.assertEqual((first.kind, poll.kind), (kind, "poll"))
                self.assertEqual(poll.scheduled_at - first.scheduled_at, timedelta(minutes=1))
                content = message_content(first, batch.stored_payload())
                if as_image:
                    self.assertEqual(content.caption, "Условие задачи")
                    self.assertNotIn("code_as_image", batch.stored_payload())
                else:
                    self.assertEqual(content, "Условие задачи\n\nprint(8)")

    def test_preamble_over_caption_limit_can_still_be_sent_as_text(self):
        body = payload()
        body["tasks"][0].update(preamble="а" * 1025, code={"source": "print(8)", "language": "python"})
        with self.assertRaisesRegex(PlanError, "1024"):
            plan(BatchInput.model_validate(body))
        first, _ = plan(BatchInput.model_validate({**body, "code_as_image": False}))
        self.assertEqual(first.kind, "text")
