import { waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { goOffline, renderSiteAt } from '../../tests/contracts/site'

// Polish spec §5: in the light theme, what sits on photographs keeps the dark
// values (`.dark`, src/index.css), so its words and lines stay readable on the
// picture: Многофамилна's opening, Home's works panel and its services'
// columns (each opens on a darkened photograph, and a touch screen shows them
// all at half strength: the final review's fourth finding), the contact
// form's pictures. За нас's wall is its own page's test (src/pages/about);
// the explorer's dialogs are PlanStage's and UnitPanel's.

beforeEach(() => {
  goOffline()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it.each([
  ['/', '.works__media'],
  ['/', '.svc__cols'],
  ['/projects/mnogofamilna-sgrada', '.mnx'],
  ['/contact', '.ask__media'],
])('%s keeps %s dark in both themes', async (path, selector) => {
  renderSiteAt(path)
  await waitFor(() => expect(document.querySelector(selector)).not.toBeNull(), { timeout: 15000 })
  expect(document.querySelector(selector)).toHaveClass('dark')
}, 30000)

// Client feedback, 2026-12: these open by day, their words on the theme's
// own ground (Продажби's halves too, since Gate B: under their pictures).
it.each([
  ['/', '.hero'],
  ['/projects/golden-residence', '.grhero'],
  ['/projects', '.gw'],
])('%s opens in the theme’s own colours: %s is no dark island', async (path, selector) => {
  renderSiteAt(path)
  await waitFor(() => expect(document.querySelector(selector)).not.toBeNull(), { timeout: 15000 })
  expect(document.querySelector(selector).closest('.dark')).toBeNull()
  expect(document.querySelector(selector).querySelectorAll('.dark')).toHaveLength(0)
}, 30000)
