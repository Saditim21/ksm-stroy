// @vitest-environment node
import { JSDOM } from 'jsdom'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { goOffline } from '../../../tests/contracts/site'
import App from '../../root'
import { availabilityPreload } from '../../data/availability/useAvailability'
import { MN_FACTS } from '../../data/mnogofamilna/facts'
import Mnogofamilna, { handle } from '../../routes/mnogofamilna'
import { DISPLAY_FONT_PRELOADS } from '../../utils/fontLinks'
import { formatArea } from '../../utils/format'

// The build prerenders the Многофамилна page in Node, where there is no
// window, and that HTML is the final visual state until the JS runs (plan,
// global rules; spec M3 §5.1): one H1, the dated snapshot's real numbers
// (never `—`, never a zero), the day picture first to load, the floors as
// links, and nothing in the opening hidden, faded or moved, for its entrance
// is CSS under the motion gate (mn.css). This file renders as the build does,
// in Node; the HTML is then only read. Its hydration is
// mn.hydration.test.jsx's.

const PATH = '/projects/mnogofamilna-sgrada'
const routes = () => [{ path: '/', Component: App, children: [{ path: PATH.slice(1), Component: Mnogofamilna, handle }] }]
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
  expect(prerender()).toContain('Многофамилна')
})

// Client feedback 2026-12: the page opens on the building by day, as Golden
// Residence's does (GrHero.test.jsx), its H1 on two lines, „Многофамилна“ and
// „жилищна *сграда*“, each in a mask of its own, authored by hand.
describe('the hero, #top', () => {
  const hero = () => parse(prerender()).querySelector('section#top.mnhero')

  it('holds the one H1, the building’s name on two lines', () => {
    const doc = parse(prerender())
    const h1 = doc.querySelector('h1')

    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    expect(textOf(h1)).toBe('Многофамилна жилищна сграда')
    expect(textOf(h1.querySelector('em'))).toBe('сграда')
    expect([...h1.querySelectorAll('.line-mask')].map(textOf)).toEqual(['Многофамилна', 'жилищна сграда'])
    expect(doc.querySelector('#top h1')).toBe(h1)
  })

  // Spec M3 §2: the УПИ address, bound as every address is (bindAddress: a
  // number never starts a line).
  it('gives the address with its no-break spaces', () => {
    expect(hero().querySelector('.mnhero__addr').textContent).toBe('УПИ V-1344, кв.\u00A033, ж.к. Връбница-1, гр. София')
  })

  // Review Focus 1: the snapshot's real numbers, dated.
  it('counts the apartments and the free ones, as of the snapshot’s date', () => {
    const [all, free] = hero().querySelectorAll('.mnhero__fact')

    expect(textOf(all)).toBe('144 апартамента в 2 блока')
    expect(all.textContent).toContain('в\u00A02\u00A0блока')
    expect(textOf(free)).toBe('16 свободни по данни към 01.12.2025')
  })

  it('leads to the free apartments, and to the inquiry', () => {
    expect([...hero().querySelectorAll('.mnhero__actions a')].map((link) => [textOf(link), link.getAttribute('href')])).toEqual([
      ['Вижте свободните апартаменти', '#explorer'],
      ['Запитване', '#zapitvane'],
    ])
  })

  // The picture follows the theme (ThemePicture): by day the page's one
  // priority picture, at night one that loads only where it shows, on a phone
  // its crop of the nearer tower.
  it('shows the building by day, first to load, and at night in the dark theme', () => {
    const [day, night, ...rest] = hero().querySelectorAll('picture')
    expect(rest).toEqual([])

    expect(day.classList.contains('only-light')).toBe(true)
    const img = day.querySelector('img')
    expect(img.getAttribute('src')).toMatch(/^\/img\/mn-day-\d+\.webp$/)
    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['eager', 'high'])
    expect(img.getAttribute('alt')).toBe('Многофамилна жилищна сграда, визуализация')
    for (const source of day.querySelectorAll('source')) expect(source.getAttribute('sizes')).toBe('100vw')

    expect(night.classList.contains('only-dark')).toBe(true)
    expect(night.querySelector('img').getAttribute('src')).toMatch(/^\/img\/mn-dusk-\d+\.webp$/)
    expect(night.querySelector('img').getAttribute('loading')).toBe('lazy')
    const phone = [...night.querySelectorAll('source[media="(max-width: 900px)"]')]
    expect(phone.map((source) => source.getAttribute('srcset').startsWith('/img/mn-dusk-m-'))).toEqual([true, true])
  })

  // What an entrance's first frame would write, kept out of the hero: an
  // element faded out, collapsed, moved away, clipped or hidden.
  it('starts with nothing hidden, faded, moved or clipped', () => {
    const opening = hero()
    const styles = [opening, ...opening.querySelectorAll('[style]')].map((element) => element.getAttribute('style') ?? '')

    expect(styles.filter((style) => /opacity|transform|translate|scale|clip|visibility|(^|;)\s*(width|height):\s*0/.test(style))).toEqual([])
    expect(opening.outerHTML).not.toMatch(/\bopacity-0\b|\binvisible\b/)
    expect(opening.querySelectorAll('[hidden]')).toHaveLength(0)
  })
})

