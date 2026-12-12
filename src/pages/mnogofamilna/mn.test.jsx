import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { goOffline, mainText, renderSiteAt } from '../../../tests/contracts/site'
import { resetInquiry } from '../../components/inquiry/inquiryStore'
import { loadSurfaces } from '../../explorer/loadSurfaces'
import { MN_PROJECT } from '../../explorer/projects/mn'
import { named } from '../../explorer/testing'
import * as grModule from '../../routes/golden-residence'
import * as mnModule from '../../routes/mnogofamilna'
import { loadedBy, pageOf, renderPagesAt } from '../../test/arrivals'
import { mouseClick } from '../../test/pointer'
import { setLenis } from '../../utils/lenis'
import { EXPO_IN_OUT } from '../../utils/motion'

// The Многофамилна page (spec M3 §6; client feedback 2026-12), opened as a
// visitor opens it (tests/contracts/site.jsx), offline: its numbers are the
// dated snapshot of 01.12.2025, which it shows whatever the store reads (spec
// M3 §5.1). The explorer's own cases on Многофамилна are
// src/explorer/mn.engine.test.jsx's.

const PATH = '/projects/mnogofamilna-sgrada'
const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const section = (id) => document.getElementById(id)
// Where the browser, which follows the router here, says the page is.
const address = () => `${window.location.pathname}${window.location.search}${window.location.hash}`
// A section placed `top` px down the page, as jsdom lays nothing out.
const placeAt = (element, top) => vi.spyOn(element, 'getBoundingClientRect')
  .mockReturnValue({ top, bottom: top + 600, left: 0, right: 0, width: 0, height: 600, x: 0, y: top })
const lenisStandIn = () => {
  const lenis = { scrollTo: vi.fn(), dimensions: { resize() {} } }
  setLenis(lenis)
  return lenis
}

beforeEach(() => {
  goOffline()
})

afterEach(() => {
  resetInquiry()
  setLenis(null)
  document.documentElement.removeAttribute('data-eu-hold')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the hero (client feedback 2026-12)', () => {
  beforeEach(() => {
    renderSiteAt(PATH)
  })

  it('names the building in the one H1, its italic word „сграда“', async () => {
    const h1 = await screen.findByRole('heading', { level: 1 })
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(text(h1)).toBe('Многофамилна жилищна сграда')
    expect(h1.querySelector('em')).toHaveTextContent(/^сграда$/)
    expect(section('top')).toContainElement(h1)
  })

  // The routes contract's text (tests/contracts/site.jsx): the page names
  // both blocks.
  it('names both blocks', () => {
    expect(mainText()).toMatch(/блок\s+[аa](?![а-яёa-z])/i)
    expect(mainText()).toMatch(/блок\s+[бb](?![а-яёa-z])/i)
  })

  // „Вижте свободните апартаменти“ glides to the floors, right under the
  // hero, and focuses the section.
  it('„Вижте свободните апартаменти“ glides to the floors', async () => {
    const lenis = lenisStandIn()
    placeAt(section('explorer'), 830)
    const free = within(section('top')).getByRole('link', { name: 'Вижте свободните апартаменти' })
    expect(free).toHaveAttribute('href', '#explorer')

    expect(fireEvent.click(free)).toBe(false)
    expect(lenis.scrollTo).toHaveBeenCalledWith(830, expect.objectContaining({ duration: 1.5, easing: EXPO_IN_OUT }))
    expect(document.activeElement).toBe(section('explorer'))
  })

  // Spec M3 §6.2 #1, §5.3: „Запитване“ presets Многофамилна and glides to
  // the inquiry; the browser's jump is taken, and the address stays.
  it('„Запитване“ presets Многофамилна and glides to #zapitvane', async () => {
    const lenis = lenisStandIn()
    placeAt(section('zapitvane'), 5400)
    // The visitor's choice before: another subject.
    fireEvent.change(screen.getByLabelText('Интересувам се от'), { target: { value: 'build' } })
    const inquiry = within(section('top')).getByRole('link', { name: 'Запитване' })
    expect(inquiry).toHaveAttribute('href', '#zapitvane')

    expect(fireEvent.click(inquiry)).toBe(false)
    expect(screen.getByLabelText('Интересувам се от')).toHaveValue('mnogofamilna')
    await waitFor(() => expect(lenis.scrollTo).toHaveBeenCalledWith(5400, expect.objectContaining({ duration: 1.5, easing: EXPO_IN_OUT })))
    await new Promise((resolve) => { setTimeout(resolve, 0) })
    expect(address()).toBe(PATH)
  })

  // The floors' „Всички апартаменти“ glides to the list's own section, which
  // loads at once.
  it('„Всички апартаменти“ goes to #spisak, and the list loads', async () => {
    const lenis = lenisStandIn()
    placeAt(section('spisak'), 1700)
    const criteria = within(section('explorer')).getByRole('link', { name: 'Всички апартаменти' })
    expect(criteria).toHaveAttribute('href', '#spisak')

    expect(fireEvent.click(criteria)).toBe(false)
    expect(lenis.scrollTo).toHaveBeenCalledWith(1700, expect.objectContaining({ duration: 1.5, easing: EXPO_IN_OUT }))
    expect(document.activeElement).toBe(section('spisak'))
    await waitFor(() => expect(section('spisak').querySelector('.lv__meta')).not.toBeNull(), { timeout: 15000 })
    await new Promise((resolve) => { setTimeout(resolve, 0) })
    expect(address()).toBe(PATH)
  })
})

