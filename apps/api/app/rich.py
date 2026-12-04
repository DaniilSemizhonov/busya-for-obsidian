from telethon import types


def content_blocks(task):
    blocks = []
    for block in task.blocks:
        if isinstance(block, str):
            blocks.extend(types.PageBlockParagraph(types.TextPlain(text)) for text in block.split("\n\n") if text)
        else:
            rows = [
                types.PageTableRow([
                    types.PageTableCell(text=types.TextPlain(cell), header=(index == 0))
                    for cell in row
                ])
                for index, row in enumerate(block.rows)
            ]
            blocks.append(types.PageBlockTable(types.TextEmpty(), rows, bordered=True))
    return blocks


def input_rich_message(task, photo, *, caption_above=False):
    image = types.PageBlockPhoto(photo.id, types.PageCaption(types.TextEmpty(), types.TextEmpty()))
    blocks = content_blocks(task)
    if caption_above:
        blocks.append(image)
    else:
        blocks.insert(0, image)
    return types.InputRichMessage(blocks=blocks, photos=[photo], noautolink=True)


def plain_text(text):
    if isinstance(text, types.TextPlain):
        return text.text
    if text is None or isinstance(text, types.TextEmpty):
        return ""
    return None


def rich_summary(message):
    return "\n\n".join(
        text for block in message.blocks
        if isinstance(block, types.PageBlockParagraph) and (text := plain_text(block.text))
    )


def block_content(block):
    if isinstance(block, types.PageBlockParagraph):
        return ("paragraph", plain_text(block.text))
    if isinstance(block, types.PageBlockTable):
        return ("table", [
            [(plain_text(cell.text), bool(cell.header)) for cell in row.cells]
            for row in block.rows
        ])
    return None


def matches_rich(task, message, *, caption_above=False):
    if message is None or not message.blocks:
        return False
    if caption_above:
        *blocks, photo = message.blocks
    else:
        photo, *blocks = message.blocks
    return (
        isinstance(photo, types.PageBlockPhoto)
        and any(item.id == photo.photo_id for item in message.photos)
        and list(map(block_content, blocks)) == list(map(block_content, content_blocks(task)))
    )
