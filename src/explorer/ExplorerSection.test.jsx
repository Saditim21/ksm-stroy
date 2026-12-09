import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetInquiry } from '../components/inquiry/inquiryStore'
import { setLenis } from '../utils/lenis'
import { Dated } from './captions'
import { ExplorerProvider } from './ExplorerContext'
import ExplorerSection from './ExplorerSection'
import { loadSurfaces } from './loadSurfaces'
import { loadUnitList } from './loadUnitList'
import { GR_PROJECT } from './projects/gr'
import { MN_PROJECT } from './projects/mn'
import { ExplorerTestProvider, named, snapshotAvailability } from './testing'

// The explorer's section on the Golden Residence page, #explorer (spec §8.2
// #3, §9), inside the page's ExplorerProvider: the stale-data notice, and the
// two ways in, the floor picker (FloorPicker.test.jsx, with the section's
// head) and the list. The availability store is stood in for by the sheets
// snapshot (useAvailability mocked); the stage's chunk is in.

let availability
vi.mock('../data/availability/useAvailability', () => ({ useAvailability: () => availability }))

const NOTICE = 'Наличността не се зареди. Показваме последните данни, които имаме; за актуална информация: +359 887 886 166.'
const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const floorRow = (block, floor) => document.querySelector(`#explorer .flr[data-k="${block}-${floor}"]`)

// Where the router is: the probe a test reads after a floor is opened.
function Where() {
  const { pathname, search } = useLocation()
  return <output data-testid="where">{decodeURIComponent(`${pathname}${search}`)}</output>
}

// An address the page is sent to without the explorer's own calls, as a
// link or a hand-edited address would.
function Go({ to, children }) {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(to, { replace: true })}>
      {children}
    </button>
  )
}

function renderSection(props = {}, url = '/projects/golden-residence') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="*"
          element={(
            <ExplorerProvider project={GR_PROJECT} routeBlock={null}>
              <ExplorerSection {...props} />
              <Where />
              <Go to="/projects/golden-residence?floor=А-3">go</Go>
              <Go to="/projects/golden-residence?view=list&unit=А%20502">go to А 502</Go>
            </ExplorerProvider>
          )}
        />
      </Routes>
    </MemoryRouter>,
  )
}

beforeAll(() => Promise.all([loadSurfaces(GR_PROJECT), loadUnitList()]))

beforeEach(() => {
  availability = snapshotAvailability()
})

afterEach(() => {
  resetInquiry()
})

describe('ExplorerSection', () => {
  it('sets the heading at the level it is given', () => {
    renderSection({ headingLevel: 3 })
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('Изберете етаж')
  })

  // Review Focus 1, spec §9: data built into the site is shown as dated.
  it('ExplorerSection shows the notice when a slot is built-in', () => {
    availability = snapshotAvailability({ 'block-a': 'built-in' })
    const { unmount } = renderSection()
    expect(screen.getByText((_, element) => element?.tagName === 'P' && text(element) === NOTICE)).toBeInTheDocument()
    unmount()

    availability = snapshotAvailability()
    renderSection()
    expect(screen.queryByText(/Наличността не се зареди/)).toBeNull()
  })
})

