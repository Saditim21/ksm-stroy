// @vitest-environment node
import { JSDOM } from 'jsdom'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { goOffline } from '../../../tests/contracts/site'
import App from '../../root'
import { availabilityPreload } from '../../data/availability/useAvailability'
import MnogofamilnaBlock, { handle } from '../../routes/mnogofamilna-block'
import { DISPLAY_FONT_PRELOADS } from '../../utils/fontLinks'

// The build prerenders each Многофамилна block page in Node, where there is
// no window, and that HTML is the final visual state until the JS runs (plan,
// global rules; spec M3 §5.1, §6.5): one H1, the dated snapshot's real
// numbers (never `—`, never a zero), the block's floors in the floor picker,
// rows in words beside the block's own half of the building by day (client
// feedback 2026-12, §5.3), then the inquiry. Rendered as the build does, with
// the block's path as its route's id (src/routes.js); the HTML is then only
// read. Its hydration is mn-block.hydration.test.jsx's.

const pathOf = (id) => `/projects/mnogofamilna-sgrada/${id}`
const page = (id) => {
  const path = pathOf(id)
  const routes = [{ path: '/', Component: App, children: [{ id: path.slice(1), path: path.slice(1), Component: MnogofamilnaBlock, handle }] }]
  return <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
}
// React separates neighbouring text nodes with an empty comment.
const prerender = (id) => renderToString(page(id)).replaceAll('<!-- -->', '')
const parse = (html) => new JSDOM(html).window.document
const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const FLOORS = [10, 9, 8, 7, 6, 5, 4, 3, 2]

