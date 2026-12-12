// @vitest-environment node
// Многофамилна's typical floor, a block each (client feedback 2026-12, Task
// 14a). KSM's drawings of single apartments show block Б as the mirror image
// of block А: its apartments 2 and 6 are block А's turned left to right, with
// the same areas printed. So block Б's outlines are block А's mirrored, on a
// line art of its own, which has none of block А's numbers and areas.
import path from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import mnPlans from '../images/mn-plans.json'
import floors from './mnogofamilna.floors.json'

const SUFFIXES = ['01', '02', '03', '04', '05', '06', '07', '08']
const entryOf = (block) => floors.find(({ appliesTo }) => appliesTo.blocks.includes(block))
const [A, B] = ['А', 'Б'].map(entryOf)
const polygonOf = (entry, suffix) => entry.shapes.find(({ unitSuffix }) => unitSuffix === suffix).polygons[0]

it('has one floor for each block, the same size, on floors 2–9', () => {
  expect(floors).toHaveLength(2)
  for (const [block, entry] of [['А', A], ['Б', B]]) {
    expect(entry.appliesTo).toEqual({ project: 'mnogofamilna-sgrada', blocks: [block], floors: [2, 3, 4, 5, 6, 7, 8, 9] })
    expect([entry.imageWidth, entry.imageHeight]).toEqual([1200, 618])
    expect(entry.shapes.map(({ unitSuffix }) => unitSuffix)).toEqual(SUFFIXES)
  }
})

it('lays block Б out as the mirror image of block А: outlines and numbers', () => {
  const mirrored = ([x, y]) => [+(1200 - x).toFixed(1), y]
  expect(B.shapes).toEqual(A.shapes.map((shape) => ({
    ...shape,
    polygons: shape.polygons.map((polygon) => polygon.map(mirrored)),
    badge: mirrored(shape.badge),
    zoomed: mirrored(shape.zoomed),
  })))
})

// The apartments of block Б that KSM sent a drawing of (Б2, Б6, Б7, Б57 and
// Б59 in src/assets/продажби/project 1/apartment-B-floor 1). Each is a
// rectangle with corners cut away, by a terrace or by the corridor: these
// are its drawing's. Block А's have them on the other side.
it('lays each apartment KSM drew as its drawing has it', () => {
  const cut = (polygon) => {
    const [xs, ys] = [0, 1].map((axis) => polygon.map((point) => point[axis]))
    const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const corners = { 'top left': [left, top], 'top right': [right, top], 'bottom left': [left, bottom], 'bottom right': [right, bottom] }
    return Object.keys(corners).filter((name) => !polygon.some(([x, y]) => x === corners[name][0] && y === corners[name][1]))
  }
  expect(cut(polygonOf(B, '02'))).toEqual(['top right', 'bottom right'])
  expect(cut(polygonOf(B, '03'))).toEqual(['top left', 'bottom right'])
  expect(cut(polygonOf(B, '06'))).toEqual(['top right', 'bottom left'])
  expect(cut(polygonOf(B, '07'))).toEqual(['top left', 'bottom right'])
  // 01 is a whole rectangle: its living room and terrace, at the left of its
  // drawing, are by the stairs, which are at the middle of the floor.
  expect(cut(polygonOf(B, '01'))).toEqual([])
  expect(Math.min(...polygonOf(B, '01').map(([x]) => x))).toBeGreaterThan(Math.max(...polygonOf(B, '08').map(([x]) => x)))
})

describe('block Б’s line art', async () => {
  const image = mnPlans['mn-plan-line']
  const { data, info } = await sharp(path.join('public', `${image.path}-${image.widths.at(-1)}.webp`)).ensureAlpha().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true })
  const k = info.width / B.imageWidth
  const inkAt = (x, y) => x >= 0 && y >= 0 && x < info.width && y < info.height && data[y * info.width + x] > 96
  // Whether there is ink within 4 units of a point of the plan.
  const near = ([x, y]) => {
    const [cx, cy, reach] = [Math.round(x * k), Math.round(y * k), 4 * k]
    for (let dy = -reach; dy <= reach; dy += 1) for (let dx = -reach; dx <= reach; dx += 1) if (inkAt(cx + dx, cy + dy)) return true
    return false
  }
  const inked = (polygon) => {
    const points = polygon.flatMap(([x, y], i) => {
      const [x2, y2] = polygon[(i + 1) % polygon.length]
      const steps = Math.ceil(Math.hypot(x2 - x, y2 - y) / 4)
      return Array.from({ length: steps }, (_, step) => [x + ((x2 - x) * step) / steps, y + ((y2 - y) * step) / steps])
    })
    return points.filter(near).length / points.length
  }

  it('has its walls under its outlines', () => {
    for (const { unitSuffix, polygons: [polygon] } of B.shapes) expect(inked(polygon), unitSuffix).toBeGreaterThan(0.7)
  })

  // Block А's numbers by the doors, the stairs' area and the floor's height,
  // in units of its plan, read off its drawing.
  it('prints none of block А’s numbers', () => {
    const PRINT = {
      'А1': [469.1, 312.3, 484, 322.2], 'А2': [352.4, 312.3, 367.9, 322.2], 'А3': [333, 340.3, 349.1, 350.7], 'А4': [469.3, 340.5, 484.8, 350.8],
      'А5': [711.2, 340.5, 726.8, 350.6], 'А6': [944.7, 340.5, 960.2, 350.6], 'А7': [944.2, 312.3, 959.9, 322.5], 'А8': [805, 312.3, 820.6, 322.5],
      '+3,52': [628, 318, 651, 328], 'the hall’s area': [664, 327, 690, 341],
    }
    for (const [print, [left, top, right, bottom]] of Object.entries(PRINT)) {
      let ink = 0
      for (let y = Math.ceil(top * k); y < bottom * k; y += 1) for (let x = Math.ceil((1200 - right) * k); x < (1200 - left) * k; x += 1) if (inkAt(x, y)) ink += 1
      expect(ink, print).toBe(0)
    }
  })
})
