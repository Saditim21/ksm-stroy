import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { getSnapshot, subscribe } from '../data/availability/store'
import { mouseClick, tap } from '../test/pointer'
import { ExplorerProvider } from './ExplorerContext'
import ExplorerSection from './ExplorerSection'
import { loadSurfaces } from './loadSurfaces'
import { loadUnitList } from './loadUnitList'
import { GR_PROJECT } from './projects/gr'
import { LOADING, named, snapshotAvailability, snapshotData } from './testing'

// „Изберете етаж“ (client feedback 2026-12, §5.3), in the explorer's section
// inside its provider, as Golden Residence's pages have it: the head, the
// block tabs, the building and the floor list (FloorList.test.jsx has the
// rows' own cases). The store is the sheets snapshot (useAvailability
// mocked); the floor view's chunk is in (FloorPicker.load.test.jsx loads it).

let availability
vi.mock('../data/availability/useAvailability', () => ({ useAvailability: () => availability }))

const GR = '/projects/golden-residence'
const NOTICE = 'Наличността не се зареди. Показваме последните данни, които имаме; за актуална информация: +359 887 886 166.'
const FLOORS = [8, 7, 6, 5, 4, 3, 2, 1]

const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const section = () => document.querySelector('section#explorer')
const facade = () => section().querySelector('.fx')
const row = (block, floor) => section().querySelector(`.flr[data-k="${block}-${floor}"]`)
const band = (block, floor) => facade().querySelector(`[data-k="${block}-${floor}"]`)
const number = (floor) => [...facade().querySelectorAll('.fx__no')].find((each) => each.textContent === String(floor))
const colours = (floor) => [band('А', floor), number(floor), row('А', floor)].map((each) => each.dataset.colour)
const tabs = () => within(section()).getByRole('group', { name: 'Блок' })
const tab = (name) => within(tabs()).getByRole('button', { name: named(name) })
const offered = () => [...tabs().children].map((each) => [text(each), each.getAttribute('aria-pressed')])
const types = () => text(section().querySelector('.fp__types'))
const where = () => screen.getByTestId('where').textContent
const arrival = () => screen.getByTestId('where').dataset.arrive

function Where() {
  const { pathname, search, state } = useLocation()
  return <output data-testid="where" data-arrive={state?.arrive}>{decodeURIComponent(`${pathname}${search}`)}</output>
}

function renderSection({ routeBlock = null, at = routeBlock ? `${GR}/block-${routeBlock === 'А' ? 'a' : 'b'}` : GR } = {}) {
  return render(
    <MemoryRouter initialEntries={[at]}>
      <Routes>
        <Route
          path="*"
          element={(
            <ExplorerProvider project={GR_PROJECT} routeBlock={routeBlock}>
              <ExplorerSection routeBlock={routeBlock} />
              <Where />
            </ExplorerProvider>
          )}
        />
      </Routes>
    </MemoryRouter>,
  )
}