// Client feedback 2026-12: the hero, then the floors, the list, the building,
// the gallery, and the inquiry, whose #zapitvane is inside #kontakti.
it('runs #top, #explorer, #spisak, #sgradata, #galeriya and #kontakti, in that order', () => {
  const doc = parse(prerender())

  expect([...doc.querySelectorAll('main section[id]')].map(({ id }) => id))
    .toEqual(['top', 'explorer', 'spisak', 'sgradata', 'galeriya', 'kontakti'])
  expect(doc.querySelector('#kontakti #zapitvane')).not.toBeNull()
})

// Client feedback 2026-12, §5.1, §5.9: one picture asks for priority, the
// hero's, and no part of the page stays dark in the light theme.
it('gives one picture priority, and darkens no part of the page', () => {
  const doc = parse(prerender())

  expect([...doc.querySelectorAll('main [fetchpriority="high"]')].map((img) => img.getAttribute('src').replace(/-\d+\.webp$/, ''))).toEqual(['/img/mn-day'])
  expect(doc.querySelectorAll('main .dark')).toHaveLength(0)
})

// Client feedback 2026-12, §5.3: „Изберете *етаж*“, as Golden Residence's
// page has it (src/explorer/FloorPicker.test.jsx), on Многофамилна's floors.
// Its numbers are the snapshot's, so they are in the HTML, with their date.
describe('#explorer', () => {
  const explorer = () => parse(prerender()).querySelector('section#explorer.explorer')

  it('heads the floors „Изберете етаж“, with the help line and the legend', () => {
    const section = explorer()

    expect(textOf(section.querySelector('h2'))).toBe('Изберете етаж')
    expect(textOf(section.querySelector('h2 em'))).toBe('етаж')
    expect(textOf(section.querySelector('.lead'))).toBe('Изберете блок, после етаж: ще видите плана на етажа с всеки апартамент и площите на стаите. Наличността е от таблиците на КСМ Строй.')
    expect([...section.querySelectorAll('.explorer__head .legend li')].map(textOf)).toEqual(['Свободен', 'Резервиран', 'Продаден', 'Блокиран'])
  })

  it('offers both blocks with their free apartments, and block А’s room types, dated', () => {
    const section = explorer()

    expect([...section.querySelectorAll('.fp__tab')].map((tab) => [textOf(tab), tab.getAttribute('aria-pressed')])).toEqual([
      ['Блок А 4 свободни', 'true'],
      ['Блок Б 12 свободни', 'false'],
    ])
    expect(textOf(section.querySelector('.fp__types'))).toBe('36 двустайни · 36 тристайни · по данни към 01.12.2025')
    expect(section.textContent).not.toMatch(/—|Наличността не се зареди/)
  })

  // The list is a section of its own here, so no switch between two views:
  // one link to it.
  it('has a way to every apartment, and no switch between views', () => {
    const section = explorer()
    const ways = [...section.querySelectorAll('a')].filter((link) => textOf(link) === 'Всички апартаменти')

    expect(ways.map((link) => link.getAttribute('href'))).toEqual(['#spisak'])
    expect(section.querySelectorAll('[role="tab"], [role="tabpanel"]')).toHaveLength(0)
  })

  it('lists block А’s floors from 10 down to 2, the attic named, each a link to its floor', () => {
    const rows = [...explorer().querySelectorAll('.flr')]

    expect(rows.map((row) => textOf(row.querySelector('.flr__n')))).toEqual(['Етаж 10 тавански', ...[9, 8, 7, 6, 5, 4, 3, 2].map((floor) => `Етаж ${floor}`)])
    expect(rows.map((row) => row.getAttribute('href'))).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2].map((floor) => `/projects/mnogofamilna-sgrada/block-a?floor=${floor}`))
    expect(rows.at(-1).getAttribute('aria-label')).toMatch(/^Блок А, етаж 2, 8 апартамента: \d+ свобод/)
  })

  // The day front, below the hero: lazy, so it never takes the hero's
  // place in the queue. No lit floor, no squares, no rails.
  it('draws the building by day beside them, its floors numbered, with no lights, squares or rails', () => {
    const section = explorer()
    const facade = section.querySelector('.fx')

    expect([...facade.classList]).toEqual(expect.arrayContaining(['fx--picker', 'fx--mn']))
    expect(facade.getAttribute('data-block')).toBe('А')
    const img = facade.querySelector('picture.fx__pic img')
    expect(img.getAttribute('src')).toMatch(/^\/img\/mn-front-\d+\.webp$/)
    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['lazy', null])
    expect([...facade.querySelectorAll('.fx__no')].map(textOf)).toEqual(['10', '9', '8', '7', '6', '5', '4', '3', '2'])
    expect(facade.querySelectorAll('.fx__floor')).toHaveLength(9)
    expect(section.querySelectorAll('[data-lit], .fx__lights, .fx__cnt, .blk__grid, .fxp, .sheet')).toHaveLength(0)
  })
})

