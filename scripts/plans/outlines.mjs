// Puts every Golden Residence apartment on its own floor's architect sheet:
// its outline along its walls, and its number's badge over the number printed
// for it in the corridor (client feedback §5.6.2). Многофамилна's too, on its
// typical floor's drawing.
//
// A badge has two places (badgeFit, planGeometry.js): `badge` as a floor
// opens, clear of the others, and `zoomed` from 1.5 times that scale: the
// middle of its printed number. 02's and 03's numbers are printed one under
// the other: zoomed in, their badges are as near them as they can be and stay
// 1.2 px apart. golden-residence.sheets.test.js has every number covered.
//
//   node scripts/plans/outlines.mjs               every floor
//   node scripts/plans/outlines.mjs --floor А-5   the same, but draws one check sheet
//   node scripts/plans/outlines.mjs --mn          the same, but draws Многофамилна's
//   node scripts/plans/outlines.mjs --fit А-1     finds a sheet's fit first (fits.json)
//
// A block is traced once, on its 5th floor's sheet: template-a.json and
// template-b.json are in that sheet's pixels, and keep its width and fit. So a
// new drawing of any floor needs a new fit and a new run, never a new trace.
// An outline runs along the middle of the apartment's walls, and around the
// terraces only it leads to, along the middle of their parapets. Floor 1 has
// no terraces, though its sheets print them: its outlines end at the façade.
// For each floor:
// 1. The template goes over the grid and the two floors' fits (lib.mjs) to the
//    floor's sheet. A fit in fits.json, found by --fit on the sheet's own
//    walls, comes before the landing's in transforms.json.
// 2. Each edge moves to the middle of its wall, up to 8 px (snap). A longer
//    move is flagged, not made. An edge with no wall, a railing, stays.
// 3. overrides.json has the last word: an apartment's outline or badge where
//    that floor's drawing differs, in its sheet's pixels.
// Многофамилна's outlines are traced in mnogofamilna.floors.json itself, on
// block А's drawing, and only step 2 is done to them. Its block Б is block А's
// mirror image, and its outlines are written as that.
//
// It writes, in src/data/maps/:
// - golden-residence.sheets.json: the sixteen floors, in their cropped sheets'
//   pixels (the crops are in scripts/images/sources.json);
// - golden-residence.a5.json: А-5 alone, for the 404;
// - mnogofamilna.floors.json: its outlines, on their walls.
// And what they are judged by, in scripts/.preview/plans/:
// - check-А-1.jpg to check-Б-8.jpg and check-mn.jpg, over the encoded drawings;
// - check-all.jpg: the seventeen, each as it opens on the site;
// - snap-report.txt: how far each edge was from its wall.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import sharp from 'sharp'
import { applyFit, fitOf, fitSearch, fromNorm, invertFit, loadInk, median, mirrored, SHEETS, snap, toNorm } from './lib.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '..', '..')
const MAPS = path.join(repoRoot, 'src', 'data', 'maps')
const PREVIEW = path.join(repoRoot, 'scripts', '.preview', 'plans')
const read = (...file) => JSON.parse(fs.readFileSync(path.join(...file), 'utf8'))

const TEMPLATES = { А: read(here, 'template-a.json'), Б: read(here, 'template-b.json') }
const OVERRIDES = read(here, 'overrides.json')
const FITS = read(here, 'fits.json')
const SOURCES = read(repoRoot, 'scripts', 'images', 'sources.json')

// Многофамилна's drawing is in colour. Its walls are black or the darkest
// grey, under 62; its floors and the blue of its windows are darker than 125,
// but not than that.
const MN = { id: 'mn-plan-drawing', map: path.join(MAPS, 'mnogofamilna.floors.json'), wallsBelow: 62 }

const inOrder = (units) => Object.entries(units).sort(([a], [b]) => a.localeCompare(b))
const tenths = (point) => point.map((v) => Math.round(v * 10) / 10)
const encoded = (id, width) => path.join(repoRoot, 'public', 'img', `${id}-${width}.webp`)