const stageOf = (block, floor) => screen.findByRole('dialog', { name: named(`Блок ${block} · Етаж ${floor}`) })
const close = async (stage) => {
  fireEvent.click(within(stage).getByRole('button', { name: 'Към сградата' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

beforeAll(() => Promise.all([loadSurfaces(GR_PROJECT), loadUnitList()]))

beforeEach(() => {
  availability = snapshotAvailability()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('„Изберете етаж“', () => {
  it('heads the section „Изберете етаж“, with the help line and the legend', () => {
    renderSection()
    const heading = within(section()).getByRole('heading', { level: 2 })

    expect(text(heading)).toBe('Изберете етаж')
    expect(heading.querySelector('em')).toHaveTextContent(/^етаж$/)
    expect(section()).toHaveAccessibleName('Изберете етаж')
    expect(text(section().querySelector('.lead'))).toBe('Изберете блок, после етаж: ще видите плана на етажа с всеки апартамент и площите на стаите. Наличността е от таблиците на КСМ Строй.')
    // The client's name never breaks across lines.
    expect(section().querySelector('.lead').textContent).toContain('КСМ\u00a0Строй.')
    const legend = within(section()).getByRole('list', { name: 'Легенда' })
    expect(within(legend).getAllByRole('listitem').map(text)).toEqual(['Свободен', 'Резервиран', 'Продаден', 'Блокиран'])
  })

  it('offers the blocks with their free counts, „— свободни“ before the data, and the selected block’s room types', () => {
    availability = LOADING
    const { unmount } = renderSection()
    expect(offered()).toEqual([['Блок А — свободни', 'true'], ['Блок Б — свободни', 'false']])
    expect(types()).toBe('— двустайни · — тристайни · — ателиета')
    expect(section().querySelector('.fp').textContent).not.toMatch(/\b0\b/)
    unmount()

    // Block Б's sheet with one type, to tell whose types show.
    availability = snapshotAvailability()
    for (const unit of availability.data['golden-residence']['block-b']) unit.type = '2-стаен'
    renderSection()
    expect(offered()).toEqual([['Блок А 42 свободни', 'true'], ['Блок Б 27 свободни', 'false']])
    expect(types()).toBe('56 двустайни · 32 тристайни · 8 ателиета')
    // A line breaks after a „·“ alone.
    expect(document.querySelector('.fp__types').textContent).toBe('56\u00a0двустайни\u00a0· 32\u00a0тристайни\u00a0· 8\u00a0ателиета')
    fireEvent.click(tab('Блок Б 27 свободни'))
    expect(offered().map(([, pressed]) => pressed)).toEqual(['false', 'true'])
    expect(types()).toBe('96 двустайни')
  })

  it('says „1 свободен“, and „няма свободни“ for a block with none', () => {
    const { 'block-a': a, 'block-b': b } = availability.data['golden-residence']
    for (const unit of [...a, ...b]) unit.status = 'Продаден'
    a[0].status = 'Свободен'
    renderSection()
    expect(offered().map(([words]) => words)).toEqual(['Блок А 1 свободен', 'Блок Б няма свободни'])
  })

  it('veils the other block and lists the selected block’s floors', () => {
    renderSection()
    const shown = () => ({
      block: facade().dataset.block,
      veiled: [...facade().querySelectorAll('.fx__veil')].map((veil) => veil.dataset.block),
      bands: [...facade().querySelectorAll('[data-k]')].map((each) => each.dataset.k),
      numbers: [...facade().querySelectorAll('.fx__no')].map((number) => number.textContent),
      rows: [...section().querySelectorAll('.flr')].map((each) => each.dataset.k),
    })
    const of = (block) => FLOORS.map((floor) => `${block}-${floor}`)
    const numbers = FLOORS.map(String)

    expect(shown()).toEqual({ block: 'А', veiled: ['Б'], bands: of('А'), numbers, rows: of('А') })
    fireEvent.click(tab('Блок Б 27 свободни'))
    expect(shown()).toEqual({ block: 'Б', veiled: ['А'], bands: of('Б'), numbers, rows: of('Б') })
    // The address holds an open floor, never the block alone.
    expect(where()).toBe(GR)
  })

  it('picks the other block from its veiled half, as its tab does', () => {
    renderSection()
    fireEvent.click(facade().querySelector('.fx__veil'))
    expect(tab('Блок Б 27 свободни')).toHaveAttribute('aria-pressed', 'true')
    expect(row('Б', 5)).toBeInTheDocument()
  })

  // The first click turns the building to block Б, so the second lands on a
  // floor of it.
  it('only picks the block on a double click on that half', () => {
    renderSection()
    fireEvent.click(facade().querySelector('.fx__veil'), { detail: 1 })
    fireEvent.click(band('Б', 4).firstElementChild, { detail: 2 })
    expect(facade()).toHaveAttribute('data-block', 'Б')
    expect(where()).toBe(GR)
  })

  it('says under the building which half is which block', () => {
    renderSection()
    expect(text(facade().querySelector('.fx__cap'))).toBe('Посочете етаж в списъка или на сградата. Блок А е лявата половина, Блок Б дясната.')
  })

  // Review Focus 2: a block whose sheet failed shows the data built into the
  // site, with the notice, never a zero. The store's own answer, its API
  // having no rows for block А: the built-in ones have 82 free, the sheet 42.
  it('shows the fallback’s counts and the stale notice when a block’s sheet failed', async () => {
    const projects = snapshotData()
    projects['golden-residence']['block-a'] = null
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ updatedAt: availability.updatedAt, projects })))
    const unsubscribe = subscribe(() => {})
    await waitFor(() => expect(getSnapshot().status).toBe('ready'))
    unsubscribe()
    availability = getSnapshot()

    renderSection()
    expect(screen.getByText((_, element) => element?.tagName === 'P' && text(element) === NOTICE)).toBeInTheDocument()
    expect(offered().map(([words]) => words)).toEqual(['Блок А 82 свободни', 'Блок Б 27 свободни'])
    expect(text(row('А', 5).querySelector('.flr__words'))).toBe('10 свободни · 1 резервиран · 1 продаден')
  })
})

describe('the building beside the list', () => {
  it('lights a row’s band and the band’s row', () => {
    vi.useFakeTimers()
    renderSection()
    const lit = () => [...section().querySelectorAll('.is-hot')].map((each) => each.dataset.k ?? `№ ${each.textContent}`)

    fireEvent.pointerEnter(row('А', 5), { pointerType: 'mouse' })
    expect(lit()).toEqual(['А-5', '№ 5', 'А-5'])
    expect(band('А', 5)).toHaveClass('is-hot')
    expect(row('А', 5)).toHaveClass('is-hot')

    fireEvent.pointerOver(band('А', 3).firstElementChild, { pointerType: 'mouse' })
    expect(lit()).toEqual(['А-3', '№ 3', 'А-3'])

    fireEvent.pointerLeave(facade().querySelector('.fx__stage'), { pointerType: 'mouse' })
    act(() => vi.advanceTimersByTime(320))
    expect(lit()).toEqual([])

    act(() => row('А', 7).focus())
    expect(lit()).toEqual(['А-7', '№ 7', 'А-7'])
  })

  // Client feedback 2026-12 (Gate B): a lit floor shows its own colour, not
  // the brass light: green with one free apartment, yellow with none free and
  // one reserved, red when every one is sold or blocked. The band, its number
  // and its row carry the colour; floorPicker.css and floorList.css paint it.
  it('gives the band, its number and its row the floor’s own colour', () => {
    const units = availability.data['golden-residence']['block-a']
    const on = (floor) => units.filter((unit) => unit.floor === String(floor))
    on(5).forEach((unit, i) => { unit.status = i === 0 ? 'Свободен' : 'Продаден' })
    on(4).forEach((unit, i) => { unit.status = i === 0 ? 'Резервиран' : 'Продаден' })
    on(3).forEach((unit) => { unit.status = 'Продаден' })
    on(2).forEach((unit, i) => { unit.status = i === 0 ? 'Блокиран' : 'Продаден' })
    renderSection()
    expect(colours(5)).toEqual(['available', 'available', 'available'])
    expect(colours(4)).toEqual(['reserved', 'reserved', 'reserved'])
    expect(colours(3)).toEqual(['sold', 'sold', 'sold'])
    expect(colours(2)).toEqual(['sold', 'sold', 'sold'])
  })

  it('lights no floor in a status colour before the data comes', () => {
    availability = LOADING
    renderSection()
    for (const floor of FLOORS) expect(colours(floor), `floor ${floor}`).toEqual(['unknown', 'unknown', 'unknown'])
  })

  // The two-step tap is the other modes': here the row says what a preview
  // would.
  it.each([
    ['a mouse click', (floor) => mouseClick(floor)],
    ['a finger’s tap', (floor) => tap(floor)],
    ['a pen’s tap', (floor) => tap(floor, 'pen')],
  ])('opens a floor of the building at once on %s', async (_, press) => {
    renderSection()
    press(band('А', 4).firstElementChild)
    expect(where()).toBe(`${GR}?floor=А-4`)
    await close(await stageOf('А', 4))
    expect(document.activeElement).toBe(row('А', 4))
  })

  it('keeps the facade out of the tab order', () => {
    renderSection()
    expect(facade()).toHaveAttribute('aria-hidden', 'true')
    expect(facade().querySelectorAll('a, button, input, select, textarea, summary, [tabindex], [contenteditable]')).toHaveLength(0)
    expect(facade().querySelector('svg')).toHaveAttribute('focusable', 'false')
  })
})

describe('a floor opened and closed', () => {
  it('opens a floor in place from its row, and gives focus back to that row on close', async () => {
    renderSection()
    mouseClick(row('А', 5))
    expect(where()).toBe(`${GR}?floor=А-5`)
    // No landing: the page is at the picker already.
    expect(document.documentElement).not.toHaveAttribute('data-eu-hold')

    await close(await stageOf('А', 5))
    expect(where()).toBe(GR)
    expect(document.activeElement).toBe(row('А', 5))
  })

  // The building is the pointer's alone (aria-hidden), so what it opens hands
  // on the floor's row, as the row does: the focus goes there.
  it('opens a floor from the building, and gives focus to that floor’s row on close', async () => {
    renderSection()
    mouseClick(band('А', 5).firstElementChild)
    expect(where()).toBe(`${GR}?floor=А-5`)

    await close(await stageOf('А', 5))
    expect(document.activeElement).toBe(row('А', 5))
  })

  // The row is brought onto the screen by the least that shows it with its
  // ring, which lies outside it, in its scroll margin (floorPicker.css): here
  // 92 px tall at 900 px, under jsdom's 768 px screen.
  it('follows the floor view to the block and the floor it showed last, whose row takes the focus, on the screen', async () => {
    renderSection()
    mouseClick(row('А', 5))
    const stage = await stageOf('А', 5)
    fireEvent.click(within(within(stage).getByRole('group', { name: 'Блок' })).getByRole('button', { name: named('Блок Б') }))
    fireEvent.click(within(stage).getByRole('button', { name: 'Етаж 2' }))
    expect(where()).toBe(`${GR}?floor=Б-2`)
    const target = row('Б', 2)
    target.style.setProperty('scroll-margin-top', '8px')
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({ top: 900, bottom: 992, height: 92 })
    vi.stubGlobal('scrollY', 1000)
    const scrolled = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})

    await close(stage)
    expect(facade()).toHaveAttribute('data-block', 'Б')
    expect(offered().map(([, pressed]) => pressed)).toEqual(['false', 'true'])
    expect(document.activeElement).toBe(target)
    expect(scrolled.mock.calls).toEqual([[0, 1000 + 992 + 8 - 768]])
  })

  it('shows a deep link’s block behind its floor view, and gives that floor’s row the focus', async () => {
    renderSection({ at: `${GR}?floor=Б-5` })
    const stage = await stageOf('Б', 5)
    expect(facade()).toHaveAttribute('data-block', 'Б')
    await close(stage)
    expect(document.activeElement).toBe(row('Б', 5))
  })

  it('gives the focus to the floor’s row as an apartment opened with no floor view under it closes', async () => {
    renderSection({ at: `${GR}?unit=Б%20503` })
    await screen.findByRole('dialog', { name: 'Б 503' })
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(facade()).toHaveAttribute('data-block', 'Б')
    expect(document.activeElement).toBe(row('Б', 5))
  })

  // An apartment opened from the list is not the picker's: its block stays.
  it('keeps its block while the list opens the other block’s apartments', async () => {
    renderSection({ at: `${GR}?view=list&unit=Б%20503` })
    await screen.findByRole('dialog', { name: 'Б 503' })
    expect(facade()).toHaveAttribute('data-block', 'А')
  })
})

