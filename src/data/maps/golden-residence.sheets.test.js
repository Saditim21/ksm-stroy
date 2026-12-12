// @vitest-environment node
import path from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { badgeFit, drawingOf, planShapes } from '../../explorer/planGeometry'
import images from '../images/gr-sheets.json'
import a5 from './golden-residence.a5.json'
import sheets from './golden-residence.sheets.json'
import mnFloors from './mnogofamilna.floors.json'

// Each Golden Residence apartment's outline and number badge, on its own
// floor's architect sheet (client feedback §5.6.2), in the cropped sheet's
// pixels, as scripts/plans/outlines.mjs writes them. Whether an outline is on
// its walls is judged on that script's check sheets and snap report; these
// pin what no floor may break.

const FLOORS = ['А', 'Б'].flatMap((block) => [1, 2, 3, 4, 5, 6, 7, 8].map((floor) => `${block}-${floor}`))
const suffixes = (n) => Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, '0'))

// Every apartment of every floor, under its name („А-5 02“).
const unitsOf = (key) => Object.entries(sheets[key].units).map(([suffix, { polygons, badge }]) => ({ name: `${key} ${suffix}`, polygon: polygons[0], badge }))
const UNITS = Object.keys(sheets).flatMap(unitsOf)

const edgesOf = (polygon) => polygon.map((point, i) => [point, polygon[(i + 1) % polygon.length]])

// Whether the point lies inside the polygon (even-odd).
const inside = ([x, y], polygon) => edgesOf(polygon)
  .filter(([[ax, ay], [bx, by]]) => (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax).length % 2 === 1

// How far the point is from the polygon's line.
const distance = ([x, y], polygon) => Math.min(...edgesOf(polygon).map(([[ax, ay], [bx, by]]) => {
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - (ax + t * dx), y - (ay + t * dy))
}))

const areaOf = (polygon) => Math.abs(edgesOf(polygon).reduce((sum, [[ax, ay], [bx, by]]) => sum + ax * by - bx * ay, 0)) / 2

function boxOf(polygon) {
  const [xs, ys] = [0, 1].map((axis) => polygon.map((point) => point[axis]))
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}

// Whether two segments meet, touching included.
function meet([a, b], [c, d]) {
  const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  const on = (p, q, r) => turn(p, q, r) === 0 && Math.min(p[0], q[0]) <= r[0] && r[0] <= Math.max(p[0], q[0])
    && Math.min(p[1], q[1]) <= r[1] && r[1] <= Math.max(p[1], q[1])
  return (turn(a, b, c) !== turn(a, b, d) && turn(c, d, a) !== turn(c, d, b)) || on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b)
}

// How deep two outlines lie over each other: the area they share, on a 2 px
// grid, along the longer side of the box they share.
function overlapDepth(p, q) {
  const [a, b] = [boxOf(p), boxOf(q)]
  const [x0, y0, x1, y1] = [Math.max(a.x0, b.x0), Math.max(a.y0, b.y0), Math.min(a.x1, b.x1), Math.min(a.y1, b.y1)]
  if (x1 <= x0 || y1 <= y0) return 0
  let cells = 0
  for (let x = x0 + 1; x < x1; x += 2) {
    for (let y = y0 + 1; y < y1; y += 2) if (inside([x, y], p) && inside([x, y], q)) cells += 1
  }
  return (cells * 4) / Math.max(x1 - x0, y1 - y0)
}

it('holds the sixteen floors, А-1 to Б-8', () => {
  expect(Object.keys(sheets)).toEqual(FLOORS)
})

it('gives each floor the units 01–12, each with one outline, one badge and its place once zoomed in', () => {
  for (const key of FLOORS) {
    const { units } = sheets[key]
    expect(Object.keys(units).sort(), key).toEqual(suffixes(12))
    for (const [suffix, { polygons, badge, zoomed }] of Object.entries(units)) {
      expect(polygons, `${key} ${suffix}`).toHaveLength(1)
      for (const place of [badge, zoomed]) expect(place, `${key} ${suffix}`).toHaveLength(2)
    }
  }
})

it('keeps every point and badge inside its sheet', () => {
  for (const key of FLOORS) {
    const { image, width, height } = sheets[key]
    expect([width, height], key).toEqual([images[image].w, images[image].h])
    for (const { name, polygon, badge } of unitsOf(key)) {
      for (const [x, y] of [...polygon, badge]) {
        expect(x >= 0 && x <= width && y >= 0 && y <= height, `${name} at ${x}, ${y}`).toBe(true)
      }
    }
  }
})