// Spec §7.8, §7.10: the two ways in. The tabs switch the address's ?view;
// the list loads on the first switch (ruling C8.5, loaded already here), and
// the floor picker's panel waits hidden, keeping its state.
describe('„По етажи“ and „Всички апартаменти“', () => {
  const tab = (name) => screen.getByRole('tab', { name })
  const panels = () => [...document.querySelectorAll('section#explorer [role="tabpanel"]')]

  it('puts the tabs right before the views, „По етажи“ selected', () => {
    renderSection()
    const tabs = screen.getByRole('tablist', { name: 'Как да търсите' })
    expect(tabs.nextElementSibling).toBe(document.querySelector('section#explorer .views'))
    expect(tab('По етажи')).toHaveAttribute('aria-selected', 'true')
    expect(panels().map((panel) => panel.hidden)).toEqual([false, true])
    expect(panels()[0]).toContainElement(document.querySelector('.fp'))
    expect(panels()[1]).toBeEmptyDOMElement()
  })

  it('shows the list for „Всички апартаменти“, ?view=list in the address, and the floors back for „По етажи“', async () => {
    renderSection()
    fireEvent.click(tab('Всички апартаменти'))

    await waitFor(() => expect(tab('Всички апартаменти')).toHaveAttribute('aria-selected', 'true'))
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/projects\/golden-residence\?view=list$/)
    expect(panels().map((panel) => panel.hidden)).toEqual([true, false])
    expect(within(panels()[1]).getByRole('group', { name: 'Статус' })).toBeInTheDocument()
    expect(panels()[1]).toHaveAttribute('aria-labelledby', tab('Всички апартаменти').id)

    fireEvent.click(tab('По етажи'))
    await waitFor(() => expect(tab('По етажи')).toHaveAttribute('aria-selected', 'true'))
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/projects\/golden-residence$/)
    expect(panels().map((panel) => panel.hidden)).toEqual([false, true])
  })

  // Client feedback 2026-12 (B5): the heading follows the view. „По етажи“
  // keeps „Изберете етаж“ with its line; „Всички апартаменти“ reads
  // „Изберете апартамент“ with a line of its own.
  it('heads the section by the view on show', async () => {
    renderSection()
    const heading = () => document.getElementById('ex-h')
    const lead = () => text(document.querySelector('#explorer .explorer__head .lead'))
    expect(text(heading())).toBe('Изберете етаж')
    expect(heading().querySelector('em')).toHaveTextContent('етаж')
    expect(lead()).toMatch(/^Изберете блок, после етаж/)

    fireEvent.click(tab('Всички апартаменти'))
    await waitFor(() => expect(text(heading())).toBe('Изберете апартамент'))
    expect(heading().querySelector('em')).toHaveTextContent('апартамент')
    expect(heading().tagName).toBe('H2')
    expect(screen.getByRole('region', { name: 'Изберете апартамент' })).toBe(document.getElementById('explorer'))
    expect(lead()).toBe('Филтрирайте по блок, етаж, вид и площ. Изберете ред, за да отворите апартамента.')
    expect(document.querySelector('#explorer .explorer__head .lead').textContent).toContain('и площ')

    fireEvent.click(tab('По етажи'))
    await waitFor(() => expect(text(heading())).toBe('Изберете етаж'))
    expect(lead()).toMatch(/^Изберете блок, после етаж/)
  })

  it('opens the list at once from ?view=list', async () => {
    renderSection({}, '/projects/golden-residence?view=list')
    await waitFor(() => expect(tab('Всички апартаменти')).toHaveAttribute('aria-selected', 'true'))
    expect(within(panels()[1]).getByText((_, element) => element?.classList.contains('lv__meta') && text(element) === '192 от 192 · 69 свободни')).toBeInTheDocument()
  })

  // Spec §7.11, ruling FR3: a block page's list starts on its own block, as
  // its floors do; the Golden Residence page's (above) on both.
  it('starts the list on a block page’s own block', async () => {
    renderSection({ routeBlock: 'Б' }, '/projects/golden-residence?view=list')
    await waitFor(() => expect(tab('Всички апартаменти')).toHaveAttribute('aria-selected', 'true'))
    const blocks = within(panels()[1]).getByRole('group', { name: 'Блок' })
    expect(within(blocks).getByRole('button', { name: 'Б' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(panels()[1]).getByText((_, element) => element?.classList.contains('lv__meta') && text(element) === '96 от 192 · 27 свободни')).toBeInTheDocument()
  })

  // Ruling F10, spec §7.8: a row opens its unit in the unit panel, through
  // the address, with no stage under it; closing it gives the row the focus
  // back.
  it('opens a row’s unit in the unit panel', async () => {
    renderSection({}, '/projects/golden-residence?view=list')
    const row = await screen.findByRole('row', { name: /^А 502\b/ })
    row.focus()
    fireEvent.click(row)

    expect(screen.getByTestId('where')).toHaveTextContent(/^\/projects\/golden-residence\?view=list&unit=А\+502$/)
    expect(screen.getByRole('dialog', { name: 'А 502' })).toBeInTheDocument()
    expect(document.querySelector('.ps')).toBeNull()
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(row)
  })
})

