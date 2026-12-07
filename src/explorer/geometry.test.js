import { describe, expect, it } from 'vitest'
import building from '../data/maps/golden-residence.building.json'
import sheets from '../data/maps/golden-residence.sheets.json'
import mnBuilding from '../data/maps/mnogofamilna.building.json'
import mnFloors from '../data/maps/mnogofamilna.floors.json'
import { bbox, facadeOf, floorShapes } from './geometry'
import { badgeFit, cropFor, frameUnit, labelPoint, PANEL_PLAN_1440, planBox, planFor, planShapes } from './planGeometry'
import { GR_PROJECT } from './projects/gr'

// The explorer's geometry (spec §7.2, §7.4, §7.7; extract §4.20, §4.22, §5.3):
// the facade's grid, the floors on it, the plan of a block, where a unit's
// number sits (client feedback §5.4), and what frames one unit. A project's
// crops and rails are its stylesheet's (explorer.css holds Golden
// Residence's, pinned by explorer.css.test.js).

// Whether [x, y] lies inside the polygon (even-odd ray casting).
function inside([x, y], polygon) {
  let hit = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

// Spec §7.2: Golden Residence's facade is drawn on its building map's grid,
// 1200 × 599, the seam at x 605 from y 120 to 520.
it('keeps Golden Residence’s facade on its building map’s grid, its seam at x 605 (spec §7.2)', () => {
  expect(GR_PROJECT.facade.map).toBe(building)
  expect([building.imageWidth, building.imageHeight]).toEqual([1200, 599])
  expect(GR_PROJECT.facade.seam).toEqual({ x: 605, top: 120, bottom: 520 })
})

// The facade's floors are worked out once a building map, so the facade's
// state keeps the identities it is keyed by (useHotFloor.js): each floor by
// its key, each block's rail from its top floor down, and a stand-in for
// each floor until the data reaches it (`—`, never a zero).
describe('facadeOf', () => {
  it('works a map’s facade out once, and each map’s its own', () => {
    expect(facadeOf(building)).toBe(facadeOf(building))
    expect(facadeOf(mnBuilding)).not.toBe(facadeOf(building))
    expect(facadeOf(building).shapes).toEqual(floorShapes(building))
  })

  it('keys the floors, runs each rail from the top floor down, and stands in for each floor', () => {
    const facade = facadeOf(building)
    expect(facade.shape.get('А-5')).toBe(facade.shapes.find(({ key }) => key === 'А-5'))
    expect(facade.rails['А'].map(({ floor }) => floor)).toEqual([8, 7, 6, 5, 4, 3, 2, 1])
    expect(facade.rails['Б'].map(({ key }) => key)).toEqual(['Б-8', 'Б-7', 'Б-6', 'Б-5', 'Б-4', 'Б-3', 'Б-2', 'Б-1'])
    expect(facade.placeholders.get('Б-3')).toEqual({ block: 'Б', floor: 3, units: [], counts: null, colour: 'unknown' })
    expect(Object.isFrozen(facade.placeholders.get('Б-3'))).toBe(true)
  })

  // Многофамилна's map: floors 2–10 in each block.
  it('takes any project’s map', () => {
    const facade = facadeOf(mnBuilding)
    expect(facade.shapes).toHaveLength(18)
    expect(facade.rails['А'].map(({ floor }) => floor)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2])
  })
})

it('boxes a set of points', () => {
  expect(bbox([[10, 40], [30, 20], [25, 60]])).toEqual({ x: 10, y: 20, w: 20, h: 40 })
})

describe('floorShapes', () => {
  const shapes = floorShapes(building)

  it('gives the 16 floors, each with its key, its path and its box', () => {
    expect(shapes).toHaveLength(16)
    expect(shapes.map(({ key }) => key).sort()).toEqual(
      ['А', 'Б'].flatMap((block) => [1, 2, 3, 4, 5, 6, 7, 8].map((floor) => `${block}-${floor}`)).sort(),
    )
    const first = shapes.find(({ key }) => key === 'А-1')
    expect(first).toMatchObject({ block: 'А', floor: 1, bbox: { x: 145, y: 430, w: 460, h: 27 } })
    expect(first.d).toBe('M145 430L605 430L605 457L145 457Z')
  })

  // --pitch (spec §7.2) is the smallest gap between two floors: 1 and 2.
  it('sets floors 1 and 2 33.5 units apart, the closest pair', () => {
    const centre = (key) => {
      const { bbox: box } = shapes.find((shape) => shape.key === key)
      return box.y + box.h / 2
    }
    const gaps = ['А', 'Б'].flatMap((block) => [1, 2, 3, 4, 5, 6, 7].map((floor) => centre(`${block}-${floor}`) - centre(`${block}-${floor + 1}`)))
    expect(Math.min(...gaps)).toBe(33.5)
  })
})

