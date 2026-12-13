// @vitest-environment node
import { JSDOM } from 'jsdom'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { goOffline } from '../../../tests/contracts/site'
import App from '../../root'
import Projects, { handle } from '../../routes/projects'

// The build prerenders Продажби in Node, where there is no window, and that
// HTML is the final visual state until the JS runs (polish spec §3): one H1,
// the two buildings with their pictures, Golden Residence's numbers „—“ until
// the store has its data and Многофамилна's from the dated snapshot; the
// floors of Golden Residence, every square neutral; the free apartments'
// filters; the closing. This file renders as the build does; the HTML is then
// only read. Its hydration is projects.hydration.test.jsx's.

const PATH = '/projects'
const routes = () => [{ path: '/', Component: App, children: [{ path: PATH.slice(1), Component: Projects, handle }] }]
const page = () => <RouterProvider router={createMemoryRouter(routes(), { initialEntries: [PATH] })} />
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
  expect(prerender()).toContain('Продажби')
})

it('frames the page with the header over its opening', () => {
  expect(handle).toEqual({})
})

describe('#top, the two buildings', () => {
  const doc = () => parse(prerender())

  // Each building's two pictures, the light theme's and the dark one's
  // (ThemePicture): the HTML serves both, and CSS shows the theme's.
  it('prerenders one H1, „Продажби“, and both buildings by name, each by day and by night', () => {
    const d = doc()
    expect([...d.querySelectorAll('h1')].map(textOf)).toEqual(['Продажби'])
    expect([...d.querySelectorAll('#top h2')].map(textOf)).toEqual(['Golden Residence', 'Многофамилна сграда'])
    const pictures = [...d.querySelectorAll('#top picture')]
    expect(pictures.map((picture) => [...picture.classList].find((name) => name.startsWith('only-')))).toEqual(['only-light', 'only-dark', 'only-light', 'only-dark'])
    const imgs = pictures.map((picture) => picture.querySelector('img'))
    expect(imgs.map((img) => img.getAttribute('alt'))).toEqual([
      'Golden Residence, визуализация',
      'Golden Residence, визуализация',
      'Многофамилна сграда, визуализация',
      'Многофамилна сграда, визуализация',
    ])
    // The light Golden Residence picture is the page's LCP, fetched first and
    // alone at that priority; the light Многофамилна one at once, after it.
    // A night picture waits: hidden, it never loads for a light visitor.
    expect(imgs.map((img) => [img.getAttribute('loading'), img.getAttribute('fetchpriority')])).toEqual([
      ['eager', 'high'],
      ['lazy', null],
      ['eager', 'low'],
      ['lazy', null],
    ])
  })

  // Client feedback 2026-12 (Gate B): the words stand on the page's own
  // ground, so the opening follows the theme.
  it('keeps no half a dark island: the opening follows the theme', () => {
    const d = doc()
    expect(d.querySelectorAll('#top .dark, #top.dark')).toHaveLength(0)
  })

  it('reads Golden Residence „—“ before its data, Многофамилна from its snapshot', () => {
    const d = doc()
    expect(textOf(d.querySelector('.gw__half--gr .gw__count'))).toBe('— свободни от 192')
    expect(textOf(d.querySelector('.gw__half--mn .gw__count'))).toBe('16 свободни от 144')
    expect(textOf(d.querySelector('.gw__half--mn .gw__rest'))).toBe('6 резервирани, 122 продадени · по данни към 01.12.2025')
    // Never a false zero before the data: its types and areas read „—“, and
    // every line is there, so nothing moves when the data comes.
    expect(textOf(d.querySelector('.gw__half--gr .gw__types'))).toBe('— ателиета · — двустайни · — тристайни · от — до — м²')
    for (const line of ['.gw__count', '.sbar', '.gw__rest', '.gw__types', '.gw__act']) expect(d.querySelector(`.gw__half--gr ${line}`), line).not.toBeNull()
  })

  it('is all there: nothing in the opening hidden by markup', () => {
    const top = doc().querySelector('#top')
    for (const el of top.querySelectorAll('*')) {
      expect(el.hasAttribute('hidden'), el.className).toBe(false)
      expect(el.getAttribute('style') ?? '', el.className).not.toMatch(/opacity:\s*0|visibility:\s*hidden/)
    }
  })
})

// Client feedback 2026-12: the floors as the explorer lists them, each a
// link to its floor on its block's page, which works before the script.
it('prerenders Golden Residence’s floors: sixteen links to their floors, „—“ until the data', () => {
  const ledger = parse(prerender()).querySelector('#etazhi')
  const rows = [...ledger.querySelectorAll('a.flr')]
  expect(rows).toHaveLength(16)
  expect(textOf(ledger.querySelector('h2'))).toBe('Етаж по етаж')
  expect(rows[3].getAttribute('href')).toBe('/projects/golden-residence/block-a?floor=5')
  for (const row of rows) {
    expect(row.getAttribute('data-colour')).toBe('unknown')
    expect(textOf(row.querySelector('.flr__words'))).toBe('— свободни')
  }
  expect(ledger.querySelector('.fr__c, .fr')).toBeNull()
  // Each building with its free count: Многофамилна's from its snapshot.
  expect([...ledger.querySelectorAll('.ff__tabs button')].map(textOf)).toEqual(['Golden Residence · — свободни', 'Многофамилна сграда · 16 свободни'])
})

it('prerenders the free apartments’ heading and filters, and the closing', () => {
  const d = parse(prerender())
  expect(textOf(d.querySelector('#svobodni h2'))).toBe('Свободни апартаменти')
  expect([...d.querySelectorAll('#svobodni .fl__g')].map((group) => textOf(group.querySelector('.fl__k')))).toEqual(['Сграда', 'Стаи', 'Етаж'])
  // One building at a time, Golden Residence first: „—“ until its data.
  const buildings = [...d.querySelector('#svobodni .fl__g').querySelectorAll('button')]
  expect(buildings.map(textOf)).toEqual(['Golden Residence —', 'Многофамилна 16'])
  expect(buildings.map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false'])
  expect(textOf(d.querySelector('#svobodni .fl__sum'))).toBe('Зареждаме свободните апартаменти…')
  expect(textOf(d.querySelector('#pz-close-h'))).toBe('Търсите нов дом?')
})
