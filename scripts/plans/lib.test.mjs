// @vitest-environment node
// What the plan scripts share (lib.mjs), and how a block's crop is carried to
// each of its floors (crops.mjs): the client-feedback plan, Tasks 5 and 6.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { CROP, cropOf } from './crops.mjs'
import { applyFit, fitOf, fitSearch, fromNorm, invertFit, linesOf, loadInk, mirrored, SHEETS, snap, toNorm, wallCentre } from './lib.mjs'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const POINTS = [[0, 0], [652, 178], [1602.5, 1199], [2025, 1427]]

function expectNear(p, q) {
  expect(Math.abs(p[0] - q[0])).toBeLessThan(0.01)
  expect(Math.abs(p[1] - q[1])).toBeLessThan(0.01)
}

describe('the 1200-wide grid', () => {
  it('takes a sheet’s point at × 1200 / its width, and gives it back', () => {
    expect(toNorm([1013, 2026], 2026)).toEqual([600, 1200])
    expect(fromNorm([600, 1200], 2026)).toEqual([1013, 2026])
    for (const width of [2026, 2458]) {
      for (const p of POINTS) expectNear(fromNorm(toNorm(p, width), width), p)
    }
  })
})

describe('a floor’s fit', () => {
  it('scales, then shifts; invertFit undoes it', () => {
    expect(applyFit([100, 200], { s: 2, tx: 1, ty: -3 })).toEqual([201, 397])
    for (const fit of [fitOf('А-5'), fitOf('Б-1')]) {
      for (const p of POINTS) expectNear(invertFit(applyFit(p, fit), fit), p)
    }
  })

  // A missing fit is the identity, so a key that misses would pass in
  // silence: these two are the landing's own numbers.
  it('is found by the floor’s key, and is the identity where there is none', () => {
    expect(fitOf('А-5')).toEqual({ s: 1.001, tx: -1.25, ty: 0 })
    expect(fitOf('Б-1')).toEqual({ s: 1.004, tx: -3, ty: -1.5 })
    expect(fitOf('А-2')).toBeUndefined()
    expect(applyFit([652, 178], fitOf('А-2'))).toEqual([652, 178])
    expect(invertFit([652, 178], fitOf('А-2'))).toEqual([652, 178])
  })
})

// Многофамилна's block Б is block А's mirror image.
it('mirrored turns a shape left to right, its outline and both places of its badge, and leaves the one it was given', () => {
  const shape = { type: 'apartment', unitSuffix: '02', polygons: [[[10, 5], [40.3, 5], [40.3, 25]]], badge: [12.1, 6], zoomed: [20, 7.5] }
  const given = structuredClone(shape)
  expect(mirrored(shape, 100)).toEqual({ type: 'apartment', unitSuffix: '02', polygons: [[[90, 5], [59.7, 5], [59.7, 25]]], badge: [87.9, 6], zoomed: [80, 7.5] })
  expect(shape).toEqual(given)
})

describe('SHEETS', () => {
  // А1 lies apart from А2–А8, beside a 118-byte stub with Б1's name: each
  // must open as a drawing.
  it('names each floor’s own drawing, А-1 to Б-8', async () => {
    const keys = ['А', 'Б'].flatMap((block) => [1, 2, 3, 4, 5, 6, 7, 8].map((floor) => `${block}-${floor}`))
    expect(Object.keys(SHEETS)).toEqual(keys)
    for (const [key, file] of Object.entries(SHEETS)) {
      const [block, floor] = key.split('-')
      expect(path.basename(file)).toBe(`architecture-${block === 'А' ? 'a' : 'b'}-floor-${floor}.png`)
      const { format, width } = await sharp(path.join(repoRoot, file)).metadata()
      expect(format, key).toBe('png')
      expect(width, key).toBeGreaterThan(2000)
    }
  })
})

