// @vitest-environment node
// What the plan scripts share (lib.mjs), and how a block's crop is carried to
// each of its floors (crops.mjs): the client-feedback plan, Task 5.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { CROP, cropOf } from './crops.mjs'
import { applyFit, fitOf, fromNorm, invertFit, loadInk, SHEETS, toNorm } from './lib.mjs'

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
  let ink

  // Black, a see-through black, an RGB mean of 124, one of 125.
  beforeAll(async () => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ksm-ink-'))
    const file = path.join(tmp, 'ink.png')
    const px = Buffer.from([0, 0, 0, 255, 0, 0, 0, 0, 200, 100, 72, 255, 200, 100, 75, 255])
    await sharp(px, { raw: { width: 4, height: 1, channels: 4 } }).png().toFile(file)
    ink = await loadInk(file)
  })
  afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }))

  it('finds dark where the RGB mean is under 125, on white where the sheet is see-through', () => {
    expect([ink.width, ink.height]).toEqual([4, 1])
    expect([0, 1, 2, 3].map((x) => ink.dark(x, 0))).toEqual([true, false, true, false])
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