// Snapping moves an edge up to 8 px, and some badges clear their neighbours
// by 5 to 7 px: hence the 10.
it('puts each badge in the corridor: never more than 10 px inside an apartment, and within 160 px of its own', () => {
  for (const key of FLOORS) {
    const units = unitsOf(key)
    for (const { name, polygon, badge } of units) {
      for (const other of units) {
        if (inside(badge, other.polygon)) expect(distance(badge, other.polygon), `${name}’s badge in ${other.name}`).toBeLessThanOrEqual(10)
      }
      expect(distance(badge, polygon), name).toBeLessThanOrEqual(160)
    }
  }
})

// The badges on screen (badgeFit, planGeometry.js): pills of 46 × 28 px, at
// their size, with round ends: the points within 14 px of an 18 px line.
describe('the badges', () => {
  const PLANS = {
    ...Object.fromEntries(FLOORS.map((key) => [key, {
      imageWidth: sheets[key].width,
      imageHeight: sheets[key].height,
      shapes: Object.entries(sheets[key].units).map(([unitSuffix, unit]) => ({ type: 'apartment', unitSuffix, ...unit })),
    }])),
    'Многофамилна': mnFloors[0],
    'Многофамилна, блок Б': mnFloors[1],
  }
  // The scale a floor opens at at 1440 × 900, its whole sheet in 960 × 800 px,
  // and the closest zoom, in times that: 2 px to a pixel of the drawing
  // (usePlanZoom.js), which Многофамилна's larger one has 2 of to a unit.
  const openingOf = ({ imageWidth, imageHeight }) => Math.min(960 / imageWidth, 800 / imageHeight)
  const closestOf = (key) => (FLOORS.includes(key) ? 2 : 4) / openingOf(PLANS[key])

  // A plan's badges at `r` times its opening scale.
  function badgesAt(plan, r) {
    const scale = openingOf(plan) * r
    const { size, placeOf } = badgeFit(1 / scale, plan)
    const pills = planShapes(plan).map((shape) => ({ suffix: shape.suffix, at: placeOf(shape) }))
    // From a pill's line to a point of the plan, in px of a full-size pill.
    const off = (pill, [x, y]) => Math.hypot(Math.max(0, (Math.abs(x - pill.at[0]) * scale) / size - 9), ((y - pill.at[1]) * scale) / size)
    return { size, scale, pills, covers: (pill, point) => off(pill, point) <= 14 }
  }

  // In the corridor, from .78 of the opening size to the closest zoom.
  const inTheCorridor = (key) => [0.781, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 2, closestOf(key)]

  // Under .78, on a phone, they are in the apartments. .23 is a phone of
  // 568 × 320 px on its side.
  it('are clear of each other at every size', () => {
    const touching = Object.entries(PLANS).flatMap(([key, plan]) => [0.23, 0.3, 0.371, 0.779, ...inTheCorridor(key)].flatMap((r) => {
      const { size, scale, pills } = badgesAt(plan, r)
      return pills.flatMap((a, i) => pills.slice(i + 1).filter((b) => {
        const [dx, dy] = [0, 1].map((axis) => Math.abs(a.at[axis] - b.at[axis]) * scale)
        return Math.hypot(Math.max(0, dx - 18 * size), dy) <= 28 * size
      }).map((b) => `${key}: ${a.suffix} and ${b.suffix} at ${r}`))
    }))
    expect(touching).toEqual([])
  })

  // A number that showed beside its badge would be there twice. The numbers
  // are the only brown by the doors: each brown pixel under where a badge
  // opens, or within 2 px of it, is under a badge.
  it('cover the numbers printed on the sheets, at every size', async () => {
    const bare = []
    for (const key of FLOORS) {
      const plan = PLANS[key]
      const { data, info } = await sharp(path.join('public', drawingOf(images[sheets[key].image]))).removeAlpha().raw().toBuffer({ resolveWithObject: true })
      const printed = ([x, y]) => {
        const [r, g, b] = data.subarray((y * info.width + x) * 3)
        return r - b > 45 && 0.3 * r + 0.59 * g + 0.11 * b < 190
      }
      const [w, h] = [25 / openingOf(plan), 16 / openingOf(plan)]
      const ink = unitsOf(key).map(({ name, badge: [bx, by] }) => {
        const pixels = []
        for (let y = Math.ceil(by - h); y < by + h; y += 1) {
          for (let x = Math.ceil(bx - w); x < bx + w; x += 1) if (printed([x, y])) pixels.push([x + 0.5, y + 0.5])
        }
        // „А 501“ is some 100 pixels.
        expect(pixels.length, name).toBeGreaterThan(80)
        return { name, pixels }
      })
      for (const r of inTheCorridor(key)) {
        const { pills, covers } = badgesAt(plan, r)
        for (const { name, pixels } of ink) {
          const out = pixels.filter((pixel) => !pills.some((pill) => covers(pill, pixel)))
          if (out.length > 0) bare.push(`${name} at ${r.toFixed(2)}: ${out.length} pixels, such as ${out[0]}`)
        }
      }
    }
    expect(bare).toEqual([])
  })

  // „А1“ to „А8“ by the doors, black on block А's drawing: the box around
  // each, in units of the plan, read off it. Block Б's line art prints none
  // (mnogofamilna.floors.test.js).
  it('cover the numbers printed on Многофамилна’s drawing, at every size', () => {
    const PRINT = {
      '01': [469.1, 312.3, 484, 322.2],
      '02': [352.4, 312.3, 367.9, 322.2],
      '03': [333, 340.3, 349.1, 350.7],
      '04': [469.3, 340.5, 484.8, 350.8],
      '05': [711.2, 340.5, 726.8, 350.6],
      '06': [944.7, 340.5, 960.2, 350.6],
      '07': [944.2, 312.3, 959.9, 322.5],
      '08': [805, 312.3, 820.6, 322.5],
    }
    const bare = inTheCorridor('Многофамилна').flatMap((r) => {
      const { pills, covers } = badgesAt(PLANS['Многофамилна'], r)
      return pills.filter((pill) => {
        const [left, top, right, bottom] = PRINT[pill.suffix]
        return ![[left, top], [right, top], [left, bottom], [right, bottom]].every((corner) => covers(pill, corner))
      }).map(({ suffix }) => `${suffix} at ${r}`)
    })
    expect(bare).toEqual([])
  })
})

