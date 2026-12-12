import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { rulesFor, rulesOf, valueOf } from '../test/css'
import { buildModel } from './model'
import { GR_PROJECT } from './projects/gr'
import { snapshotData } from './testing'
import UnitList from './UnitList'

// „Всички апартаменти“ (spec §7.8; extract §4.26; the concept's gr.js:106-183):
// all 192 apartments in one table, with the filters Блок, Етаж, Вид, Площ,
// Изложение and Статус, the live meta „N от 192 · K свободни“, sorting by Имот,
// Етаж and Обща площ, and rows that open their unit. On the sheets snapshot the
// concept shows (extract §5.4).

const MODEL = buildModel(snapshotData(), GR_PROJECT)
const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const pills = (name) => within(screen.getByRole('group', { name })).getAllByRole('button')
const pill = (group, name) => within(screen.getByRole('group', { name: group })).getByRole('button', { name })
const options = (label) => [...screen.getByLabelText(label).options].map(text)
const meta = () => document.querySelector('.lv__meta')
const rows = () => [...document.querySelectorAll('.lv tbody tr.row')]
const firstCells = () => rows().map((row) => text(row.querySelector('td')))

function renderList(props = {}) {
  const onUnit = vi.fn()
  render(<UnitList project={GR_PROJECT} model={MODEL} onUnit={onUnit} {...props} />)
  return onUnit
}

