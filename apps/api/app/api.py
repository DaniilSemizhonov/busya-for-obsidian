import os
from datetime import date, datetime, time, timezone
from secrets import compare_digest
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, SecretStr, field_validator
from sqlalchemy import case, or_, select, text, update
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from .auth_qr import read_qr
from .cli import allowed_channels
from .db import Account, Batch, Channel, Image, Message, database_sessions, utc_stamp
from .markdown import parse_note
from .media import MAX_IMAGE, put_image, put_preview, render_png, render_task_png, renderer_languages, validate_image
from .planning import BatchInput, Code, PollFields, PostInput, Digest, PlanError, PlannedMessage, ScheduleSlot, StrictModel, digest, plan, slot_time
from .queue import DELETE_LEAD, REPLACE_LEAD, message_content
from .telegram import TelegramCheckError, new_random_id
from .telegram_login import login_request


PREFIX = "/api/v1"
CHANNEL_FRESHNESS = 120
bearer = HTTPBearer(auto_error=False)


class BodyLimit:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] not in {"POST", "PUT", "PATCH"}:
            return await self.app(scope, receive, send)
        body = bytearray()
        limit = MAX_IMAGE + 64 * 1024 if scope["path"] == PREFIX + "/uploads" else 2 * 1024 * 1024
        while True:
            event = await receive()
            if event["type"] != "http.request":
                return
            chunk = event.get("body", b"")
            if len(body) + len(chunk) > limit:
                return await JSONResponse({"detail": "Запрос слишком большой."}, status_code=413)(scope, receive, send)
            body.extend(chunk)
            if not event.get("more_body", False):
                break

        async def replay():
            if body is not None:
                return take_body()
            return await receive()

        def take_body():
            nonlocal body
            event = {"type": "http.request", "body": bytes(body), "more_body": False}
            body = None
            return event

        return await self.app(scope, replay, send)


class NoteInput(StrictModel):
    markdown: str = Field(max_length=250_000)
    attachments: dict[str, Digest] = Field(default_factory=dict, max_length=50)
    minus_error: bool = False


class RenderInput(Code):
    theme: str = "sand"
    title: str = Field(default="", max_length=120)


class DraftTime(StrictModel):
    date: date
    start: time

    @field_validator("start")
    @classmethod
    def local_minutes(cls, value):
        return ScheduleSlot.local_minutes(value)


class PreviewItem(PlannedMessage):
    image_url: str | None = None


class LoginPassword(StrictModel):
    password: SecretStr = Field(min_length=1, max_length=1024)


class Preview(BaseModel):
    messages: list[PreviewItem]
    first_at: datetime
    last_at: datetime


class BatchResult(BaseModel):
    id: UUID
    status: str
    payload: BatchInput | PostInput


class MessageResult(BaseModel):
    id: UUID
    task_id: str
    kind: str
    status: str
    scheduled_at: datetime
    telegram_scheduled_id: int | None
    attempt_count: int
    warning: str | None
    last_error: str | None


def utc(value):
    return datetime.fromtimestamp(value, timezone.utc)


