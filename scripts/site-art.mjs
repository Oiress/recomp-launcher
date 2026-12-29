// Las imágenes de la página web: las carátulas, los fondos y los logos de los juegos (los del catálogo), las capturas del
// launcher y sus iconos, en los anchos en que se enseñan y en WebP. La usa scripts/site.mjs.
//
// Las de los juegos no están en el repositorio: se bajan una vez, se reducen y van solo en lo que se publica. Lo hecho se
// guarda en dist/.site/arte, y GitHub Actions lo conserva de una vez a otra: así la web no vuelve a pedir nada a
// recomplauncher.com mientras el catálogo no cambie.
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

/** Si cambia cómo se hacen, se sube: lo guardado de antes deja de valer. */
const RECIPE = 5
const COVER = [220, 330, 440, 600]
const HERO = [960, 1440, 1920]
const LOGO = [400, 800]
const SHOT = [320, 760, 1240, 1860, 2480]

const sha1 = (s) => createHash('sha1').update(s).digest('hex').slice(0, 16)

/** Lo guardado que ha hecho falta esta vez: lo demás se puede tirar (`prune`). */
const used = new Set()

async function pool(items, size, fn) {
  const todo = [...items]
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (todo.length) await fn(todo.shift())
    })
  )
}

/** Baja una imagen (dos intentos) o la coge de lo guardado. */
async function original(url, cache) {
  const file = join(cache, 'originales', sha1(url))
  used.add(file)
  if (existsSync(file)) return readFile(file)
  let last
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30_000) })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const data = Buffer.from(await r.arrayBuffer())
      await sharp(data).metadata()
      await writeFile(`${file}.tmp`, data)
      await rename(`${file}.tmp`, file)
      return data
    } catch (err) {
      last = err
    }
  }
  throw last
}

/** Las que se están haciendo: dos juegos pueden compartir una imagen. */
const making = new Map()

/**
 * Hace una imagen (o la coge de lo guardado) y la deja en la web. `make` escribe sus ficheros en la carpeta que le dan
 * y devuelve lo que hay que saber de ella.
 */
async function made(key, cache, out, name, make) {
  const dir = join(cache, 'hechas', sha1(`${RECIPE} ${key}`))
  const info = join(dir, 'info.json')
  used.add(dir)
  if (!existsSync(info)) {
    if (!making.has(dir)) {
      const work = async () => {
        await rm(dir, { recursive: true, force: true })
        await mkdir(dir, { recursive: true })
        await writeFile(info, JSON.stringify(await make(dir)))
      }
      making.set(dir, work())
    }
    await making.get(dir)
  }
  const data = JSON.parse(await readFile(info, 'utf8'))
  for (const f of await readdir(dir)) if (f !== 'info.json') await copyFile(join(dir, f), join(out, `${name}${f}`))
  return data
}

/** Guarda una imagen en los anchos que no la agrandan. */
async function widths(image, list, dir, webp) {
  const { data, info } = await image.toBuffer({ resolveWithObject: true })
  const sizes = list.filter((w) => w < info.width)
  // La mayor: la medida propia si no llega a la siguiente de la lista.
  sizes.push(Math.min(info.width, list[list.length - 1]))
  const all = [...new Set(sizes)].sort((a, b) => a - b)
  let last
  for (const w of all) last = await sharp(data).resize({ width: w }).webp({ effort: 5, ...webp }).toFile(join(dir, `-${w}.webp`))
  return { widths: all, w: last.width, h: last.height }
}

function hsl(r, g, b) {
  const [x, y, z] = [r / 255, g / 255, b / 255]
  const max = Math.max(x, y, z)
  const min = Math.min(x, y, z)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const h = max === x ? (y - z) / d + (y < z ? 6 : 0) : max === y ? (z - x) / d + 2 : (x - y) / d + 4
  return [h * 60, l > 0.5 ? d / (2 - max - min) : d / (max + min), l]
}

/** El color de un juego, sacado de su carátula con la misma cuenta que el launcher (extractAccent, en lib/art.ts). */
export async function accentOf(image) {
  const { data, info } = await sharp(image).resize(32, 32, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const buckets = new Map()
  for (let i = 0; i < data.length; i += info.channels) {
    const [h, s, l] = hsl(data[i], data[i + 1], data[i + 2])
    if (s < 0.28 || l < 0.18 || l > 0.85) continue
    const key = Math.round(h / 20)
    const w = s * (1 - Math.abs(l - 0.55))
    const b = buckets.get(key) ?? { w: 0, s: 0, h: 0 }
    buckets.set(key, { w: b.w + w, s: b.s + s * w, h: b.h + h * w })
  }
  const best = [...buckets.values()].sort((a, b) => b.w - a.w)[0]
  if (!best || best.w < 0.5) return null
  return `hsl(${Math.round(best.h / best.w)} ${Math.round(Math.min(0.95, Math.max(0.6, best.s / best.w)) * 100)}% 64%)`
}

const veil = (w, h) =>
  Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="a" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0b0c1a" stop-opacity=".94"/><stop offset=".55" stop-color="#0b0c1a" stop-opacity=".3"/><stop offset="1" stop-color="#0b0c1a" stop-opacity=".62"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#a)"/></svg>`
  )

/** Lo que se ve al compartir la página de un juego: su fondo, su logo y el nombre del launcher. */
async function shareCard(hero, logo, wordmark, file) {
  const layers = [{ input: veil(1200, 630) }]
  const mark = await sharp(wordmark).resize({ height: 44 }).toBuffer()
  layers.push({ input: mark, left: 60, top: 52 })
  if (logo) {
    const l = await sharp(logo).trim().resize({ width: 620, height: 260, fit: 'inside' }).png().toBuffer({ resolveWithObject: true })
    layers.push({ input: l.data, left: 60, top: 630 - 60 - l.info.height })
  }
  await sharp(hero).resize(1200, 630, { fit: 'cover' }).composite(layers).jpeg({ quality: 80, mozjpeg: true }).toFile(file)
}

