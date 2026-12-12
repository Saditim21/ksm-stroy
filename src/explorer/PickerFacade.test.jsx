import { act, fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { mouseClick, tap } from '../test/pointer'
import PickerFacade from './PickerFacade'
import { GR_PROJECT } from './projects/gr'
import useHotFloor from './useHotFloor'

// The floor picker's building (PickerFacade.jsx; FloorPicker.test.jsx and
// Home's teaser.test.jsx have the rest): one block's floors for the pointer,
// its hot floor the picker's, with nothing for the keyboard and nothing to
// load.

describe('the picker’s building', () => {
  function Picker({ seen, ...props }) {
    const hotState = useHotFloor()
    seen.current = hotState
    return <PickerFacade project={GR_PROJECT} hotState={hotState} {...props} />
  }
  const band = (key) => document.querySelector(`.fx [data-k="${key}"]`)

  it('draws the selected block’s floors, lights the hot one, and opens one on a click', () => {
    const seen = { current: null }
    const onOpenFloor = vi.fn()
    render(<Picker seen={seen} block="Б" onOpenFloor={onOpenFloor} />)
    expect([...document.querySelectorAll('.fx [data-k]')].map((each) => each.dataset.k)).toEqual(['Б-8', 'Б-7', 'Б-6', 'Б-5', 'Б-4', 'Б-3', 'Б-2', 'Б-1'])
    expect(document.querySelectorAll('.fx :is(a, button, [tabindex])')).toHaveLength(0)

    fireEvent.pointerOver(band('Б-3').firstElementChild, { pointerType: 'mouse' })
    expect(seen.current.hot).toMatchObject({ key: 'Б-3', source: 'mouse' })
    expect(band('Б-3')).toHaveClass('is-hot')
    mouseClick(band('Б-3').firstElementChild)
    expect(onOpenFloor.mock.calls).toEqual([['Б', 3]])
  })

  it('never makes a floor hot by touch, and opens it on the first tap', () => {
    const seen = { current: null }
    const onOpenFloor = vi.fn()
    render(<Picker seen={seen} block="А" onOpenFloor={onOpenFloor} />)
    tap(band('А-6').firstElementChild)
    expect(seen.current.hot).toBeNull()
    expect(onOpenFloor.mock.calls).toEqual([['А', 6]])
  })

  // The veiled half is no floor: the one lit before lets go, as it does when
  // the mouse leaves the building.
  it('lets the lit floor go as the mouse comes to the veiled half', () => {
    vi.useFakeTimers()
    try {
      const seen = { current: null }
      render(<Picker seen={seen} block="А" />)
      fireEvent.pointerOver(band('А-6').firstElementChild, { pointerType: 'mouse' })
      fireEvent.pointerOver(document.querySelector('.fx__veil'), { pointerType: 'mouse' })
      expect(seen.current.hot).toMatchObject({ key: 'А-6' })
      act(() => vi.advanceTimersByTime(320))
      expect(seen.current.hot).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  // Where a stylesheet changes the building's crop: Многофамилна's
  // (mn-facade.css), and its block pages' one half (fx--block).
  it('puts its project’s class on its box', () => {
    const facade = { ...GR_PROJECT.facade, className: 'fx--mn fx--block' }
    render(<Picker seen={{ current: null }} block="Б" project={{ ...GR_PROJECT, facade }} />)
    expect(document.querySelector('.fx')).toHaveClass('fx--picker', 'fx--mn', 'fx--block')
  })
})
