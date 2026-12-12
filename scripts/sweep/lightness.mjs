// The lightness sweep (client feedback 2026-12, §5.8): every section of every
// route, screenshotted in real Chrome, with its mean CIE L*.
//
//   node scripts/sweep/lightness.mjs [--route <path>]… [--width 390|1440]… [--theme light|dark]
//
// It serves build/client itself (scripts/smoke/static-server.mjs, on a free
// port) and opens each route with empty storage (the theme set by --theme, the
// intro seen). It scrolls each box into view (header.hdr, main's sections and
// footer; on a route that opens a dialog, only that dialog, .ps or .up:
// boxes.mjs), waits for its images, screenshots it and prints
//   lightness: <route> <width> <selector> L* <n>
// In the light theme it exits 1 when a box averages under L* 55, unless the
// box is inside [data-lightness="exempt"]. An option without its value exits 1
// too, before anything runs. Chrome is as the smoke run finds it.
import puppeteer from 'puppeteer-core'
import { THEME_KEY } from '../../src/utils/theme.js'
import { MUST_BE_V2 } from '../routes.mjs'
import { createStaticServer } from '../smoke/static-server.mjs'
import { boxesFor } from './boxes.mjs'
import { meanLstar } from './lstar.mjs'
import { isSettled, MAX_SHOTS } from './settled.mjs'

const MIN_LSTAR = 55
const VIEWPORTS = { 390: { width: 390, height: 844, isMobile: true, hasTouch: true }, 1440: { width: 1440, height: 900 } }

// The values given for --name, in order; one left out would run everything.
const all = (name) => process.argv.flatMap((arg, i, args) => {
  if (arg !== `--${name}`) return []
  const value = args[i + 1]
  if (!value || value.startsWith('--')) {
    console.error(`lightness: --${name} needs a value`)
    process.exit(1)
  }
  return [value]
})
const routes = all('route').length
  ? all('route')
  : [...MUST_BE_V2, '/projects/golden-residence/block-a?floor=5', '/projects/golden-residence/block-a?floor=5&unit=А%20502']
