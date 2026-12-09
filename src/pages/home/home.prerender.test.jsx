// @vitest-environment node
import { JSDOM } from 'jsdom'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { goOffline } from '../../../tests/contracts/site'
import App from '../../root'
import { availabilityPreload } from '../../data/availability/useAvailability'
import buildings from '../../data/images/buildings.json'
import grImages from '../../data/images/golden-residence.json'
import mnNight from '../../data/images/mn-night.json'
import { DISPLAY_FONT_PRELOADS } from '../../utils/fontLinks'
import Home, { handle } from '../Home'

// The build prerenders Home in Node, where there is no window, and that HTML
// is the final visual state until the JS runs (plan, global rules; spec §5.5,
// §6.2): the page's one H1, both pictures of each half, the dated
// Многофамилна count, the intro's doors, every section and the inquiry's
// empty form are in it, the Golden Residence count is `—`, and nothing starts
// hidden, faded or moved: the opening's motion is CSS under the gate
// (home.css), the rest is GSAP's after the load. This file
// renders as the build does, in Node; the HTML is then only read (jsdom's
// parser, no window of its own). The hydration of that HTML is
// home.hydration.test.jsx's.

const routes = () => [{ path: '/', Component: App, children: [{ index: true, Component: Home, handle }] }]
const page = () => <RouterProvider router={createMemoryRouter(routes(), { initialEntries: ['/'] })} />
// React separates neighbouring text nodes with an empty comment.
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
  expect(prerender()).toContain('КСМ Строй: апартаменти в две нови сгради в София')
})

// Spec M3 §6.6: the Многофамилна half leads to its page, „Изберете
// апартамент“, its count dated as before. Each half is named by its own
// words (WCAG 2.5.3), so no aria-label; CSS shows one of the action's two
// words.
it('prerenders the page’s one H1, the dated Многофамилна count and the intro’s doors', () => {
  const html = prerender()
  const doc = parse(html)

  expect(doc.querySelectorAll('h1')).toHaveLength(1)
  expect(doc.querySelector('h1').textContent).toBe('КСМ Строй: апартаменти в две нови сгради в София')
  expect(doc.querySelector('h1').className).toBe('sr-only')
  expect(html).toContain('class="intro-doors"')
  expect(textOf(doc.querySelector('.half--mn .half__name'))).toBe('Многофамилна сграда')
  expect(textOf(doc.querySelector('.half--mn .half__count'))).toBe('16 свободни от 144 ж.к. Връбница-1 · към 01.12.2025')
  expect(doc.querySelector('.half--mn').hasAttribute('aria-label')).toBe(false)
  expect(doc.querySelector('.half--mn').getAttribute('href')).toBe('/projects/mnogofamilna-sgrada')
  expect(textOf(doc.querySelector('.half--mn .half__cta'))).toBe('Изберете апартамент Вижте')
})

// The Golden Residence count arrives at hydration (spec §9): `—` until then.
// The teaser's floor picker too (client feedback 2026-12, B4): its block
// tabs, its room types and its floors' words, each row a link to its floor,
// which works without script.
it('prerenders the Golden Residence count as —, its half named by its words', () => {
  const doc = parse(prerender())
  const half = doc.querySelector('section.hero a.half--gr')

  expect(textOf(half.querySelector('.half__count'))).toBe('— свободни от 192 жк Левски Г, София')
  expect(half.hasAttribute('aria-label')).toBe(false)
  const teaser = doc.querySelector('#etazhi')
  expect([...teaser.querySelectorAll('.fp__tabs button')].map(textOf)).toEqual(['Блок А — свободни', 'Блок Б — свободни'])
  expect(textOf(teaser.querySelector('.fp__types'))).toBe('— двустайни · — тристайни · — ателиета')
  expect([...teaser.querySelectorAll('.flr__words')].map(textOf)).toEqual(Array(8).fill('— свободни'))
  expect([...teaser.querySelectorAll('a.flr')].map((row) => row.getAttribute('href')))
    .toEqual([8, 7, 6, 5, 4, 3, 2, 1].map((floor) => `/projects/golden-residence/block-a?floor=${floor}`))
  expect(teaser.querySelectorAll('.fx__cnt, .is-hot')).toHaveLength(0)
})