beforeEach(() => {
  goOffline()
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('renders with no window, as the build does', () => {
  expect(typeof window).toBe('undefined')
  expect(prerender('block-a')).toContain('Многофамилна сграда')
})

// The snapshot of 01.12.2025 (spec M3 §2): block А has 4 free, 4 reserved
// and 64 sold; block Б 12, 2 and 58.
describe.each([
  {
    id: 'block-a',
    letter: 'А',
    counts: ['4 свободни', '4 резервирани', '64 продадени', '0 блокирани'],
    tabs: [['Блок А 4 свободни', 'true', null], ['Блок Б 12 свободни', null, pathOf('block-b')]],
  },
  {
    id: 'block-b',
    letter: 'Б',
    counts: ['12 свободни', '2 резервирани', '58 продадени', '0 блокирани'],
    tabs: [['Блок А 4 свободни', null, pathOf('block-a')], ['Блок Б 12 свободни', 'true', null]],
  },
])('/projects/mnogofamilna-sgrada/$id', ({ id, letter, counts, tabs }) => {
  const doc = () => parse(prerender(id))

  // Spec M3 §6.5: „Многофамилна сграда, блок *А*“, the block bound to its
  // letter (M3 §4.5).
  it('prerenders one H1, „Многофамилна сграда, блок А“, its letter in italics', () => {
    const html = doc()
    const h1 = html.querySelector('h1')

    expect(html.querySelectorAll('h1')).toHaveLength(1)
    expect(textOf(h1)).toBe(`Многофамилна сграда, блок ${letter}`)
    expect(h1.textContent).toContain(`блок\u00A0${letter}`)
    expect(textOf(h1.querySelector('em'))).toBe(letter)
  })

  // The concept's H1 rises line by line (js/mnogofamilna-block-a.js:101-102;
  // M3's deferred minor, MnBlockPage.jsx:98-99): its words stand in masks of
  // their own, side by side, at the title's own break points, so it breaks
  // where it always did and each line rises with its words (mn-block.css).
  it('sets the H1’s words in masks of their own, where it may break', () => {
    const h1 = doc().querySelector('h1')

    expect([...h1.children].map((mask) => [mask.className, textOf(mask)])).toEqual([
      ['line-mask', 'Многофамилна'],
      ['line-mask', 'сграда,'],
      ['line-mask', `блок ${letter}`],
    ])
    for (const mask of h1.children) expect(mask.querySelectorAll(':scope > .split-line')).toHaveLength(1)
  })

  it('leads back to the building before its H1', () => {
    const html = doc()
    const back = [...html.querySelectorAll('main a')].find((link) => textOf(link) === 'Към Многофамилна сграда')

    expect(back.getAttribute('href')).toBe('/projects/mnogofamilna-sgrada')
    expect(back.compareDocumentPosition(html.querySelector('h1')) & 4).toBeTruthy()
  })

  // Spec M3 §6.5: the head's other side, the block's facts, its counts by
  // status and the date they are from.
  it('states the block’s facts, its counts by status and their date', () => {
    const head = doc().querySelector('.bp')

    const facts = head.querySelector('.bp__facts')
    expect(textOf(facts)).toBe('72 апартамента · 9 етажа (2–10) · 8 на етаж')
    expect(facts.textContent).toBe('72\u00A0апартамента · 9\u00A0етажа (2–10) · 8\u00A0на етаж')
    expect([...head.querySelectorAll('.legend .st')].map(textOf)).toEqual(counts)
    expect(textOf(head.querySelector('.mbh__date'))).toBe('По данни към 01.12.2025.')
    expect(head.textContent).not.toMatch(/—/)
  })

  // Client feedback 2026-12, §5.3: the rows of the building's own page, for
  // this block: links to its floors here, so they work without script.
  it('runs floors 10 to 2 as rows, the attic named', () => {
    const rows = [...doc().querySelectorAll('#explorer a.flr')]

    expect(rows).toHaveLength(9)
    expect(rows.map((row) => textOf(row.querySelector('.flr__n')))).toEqual(['Етаж 10 тавански', ...FLOORS.slice(1).map((floor) => `Етаж ${floor}`)])
    expect(rows.map((row) => row.getAttribute('href'))).toEqual(FLOORS.map((floor) => `${pathOf(id)}?floor=${floor}`))
    for (const row of rows) {
      expect(textOf(row.querySelector('.flr__units')), row.dataset.k).toBe('8 апартамента')
      expect(textOf(row.querySelector('.flr__words')), row.dataset.k).not.toMatch(/—/)
    }
  })

  // No squares (client feedback 2026-12, §5.11 #3): the rows' mini plans went
  // with the old rows.
  it('draws no plan in its rows', () => {
    expect(doc().querySelectorAll('#explorer svg.plan, .mbr')).toHaveLength(0)
  })

  it('offers its own block in place and links the other to its page, over its room types, dated', () => {
    const section = doc().querySelector('#explorer')

    expect([...section.querySelectorAll('.fp__tab')].map((tab) => [textOf(tab), tab.getAttribute('aria-pressed'), tab.getAttribute('href')])).toEqual(tabs)
    expect(textOf(section.querySelector('.fp__types'))).toBe('36 двустайни · 36 тристайни · по данни към 01.12.2025')
  })

  it('names its floors for a reader of its headings', () => {
    const section = doc().querySelector('#explorer')

    expect(section.getAttribute('aria-labelledby')).toBe('mbl-h')
    expect(textOf(section.querySelector('h2#mbl-h'))).toBe('Етажи и апартаменти')
  })

  it('prerenders no dialog', () => {
    expect(doc().querySelector('[role="dialog"]')).toBeNull()
  })

  // Spec M3 §6.5, ruling PF9, in the picker's look (client feedback 2026-12,
  // §5.3): the block's own half of the building at every width (fx--block,
  // mn-facade.css), by day, its nine floors numbered, and no caption, which
  // would name a half the page does not show.
  it('draws the block’s own half of the building, by day, its floors numbered', () => {
    const facade = doc().querySelector('#explorer .fx')

    expect([...facade.classList]).toEqual(expect.arrayContaining(['fx--picker', 'fx--mn', 'fx--block']))
    expect(facade.getAttribute('data-block')).toBe(letter)
    expect(facade.querySelector('picture.fx__pic img').getAttribute('src')).toMatch(/^\/img\/mn-front-\d+\.webp$/)
    expect([...facade.querySelectorAll('.fx__no')].map(textOf)).toEqual(FLOORS.map(String))
    expect([...facade.querySelectorAll('[data-k]')].map((band) => band.getAttribute('data-k'))).toEqual(FLOORS.map((floor) => `${letter}-${floor}`))
    expect(facade.querySelector('.fx__cap')).toBeNull()
    expect(facade.querySelectorAll('button, .fx__cnt, [data-lit]')).toHaveLength(0)
  })

  // Spec M3 §6.5: the foot, Многофамилна's inquiry, its subject first and
  // chosen.
  it('ends on #kontakti, the inquiry, Многофамилна chosen', () => {
    const html = doc()
    const sections = [...html.querySelectorAll('main section[id]')]

    expect(sections.map((section) => section.id)).toEqual(['explorer', 'kontakti'])
    expect(html.querySelector('#kontakti #zapitvane')).not.toBeNull()
    expect(textOf(html.querySelector('#kontakti h2'))).toBe('Свържете се с нас')
    expect(html.querySelector('#kontakti select').value).toBe('mnogofamilna')
  })

  // What an entrance's first frame would write, kept out of the head and the
  // floors: an element faded out, collapsed, moved away, clipped or hidden.
  it('starts nothing in the head or the floors hidden, faded, moved or clipped', () => {
    const html = doc()
    for (const part of [html.querySelector('.bp'), html.querySelector('#explorer')]) {
      const styles = [part, ...part.querySelectorAll('[style]')].map((element) => element.getAttribute('style') ?? '')
      expect(styles.filter((style) => /opacity|transform|translate|scale|clip|visibility|(^|;)\s*(width|height):\s*0/.test(style))).toEqual([])
      expect(part.outerHTML).not.toMatch(/\bopacity-0\b|\binvisible\b/)
      expect(part.querySelectorAll('[hidden]')).toHaveLength(0)
    }
  })

  // Ruling C5.4: only what the page uses at load, with the document it is
  // first loaded as: the availability API and both display faces, which its
  // title sets.
  it('preloads only what the page uses at load', () => {
    const preloads = [...doc().querySelectorAll('link[rel="preload"]')].map((link) => ({ href: link.getAttribute('href'), as: link.getAttribute('as') }))

    expect(preloads).toEqual(expect.arrayContaining([availabilityPreload, ...DISPLAY_FONT_PRELOADS].map(({ href, as }) => ({ href, as }))))
    expect(preloads).toHaveLength(3)
  })
})

// The snapshot's floors as the rows say them (src/explorer/FloorList.jsx):
// sold out, with reserved ones alone, and with free ones.
it.each([
  ['block-a', 'А-10', 'няма свободни · 8 продадени'],
  ['block-a', 'А-9', '2 свободни · 2 резервирани · 4 продадени'],
  ['block-a', 'А-8', 'няма свободни · 1 резервиран · 7 продадени'],
  ['block-a', 'А-2', '2 свободни · 6 продадени'],
  ['block-b', 'Б-9', '3 свободни · 5 продадени'],
  ['block-b', 'Б-7', '1 свободен · 7 продадени'],
  ['block-b', 'Б-6', 'няма свободни · 8 продадени'],
  ['block-b', 'Б-5', '1 свободен · 1 резервиран · 6 продадени'],
])('%s: the row of %s reads „%s“', (id, key, words) => {
  const row = parse(prerender(id)).querySelector(`#explorer .flr[data-k="${key}"]`)

  expect(textOf(row.querySelector('.flr__words'))).toBe(words)
})
