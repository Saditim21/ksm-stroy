import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { loadSurfaces } from '../../explorer/loadSurfaces'
import { GR_PROJECT } from '../../explorer/projects/gr'
import { LOADING, named, snapshotAvailability } from '../../explorer/testing'
import { mouseClick, tap } from '../../test/pointer'
import TeaserSection from './TeaserSection'

// Home's floor-by-floor teaser, #etazhi (spec §6.11; client feedback 2026-12,
// B4): the hinge, the stale-data notice when the data is built in, the floor
// picker as Golden Residence's page has it (FloorPickerView: the block tabs
// with their free counts, the room types, the building with its floor
// numbers and the floor rows), then one link to the list of all the
// apartments. The availability store is stood in for by the sheets snapshot.

let availability
vi.mock('../../data/availability/useAvailability', () => ({ useAvailability: () => availability }))
// The floor view's chunk, watched: a floor's click starts loading it.
vi.mock('../../explorer/loadSurfaces', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, loadSurfaces: vi.fn(actual.loadSurfaces) }
})

const FLOORS = [8, 7, 6, 5, 4, 3, 2, 1]
const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const section = () => document.querySelector('section#etazhi')
const facade = () => section().querySelector('.fx')
const row = (block, floor) => section().querySelector(`a.flr[data-k="${block}-${floor}"]`)
const rows = () => [...section().querySelectorAll('a.flr')].map((each) => each.dataset.k)
const band = (block, floor) => facade().querySelector(`[data-k="${block}-${floor}"]`)
const tabs = () => within(section()).getByRole('group', { name: 'Блок' })
const offered = () => [...tabs().children].map((each) => [text(each), each.getAttribute('aria-pressed')])
const where = () => screen.getByTestId('where').textContent

// Where the router is, with the hash.
function Where() {
  const { pathname, search, hash } = useLocation()
  return <output data-testid="where">{decodeURIComponent(`${pathname}${search}${hash}`)}</output>
}

function renderTeaser() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="*" element={<><TeaserSection /><Where /></>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  availability = snapshotAvailability()
  loadSurfaces.mockClear()
})

it('heads #etazhi „Golden Residence, етаж по етаж“, its italic word „етаж“, with its lead', () => {
  renderTeaser()
  const heading = within(section()).getByRole('heading', { level: 2 })
  const lead = section().querySelector('.hinge .lead')

  expect(text(heading)).toBe('Golden Residence, етаж по етаж')
  expect(heading.querySelector('em')).toHaveTextContent(/^етаж$/)
  expect(section()).toHaveAccessibleName('Golden Residence, етаж по етаж')
  expect(text(lead)).toBe('Изберете блок и етаж. Ще видите плана на етажа с всеки апартамент.')
  // Spec §3.3: a one-letter word stays with the word after it.
  expect(lead.textContent).toContain('и етаж')
  expect(lead.textContent).toContain('с всеки')
})

it('shows Golden Residence’s floors as rows, with their counts in words', () => {
  renderTeaser()

  // The block tabs with their free counts, and the selected block's room types.
  expect(offered()).toEqual([['Блок А 42 свободни', 'true'], ['Блок Б 27 свободни', 'false']])
  expect(text(section().querySelector('.fp__types'))).toBe('56 двустайни · 32 тристайни · 8 ателиета')
  // The building, its floors numbered beside it, the other block veiled.
  expect(facade()).toHaveClass('fx--picker')
  expect(facade()).toHaveAttribute('data-block', 'А')
  expect([...facade().querySelectorAll('.fx__no')].map((number) => number.textContent)).toEqual(FLOORS.map(String))
  expect([...facade().querySelectorAll('.fx__veil')].map((veil) => veil.dataset.block)).toEqual(['Б'])
  // A row a floor, the top one first, its counts in words, never as a large
  // count beside a small floor number.
  expect(rows()).toEqual(FLOORS.map((floor) => `А-${floor}`))
  expect(text(row('А', 5).querySelector('.flr__n'))).toBe('Етаж 5')
  expect(text(row('А', 5).querySelector('.flr__words'))).toBe('4 свободни · 2 резервирани · 6 продадени')
  expect(row('А', 5)).toHaveAccessibleName('Блок А, етаж 5, 12 апартамента: 4 свободни, 2 резервирани, 6 продадени. Вижте етажа')
  expect(section().querySelectorAll('.fx__rail, .fx__cnt, .fx--compact')).toHaveLength(0)

  fireEvent.click(within(tabs()).getByRole('button', { name: named('Блок Б 27 свободни') }))
  expect(offered().map(([, pressed]) => pressed)).toEqual(['false', 'true'])
  expect(facade()).toHaveAttribute('data-block', 'Б')
  expect(rows()).toEqual(FLOORS.map((floor) => `Б-${floor}`))
  // The address holds no block: Home stays where it is.
  expect(where()).toBe('/')
})

