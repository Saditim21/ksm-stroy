import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { goOffline, renderSiteAt } from '../../../tests/contracts/site'
import { named } from '../../explorer/testing'

// Client feedback 2026-12: from Продажби an apartment is two clicks away. A
// floor's row in „Етаж по етаж“ is a link to the floor on its block's page,
// whose address (?floor) opens the floor view there; a unit in the floor
// view opens the apartment view. Opened as a visitor opens the site
// (tests/contracts/site.jsx), offline, so the numbers are the data built
// into the site, and the floor view's chunk comes when the address asks for
// it, as on a first visit.

// The floor view's row of the unit `label`: its name starts with the label.
const rowOf = (dialog, label) => within(dialog.querySelector('tbody')).getByRole('row', { name: (name) => name.startsWith(`${label} `) })

beforeEach(() => {
  goOffline()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('opens an apartment in two clicks from /projects', async () => {
  renderSiteAt('/projects')
  const ledger = screen.getByRole('region', { name: 'Етаж по етаж' })
  const floor = () => ledger.querySelector('a.flr[data-k="А-5"]')
  // The page has its numbers.
  await waitFor(() => expect(floor().querySelector('.flr__words')).toHaveTextContent(/^(\d+|няма) /), { timeout: 15000 })

  // One: the floor's row, to its block's page, which opens the floor view.
  await userEvent.click(floor())
  await waitFor(() => expect(`${window.location.pathname}${window.location.search}`).toBe('/projects/golden-residence/block-a?floor=5'), { timeout: 15000 })
  const stage = await screen.findByRole('dialog', { name: named('Блок А · Етаж 5') }, { timeout: 15000 })
  await waitFor(() => expect(rowOf(stage, 'А 501')).toBeInTheDocument(), { timeout: 15000 })

  // Two: a unit, which opens the apartment view.
  await userEvent.click(rowOf(stage, 'А 501'))
  expect(await screen.findByRole('dialog', { name: 'А 501' }, { timeout: 15000 })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/projects/golden-residence/block-a')
}, 60000)
