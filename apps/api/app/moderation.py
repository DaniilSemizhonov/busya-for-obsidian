import argparse
import asyncio
import os
from contextlib import asynccontextmanager, suppress
from dataclasses import dataclass

from telethon import errors, events, functions, types, utils

from .cli import channel_id


MAX_PENDING = 200


def normalize(text):
    return " ".join(text.casefold().split())


@dataclass(frozen=True)
class ModerationRules:
    mode: str
    group_ids: frozenset[int]
    phrases: tuple[str, ...]

    @classmethod
    def from_env(cls):
        mode = os.environ.get("TELEGRAM_SPAM_MODE", "off").strip().lower() or "off"
        if mode == "off":
            return None
        if mode not in {"observe", "delete"}:
            raise ValueError("Проверьте TELEGRAM_SPAM_MODE.")
        entries = os.environ.get("TELEGRAM_SPAM_GROUP_IDS", "").split(",")
        try:
            groups = frozenset(channel_id(entry.strip()) for entry in entries if entry.strip())
        except argparse.ArgumentTypeError:
            raise ValueError("Проверьте TELEGRAM_SPAM_GROUP_IDS.") from None
        if not groups:
            raise ValueError("Заполните TELEGRAM_SPAM_GROUP_IDS.")
        phrases = tuple(filter(None, map(normalize, os.environ.get("TELEGRAM_SPAM_PHRASES", "").split("|"))))
        if not phrases:
            raise ValueError("Заполните TELEGRAM_SPAM_PHRASES.")
        return cls(mode, groups, phrases)

    def matches(self, message):
        if (
            not isinstance(message, types.Message)
            or not isinstance(message.peer_id, types.PeerChannel)
            or utils.get_peer_id(message.peer_id) not in self.group_ids
            or message.out or message.post or not isinstance(message.from_id, types.PeerUser)
        ):
            return False
        content = normalize(message.message or "")
        return any(phrase in content for phrase in self.phrases)


class SpamModeration:
    def __init__(self, client, rules, log_event):
        self.client = client
        self.rules = rules
        self.log_event = log_event
        self.pending = asyncio.Queue(maxsize=MAX_PENDING)

    async def on_message(self, event):
        if not event.is_group or not self.rules.matches(event.message):
            return
        fields = {"group_id": event.chat_id, "message_id": event.id}
        if self.rules.mode == "observe":
            self.log_event("spam_matched", **fields)
        else:
            peer = event.input_chat
            if not isinstance(peer, types.InputPeerChannel):
                self.log_event("spam_chat_unavailable", **fields)
                return
            try:
                self.pending.put_nowait((peer, event.chat_id, event.id))
            except asyncio.QueueFull:
                self.log_event("spam_queue_full", **fields)

    async def delete_if_matched(self, peer, group_id, message_id, timeout):
        fields = {"group_id": group_id, "message_id": message_id}
        while True:
            try:
                message = await asyncio.wait_for(self.client.get_messages(peer, ids=message_id), timeout)
                if (
                    isinstance(message, types.Message)
                    and message.id == message_id
                    and message.peer_id == types.PeerChannel(peer.channel_id)
                    and self.rules.matches(message)
                ):
                    request = functions.channels.DeleteMessagesRequest(utils.get_input_channel(peer), [message_id])
                    await asyncio.wait_for(self.client(request), timeout)
                    self.log_event("spam_deleted", **fields)
                return
            except errors.FloodWaitError as exc:
                self.log_event("spam_flood_wait", **fields, seconds=exc.seconds)
                await asyncio.sleep(max(1, exc.seconds))
            except (errors.RPCError, OSError, TimeoutError) as exc:
                self.log_event("spam_delete_failed", **fields, error_type=type(exc).__name__)
                return

    async def consume(self, timeout):
        while True:
            peer, group_id, message_id = await self.pending.get()
            await self.delete_if_matched(peer, group_id, message_id, timeout)


@asynccontextmanager
async def moderate(client, rules, log_event, timeout):
    if rules is None:
        yield
        return
    spam = SpamModeration(client, rules, log_event)
    for event in (events.NewMessage, events.MessageEdited):
        client.add_event_handler(spam.on_message, event(chats=tuple(rules.group_ids)))
    consumer = asyncio.create_task(spam.consume(timeout)) if rules.mode == "delete" else None
    try:
        yield
    finally:
        client.remove_event_handler(spam.on_message)
        if consumer:
            consumer.cancel()
            with suppress(asyncio.CancelledError):
                await consumer
