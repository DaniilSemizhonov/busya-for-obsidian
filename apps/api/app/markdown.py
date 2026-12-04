import re
from collections import Counter
from urllib.parse import unquote, urlsplit

import yaml
from markdown_it import MarkdownIt
from pydantic import ValidationError

from .planning import ErrorTask, ScoreTable, Task, digest


MARKDOWN = MarkdownIt("commonmark")
ERROR_MARKDOWN = MarkdownIt("commonmark").enable("table")
ERROR_RUBRIC = "МИНУС ОШИБКА"
HEADER_PREFIX = re.compile(r"^\d+[.)]\s+")
WIKILINK = re.compile(r"!\[\[([^\]\n]+)\]\]")
CHECKBOX = re.compile(r"^\[([ xX])\]\s+(.+)$")
FIELD = re.compile(r"^\*\*(Пояснение|Викторина):\*\*\s*(.*)$", re.DOTALL)


def paragraphs(tokens):
    for index, token in enumerate(tokens):
        if token.type == "paragraph_open" and token.level == 0:
            yield tokens[index + 1]


def attachment_path(source):
    try:
        parts = urlsplit(source)
    except ValueError:
        raise ValueError("Некорректная ссылка на изображение.") from None
    path = unquote(parts.path).replace("\\", "/")
    if parts.scheme or parts.netloc or parts.query or parts.fragment or path.startswith("/") or not path:
        raise ValueError("Вложение должно ссылаться на локальный файл Obsidian.")
    return path


def heading_identity(title):
    return HEADER_PREFIX.sub("", title).strip()


def extract_task(title, tokens, attachments, repeated_title):
    fields = {}
    options = []
    checked = []
    images = []
    fences = [token for token in tokens if token.type == "fence" and token.level == 0]
    for token in tokens:
        if token.type == "inline" and token.level == 3:
            match = CHECKBOX.fullmatch(token.content.strip())
            if match:
                if match[1].lower() == "x":
                    checked.append(len(options))
                options.append(match[2].strip())
    for token in paragraphs(tokens):
        match = FIELD.fullmatch(token.content.strip())
        if match:
            if match[1] in fields:
                raise ValueError(f"Поле «{match[1]}» указано несколько раз.")
            fields[match[1]] = match[2].strip()
        for child in token.children or ():
            if child.type == "image":
                images.append(attachment_path(child.attrGet("src")))
            elif child.type == "text":
                images.extend(attachment_path(ref.split("|", 1)[0].strip()) for ref in WIKILINK.findall(child.content))
    if len(fences) + len(images) > 1:
        raise ValueError("Укажите один блок кода или одно изображение.")
    if len(checked) != 1:
        raise ValueError("Отметьте ровно один правильный ответ.")
    if "Пояснение" not in fields:
        raise ValueError("Добавьте поле «Пояснение».")
    code = None
    if fences:
        code = {"source": fences[0].content, "language": fences[0].info.strip()}
    image = None
    if images:
        image = attachments.get(images[0])
        if image is None:
            raise ValueError(f"Вложение «{images[0]}» не передано.")
    warning = bool(re.search(r"[`*_\[\]<>~]", fields["Пояснение"]))
    task = Task(
        external_id=digest(heading_identity(title)),
        title=title, question=fields.get("Викторина", title), options=options,
        correct_index=checked[0], explanation=fields["Пояснение"], code=code, image=image,
    )
    if repeated_title:
        identity = task.model_dump(exclude={"external_id"})
        identity.pop("preamble", None)
        identity["title"] = heading_identity(title)
        if "Викторина" not in fields:
            identity["question"] = identity["title"]
        # The client supplies temporary digests before upload. The note link is stable.
        identity["image"] = images[0] if images else None
        task.external_id = digest(identity)
    return task, warning


def extract_error_task(title, tokens, lines, start, end):
    fences = [token for token in tokens if token.type == "fence" and token.level == 0]
    if len(fences) != 1:
        raise ValueError("Добавьте один блок кода.")
    fence = fences[0]
    tables = {}
    for index, token in enumerate(tokens):
        if token.type != "table_open" or token.level != 0:
            continue
        rows = []
        for cell in tokens[index + 1:]:
            if cell.type == "table_close":
                break
            if cell.type == "tr_open":
                row = []
            elif cell.type == "inline":
                row.append(cell.content)
            elif cell.type == "tr_close":
                rows.append(row)
        tables[token.map[0]] = (token.map[1], ScoreTable(rows=rows))

    blocks = []
    text = []

    def add_text():
        body = "\n".join(text).strip()
        if not blocks:
            first_line, _, rest = body.partition("\n")
            if first_line.strip().strip("*_").upper() == ERROR_RUBRIC:
                body = rest.strip()
        if body:
            blocks.append(body)
        text.clear()

    while start < end:
        if start in tables:
            add_text()
            start, table = tables[start]
            blocks.append(table)
        elif start == fence.map[0]:
            add_text()
            start = fence.map[1]
        else:
            text.append(lines[start])
            start += 1
    add_text()
    if not blocks:
        raise ValueError("Добавьте условие задачи.")
    return ErrorTask(
        external_id=digest(["minus-error", heading_identity(title)]),
        title=title, blocks=[ERROR_RUBRIC, title, *blocks],
        code={"source": fence.content, "language": fence.info.strip() or "python"},
    )


