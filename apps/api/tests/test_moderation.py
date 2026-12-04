import unittest
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock, patch

from telethon import events, functions, types, utils

from app.moderation import ModerationRules, SpamModeration, moderate


PEER = types.InputPeerChannel(123, 456)
GROUP_ID = utils.get_peer_id(PEER)


def message(text, **changes):
    fields = {
        "id": 42, "peer_id": types.PeerChannel(123), "from_id": types.PeerUser(7),
        "message": text, "date": datetime.now(timezone.utc),
    }
    return types.Message(**(fields | changes))


def rules(mode):
    return ModerationRules(mode, frozenset({GROUP_ID}), ("быстрый заработок",))


class RulesTest(unittest.TestCase):
    def test_off_by_default_and_requires_scope_and_rule(self):
        with patch.dict("os.environ", {}, clear=True):
            self.assertIsNone(ModerationRules.from_env())
        with patch.dict("os.environ", {"TELEGRAM_SPAM_MODE": "delete"}, clear=True):
            with self.assertRaisesRegex(ValueError, "TELEGRAM_SPAM_GROUP_IDS"):
                ModerationRules.from_env()
        with patch.dict("os.environ", {"TELEGRAM_SPAM_MODE": "delete", "TELEGRAM_SPAM_GROUP_IDS": str(GROUP_ID)}, clear=True):
            with self.assertRaisesRegex(ValueError, "TELEGRAM_SPAM_PHRASES"):
                ModerationRules.from_env()

    def test_only_incoming_messages_by_users_in_configured_groups(self):
        matcher = rules("delete")
        self.assertTrue(matcher.matches(message("БЫСТРЫЙ\n  заработок")))
        for changes in (
            {"peer_id": types.PeerChannel(124)}, {"from_id": types.PeerChannel(456)}, {"out": True}, {"post": True},
        ):
            with self.subTest(changes=changes):
                self.assertFalse(matcher.matches(message("быстрый заработок", **changes)))

    def test_link_target_is_ignored(self):
        matcher = rules("delete")
        self.assertFalse(matcher.matches(message("ссылка", entities=[
            types.MessageEntityTextUrl(0, 6, "https://example.org/?q=быстрый заработок"),
        ])))


class ModerationTest(unittest.IsolatedAsyncioTestCase):
    async def test_registered_handlers_resolve_chat_filter_and_observe_without_rpc(self):
        client = AsyncMock()
        client.add_event_handler = Mock()
        client.remove_event_handler = Mock()
        log = Mock()
        async with moderate(client, rules("observe"), log, timeout=1):
            for call, builder_type in zip(client.add_event_handler.call_args_list, (events.NewMessage, events.MessageEdited), strict=True):
                handler, builder = call.args
                self.assertIsInstance(builder, builder_type)
                await builder.resolve(client)
                self.assertEqual(builder.chats, {GROUP_ID})
            spam = message("быстрый заработок")
            await handler(SimpleNamespace(is_group=True, message=spam, chat_id=GROUP_ID, id=spam.id))
            log.assert_called_once_with("spam_matched", group_id=GROUP_ID, message_id=spam.id)
            client.assert_not_awaited()
            client.get_messages.assert_not_awaited()
        client.remove_event_handler.assert_called_once_with(handler)

    async def test_deletion_checks_current_message_and_targets_the_exact_group(self):
        client = AsyncMock()
        log = Mock()
        moderation = SpamModeration(client, rules("delete"), log)
        client.get_messages.return_value = message("исправленный текст")
        await moderation.delete_if_matched(PEER, GROUP_ID, 42, timeout=1)
        client.assert_not_awaited()
        client.get_messages.return_value = message("быстрый заработок")
        await moderation.delete_if_matched(PEER, GROUP_ID, 42, timeout=1)
        client.assert_awaited_once()
        request, = client.await_args.args
        self.assertIsInstance(request, functions.channels.DeleteMessagesRequest)
        self.assertEqual(request.channel, types.InputChannel(123, 456))
        self.assertEqual(request.id, [42])
        log.assert_called_once_with("spam_deleted", group_id=GROUP_ID, message_id=42)
