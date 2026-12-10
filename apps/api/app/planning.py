import hashlib
import json
import os
import unicodedata
from datetime import date, datetime, time, timedelta, timezone
from typing import Annotated, ClassVar, Literal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from telethon.extensions import markdown as telegram_markdown

from .telegram import MIN_LEAD, Quiz


Theme = Literal["sand", "dark", "light", "coral", "minus-error", "shkolkovo-gradient", "shkolkovo-stripes"]
Digest = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]
Text = Annotated[str, Field(min_length=1, max_length=100)]


def digest(value):
    encoded = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    return hashlib.sha256(encoded).hexdigest()


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Code(StrictModel):
    source: Annotated[str, Field(min_length=1, max_length=16000)]
    language: Annotated[str, Field(pattern=r"^[a-zA-Z0-9_+#.-]{1,32}$")]

    model_config = ConfigDict(str_strip_whitespace=False)

    @field_validator("source")
    @classmethod
    def supported_code_size(cls, source):
        if not source.strip() or len(source.encode("utf-16-le")) // 2 > 16_000 or source.count("\n") >= 100:
            raise ValueError("Допускается непустой код до 16 000 символов и 100 строк.")
        return source


class PollFields(StrictModel):
    question: Annotated[str, Field(min_length=1, max_length=255)]
    options: list[Text] = Field(min_length=2, max_length=12)
    correct_index: int = Field(strict=True, ge=0)
    explanation: Annotated[str, Field(min_length=1, max_length=200)]

    @model_validator(mode="after")
    def validate_quiz(self):
        if self.correct_index >= len(self.options):
            raise ValueError("Индекс правильного ответа выходит за пределы списка вариантов.")
        canonical = {unicodedata.normalize("NFKC", " ".join(option.split())).casefold() for option in self.options}
        if len(canonical) != len(self.options):
            raise ValueError("Варианты ответов должны различаться.")
        if self.explanation.count("\n") > 2:
            raise ValueError("В пояснении допускается не больше двух переводов строки.")
        return self

    def quiz(self):
        return Quiz(self.question, tuple(self.options), self.correct_index, self.explanation)


class Task(PollFields):
    preamble: Annotated[str, Field(max_length=4096)] = ""
    external_id: Annotated[str, Field(pattern=r"^[a-zA-Z0-9_.-]{1,128}$")]
    title: Annotated[str, Field(min_length=1, max_length=255)]
    code: Code | None = None
    image: Digest | None = None

    @property
    def caption(self):
        return self.preamble or self.title

    def text_post(self, code_as_image):
        if self.code and not code_as_image:
            return f"{self.caption}\n\n{self.code.source.rstrip()}"
        return self.preamble

    @model_validator(mode="after")
    def validate_media(self):
        if self.preamble and self.image:
            raise ValueError("Условие отдельным постом пока нельзя совмещать с вложением.")
        if self.code and self.image:
            raise ValueError("В задании допускается один блок кода или одно вложение.")
        return self


class ScoreTable(StrictModel):
    rows: list[Annotated[list[str], Field(min_length=1, max_length=20)]] = Field(min_length=2, max_length=100)

    @field_validator("rows")
    @classmethod
    def rectangular(cls, rows):
        if any(len(row) != len(rows[0]) for row in rows):
            raise ValueError("Во всех строках таблицы должно быть одинаковое число столбцов.")
        return rows


class ErrorTask(StrictModel):
    external_id: Annotated[str, Field(pattern=r"^[a-zA-Z0-9_.-]{1,128}$")]
    title: Annotated[str, Field(min_length=1, max_length=255)]
    blocks: list[Annotated[str, Field(min_length=1)] | ScoreTable] = Field(min_length=3, max_length=50)
    code: Code
    image: ClassVar[None] = None

    @property
    def rich(self):
        return any(isinstance(block, ScoreTable) for block in self.blocks)

    @property
    def caption(self):
        return "\n\n".join(block for block in self.blocks if isinstance(block, str))

    @model_validator(mode="after")
    def validate_content(self):
        if not self.rich:
            if len(self.caption) > 1024:
                raise ValueError("Подпись к картинке должна быть не длиннее 1024 символов.")
            return self
        tables = [block for block in self.blocks if isinstance(block, ScoreTable)]
        paragraphs = sum(sum(bool(text) for text in block.split("\n\n"))
                         for block in self.blocks if isinstance(block, str))
        if 1 + paragraphs + len(tables) + sum(len(table.rows) for table in tables) > 500:
            raise ValueError("В Rich Message допускается не больше 500 блоков с учётом картинки и строк таблиц.")
        if len(self.caption) + sum(len(cell) for table in tables for row in table.rows for cell in row) > 32768:
            raise ValueError("Текст Rich Message должен быть не длиннее 32 768 символов.")
        return self


def photo_caption(task: Task | ErrorTask):
    if isinstance(task, ErrorTask):
        return telegram_markdown.parse(task.caption)
    return task.caption, []


