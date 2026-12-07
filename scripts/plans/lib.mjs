// What the plan scripts share: Golden Residence's sixteen architect sheets, the
// grid that compares them, and their ink (client feedback §5.6).
//
// The sheets are exports of one layout at two resolutions, each cut a few
// pixels differently. A point goes from one floor to another in two steps:
// - normalized: × 1200 / the sheet's width, so every sheet is 1200 wide;
// - fitted: transforms.json has each floor's scale and shift against its
//   block's floor 2, as the Golden Residence landing measured them (a copy of
//   `transforms` in its src/data/explorer/floors.json, with its keys, „А5“).
//   The floors it leaves out need none.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '..', '..')
const TRANSFORMS = JSON.parse(fs.readFileSync(path.join(here, 'transforms.json'), 'utf8'))
const GRID = 1200
const IDENTITY = { s: 1, tx: 0, ty: 0 }

// Each floor's sheet, by its floor key, as a path in the repo. А1 lies at the
// folder's root. Б1 does not: the file of its name there is a 118-byte stub.
const DIR = 'src/assets/продажби/project 2'
export const SHEETS = {
  'А-1': `${DIR}/architecture-a-floor-1.png`,
  'А-2': `${DIR}/architectures-a/architecture-a-floor-2.png`,
  'А-3': `${DIR}/architectures-a/architecture-a-floor-3.png`,
  'А-4': `${DIR}/architectures-a/architecture-a-floor-4.png`,
  'А-5': `${DIR}/architectures-a/architecture-a-floor-5.png`,
  'А-6': `${DIR}/architectures-a/architecture-a-floor-6.png`,
  'А-7': `${DIR}/architectures-a/architecture-a-floor-7.png`,
  'А-8': `${DIR}/architectures-a/architecture-a-floor-8.png`,
  'Б-1': `${DIR}/architectures-b/architecture-b-floor-1.png`,
  'Б-2': `${DIR}/architectures-b/architecture-b-floor-2.png`,
  'Б-3': `${DIR}/architectures-b/architecture-b-floor-3.png`,
  'Б-4': `${DIR}/architectures-b/architecture-b-floor-4.png`,
  'Б-5': `${DIR}/architectures-b/architecture-b-floor-5.png`,
  'Б-6': `${DIR}/architectures-b/architecture-b-floor-6.png`,
  'Б-7': `${DIR}/architectures-b/architecture-b-floor-7.png`,
  'Б-8': `${DIR}/architectures-b/architecture-b-floor-8.png`,
}

/** A point of a sheet `sheetW` px wide, on the 1200-wide grid. */
export const toNorm = ([x, y], sheetW) => [x * GRID / sheetW, y * GRID / sheetW]

/** A point of the 1200-wide grid, in the pixels of a sheet `sheetW` px wide. */
export const fromNorm = ([X, Y], sheetW) => [X * sheetW / GRID, Y * sheetW / GRID]

/** A floor's fit by its floor key („А-5“); undefined where it needs none. */
export const fitOf = (key) => TRANSFORMS[key.replace('-', '')]

/** From the block's floor 2 to the fit's floor, on the grid. */
export const applyFit = ([X, Y], { s, tx, ty } = IDENTITY) => [s * X + tx, s * Y + ty]

/** From the fit's floor back to the block's floor 2, on the grid. */
export const invertFit = ([X, Y], { s, tx, ty } = IDENTITY) => [(X - tx) / s, (Y - ty) / s]

/**
 * A drawing's ink, see-through parts on white: `dark(x, y)` is whether the
 * pixel nearest to the point has an RGB mean under 125. Nothing is dark past
 * the edges. `file` is a path in the repo, or an absolute one.
 */
export async function loadInk(file) {
  const { data, info } = await sharp(fs.readFileSync(path.resolve(repoRoot, file)))
    .flatten({ background: '#fff' })
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  const dark = (x, y) => {
    const col = Math.round(x)
    const row = Math.round(y)
    if (col < 0 || row < 0 || col >= width || row >= height) return false
    const i = (row * width + col) * channels
    return (data[i] + data[i + 1] + data[i + 2]) / 3 < 125
  }
  return { width, height, dark }
}
