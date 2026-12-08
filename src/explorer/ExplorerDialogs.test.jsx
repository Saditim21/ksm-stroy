import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockMatchMedia } from '../test/media'
import { tap } from '../test/pointer'
import { loadSurfaces } from './loadSurfaces'
import { GR_PROJECT } from './projects/gr'
import { ExplorerTestProvider, named, RailsExplorer, snapshotAvailability } from './testing'

// Spec §7.6: closing gives the focus back to what opened the stage, on a page
// whose facade has rails (RailsExplorer: Многофамилна's, until its pages take
// the floor picker, whose own cases are FloorPicker.test.jsx's). A floor
// opened from a panel's plan or from the sheet hands on the floor's rail
// (ruling C7.2): the plan is hidden from assistive technology, and the
// sheet's button turns inert as the sheet gives way.

let availability
vi.mock('../data/availability/useAvailability', () => ({ useAvailability: () => availability }))

const rail = (block, floor) => screen.getByRole('button', { name: new RegExp(`^Блок ${block}, етаж ${floor}[:.]`) })
const facade = () => document.querySelector('#explorer .fx')
const renderExplorer = (path) => render(
  <ExplorerTestProvider project={GR_PROJECT} path={path}>
    <RailsExplorer />
  </ExplorerTestProvider>,
)
// A phone's media, or a desktop's.
let restore
const onPhone = () => {
  restore = mockMatchMedia({ coarse: true })
  window.matchMedia('(max-width: 900px)').matches = true
}

beforeAll(() => loadSurfaces(GR_PROJECT))
beforeEach(() => {
  availability = snapshotAvailability()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  restore?.()
  restore = undefined
})

describe('the focus after the stage, where the facade has rails', () => {
  it('goes back to the rail of a floor opened from the edge panel’s plan', () => {
    restore = mockMatchMedia({ fine: true })
    vi.useFakeTimers()
    renderExplorer('/')
    fireEvent.pointerOver(rail('А', 5), { pointerType: 'mouse' })
    fireEvent.click(document.querySelector('.fxp--a g[data-suffix="02"] .u-hit'))
    act(() => vi.advanceTimersByTime(900))
    expect(screen.getByRole('dialog', { name: 'А 502' })).toBeInTheDocument()

    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(rail('А', 5))
  })

  it('goes back to the rail of a floor opened from the phone’s sheet', async () => {
    onPhone()
    renderExplorer('/')
    tap(rail('А', 4))
    fireEvent.click(within(document.querySelector('.sheet')).getByRole('button', { name: 'Отворете плана' }))
    const stage = screen.getByRole('dialog', { name: named('Блок А · Етаж 4') })
    expect(document.querySelector('.sheet')).toHaveAttribute('inert')

    fireEvent.click(within(stage).getByRole('button', { name: 'Към сградата' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(rail('А', 4))
  })

  // Spec §7.6, §7.10 on a phone: a deep link's stage has no opener, so its
  // floor's rail takes the focus back. A phone shows one block, and the other
  // block's rails are off screen (explorer.css: display none, so they take no
  // focus), so the facade turns to the stage's block first. A rail that still
  // takes no focus leaves it on the block switch, never on the page's body.
  // jsdom applies no stylesheet: refuseFocus() turns the focus away from the
  // rails it names, as Chrome does from rails it does not render.
  describe('on a phone, after a deep link to the block the facade does not show', () => {
    const HIDDEN_RAILS = '.fx[data-block="А"] .fx__rail--b, .fx[data-block="Б"] .fx__rail--a'
    function refuseFocus(selector) {
      const focus = HTMLElement.prototype.focus
      vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function focusIfShown(options) {
        if (!this.closest(selector)) focus.call(this, options)
      })
    }
    async function closeDeepLinkedStage() {
      onPhone()
      renderExplorer('/?floor=Б-5')
      const stage = await screen.findByRole('dialog', { name: named('Блок Б · Етаж 5') })
      expect(facade()).toHaveAttribute('data-block', 'А')

      fireEvent.click(within(stage).getByRole('button', { name: 'Към сградата' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    }

    it('turns the facade to the stage’s block, and gives that floor’s rail the focus', async () => {
      refuseFocus(HIDDEN_RAILS)
      await closeDeepLinkedStage()

      expect(facade()).toHaveAttribute('data-block', 'Б')
      expect(screen.getByRole('button', { name: /^Блок\sБ$/ })).toHaveAttribute('aria-pressed', 'true')
      expect(document.activeElement).toBe(rail('Б', 5))
    })

    it('leaves the focus on the block switch when the rail cannot take it', async () => {
      refuseFocus('.fx__cnt')
      await closeDeepLinkedStage()

      expect(facade()).toHaveAttribute('data-block', 'Б')
      expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Блок\sБ$/ }))
    })
  })
})