class ScheduleSlot(StrictModel):
    channel_id: int
    timezone: Annotated[str, Field(min_length=1, max_length=128)] = Field(
        default_factory=lambda: os.environ.get("DEFAULT_TIMEZONE", "Europe/Moscow"), validate_default=True,
    )
    date: date
    start: time

    @field_validator("start")
    @classmethod
    def local_minutes(cls, value):
        if value.tzinfo or value.second or value.microsecond:
            raise ValueError("Укажите локальное время с точностью до минуты.")
        return value


class PostInput(ScheduleSlot):
    text: Annotated[str, Field(min_length=1, max_length=4096)]


class BatchInput(ScheduleSlot):
    source_file: Annotated[str, Field(min_length=1, max_length=512)]
    interval: int = Field(default=8, ge=1, le=1440)
    quiz_delay: int = Field(default=1, ge=1, le=1439)
    theme: Theme = "sand"
    caption_above: bool = Field(default=False, strict=True)
    code_as_image: bool = Field(default=True, strict=True)
    tasks: list[Task | ErrorTask] = Field(min_length=1, max_length=50)

    def task_uses_image(self, task):
        return bool(task.image or (task.code and (self.code_as_image or isinstance(task, ErrorTask))))

    def stored_payload(self):
        payload = self.model_dump(mode="json")
        # Keep the original fingerprint for batches with the default caption position.
        for task in payload["tasks"]:
            if task.get("preamble") == "":
                task.pop("preamble")
        if not self.caption_above:
            del payload["caption_above"]
        if self.code_as_image:
            del payload["code_as_image"]
        return payload

    @model_validator(mode="after")
    def distinct_tasks(self):
        if len({task.external_id for task in self.tasks}) != len(self.tasks):
            raise ValueError("Идентификаторы заданий должны различаться.")
        if self.quiz_delay >= self.interval and any(isinstance(task, Task) for task in self.tasks):
            raise ValueError("Задержка викторины должна быть меньше интервала между заданиями.")
        return self


class PlanError(Exception):
    pass


class PlannedMessage(BaseModel):
    task_id: str
    position: int
    kind: Literal["photo", "poll", "rich", "text"]
    scheduled_at: datetime


def slot_time(slot: ScheduleSlot, now: datetime):
    try:
        zone = ZoneInfo(slot.timezone)
    except (ZoneInfoNotFoundError, ValueError, OverflowError):
        raise PlanError("Укажите существующую часовую зону IANA.") from None
    if not now.date() - timedelta(days=1) <= slot.date <= now.date() + timedelta(days=366):
        raise PlanError("Укажите дату в пределах ближайшего года.")
    local = datetime.combine(slot.date, slot.start)
    candidates = {
        local.replace(tzinfo=zone, fold=fold).astimezone(timezone.utc) for fold in (0, 1)
    }
    valid = [
        candidate for candidate in candidates
        if candidate.astimezone(zone).replace(tzinfo=None) == local
    ]
    if len(valid) != 1:
        raise PlanError("Локальное время начала неоднозначно или отсутствует из-за перевода часов.")
    start = valid[0]
    if start < now + MIN_LEAD:
        raise PlanError("До первой публикации должно оставаться не менее двух минут.")
    if start > now + timedelta(days=365):
        raise PlanError("Расписание должно укладываться в ближайшие 365 дней.")
    return start


def plan(batch: BatchInput, *, now=None):
    now = now or datetime.now(timezone.utc)
    start = slot_time(batch, now)
    # Интервалы измеряются по фактическому времени, в том числе в ночь перевода часов.
    messages = []
    for index, task in enumerate(batch.tasks):
        instant = start + timedelta(minutes=index * batch.interval)
        fields = {"task_id": task.external_id, "position": index}
        if batch.task_uses_image(task):
            if isinstance(task, Task) and len(task.caption.encode("utf-16-le")) // 2 > 1024:
                raise PlanError(f"Задание {index + 1}. Подпись к картинке должна быть не длиннее 1024 символов.")
            kind = "rich" if isinstance(task, ErrorTask) and task.rich else "photo"
            messages.append(PlannedMessage(kind=kind, scheduled_at=instant, **fields))
        elif isinstance(task, Task) and (post := task.text_post(batch.code_as_image)):
            if len(post.encode("utf-16-le")) // 2 > 4096:
                raise PlanError(f"Задание {index + 1}. Текст вместе с кодом должен быть не длиннее 4096 символов.")
            messages.append(PlannedMessage(kind="text", scheduled_at=instant, **fields))
        if isinstance(task, Task):
            if task.code or task.image or task.preamble:
                instant += timedelta(minutes=batch.quiz_delay)
            messages.append(PlannedMessage(kind="poll", scheduled_at=instant, **fields))
    if messages[-1].scheduled_at > now + timedelta(days=365):
        raise PlanError("Расписание должно укладываться в ближайшие 365 дней.")
    return messages
