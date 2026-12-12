// @vitest-environment node
import { JSDOM } from 'jsdom'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { goOffline } from '../../../tests/contracts/site'
import App from '../../root'
import About, { handle } from '../../routes/about'

// The build prerenders За нас in Node, and that HTML is the final visual
// state until the JS runs (polish spec §4): the H1 over the wall, the story,
// the works, the legacy sections. Nothing in the opening is hidden by markup:
// what waits for the zoom (the full photograph, the line after it) waits in
// CSS, under the motion gate (about.css).

const PATH = '/about'
const routes = () => [{ path: '/', Component: App, children: [{ path: PATH.slice(1), Component: About, handle }] }]
const page = () => <RouterProvider router={createMemoryRouter(routes(), { initialEntries: [PATH] })} />
const prerender = () => renderToString(page()).replaceAll('<!-- -->', '')
const parse = (html) => new JSDOM(html).window.document
const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()

beforeEach(() => {
  goOffline()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('renders with no window, as the build does', () => {
  expect(typeof window).toBe('undefined')
  expect(prerender()).toContain('реклама за майстора')
})

it('frames the page with the header over its opening, the wall', () => {
  expect(handle).toEqual({})
})

it('prerenders one H1, the motto, in two lines that part at the seam', () => {
  const d = parse(prerender())
  const h1s = d.querySelectorAll('h1')
  expect(h1s).toHaveLength(1)
  expect(textOf(h1s[0])).toBe('Добрата работа – реклама за майстора')
  // The dash keeps to its word: on a narrow phone it stood alone on a line.
  expect(h1s[0].querySelector('.wl__l').textContent).toBe('Добрата работа\u00a0–')
  expect(textOf(h1s[0].querySelector('.wl__r'))).toBe('реклама за майстора')
})

it('prerenders the wall: 35 photographs, the eighteenth its centre', () => {
  const d = parse(prerender())
  const tiles = [...d.querySelectorAll('.wl__grid > .wl__t')]
  expect(tiles).toHaveLength(35)
  expect(tiles.findIndex((tile) => tile.classList.contains('wl__t--c'))).toBe(17)
  for (const tile of tiles) expect(tile.querySelector('img')).not.toBeNull()
  // The page's first paint is its words (the LCP): every tile is a small file
  // at the lowest priority, fetched as the browser lays out, never ahead of
  // them; the full-size photograph only the zoom shows is not in the page
  // until the zoom is ready (Wall.jsx), so it costs no first load, and never
  // covers the wall where the zoom cannot run.
  for (const img of d.querySelectorAll('.wl__grid img')) {
    expect(img.getAttribute('loading')).toBe('lazy')
    expect(img.getAttribute('fetchpriority')).toBe('low')
  }
  expect(d.querySelector('.wl__full img')).toBeNull()
})

// Client feedback, 2026-12: the wall stands in the theme's own colours, by
// day in the light theme (about.css).
it('keeps no dark island on the wall', () => {
  const top = parse(prerender()).querySelector('#top')
  expect(top.classList.contains('dark')).toBe(false)
  expect(top.querySelector('.dark')).toBeNull()
})

it('hides nothing in the opening by markup', () => {
  const top = parse(prerender()).querySelector('#top')
  for (const el of top.querySelectorAll('*')) {
    expect(el.hasAttribute('hidden'), el.className).toBe(false)
    expect(el.getAttribute('style') ?? '', el.className).not.toMatch(/opacity:\s*0|visibility:\s*hidden/)
  }
})

// A stack's two back photographs show only their edges on a phone, where the
// stack rests: a phone asks for them at half the screen's width, and for the
// front one at the stack's (a lighter first load, polish Task 7). On a
// desktop all three fan out as the track slides, and are asked for alike.
it('asks a phone for the stacks’ back photographs at half the screen', () => {
  const d = parse(prerender())
  const photos = [...d.querySelectorAll('#obekti .trk__ph')]
  expect(photos).toHaveLength(21)
  for (const ph of photos) {
    const wanted = ph.getAttribute('data-n') === '0' ? '(max-width: 900px) 86vw, 39vw' : '(max-width: 900px) 50vw, 39vw'
    for (const source of ph.querySelectorAll('source')) expect(source.getAttribute('sizes'), ph.getAttribute('data-n')).toBe(wanted)
  }
})

// The story's last photograph, the finished building, is as wide as a phone's
// screen (about.css), the two before it half that.
it('asks a phone for the story’s last photograph at the screen’s width', () => {
  const d = parse(prerender())
  const sizes = [...d.querySelectorAll('#istoriya .og__ph')].map((ph) => ph.querySelector('source').getAttribute('sizes'))
  expect(sizes).toEqual(['(max-width: 900px) 50vw, 32vw', '(max-width: 900px) 50vw, 32vw', '(max-width: 900px) 100vw, 32vw'])
})

it('prerenders the story with the contract’s sentence, the seven works and the legacy sections', () => {
  const d = parse(prerender())
  expect(textOf(d.querySelector('#istoriya'))).toMatch(/основана през месец септември 2008/)
  expect(d.querySelectorAll('#obekti .trk__p')).toHaveLength(7)
  for (const id of ['uslugi', 'cennosti', 'misiya', 'rabota']) expect(d.getElementById(id), id).not.toBeNull()
})
