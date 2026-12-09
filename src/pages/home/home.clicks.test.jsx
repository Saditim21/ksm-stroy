import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { goOffline, renderSiteAt } from '../../../tests/contracts/site'
import { named } from '../../explorer/testing'

// Client feedback 2026-12 (B4): from Home an apartment is two clicks away, as
// from Продажби (projects.clicks.test.jsx). A floor's row in „Golden
// Residence, етаж по етаж“ opens the floor on Golden Residence's page
// (?floor=А-5), whose address opens the floor view there; a unit in the
// floor view opens the apartment view. Opened as a visitor opens the site
// (tests/contracts/site.jsx), offline, so the numbers are the data built
// into the site, and the floor view's chunk loads from the click.

// The floor view's row of the unit `label`: its name starts with the label.
const rowOf = (dialog, label) => within(dialog.querySelector('tbody')).getByRole('row', { name: (name) => name.startsWith(`${label} `) })
// Where the browser, which follows the router here, says the page is.
const address = () => decodeURIComponent(`${window.location.pathname}${window.location.search}`)

beforeEach(() => {
  goOffline()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('opens an apartment in two clicks from Home', async () => {
  renderSiteAt('/')
  const teaser = screen.getByRole('region', { name: 'Golden Residence, етаж по етаж' })
  const floor = () => teaser.querySelector('a.flr[data-k="А-5"]')
  // The page has its numbers.
  await waitFor(() => expect(floor().querySelector('.flr__words')).toHaveTextContent(/^(\d+|няма) /), { timeout: 15000 })

  // One: the floor's row, to Golden Residence's page, which opens the floor
  // view.
  await userEvent.click(floor())
  await waitFor(() => expect(address()).toBe('/projects/golden-residence?floor=А-5'), { timeout: 15000 })
  const stage = await screen.findByRole('dialog', { name: named('Блок А · Етаж 5') }, { timeout: 15000 })
  await waitFor(() => expect(rowOf(stage, 'А 501')).toBeInTheDocument(), { timeout: 15000 })

  // Two: a unit, which opens the apartment view.
  await userEvent.click(rowOf(stage, 'А 501'))
  expect(await screen.findByRole('dialog', { name: 'А 501' }, { timeout: 15000 })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/projects/golden-residence')
}, 60000)
