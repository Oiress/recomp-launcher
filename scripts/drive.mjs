// Conduce la app en marcha para pruebas: se conecta por CDP a la ventana de
// Electron arrancada con `npm run dev:debug` y ejecuta órdenes en secuencia.
//
//   node scripts/drive.mjs ss captura.png
//   node scripts/drive.mjs click ".dock__btn[data-label=Descubrir]" wait 800 ss descubrir.png
//   node scripts/drive.mjs eval "document.title"
//
// Órdenes: ss <fichero>, click <selector>, click-text <texto>, press <tecla>,
// type <texto>, wait <ms>, waitfor <selector>, eval <js>, text [selector], size <ancho>x<alto>
import { chromium } from 'playwright-core'

const PORT = process.env.RL_DEBUG_PORT || '9222'
const args = process.argv.slice(2)

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`)
const pages = browser.contexts().flatMap((c) => c.pages())
const page = pages.find((p) => !p.url().startsWith('devtools://'))
if (!page) {
  console.error('No encuentro la ventana de la app. ¿Está arrancada con npm run dev:debug?')
  process.exit(1)
}

const commands = {
  async ss(file) {
    await page.screenshot({ path: file })
    console.log('captura:', file)
  },
  async click(sel) {
    const r = await page.evaluate((s) => {
      const el = document.querySelector(s)
      if (!el) return 'NO ENCONTRADO'
      el.click()
      return 'OK'
    }, sel)
    console.log('click', sel, '->', r)
  },
  async 'click-text'(text) {
    const r = await page.evaluate((t) => {
      const els = [...document.querySelectorAll('button, a, [role="button"], [role="tab"]')]
      const el = els.find((e) => e.textContent?.trim() === t) ?? els.find((e) => e.textContent?.includes(t))
      if (!el) return 'NO ENCONTRADO'
      el.click()
      return 'OK'
    }, text)
    console.log('click-text', JSON.stringify(text), '->', r)
  },
  async press(key) {
    await page.keyboard.press(key)
  },
  async type(text) {
    await page.keyboard.type(text, { delay: 20 })
  },
  async wait(ms) {
    await new Promise((r) => setTimeout(r, Number(ms) || 500))
  },
  async waitfor(sel) {
    await page.waitForSelector(sel, { timeout: 15000 })
  },
  async eval(expr) {
    console.log(JSON.stringify(await page.evaluate(expr), null, 1))
  },
  async text(sel) {
    console.log(await page.evaluate((s) => (s ? document.querySelector(s) : document.body)?.innerText ?? '(nada)', sel === '-' ? null : sel))
  },
  async size(wh) {
    const [w, h] = wh.split('x').map(Number)
    await page.setViewportSize({ width: w, height: h })
  }
}

const ARITY = { ss: 1, click: 1, 'click-text': 1, press: 1, type: 1, wait: 1, waitfor: 1, eval: 1, text: 1, size: 1 }

for (let i = 0; i < args.length; ) {
  const cmd = args[i++]
  const fn = commands[cmd]
  if (!fn) {
    console.error('Orden desconocida:', cmd)
    process.exit(2)
  }
  const params = args.slice(i, i + ARITY[cmd])
  i += ARITY[cmd]
  try {
    await fn(...params)
  } catch (err) {
    console.error(`Error en ${cmd}:`, err.message)
  }
}
process.exit(0)