// Client feedback 2026-12, §5.3: „Изберете етаж“ on Многофамилна's floors
// (src/explorer/FloorPicker.test.jsx has the picker's own cases): the block's
// tab turns the rows and the building to it, and a row opens its floor in
// place, the address naming it, and takes the focus back as it closes.
describe('#explorer', () => {
  const rows = () => [...section('explorer').querySelectorAll('.flr')]
  const row = (key) => section('explorer').querySelector(`.flr[data-k="${key}"]`)

  it('turns to block Б from its tab', () => {
    renderSiteAt(PATH)
    expect(rows().map((each) => each.dataset.k)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2].map((floor) => `А-${floor}`))
    fireEvent.click(within(section('explorer')).getByRole('button', { name: named('Блок Б 12 свободни') }))

    expect(rows().map((each) => each.dataset.k)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2].map((floor) => `Б-${floor}`))
    expect(section('explorer').querySelector('.fx')).toHaveAttribute('data-block', 'Б')
  })

  it('opens a row’s floor in place, and gives that row the focus as it closes', async () => {
    renderSiteAt(PATH)
    fireEvent.click(row('А-9'))
    await screen.findByRole('dialog', { name: named('Блок А · Етаж 9') }, { timeout: 15000 })
    expect(new URLSearchParams(window.location.search).get('floor')).toBe('А-9')

    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(row('А-9'))
  }, 30000)
})

// Spec M3 §6.2 #5, ruling T5a: the drawings' spread, the third, shows each
// drawing under its title on its plate, and its live caption says the two
// titles to screen readers only, so the pair is never printed twice; the
// live region stays, so the change is still announced.
it('#galeriya: the drawings’ spread says its titles to screen readers only', () => {
  renderSiteAt(PATH)
  const gallery = section('galeriya')
  const next = within(gallery).getByRole('button', { name: 'Следващи' })

  fireEvent.click(next)
  fireEvent.click(next)

  expect(text(gallery.querySelector('.gal__n'))).toBe('03 / 03')
  expect([...gallery.querySelectorAll('.gal__img[data-shown]')].map((layer) => layer.getAttribute('data-spread'))).toEqual(['2', '2'])
  const caption = gallery.querySelector('.gal__cap')
  expect(caption).toHaveAttribute('aria-live', 'polite')
  expect([...caption.childNodes].map((node) => node.nodeName)).toEqual(['SPAN'])
  expect(caption.firstChild).toHaveClass('sr-only')
  expect(caption.textContent).toBe('Архитектурен план на етажа. Блок А и Б – надземни и подземни гаражи.')
})