// Spec M3 §6.2 #4: the building, a split: the street perspective, as it was
// rendered, by day (client feedback 2026-12), and the brochure's line, production's description cut
// of its floors, the УПИ address and the facts, from the snapshot.
it('#sgradata: „С магазини и подземни гаражи“, production’s description and address, and the facts', () => {
  const doc = parse(prerender())
  const building = doc.querySelector('#sgradata')

  expect(textOf(building.querySelector('h2'))).toBe('С магазини и подземни гаражи')
  expect(textOf(building.querySelector('h2 em'))).toBe('гаражи')
  const description = building.querySelector('.mns__desc')
  expect(textOf(description)).toBe('Модерна многофамилна жилищна сграда с два блока (А и Б), гаражи и луксозни апартаменти в ж.к. Връбница-1. Част от апартаментите вече са продадени.')
  expect(description.textContent).toContain('с\u00A0два блока (А\u00A0и\u00A0Б)')
  expect(building.textContent).not.toMatch(/10 етажа|9 етажа/)
  expect(building.querySelector('.mns__addr').textContent).toBe('УПИ V-1344, кв.\u00A033, ж.к. Връбница-1, гр. София')

  const facts = [...building.querySelectorAll('.kv > div')].map((fact) => [textOf(fact.querySelector('dt')), textOf(fact.querySelector('dd'))])
  expect(facts).toEqual([
    [String(MN_FACTS.blocks), 'блока, А и Б'],
    [String(MN_FACTS.residentialFloors), 'жилищни етажа във всеки блок, от 2 до 10'],
    [String(MN_FACTS.apartments), 'апартамента, по 72 в блок'],
    [String(MN_FACTS.perFloor), 'апартамента на етаж, от 59,48 до 101,98 м²'],
  ])
  expect(facts.map(([figure]) => figure)).toEqual(['2', '9', '144', '8'])
  expect(building.querySelector('.kv').textContent).toContain(`до ${formatArea(MN_FACTS.maxArea)}`)
  expect(textOf(building.querySelector('.mns__types'))).toBe('72 двустайни · 72 тристайни')

  const photo = building.querySelector('.mns__media img')
  expect(photo.getAttribute('src')).toMatch(/^\/img\/mn-persp-\d+\.webp$/)
  expect(photo.getAttribute('alt')).toBe('Многофамилната сграда откъм улицата, визуализация')
  expect(photo.getAttribute('loading')).toBe('lazy')
  expect(building.querySelector('.mns__media picture').className).not.toMatch(/night/)
})