// Spec §9: before the data every count is `—`, never a zero.
it('says „— свободни“ before the data', () => {
  availability = LOADING
  renderTeaser()
  expect(offered()).toEqual([['Блок А — свободни', 'true'], ['Блок Б — свободни', 'false']])
  expect([...section().querySelectorAll('.flr__words')].map(text)).toEqual(Array(8).fill('— свободни'))
  expect(section().querySelector('.fp').textContent).not.toMatch(/\b0\b/)
})

// The picker's row and the building's band light as one, as on Golden
// Residence's page.
it('lights a row’s floor on the building', () => {
  renderTeaser()
  fireEvent.pointerEnter(row('А', 5), { pointerType: 'mouse' })
  expect(band('А', 5)).toHaveClass('is-hot')
  expect(row('А', 5)).toHaveClass('is-hot')
})

// Spec §7.2, ruling F11: a floor opens on the Golden Residence page, whose
// deep link jumps to the explorer and opens the floor's view (spec §7.10).
// The view's chunk starts loading with the click, and not before: Home warms
// nothing as the picker comes near.
it('opens a floor on Golden Residence’s page', () => {
  renderTeaser()
  fireEvent.pointerEnter(section().querySelector('.fp'), { pointerType: 'mouse' })
  act(() => row('А', 7).focus())
  expect(loadSurfaces).not.toHaveBeenCalled()

  mouseClick(row('А', 5))
  expect(where()).toBe('/projects/golden-residence?floor=А-5')
  expect(loadSurfaces).toHaveBeenCalledTimes(1)
  expect(loadSurfaces).toHaveBeenCalledWith(GR_PROJECT)
})

it.each([
  ['a mouse click', (element) => mouseClick(element)],
  ['a finger’s tap', (element) => tap(element)],
])('opens a floor of the building on Golden Residence’s page at once, on %s', (_, press) => {
  renderTeaser()
  press(band('А', 3).firstElementChild)
  expect(where()).toBe('/projects/golden-residence?floor=А-3')
  expect(loadSurfaces).toHaveBeenCalledTimes(1)
})

// A click that opens a tab or a window stays the browser's: it follows the
// row's link, to the floor on its block's page. (jsdom cannot open a tab: its
// own default is stopped before React sees it, as FloorList.test.jsx does.)
it.each([
  ['Ctrl', { ctrlKey: true }],
  ['⌘', { metaKey: true }],
  ['Shift', { shiftKey: true }],
  ['Alt', { altKey: true }],
])('leaves a click with %s on a row to the row’s link, the floor on its block’s page', (_, click) => {
  renderTeaser()
  expect(row('А', 5)).toHaveAttribute('href', '/projects/golden-residence/block-a?floor=5')
  row('А', 5).addEventListener('click', (event) => event.preventDefault(), { once: true })
  fireEvent.click(row('А', 5), click)
  expect(where()).toBe('/')
  expect(loadSurfaces).not.toHaveBeenCalled()
})

// One link in place of the two ways: the list of every apartment, on Golden
// Residence's page (?view=list#explorer). Its arrow is drawn, and hidden from
// assistive technology, as the site's actions draw theirs (Button.jsx).
it('leads to all 192 apartments in the list, on Golden Residence’s page', () => {
  renderTeaser()
  const link = within(section()).getByRole('link', { name: named('Всички 192 апартамента в списък') })

  expect(link).toHaveAttribute('href', '/projects/golden-residence?view=list#explorer')
  expect(link.textContent).toContain('в списък')
  expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  expect(section().compareDocumentPosition(link) & Node.DOCUMENT_POSITION_CONTAINED_BY).toBeTruthy()
  expect(section().querySelector('.fp').compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(screen.queryByText(/По етажи|Всички апартаменти/)).toBeNull()
})

// Spec §9: Home never shows the built-in counts without saying so; the notice
// stands over the picker, as over Golden Residence's explorer.
it('shows the notice over the picker when a Golden Residence slot is built-in, and not over live data', () => {
  availability = snapshotAvailability({ garages: 'built-in' })
  const { unmount } = renderTeaser()
  const notice = within(section()).getByText(/^Наличността не се зареди\./)
  expect(notice).toHaveClass('teaser__notice')
  expect(notice.compareDocumentPosition(section().querySelector('.fp')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  unmount()

  availability = snapshotAvailability()
  renderTeaser()
  expect(screen.queryByText(/Наличността не се зареди/)).toBeNull()
})
