import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import FloorList from './FloorList'
import { GR_PROJECT } from './projects/gr'
import { MN_PROJECT } from './projects/mn'

// The floor list: a row a floor, its counts in words and in a bar, the whole
// row a link to the floor (Task 11). The model is the explorer's shape, made
// by hand: only a floor's units, counts and colour are read.
const floorOf = (block, floor, counts, { colour = 'unknown', perFloor = 12 } = {}) => {
  const full = { available: 0, reserved: 0, sold: 0, blocked: 0, ...counts }
  const total = full.available + full.reserved + full.sold + full.blocked
  return [`${block}-${floor}`, { block, floor, units: Array.from({ length: total || perFloor }, () => ({})), counts: { ...full, total }, colour }]
}
const GR_MODEL = {
  floors: new Map([
    floorOf('А', 8, { available: 12 }),
    floorOf('А', 5, { available: 4, reserved: 2, sold: 6 }),
    floorOf('А', 3, { sold: 12 }),
    floorOf('А', 2, { available: 1, blocked: 1, sold: 10 }),
  ]),
}
const MN_MODEL = { floors: new Map([floorOf('А', 10, { available: 3, sold: 5 }, { colour: 'available', perFloor: 8 })]) }

const renderList = (props = {}) =>
  render(
    <MemoryRouter>
      <FloorList project={GR_PROJECT} model={GR_MODEL} block="А" {...props} />
    </MemoryRouter>,
  )
const rowOf = (floor) => document.querySelector(`.flr[data-k="А-${floor}"]`)
const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()