// Spec M3 §6.2 #3: all 144 apartments, sold ones included, with the live
// meta.
it('lists all 144 apartments, 16 of them free', async () => {
  renderSiteAt(PATH)
  fireEvent.click(within(section('explorer')).getByRole('link', { name: 'Всички апартаменти' }))

  const meta = await waitFor(() => {
    const found = section('spisak').querySelector('.lv__meta')
    expect(found).not.toBeNull()
    return found
  }, { timeout: 15000 })
  expect(text(meta)).toBe('144 от 144 · 16 свободни')
  expect(section('spisak').querySelectorAll('tr.row')).toHaveLength(144)
})

// The room kept for the list (mn.css) stays as the list lands, so nothing
// under it moves, and goes once the visitor first changes the list: a
// filter, an order or „Покажете още“ (B5 fix round 1).
it('keeps the list its room as it lands, and lets it go once the visitor changes the list', async () => {
  renderSiteAt(PATH)
  fireEvent.click(within(section('explorer')).getByRole('link', { name: 'Всички апартаменти' }))
  await waitFor(() => expect(section('spisak').querySelector('.lv__meta')).not.toBeNull(), { timeout: 15000 })
  const room = section('spisak').querySelector('.mnl__list')
  expect(room).not.toHaveAttribute('data-changed')
  fireEvent.click(within(within(section('spisak')).getByRole('group', { name: 'Статус' })).getByRole('button', { name: 'Свободни' }))
  expect(room).toHaveAttribute('data-changed', '')
  fireEvent.click(within(within(section('spisak')).getByRole('group', { name: 'Статус' })).getByRole('button', { name: 'Всички' }))
  expect(room).toHaveAttribute('data-changed', '')
})

// Spec §7.10, M3 §6.4: a floor's deep link opens its plan stage, dated.
it('?floor=Б-5 opens the dialog „Блок Б · Етаж 5“, its meta dated', async () => {
  renderSiteAt(`${PATH}?floor=${encodeURIComponent('Б-5')}`)

  const stage = await screen.findByRole('dialog', { name: named('Блок Б · Етаж 5') }, { timeout: 15000 })
  const meta = text(stage.querySelector('.ps__meta'))
  expect(meta).toContain('по данни към 01.12.2025')
  expect(meta).toBe('8 апартамента: 1 свободен, 1 резервиран, 6 продадени · по данни към 01.12.2025')
  // Its drawing is Многофамилна's own line art.
  expect(stage.querySelector('.ps__plan image.drawing')).toHaveAttribute('href', '/img/mn-plan-line-2400.webp')
}, 30000)

// Spec M3 §6.4: floor 10 is the attic. It has no drawing and no outlines, and
// the floor view opens all the same, with its line (client feedback §5.4).
it('?floor=А-10 opens the attic, named in its title, on its table', async () => {
  renderSiteAt(`${PATH}?floor=${encodeURIComponent('А-10')}`)

  const stage = await screen.findByRole('dialog', { name: named('Блок А · Етаж 10 · тавански') }, { timeout: 15000 })
  expect(text(stage.querySelector('.ps__meta'))).toBe('8 апартамента: 0 свободни, 8 продадени · по данни към 01.12.2025')
  expect(text(stage.querySelector('.ps__plan'))).toBe('Планът на таванския етаж с площите на стаите предстои.')
  expect(stage.querySelector('.plan')).toBeNull()
  expect(within(stage).getAllByRole('row')).toHaveLength(1 + 8)
}, 30000)

// Spec M3 §6.4: a unit's deep link opens its panel; А-808 has a plan of its
// own (production's src/constants/apartmentImages.js), so the panel offers it. А-802's
// file is block Б's drawing, „Б58“ (ruling FW3): its panel offers none.
it('?unit=А-808 opens А-808’s panel, with its own plan', async () => {
  renderSiteAt(`${PATH}?unit=${encodeURIComponent('А-808')}`)

  const panel = await screen.findByRole('dialog', { name: 'А-808' }, { timeout: 15000 })
  expect(within(panel).getByRole('button', { name: 'План на апартамента' })).toBeInTheDocument()
  expect(text(panel.querySelector('.up__date'))).toBe('По данни към 01.12.2025.')
}, 30000)

