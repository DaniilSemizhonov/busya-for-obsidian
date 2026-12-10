import hashlib
import io
import os

import httpx
from PIL import Image as PillowImage, ImageOps, UnidentifiedImageError
from sqlalchemy import delete
from sqlalchemy.dialects.sqlite import insert

from .db import Image, utc_stamp
from .planning import PlanError


MAX_IMAGE = 8 * 1024 * 1024
MAX_PIXELS = 12_000_000
PREVIEW_TTL = 60 * 60


def validate_image(data):
    if len(data) > MAX_IMAGE:
        raise PlanError("Файл превышает 8 МБ.")
    try:
        with PillowImage.open(io.BytesIO(data), formats=["PNG", "JPEG", "WEBP"]) as image:
            if image.width * image.height > MAX_PIXELS or max(image.size) > 6000:
                raise PlanError("Изображение слишком большое.")
            if getattr(image, "n_frames", 1) != 1:
                raise PlanError("Поддерживаются статичные изображения.")
            if max(image.size) > 20 * min(image.size):
                raise PlanError("Соотношение сторон изображения превышает 20:1.")
            image = ImageOps.exif_transpose(image)
            image.thumbnail((2560, 2560))
            background = PillowImage.new("RGB", image.size, "white")
            rgba = image.convert("RGBA")
            background.paste(rgba, mask=rgba.getchannel("A"))
            result = io.BytesIO()
            background.save(result, "JPEG", quality=93)
            return result.getvalue()
    except (UnidentifiedImageError, PillowImage.DecompressionBombError, OSError, ValueError, SyntaxError):
        raise PlanError("Нужен корректный файл PNG, JPEG или WebP.") from None


def put_image(db, data, mime):
    digest = hashlib.sha256(data).hexdigest()
    db.execute(insert(Image).values(digest=digest, data=data, mime=mime).on_conflict_do_nothing())
    return digest


def put_preview(db, data):
    now = utc_stamp()
    db.execute(delete(Image).where(Image.expires_at <= now).execution_options(synchronize_session=False))
    key = hashlib.sha256(data).hexdigest()
    db.execute(insert(Image).values(digest=key, data=data, mime="image/png", expires_at=now + PREVIEW_TTL)
               .on_conflict_do_update(index_elements=[Image.digest], set_={"expires_at": now + PREVIEW_TTL},
                                      where=Image.expires_at.is_not(None)))
    return key


def renderer_url(path):
    return os.environ.get("RENDERER_URL", "http://127.0.0.1:3001").rstrip("/") + path


async def renderer_languages():
    try:
        async with httpx.AsyncClient(timeout=5, trust_env=False) as client:
            response = await client.get(renderer_url("/languages"))
            response.raise_for_status()
            return set(response.json()["languages"])
    except (httpx.HTTPError, KeyError, ValueError):
        raise PlanError("Сервис генерации изображений недоступен.") from None


async def render_png(code, theme, **layout):
    try:
        async with httpx.AsyncClient(timeout=20, trust_env=False) as client:
            response = await client.post(renderer_url("/render"), json={
                "code": code.source, "language": code.language, "theme": theme, **layout,
            })
            if response.status_code == 422:
                raise PlanError("Рендерер отклонил язык, код или оформление.")
            response.raise_for_status()
            if not response.content.startswith(b"\x89PNG\r\n\x1a\n") or len(response.content) > MAX_IMAGE:
                raise PlanError("Рендерер вернул некорректный PNG или файл больше 8 МБ.")
            return response.content
    except httpx.HTTPError:
        raise PlanError("Сервис генерации изображений недоступен.") from None


async def render_task_png(code, theme, position):
    layout = {}
    if theme == "minus-error":
        layout["title"] = f"task-{position + 1}"
    elif theme in {"sand", "coral", "shkolkovo-gradient", "shkolkovo-stripes"}:
        layout["title"] = f"Задание {position + 1}"
    return await render_png(code, theme, **layout)
