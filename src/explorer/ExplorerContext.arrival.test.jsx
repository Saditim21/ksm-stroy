import { act, render, screen } from '@testing-library/react'
import { useLayoutEffect } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Arrival } from '../shell/arrival'
import { jumpToId } from '../utils/scroll'
import { ExplorerProvider } from './ExplorerContext'
import { GR_PROJECT } from './projects/gr'
import { LOADING, snapshotAvailability } from './testing'

// How an open floor, or an apartment, comes with a page the app brings
// (src/shell/arrival.js): a row of Продажби, the floor view's other block,
// Back. The browser keeps as layers of the page's change (the doors,
// src/styles/motion.css) only what is on the page as React applies it. So a
// dialog whose chunk is in comes with the page, in its first commit, and the
// doors open on it; any other waits until the change is over. One that came
// during the change lay beneath the page's own layer, and the page's words
// lay over the floor's plan.

let availability
vi.mock('../data/availability/useAvailability', () => ({ useAvailability: () => availability }))
const surfaces = vi.hoisted(() => ({ load: vi.fn(), loaded: vi.fn() }))
vi.mock('./loadSurfaces', () => ({ loadSurfaces: surfaces.load, loadedSurfaces: surfaces.loaded }))
vi.mock('../utils/scroll', async (importOriginal) => ({ ...(await importOriginal()), jumpToId: vi.fn() }))

const html = document.documentElement
const held = () => html.hasAttribute('data-eu-hold')
const dialogs = () => screen.queryByRole('dialog')?.textContent ?? null
const settle = () => act(async () => {})

// The dialogs' stand-in: names what the address asks for, and notes what it is
// told of its arrival as it mounts.
let told
function Dialog({ arriving, children }) {
  useLayoutEffect(() => {
    told.push(arriving.current)
  }, [arriving])
  return <div role="dialog">{children}</div>
}
function ExplorerDialogs({ state, arriving }) {
  const { stage, unitId } = state
  return stage || unitId ? <Dialog arriving={arriving}>{stage ? `${stage.block}-${stage.floor}` : unitId}</Dialog> : null
}
const MODULE = { ExplorerDialogs }

// What the page's first commit has, read by a sibling after the provider:
// its layout effect runs after all of the provider's.
let first
function AfterTheProvider() {
  useLayoutEffect(() => {
    first = { dialogs: dialogs(), held: held(), jumped: vi.mocked(jumpToId).mock.calls.length }
  }, [])
  return null
}

// Block А's page at `query`, as it arrives (`arrival`).
function arrive(arrival, query = '?floor=5') {
  return render(
    <MemoryRouter initialEntries={[`/projects/golden-residence/block-a${query}`]}>
      <Arrival value={arrival}>
        <ExplorerProvider project={GR_PROJECT} routeBlock="А">
          <section id="explorer" />
        </ExplorerProvider>
        <AfterTheProvider />
      </Arrival>
    </MemoryRouter>,
  )
}

// The doors, still on the page until finish().
function doorsUnderWay() {
  let finish
  const finished = new Promise((resolve) => { finish = resolve })
  document.getAnimations = () => [{ effect: { pseudoElement: '::view-transition-new(root)' }, finished }]
  return () => act(async () => finish())
}

beforeEach(() => {
  told = []
  first = null
  availability = snapshotAvailability()
  surfaces.loaded.mockReset().mockReturnValue(MODULE)
  surfaces.load.mockReset().mockResolvedValue(MODULE)
  vi.mocked(jumpToId).mockClear()
})
afterEach(() => {
  delete document.getAnimations
  html.removeAttribute('data-eu-hold')
})

describe('a dialog whose chunk is in', () => {
  it('comes with the page the doors bring, the EU row held, and the page jumps under it', () => {
    doorsUnderWay()
    arrive('doors')
    expect(first).toEqual({ dialogs: 'А-5', held: true, jumped: 0 })
    expect(vi.mocked(jumpToId).mock.calls).toEqual([['explorer']])
    expect(held()).toBe(true)
  })

  it('so does an apartment alone', () => {
    arrive('doors', '?unit=А 301')
    expect(first).toMatchObject({ dialogs: 'А 301', held: true })
  })

  // The floor view's switch to the other block: the same floor view goes on,
  // in its place, with the EU row over it only if it had it there already.
  it('comes with a page a link brings without the doors, the EU row as it was', () => {
    const { unmount } = arrive('cut')
    expect(first).toMatchObject({ dialogs: 'А-5', held: false })
    expect(vi.mocked(jumpToId).mock.calls).toEqual([['explorer']])
    expect(held()).toBe(false)
    unmount()

    html.toggleAttribute('data-eu-hold', true)
    arrive('cut')
    expect(first).toMatchObject({ dialogs: 'А-5', held: true })
    expect(held()).toBe(true)
  })

  // Back and Forward land nowhere (useFreshArrival): the page is where the
  // reader left it, the floor over it.
  it('comes with a page Back brings, which holds nothing and keeps its place', () => {
    arrive('pop')
    expect(first).toEqual({ dialogs: 'А-5', held: false, jumped: 0 })
    expect(jumpToId).not.toHaveBeenCalled()
    expect(held()).toBe(false)
  })

  // Its way in is the page's own; a dialog opened later has one.
  it('is told how it arrived as it mounts, and only then', () => {
    let state
    surfaces.loaded.mockReturnValue({
      ExplorerDialogs: (props) => {
        state = props.state
        return <ExplorerDialogs {...props} />
      },
    })
    arrive('doors')
    expect(told).toEqual(['doors'])
    act(() => state.closeStage())
    expect(dialogs()).toBeNull()
    act(() => state.openFloor('А', 6))
    expect(dialogs()).toBe('А-6')
    expect(told).toEqual(['doors', null])
  })
})

describe('a dialog that cannot come with the page', () => {
  it('waits for the doors to be over, its chunk asked for and the EU row held at once', async () => {
    surfaces.loaded.mockReturnValue(null)
    const finish = doorsUnderWay()
    arrive('doors')
    await settle()
    expect(first).toMatchObject({ dialogs: null })
    expect(surfaces.load).toHaveBeenCalledTimes(1)
    expect(vi.mocked(jumpToId).mock.calls).toEqual([['explorer']])
    expect(held()).toBe(true)
    expect(dialogs()).toBeNull()

    await finish()
    expect(dialogs()).toBe('А-5')
    expect(told).toEqual([null])
    expect(held()).toBe(true)
  })

  // Its apartment may come with the data, after the page.
  it('so does an apartment the data does not have yet', async () => {
    availability = LOADING
    const finish = doorsUnderWay()
    arrive('doors', '?unit=А 301')
    await settle()
    expect(dialogs()).toBeNull()
    await finish()
    expect(dialogs()).toBe('А 301')
  })

  it('goes with a page left before the doors are over', async () => {
    surfaces.loaded.mockReturnValue(null)
    const finish = doorsUnderWay()
    const { unmount } = arrive('doors')
    await settle()
    unmount()
    await finish()
    expect(dialogs()).toBeNull()
    expect(held()).toBe(false)
  })
})

// The first page hydrates the prerendered HTML, built without the address's
// query, and no change brings it: its dialog comes after its jump, at once.
it('on the app’s first page it comes after the jump', () => {
  arrive(undefined)
  expect(first).toMatchObject({ dialogs: null })
  expect(dialogs()).toBe('А-5')
  expect(told).toEqual([null])
})
