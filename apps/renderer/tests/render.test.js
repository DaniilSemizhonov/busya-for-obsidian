import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { chromium } from 'playwright'
import { render, RenderError } from '../src/render.js'

test('Рендерит кириллицу и HTML как текст, возвращает PNG и использует кеш', async t => {
  const cache = await mkdtemp(join(tmpdir(), 'quiz-render-'))
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  t.after(async () => {
    await browser.close()
    await rm(cache, { recursive: true, force: true })
  })
  const input = { code: 'print("Привет <script>alert(1)</script>")\n', language: 'py' }
  const first = await render(browser, input, cache)
  const second = await render(browser, input, cache)
  assert.equal(first.width, 960)
  assert.ok(first.height > 150)
  assert.ok(first.bytes > 1000)
  assert.match(first.sha256, /^[0-9a-f]{64}$/)
  assert.equal(first.sha256, second.sha256)
  assert.equal((await readdir(cache)).length, 1)
  const light = await render(browser, { ...input, theme: 'light' }, cache)
  assert.notEqual(first.sha256, light.sha256)
  const minusError = await render(browser, { ...input, theme: 'minus-error', title: 'task-2' }, cache)
  assert.equal(minusError.theme, 'minus-error')
  assert.notEqual(first.sha256, minusError.sha256)
  await assert.rejects(render(browser, { ...input, language: 'несуществующий' }, cache), RenderError)
})

test('Высота картинок Школково зависит от длины кода', async t => {
  const cache = await mkdtemp(join(tmpdir(), 'quiz-render-'))
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  t.after(async () => {
    await browser.close()
    await rm(cache, { recursive: true, force: true })
  })

  const input = { code: 'print("Привет")', language: 'python' }
  const example = { ...input, code: 'for i in range(2, 8, 2):\n    print(i)', title: 'Задание 1' }
  const gradient = await render(browser, { ...example, theme: 'shkolkovo-gradient' }, cache)
  const stripes = await render(browser, { ...example, theme: 'shkolkovo-stripes' }, cache)
  for (const result of [gradient, stripes]) {
    assert.equal(result.width, 960)
    assert.ok(result.height < 400)
  }
  assert.notEqual(gradient.sha256, stripes.sha256)

  const code = Array(36).fill(input.code).join('\n')
  const tall = await render(browser, { ...input, code, theme: 'shkolkovo-stripes' }, cache)
  assert.equal(tall.width, stripes.width)
  assert.ok(tall.height > stripes.height)

  const page = await browser.newPage()
  for (const result of [stripes, tall]) {
    const hasWhitePixel = await page.evaluate(async source => {
      const image = new Image()
      image.src = source
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = 1
      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 1 - image.height)
      const pixels = context.getImageData(0, 0, image.width, 1).data
      return pixels.some((red, index) =>
        index % 4 === 0 && red === 255 && pixels[index + 1] === 255 && pixels[index + 2] === 255)
    }, `data:image/png;base64,${result.png.toString('base64')}`)
    assert.equal(hasWhitePixel, false, `Белые пиксели в нижней строке PNG высотой ${result.height}px`)
  }
})