/** Las de los juegos, en <out>/arte. De los que no se pueda, nada: su carátula lleva el nombre, como en el launcher. */
export async function gameArt(games, { out, cache, wordmark, log = console.log }) {
  await mkdir(join(cache, 'originales'), { recursive: true })
  await mkdir(join(out, 'arte'), { recursive: true })
  const result = {}
  const failed = []
  let total = 0
  const get = async (id, url) => {
    if (!url) return undefined
    total++
    try {
      return await original(url, cache)
    } catch (err) {
      failed.push(`${id}: ${url} (${err.message})`)
      return undefined
    }
  }
  await pool(games, 6, async (g) => {
    const art = (result[g.id] = {})
    const name = (kind) => `${g.id}-${kind}`
    const dir = join(out, 'arte')
    const [cover, hero, logo] = await Promise.all([get(g.id, g.art.cover), get(g.id, g.art.hero), get(g.id, g.art.logo)])
    if (cover) {
      const { accent, ...img } = await made(`portada ${g.art.cover}`, cache, dir, name('portada'), async (d) => ({
        // La carátula se enseña siempre en 3:4.
        ...(await widths(sharp(cover).resize({ width: 600, height: 800, fit: 'cover', withoutEnlargement: true }), COVER, d, { quality: 78 })),
        accent: await accentOf(cover)
      }))
      art.cover = { src: `arte/${name('portada')}`, ...img }
      if (accent) art.accent = accent
    }
    if (hero) {
      const img = await made(`fondo ${g.art.hero}`, cache, dir, name('fondo'), (d) =>
        widths(sharp(hero).resize({ width: 1920, height: 1080, fit: 'inside', withoutEnlargement: true }), HERO, d, { quality: 72 })
      )
      art.hero = { src: `arte/${name('fondo')}`, ...img }
      await made(`compartir ${g.art.hero} ${g.art.logo}`, cache, dir, name('compartir'), async (d) => {
        await shareCard(hero, logo, wordmark, join(d, '.jpg'))
        return {}
      })
      art.og = `arte/${name('compartir')}.jpg`
    }
    if (logo) {
      const img = await made(`logo ${g.art.logo}`, cache, dir, name('logo'), async (d) => {
        const trimmed = await sharp(logo).trim().png().toBuffer()
        return widths(sharp(trimmed).resize({ width: 800, height: 420, fit: 'inside', withoutEnlargement: true }).png(), LOGO, d, { quality: 82, alphaQuality: 90 })
      })
      art.logo = { src: `arte/${name('logo')}`, ...img }
    }
    if (g.art.accent) art.accent = g.art.accent
  })
  for (const f of failed) log(`  sin imagen · ${f}`)
  // Si falla más de un tercio, el servidor no contesta: mejor la web de antes que una sin carátulas.
  if (failed.length > total / 3) throw new Error(`No se han podido bajar ${failed.length} de ${total} imágenes.`)
  return result
}

/**
 * La luz de una captura: ella misma, diminuta y desenfocada, con un margen transparente donde se apaga (en home.css,
 * .visor__luz). Desenfocarla en la página, a su tamaño, se nota en un equipo sin buena gráfica.
 */
async function light(data, file) {
  const none = { r: 0, g: 0, b: 0, alpha: 0 }
  const small = await sharp(data)
    .resize(120, 75, { fit: 'cover' })
    .modulate({ brightness: 1.35, saturation: 1.6 })
    .ensureAlpha()
    .extend({ top: 40, bottom: 40, left: 40, right: 40, background: none })
    .png()
    .toBuffer()
  await sharp(small).blur(13).webp({ quality: 90, alphaQuality: 90, effort: 6 }).toFile(file)
}

/** Las capturas del launcher (src/site/capturas), en <out>/capturas, cada una con su luz. */
export async function shots(from, { out, cache }) {
  await mkdir(join(out, 'capturas'), { recursive: true })
  const result = {}
  const files = (await readdir(from)).filter((f) => f.endsWith('.webp'))
  await pool(files, 4, async (f) => {
    const name = f.replace(/\.webp$/, '')
    const data = await readFile(join(from, f))
    const img = await made(`captura ${createHash('sha1').update(data).digest('hex')}`, cache, join(out, 'capturas'), name, async (d) => {
      await light(data, join(d, '-luz.webp'))
      return widths(sharp(data), SHOT, d, { quality: 80 })
    })
    result[name] = { src: `capturas/${name}`, ...img }
  })
  return result
}

/** Quita de lo guardado lo que ya no usa ninguna página: carátulas que han cambiado y juegos que ya no están. */
export async function prune(cache) {
  for (const kind of ['originales', 'hechas']) {
    const dir = join(cache, kind)
    for (const f of existsSync(dir) ? await readdir(dir) : []) if (!used.has(join(dir, f))) await rm(join(dir, f), { recursive: true, force: true })
  }
}

/** El icono de la pestaña y el del móvil, y la imagen que se ve al compartir la portada. */
export async function icons({ icon, share, out }) {
  await sharp(icon).resize(64, 64).png().toFile(join(out, 'icono.png'))
  await sharp(icon).resize(180, 180).flatten({ background: '#0b0c1a' }).png().toFile(join(out, 'icono-180.png'))
  await sharp(share).resize(1200, 630, { fit: 'cover', position: 'top' }).jpeg({ quality: 82, mozjpeg: true }).toFile(join(out, 'compartir.jpg'))
}
