import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { goOffline, renderSiteAt } from '../../tests/contracts/site'

// Polish spec §5: in the light theme, what sits on photographs keeps the dark
// values (`.dark`, src/index.css), so its words and lines stay readable on the
// picture: the contact form's pictures. За нас's wall is its own page's test
// (src/pages/about).

beforeEach(() => {
  goOffline()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it.each([
  ['/contact', '.ask__media'],
])('%s keeps %s dark in both themes', async (path, selector) => {
  renderSiteAt(path)
  await waitFor(() => expect(document.querySelector(selector)).not.toBeNull(), { timeout: 15000 })
  expect(document.querySelector(selector)).toHaveClass('dark')
}, 30000)

// Client feedback, 2026-12: these stand by day, their words on the theme's
// own ground (Продажби's halves too, since Gate B: under their pictures), and
// so do Home's services and works, whose photographs stand in frames with
// their words beside them.
it.each([
  ['/', '.hero'],
  ['/', '#uslugi'],
  ['/', '#obekti'],
  ['/projects/golden-residence', '.grhero'],
  ['/projects/mnogofamilna-sgrada', '.mnhero'],
  ['/projects', '.gw'],
])('%s is in the theme’s own colours: %s is no dark island', async (path, selector) => {
  renderSiteAt(path)
  await waitFor(() => expect(document.querySelector(selector)).not.toBeNull(), { timeout: 15000 })
  expect(document.querySelector(selector).closest('.dark')).toBeNull()
  expect(document.querySelector(selector).querySelectorAll('.dark')).toHaveLength(0)
}, 30000)
