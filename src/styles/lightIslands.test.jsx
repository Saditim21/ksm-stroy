import { render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { goOffline, renderSiteAt } from '../../tests/contracts/site'
import VideoBand from '../components/ui/VideoBand'
import grImages from '../data/images/golden-residence.json'

// Client feedback, 2026-12: in the light theme everything is light. The
// photographs stand by day and unveiled, or under the page's own ground, and
// their words on that ground, so no section of a page keeps the dark theme's
// values (`.dark`, src/index.css). A film band is the one thing that does: its
// type is white over the moving picture.

beforeEach(() => {
  goOffline()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// Each page with a part of it to wait for.
it.each([
  ['/', '#uslugi'],
  ['/about', '.wl'],
  ['/projects', '.gw'],
  ['/projects/golden-residence', '.grhero'],
  ['/projects/golden-residence/block-a', '.fp'],
  ['/projects/mnogofamilna-sgrada', '.mnhero'],
  ['/projects/mnogofamilna-sgrada/block-a', '.fp'],
  ['/contact', '.ask__media'],
  ['/blog', '.wk'],
  ['/eu-proekt', 'h1'],
  ['/nowhere', '.lost'],
])('no section of a real page is a dark island: %s', async (path, selector) => {
  renderSiteAt(path)
  await waitFor(() => expect(document.querySelector(selector)).not.toBeNull(), { timeout: 15000 })
  expect([...document.querySelectorAll('.dark')].map((element) => element.className)).toEqual([])
}, 30000)

it('a film band keeps its own', () => {
  const film = { av1: '/film/hero.av1.mp4', h264: '/film/hero.mp4' }
  const poster = { mobile: grImages['gr-hero-mobile'], desktop: grImages['gr-hero-desktop'] }
  const { container } = render(<VideoBand sources={{ mobile: film, desktop: film }} poster={poster} alt="" />)
  expect(container.firstElementChild).toHaveClass('dark')
})
