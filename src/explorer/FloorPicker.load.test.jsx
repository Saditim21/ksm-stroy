import { act, fireEvent, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { ExplorerProvider } from './ExplorerContext'
import FloorPicker from './FloorPicker'
import { GR_PROJECT } from './projects/gr'
import { snapshotAvailability } from './testing'

// The floor view is a chunk of its own (surfaces.js), with the project's
// plans. The picker loads them as it nears the screen, and as a pointer, a
// finger or the focus first comes into it, so the first floor opens without
// a wait. loadSurfaces shares one load, so asking again costs nothing.
//
// Here loadSurfaces is a stand-in whose load never ends, and the observer
// reports what the test says.

const load = vi.hoisted(() => vi.fn())
vi.mock('./loadSurfaces', () => ({ loadSurfaces: load, loadedSurfaces: () => null }))
vi.mock('../data/availability/useAvailability', () => ({ useAvailability: () => snapshotAvailability() }))

let observers
beforeEach(() => {
  load.mockReset()
  load.mockReturnValue(new Promise(() => {}))
  observers = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(report, options) {
      Object.assign(this, { report, options, disconnect: vi.fn() })
      observers.push(this)
    }
    observe(element) {
      this.element = element
    }
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function renderPicker() {
  const { unmount } = render(
    <MemoryRouter>
      <ExplorerProvider project={GR_PROJECT}>
        <FloorPicker />
      </ExplorerProvider>
    </MemoryRouter>,
  )
  return { picker: document.querySelector('.fp'), unmount }
}

it('loads the floor view’s chunk as the picker comes within 600 px below the screen', () => {
  const { picker, unmount } = renderPicker()
  const [observer] = observers
  expect(observers).toHaveLength(1)
  expect(observer.element).toBe(picker)
  expect(observer.options.rootMargin).toBe('0px 0px 600px 0px')
  act(() => observer.report([{ isIntersecting: false }]))
  expect(load).not.toHaveBeenCalled()

  act(() => observer.report([{ isIntersecting: true }]))
  expect(load).toHaveBeenCalledWith(GR_PROJECT)
  unmount()
  expect(observer.disconnect).toHaveBeenCalled()
})

it.each([
  ['a pointer coming over it', (picker) => fireEvent.pointerEnter(picker, { pointerType: 'mouse' })],
  ['a touch on the building', (picker) => fireEvent.pointerDown(picker.querySelector('.fx [data-k="А-7"]'), { pointerType: 'touch' })],
  ['the focus coming to a row', (picker) => act(() => picker.querySelector('.flr[data-k="А-7"]').focus())],
])('loads it on %s', (_, come) => {
  const { picker } = renderPicker()
  expect(load).not.toHaveBeenCalled()
  come(picker)
  expect(load).toHaveBeenCalledWith(GR_PROJECT)
})

// Opening a floor asks again, and says so if that fails too
// (ExplorerContext.jsx).
it('lets a load that fails go quietly', async () => {
  load.mockImplementation(() => Promise.reject(new Error('offline')))
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
  const { picker } = renderPicker()
  fireEvent.pointerEnter(picker, { pointerType: 'mouse' })
  await act(async () => {})
  expect(load).toHaveBeenCalledTimes(1)
  expect(errors).not.toHaveBeenCalled()
})