// A Golden Residence floor's plan, as plans.js composes it from its sheet.
const sheetPlan = (key) => ({
  imageWidth: sheets[key].width,
  imageHeight: sheets[key].height,
  shapes: Object.entries(sheets[key].units).sort(([a], [b]) => a.localeCompare(b)).map(([unitSuffix, { polygons, badge }]) => ({ type: 'apartment', unitSuffix, polygons, badge })),
})

describe('the plans', () => {
  it('finds Многофамилна’s plan by the blocks and the floors it applies to, the attic having none', () => {
    expect(planFor(mnFloors, 'А', 2).imageHeight).toBe(618)
    expect(planFor(mnFloors, 'Б', 9).appliesTo.blocks).toEqual(['А', 'Б'])
    expect(planFor(mnFloors, 'Б', 9).appliesTo.floors).toEqual([2, 3, 4, 5, 6, 7, 8, 9])
    expect(planFor(mnFloors, 'А', 10)).toBeUndefined()
  })

  it('boxes the 12 apartments of a plan, with the padding around them', () => {
    const plan = sheetPlan('А-5')
    const points = plan.shapes.flatMap((shape) => shape.polygons[0])
    const tight = bbox(points)
    expect(planBox(plan, 0)).toEqual(tight)
    expect(planBox(plan, 4)).toEqual({ x: tight.x - 4, y: tight.y - 4, w: tight.w + 8, h: tight.h + 8 })
  })

  it('boxes a plan with no apartments as its whole drawing, whatever the padding', () => {
    expect(planBox({ imageWidth: 1200, imageHeight: 618, shapes: [] }, 14)).toEqual({ x: 0, y: 0, w: 1200, h: 618 })
  })

  it('gives each unit of a plan its suffix, path, label point and badge', () => {
    const shapes = planShapes(sheetPlan('Б-5'))
    expect(shapes.map(({ suffix }) => suffix)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'])
    for (const shape of shapes) {
      expect(shape.d).toMatch(/^M[\d.]+ [\d.]+(L[\d.]+ [\d.]+)+Z$/)
      expect(shape.label).toEqual(labelPoint(shape.points))
      expect(shape.badge).toEqual(sheets['Б-5'].units[shape.suffix].badge)
    }
  })

  // The label sits at the polygon's pole of inaccessibility (spec §7.4).
  it('places every label inside its unit', () => {
    for (const key of ['А-1', 'А-5', 'Б-1', 'Б-5']) {
      for (const shape of sheetPlan(key).shapes) {
        const polygon = shape.polygons[0]
        expect(inside(labelPoint(polygon), polygon), key + ' ' + shape.unitSuffix).toBe(true)
      }
    }
  })

  // A rectangle, apartment 12's shape, is equally deep all along its middle:
  // of those points the label takes the one nearest the box's middle, within
  // a step of the grid it looks on.
  it('centres the label of a rectangle', () => {
    for (const [w, h] of [[300, 100], [100, 300]]) {
      const [x, y] = labelPoint([[0, 0], [w, 0], [w, h], [0, h]])
      expect(Math.abs(x - w / 2), `${w} × ${h}`).toBeLessThanOrEqual(2)
      expect(Math.abs(y - h / 2), `${w} × ${h}`).toBeLessThanOrEqual(2)
    }
  })
})

// The stage's numbers (client feedback §5.4): pills of 46 × 28 px at full
// size, in the corridor by each door, over the number printed there, or in
// the middle of their apartments on a plan too small for that. On the real
// plans: golden-residence.sheets.test.js.
describe('badgeFit', () => {
  // А-5's sheet, 1452 × 1366, opens at 800 / 1366 px to a unit at 1440 × 900.
  const plan = { imageWidth: 1452, imageHeight: 1366 }
  const shape = { label: [10, 20], badge: [100, 200], zoomed: [112, 170] }
  // At `r` times that scale.
  const at = (r) => {
    const { size, placeOf } = badgeFit(1366 / 800 / r, plan)
    return { size: +size.toFixed(3), place: placeOf(shape).map((v) => +v.toFixed(3)) }
  }

  it('shrinks a badge with the plan from the opening size down to .78, at its place in the corridor', () => {
    for (const r of [0.781, 0.9, 1]) expect(at(r), `${r}`).toEqual({ size: r, place: shape.badge })
  })

  // Half way on the sheet's own scale: at 1.2 a full-size badge takes 1 / 1.2
  // of the sheet it took at first, at 1.5 1 / 1.5.
  it('keeps it full size up to 1.5 times the opening size, moving it over its printed number', () => {
    expect(at(1.2)).toEqual({ size: 1, place: [106, 185] })
    expect(at(1.5)).toEqual({ size: 1, place: shape.zoomed })
  })

  it('grows it with the plan from there on', () => {
    expect(at(2.25)).toEqual({ size: 1.5, place: shape.zoomed })
    expect(at(3)).toEqual({ size: 2, place: shape.zoomed })
  })

  // Full-size ones would touch on a phone on its side.
  it('puts it in the middle of its apartment under .78, full size down to .37, and then shrinking with the plan', () => {
    for (const r of [0.779, 0.43, 0.371]) expect(at(r), `${r}`).toEqual({ size: 1, place: shape.label })
    expect(at(0.333)).toEqual({ size: 0.9, place: shape.label })
  })

  // A phone's 390 px, less the plan's 12 px at each side.
  it('fits each number inside its apartment, clear of the others, on a sheet 366 px wide', () => {
    // Points round the pill's edge: two half-circles of 14 px, 18 px apart,
    // and the straight lines between them.
    const rim = [
      ...Array.from({ length: 72 }, (_, i) => (i * Math.PI) / 36).map((turn) => [14 * Math.cos(turn) + (Math.cos(turn) < 0 ? -9 : 9), 14 * Math.sin(turn)]),
      ...[-6, -3, 0, 3, 6].flatMap((x) => [[x, -14], [x, 14]]),
    ]
    const plans = { ...Object.fromEntries(Object.keys(sheets).map((key) => [key, sheetPlan(key)])), 'Многофамилна': mnFloors[0] }
    expect(Object.keys(plans)).toHaveLength(17)
    for (const [key, floor] of Object.entries(plans)) {
      const scale = 366 / floor.imageWidth
      expect(badgeFit(1 / scale, floor).size, key).toBe(1)
      const shapes = planShapes(floor)
      for (const [i, { suffix, points, label: [x, y] }] of shapes.entries()) {
        expect(rim.every(([dx, dy]) => inside([x + dx / scale, y + dy / scale], points)), `${key} ${suffix}`).toBe(true)
        for (const other of shapes.slice(i + 1)) {
          const dx = Math.abs(x - other.label[0]) * scale
          const dy = Math.abs(y - other.label[1]) * scale
          expect(Math.hypot(Math.max(0, dx - 18), dy), `${key} ${suffix} and ${other.suffix}`).toBeGreaterThan(28)
        }
      }
    }
  })
})

// The apartment view's plan (client feedback §5.5): one apartment, as large
// as its column takes it.
describe('frameUnit', () => {
  it('centres a box in a view, 24 px clear of its edges, in the view’s own shape', () => {
    expect(frameUnit({ x: 100, y: 200, w: 400, h: 150 }, { w: 648, h: 324 })).toEqual({ box: { x: 84, y: 167, w: 432, h: 216 }, scale: 1.5 })
    expect(frameUnit({ x: 0, y: 0, w: 400, h: 100 }, { w: 424, h: 424 }, { margin: 12 }).scale).toBe(1)
  })

  it('draws a small one at 2 px to a unit, no larger', () => {
    expect(frameUnit({ x: 100, y: 100, w: 50, h: 50 }, { w: 800, h: 836 })).toEqual({ box: { x: -75, y: -84, w: 400, h: 418 }, scale: 2 })
  })

  // §5.5: the printed areas must read without zooming.
  it('frames every Golden Residence apartment at 1440 × 900 so its digits reach 12 px', () => {
    expect(PANEL_PLAN_1440).toEqual({ w: 800, h: 836 })
    const apartments = Object.entries(sheets).flatMap(([key, { digitPx, units }]) => (
      Object.entries(units).map(([suffix, { polygons }]) => ({ name: `${key} ${suffix}`, digitPx, polygon: polygons[0] }))
    ))
    expect(apartments).toHaveLength(192)
    for (const { name, digitPx, polygon } of apartments) {
      expect(frameUnit(bbox(polygon), PANEL_PLAN_1440).scale * digitPx, name).toBeGreaterThanOrEqual(12)
    }
  })
})

describe('cropFor (spec §7.7)', () => {
  it('frames a box with its margin, matched to the aspect and centred on it', () => {
    const crop = cropFor({ x: 0, y: 0, w: 100, h: 50 }, 1)
    expect(crop.w).toBeCloseTo(crop.h)
    expect(crop.x + crop.w / 2).toBeCloseTo(50)
    expect(crop.y + crop.h / 2).toBeCloseTo(25)
    // The margin: max(w, h) × 0.42 + 30 on each side of the longer side.
    expect(crop.w).toBeCloseTo(100 + 2 * (100 * 0.42 + 30))
  })

  it('widens a box for a wide aspect', () => {
    const crop = cropFor({ x: 10, y: 10, w: 40, h: 40 }, 2)
    expect(crop.w / crop.h).toBeCloseTo(2)
    expect(crop.h).toBeCloseTo(40 + 2 * (40 * 0.42 + 30))
  })
})
