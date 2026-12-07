// Crops Golden Residence's sixteen architect sheets to the building (client
// feedback §5.6.1): writes their entries, group `gr-sheets`, into
// scripts/images/sources.json, which `npm run images` then encodes.
//
//   node scripts/plans/crops.mjs
//
// THE CROPS ARE FROZEN once sources.json is committed, and this is not run
// again: the apartments' outlines are in the cropped sheets' pixels, so a new
// crop would move every sheet from under its outlines. New drawings (the
// architect's PDFs) would mean new crops, new images and new outlines.
//
// It also writes what the rectangles and the quality were judged by, to
// scripts/.preview/plans/:
// - crops.jpg: the sixteen crops, А1–А8 then Б1–Б8;
// - quality-a5.png, quality-b5.png: apartment 502's printed areas at 1:1, from
//   the PNG and from WebP at each of QUALITIES.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { applyFit, fitOf, fromNorm, invertFit, SHEETS } from './lib.mjs'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const SOURCES = path.join(repoRoot, 'scripts', 'images', 'sources.json')
const PREVIEW = path.join(repoRoot, 'scripts', '.preview', 'plans')

// Each block's rectangle, on the 1200-wide grid of its 5th floor's sheet. It
// keeps the building and its dimension lines, with about 10 to spare around
// them, and leaves out the beige band on the left and the beige panel on the
// right (the title, the apartment table, the key plan). Read by hand off А5
// and Б5, but for the foot: on floor 1 the terraces push the lower dimension
// lines down to 829, where the 5th floor's end at 774.
// The podium's thin contour runs on into the neighbouring block, so it leaves
// through that side, as it does on the sheet.
export const CROP = {
  А: { left: 108, top: 30, right: 968, bottom: 839 },
  Б: { left: 103, top: 30, right: 963, bottom: 839 },
}

// The lowest of QUALITIES whose digits match the PNG's by eye on both blocks:
// under 90, block А's small print, soft in the drawing itself, breaks up.
const QUALITIES = [74, 82, 90]
const QUALITY = 90

/** A block's crop on one of its floors' sheets, in that sheet's pixels. */
export function cropOf(key, { width, height }) {
  const [block] = key
  const carry = (point) => fromNorm(applyFit(invertFit(point, fitOf(`${block}-5`)), fitOf(key)), width)
  const within = (v, max) => Math.min(Math.max(Math.round(v), 0), max)
  const [x0, y0] = carry([CROP[block].left, CROP[block].top])
  const [x1, y1] = carry([CROP[block].right, CROP[block].bottom])
  const left = within(x0, width)
  const top = within(y0, height)
  return { left, top, width: within(x1, width) - left, height: within(y1, height) - top }
}

async function entryOf(key) {
  const src = SHEETS[key]
  const crop = cropOf(key, await sharp(path.join(repoRoot, src)).metadata())
  const id = `gr-sheet-${key.replace('А-', 'a').replace('Б-', 'b')}`
  return { id, group: 'gr-sheets', src, crop, widths: [], quality: { webp: QUALITY, avif: QUALITY } }
}

const cropped = ({ src, crop }) => sharp(path.join(repoRoot, src)).extract(crop).removeAlpha()

// The crops on a dark ground, so that each one's edge shows.
async function writeCrops(entries) {
  const [columns, width, height, gap] = [4, 900, 850, 12]
  const tiles = await Promise.all(entries.map(async (entry, i) => ({
    input: await cropped(entry).resize({ width, height, fit: 'inside' }).png().toBuffer(),
    left: gap + (i % columns) * (width + gap),
    top: gap + Math.floor(i / columns) * (height + gap),
  })))
  const rows = Math.ceil(entries.length / columns)
  await sharp({ create: { width: gap + columns * (width + gap), height: gap + rows * (height + gap), channels: 3, background: '#17140f' } })
    .composite(tiles)
    .jpeg({ quality: 88 })
    .toFile(path.join(PREVIEW, 'crops.jpg'))
}

// The middle of each area printed in apartment 502, in the whole sheet's
// pixels: the living room, two bedrooms, the bathroom, the WC, the terrace.
const PRINTED = {
  'А-5': [[809, 256], [810, 382], [810, 476], [670, 401], [678, 537], [901, 275]],
  'Б-5': [[1208, 310], [1208, 462], [1208, 575], [1378, 486], [1367, 649], [1097, 332]],
}

// A row for the PNG and one for each quality, a column for each printed area.
async function writeQuality(entry, printed) {
  const [label, width, height, gap] = [56, 112, 48, 6]
  const png = await cropped(entry).png().toBuffer()
  const rows = [['PNG', png]]
  for (const quality of QUALITIES) rows.push([`q ${quality}`, await sharp(png).webp({ quality }).toBuffer()])
  const pieces = []
  for (const [r, [name, image]] of rows.entries()) {
    const top = r * (height + gap)
    pieces.push({ input: Buffer.from(`<svg width="${label}" height="${height}"><text x="6" y="30" font-family="Arial" font-size="16">${name}</text></svg>`), left: 0, top })
    for (const [c, [x, y]] of printed.entries()) {
      const window = { left: x - entry.crop.left - width / 2, top: y - entry.crop.top - height / 2, width, height }
      pieces.push({ input: await sharp(image).extract(window).png().toBuffer(), left: label + c * (width + gap), top })
    }
  }
  await sharp({ create: { width: label + printed.length * (width + gap) - gap, height: rows.length * (height + gap) - gap, channels: 3, background: '#fff' } })
    .composite(pieces)
    .png()
    .toFile(path.join(PREVIEW, `${entry.id.replace('gr-sheet', 'quality')}.png`))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const keys = Object.keys(SHEETS)
  const entries = await Promise.all(keys.map(entryOf))
  const others = JSON.parse(fs.readFileSync(SOURCES, 'utf8')).filter(({ group }) => group !== 'gr-sheets')
  fs.writeFileSync(SOURCES, JSON.stringify([...others, ...entries], null, 2) + '\n')
  for (const { id, crop } of entries) console.log(`crops: ${id} ${crop.width} × ${crop.height} at ${crop.left}, ${crop.top}`)
  fs.mkdirSync(PREVIEW, { recursive: true })
  await writeCrops(entries)
  for (const [key, printed] of Object.entries(PRINTED)) await writeQuality(entries[keys.indexOf(key)], printed)
  console.log(`crops: previews in ${path.relative(repoRoot, PREVIEW)}`)
}