def create_app(sessions=None, token=None):
    app = FastAPI(title="Отложка Telegram", version="0.1.0", docs_url=None, redoc_url=None, openapi_url=None)
    app.add_middleware(BodyLimit)
    origins = [origin.strip() for origin in os.environ.get("ALLOWED_ORIGINS", "").split(",") if origin.strip()]
    if "*" in origins:
        raise ValueError("Для CORS нужны конкретные разрешённые адреса.")
    if origins:
        app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET", "POST", "DELETE"],
                           allow_headers=["Authorization", "Content-Type"])
    sessions = sessions or database_sessions()
    token = token if token is not None else os.environ.get("BACKEND_API_TOKEN", "")
    login_token = os.environ.get("TELEGRAM_LOGIN_TOKEN", "")

    def authorize(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
        if not token or not credentials or not compare_digest(credentials.credentials.encode(), token.encode()):
            raise HTTPException(401, "Требуется токен доступа.", headers={"WWW-Authenticate": "Bearer"})

    def database():
        with sessions() as db:
            yield db

    private = APIRouter(prefix=PREFIX, dependencies=[Depends(authorize)])
    login_headers = {"Cache-Control": "no-store"}

    def authorize_login(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]):
        if not login_token or login_token == token:
            raise HTTPException(503, "Задайте отдельный TELEGRAM_LOGIN_TOKEN на сервере.", headers=login_headers)
        if not credentials or not compare_digest(credentials.credentials.encode(), login_token.encode()):
            raise HTTPException(401, "Сервер отклонил токен входа в Telegram.", headers=login_headers)

    async def telegram_login(action, **fields):
        try:
            reply = await login_request(action, **fields)
        except (OSError, ValueError, TimeoutError):
            raise HTTPException(503, "Worker не отвечает. Убедитесь, что он запущен и обновлён.", headers=login_headers) from None
        if "error" in reply:
            raise HTTPException(reply["error"], reply["detail"], headers=login_headers)
        return JSONResponse(reply, headers=login_headers)

    @app.post(PREFIX + "/telegram/login", dependencies=[Depends(authorize_login)])
    async def start_telegram_login():
        return await telegram_login("start")

    @app.get(PREFIX + "/telegram/login/{attempt}", dependencies=[Depends(authorize_login)])
    async def telegram_login_status(attempt: UUID):
        return await telegram_login("status", id=str(attempt))

    @app.post(PREFIX + "/telegram/login/{attempt}/password", dependencies=[Depends(authorize_login)])
    async def telegram_login_password(attempt: UUID, body: LoginPassword):
        return await telegram_login("password", id=str(attempt), password=body.password.get_secret_value())

    @app.delete(PREFIX + "/telegram/login/{attempt}", dependencies=[Depends(authorize_login)])
    async def cancel_telegram_login(attempt: UUID):
        return await telegram_login("cancel", id=str(attempt))

    @app.get(PREFIX + "/health")
    def health(db=Depends(database)):
        try:
            db.execute(text("SELECT version_num FROM alembic_version"))
        except SQLAlchemyError:
            raise HTTPException(503, "База данных недоступна или требует миграции.") from None
        return {"status": "ok"}

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_request, exc):
        details = []
        for issue in exc.errors():
            location = list(issue["loc"])
            task_number = None
            if "tasks" in location:
                index = location.index("tasks") + 1
                if index < len(location) and isinstance(location[index], int):
                    task_number = location[index] + 1
            context = issue.get("ctx", {})
            message = str(context["error"]) if "error" in context else "Проверьте формат и допустимое значение поля."
            details.append({"field": ".".join(map(str, location[1:])), "task": task_number, "message": message})
        return JSONResponse({"detail": details}, status_code=422)

    @app.exception_handler(PlanError)
    async def invalid_plan(_request, exc):
        return JSONResponse({"detail": str(exc)}, status_code=422)

    @app.exception_handler(TelegramCheckError)
    async def invalid_telegram_configuration(_request, exc):
        return JSONResponse({"detail": str(exc)}, status_code=503)

    def channel_for(db, peer_id):
        channel = db.get(Channel, peer_id)
        if peer_id not in allowed_channels():
            raise HTTPException(403, "Канал отсутствует в списке разрешённых.")
        if channel is None or not channel.available or channel.checked_at < utc_stamp() - CHANNEL_FRESHNESS:
            raise HTTPException(409, "Доступ к каналу ещё не подтверждён. Проверьте статус Telegram.")
        return channel

    def get_batch(db, batch_id):
        batch = db.get(Batch, str(batch_id))
        if batch is None:
            raise HTTPException(404, "Подборка не найдена.")
        return batch

    def result(batch):
        return BatchResult(id=batch.id, status=batch.status, payload=batch.payload)

    def existing(db, fingerprint):
        return db.scalar(select(Batch).where(Batch.fingerprint == fingerprint))

    async def prepare(db, batch, *, exclude_batch=""):
        channel = channel_for(db, batch.channel_id)
        planned = plan(batch)
        languages = await renderer_languages() if any(task.code and batch.task_uses_image(task) for task in batch.tasks) else set()
        for number, task in enumerate(batch.tasks, 1):
            if task.code and batch.task_uses_image(task) and task.code.language.lower() not in languages:
                raise PlanError(f"Задание {number}, поле code.language. Язык не поддерживается.")
            if task.image and db.scalar(select(Image.digest).where(Image.digest == task.image, Image.expires_at.is_(None))) is None:
                raise PlanError(f"Задание {number}, поле image. Изображение не найдено.")
        if channel.history_at is not None and channel.history_at >= utc_stamp() - CHANNEL_FRESHNESS:
            if {item["scheduled_at"] for item in channel.history or []} & {
                int(item.scheduled_at.timestamp()) for item in planned
            }:
                raise HTTPException(409, "В отложке Telegram уже занято одно из выбранных времён.")
        times = {int(item.scheduled_at.timestamp()) for item in planned}
        reservation = db.scalar(select(Message.id).where(
            Message.channel_id == batch.channel_id, Message.status != "removed", Message.batch_id != exclude_batch,
            Message.scheduled_at.in_(times),
        ).limit(1))
        if reservation:
            raise HTTPException(409, "Время занято сохранённой подборкой. Если вы удалили её в Telegram, откройте панель отложки и выполните сверку.")
        return planned

    @private.get("/openapi.json")
    def openapi():
        return app.openapi()

    @private.get("/telegram/status")
    def telegram_status(db=Depends(database)):
        account = db.get(Account, 1)
        if not account or account.checked_at < utc_stamp() - CHANNEL_FRESHNESS:
            return {"status": "worker_unavailable"}
        return {"status": account.status, "user_id": account.telegram_user_id, "checked_at": utc(account.checked_at)}

    @private.get("/telegram/auth-qr", response_class=Response)
    async def telegram_auth_qr():
        png = await read_qr()
        headers = {"Cache-Control": "no-store"}
        if not png:
            return Response(status_code=204, headers=headers)
        return Response(png, media_type="image/png", headers=headers)

    @private.get("/channels")
    def channels(db=Depends(database)):
        allowed = allowed_channels()
        return [
            {"id": channel.peer_id, "title": channel.title, "username": channel.username}
            for channel in db.scalars(select(Channel).where(Channel.available.is_(True))).all()
            if channel.peer_id in allowed and channel.checked_at >= utc_stamp() - CHANNEL_FRESHNESS
        ]

    class PollReplacement(PollFields):
        expected_telegram_id: int = Field(strict=True, gt=0)

    @private.get("/scheduled")
    def scheduled(channel_id: int, db=Depends(database)):
        channel = channel_for(db, channel_id)
        if channel.history_at is None or channel.history_at < utc_stamp() - CHANNEL_FRESHNESS:
            raise HTTPException(503, "Свежая копия отложки Telegram пока недоступна.")
        tracked = {
            (row.telegram_id, row.scheduled_at, row.kind): row
            for row in db.scalars(select(Message).where(
                Message.channel_id == channel_id, Message.status == "scheduled",
                Message.telegram_id.is_not(None),
            ))
        }
        messages = []
        for item in channel.history or []:
            row = tracked.get((item["id"], item["scheduled_at"], item["kind"]))
            messages.append({
                **item, "scheduled_at": utc(item["scheduled_at"]),
                "managed_id": row.id if row else None,
                "batch_id": row.batch_id if row else None,
                "position": row.position if row else None,
                "delete_requested": row.delete_requested if row else False,
                "error": row.error if row else None,
            })
        return {
            "checked_at": utc(channel.history_at), "messages": messages,
            "post_submissions": [
                {"id": row.id, "scheduled_at": utc(row.scheduled_at), "status": row.status,
                 "text": message_content(row, payload), "error": row.error}
                for row, payload in db.execute(select(Message, Batch.payload).join(Batch).where(
                    Message.channel_id == channel_id, Message.kind == "text", Message.scheduled_at > utc_stamp(),
                    Message.status.not_in(("scheduled", "published", "removed")),
                ).order_by(Message.scheduled_at))
            ],
            "batch_submissions": [
                {"id": row.id, "scheduled_at": utc(row.scheduled_at), "status": row.status,
                 "text": message_content(row, payload) if row.kind == "text" else
                 payload["tasks"][row.position].get("question", payload["tasks"][row.position]["title"]),
                 "error": row.error, "batch_id": row.batch_id, "kind": row.kind,
                 "source_file": payload.get("source_file")}
                for row, payload in db.execute(select(Message, Batch.payload).join(Batch).where(
                    Message.channel_id == channel_id,
                    or_(Message.scheduled_at > utc_stamp(), Message.status.in_(("draft", "blocked", "uncertain"))),
                    Message.status.not_in(("scheduled", "published", "removed")),
                ).order_by(
                    case((Message.status.in_(("draft", "blocked", "uncertain")), 1), else_=0),
                    Message.scheduled_at.desc(), Message.id,
                ).limit(200))
            ],
            "published": [{**item, "scheduled_at": utc(item["scheduled_at"])} for item in channel.published or []],
            "refresh_requested": channel.refresh_requested,
            "replacing": bool(db.scalar(select(Message.id).where(
                Message.channel_id == channel_id, Message.replacement.is_not(None),
                Message.status.in_(("scheduled", "pending", "scheduling", "verifying", "retryable_error")),
            ).limit(1))),
        }

    @private.post("/scheduled/{channel_id}/refresh", status_code=202)
    def refresh_scheduled(channel_id: int, db=Depends(database)):
        channel = channel_for(db, channel_id)
        channel.refresh_requested = True
        db.commit()
        return {"queued": True}

    @private.post("/posts", response_model=BatchResult, status_code=202)
    def schedule_post(post: PostInput, db=Depends(database)):
        channel = channel_for(db, post.channel_id)
        payload = post.model_dump(mode="json")
        fingerprint = digest(payload)
        if saved := existing(db, fingerprint):
            return result(saved)
        now = datetime.now(timezone.utc)
        scheduled_at = int(slot_time(post, now).timestamp())
        if channel.history_at is not None and channel.history_at >= utc_stamp() - CHANNEL_FRESHNESS:
            if any(item["scheduled_at"] == scheduled_at for item in channel.history or []):
                raise HTTPException(409, "В отложке Telegram уже есть сообщение на это время.")
        saved = Batch(payload=payload, fingerprint=fingerprint, channel_id=post.channel_id, status="queued")
        db.add(saved)
        try:
            db.flush()
            db.add(Message(
                batch_id=saved.id, channel_id=post.channel_id, source_file="", external_id=fingerprint,
                position=0, kind="text", scheduled_at=scheduled_at, random_id=new_random_id(),
                idempotency_key=digest([saved.id, "text"]), content_hash=digest(post.text), status="pending",
            ))
            db.commit()
        except IntegrityError:
            db.rollback()
            if saved := existing(db, fingerprint):
                return result(saved)
            raise HTTPException(409, "На это время уже запланирована публикация.") from None
        return result(saved)

    @private.post("/scheduled/{channel_id}/replace/{message_id}", status_code=202)
    def replace_poll(channel_id: int, message_id: UUID, revision: PollReplacement, db=Depends(database)):
        channel_for(db, channel_id)
        row = db.get(Message, str(message_id))
        if (row is None or row.channel_id != channel_id or row.kind != "poll"
                or row.status != "scheduled" or row.telegram_id != revision.expected_telegram_id):
            raise HTTPException(409, "Викторина изменилась или исчезла из отложки. Выполните сверку.")
        if row.warning:
            raise HTTPException(409, "Викторина отличается от подборки. Проверьте её в отложке Telegram.")
        if row.scheduled_at <= utc_stamp() + REPLACE_LEAD:
            raise HTTPException(409, "Для замены до публикации должно оставаться больше трёх минут.")
        fields = revision.model_dump(exclude={"expected_telegram_id"})
        task = db.get(Batch, row.batch_id).payload["tasks"][row.position]
        if all(task[key] == value for key, value in fields.items()):
            raise HTTPException(409, "Вопрос, ответы и пояснение остались прежними.")
        changed = db.execute(update(Message).where(
            Message.id == row.id, Message.status == "scheduled", Message.telegram_id == revision.expected_telegram_id,
            Message.delete_requested.is_(False),
        ).values(replacement=fields, delete_requested=True, error=None))
        if not changed.rowcount:
            raise HTTPException(409, "Для этой викторины уже выполняется действие.")
        db.commit()
        return {"queued": True}

    @private.post("/scheduled/{channel_id}/delete/{message_id}", status_code=202)
    def remove_scheduled(channel_id: int, message_id: UUID, db=Depends(database)):
        channel_for(db, channel_id)
        selected = db.get(Message, str(message_id))
        if selected is None or selected.channel_id != channel_id or selected.status != "scheduled":
            raise HTTPException(409, "Сообщение уже исчезло из подтверждённой отложки. Выполните сверку.")
        rows = db.scalars(select(Message).where(
            Message.batch_id == selected.batch_id, Message.position == selected.position,
            Message.status != "removed",
        )).all()
        if any(row.delete_requested or row.status not in {"scheduled", "blocked", "published"} for row in rows):
            raise HTTPException(409, "У задания ещё есть сообщения в обработке или с неопределённым статусом.")
        pending = [row for row in rows if row.status == "scheduled"]
        if any(row.warning for row in pending):
            raise HTTPException(409, "Сообщение отличается от подборки. Проверьте его в отложке Telegram.")
        if any(row.telegram_id is None or row.scheduled_at <= utc_stamp() + DELETE_LEAD for row in pending):
            raise HTTPException(409, "До публикации меньше минуты или Telegram не подтвердил ID сообщения.")
        changed = db.execute(update(Message).where(
            Message.id.in_([row.id for row in pending]), Message.status == "scheduled",
            Message.delete_requested.is_(False),
        ).values(delete_requested=True, error=None))
        if changed.rowcount != len(pending):
            db.rollback()
            raise HTTPException(409, "Состояние задания изменилось. Выполните сверку.")
        db.commit()
        return {"queued": True}

    @private.post("/notes/parse")
    def parse(note: NoteInput):
        try:
            metadata, tasks, errors, warnings = parse_note(note.markdown, note.attachments, minus_error=note.minus_error)
        except ValueError as exc:
            raise PlanError(str(exc)) from None
        return {"telegram": metadata, "tasks": tasks, "errors": errors, "warnings": warnings}

    @private.post("/uploads")
    def upload(image: Annotated[UploadFile, File()], db=Depends(database)):
        data = validate_image(image.file.read(MAX_IMAGE + 1))
        key = put_image(db, data, "image/jpeg")
        db.commit()
        return {"digest": key}

    @private.get("/images/{key}")
    def image_file(key: Digest, db=Depends(database)):
        image = db.get(Image, key)
        if not image or (image.expires_at is not None and image.expires_at <= utc_stamp()):
            raise HTTPException(404, "Изображение не найдено.")
        return Response(image.data, media_type=image.mime, headers={"X-Content-Type-Options": "nosniff"})

    @private.post("/render", response_class=Response, responses={200: {"content": {"image/png": {}}}})
    async def render(body: RenderInput):
        return Response(await render_png(body, body.theme, title=body.title), media_type="image/png")

    async def build_preview(batch, preview_images, db):
        saved = existing(db, digest(batch.stored_payload()))
        if saved:
            stored = db.scalars(select(Message).where(Message.batch_id == saved.id).order_by(Message.scheduled_at)).all()
            planned = [
                PlannedMessage(task_id=row.external_id, position=row.position, kind=row.kind,
                               scheduled_at=utc(row.scheduled_at))
                for row in stored
            ]
        else:
            planned = await prepare(db, batch)
        items = []
        for item in planned:
            task = batch.tasks[item.position]
            image_url = None
            if item.kind in {"photo", "rich"}:
                key = task.image
                if preview_images and task.code:
                    key = put_preview(db, await render_task_png(task.code, batch.theme, item.position))
                    db.commit()
                if key:
                    image_url = PREFIX + "/images/" + key
            items.append(PreviewItem(**item.model_dump(), image_url=image_url))
        return Preview(messages=items, first_at=items[0].scheduled_at, last_at=items[-1].scheduled_at)

    @private.post("/batches/validate", response_model=Preview)
    async def validate(batch: BatchInput, db=Depends(database)):
        return await build_preview(batch, False, db)

    @private.post("/batches/preview", response_model=Preview)
    async def preview(batch: BatchInput, preview_images: bool = True, db=Depends(database)):
        return await build_preview(batch, preview_images, db)

    @private.post("/batches", response_model=BatchResult)
    async def save(batch: BatchInput, enqueue_now: bool = False, db=Depends(database)):
        payload = batch.stored_payload()
        fingerprint = digest(payload)
        if saved := existing(db, fingerprint):
            return enqueue(UUID(saved.id), db) if enqueue_now else result(saved)
        try:
            planned = await prepare(db, batch)
        except HTTPException as exc:
            if exc.status_code == 409 and (saved := existing(db, fingerprint)):
                return enqueue(UUID(saved.id), db) if enqueue_now else result(saved)
            raise
        saved = Batch(payload=payload, fingerprint=fingerprint, channel_id=batch.channel_id,
                      status="queued" if enqueue_now else "draft")
        db.add(saved)
        try:
            db.flush()
            for item in planned:
                task = batch.tasks[item.position]
                content = {"task": task.model_dump(mode="json"), "theme": batch.theme}
                if item.kind in {"photo", "rich"} and batch.caption_above:
                    content["caption_above"] = True
                db.add(Message(
                    batch_id=saved.id, channel_id=batch.channel_id, source_file=batch.source_file,
                    external_id=item.task_id, position=item.position, kind=item.kind,
                    scheduled_at=int(item.scheduled_at.timestamp()), random_id=new_random_id(),
                    idempotency_key=digest([saved.id, item.task_id, item.kind]),
                    content_hash=digest(content), status="pending" if enqueue_now else "draft",
                ))
            db.commit()
        except IntegrityError:
            db.rollback()
            if saved := existing(db, fingerprint):
                return enqueue(UUID(saved.id), db) if enqueue_now else result(saved)
            raise HTTPException(409, "Подборка конфликтует с другой сохранённой подборкой.") from None
        return result(saved)

    @private.post("/batches/{batch_id}/schedule", response_model=BatchResult)
    def enqueue(batch_id: UUID, db=Depends(database)):
        batch = get_batch(db, batch_id)
        if batch.status == "removed" and batch.fingerprint == f"cancelled-{batch.id}":
            raise HTTPException(409, "Черновик отменён. Создайте новую подборку.")
        if batch.status == "draft":
            channel_for(db, batch.channel_id)
            plan(BatchInput.model_validate(batch.payload))
            changed = db.execute(update(Batch).where(
                Batch.id == batch.id, Batch.status == "draft", Batch.fingerprint == batch.fingerprint,
            ).values(status="queued"))
            if changed.rowcount:
                db.execute(update(Message).where(Message.batch_id == batch.id, Message.status == "draft").values(status="pending"))
            db.commit()
            db.refresh(batch)
            if not changed.rowcount and batch.status in {"draft", "removed"}:
                raise HTTPException(409, "Черновик изменён или отменён. Обновите его статус.")
        return result(batch)

    @private.post("/batches/{batch_id}/cancel", response_model=BatchResult)
    def cancel_draft(batch_id: UUID, db=Depends(database)):
        batch = get_batch(db, batch_id)
        if batch.status == "removed" and batch.fingerprint == f"cancelled-{batch.id}":
            return result(batch)
        if batch.status != "draft":
            raise HTTPException(409, "Отменить можно только черновик. Проверьте текущий статус подборки.")
        changed = db.execute(update(Batch).where(Batch.id == batch.id, Batch.status == "draft")
                             .values(status="removed", fingerprint=f"cancelled-{batch.id}"))
        if not changed.rowcount:
            db.rollback()
            raise HTTPException(409, "Состояние подборки изменилось. Обновите статус и повторите действие.")
        db.execute(update(Message).where(Message.batch_id == batch.id, Message.status == "draft")
                   .values(status="removed"))
        db.commit()
        db.refresh(batch)
        return result(batch)

    @private.post("/batches/{batch_id}/reschedule", response_model=BatchResult)
    async def reschedule_draft(batch_id: UUID, timing: DraftTime, db=Depends(database)):
        batch = get_batch(db, batch_id)
        if batch.status != "draft":
            raise HTTPException(409, "Перенести можно только черновик.")
        updated = BatchInput.model_validate({**batch.payload, **timing.model_dump()})
        payload = updated.stored_payload()
        planned = await prepare(db, updated, exclude_batch=batch.id)
        times = {(item.position, item.kind): int(item.scheduled_at.timestamp()) for item in planned}
        try:
            changed = db.execute(update(Batch).where(
                Batch.id == batch.id, Batch.status == "draft", Batch.fingerprint == batch.fingerprint,
            ).values(payload=payload, fingerprint=digest(payload)))
            if not changed.rowcount:
                db.rollback()
                raise HTTPException(409, "Черновик уже изменился. Обновите его статус.")
            rows = db.scalars(select(Message).where(Message.batch_id == batch.id, Message.status == "draft")).all()
            # Release the old slots together so overlapping shifts do not hit the unique index.
            for row in rows:
                row.status = "removed"
            db.flush()
            for row in rows:
                row.scheduled_at = times[row.position, row.kind]
                row.status = "draft"
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(409, "Новое время занято. Выберите другое время.") from None
        db.refresh(batch)
        return result(batch)

    @private.get("/batches/{batch_id}", response_model=BatchResult)
    def batch_info(batch_id: UUID, db=Depends(database)):
        return result(get_batch(db, batch_id))

    @private.get("/batches/{batch_id}/messages", response_model=list[MessageResult])
    def batch_messages(batch_id: UUID, db=Depends(database)):
        batch = get_batch(db, batch_id)
        return [
            MessageResult(id=row.id, task_id=row.external_id, kind=row.kind, status=row.status,
                          scheduled_at=utc(row.scheduled_at), telegram_scheduled_id=row.telegram_id,
                          attempt_count=row.attempts, last_error=row.error, warning=row.warning)
            for row in db.scalars(select(Message).where(Message.batch_id == batch.id).order_by(Message.scheduled_at))
        ]

    @private.post("/batches/{batch_id}/reconcile", response_model=BatchResult, status_code=202)
    def reconcile(batch_id: UUID, db=Depends(database)):
        batch = get_batch(db, batch_id)
        channel_for(db, batch.channel_id)
        batch.reconcile = True
        db.commit()
        return result(batch)

    app.include_router(private)
    return app


app = create_app()
