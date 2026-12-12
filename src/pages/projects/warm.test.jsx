import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { loadSurfaces } from '../../explorer/loadSurfaces'
import { buildModel } from '../../explorer/model'
import { GR_PROJECT } from '../../explorer/projects/gr'
import { MN_UNITS } from '../../explorer/projects/mn.units'
import { snapshotData } from '../../explorer/testing'
import { BUILDINGS } from './buildings'
import FloorLedger from './FloorLedger'
import FreeList from './FreeList'

// A floor's row and an apartment's open on their building's page in its
// explorer's dialogs, a chunk of their own (src/explorer/loadSurfaces.js).
// Продажби starts loading it as a pointer comes to a row, presses it, or the
// focus reaches it, never before, so the page can come with the floor open
// (src/explorer/ExplorerContext.jsx) and the doors open on its plan.

vi.mock('../../explorer/loadSurfaces', () => ({ loadSurfaces: vi.fn(), loadedSurfaces: () => null }))

const MODELS = { gr: buildModel(snapshotData(), GR_PROJECT), mn: buildModel(MN_UNITS.modelData({ origin: null }), MN_UNITS) }
const BOTH = BUILDINGS.map((building) => ({ building, model: MODELS[building.key] }))
const asked = () => vi.mocked(loadSurfaces).mock.calls.map(([project]) => project.id)
// Whether the plans it asked for are there to load: a project's, not its
// apartments alone (MN_UNITS).
const withPlans = () => vi.mocked(loadSurfaces).mock.calls.every(([project]) => typeof project.loadPlans === 'function')
const ALL = { building: null, type: null, band: null }
const show = (element) => render(<MemoryRouter>{element}</MemoryRouter>)

beforeEach(() => {
  // A load that fails is asked for again, and said, as the floor opens.
  vi.mocked(loadSurfaces).mockReset().mockRejectedValue(new Error('offline'))
})

it.each([
  ['a pointer comes to them', (row) => fireEvent.pointerEnter(row.parentElement.closest('.ff__stage'))],
  ['a finger presses one', (row) => fireEvent.pointerDown(row)],
  ['the focus reaches one', (row) => fireEvent.focus(row)],
])('the floors start loading their building’s dialogs as %s', async (_, comes) => {
  show(<FloorLedger buildings={BOTH} />)
  expect(asked()).toEqual([])
  comes(document.querySelector('#etazhi a.flr'))
  expect(asked()).toEqual(['golden-residence'])

  vi.mocked(loadSurfaces).mockClear()
  fireEvent.click(screen.getByRole('button', { name: /^Многофамилна сграда/ }))
  comes(document.querySelector('#etazhi a.flr'))
  await vi.waitFor(() => expect(asked()).toEqual(['mnogofamilna-sgrada']))
  expect(withPlans()).toBe(true)
})

it.each([
  ['a pointer comes to it', fireEvent.pointerEnter],
  ['a finger presses it', fireEvent.pointerDown],
  ['the focus reaches it', fireEvent.focus],
])('a free apartment starts loading its building’s dialogs as %s', async (_, comes) => {
  const { rerender } = show(<FreeList buildings={BOTH} filter={{ ...ALL, building: 'gr' }} onFilter={() => {}} />)
  expect(asked()).toEqual([])
  comes(document.querySelector('#svobodni a.fl__row'))
  expect(asked()).toEqual(['golden-residence'])

  vi.mocked(loadSurfaces).mockClear()
  rerender(<MemoryRouter><FreeList buildings={BOTH} filter={{ ...ALL, building: 'mn' }} onFilter={() => {}} /></MemoryRouter>)
  comes(document.querySelector('#svobodni a.fl__row'))
  await vi.waitFor(() => expect(asked()).toEqual(['mnogofamilna-sgrada']))
  expect(withPlans()).toBe(true)
})
