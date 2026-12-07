// @vitest-environment node
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import sources from '../../../scripts/images/sources.json'
import sheets from './gr-sheets.json'

// Golden Residence's sixteen architect sheets, each cropped to the building
// (client feedback §5.6.1; scripts/plans/crops.mjs). The apartments' outlines
// are drawn in the cropped sheet's own pixels, so each is served at exactly
// its crop's size.

const IDS = ['a', 'b'].flatMap((block) => [1, 2, 3, 4, 5, 6, 7, 8].map((floor) => `gr-sheet-${block}${floor}`))

// A PNG's width, as its header gives it.
const widthOf = (png) => readFileSync(png).readUInt32BE(16)

it('holds the sixteen sheets, gr-sheet-a1 to gr-sheet-b8', () => {
  expect(Object.keys(sheets)).toEqual(IDS)
})

it('serves each at its crop’s own size, never wider than its source', () => {
  for (const id of IDS) {
    const { w, h, widths } = sheets[id]
    const { src, crop } = sources.find((entry) => entry.id === id)
    expect(widths, id).toEqual([w])
    expect([w, h], id).toEqual([crop.width, crop.height])
    expect(w, id).toBeLessThanOrEqual(widthOf(src))
  }
})