it('lets no two outlines overlap more than 6 px deep', () => {
  for (const key of FLOORS) {
    const units = unitsOf(key)
    for (const [i, a] of units.entries()) {
      for (const b of units.slice(i + 1)) expect(overlapDepth(a.polygon, b.polygon), `${a.name} and ${b.name}`).toBeLessThanOrEqual(6)
    }
  }
})

// Floor 1's façade, along the middle of its outer walls as measured on the А1
// and Б1 sheets, in the cropped sheets' pixels. The sheets print terraces on
// the paving outside it, but floor 1 has none (Gate A, 2026-12-07).
const FACADE = {
  'А-1': [
    [253.5, 157.5], [842, 157.5], [842, 1016.5], [906.5, 1016.5], [906.5, 810], [1181, 810], [1181, 742], [1454, 742],
    [1454, 859], [1592.5, 859], [1592.5, 956], [1728.5, 956], [1728.5, 1389], [205, 1389], [205, 264.5], [253.5, 264.5],
  ],
  'Б-1': [
    [1504, 157.5], [915.5, 157.5], [915.5, 1016.5], [851.5, 1016.5], [851.5, 810], [577, 810], [577, 742], [304, 742],
    [304, 859], [165.5, 859], [165.5, 956], [29.5, 956], [29.5, 1389], [1552.5, 1389], [1552.5, 264.5], [1504, 264.5],
  ],
}

it('ends floor 1’s outlines at the façade', () => {
  const past = Object.entries(FACADE).flatMap(([key, facade]) => unitsOf(key)
    .filter(({ polygon }) => polygon.some((point) => !inside(point, facade) && distance(point, facade) > 1)))
  expect(past.map(({ name }) => name)).toEqual([])
})

it('draws simple polygons', () => {
  for (const { name, polygon } of UNITS) {
    expect(polygon.length, name).toBeGreaterThanOrEqual(4)
    expect(areaOf(polygon), name).toBeGreaterThan(0)
    const edges = edgesOf(polygon)
    for (const [i, edge] of edges.entries()) {
      // The next edge shares a point with this one, and the last the first's.
      const apart = edges.slice(i + 2, i === 0 ? -1 : undefined)
      expect(apart.some((other) => meet(edge, other)), `${name}, edge ${i}`).toBe(false)
    }
  }
})

// The 404 draws floor А-5 alone, and must not load the other fifteen.
it('keeps А-5 in a file of its own, the same as here', () => {
  expect(a5).toEqual(sheets['А-5'])
})

it.each(mnFloors)('gives each of Многофамилна’s 8 shapes a badge, and its place once zoomed in: block $appliesTo.blocks', ({ shapes, imageWidth, imageHeight }) => {
  expect(shapes.map(({ unitSuffix }) => unitSuffix)).toEqual(suffixes(8))
  for (const { unitSuffix, badge, zoomed } of shapes) {
    for (const place of [badge, zoomed]) {
      expect(place, unitSuffix).toHaveLength(2)
      expect(place[0] > 0 && place[0] < imageWidth && place[1] > 0 && place[1] < imageHeight, unitSuffix).toBe(true)
    }
  }
})