// A template's point, on its block's grid.
const onGrid = (template) => (point) => invertFit(toNorm(point, template.width), template.fit)

async function findFit(key) {
  const template = TEMPLATES[key[0]]
  const polygons = Object.values(template.units).map(({ polygon }) => polygon.map(onGrid(template)))
  FITS[key] = fitSearch(polygons, await loadInk(SHEETS[key]))
  const rows = Object.entries(FITS).sort(([a], [b]) => a.localeCompare(b)).map(([floor, fit]) => `  ${JSON.stringify(floor)}: ${JSON.stringify(fit)}`)
  fs.writeFileSync(path.join(here, 'fits.json'), `{\n${rows.join(',\n')}\n}\n`)
  console.log(`outlines: ${key} fits at ${JSON.stringify(FITS[key])}`)
}

/** A floor's entry in golden-residence.sheets.json, its check sheet and its edges. */
async function placeFloor(key) {
  const [block, floor] = key.split('-')
  const template = TEMPLATES[block]
  const ink = await loadInk(SHEETS[key])
  const { id: image, crop } = SOURCES.find(({ src }) => src === SHEETS[key])
  const carry = (point) => fromNorm(applyFit(onGrid(template)(point), FITS[key] ?? fitOf(key)), ink.width)
  const cropped = ([x, y]) => tenths([x - crop.left, y - crop.top])

  const units = {}
  const edges = []
  for (const [suffix, { polygon, badge, zoomed }] of inOrder(template.units)) {
    const own = OVERRIDES[key]?.[suffix] ?? {}
    const snapped = snap(own.polygon ?? polygon.map(carry), ink)
    edges.push(...snapped.lines.map((line) => ({ ...line, suffix, byHand: Boolean(own.polygon) })))
    units[suffix] = {
      polygons: [(own.polygon ?? snapped.polygon).map(cropped)],
      badge: cropped(own.badge ?? carry(badge)),
      zoomed: cropped(own.zoomed ?? carry(zoomed)),
    }
  }

  const { width, height } = crop
  return {
    key,
    edges,
    entry: { image, width, height, digitPx: +(template.digitPx * ink.width / template.width).toFixed(2), units },
    check: {
      title: `Блок ${block} · Етаж ${floor}`,
      picture: encoded(image, width),
      width,
      height,
      apartments: inOrder(units).map(([suffix, { polygons, badge }]) => ({ name: `${floor}${suffix}`, polygon: polygons[0], badge })),
    },
  }
}

/** Многофамилна's map with block А's outlines on their walls and block Б's their
 * mirror image, its check sheet (block А's) and its edges. */
async function placeMn() {
  const maps = read(MN.map)
  const [{ imageWidth, shapes }, blockB] = maps
  const ink = await loadInk(SOURCES.find(({ id }) => id === MN.id).src, MN.wallsBelow)
  const toDrawing = (point) => point.map((v) => v * ink.width / imageWidth)
  const toMap = (point) => tenths(point.map((v) => v * imageWidth / ink.width))

  const edges = []
  for (const shape of shapes) {
    const { polygon, lines } = snap(shape.polygons[0].map(toDrawing), ink)
    shape.polygons = [polygon.map(toMap)]
    edges.push(...lines.map((line) => ({ ...line, suffix: shape.unitSuffix })))
  }
  blockB.shapes = shapes.map((shape) => mirrored(shape, imageWidth))
  return {
    key: 'mn',
    edges,
    maps,
    check: {
      title: 'Многофамилна · блок А, типов етаж (2–9)',
      picture: encoded(MN.id, ink.width),
      width: ink.width,
      height: ink.height,
      apartments: shapes.map(({ unitSuffix, polygons, badge }) => ({
        name: `А${Number(unitSuffix)}`, polygon: polygons[0].map(toDrawing), badge: toDrawing(badge),
      })),
    },
  }
}

// One floor's entry as text, an apartment a line.
function textOf({ units, ...sheet }, pad) {
  const rows = inOrder(units).map(([suffix, unit]) => `${pad}    "${suffix}": ${JSON.stringify(unit)}`)
  return `{\n${pad}  ${JSON.stringify(sheet).slice(1, -1)},\n${pad}  "units": {\n${rows.join(',\n')}\n${pad}  }\n${pad}}`
}