describe('FloorList', () => {
  it('lists block А’s floors 8 to 1, each a link to /projects/golden-residence/block-a?floor=N', () => {
    renderList()
    const rows = [...document.querySelectorAll('a.flr')]
    expect(rows.map((row) => row.dataset.k)).toEqual(['А-8', 'А-7', 'А-6', 'А-5', 'А-4', 'А-3', 'А-2', 'А-1'])
    expect(rows[3]).toHaveAttribute('href', '/projects/golden-residence/block-a?floor=5')
    expect(screen.getAllByRole('link')).toHaveLength(8)
  })

  it('says each floor in words, „няма свободни“ when none is free, and counts blocked', () => {
    renderList()
    expect(text(rowOf(5).querySelector('.flr__words'))).toBe('4 свободни · 2 резервирани · 6 продадени')
    expect(text(rowOf(3).querySelector('.flr__words'))).toBe('няма свободни · 12 продадени')
    expect(text(rowOf(2).querySelector('.flr__words'))).toBe('1 свободен · 10 продадени · 1 блокиран')
    expect(text(rowOf(5).querySelector('.flr__units'))).toBe('12 апартамента')
    expect(text(rowOf(5).querySelector('.flr__go'))).toBe('Вижте етажа')
  })

  it('splits the bar by status, in proportion', () => {
    renderList()
    const bar = rowOf(5).querySelector('.flr__bar')
    expect(bar).toHaveAttribute('aria-hidden', 'true')
    const parts = [...bar.querySelectorAll('i')]
    expect(parts.map((part) => part.className)).toEqual(['s-free', 's-reserved', 's-sold'])
    expect(parts.map((part) => part.style.flexGrow)).toEqual(['4', '2', '6'])
    expect(rowOf(2).querySelectorAll('.flr__bar i')).toHaveLength(3)
    expect(rowOf(2).querySelector('.flr__bar .s-blocked')).not.toBeNull()
    expect(rowOf(3).querySelectorAll('.flr__bar i')).toHaveLength(1)
  })

  it('reads „—“ before the data, never 0, and keeps every row a link', () => {
    renderList({ model: null })
    expect(screen.getAllByRole('link')).toHaveLength(8)
    expect(text(rowOf(5).querySelector('.flr__words'))).toBe('— свободни')
    expect(rowOf(5).querySelectorAll('.flr__bar i')).toHaveLength(0)
    expect(text(rowOf(5).querySelector('.flr__units'))).toBe('12 апартамента')
    expect(rowOf(5).textContent).not.toMatch(/\b0\b/)
  })

  it('opens in place with onOpen, and leaves the link to the browser without it', () => {
    const onOpen = vi.fn()
    const { unmount } = renderList({ onOpen })
    const row = rowOf(5)
    expect(fireEvent.click(row)).toBe(false)
    expect(onOpen).toHaveBeenCalledWith('А', 5, null, { opener: row })
    // A modified click is the browser's: a new tab.
    onOpen.mockClear()
    // (jsdom cannot open a tab: its own default is stopped before React sees it.)
    row.addEventListener('click', (event) => event.preventDefault(), { once: true })
    fireEvent.click(row, { ctrlKey: true })
    expect(onOpen).not.toHaveBeenCalled()
    unmount()
    renderList()
    // Without onOpen the router navigates and the click is not prevented by us.
    expect(rowOf(5)).toHaveAttribute('href', '/projects/golden-residence/block-a?floor=5')
  })

  it('names the attic „Етаж 10“, with „тавански“', () => {
    render(
      <MemoryRouter>
        <FloorList project={MN_PROJECT} model={MN_MODEL} block="А" />
      </MemoryRouter>,
    )
    const rows = [...document.querySelectorAll('a.flr')]
    expect(rows.map((row) => row.dataset.k)).toEqual(['А-10', 'А-9', 'А-8', 'А-7', 'А-6', 'А-5', 'А-4', 'А-3', 'А-2'])
    expect(rows[0]).toHaveAttribute('href', '/projects/mnogofamilna-sgrada/block-a?floor=10')
    expect(text(rows[0].querySelector('.flr__n'))).toBe('Етаж 10 тавански')
    expect(rows[0].querySelector('.flr__n small')).toHaveTextContent('тавански')
    expect(rows[1].querySelector('.flr__n small')).toBeNull()
    expect(text(rows[0].querySelector('.flr__units'))).toBe('8 апартамента')
  })

  it('keeps „Етаж 3“ as the label’s own text', () => {
    renderList()
    const label = screen.getAllByText(/^етаж 3$/i)[0]
    expect(label).toHaveClass('flr__n')
    expect(label.tagName).toBe('SPAN')
  })

  // Client feedback 2026-12 (Gate B): a lit row's mark is its floor's colour
  // (floorList.css), the model's: green with one free, yellow with none free
  // and one reserved, red when every one is sold or blocked; „unknown“, never
  // a status colour, before the data.
  it('gives each row its floor’s colour from the model, and „unknown“ without one', () => {
    const model = {
      floors: new Map([
        floorOf('А', 8, { available: 1, sold: 11 }, { colour: 'available' }),
        floorOf('А', 7, { reserved: 1, sold: 11 }, { colour: 'reserved' }),
        floorOf('А', 6, { sold: 11, blocked: 1 }, { colour: 'sold' }),
      ]),
    }
    const { unmount } = renderList({ model })
    expect([8, 7, 6, 5].map((floor) => rowOf(floor).dataset.colour)).toEqual(['available', 'reserved', 'sold', 'unknown'])
    unmount()

    renderList({ model: null })
    expect([...document.querySelectorAll('.flr')].map((row) => row.dataset.colour)).toEqual(Array(8).fill('unknown'))
  })

  it('lights its band through hotState, and shows the band’s hot floor', () => {
    const hotState = { hot: { key: 'А-3', source: 'mouse', on: 'panel' }, setHot: vi.fn(), scheduleClose: vi.fn(), cancelClose: vi.fn() }
    renderList({ hotState })
    expect(document.querySelectorAll('.flr.is-hot')).toHaveLength(1)
    expect(rowOf(3)).toHaveClass('is-hot')

    fireEvent.pointerEnter(rowOf(5), { pointerType: 'mouse' })
    expect(hotState.setHot).toHaveBeenCalledWith('А-5', 'mouse')
    hotState.setHot.mockClear()
    fireEvent.pointerEnter(rowOf(6), { pointerType: 'touch' })
    expect(hotState.setHot).not.toHaveBeenCalled()
    fireEvent.pointerLeave(rowOf(5), { pointerType: 'mouse' })
    expect(hotState.scheduleClose).toHaveBeenCalled()
    fireEvent.focus(rowOf(4))
    expect(hotState.setHot).toHaveBeenCalledWith('А-4', expect.stringMatching(/^(kbd|mouse)$/))
    fireEvent.blur(rowOf(4))
    expect(hotState.scheduleClose).toHaveBeenCalledTimes(2)
  })

  it('names each link with every visible word, apart from the decoration', () => {
    renderList()
    expect(rowOf(5)).toHaveAccessibleName('Блок А, етаж 5, 12 апартамента: 4 свободни, 2 резервирани, 6 продадени. Вижте етажа')
    expect(rowOf(3)).toHaveAccessibleName('Блок А, етаж 3, 12 апартамента: няма свободни, 12 продадени. Вижте етажа')
    expect(rowOf(2)).toHaveAccessibleName('Блок А, етаж 2, 12 апартамента: 1 свободен, 10 продадени, 1 блокиран. Вижте етажа')
  })

  it('names the attic and the rows before the data', () => {
    const { unmount } = render(
      <MemoryRouter>
        <FloorList project={MN_PROJECT} model={MN_MODEL} block="А" />
      </MemoryRouter>,
    )
    expect(document.querySelector('.flr[data-k="А-10"]')).toHaveAccessibleName('Блок А, етаж 10, тавански, 8 апартамента: 3 свободни, 5 продадени. Вижте етажа')
    unmount()
    renderList({ model: null })
    expect(rowOf(5)).toHaveAccessibleName('Блок А, етаж 5, 12 апартамента. Вижте етажа')
  })

  it('leaves a plain click to the router without onOpen, and a modified click to the browser', () => {
    const onOpen = vi.fn()
    const Where = () => {
      const { pathname, search } = useLocation()
      return <output>{pathname + search}</output>
    }
    render(
      <MemoryRouter>
        <FloorList project={GR_PROJECT} model={GR_MODEL} block="А" onOpen={onOpen} />
        <Where />
      </MemoryRouter>,
    )
    for (const modifier of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey']) {
      rowOf(5).addEventListener('click', (event) => event.preventDefault(), { once: true })
      fireEvent.click(rowOf(5), { [modifier]: true })
    }
    expect(onOpen).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('/')
    fireEvent.click(rowOf(5))
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('goes to the floor’s address on a plain click without onOpen', () => {
    const Where = () => {
      const { pathname, search } = useLocation()
      return <output>{pathname + search}</output>
    }
    render(
      <MemoryRouter>
        <FloorList project={GR_PROJECT} model={GR_MODEL} block="А" />
        <Where />
      </MemoryRouter>,
    )
    fireEvent.click(rowOf(5))
    expect(screen.getByRole('status')).toHaveTextContent('/projects/golden-residence/block-a?floor=5')
  })

  it('sets the floor hot as kbd from the keyboard’s focus, and from no pen or touch', () => {
    const hotState = { hot: null, setHot: vi.fn(), scheduleClose: vi.fn(), cancelClose: vi.fn() }
    renderList({ hotState })
    act(() => rowOf(4).focus())
    expect(hotState.setHot).toHaveBeenCalledWith('А-4', 'kbd')
    hotState.setHot.mockClear()
    for (const pointerType of ['pen', 'touch']) fireEvent.pointerEnter(rowOf(6), { pointerType })
    expect(hotState.setHot).not.toHaveBeenCalled()
  })

  it('lights nothing where a pointer’s press gives the row the focus', () => {
    const hotState = { hot: null, setHot: vi.fn(), scheduleClose: vi.fn(), cancelClose: vi.fn() }
    renderList({ hotState })
    fireEvent.pointerDown(rowOf(4), { pointerType: 'touch' })
    act(() => rowOf(4).focus())
    expect(hotState.setHot).not.toHaveBeenCalled()
  })
})