describe('the filters', () => {
  it('offers Блок, Вид and Статус as pills, „Всички“ pressed in each', () => {
    renderList()
    expect(pills('Блок').map(text)).toEqual(['Всички', 'А', 'Б'])
    expect(pills('Вид').map(text)).toEqual(['Всички', 'Двустаен', 'Тристаен', 'Ателие'])
    expect(pills('Статус').map(text)).toEqual(['Всички', 'Свободни', 'Резервирани', 'Продадени', 'Блокирани'])
    for (const group of ['Блок', 'Вид', 'Статус']) {
      expect(pills(group).map((each) => each.getAttribute('aria-pressed'))).toEqual(pills(group).map((_, i) => String(i === 0)))
    }
  })

  // Spec §7.11, ruling FR3: a block page's list starts on its own block.
  it('starts on the block it is given, its pill pressed', () => {
    renderList({ block: 'Б' })
    expect(pills('Блок').map((each) => each.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true'])
    expect(text(meta())).toBe('96 от 192 · 27 свободни')
    expect(firstCells()[0]).toBe('Б 101')
  })

  it('presses the pill chosen, and only it in its group', () => {
    renderList()
    fireEvent.click(pill('Блок', 'Б'))
    expect(pills('Блок').map((each) => each.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true'])
    expect(pills('Статус')[0]).toHaveAttribute('aria-pressed', 'true')
  })

  // Spec §7.8's options.
  it('offers Етаж, Площ and Изложение as selects', () => {
    renderList()
    expect(options('Етаж')).toEqual(['Всички', 'етаж 1', 'етаж 2', 'етаж 3', 'етаж 4', 'етаж 5', 'етаж 6', 'етаж 7', 'етаж 8'])
    expect(options('Площ')).toEqual(['Всяка', 'до 70 м²', '70–100 м²', 'над 100 м²'])
    expect(options('Изложение')).toEqual(['Всяко', 'юг', 'изток', 'запад', 'север'])
  })

  // Spec §3.3: a number and its unit never part.
  it('keeps each area’s number with its „м²“', () => {
    renderList()
    const areas = [...screen.getByLabelText('Площ').options].slice(1).map((option) => option.textContent)
    expect(areas).toEqual(['до 70\u00a0м²', '70–100\u00a0м²', 'над 100\u00a0м²'])
  })

  it('filters by a floor, an area and an exposure chosen in the selects', () => {
    renderList()
    fireEvent.change(screen.getByLabelText('Етаж'), { target: { value: '5' } })
    expect(rows()).toHaveLength(24)
    expect(rows().every((row) => text(row.querySelector('.c-floor')) === '5')).toBe(true)

    fireEvent.change(screen.getByLabelText('Етаж'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Изложение'), { target: { value: 'юг' } })
    expect(rows()).toHaveLength(40)
    fireEvent.change(screen.getByLabelText('Площ'), { target: { value: 'nad-100' } })
    expect(rows().length).toBeGreaterThan(0)
    expect(rows().every((row) => /юг/i.test(text(row.querySelector('.c-expo'))))).toBe(true)
  })
})

describe('the meta', () => {
  it('reads „192 от 192 · 69 свободни“, live', () => {
    renderList()
    expect(meta()).toHaveAttribute('aria-live', 'polite')
    expect(text(meta())).toBe('192 от 192 · 69 свободни')
  })

  it('reads „27 от 192 · 27 свободни“ after Б and Свободни', () => {
    renderList()
    fireEvent.click(pill('Блок', 'Б'))
    fireEvent.click(pill('Статус', 'Свободни'))
    expect(text(meta())).toBe('27 от 192 · 27 свободни')
    expect(rows()).toHaveLength(27)
  })

  // Spec §9: `—` until the data arrives, never a zero, and no empty-list line.
  it('reads „—“ until the data arrives, with no rows and no empty-list line', () => {
    renderList({ model: null })
    expect(text(meta())).toBe('— от 192 · — свободни')
    expect(rows()).toHaveLength(0)
    expect(screen.queryByText(/Няма апартаменти/)).toBeNull()
  })
})

describe('the empty list', () => {
  // Block А's sheet gives no exposure.
  it('says „Няма апартаменти с тези условия. Махнете някой филтър.“ for a combination with none', () => {
    renderList()
    fireEvent.click(pill('Блок', 'А'))
    fireEvent.change(screen.getByLabelText('Изложение'), { target: { value: 'север' } })
    expect(rows()).toHaveLength(0)
    expect(text(meta())).toBe('0 от 192 · 0 свободни')
    const empty = document.querySelector('.lv__empty')
    expect(text(empty)).toBe('Няма апартаменти с тези условия. Махнете някой филтър.')
    expect(empty).toHaveAttribute('colspan', '6')
  })
})

describe('the table', () => {
  it('has the columns Имот, Етаж, Вид, Обща площ, Изложение and Статус', () => {
    renderList()
    expect(screen.getAllByRole('columnheader').map(text)).toEqual(['Имот', 'Етаж', 'Вид', 'Обща площ', 'Изложение', 'Статус'])
  })

  it('starts by the unit’s id, ascending', () => {
    renderList()
    expect(firstCells().slice(0, 2)).toEqual(['А 101', 'А 102'])
    expect(screen.getByRole('columnheader', { name: 'Имот' })).toHaveAttribute('aria-sort', 'ascending')
  })

  it('toggles the order by „Обща площ“', () => {
    renderList()
    const header = screen.getByRole('button', { name: 'Обща площ' })
    fireEvent.click(header)
    expect(text(rows()[0].children[3])).toBe('43,98 м²')
    expect(screen.getByRole('columnheader', { name: 'Обща площ' })).toHaveAttribute('aria-sort', 'ascending')
    expect(screen.getByRole('columnheader', { name: 'Имот' })).not.toHaveAttribute('aria-sort')

    fireEvent.click(header)
    expect(text(rows()[0].children[3])).toBe('114,58 м²')
    expect(screen.getByRole('columnheader', { name: 'Обща площ' })).toHaveAttribute('aria-sort', 'descending')
  })

  it('sorts by Етаж and by Имот too, but not by the other columns', () => {
    renderList()
    fireEvent.click(screen.getByRole('button', { name: 'Етаж' }))
    fireEvent.click(screen.getByRole('button', { name: 'Етаж' }))
    expect(text(rows()[0].querySelector('.c-floor'))).toBe('8')
    fireEvent.click(screen.getByRole('button', { name: 'Имот' }))
    expect(firstCells()[0]).toBe('А 101')
    expect(screen.queryByRole('button', { name: 'Вид' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Статус' })).toBeNull()
  })

  // Ruling F10: the unit's label, as the address carries it.
  it('opens a unit from its row: a click calls onUnit with its label („А 101“)', () => {
    const onUnit = renderList()
    fireEvent.click(rows()[0])
    expect(onUnit).toHaveBeenCalledWith('А 101')
  })

  it('opens a unit from its row with Enter or Space, each row in the tab order', () => {
    const onUnit = renderList()
    const [first, second] = rows()
    expect(first).toHaveAttribute('tabindex', '0')
    fireEvent.keyDown(first, { key: 'Enter' })
    fireEvent.keyDown(second, { key: ' ' })
    fireEvent.keyDown(second, { key: 'a' })
    expect(onUnit.mock.calls).toEqual([['А 101'], ['А 102']])
  })

  it('names each row by its unit first, and marks the sold ones', () => {
    renderList()
    expect(screen.getAllByRole('row', { name: /^А 501\b/ })).toHaveLength(1)
    const sold = rows().filter((row) => row.dataset.status === 'sold')
    expect(sold).toHaveLength(115)
    for (const row of sold) expect(row).toHaveClass('is-sold')
    expect(rows().find((row) => text(row.querySelector('td')) === 'А 101')).toHaveAttribute('data-status', 'available')
  })

  it('shows each unit’s type, area, exposure (or „—“) and status chip', () => {
    renderList()
    const cells = (label) => [...rows().find((row) => text(row.querySelector('td')) === label).children].map(text)
    expect(cells('А 101')).toEqual(['А 101', '1', 'Двустаен', '65,68 м²', '—', 'Свободен'])
    expect(cells('Б 102')).toEqual(['Б 102', '1', 'Тристаен', '111,74 м²', 'Юг/Изток', 'Свободен'])
  })
})

// Client feedback 2026-12, Task 12b: the site's readers are older. How the
// rows lie on a phone is explorer.css.test.js's, and smoke's in Chrome.
describe('for an older reader', () => {
  // The filter still compares the sheet's own word.
  it('names the types in words, in the pills and in the rows', () => {
    renderList()
    expect(pills('Вид').map(text)).toEqual(['Всички', 'Двустаен', 'Тристаен', 'Ателие'])
    for (const [type, name] of [['2-стаен', 'Двустаен'], ['3-стаен', 'Тристаен'], ['Ателие', 'Ателие']]) {
      fireEvent.click(pill('Вид', name))
      expect(rows().map((row) => row.querySelector('.uid').textContent).sort()).toEqual(MODEL.units.filter((unit) => unit.type === type).map((unit) => unit.label).sort())
      expect(new Set(rows().map((row) => text(row.querySelector('.c-type'))))).toEqual(new Set([name]))
    }
  })

  // In the page for every row, at every width. A phone leaves out the „—“ of
  // an apartment with no exposure, so the cell is marked.
  it('gives a phone each row’s floor and exposure too', () => {
    renderList()
    const units = new Map(MODEL.units.map((unit) => [unit.label, unit]))
    expect(rows()).toHaveLength(192)
    for (const row of rows()) {
      const { label, floor, exposure } = units.get(row.querySelector('.uid').textContent)
      const expo = row.querySelector('.c-expo')
      expect([text(row.querySelector('.c-floor')), text(expo), expo.classList.contains('is-none')], label).toEqual([String(floor), exposure || '—', !exposure])
    }
  })

  // The same three at every width: a phone's head shows them alone
  // (explorer.css), so each is told apart from the heads with none.
  it('keeps the three sort buttons, named, on a phone', () => {
    renderList()
    const heads = [...document.querySelectorAll('.lv thead th')]
    const sorting = heads.filter((head) => within(head).queryByRole('button'))
    expect(sorting.map((head) => text(within(head).getByRole('button')))).toEqual(['Имот', 'Етаж', 'Обща площ'])
    expect(heads.filter((head) => head.classList.contains('c-sort'))).toEqual(sorting)
  })

  // Safari drops a table's own roles where a phone's rows are not laid out as
  // a table's, as in the floor view (PlanStage.jsx).
  it('says in the markup that it is a table, the empty list’s row included', () => {
    renderList()
    const roles = { table: 'table', thead: 'rowgroup', tbody: 'rowgroup', tr: 'row', th: 'columnheader', td: 'cell' }
    const said = () => Object.fromEntries(Object.keys(roles).map((tag) => [tag, [...new Set([...document.querySelectorAll(`.lv ${tag}`)].map((part) => part.getAttribute('role')))].join(' ')]))
    expect(said()).toEqual(roles)
    fireEvent.click(pill('Блок', 'А'))
    fireEvent.change(screen.getByLabelText('Изложение'), { target: { value: 'север' } })
    expect(document.querySelector('.lv__empty')).toBeInTheDocument()
    expect(said()).toEqual(roles)
  })

  // The box scrolls on its own, and at its ends the wheel and a finger go on
  // to the page. Lenis leaves the wheel to a box that can still scroll that
  // way (allowNestedScroll, src/utils/smoothScroll.js). data-lenis-prevent
  // would keep it there, and src/index.css contains what carries it.
  it('lets the page scroll on at the table’s ends', () => {
    renderList()
    expect(document.querySelector('.lv__table')).not.toHaveAttribute('data-lenis-prevent')
    const box = ['src/explorer/explorer.css', 'src/pages/mnogofamilna/mn.css'].flatMap((css) => rulesOf(css)).filter((rule) => rule.selectors.some((selector) => /\.lv__table$/.test(selector)))
    expect(box.length).toBeGreaterThan(2)
    for (const rule of box) expect(valueOf(rule, 'overscroll-behavior'), rule.selector).toBeUndefined()
    expect(valueOf(rulesFor(box, '.lv__table')[0], 'overflow')).toBe('auto')
  })
})

// Client feedback 2026-12 (B5; the phone check's P4: in a small box of its
// own five apartments showed, and it looked as if there were no more). Up to
// 809 px, where a row takes two lines, the rows run on the page, a few at a
// time: the first 12, then „Покажете още 24“ (fewer when fewer are left),
// which adds the next ones and keeps the focus. A filter or another order
// starts at 12 again. Every row is in the markup; those not yet on show are
// marked (data-later), and from 810 px, where the box stays, the mark and
// the button do nothing (explorer.css). jsdom applies no CSS, so these read
// the marks and the rules.
describe('on a phone, a few at a time', () => {
  const later = (row) => row.hasAttribute('data-later')
  const onShow = () => rows().filter((row) => !later(row))
  const more = () => screen.queryByRole('button', { name: /^Покажете още/ })
  const css = rulesOf('src/explorer/explorer.css')
  const PHONE = '@media (max-width: 809px)'
  const declared = (selector, atRules = []) => Object.assign({}, ...rulesFor(css, selector)
    .filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
    .map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))

  it('shows the first 12, then „Покажете още 24“ under the table', () => {
    renderList()
    expect(rows()).toHaveLength(192)
    expect(onShow()).toEqual(rows().slice(0, 12))
    expect(more()).toHaveTextContent(/^Покажете още 24$/)
    expect(more()).toHaveAttribute('type', 'button')
    expect(document.querySelector('.lv__table').compareDocumentPosition(more()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('adds the next ones and keeps the focus, then fewer when fewer are left', () => {
    renderList({ block: 'Б' })
    expect(rows()).toHaveLength(96)
    const button = more()
    button.focus()
    fireEvent.click(button)
    expect(onShow()).toEqual(rows().slice(0, 36))
    expect(more()).toBe(button)
    expect(document.activeElement).toBe(button)
    fireEvent.click(button)
    fireEvent.click(button)
    expect(onShow()).toHaveLength(84)
    expect(more()).toHaveTextContent(/^Покажете още 12$/)
    // The last ones in, the button goes: the focus goes on to the first of
    // them.
    fireEvent.click(button)
    expect(onShow()).toHaveLength(96)
    expect(more()).toBeNull()
    expect(document.activeElement).toBe(rows()[84])
  })

  // The next rows come in over the button, which keeps the focus, so a
  // screen reader would hear nothing new: it is told how many are on show. A
  // filter or another order has the bar's meta say the list's own number.
  it('says how many are on show after „Покажете още“, and nothing before it or after a filter', () => {
    renderList({ block: 'Б' })
    const said = document.querySelector('.lv output')
    expect(said).toHaveAttribute('aria-live', 'polite')
    expect(said).toHaveClass('sr-only')
    expect(text(said)).toBe('')
    fireEvent.click(more())
    expect(text(said)).toBe('Показани са 36 от 96.')
    for (let i = 0; i < 3; i += 1) fireEvent.click(more())
    expect(text(said)).toBe('Показани са 96 от 96.')
    fireEvent.click(pill('Статус', 'Продадени'))
    expect(text(said)).toBe('')
    fireEvent.click(more())
    expect(text(said)).toMatch(/^Показани са 36 от \d+\.$/)
    fireEvent.click(screen.getByRole('button', { name: 'Обща площ' }))
    expect(text(said)).toBe('')
    expect(document.querySelector('.lv output')).toBe(said)
  })

  it('starts at 12 again on a filter or another order', () => {
    renderList()
    fireEvent.click(more())
    expect(onShow()).toHaveLength(36)
    fireEvent.click(pill('Блок', 'А'))
    expect(onShow()).toHaveLength(12)
    fireEvent.click(more())
    expect(onShow()).toHaveLength(36)
    fireEvent.click(screen.getByRole('button', { name: 'Обща площ' }))
    expect(onShow()).toHaveLength(12)
    expect(more()).toHaveTextContent(/^Покажете още 24$/)
  })

  // The unit panel gives the focus back to its row as it closes
  // (ExplorerDialogs.jsx): the row of the unit open in it (`unitId`, the
  // address's ?unit as written) is on show, the rows before it too, and
  // stays so once the panel has closed.
  it('shows the row of the unit open in its panel, for the focus to come back to', () => {
    const onUnit = renderList()
    const label = text(rows()[40].querySelector('.uid'))
    const list = (unitId) => <UnitList project={GR_PROJECT} model={MODEL} onUnit={onUnit} unitId={unitId} />
    cleanup()
    const { rerender } = render(list(label.replace(' ', '').toLowerCase()))
    expect(onShow()).toEqual(rows().slice(0, 41))
    rerender(list(null))
    expect(onShow()).toEqual(rows().slice(0, 41))
    expect(more()).toHaveTextContent(/^Покажете още 24$/)
    // A unit the list leaves out shows no more.
    fireEvent.click(pill('Блок', 'Б'))
    rerender(list(label))
    expect(onShow()).toHaveLength(12)
  })

  // A page that keeps the list a room (Многофамилна's, mn.css) lets it go
  // once the visitor first changes the list (B5 fix round 1): `onChange`, on
  // a filter, an order or „Покажете още“, and on nothing else.
  it('tells the page when the visitor changes the list: a filter, an order, „Покажете още“', () => {
    const onChange = vi.fn()
    const onUnit = renderList({ onChange })
    // Not as it lands, nor as a unit opens, nor as the open unit's row shows.
    fireEvent.click(rows()[0])
    expect(onUnit).toHaveBeenCalledWith('А 101')
    cleanup()
    render(<UnitList project={GR_PROJECT} model={MODEL} onUnit={onUnit} onChange={onChange} unitId="б401" />)
    expect(onShow().length).toBeGreaterThan(12)
    expect(onChange).not.toHaveBeenCalled()
    // Nor on the pill already pressed, which changes nothing.
    fireEvent.click(pill('Статус', 'Всички'))
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(more())
    expect(onChange).toHaveBeenCalledTimes(1)
    fireEvent.click(pill('Статус', 'Свободни'))
    expect(onChange).toHaveBeenCalledTimes(2)
    fireEvent.change(screen.getByLabelText('Площ'), { target: { value: 'do-70' } })
    expect(onChange).toHaveBeenCalledTimes(3)
    fireEvent.click(screen.getByRole('button', { name: 'Обща площ' }))
    expect(onChange).toHaveBeenCalledTimes(4)
  })

  it('runs the rows on the page up to 809 px, the rows not yet on show left out; from 810 px the box stays', () => {
    expect(declared('.lv__table', [PHONE])).toMatchObject({ 'max-height': 'none', overflow: 'visible' })
    expect(declared('.lv .utable tr.row[data-later]', [PHONE])).toEqual({ display: 'none' })
    expect(rulesFor(css, '.lv .utable tr.row[data-later]').map((rule) => rule.atRules)).toEqual([[PHONE]])
    // The button: none from 810 px, 48 px tall at least where it shows.
    expect(declared('.lv__more')).toMatchObject({ display: 'none' })
    expect(declared('.lv__more', [PHONE]).display).toBe('flex')
    expect(Number.parseFloat(declared('.lv__more .btn', [PHONE])['min-height'])).toBeGreaterThanOrEqual(48)
    // The box itself is as it was from 810 px.
    expect(declared('.lv__table')).toMatchObject({ overflow: 'auto' })
  })
})

it('ends with the footnote „Продадените остават в списъка. Изложение има само за блок Б, така е в таблицата.“', () => {
  renderList()
  expect(text(document.querySelector('.lv__note'))).toBe('Продадените остават в списъка. Изложение има само за блок Б, така е в таблицата.')
  // Spec §3.3: a one-letter word and „блок Б“ stay with what follows.
  expect(document.querySelector('.lv__note').textContent).toContain('в\u00a0списъка')
  expect(document.querySelector('.lv__note').textContent).toContain('блок\u00a0Б')
  expect(document.querySelector('.lv__note').textContent).toContain('така е\u00a0в\u00a0таблицата')
})
