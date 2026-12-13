import { describe, expect, it } from 'vitest'
import { BANDS, TYPES, countFree, freeUnits } from './freeUnits'

// Продажби's free apartments (polish spec §3, #svobodni): one building's free
// units, filtered by rooms and a band of floors, from its lowest floor up.

const unit = (block, floor, suffix, type, status = 'available', totalArea = 60) => ({ block, floor, suffix, type, status, totalArea, exposure: '' })
const GR = {
  key: 'gr',
  project: { unitLabel: (u) => `${u.block} ${u.floor}${u.suffix}` },
  model: { units: [unit('Б', 7, '02', '3-стаен'), unit('А', 1, '01', '2-стаен'), unit('А', 1, '02', '', 'available'), unit('А', 2, '01', 'Ателие', 'sold')] },
}
const MN = {
  key: 'mn',
  project: { unitLabel: (u) => `${u.block}-${u.floor - 1}${u.suffix}` },
  model: { units: [unit('Б', 9, '01', '2-стаен'), unit('А', 2, '06', '3-стаен'), unit('А', 3, '01', '3-стаен', 'reserved')] },
}
const BOTH = [GR, MN]
const labels = (list) => list.map((each) => each.label)

describe('freeUnits', () => {
  it('lists the building’s free apartments, from its lowest floor', () => {
    expect(labels(freeUnits(BOTH, { building: 'gr' }))).toEqual(['А 101', 'А 102', 'Б 702'])
    expect(labels(freeUnits(BOTH, { building: 'mn' }))).toEqual(['А-106', 'Б-801'])
  })

  it('names each by its building’s label', () => {
    const [first] = freeUnits(BOTH, { building: 'gr' })
    expect(first).toMatchObject({ label: 'А 101', unit: { type: '2-стаен' } })
  })

  it('filters by rooms and band', () => {
    expect(labels(freeUnits(BOTH, { building: 'gr', type: '3-стаен' }))).toEqual(['Б 702'])
    expect(labels(freeUnits(BOTH, { building: 'gr', band: 'low' }))).toEqual(['А 101', 'А 102'])
    expect(labels(freeUnits(BOTH, { building: 'mn', band: 'high' }))).toEqual(['Б-801'])
    expect(labels(freeUnits(BOTH, { building: 'mn', type: '3-стаен', band: 'high' }))).toEqual([])
  })

  // A unit with no type in the sheet is listed under „all“ only.
  it('leaves a unit with no type out of every type', () => {
    for (const { key } of TYPES.filter((t) => t.key)) expect(labels(freeUnits(BOTH, { building: 'gr', type: key }))).not.toContain('А 102')
  })

  // The other building's list does not wait for it.
  it('is null while the building’s data has not come', () => {
    expect(freeUnits([{ ...GR, model: null }, MN], { building: 'gr' })).toBeNull()
    expect(labels(freeUnits([{ ...GR, model: null }, MN], { building: 'mn' }))).toEqual(['А-106', 'Б-801'])
  })
})

describe('countFree', () => {
  it('counts what a choice would show, the other choices kept', () => {
    expect(countFree(BOTH, { building: 'mn' }, 'type', '3-стаен')).toBe(1)
    expect(countFree(BOTH, { building: 'mn' }, 'building', 'gr')).toBe(3)
    expect(countFree(BOTH, { building: 'mn', type: '3-стаен' }, 'building', 'gr')).toBe(1)
    expect(countFree(BOTH, { building: 'gr' }, 'band', 'mid')).toBe(0)
  })

  it('is null while the data of the building it counts has not come, never a false 0', () => {
    expect(countFree([{ ...GR, model: null }, MN], { building: 'mn' }, 'building', 'gr')).toBeNull()
    expect(countFree([{ ...GR, model: null }, MN], { building: 'gr' }, 'type', '3-стаен')).toBeNull()
    expect(countFree([{ ...GR, model: null }, MN], { building: 'gr' }, 'building', 'mn')).toBe(2)
  })
})

it('names its choices in the page’s words', () => {
  expect(TYPES.map((t) => t.label)).toEqual(['Всички', 'Ателие', 'Двустаен', 'Тристаен'])
  expect(BANDS.map((b) => b.label)).toEqual(['Всеки', '1–3', '4–6', '7 и нагоре'])
})
