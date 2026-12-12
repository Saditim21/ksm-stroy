// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { lstarOf, meanLstar } from './lstar.mjs'

describe('lstarOf', () => {
  it('puts white at 100 and black at 0', () => {
    expect(Math.abs(lstarOf(255, 255, 255) - 100)).toBeLessThan(0.1)
    expect(lstarOf(0, 0, 0)).toBe(0)
  })

  it('reads the light and dark grounds of the site', () => {
    expect(Math.abs(lstarOf(0xf6, 0xf2, 0xea) - 95.6)).toBeLessThan(0.3)
    expect(Math.abs(lstarOf(0x0e, 0x0d, 0x0b) - 3.7)).toBeLessThan(0.2)
  })
})

describe('meanLstar', () => {
  it('averages a white and a black pixel to 50', () => {
    const rgba = new Uint8Array([255, 255, 255, 255, 0, 0, 0, 255])
    expect(Math.abs(meanLstar(rgba) - 50)).toBeLessThan(0.1)
  })

  it('reads no pixels as 0', () => {
    expect(meanLstar(new Uint8Array())).toBe(0)
  })
})
