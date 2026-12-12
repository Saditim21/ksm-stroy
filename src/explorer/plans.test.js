import { beforeEach, describe, expect, it, vi } from 'vitest'
import grSheets from '../data/images/gr-sheets.json'
import mnImages from '../data/images/mnogofamilna.json'
import sheets from '../data/maps/golden-residence.sheets.json'
import mnFloors from '../data/maps/mnogofamilna.floors.json'
import { GR_PROJECT } from './projects/gr'
import { MN_PROJECT } from './projects/mn'

// A project's plans (plans.js; M3 §6.4, §10; client feedback §5.6.2): one
// plan for every floor, by its key („А-5“), with the number an apartment
// shows on it and the project's word on a floor. A project hands them over as
// data, there at once, as a chunk of its own, there once loaded, or both.
// Многофамилна's are both: its floors, numbers, outlines and attic are data
// (its block pages prerender mini plans), its drawings and its apartments' own
// plans a chunk. Golden Residence's are a chunk alone, and none of it is on its
// project object, which is in its routes' first-load JS: not its sheets'
// outlines (golden-residence.sheets.json), nor their pictures.
//
// Each case starts from plans.js afresh, its project's chunk not yet loaded
// (M3 engine minor: a case that leaned on running before another's load).

let plans
beforeEach(async () => {
  vi.resetModules()
  plans = await import('./plans')
})

const FLOORS = (min, max) => Array.from({ length: max - min + 1 }, (_, i) => min + i)
const drawingOf = (entry) => `${entry.path}-${entry.widths.at(-1)}.webp`

describe('Многофамилна’s plans, data and a chunk', () => {
  it('are there at once for every floor, before the chunk, with their numbers and attic and no drawing', () => {
    const early = plans.plansOf(MN_PROJECT)
    expect(Object.keys(early)).toEqual(['А', 'Б'].flatMap((block) => FLOORS(2, 10).map((floor) => `${block}-${floor}`)))
    expect(early['А-2'].unitNumber({ floor: 2, suffix: '01' })).toBe('101')
    expect(early['Б-10'].floorMeta({ block: 'Б', floor: 10 })).toBe('тавански етаж')
    expect(early['Б-9'].floorMeta({ block: 'Б', floor: 9 })).toBeNull()
    expect(early['А-2'].drawing).toBeNull()
    expect(early['А-2'].shapes).toHaveLength(8)
    expect(early['А-2'].own).toBeUndefined()
    expect(plans.hasPlans(MN_PROJECT)).toBe(false)
  })

  it('give block А’s floors 2–9 the typical drawing and its caption', async () => {
    const loaded = await plans.loadPlans(MN_PROJECT)
    expect(plans.hasPlans(MN_PROJECT)).toBe(true)
    expect(plans.plansOf(MN_PROJECT)).toBe(loaded)
    for (const floor of FLOORS(2, 9)) {
      const plan = loaded[`А-${floor}`]
      expect(plan.drawing).toBe('/img/mn-plan-drawing-1748.webp')
      expect(plan.drawing).toBe(drawingOf(mnImages['mn-plan-drawing']))
      expect([plan.imageWidth, plan.imageHeight]).toEqual([1200, 618])
      expect(plan.pxPerUnit).toBe(1748 / 1200)
      expect(plan.pxPerUnit).toBe(mnImages['mn-plan-drawing'].widths.at(-1) / plan.imageWidth)
      expect(plan.digitPx).toBeNull()
      expect(plan.areas).toBe(true)
      expect(plan.note).toBe('Разпределение на типов етаж (етажи 2–9) по архитектурния проект')
      expect(plan.shapes).toBe(mnFloors[0].shapes)
      expect(plan.shapes.every((shape) => shape.badge)).toBe(true)
      expect(plan.className).toBe('plan--mn')
      expect(plan.unitNumber({ floor, suffix: '03' })).toBe(`${floor - 1}03`)
    }
    expect(await plans.loadPlans(MN_PROJECT)).toBe(loaded)
  })

  // What the apartment view draws as it draws a floor's: each on its file's
  // own pixels, with the rows a digit printed on it fills there.
  it('give 17 apartments a plan of their own, a drawing with its digits and no outlines', async () => {
    const { own } = (await plans.loadPlans(MN_PROJECT))['А-9']
    expect(Object.keys(own)).toHaveLength(17)
    expect(own['А-808']).toEqual({ drawing: '/img/mn-apt-a808-1000.webp', imageWidth: 1000, imageHeight: 1120, pxPerUnit: 1, digitPx: 17, areas: true, shapes: [] })
    expect(own['Б-407']).toMatchObject({ drawing: '/img/mn-apt-b407-1000.webp', imageHeight: 798, digitPx: 12 })
    for (const [label, { digitPx }] of Object.entries(own)) {
      expect(digitPx, label).toBeGreaterThanOrEqual(11)
      expect(digitPx, label).toBeLessThanOrEqual(18)
    }
  })

  it('give block Б’s floors 2–9 the line art without areas, and its line', async () => {
    const loaded = await plans.loadPlans(MN_PROJECT)
    for (const floor of FLOORS(2, 9)) {
      const plan = loaded[`Б-${floor}`]
      expect(plan.drawing).toBe('/img/mn-plan-line-2400.webp')
      expect(plan.pxPerUnit).toBe(2)
      expect(plan.pxPerUnit).toBe(2400 / plan.imageWidth)
      expect(plan.areas).toBe(false)
      expect(plan.note).toBe('Планът на блок Б с площите на стаите предстои.')
      expect(plan.className).toBe('plan--mn plan--line')
      // Its own, the mirror image of block А's (mnogofamilna.floors.test.js).
      expect(plan.shapes).toBe(mnFloors[1].shapes)
      expect(plan.shapes).not.toEqual(mnFloors[0].shapes)
      expect(plan.shapes.every((shape) => shape.badge)).toBe(true)
    }
  })

  it('give the attic no drawing, no shapes, and its line', async () => {
    for (const loaded of [plans.plansOf(MN_PROJECT), await plans.loadPlans(MN_PROJECT)]) {
      for (const block of ['А', 'Б']) {
        const plan = loaded[`${block}-10`]
        expect(plan.drawing).toBeNull()
        expect(plan.shapes).toEqual([])
        expect(plan.areas).toBe(false)
        expect(plan.note).toBe('Планът на таванския етаж с площите на стаите предстои.')
        expect(plan.floorWord({ floor: 10 })).toBe('тавански')
      }
    }
  })

  // A block page's rows draw each floor's mini plan from the data alone
  // (MnBlockPage.jsx), with planGeometry.js's planOf, the one composition
  // plans.js gives the dialogs too, less the drawing: a field PlanSvg comes
  // to read is in both (M3's deferred minor; M4 Task 7).
  it('compose a floor’s plan as a block page’s rows do, but for the drawing and the chunk’s look', async () => {
    const { planOf } = await import('./planGeometry')
    for (const key of ['А-2', 'Б-9', 'А-10']) {
      const [block, floor] = key.split('-')
      expect(planOf(MN_PROJECT.plans, block, Number(floor))).toEqual(plans.plansOf(MN_PROJECT)[key])
    }
    const data = { ...MN_PROJECT.plans, ...(await MN_PROJECT.loadPlans()) }
    const loaded = await plans.loadPlans(MN_PROJECT)
    for (const key of ['А-2', 'Б-9', 'А-10']) {
      const [block, floor] = key.split('-')
      expect(planOf(data, block, Number(floor))).toEqual(loaded[key])
    }
  })
})