const widths = all('width').length ? all('width').map(Number) : [390, 1440]
const theme = all('theme')[0] ?? 'light'

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  if (process.platform === 'win32') return 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  if (process.platform === 'darwin') return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  return 'google-chrome'
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Runs in the page, where the browser's globals are: tags the boxes and
// describes each (tag, id, main class, and whether it is exempt).
/* global document, getComputedStyle, window, createImageBitmap, Image */
function tagBoxes(selector) {
  const seen = new Set()
  const out = []
  document.querySelectorAll(selector).forEach((el) => {
    if (seen.has(el)) return
    seen.add(el)
    const box = el.getBoundingClientRect()
    if (box.width < 2 || box.height < 2 || getComputedStyle(el).display === 'none') return
    el.setAttribute('data-sweep', String(out.length))
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : ''
    out.push({
      n: out.length,
      label: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${cls ? `.${cls}` : ''}`,
      exempt: Boolean(el.closest('[data-lightness="exempt"]')),
    })
  })
  return out
}

// Scrolls through a box in steps, so what reveals on the way has, then waits
// for its images.
async function prepare(page, n) {
  await page.evaluate(async (index) => {
    const el = document.querySelector(`[data-sweep="${index}"]`)
    const top = el.getBoundingClientRect().top + window.scrollY
    const height = el.getBoundingClientRect().height
    for (let y = top - window.innerHeight * 0.5; y < top + height; y += window.innerHeight * 0.6) {
      window.scrollTo(0, Math.max(0, y))
      await new Promise((resolve) => setTimeout(resolve, 80))
    }
    window.scrollTo(0, Math.max(0, top))
    const images = [...el.querySelectorAll('img')]
    images.forEach((img) => { if (img.loading === 'lazy') img.loading = 'eager' })
    const within = (promise, what) => Promise.race([
      promise,
      new Promise((resolve, reject) => setTimeout(() => reject(new Error(`${what} did not load in 15 s`)), 15000)),
    ])
    const loaded = (img) => (img.complete ? Promise.resolve() : new Promise((resolve) => { img.addEventListener('load', resolve, { once: true }); img.addEventListener('error', resolve, { once: true }) }))
    await Promise.all(images.map((img) => within(loaded(img), `img ${img.currentSrc || img.src}`)))
    await Promise.all(images.map((img) => img.decode?.().catch(() => {})))
    // SVG <image>s (the floor plans' drawings) have no .complete: probe each
    // href, then, for a drawing that loaded, wait for the data-loaded that
    // lets its CSS fade it in. One that errors is accepted as it is.
    const svgImages = [...el.querySelectorAll('svg image')]
    await Promise.all(svgImages.map(async (node) => {
      const href = node.getAttribute('href') ?? node.getAttribute('xlink:href')
      if (!href) return
      const ok = await within(new Promise((resolve) => { const probe = new Image(); probe.onload = () => resolve(true); probe.onerror = () => resolve(false); probe.src = href }), `svg image ${href}`)
      if (ok && node.classList.contains('drawing')) {
        await within(new Promise((resolve) => { const tick = () => (node.hasAttribute('data-loaded') ? resolve() : setTimeout(tick, 50)); tick() }), `drawing ${href} (data-loaded)`)
      }
    }))
    // CSS transitions and Web Animations that finish (an endless one never
    // would). GSAP's inline-style tweens are caught by the repeated shots
    // (main(), below).
    const idle = Date.now() + 5000
    while (document.getAnimations().some((a) => a.effect?.getComputedTiming().endTime !== Infinity && a.playState === 'running') && Date.now() < idle) await new Promise((resolve) => setTimeout(resolve, 100))
    await new Promise((resolve) => setTimeout(resolve, 500))
  }, n)
}

// The PNG's pixels, decoded by Chrome on a blank page and shrunk to at most
// 96 px wide: the mean of a shrunk picture is the mean of the picture.
async function pixelsOf(decoder, png) {
  const data = await decoder.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
    const scale = Math.min(1, 96 / bitmap.width)
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.drawImage(bitmap, 0, 0, w, h)
    return Array.from(ctx.getImageData(0, 0, w, h).data)
  }, png.toString('base64'))
  return Uint8Array.from(data)
}

async function main() {
  const server = createStaticServer()
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve) })
  const origin = `http://127.0.0.1:${server.address().port}`
  // With motion, whatever the machine's own setting, as the smoke run.
  const browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ['--no-first-run', '--no-default-browser-check', '--force-prefers-no-reduced-motion', '--hide-scrollbars'] })
  const failures = []
  let measured = 0
  try {
    const decoder = await browser.newPage()
    for (const route of routes) {
      for (const width of widths) {
        const page = await browser.newPage()
        try {
          await page.setViewport(VIEWPORTS[width] ?? { width, height: 900 })
          await page.evaluateOnNewDocument((key, t) => {
            try {
              if (t === 'dark') localStorage.setItem(key, t)
              sessionStorage.setItem('ksm-intro', '1')
            } catch { /* storage blocked */ }
          }, THEME_KEY, theme)
          await page.goto(origin + route, { waitUntil: 'networkidle2', timeout: 60000 })
          await delay(1500)
          const boxes = await page.evaluate(tagBoxes, boxesFor(route))
          // The fixed header would sit on top of every box under it.
          await page.addStyleTag({ content: '[data-sweep-hide-header] header.hdr { visibility: hidden !important }' })
          for (const box of boxes) {
            const isHeader = box.label.startsWith('header')
            await page.evaluate((hide) => { document.documentElement.toggleAttribute('data-sweep-hide-header', hide) }, !isHeader)
            try {
              await prepare(page, box.n)
              const el = await page.$(`[data-sweep="${box.n}"]`)
              const readings = []
              while (!isSettled(readings) && readings.length < MAX_SHOTS) {
                // A fixed box (the dialogs) is shot as the screen shows it: an
              // element shot of one is laid out against the whole page.
              const fixed = await el.evaluate((node) => getComputedStyle(node).position === 'fixed')
              const png = Buffer.from(fixed
                ? await page.screenshot({ type: 'png', clip: await el.evaluate((node) => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height } }), captureBeyondViewport: false })
                : await el.screenshot({ type: 'png' }))
                readings.push(meanLstar(await pixelsOf(decoder, png)))
              }
              if (!isSettled(readings)) throw new Error(`never settled, readings ${readings.map((r) => r.toFixed(1)).join(', ')}`)
              const l = readings[readings.length - 1]
              measured += 1
              const dark = l < MIN_LSTAR
              const note = dark ? (box.exempt ? ' (exempt)' : ' DARK') : ''
              console.log(`lightness: ${route} ${width} ${box.label} L* ${l.toFixed(1)}${note}`)
              if (dark && !box.exempt && theme === 'light') failures.push(`${route} ${width} ${box.label} L* ${l.toFixed(1)}`)
            } catch (error) {
              failures.push(`${route} ${width} ${box.label}: ${error.message}`)
              console.log(`lightness: ${route} ${width} ${box.label} ERROR ${error.message}`)
            }
          }
        } catch (error) {
          failures.push(`${route} ${width}: ${error.message}`)
          console.log(`lightness: ${route} ${width} ERROR ${error.message}`)
        } finally {
          await page.close()
        }
      }
    }
  } finally {
    await browser.close()
    server.close()
  }
  console.log(`lightness: ${measured} boxes measured, ${failures.length} under L* ${MIN_LSTAR} or failed (${theme} theme)`)
  if (failures.length) {
    console.log(`lightness: FAIL\n${failures.map((f) => `  ${f}`).join('\n')}`)
    return 1
  }
  console.log('lightness: ok')
  return 0
}

process.exitCode = await main()