it('?unit=А-802 opens А-802’s panel, with its floor’s plan alone', async () => {
  renderSiteAt(`${PATH}?unit=${encodeURIComponent('А-802')}`)

  const panel = await screen.findByRole('dialog', { name: 'А-802' }, { timeout: 15000 })
  expect(within(panel).queryByRole('button', { name: 'План на апартамента' })).toBeNull()
  expect(text(panel.querySelector('.up__date'))).toBe('По данни към 01.12.2025.')
}, 30000)

// Ruling PF11, spec M3 §6.4 (C8.1): ?view=list lands on the list's own
// section, and a unit panel the address opened over it gives the focus back
// to its unit's row there as it closes, never to the floors far above.
it('?view=list&unit=А-802 gives the focus back to А-802’s row in #spisak', async () => {
  renderSiteAt(`${PATH}?view=list&unit=${encodeURIComponent('А-802')}`)
  await screen.findByRole('dialog', { name: 'А-802' }, { timeout: 15000 })
  await waitFor(() => expect(section('spisak').querySelector('.lv__meta')).not.toBeNull(), { timeout: 15000 })

  fireEvent.keyDown(document.activeElement, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  const row = [...section('spisak').querySelectorAll('tr.row')].find((each) => text(each.querySelector('.uid')) === 'А-802')
  expect(document.activeElement).toBe(row)
}, 30000)

// Spec M3 §6.4: a link that shows the list and opens a floor's stage lands
// on #spisak, the stage over it. The stage has no opener to give the focus
// back to, and its floor's row is two screens up, in the picker: the list's
// first control takes it, on the screen the page shows.
it('?view=list&floor=Б-5 gives the stage’s focus back to #spisak’s list', async () => {
  renderSiteAt(`${PATH}?view=list&floor=${encodeURIComponent('Б-5')}`)
  await screen.findByRole('dialog', { name: named('Блок Б · Етаж 5') }, { timeout: 15000 })
  await waitFor(() => expect(section('spisak').querySelector('.lv__meta')).not.toBeNull(), { timeout: 15000 })

  fireEvent.keyDown(document.activeElement, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(document.activeElement).toBe(section('spisak').querySelector('.lv button'))
}, 30000)

// Ruling FW5: after a ?view=list arrival, a floor opened in place, from its
// row or from the building, gives the focus back to that row as it closes, as
// on any other address: the visitor is at the floors, the list two screens
// down. The building is the pointer's alone (aria-hidden), so it hands on the
// floor's row as what opened it. Only a stage with no opener, which the
// address opened (above), falls back to the list's first control.
it.each([
  ['its row', (row) => fireEvent.click(row)],
  ['the building', () => mouseClick(document.querySelector('#explorer .fx [data-k="А-5"]').firstElementChild)],
])('?view=list, then a floor opened from %s: its row takes the focus back', async (_, open) => {
  await loadSurfaces(MN_PROJECT)
  renderSiteAt(`${PATH}?view=list`)
  await waitFor(() => expect(section('spisak').querySelector('.lv__meta')).not.toBeNull(), { timeout: 15000 })
  const row = document.querySelector('#explorer .flr[data-k="А-5"]')

  open(row)
  await screen.findByRole('dialog', { name: named('Блок А · Етаж 5') }, { timeout: 15000 })
  fireEvent.keyDown(document.activeElement, { key: 'Escape' })
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(document.activeElement).toBe(row)
}, 30000)

// Spec §1.9 (ruling T7a), M3 §6.4, §8: a landing on the list keeps the EU
// line in view, as a deep link's does. The page holds the header's EU row
// (data-eu-hold on <html>) from before its jump to #spisak until the visitor
// first moves the page, by the wheel, a touch, a key or a pointer's press,
// 400 ms on. No scroll lets it go: neither the jump's own nor any the page
// makes later, as ScrollTrigger's refresh does (src/shell/landingHold.js).
describe('?view=list lands on #spisak with the EU row in view', () => {
  const held = () => document.documentElement.hasAttribute('data-eu-hold')
  const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms) })
  const MOVES = {
    wheel: () => fireEvent.wheel(window, { deltaY: 120 }),
    'touch move': () => fireEvent.touchMove(window),
    key: () => fireEvent.keyDown(document.body, { key: 'ArrowDown' }),
    'pointer press': () => fireEvent.pointerDown(document.documentElement),
  }
  // #spisak (or the section `id` names) 3000 px down the page, as jsdom lays
  // nothing out; the jump there notes whether the row was held as it went.
  const landingAt = (top, id = 'spisak') => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function place() {
      const y = this.id === id ? top : 0
      return { top: y, bottom: y + 900, left: 0, right: 1440, width: 1440, height: 900, x: 0, y }
    })
    const jumps = []
    vi.spyOn(window, 'scrollTo').mockImplementation((x, y) => jumps.push({ y, held: held() }))
    return jumps
  }

  it.each(Object.keys(MOVES))('holds the row until a %s 400 ms on', async (move) => {
    const jumps = landingAt(3000)
    renderSiteAt(`${PATH}?view=list`)

    await waitFor(() => expect(jumps).toEqual([{ y: 3000, held: true }]))
    expect(held()).toBe(true)
    // The jump's scroll, and any move in the first 400 ms, keep it.
    MOVES[move]()
    await wait(200)
    expect(held()).toBe(true)

    await wait(300)
    expect(held()).toBe(true)
    MOVES[move]()
    expect(held()).toBe(false)
  })

  // What M4 Task 4's fix round 2 pins: the motion's idle queue drains with a
  // ScrollTrigger.refresh() (src/motion/runtime.js), which takes the page to
  // the top and back, and the browser fires `scroll`. In Chrome that came
  // 230–450 ms after the jump, and past 400 ms the row went. Here it comes
  // 500 ms on, scrollTo firing `scroll` as a browser's does.
  it('keeps the row through a scroll the page makes itself 400 ms on, and lets it go on the wheel', async () => {
    const jumps = landingAt(3000)
    renderSiteAt(`${PATH}?view=list`)
    await waitFor(() => expect(jumps).toEqual([{ y: 3000, held: true }]))

    await wait(500)
    vi.mocked(window.scrollTo).mockImplementation(() => fireEvent.scroll(window))
    window.scrollTo(0, 0)
    window.scrollTo(0, 3000)
    fireEvent.scroll(document)
    await wait(100)
    expect(held()).toBe(true)

    fireEvent.wheel(window, { deltaY: 120 })
    expect(held()).toBe(false)
  })

  // A unit opened from the list is opened in place, over the whole screen:
  // the landing has ended.
  it('lets the row go as a unit opens from the list', async () => {
    renderSiteAt(`${PATH}?view=list`)
    await waitFor(() => expect(held()).toBe(true))
    const row = await waitFor(() => {
      const found = [...section('spisak').querySelectorAll('tr.row')].find((each) => text(each.querySelector('.uid')) === 'А-802')
      expect(found).toBeTruthy()
      return found
    }, { timeout: 15000 })

    fireEvent.click(row)
    await screen.findByRole('dialog', { name: 'А-802' }, { timeout: 15000 })
    expect(held()).toBe(false)
  }, 30000)

  // Golden Residence's list is a tab of its explorer: ?view=list shows it
  // where it is, and the page neither jumps nor holds anything.
  it('holds nothing where the page has no #spisak', async () => {
    const jumps = landingAt(3000)
    renderSiteAt('/projects/golden-residence?view=list')
    await screen.findByRole('tab', { name: /Всички апартаменти/, selected: true }, { timeout: 15000 })
    await wait(50)

    expect(jumps).toEqual([])
    expect(held()).toBe(false)
  }, 30000)

  // An address that names the explorer, #explorer (Home's teaser: „По етажи“
  // and „Всички апартаменти“'s ?view=list#explorer; Продажби's „Разгледайте
  // апартаментите“), has the browser jump there: the page has landed on it,
  // and holds the row as a list's landing does until the visitor first moves
  // the page, its own jump leaving room for the whole header (infra minor 1,
  // spec §8).
  it.each(['#explorer', '?view=list#explorer'])('lands on the explorer with the row held where the address is %s', async (tail) => {
    const jumps = landingAt(3000, 'explorer')
    renderSiteAt(`/projects/golden-residence${tail}`)
    if (tail.startsWith('?view=list')) await screen.findByRole('tab', { name: /Всички апартаменти/, selected: true }, { timeout: 15000 })

    await waitFor(() => expect(jumps).toEqual([{ y: 3000, held: true }]), { timeout: 15000 })
    expect(held()).toBe(true)
    await wait(450)
    fireEvent.keyDown(document.body, { key: 'ArrowDown' })
    expect(held()).toBe(false)
  }, 30000)

  // Only an arrival afresh lands (src/shell/landingHold.js:
  // useFreshArrival). A document the browser reloaded or brought back opens
  // where the reader left it, as ScrollRestoration restores it: the page
  // neither jumps nor holds the row (M4 Task 7's review: F5 took the reader
  // back to the explorer).
  it.each([
    ['reload', `${PATH}?view=list`, 'spisak'],
    ['back_forward', `${PATH}?view=list`, 'spisak'],
    ['reload', '/projects/golden-residence#explorer', 'explorer'],
    ['back_forward', '/projects/golden-residence?view=list#explorer', 'explorer'],
  ])('stays where a %s leaves %s, and holds nothing', async (type, path, id) => {
    onTestFinished(loadedBy(type))
    const jumps = landingAt(3000, id)
    renderSiteAt(path)
    await waitFor(() => expect(section(id)).not.toBeNull(), { timeout: 15000 })
    await wait(100)

    expect(jumps).toEqual([])
    expect(held()).toBe(false)
  }, 30000)

  // The review's case (M4 Task 7): Home's „По етажи“ to #explorer, a read
  // down to the gallery, another page from the menu, and Back. React
  // Router's ScrollRestoration has put the reader back at the gallery: the
  // page stays there and holds nothing. So does Back to Многофамилна's list.
  it.each([
    ['/projects/golden-residence#explorer', 'explorer'],
    [`${PATH}?view=list`, 'spisak'],
  ])('stays where Back brings the reader to %s, and holds nothing', async (path, id) => {
    const jumps = landingAt(3000, id)
    const { router } = renderPagesAt('/about', [
      { path: 'about', Component: () => <p>Страница за нас</p>, handle: {} },
      pageOf('projects/golden-residence', grModule),
      pageOf('projects/mnogofamilna-sgrada', mnModule),
    ])
    await screen.findByText('Страница за нас')
    await act(() => router.navigate(path))
    await waitFor(() => expect(jumps).toEqual([{ y: 3000, held: true }]), { timeout: 15000 })
    await wait(450)
    fireEvent.wheel(window, { deltaY: 120 })
    expect(held()).toBe(false)

    await act(() => router.navigate('/about'))
    await screen.findByText('Страница за нас')
    expect(section(id)).toBeNull()
    await act(() => router.navigate(-1))
    await waitFor(() => expect(section(id)).not.toBeNull(), { timeout: 15000 })
    await wait(100)

    expect(address()).toBe(path)
    expect(jumps).toHaveLength(1)
    expect(held()).toBe(false)
  }, 30000)
})