describe('loadInk', () => {
  let tmp
  let file
  let ink

  // Black, a see-through black, an RGB mean of 124, one of 125.
  beforeAll(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ksm-ink-'))
    file = path.join(tmp, 'ink.png')
    const px = Buffer.from([0, 0, 0, 255, 0, 0, 0, 0, 200, 100, 72, 255, 200, 100, 75, 255])
    await sharp(px, { raw: { width: 4, height: 1, channels: 4 } }).png().toFile(file)
    ink = await loadInk(file)
  })
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }))

  it('finds dark where the RGB mean is under 125, on white where the sheet is see-through', () => {
    expect([ink.width, ink.height]).toEqual([4, 1])
    expect([0, 1, 2, 3].map((x) => ink.dark(x, 0))).toEqual([true, false, true, false])
  })

  it('takes another mean for dark where it is given one', async () => {
    const black = await loadInk(file, 75)
    expect([0, 1, 2, 3].map((x) => black.dark(x, 0))).toEqual([true, false, false, false])
  })

  it('reads the nearest pixel, and nothing dark past the edges', () => {
    expect([ink.dark(0.4, 0.4), ink.dark(0.6, 0), ink.dark(1.6, 0)]).toEqual([true, false, true])
    expect([ink.dark(-1, 0), ink.dark(4, 0), ink.dark(0, -1), ink.dark(0, 1)]).toEqual([false, false, false, false])
  })

  // The wall between А502 and А501, and the corridor beside it.
  it('reads a sheet by its path in the repo', async () => {
    const a5 = await loadInk(SHEETS['А-5'])
    expect([a5.width, a5.height]).toEqual([2026, 1428])
    expect([a5.dark(700, 550), a5.dark(622, 600)]).toEqual([true, false])
  })
})

// A drawing of black boxes, each [left, top, right, bottom] in pixels.
function inkOf(width, height, boxes) {
  const px = new Uint8Array(width * height)
  for (const [left, top, right, bottom] of boxes) {
    for (let y = top; y < bottom; y += 1) px.fill(1, y * width + left, y * width + right)
  }
  return { width, height, dark: (x, y) => x >= 0 && y >= 0 && x < width && y < height && px[y * width + x] === 1 }
}

describe('linesOf', () => {
  // A room 100 × 80 with a terrace on its right: the wall on either side of
  // the terrace is one line.
  it('gives a polygon’s walls: the edges on one line together, with the points on it', () => {
    const room = [[0, 0], [100, 0], [100, 20], [130, 20], [130, 60], [100, 60], [100, 80], [0, 80]]
    expect(linesOf(room)).toEqual([
      { vertical: false, at: 0, spans: [[0, 100]], points: [0, 1] },
      { vertical: true, at: 100, spans: [[0, 20], [60, 80]], points: [1, 2, 5, 6] },
      { vertical: false, at: 20, spans: [[100, 130]], points: [2, 3] },
      { vertical: true, at: 130, spans: [[20, 60]], points: [3, 4] },
      { vertical: false, at: 60, spans: [[100, 130]], points: [4, 5] },
      { vertical: false, at: 80, spans: [[0, 100]], points: [6, 7] },
      { vertical: true, at: 0, spans: [[0, 80]], points: [7, 0] },
    ])
  })
})

describe('wallCentre', () => {
  // A wall 12 px thick, x 100 to 112, along y 0 to 200.
  const WALL = [100, 0, 112, 200]
  const centre = (boxes, at, spans = [[0, 200]]) => wallCentre(inkOf(300, 300, boxes), { vertical: true, at, spans })

  it('gives the middle of the wall an edge runs along, up to 12 px away', () => {
    expect(centre([WALL], 106)).toBe(106)
    expect(centre([WALL], 95)).toBe(106)
    expect(centre([WALL], 117.5)).toBe(106)
    expect(centre([WALL], 93)).toBe(null)
    expect(wallCentre(inkOf(300, 300, [[0, 100, 200, 109]]), { vertical: false, at: 101, spans: [[0, 200]] })).toBe(104.5)
  })

  // Two frames 1 px wide run the length of the window, the wall's own faces.
  it('finds a wall that is mostly window, between its frames', () => {
    const window = [[100, 0, 112, 50], [100, 50, 101, 200], [111, 50, 112, 200]]
    for (const at of [101, 106, 112]) expect(centre(window, at)).toBe(106)
  })

  it('takes a wall with a light seam for one wall', () => {
    expect(centre([[100, 0, 104, 200], [106, 0, 112, 200]], 103)).toBe(106)
  })

  it('finds no wall along a railing’s thin lines', () => {
    expect(centre([[100, 0, 102, 200], [108, 0, 110, 200]], 105)).toBe(null)
  })

  // „503“, printed by a door: a digit's strokes are as tall as a wall is
  // thick, but only 3 px wide. The door leaves 8 px of wall at either end.
  it('takes no printed number for a wall, and finds the wall either side of a door', () => {
    const digits = [60, 68, 76, 84, 92, 100].map((y) => [114, y, 124, y + 3])
    expect(centre(digits, 112)).toBe(null)
    expect(centre([[100, 20, 110, 28], [100, 130, 110, 138], ...digits], 106, [[20, 138]])).toBe(105)
  })

  it('looks past the walls it crosses, and takes a wall broken by a terrace whole', () => {
    expect(centre([WALL, [0, 90, 300, 130]], 103)).toBe(106)
    expect(centre([[100, 150, 112, 200]], 103, [[0, 60], [140, 200]])).toBe(106)
  })

  // А503's north wall is y 174 to 187, two windows in it; the wall it shares
  // with А502 has a seam; its wall on the corridor is mostly its door, with
  // „А 503“ printed by it; А502's terrace ends at a parapet, its „2.6 m²“ by
  // it.
  it('finds the walls of a sheet', async () => {
    const a5 = await loadInk(SHEETS['А-5'])
    const near = (line, want) => expect(Math.abs(wallCentre(a5, line) - want)).toBeLessThanOrEqual(0.5)
    near({ vertical: false, at: 177, spans: [[393, 652]] }, 180.5)
    near({ vertical: true, at: 648, spans: [[181, 444]] }, 652)
    near({ vertical: false, at: 440, spans: [[596, 652]] }, 444)
    expect(wallCentre(a5, { vertical: false, at: 285, spans: [[879, 920]] })).toBe(null)
  })
})