function summaryOf({ key, edges }) {
  const px = (lines, of) => `${(lines.length ? of(lines.map(({ off }) => Math.abs(off))) : 0).toFixed(1)} px`
  const max = (values) => Math.max(...values)
  const walls = edges.filter(({ off }) => off !== null)
  const flagged = walls.filter((line) => line.flagged)
  const byHand = walls.filter((line) => line.byHand && !line.flagged)
  const applied = walls.filter((line) => !line.byHand && !line.flagged)
  return `${key}: ${edges.length} edges, median ${px(walls, median)}, max applied ${px(applied, max)}, ${edges.length - walls.length} no wall, ${flagged.length} flagged`
    + (edges.some((line) => line.byHand) ? `; by hand, at most ${px(byHand, max)} off` : '')
}

function reportOf(floors) {
  const rowOf = ({ suffix, vertical, at, spans, off, flagged, byHand }) => [
    `  ${suffix}`,
    `${vertical ? 'x' : 'y'} ${at.toFixed(1)}`.padEnd(8),
    `along ${vertical ? 'y' : 'x'} ${spans.map((span) => span.map(Math.round).join('–')).join(', ')}`.padEnd(32),
    off === null ? 'no wall' : `${off < 0 ? '−' : '+'}${Math.abs(off).toFixed(1)}`,
    ...(flagged ? ['FLAGGED'] : []),
    ...(byHand ? ['by hand'] : []),
  ].join('  ')
  return [
    'How far each edge was from the middle of its wall, in the whole drawing’s pixels, before it was moved there.',
    'An edge that a terrace breaks in two counts once. „By hand“: from overrides.json, not moved.',
    '',
    ...floors.map(summaryOf),
    ...floors.flatMap(({ key, edges }) => ['', key, ...edges.map(rowOf)]),
    '',
  ].join('\n')
}

// On a 1440 × 900 screen a floor opens with its whole drawing in about this
// room, and a badge is this large, with 14 px digits (Tasks 8 and 9).
const ROOM = { width: 960, height: 800 }
const BADGE = { width: 46, height: 28 }

// A drawing `to` px wide, with its outlines, 3 px, and its badges, as large on
// it as when the floor opens. On a check sheet the badges are open, with the
// number on a tab, so that the label printed under each can be read: the tab
// is at the top, or at the foot where another badge is right above.
async function draw({ title, picture, width, height, apartments }, { to, open }) {
  const k = to / width
  const px = k / Math.min(ROOM.width / width, ROOM.height / height)
  const [w, h] = [BADGE.width * px, BADGE.height * px]
  const band = open ? 84 : 34
  const at = ([x, y]) => [x * k, band + y * k]
  // Neighbours by number are 150° apart.
  const colour = (i) => `hsl(${(i * 150) % 360},90%,38%)`
  const text = (x, y, size, fill, words, anchor = 'middle') => `<text x="${x}" y="${y}" font-family="Arial" font-size="${size}" font-weight="700" text-anchor="${anchor}" fill="${fill}">${words}</text>`
  const pill = (x, y, wide, high, paint) => `<rect x="${x - wide / 2}" y="${y - high / 2}" width="${wide}" height="${high}" rx="${high / 2}" ${paint}/>`
  const each = (svgOf) => apartments.map(({ name, polygon, badge }, i) => svgOf({ name, polygon, at: at(badge), fill: colour(i) })).join('')

  const tabOf = ([x, y]) => (apartments.map(({ badge }) => at(badge))
    .some(([otherX, otherY]) => Math.abs(otherX - x) < w / 2 && otherY < y && y - otherY < h * 1.1) ? y + h / 2 : y - h / 2)

  const outlines = each(({ polygon, fill }) => `<polygon points="${polygon.map((point) => at(point).join()).join(' ')}" fill="${fill}" fill-opacity=".12" stroke="${fill}" stroke-width="3"/>`)
  const badges = open
    ? each(({ at: [x, y], fill }) => pill(x, y, w, h, `fill="none" stroke="${fill}" stroke-width="4"`))
      + each(({ name, at: [x, y], fill }) => pill(x, tabOf([x, y]), 66, 30, `fill="${fill}"`) + text(x, tabOf([x, y]) + 9, 25, '#fff', name))
    : each(({ name, at: [x, y], fill }) => pill(x, y, w, h, `fill="${fill}"`) + text(x, y + 5 * px, 14 * px, '#fff', name))
  const heading = open
    ? text(24, 58, 46, '#17140f', title, 'start')
      + text(to - 24, 54, 25, '#5c564b', 'Цветната линия е контурът на апартамента. Овалът е мястото на номера му, голям колкото при отваряне на етажа.', 'end')
    : text(8, 24, 19, '#17140f', title, 'start')

  const size = { width: to, height: band + Math.round(height * k) }
  return sharp({ create: { ...size, channels: 3, background: '#fff' } })
    .composite([
      { input: await sharp(picture).resize({ width: to, height: size.height - band, fit: 'fill' }).png().toBuffer(), left: 0, top: band },
      { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}">${heading}${outlines}${badges}</svg>`), left: 0, top: 0 },
    ])
    .jpeg({ quality: 90, chromaSubsampling: '4:4:4' })
    .toBuffer()
}

