// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { isSettled } from './settled.mjs'

describe('isSettled', () => {
  it('is not settled on fewer than two readings', () => {
    expect(isSettled([])).toBe(false)
    expect(isSettled([50])).toBe(false)
  })

  it('is settled when the last two readings differ by under 0.3', () => {
    expect(isSettled([20, 50.1, 50.3])).toBe(true)
    expect(isSettled([50, 50.29])).toBe(true)
  })

  it('is not settled while the readings still move', () => {
    expect(isSettled([30, 50])).toBe(false)
    expect(isSettled([50, 50.31])).toBe(false)
    expect(isSettled([50, 50, 40])).toBe(false)
  })
})