def parse_error_section(markdown):
    tokens = ERROR_MARKDOWN.parse(markdown)
    lines = markdown.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    headings = [
        index for index, token in enumerate(tokens)
        if token.type == "heading_open" and token.level == 0 and token.tag in {"h1", "h2", "h3"}
    ]
    tasks, errors, seen = [], [], set()
    in_rubric = False
    number = 0
    for start, end in zip(headings, headings[1:] + [len(tokens)]):
        title = tokens[start + 1].content.strip()
        if tokens[start].tag != "h3":
            in_rubric = tokens[start].tag == "h2" and title.upper() == ERROR_RUBRIC
            continue
        if not in_rubric:
            continue
        number += 1
        try:
            last_line = tokens[end].map[0] if end < len(tokens) else len(lines)
            task = extract_error_task(title, tokens[start + 3:end], lines, tokens[start].map[1], last_line)
            if task.external_id in seen:
                raise ValueError("Заголовки задач должны различаться.")
            seen.add(task.external_id)
            tasks.append(task)
        except ValidationError as exc:
            errors.extend({"task": number, "field": ".".join(map(str, error["loc"])),
                           "message": "Проверьте значение поля." if error["type"] != "value_error" else str(error["ctx"]["error"])}
                          for error in exc.errors())
        except ValueError as exc:
            errors.append({"task": number, "field": "task", "message": str(exc)})
    if not number:
        errors.append({"task": None, "field": "markdown", "message": "Добавьте раздел «## Минус ошибка» и задачи с заголовками ###."})
    return tasks, errors, []


def parse_note(markdown, attachments, *, minus_error=False):
    lines = markdown.splitlines(keepends=True)
    metadata = {}
    if lines and lines[0].strip() == "---":
        end = next((i for i, line in enumerate(lines[1:], 1) if line.strip() in {"---", "..."}), None)
        if end is None:
            raise ValueError("В YAML отсутствует закрывающий разделитель.")
        try:
            raw = yaml.safe_load("".join(lines[1:end])) or {}
        except yaml.YAMLError:
            raise ValueError("Некорректный YAML в начале заметки.") from None
        if not isinstance(raw, dict) or not isinstance(raw.get("telegram", {}), dict):
            raise ValueError("Настройки telegram должны быть объектом YAML.")
        metadata = {key: raw["telegram"][key] for key in (
            "channel", "timezone", "date", "start", "interval", "quiz_delay", "theme"
        ) if key in raw.get("telegram", {})}
        lines = lines[end + 1:]
    markdown = "".join(lines)
    if minus_error:
        return (metadata, *parse_error_section(markdown))
    tokens = MARKDOWN.parse(markdown)
    headings = [
        index for index, token in enumerate(tokens)
        if token.type == "heading_open" and token.tag == "h2" and token.level == 0
    ]
    titles = [tokens[start + 1].content.strip() for start in headings]
    occurrences = Counter(map(heading_identity, titles))
    tasks, errors, warnings = [], [], []
    seen = set()
    for number, (start, end, title) in enumerate(zip(headings, headings[1:] + [len(tokens)], titles), 1):
        try:
            task, warning = extract_task(title, tokens[start + 3:end], attachments, occurrences[heading_identity(title)] > 1)
            if task.external_id in seen:
                raise ValueError("Это задание полностью совпадает с предыдущим.")
            seen.add(task.external_id)
            tasks.append(task)
            if warning:
                warnings.append({"task": number, "field": "explanation", "message": "Разметка пояснения передаётся как обычный текст."})
        except ValidationError as exc:
            errors.extend({"task": number, "field": ".".join(map(str, error["loc"])) or "quiz",
                           "message": "Проверьте значение поля." if error["type"] != "value_error" else str(error["ctx"]["error"])}
                          for error in exc.errors())
        except ValueError as exc:
            errors.append({"task": number, "field": "task", "message": str(exc)})
    if not headings:
        errors.append({"task": None, "field": "markdown", "message": "Добавьте задания с заголовками ##."})
    return metadata, tasks, errors, warnings
