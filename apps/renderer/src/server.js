import { createServer } from 'node:http'
import { chromium } from 'playwright'
import { render, RenderError, supportedLanguages } from './render.js'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  chromiumSandbox: process.env.CHROMIUM_SANDBOX === '1',
  args: ['--disable-background-networking'],
})
const port = Number(process.env.PORT || '3001')
const cacheDirectory = process.env.RENDERER_CACHE || './.data'
let active = false

function json(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
  response.end(JSON.stringify(payload))
}

const server = createServer({ requestTimeout: 10000, headersTimeout: 5000 }, async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    return json(response, browser.isConnected() ? 200 : 503, { status: browser.isConnected() ? 'ok' : 'offline' })
  }
  if (request.method === 'GET' && request.url === '/languages') {
    return json(response, 200, { languages: supportedLanguages })
  }
  if (request.method !== 'POST' || request.url !== '/render') {
    return json(response, 404, { detail: 'Метод не найден.' })
  }
  if (active) {
    request.resume()
    return json(response, 429, { detail: 'Рендерер занят.' })
  }
  active = true
  try {
    const chunks = []
    let length = 0
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      length += chunk.length
      if (length > 96 * 1024) {
        request.resume()
        return json(response, 413, { detail: 'Запрос слишком большой.' })
      }
      chunks.push(chunk)
    }
    const input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    const result = await render(browser, input, cacheDirectory)
    response.writeHead(200, {
      'Content-Type': 'image/png', 'Content-Length': result.bytes,
      'X-Image-Width': result.width, 'X-Image-Height': result.height,
      'X-Image-SHA256': result.sha256, 'X-Image-Theme': result.theme,
    })
    response.end(result.png)
  } catch (error) {
    if (error instanceof RenderError || error instanceof SyntaxError) {
      return json(response, 422, { detail: error instanceof RenderError ? error.message : 'Некорректный JSON.' })
    }
    console.error(JSON.stringify({ event: 'render_failed', type: error.name }))
    json(response, 503, { detail: 'Не удалось создать изображение.' })
  } finally {
    active = false
  }
})
browser.on('disconnected', () => {
  server.close()
  process.exitCode = 1
})
server.listen(port, process.env.RENDERER_HOST || '127.0.0.1')
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    browser.removeAllListeners('disconnected')
    server.close()
    await browser.close()
  })
}