// Each half serves its building twice (client feedback, 2026-12;
// ThemePicture): on a light sky, shown in the light theme, and at night,
// shown in the dark one, each with its phone crop for a phone held upright.
// The theme picks one in CSS alone. The light pictures take the first
// screen's priorities: Golden Residence's is the page's LCP image, fetched
// first; Многофамилна's at once but at the lowest priority, after it and the
// page's code (spec M3/M4 §10, Home's step 3). The night ones are lazy, so a
// light visitor never downloads them. Every source has the same sizes: a
// crop covers its half of a phone's screen, a wide picture the opening.
it('serves each half a light and a dark picture', () => {
  const doc = parse(prerender())
  const UPRIGHT = '(max-width: 900px) and (max-aspect-ratio: 4/5)'
  const SIZES = `${UPRIGHT} max(100vw, 65vh - 42px), 100vw`
  const largest = (image) => `${image.path}-${image.widths.at(-1)}.webp`
  const served = {
    gr: { light: [buildings['gr-light'], buildings['gr-light-m']], dark: [grImages['gr-dusk'], buildings['gr-dusk-m']] },
    mn: { light: [buildings['mn-light'], buildings['mn-light-m']], dark: [mnNight['mn-dusk'], buildings['mn-dusk-m']] },
  }
  const priorities = { gr: ['eager', 'high'], mn: ['eager', 'low'] }

  for (const half of ['gr', 'mn']) {
    const pictures = [...doc.querySelectorAll(`section.hero a.half--${half} picture`)]
    expect(pictures.map((picture) => picture.className), half).toEqual(['block only-light', 'block only-dark'])
    for (const [picture, theme] of [[pictures[0], 'light'], [pictures[1], 'dark']]) {
      const [wide, crop] = served[half][theme]
      const img = picture.querySelector('img')
      const sources = [...picture.querySelectorAll('source')]
      expect(img.getAttribute('src'), `${half} ${theme}`).toBe(largest(wide))
      expect(img.getAttribute('alt')).toBe('')
      expect(sources.map((source) => source.getAttribute('media'))).toEqual([UPRIGHT, UPRIGHT, null, null])
      expect(sources[1].getAttribute('srcset')).toContain(largest(crop))
      for (const source of sources) expect(source.getAttribute('sizes')).toBe(SIZES)
      expect(['loading', 'fetchpriority'].map((name) => img.getAttribute(name)), `${half} ${theme}`)
        .toEqual(theme === 'light' ? priorities[half] : ['lazy', null])
    }
  }
  expect(doc.querySelector('main img')).toBe(doc.querySelector('section.hero a.half--gr .only-light img'))
})

it('prerenders every section, the first work in the panel and the inquiry’s form ready to fill', () => {
  const doc = parse(prerender())

  expect([...doc.querySelectorAll('main section[id]')].map((section) => section.id))
    .toEqual(['proekti', 'za-nas', 'uslugi', 'obekti', 'etazhi', 'kontakti', 'es-proekt'])
  expect(textOf(doc.querySelector('#obekti .works__cap'))).toBe('Green Life – Paradise Gardens and Town House, гр. Созопол')
  expect(doc.querySelector('#obekti .works__items button').getAttribute('aria-current')).toBe('true')
  const form = doc.querySelector('#kontakti form')
  expect(form.hasAttribute('novalidate')).toBe(true)
  expect(form.hasAttribute('hidden')).toBe(false)
  expect(doc.querySelector('#f-name').getAttribute('aria-invalid')).toBeNull()
  expect(doc.querySelector('#kontakti [role="status"]')).toBeNull()
})

// What an entrance's first frame would write, kept out of the page: an
// element faded out, collapsed, moved away, clipped or hidden (the check the
// legacy pages had, each rebuilt page's prerender test now).
it('starts nothing hidden, faded, moved or clipped', () => {
  const html = prerender()
  const styles = [...html.matchAll(/\sstyle="([^"]*)"/g)].map(([, style]) => style)

  expect(styles.filter((style) => /opacity|transform|translate|scale|clip|visibility|(^|;)\s*(width|height):\s*0/.test(style))).toEqual([])
  expect(html).not.toMatch(/\bopacity-0\b|\binvisible\b/)
})

// Ruling C4.10: Home's preloads, the availability API for the Golden
// Residence count and the upright display face for the buildings' names and
// counts, go out with the document Home is first loaded as, through React's
// preload(), and are never put in the head again by a client-side navigation
// (home.test.jsx). The first screen has no italic word now: its face loads
// when the page sets one, below it.
it('preloads the availability API and the upright display face with the document', () => {
  const doc = parse(prerender())
  const preloads = [...doc.querySelectorAll('link[rel="preload"]')].map((link) => ({
    href: link.getAttribute('href'),
    as: link.getAttribute('as'),
    type: link.getAttribute('type'),
    crossOrigin: link.getAttribute('crossorigin'),
  }))
  for (const { href, as, type } of [availabilityPreload, DISPLAY_FONT_PRELOADS[0]]) {
    expect(preloads).toContainEqual({ href, as, type: type ?? null, crossOrigin: '' })
  }
  expect(preloads.map(({ href }) => href)).not.toContain(DISPLAY_FONT_PRELOADS[1].href)
})
