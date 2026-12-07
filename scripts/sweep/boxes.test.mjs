// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { boxesFor, PAGE_BOXES } from './boxes.mjs'

describe('boxesFor', () => {
  it('measures the whole page on a plain route', () => {
    expect(boxesFor('/projects/golden-residence/block-a')).toBe(PAGE_BOXES)
  })

  it('measures only the floor view when a floor is open', () => {
    expect(boxesFor('/projects/golden-residence/block-a?floor=5')).toBe('.ps')
  })

  it('measures only the apartment view when a unit is open', () => {
    expect(boxesFor('/projects/golden-residence/block-a?floor=5&unit=А%20502')).toBe('.up')
  })
})