describe('snap', () => {
  // The room's left wall is 2 px from its edge, its top one 8 and its right
  // one 9. Along its foot there is only a railing.
  it('moves each edge to its wall, up to 8 px; a longer move is flagged, and an edge with no wall stays', () => {
    const ink = inkOf(300, 300, [[46, 40, 58, 210], [40, 52, 270, 64], [253, 40, 265, 210], [40, 199, 270, 201]])
    const { polygon, lines } = snap([[50, 50], [250, 50], [250, 200], [50, 200]], ink)
    expect(polygon).toEqual([[52, 58], [250, 58], [250, 200], [52, 200]])
    expect(lines.map(({ off, flagged }) => [off, flagged])).toEqual([[8, false], [9, true], [null, false], [2, false]])
  })
})

describe('fitSearch', () => {
  // Three rooms on the 1200-wide grid, and a sheet twice as wide with their
  // walls, 12 px thick, where a known fit puts them.
  it('finds the scale and shift that put a plan on a sheet’s walls', () => {
    const rooms = [
      [[200, 150], [420, 150], [420, 400], [200, 400]],
      [[420, 150], [700, 150], [700, 300], [420, 300]],
      [[700, 300], [950, 300], [950, 640], [700, 640]],
    ]
    const fit = { s: 1.0085, tx: -7, ty: 11.5 }
    const walls = rooms.flatMap((room) => room.map((point, i) => {
      const [a, b] = [point, room[(i + 1) % room.length]].map((p) => fromNorm(applyFit(p, fit), 2400).map(Math.round))
      return [Math.min(a[0], b[0]) - 6, Math.min(a[1], b[1]) - 6, Math.max(a[0], b[0]) + 6, Math.max(a[1], b[1]) + 6]
    }))
    const found = fitSearch(rooms, inkOf(2400, 1600, walls))
    for (const point of rooms.flat()) {
      const [x, y] = applyFit(point, found)
      const [wantX, wantY] = applyFit(point, fit)
      expect(Math.hypot(x - wantX, y - wantY)).toBeLessThan(0.5)
    }
  })
})

describe('a block’s crop', () => {
  it('maps onto itself on А5, where it was read', () => {
    const px = (v) => Math.round(v * 2026 / 1200)
    const { left, top, right, bottom } = CROP.А
    expect(cropOf('А-5', { width: 2026, height: 1428 })).toEqual({
      left: px(left), top: px(top), width: px(right) - px(left), height: px(bottom) - px(top),
    })
  })

  it('reaches another floor back through the 5th floor’s fit, then through its own', () => {
    // The landing's numbers for Б5, undone, then Б1's, on its 2446 px sheet.
    const x = (v) => Math.round((1.004 * (v + 0.75) / 1.0015 - 3) * 2446 / 1200)
    const y = (v) => Math.round((1.004 * (v + 0.5) / 1.0015 - 1.5) * 2446 / 1200)
    const { left, top, right, bottom } = CROP.Б
    expect(cropOf('Б-1', { width: 2446, height: 1730 })).toEqual({
      left: x(left), top: y(top), width: x(right) - x(left), height: y(bottom) - y(top),
    })
  })

  it('stops at the sheet’s edges', () => {
    const whole = cropOf('А-5', { width: 2026, height: 1428 })
    expect(cropOf('А-5', { width: 2026, height: 1000 })).toEqual({ ...whole, height: 1000 - whole.top })
  })
})
