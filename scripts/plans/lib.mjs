// What the plan scripts share: Golden Residence's sixteen architect sheets, the
// grid that compares them, their ink, and the walls in it (client feedback
// §5.6).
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
 * pixel nearest to the point has an RGB mean under `below`. Nothing is dark
 * past the edges. `file` is a path in the repo, or an absolute one.
 */
export async function loadInk(file, below = 125) {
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
    return (data[i] + data[i + 1] + data[i + 2]) / 3 < below
  }
  return { width, height, dark }
}

// What counts as a wall, in a drawing's pixels: ink 6 to 20 thick that runs on
// for 6. Golden Residence's walls are 9 to 16 thick. The frames of its
// windows, its railings and its furniture are thinner lines, the strokes of
// its printed numbers shorter; a wall crossed is thicker.
const THINNEST = 6
const THICKEST = 20
const SHORTEST = 6
// Some walls have a lighter line or two along them.
const SEAM = 2
// How far from an edge its wall may be.
const REACH = 12
// The least of an edge's length that must be wall: some have more window.
const SHARE = 0.1
// The longest move to a wall that is made without a look.
const MOST = 8

/**
 * A floor's shape turned left to right on a plan `width` wide: its outline,
 * and both places of its badge.
 */
export function mirrored({ polygons, badge, zoomed, ...shape }, width) {
  const turn = ([x, y]) => [Math.round((width - x) * 10) / 10, y]
  return { ...shape, polygons: polygons.map((polygon) => polygon.map(turn)), badge: turn(badge), zoomed: turn(zoomed) }
}

export const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  const half = sorted.length / 2
  return (sorted[Math.ceil(half) - 1] + sorted[Math.floor(half)]) / 2
}

/**
 * A polygon's lines: its upright and level edges, those in line with each
 * other as one (a wall on both sides of a terrace). `at` is where the line
 * is, `spans` the stretches of it the edges take, `points` the polygon's
 * points on it.
 */
export function linesOf(polygon) {
  const lines = []
  for (const [i, a] of polygon.entries()) {
    const j = (i + 1) % polygon.length
    const b = polygon[j]
    const same = (p, q) => Math.abs(p - q) < 0.01
    const vertical = same(a[0], b[0])
    if (!vertical && !same(a[1], b[1])) continue
    const [across, along] = vertical ? [0, 1] : [1, 0]
    let line = lines.find((other) => other.vertical === vertical && same(other.at, a[across]))
    if (!line) {
      line = { vertical, at: a[across], spans: [], points: [] }
      lines.push(line)
    }
    line.spans.push([Math.min(a[along], b[along]), Math.max(a[along], b[along])])
    line.points.push(i, j)
  }
  return lines
}

// The middle of the wall nearest to `at` in one row or column of pixels; null
// where no ink within reach is as thick as a wall. Pixel p spans p to p + 1.
function nearestWall(isDark, at) {
  const last = Math.floor(at) + REACH + THICKEST
  let nearest = null
  let start = null
  let end = null
  for (let p = Math.floor(at) - REACH - THICKEST; p <= last + SEAM + 1; p += 1) {
    if (p <= last && isDark(p)) {
      start ??= p
      end = p
    } else if (start !== null && p - end > SEAM) {
      const thick = end + 1 - start
      const off = Math.abs(start + thick / 2 - at)
      if (thick >= THINNEST && thick <= THICKEST && off <= REACH && (nearest === null || off < Math.abs(nearest - at))) nearest = start + thick / 2
      start = null
    }
  }
  return nearest
}

/**
 * The middle of the wall a line (linesOf) runs along, or null where there is
 * none: a railing. From the mockups' snap.mjs, which went by the darkest
 * column, and so left walls that are mostly window for the window's frame.
 * This one measures the wall across at each pixel along the line (at every
 * `step`th), and takes the median.
 */
export function wallCentre(ink, { vertical, at, spans }, step = 1) {
  const centres = []
  let looked = 0
  for (const [from, to] of spans) {
    let stretch = []
    const close = () => {
      if (stretch.length * step >= SHORTEST) centres.push(...stretch)
      stretch = []
    }
    for (let along = Math.ceil(from); along < to; along += step) {
      looked += 1
      const centre = nearestWall(vertical ? (p) => ink.dark(p, along) : (p) => ink.dark(along, p), at)
      if (centre === null || Math.abs(centre - (stretch.at(-1) ?? centre)) > 1) close()
      if (centre !== null) stretch.push(centre)
    }
    close()
  }
  return centres.length > looked * SHARE ? median(centres) : null
}

/**
 * A polygon with each of its lines moved to the middle of its wall, and the
 * lines, each with how far `off` its wall it was (null where there is none).
 * A move over 8 px is flagged instead of made: that line, or that wall, is
 * the wrong one.
 */
export function snap(polygon, ink) {
  const moved = polygon.map((point) => [...point])
  const lines = linesOf(polygon).map((line) => {
    const centre = wallCentre(ink, line)
    const off = centre === null ? null : centre - line.at
    const flagged = off !== null && Math.abs(off) > MOST
    if (off !== null && !flagged) for (const i of line.points) moved[i][line.vertical ? 0 : 1] = centre
    return { ...line, off, flagged }
  })
  return { polygon: moved, lines }
}

/**
 * The fit that puts a block's outlines, polygons on the grid, on a sheet's
 * walls: the one whose lines have the least median distance to their walls
 * (then the least mean), a line without a wall counting as out of reach. It
 * looks over s 0.985 to 1.015 and tx, ty -24 to 24 in coarse steps, then
 * around the best in steps of 0.0005 and 0.5.
 */
export function fitSearch(polygons, ink) {
  const lines = polygons.flatMap(linesOf)
  const k = ink.width / GRID
  // The upright lines' distances hang on tx and the level ones' on ty; the
  // other shift only slides a line along its wall.
  const distances = (vertical, s, across, along) => lines.filter((line) => line.vertical === vertical).map((line) => {
    const at = (s * line.at + across) * k
    const spans = line.spans.map((span) => span.map((v) => (s * v + along) * k))
    const centre = wallCentre(ink, { vertical, at, spans }, 4)
    return centre === null ? REACH : Math.abs(centre - at)
  })
  const rank = (values) => [median(values), values.reduce((sum, v) => sum + v, 0) / values.length]
  const least = (candidates, rankOf) => candidates
    .map((candidate) => ({ candidate, rank: rankOf(candidate) }))
    .reduce((a, b) => (b.rank[0] - a.rank[0] || b.rank[1] - a.rank[1]) < 0 ? b : a).candidate
  const range = (middle, reach, step, min, max) => Array.from({ length: Math.round(2 * reach / step) + 1 }, (_, i) => +(middle - reach + i * step).toFixed(4))
    .filter((v) => v >= min && v <= max)

  let best = { s: 1, tx: 0, ty: 0 }
  for (const [reachS, stepS, reachT, stepT] of [[0.015, 0.003, 24, 3], [0.003, 0.0005, 3, 0.5]]) {
    const fits = range(best.s, reachS, stepS, 0.985, 1.015).map((s) => {
      let { tx, ty } = best
      for (let round = 0; round < 2; round += 1) {
        tx = least(range(best.tx, reachT, stepT, -24, 24), (t) => rank(distances(true, s, t, ty)))
        ty = least(range(best.ty, reachT, stepT, -24, 24), (t) => rank(distances(false, s, t, tx)))
      }
      return { s, tx, ty }
    })
    best = least(fits, ({ s, tx, ty }) => rank([...distances(true, s, tx, ty), ...distances(false, s, ty, tx)]))
  }
  return best
}