// A block's page: its own block in place, the other's a link to its page, as
// the floor view's switch has them (PlanStage.jsx).
describe('on a block’s page', () => {
  const other = () => within(tabs()).getByRole('link')

  it.each([
    ['А', [['Блок А 42 свободни', 'true'], ['Блок Б 27 свободни', null]], `${GR}/block-b`],
    ['Б', [['Блок А 42 свободни', null], ['Блок Б 27 свободни', 'true']], `${GR}/block-a`],
  ])('starts on block %s, and links the other block to its page', (routeBlock, expected, href) => {
    renderSection({ routeBlock })
    expect(facade()).toHaveAttribute('data-block', routeBlock)
    expect(offered()).toEqual(expected)
    expect(other()).toHaveAttribute('href', href)
  })

  // The two pages differ in their block alone, so the change runs without the
  // doors (src/root.jsx).
  it('follows that link at once, from the tab or the veiled half', () => {
    const { unmount } = renderSection({ routeBlock: 'А' })
    mouseClick(other())
    expect([where(), arrival()]).toEqual([`${GR}/block-b`, 'cut'])
    unmount()

    renderSection({ routeBlock: 'А' })
    fireEvent.click(facade().querySelector('.fx__veil'))
    expect([where(), arrival()]).toEqual([`${GR}/block-b`, 'cut'])
  })

  // ?floor=Б-5 on block А's page opens block Б's floor there.
  it('comes back to its own block in place, after a floor of the other’s', async () => {
    renderSection({ routeBlock: 'А', at: `${GR}/block-a?floor=Б-5` })
    await close(await stageOf('Б', 5))
    expect(offered()).toEqual([['Блок А 42 свободни', 'false'], ['Блок Б 27 свободни', 'true']])
    fireEvent.click(tab('Блок А 42 свободни'))
    expect(facade()).toHaveAttribute('data-block', 'А')
    expect(where()).toBe(`${GR}/block-a`)
  })
})
