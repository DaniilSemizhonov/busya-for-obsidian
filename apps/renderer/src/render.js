import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { mkdir, readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import hljs from 'highlight.js'

const require = createRequire(import.meta.url)
const directory = new URL('../themes/', import.meta.url)
const sha256 = data => createHash('sha256').update(data).digest('hex')

function loadBackground(filename) {
  if (typeof filename !== 'string' || !/^[a-z][a-z0-9-]*\.jpg$/.test(filename)) {
    throw new Error('Фон темы должен ссылаться на JPG в каталоге themes.')
  }
  const image = readFileSync(new URL(filename, directory))
  return { url: `data:image/jpeg;base64,${image.toString('base64')}`, sha256: sha256(image) }
}

const themes = Object.fromEntries(readdirSync(directory)
  .filter(name => /^[a-z][a-z0-9-]*\.json$/.test(name))
  .map(name => {
    const data = JSON.parse(readFileSync(new URL(name, directory), 'utf8'))
    const css = readFileSync(require.resolve(`highlight.js/styles/${data.highlight}.css`), 'utf8')
    const stylesheet = data.stylesheet ? readFileSync(new URL(data.stylesheet, directory), 'utf8') : ''
    const backgroundImage = data.background_image === undefined ? undefined : loadBackground(data.background_image)
    return [name.slice(0, -5), { ...data, css, stylesheet, backgroundImage }]
  }))

const languages = new Set(['text', 'plain', 'plaintext', ...hljs.listLanguages()])
for (const name of [...languages]) {
  for (const alias of hljs.getLanguage(name)?.aliases ?? []) languages.add(alias)
}

export const supportedLanguages = [...languages].sort()
const fontFaces = ['latin', 'cyrillic'].map(subset => {
  const source = readFileSync(require.resolve(
    `@fontsource/jetbrains-mono/files/jetbrains-mono-${subset}-400-normal.woff2`
  )).toString('base64')
  const range = subset === 'cyrillic' ? 'U+0400-052F,U+2116' : 'U+0000-00FF,U+2000-206F,U+2190-21FF'
  return `@font-face { font-family: Quiz Mono; src: url(data:font/woff2;base64,${source}) format('woff2'); unicode-range: ${range}; }`
}).join('\n')
const fonts = {
  mono: '"Quiz Mono", "DejaVu Sans Mono", "Menlo", monospace',
  system: 'monospace',
}
const defaults = {
  theme: 'sand', title: '', font: 'mono', font_size: 24,
  padding: 34, width: 960, radius: 24, background: null, window: true,
}
const escape = text => text.replace(/[&<>"']/g, symbol => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[symbol])

export class RenderError extends Error {}

function integer(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max
}

function settings(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new RenderError('Ожидается объект с кодом.')
  const theme = Object.hasOwn(input, 'theme') ? input.theme : defaults.theme
  if (typeof theme !== 'string' || !Object.hasOwn(themes, theme)) {
    throw new RenderError('Тема оформления не поддерживается.')
  }
  const layout = { ...defaults, ...themes[theme].layout }
  for (const name of Object.keys(defaults)) {
    if (Object.hasOwn(input, name)) layout[name] = input[name]
  }
  const { code, language } = input
  if (typeof code !== 'string' || !code.trim() || code.length > 16000 || code.split('\n').length > 100) {
    throw new RenderError('Допускается непустой код до 16 000 символов и 100 строк.')
  }
  if (typeof language !== 'string' || !languages.has(language.toLowerCase())) {
    throw new RenderError('Язык подсветки не поддерживается.')
  }
  if (typeof layout.font !== 'string' || !Object.hasOwn(fonts, layout.font)
    || typeof layout.title !== 'string' || layout.title.length > 120
    || !integer(layout.width, 420, 1600) || !integer(layout.font_size, 14, 32)
    || !integer(layout.padding, 12, 160) || !integer(layout.radius, 0, 40)
    || (layout.background !== null && (typeof layout.background !== 'string' || !/^#[0-9a-f]{6}$/i.test(layout.background)))
    || typeof layout.window !== 'boolean') {
    throw new RenderError('Проверьте параметры оформления.')
  }
  if (!Object.hasOwn(input, 'padding') && themes[theme].layout?.padding) {
    layout.padding = Math.round(layout.width * themes[theme].layout.padding / defaults.width)
  }
  if (layout.padding * 2 + 150 > layout.width) {
    throw new RenderError('Уменьшите отступы или увеличьте ширину изображения.')
  }
  return { ...layout, code, language: language.toLowerCase() }
}

function pageMarkup(options, theme) {
  const { code, language, title, window, width, font_size, padding, radius, background, font } = options
  const backgroundImage = background === null && theme.backgroundImage
    ? `--theme-background-image: url("${theme.backgroundImage.url}");`
    : ''
  const highlighted = hljs.getLanguage(language)
    ? hljs.highlight(code, { language, ignoreIllegals: true }).value
    : escape(code)
  const header = ['sand', 'coral', 'minus-error', 'shkolkovo-gradient', 'shkolkovo-stripes'].includes(options.theme)
    ? `<header><div class="window-dots"><span></span><span></span><span></span></div>${escape(title || language)}</header>`
    : `<header>● ● ● &nbsp; ${escape(title || language)}</header>`
  return `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data:">
<style>
${fontFaces}
${theme.css}
* { box-sizing: border-box; }
body { margin: 0; }
main {
  ${backgroundImage}
  width: ${width}px;
  /* Fill the whole pixel area captured by Playwright. */
  height: calc-size(auto, round(up, size, 1px));
  padding: ${padding}px;
  background: ${background ?? theme.background};
}
article { background: ${theme.panel}; color: ${theme.foreground}; border-radius: ${radius}px; overflow: hidden; }
header { color: ${theme.muted}; padding: 18px 24px 0; font: 600 16px sans-serif; overflow-wrap: anywhere; }
pre { padding: 24px; margin: 0; font: ${font_size}px/1.42 ${fonts[font]}; white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 4; }
code { font: inherit; }
${theme.stylesheet}
</style>
<main><article>
${window ? header : ''}
<pre><code>${highlighted}</code></pre>
</article></main>
</html>`
}

async function trimCache(directory) {
  const entries = (await readdir(directory)).filter(name => /^[a-f0-9]{64}\.png$/.test(name))
  const files = await Promise.all(entries.map(async name => {
    const path = join(directory, name)
    return { path, ...(await stat(path)) }
  }))
  files.sort((a, b) => b.mtimeMs - a.mtimeMs)
  let bytes = 0
  for (const file of files) {
    bytes += file.size
    if (bytes > 128 * 1024 * 1024) await unlink(file.path)
  }
}

export async function render(browser, input, cacheDirectory) {
  const options = settings(input)
  const theme = themes[options.theme]
  const cacheKey = sha256(JSON.stringify({
    version: '4', browser: browser.version(), options, theme: { ...theme, backgroundImage: theme.backgroundImage?.sha256 },
  }))
  const directory = resolve(cacheDirectory)
  await mkdir(directory, { recursive: true, mode: 0o700 })
  const cached = join(directory, `${cacheKey}.png`)
  let png = await readFile(cached).catch(error => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  if (!png) {
    const context = await browser.newContext({
      javaScriptEnabled: false, serviceWorkers: 'block', deviceScaleFactor: 1,
      viewport: { width: options.width, height: 800 },
    })
    try {
      await context.route('**/*', route => route.abort())
      const page = await context.newPage()
      page.setDefaultTimeout(8000)
      await page.setContent(pageMarkup(options, theme))
      const canvas = page.locator('main')
      const bounds = await canvas.boundingBox()
      if (!bounds || bounds.height > 5000 || bounds.width * bounds.height > 8_000_000) {
        throw new RenderError('Изображение слишком высокое. Сократите код или уменьшите шрифт.')
      }
      png = await canvas.screenshot({ type: 'png', animations: 'disabled' })
    } finally {
      await context.close()
    }
    const temporary = cached + '.tmp'
    await writeFile(temporary, png, { mode: 0o600 })
    await rename(temporary, cached)
    await trimCache(directory)
  }
  return {
    png, width: png.readUInt32BE(16), height: png.readUInt32BE(20),
    bytes: png.length, sha256: sha256(png), theme: options.theme,
  }
}
