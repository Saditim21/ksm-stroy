import { describe, expect, it } from 'vitest'
import * as model from './model'
import { buildModel, findUnit } from './model'
import { GR_PROJECT } from './projects/gr'
import { stepUnit } from './surfaceModel'
import { snapshotData } from './testing'

// What only the surfaces read from the model (spec §7.7): the unit panel's
// previous and next.

// Spec §7.7: the unit panel's previous and next go round the floor.
describe('stepUnit', () => {
  const m = buildModel(snapshotData(), GR_PROJECT)
  const unit = (label) => findUnit(m, label)

  it('steps to the next and the previous unit on the floor, round from either end', () => {
    expect(stepUnit(m, unit('А 501'), 1).label).toBe('А 502')
    expect(stepUnit(m, unit('А 501'), -1).label).toBe('А 512')
    expect(stepUnit(m, unit('А 512'), 1).label).toBe('А 501')
    expect(stepUnit(m, unit('Б 307'), -1).label).toBe('Б 306')
  })
})

// Ruling FR5: model.js travels in the first-load JS of the Golden Residence
// pages, which have no bytes to spare, so what only an opened floor needs
// stays out of it, in the surfaces' lazy chunk (surfaces.js), and only
// modules of that chunk import it: the dialogs.
describe('the surfaces’ part of the model', () => {
  it('is not in model.js', () => {
    expect(Object.keys(model)).not.toContain('stepUnit')
  })

  it('is imported only by modules of the surfaces’ chunk', () => {
    const sources = import.meta.glob(['../**/*.{js,jsx}', '!../**/*.test.{js,jsx}', '!../test/**'], { query: '?raw', import: 'default', eager: true })
    expect(Object.keys(sources)).toEqual(expect.arrayContaining(['./model.js', './surfaces.js', '../root.jsx']))
    // The modules whose imports name `module`'s file: from './surfaceModel'.
    const importers = (module) => Object.keys(sources).filter((path) => sources[path].includes(`/${module}'`)).sort()
    expect(importers('surfaceModel')).toEqual(['./ExplorerDialogs.jsx', './UnitPanel.jsx'])
  })
})