// Ruling PF11: the page is the project's, solid from the top, with an
// inquiry of its own. Its preloads go out with the prerendered document only
// (ruling C5.4, mn.prerender.test.jsx), so a render in the browser adds none.
it('is a solid page of Многофамилна with an inquiry of its own, and adds no preload in the browser', () => {
  renderSiteAt(PATH)

  expect(mnModule.handle).toEqual({ project: 'mnogofamilna-sgrada', inquiry: true })
  expect('links' in mnModule).toBe(false)
  expect(document.head.querySelectorAll('link[rel="preload"]')).toHaveLength(0)
})

// Spec M3 §6.1: production's title and description.
it('keeps production’s head', () => {
  const head = mnModule.meta()
  expect(head).toContainEqual({ title: 'Многофамилна жилищна сграда - KSM Stroy' })
  expect(head).toContainEqual({ tagName: 'link', rel: 'canonical', href: 'https://www.ksmstroy.com/projects/mnogofamilna-sgrada' })
  expect(head).toContainEqual({
    name: 'description',
    content: 'Многофамилна жилищна сграда в ж.к. Връбница-1, гр. София: блок А и блок Б, по 72 апартамента на 9 етажа.',
  })
  // Its first picture, the building by day (client feedback 2026-12), is its
  // share image.
  expect(head).toContainEqual({ property: 'og:image', content: 'https://www.ksmstroy.com/img/mn-day-og.jpg' })
})