// The seventeen, four across: А1–А8, Б1–Б8, Многофамилна.
async function drawAll(checks) {
  const [columns, wide, gap] = [4, 850, 16]
  const tiles = await Promise.all(checks.map((check) => draw(check, { to: wide, open: false })))
  const high = Math.max(...(await Promise.all(tiles.map((tile) => sharp(tile).metadata()))).map(({ height }) => height))
  return sharp({ create: { width: gap + columns * (wide + gap), height: gap + Math.ceil(tiles.length / columns) * (high + gap), channels: 3, background: '#8a867d' } })
    .composite(tiles.map((input, i) => ({ input, left: gap + (i % columns) * (wide + gap), top: gap + Math.floor(i / columns) * (high + gap) })))
    .jpeg({ quality: 88 })
    .toBuffer()
}

const { values: options } = parseArgs({ options: { floor: { type: 'string' }, mn: { type: 'boolean' }, fit: { type: 'string' } } })
for (const key of [options.floor, options.fit]) {
  if (key && !SHEETS[key]) throw new Error(`no floor ${key}; the floors are ${Object.keys(SHEETS).join(', ')} (Cyrillic А and Б)`)
}
if (options.fit) await findFit(options.fit)

const floors = await Promise.all(Object.keys(SHEETS).map(placeFloor))
const mn = await placeMn()
fs.writeFileSync(path.join(MAPS, 'golden-residence.sheets.json'), `{\n${floors.map(({ key, entry }) => `  "${key}": ${textOf(entry, '  ')}`).join(',\n')}\n}\n`)
fs.writeFileSync(path.join(MAPS, 'golden-residence.a5.json'), `${textOf(floors.find(({ key }) => key === 'А-5').entry, '')}\n`)
fs.writeFileSync(MN.map, `${JSON.stringify(mn.maps, null, 2)}\n`)

const all = [...floors, mn]
fs.mkdirSync(PREVIEW, { recursive: true })
fs.writeFileSync(path.join(PREVIEW, 'snap-report.txt'), reportOf(all))
const one = options.mn ? 'mn' : options.floor ?? options.fit
for (const floor of all.filter(({ key }) => !one || key === one)) {
  fs.writeFileSync(path.join(PREVIEW, `check-${floor.key}.jpg`), await draw(floor.check, { to: 2900, open: true }))
  console.log(summaryOf(floor))
}
if (!one) fs.writeFileSync(path.join(PREVIEW, 'check-all.jpg'), await drawAll(all.map(({ check }) => check)))
console.log(`outlines: check sheets and snap-report.txt in ${path.relative(repoRoot, PREVIEW)}`)