// Spec M3 §6.2 #5: „Галерия със *снимки*“, three spreads: Блок А with Блок
// Б, the front with the perspective, then the two drawings whole, under
// production's titles. The first is on show.
it('#galeriya: three spreads, the third the two drawings whole, under production’s titles', () => {
  const doc = parse(prerender())
  const gallery = doc.querySelector('#galeriya')
  const layers = (spread) => [...gallery.querySelectorAll(`.gal__img[data-spread="${spread}"]`)]
  const source = (layer) => layer.querySelector('img').getAttribute('src').replace(/-\d+\.webp$/, '')

  expect(textOf(gallery.querySelector('h2'))).toBe('Галерия със снимки')
  expect(textOf(gallery.querySelector('h2 em'))).toBe('снимки')
  expect(gallery.querySelector('.gal__stage').getAttribute('aria-label')).toBe('Визуализации и планове')
  expect(textOf(gallery.querySelector('.gal__n'))).toBe('01 / 03')
  expect([0, 1, 2].map((spread) => layers(spread).map(source))).toEqual([
    ['/img/mn-block-a', '/img/mn-block-b'],
    ['/img/mn-front', '/img/mn-persp'],
    ['/img/mn-plan-drawing', '/img/mn-garages'],
  ])
  expect(layers(3)).toEqual([])
  // The first spread on show, its caption the live one, „А и“ bound as the
  // copy rules bind a one-letter word (ruling T5b): read as written, since
  // textOf folds a no-break space into a plain one.
  expect([...gallery.querySelectorAll('.gal__img[data-shown]')].map((layer) => layer.getAttribute('data-spread'))).toEqual(['0', '0'])
  expect(gallery.querySelector('.gal__cap').textContent).toBe('Блок А и блок Б.')

  // The drawings: whole, on their plates, each under its title.
  for (const layer of layers(2)) expect(layer.classList.contains('gal__img--whole')).toBe(true)
  for (const layer of [...layers(0), ...layers(1)]) expect(layer.classList.contains('gal__img--whole')).toBe(false)
  expect(layers(2).map((layer) => textOf(layer.querySelector('.gal__title')))).toEqual(['Архитектурен план на етажа', 'Блок А и Б – надземни и подземни гаражи'])
  expect(layers(2)[1].querySelector('.gal__title').textContent).toBe('Блок\u00A0А\u00A0и\u00A0Б\u00A0– надземни и\u00A0подземни гаражи')

  // The photos are shown by day, as rendered, the blocks framed on their
  // towers and the perspective on its nearer pair (mn.css); the drawings
  // whole, with no framing.
  const framing = (spread) => layers(spread).map((layer) => layer.querySelector('img').className)
  expect([framing(0), framing(1), framing(2)]).toEqual([['mn-gal--block', 'mn-gal--block'], ['', 'mn-gal--persp'], ['', '']])
})

// The sections under the opening are the final state too: nothing in them
// starts hidden, faded, moved or clipped (their reveals are motion's, from
// the markup, mn.motion.test.jsx).
it('starts nothing in #explorer, #sgradata or #galeriya hidden, faded, moved or clipped', () => {
  const doc = parse(prerender())
  for (const id of ['explorer', 'sgradata', 'galeriya']) {
    const section = doc.getElementById(id)
    const styles = [section, ...section.querySelectorAll('[style]')].map((element) => element.getAttribute('style') ?? '')
    expect(styles.filter((style) => /opacity|transform|translate|scale|clip|visibility|(^|;)\s*(width|height):\s*0/.test(style)), id).toEqual([])
    expect(section.querySelectorAll('[hidden]'), id).toHaveLength(0)
  }
})

// Spec M3 §6.2 #3: the list's heading and lead are in the HTML; the list
// itself loads in the browser.
it('prerenders the list’s heading and lead, and not the list', () => {
  const doc = parse(prerender())
  const list = doc.querySelector('#spisak')

  expect(textOf(list.querySelector('h2'))).toBe('Всички 144 апартамента')
  expect(textOf(list.querySelector('h2 em'))).toBe('144')
  expect(textOf(list.querySelector('.lead'))).toBe('По данни към 01.12.2025. Продадените остават в списъка.')
  expect(list.querySelector('.lead').textContent).toContain('в\u00A0списъка')
  expect(list.querySelector('.lv')).toBeNull()
})

// Spec M3 §6.2 #6: Многофамилна first, and chosen.
it('presets the inquiry’s subject to Многофамилна', () => {
  const select = parse(prerender()).querySelector('#kontakti select')

  expect(select.value).toBe('mnogofamilna')
  expect([...select.options].map((option) => option.value)).toEqual(['mnogofamilna', 'golden-residence', 'build', 'other'])
})

// Ruling C5.4 (C4.10's pattern), spec M3 §6.1: only what the page uses at
// load, with the document it is first loaded as: the availability API, which
// its store reads, and both display faces, which its title sets (the root
// adds the text face every page has). No picture: the hero's is in the HTML,
// fetched first.
it('preloads only what the page uses at load', () => {
  const doc = parse(prerender())
  const preloads = [...doc.querySelectorAll('link[rel="preload"]')].map((link) => ({
    href: link.getAttribute('href'),
    as: link.getAttribute('as'),
  }))

  expect(preloads).toEqual(expect.arrayContaining([availabilityPreload, ...DISPLAY_FONT_PRELOADS].map(({ href, as }) => ({ href, as }))))
  expect(preloads).toHaveLength(3)
})