// Ruling C8.1 over the list (spec §11): a dialog the address opened over the
// list (a ?view=list link, a reload, Back onto it) has no opener, and the
// floor's row is in the picker's panel, which is hidden, so no browser would
// focus it. As the dialog closes, the focus goes to the unit's row in the
// list, else to the selected tab: never to the page's body. jsdom, unlike a
// browser, focuses inside a hidden subtree, so the focus on the unit's row or
// the tab also shows that the explorer never tries the hidden floor's row.
describe('the focus after a dialog over the list', () => {
  const selectedTab = () => screen.getByRole('tab', { name: 'Всички апартаменти' })
  const row = (label) => screen.queryByRole('row', { name: new RegExp(`^${label}\\b`) })
  afterEach(() => vi.restoreAllMocks())

  it('goes to the unit’s row as a unit panel with no stage under it closes', async () => {
    renderSection({}, '/projects/golden-residence?view=list&unit=А%20502')
    await screen.findByRole('dialog', { name: 'А 502' })
    expect(document.querySelector('.ps')).toBeNull()

    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/projects\/golden-residence\?view=list$/)
    expect(row('А 502')).not.toBeNull()
    expect(document.activeElement).toBe(row('А 502'))
  })

  // jsdom lays nothing out. The list's table as a browser would place it:
  // its box at `boxTop` px on the screen, 630 px tall under a 51 px head, and
  // the unit's row `under` rows of 65 px below the head, carried up as the
  // box scrolls. Placed once the landing has jumped to #explorer and its
  // dialog is open.
  async function landOnRow(label, under, boxTop) {
    renderSection({}, `/projects/golden-residence?view=list&unit=${encodeURIComponent(label)}`)
    await screen.findByRole('dialog', { name: label })
    const box = document.querySelector('#ex-list .lv__table')
    const head = box.querySelector('thead')
    const target = row(label)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function place() {
      const [top, height] = this === box ? [boxTop, 630] : this === head ? [boxTop, 51] : this === target ? [boxTop + 51 + under * 65 - box.scrollTop, 65] : [0, 0]
      return { top, bottom: top + height, height, left: 0, right: 1440, width: 1440, x: 0, y: top }
    })
    return { box, target }
  }
  const close = async () => {
    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  }

  // The list's table scrolls in a box of its own, under a sticky head: the
  // row is brought into the box's view, just under the head, so its ring
  // shows. Then it is on the screen, and the page stays where the landing
  // put it, as every focus given back here keeps it. At 1440 × 900: the box
  // spans 575–1205 px, and А 502, the 50th row, lies 49 rows under the head;
  // it comes to 626–691 px, on jsdom's 768 px screen.
  it('scrolls the table’s own box to the row, under its head, and not the page when the row is then on the screen', async () => {
    const { box, target } = await landOnRow('А 502', 49, 575)
    const pageScroll = vi.spyOn(window, 'scrollTo')
    const intoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView')

    await close()
    expect(document.activeElement).toBe(target)
    expect(box.scrollTop).toBe(49 * 65)
    expect(target.getBoundingClientRect()).toMatchObject({ top: 626, bottom: 691 })
    expect(pageScroll).not.toHaveBeenCalled()
    expect(intoView).not.toHaveBeenCalled()
  })

  // Ruling T8b: a row still off the screen once its box has scrolled (a
  // phone; the table's last rows at 1440) is brought on by the page, by the
  // least that shows it and its ring (inside the row, at −2 px), at once:
  // natively, and through Lenis where it runs, forced, as the dialog's lock
  // still holds it. At 390 × 844: the box starts at 900 px, below the
  // screen, and Б 101 is the 97th row; once the box has scrolled it lies at
  // 951–1016 px, 172 px under the screen's foot.
  it('then scrolls the page by the least that shows a row still under the screen, at once and through Lenis', async () => {
    vi.stubGlobal('innerHeight', 844)
    vi.stubGlobal('scrollY', 1200)
    const { box, target } = await landOnRow('Б 101', 96, 900)
    const lenis = { stop: vi.fn(), start: vi.fn(), scrollTo: vi.fn(), dimensions: { resize: vi.fn() } }
    setLenis(lenis)
    const pageScroll = vi.spyOn(window, 'scrollTo')
    try {
      await close()
      expect(document.activeElement).toBe(target)
      expect(box.scrollTop).toBe(96 * 65)
      expect(pageScroll.mock.calls).toEqual([[0, 1200 + 172]])
      expect(lenis.dimensions.resize).toHaveBeenCalled()
      expect(lenis.scrollTo.mock.calls).toEqual([[1200 + 172, { immediate: true, force: true }]])
    } finally {
      setLenis(null)
      vi.unstubAllGlobals()
    }
  })

  // The page scrolled down past the table's top, the row under its head is
  // above the screen: the page comes up by the least that shows it below the
  // fixed bar (scroll-padding-top, here 72 px). Without Lenis, natively.
  it('scrolls the page up by the least that shows a row above the screen, below the bar', async () => {
    vi.stubGlobal('scrollY', 3000)
    const { target } = await landOnRow('А 502', 49, -500)
    const computed = window.getComputedStyle
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => (
      element === document.documentElement ? { scrollPaddingTop: '72px' } : computed(element, pseudo)
    ))
    const pageScroll = vi.spyOn(window, 'scrollTo')
    try {
      await close()
      expect(document.activeElement).toBe(target)
      // The row lies at -449 px once its box has scrolled: 521 px up.
      expect(pageScroll.mock.calls).toEqual([[0, 3000 - 521]])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('goes to the selected tab when the filters leave the unit’s row out', async () => {
    renderSection({}, '/projects/golden-residence?view=list')
    const blocks = within(document.getElementById('ex-list')).getByRole('group', { name: 'Блок' })
    fireEvent.click(within(blocks).getByRole('button', { name: 'Б' }))
    fireEvent.click(screen.getByRole('button', { name: 'go to А 502' }))
    await screen.findByRole('dialog', { name: 'А 502' })

    fireEvent.keyDown(document.activeElement, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(row('А 502')).toBeNull()
    expect(document.activeElement).toBe(selectedTab())
  })

  it('goes to the selected tab as a stage with no opener closes', async () => {
    renderSection({}, '/projects/golden-residence?view=list&floor=А-5')
    const stage = await screen.findByRole('dialog', { name: named('Блок А · Етаж 5') })

    fireEvent.click(within(stage).getByRole('button', { name: 'Към сградата' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/projects\/golden-residence\?view=list$/)
    expect(document.activeElement).toBe(selectedTab())
  })
})

// A sentence and the date of the explorer's numbers: what Многофамилна's lit
// facade shows, under it on both its pages (spec M3 §5.1, §6.5; the
// concept's mnogofamilna-block-a.html:90), with the date while its numbers
// are the dated snapshot, none once its rows are live.
describe('Dated', () => {
  const caption = (project) => {
    render(
      <ExplorerTestProvider project={project}>
        <p data-testid="caption">
          <Dated>Светят етажите със свободни апартаменти</Dated>
        </p>
      </ExplorerTestProvider>,
    )
    return text(screen.getByTestId('caption'))
  }

  it('says what lights, as of the snapshot’s date', () => {
    expect(caption(MN_PROJECT)).toBe('Светят етажите със свободни апартаменти, по данни към 01.12.2025.')
  })

  it('drops the date with live rows', () => {
    expect(caption({ ...MN_PROJECT, dated: () => null })).toBe('Светят етажите със свободни апартаменти.')
  })
})

// Ruling C8.3: an inquiry's close gives the focus to nothing, and leaves no
// opening behind it: a stage the address opens later grows from nowhere and,
// as it closes, gives the focus to its own floor's row.
it('forgets the opening once an inquiry has closed the dialogs', async () => {
  renderSection()
  fireEvent.click(floorRow('А', 5))
  const stage = screen.getByRole('dialog', { name: named('Блок А · Етаж 5') })
  fireEvent.click(within(stage).getByRole('row', { name: /^А 502\b/ }))
  fireEvent.click(within(screen.getByRole('dialog', { name: 'А 502' })).getByRole('button', { name: named('Изпратете запитване за А 502') }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

  fireEvent.click(screen.getByRole('button', { name: 'go' }))
  const later = await screen.findByRole('dialog', { name: named('Блок А · Етаж 3') })
  fireEvent.click(within(later).getByRole('button', { name: 'Към сградата' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(document.activeElement).toBe(floorRow('А', 3))
})