describe('Golden Residence’s plans, a chunk of their own', () => {
  it('are not on the project, and not there before they load', () => {
    for (const key of ['plans', 'unitNumber', 'floorMeta', 'floorPlan']) expect(GR_PROJECT).not.toHaveProperty(key)
    expect(plans.plansOf(GR_PROJECT)).toBeUndefined()
    expect(plans.hasPlans(GR_PROJECT)).toBe(false)
  })

  it('gives each floor its own sheet, with its 12 apartments’ outlines and badges', async () => {
    const loaded = await plans.loadPlans(GR_PROJECT)
    expect(plans.hasPlans(GR_PROJECT)).toBe(true)
    expect(plans.plansOf(GR_PROJECT)).toBe(loaded)
    expect(Object.keys(loaded)).toEqual(Object.keys(sheets))
    expect(loaded['А-5'].drawing).toBe('/img/gr-sheet-a5-1452.webp')
    expect(loaded['А-1'].drawing).toBe('/img/gr-sheet-a1-1757.webp')
    expect(loaded['А-1'].drawing).not.toBe(loaded['А-5'].drawing)
    for (const [key, sheet] of Object.entries(sheets)) {
      const plan = loaded[key]
      expect(plan.drawing, key).toBe(drawingOf(grSheets[sheet.image]))
      expect([plan.imageWidth, plan.imageHeight], key).toEqual([sheet.width, sheet.height])
      expect(plan.pxPerUnit, key).toBe(1)
      expect(plan.digitPx, key).toBe(sheet.digitPx)
      expect(plan.areas, key).toBe(true)
      expect(plan.note, key).toBeNull()
      // By suffix: a JSON object lists „10“–„12“ before „01“.
      expect(plan.shapes, key).toHaveLength(12)
      expect(plan.shapes.map(({ unitSuffix }) => unitSuffix), key).toEqual(Object.keys(sheet.units).sort())
      for (const shape of plan.shapes) {
        expect(shape.type).toBe('apartment')
        expect(shape.polygons).toEqual(sheet.units[shape.unitSuffix].polygons)
        expect(shape.badge).toEqual(sheet.units[shape.unitSuffix].badge)
        expect(shape.zoomed).toEqual(sheet.units[shape.unitSuffix].zoomed)
      }
    }
  })

  it('bring their numbers and the кота the drawings give', async () => {
    const loaded = await plans.loadPlans(GR_PROJECT)
    expect(loaded['А-5'].unitNumber({ floor: 5, suffix: '01' })).toBe('501')
    expect(loaded['А-1'].floorMeta({ block: 'А', floor: 1 })).toBe('кота +3,06')
    expect(loaded['Б-1'].floorMeta({ block: 'Б', floor: 1 })).toBeNull()
    expect(loaded['А-2'].floorMeta({ block: 'А', floor: 2 })).toBeNull()
  })
})
