// @vitest-environment node
import { expect, it } from 'vitest'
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

it('gives each floor the units 01–12, each with one outline and one badge', () => {
  for (const key of FLOORS) {
    const { units } = sheets[key]
    expect(Object.keys(units).sort(), key).toEqual(suffixes(12))
    for (const [suffix, { polygons, badge }] of Object.entries(units)) {
      expect(polygons, `${key} ${suffix}`).toHaveLength(1)
      expect(badge, `${key} ${suffix}`).toHaveLength(2)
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

// A floor opens with its whole sheet in 960 × 800 px, its badges 46 × 28 px
// pills with 14 px round ends: the points within 14 px of an 18 px line.
// Task 8 sizes the badges from that. Two that touch have lines 28 px apart.
it('keeps the badges clear of each other when a floor opens', () => {
  for (const key of FLOORS) {
    const { width, height } = sheets[key]
    const scale = Math.min(960 / width, 800 / height)
    const units = unitsOf(key)
    for (const [i, a] of units.entries()) {
      for (const b of units.slice(i + 1)) {
        const [dx, dy] = [0, 1].map((axis) => Math.abs(a.badge[axis] - b.badge[axis]) * scale)
        expect(Math.hypot(Math.max(0, dx - 18), dy), `${a.name} and ${b.name}`).toBeGreaterThan(28)
      }
    }
  }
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

it('gives each of Многофамилна’s 8 shapes a badge', () => {
  const [{ shapes, imageWidth, imageHeight }] = mnFloors
  expect(shapes.map(({ unitSuffix }) => unitSuffix)).toEqual(suffixes(8))
  for (const { unitSuffix, badge } of shapes) {
    expect(badge, unitSuffix).toHaveLength(2)
    expect(badge[0] > 0 && badge[0] < imageWidth && badge[1] > 0 && badge[1] < imageHeight, unitSuffix).toBe(true)
  }
})
