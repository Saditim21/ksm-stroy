import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { MN_SNAPSHOT_DATA, MN_SNAPSHOT_DATE } from '../data/mnogofamilna/snapshot'
import { recordingMotion } from '../test/gsap'
import { floorHref } from './floorParam'
import { buildModel } from './model'
import { loadPlans } from './plans'
import PlanStage from './PlanStage'
import { GR_PROJECT } from './projects/gr'
import { MN_PROJECT } from './projects/mn'
import { named, snapshotData } from './testing'

// The floor view (client feedback §5.4): one floor over the page, on its own
// architect's sheet, with its counts, the key to the statuses and the table
// of its apartments. Golden Residence's block А, floor 5 of the sheets
// snapshot unless a case says otherwise; Многофамилна's floors are the data
// built into the site. No motion unless a case puts in a recording stand-in
// for the engine: the view is there at once.

// The motion engine as useMotionNow() hands it over.
let motion = null
vi.mock('../motion/useMotionNow', () => ({ default: () => () => motion }))

const MODEL = buildModel(snapshotData(), GR_PROJECT)
// The plans, as the surfaces have them once they have loaded.
let PLANS
let MN
beforeAll(async () => {
  PLANS = await loadPlans(GR_PROJECT)
  MN = { project: MN_PROJECT, plans: await loadPlans(MN_PROJECT), model: buildModel(MN_SNAPSHOT_DATA, MN_PROJECT), dated: MN_SNAPSHOT_DATE }
})
const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const stage = (name = 'Блок А · Етаж 5') => screen.getByRole('dialog', { name: named(name) })
const meta = () => text(document.querySelector('.ps__meta'))
const button = (name) => within(document.querySelector('.ps')).getByRole('button', { name: named(name) })
const rows = (dialog = stage()) => within(dialog.querySelector('tbody')).getAllByRole('row')

// The address, and how a link asked its page to arrive.
function Where() {
  const { pathname, search, state } = useLocation()
  return <output data-testid="where">{`${pathname}${search} ${state?.arrive ?? ''}`}</output>
}

function renderStage(props = {}) {
  const handlers = { onClose: vi.fn(), onFloor: vi.fn(), onBlock: vi.fn(), onUnit: vi.fn() }
  const view = (next) => <PlanStage project={GR_PROJECT} plans={PLANS} model={MODEL} block="А" floor={5} {...handlers} {...props} {...next} />
  const { rerender, ...rest } = render(view(), { wrapper: ({ children }) => <MemoryRouter>{children}<Where /></MemoryRouter> })
  return { ...handlers, ...rest, update: (next) => rerender(view(next)) }
}

afterEach(() => {
  motion = null
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the bar', () => {
  it('names the floor and counts it: „12 апартамента: 4 свободни, 2 резервирани, 6 продадени“', () => {
    renderStage()

    expect(stage()).toHaveAttribute('aria-modal', 'true')
    expect(stage().querySelector('.ps__title em')).toHaveTextContent(/^Етаж 5$/)
    expect(meta()).toBe('12 апартамента: 4 свободни, 2 резервирани, 6 продадени')
  })

  // Spec §9: the кота only where the drawings give it, А1 at +3,06. A status
  // no apartment has is left out, but for the free ones.
  it('gives the кота on floor 1, and no „0 резервирани“', () => {
    renderStage({ floor: 1 })
    expect(meta()).toBe('кота +3,06 · 12 апартамента: 9 свободни, 3 продадени')
  })

  it('counts a blocked apartment, „1 блокиран“', () => {
    const data = snapshotData()
    data['golden-residence']['block-a'].find(({ unit }) => unit === 'А 502').status = 'Блокиран'
    renderStage({ model: buildModel(data, GR_PROJECT) })

    expect(meta()).toBe('12 апартамента: 3 свободни, 2 резервирани, 6 продадени, 1 блокиран')
    expect([...stage().querySelectorAll('.ps__counts li')].map(text)).toEqual(['3 свободни', '2 резервирани', '6 продадени', '1 блокиран'])
  })

  it('offers floors 1–8 as buttons, the open one pressed; a click and PageUp/PageDown move', () => {
    const { onFloor, update } = renderStage()
    const floors = within(within(stage()).getByRole('group', { name: 'Етаж' })).getAllByRole('button')

    expect(floors.map(text)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8'])
    expect(floors.filter((floor) => floor.getAttribute('aria-pressed') === 'true')).toEqual([button('Етаж 5')])
    const said = stage().querySelector('output')
    expect(said).toHaveAttribute('aria-live', 'polite')
    expect(text(said)).toBe('Блок А, етаж 5')

    fireEvent.click(button('Етаж 5'))
    expect(onFloor).not.toHaveBeenCalled()
    fireEvent.click(button('Етаж 2'))
    expect(onFloor).toHaveBeenLastCalledWith(2)
    fireEvent.keyDown(stage(), { key: 'PageUp' })
    expect(onFloor).toHaveBeenLastCalledWith(6)
    fireEvent.keyDown(stage(), { key: 'PageDown' })
    expect(onFloor).toHaveBeenLastCalledWith(4)
    expect(onFloor).toHaveBeenCalledTimes(3)

    // Not past the top or the bottom, nor inside the table, which they scroll.
    fireEvent.keyDown(rows()[3], { key: 'PageUp' })
    update({ floor: 8 })
    expect(button('Етаж 8')).toHaveAttribute('aria-pressed', 'true')
    fireEvent.keyDown(stage('Блок А · Етаж 8'), { key: 'PageUp' })
    update({ floor: 1 })
    fireEvent.keyDown(stage('Блок А · Етаж 1'), { key: 'PageDown' })
    expect(onFloor).toHaveBeenCalledTimes(3)
  })

  // On a phone the floors scroll sideways (explorer.css).
  it('keeps the open floor’s button in view, and marks the ends with more floors past them', () => {
    const width = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(352)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(44)
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function left() {
      return 44 * [...this.parentElement.children].indexOf(this)
    })
    const { update } = renderStage({ floor: 8 })
    const strip = within(document.querySelector('.ps')).getByRole('group', { name: 'Етаж' })
    expect(strip.scrollLeft).toBe(44 * 7 - (300 - 44) / 2)
    expect(strip).toHaveAttribute('data-more', 'before')
    update({ floor: 5 })
    expect(strip.scrollLeft).toBe(44 * 4 - (300 - 44) / 2)
    expect(strip).toHaveAttribute('data-more', 'before after')
    strip.scrollLeft = 0
    fireEvent.scroll(strip)
    expect(strip).toHaveAttribute('data-more', 'after')
    // The phone on its side: they all fit.
    width.mockReturnValue(352)
    fireEvent(window, new Event('resize'))
    expect(strip).toHaveAttribute('data-more', '')
  })

  it('names the attic „Етаж 10, тавански“', () => {
    renderStage({ ...MN, floor: 10 })

    expect(stage('Блок А · Етаж 10 · тавански').querySelector('.ps__title em')).toHaveTextContent(/^Етаж 10$/)
    // Said once: the title has it.
    expect(meta()).toBe('8 апартамента: 0 свободни, 8 продадени · по данни към 01.12.2025')
    const floors = within(within(document.querySelector('.ps')).getByRole('group', { name: 'Етаж' })).getAllByRole('button')
    expect(floors.map((floor) => floor.getAttribute('aria-label'))).toEqual([...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => `Етаж ${n}`), 'Етаж 10, тавански'])
    expect(text(document.querySelector('.ps output'))).toBe('Блок А, етаж 10, тавански')
  })

  // The attic has no plan to hold the focus an apartment of the plan had.
  it('keeps the focus in the view as PageUp leaves the plan it was on', () => {
    const { update } = renderStage({ ...MN, floor: 9 })
    document.querySelector('.ps svg.plan .u-hit').focus()
    expect(document.activeElement).toHaveClass('u-hit')
    fireEvent.keyDown(document.activeElement, { key: 'PageUp' })
    update({ floor: 10 })
    expect(document.activeElement).toBe(button('Етаж 10, тавански'))
  })

  it('switches block in place on the project page, and links to /projects/golden-residence/block-b?floor=5 on block А’s page', () => {
    const { onBlock, update } = renderStage()
    const blocks = within(stage()).getByRole('group', { name: 'Блок' })

    expect(button('Блок А')).toHaveAttribute('aria-pressed', 'true')
    expect(button('Блок Б')).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(button('Блок А'))
    expect(onBlock).not.toHaveBeenCalled()
    fireEvent.click(button('Блок Б'))
    expect(onBlock).toHaveBeenCalledExactlyOnceWith('Б')
    expect(within(blocks).queryByRole('link')).toBeNull()

    const blockHref = (letter, floor) => (letter === 'А' ? null : floorHref('golden-residence', letter, floor))
    update({ blockHref })
    expect(button('Блок А')).toHaveAttribute('aria-pressed', 'true')
    expect(within(blocks).getByRole('link', { name: named('Блок Б') })).toHaveAttribute('href', '/projects/golden-residence/block-b?floor=5')
    // The same floor view goes on there: no doors between the two.
    fireEvent.click(within(blocks).getByRole('link', { name: named('Блок Б') }))
    expect(screen.getByTestId('where')).toHaveTextContent('/projects/golden-residence/block-b?floor=5 cut')
    // Block Б open over block А's page: its own block is in place.
    update({ blockHref, block: 'Б' })
    expect(within(blocks).queryByRole('link')).toBeNull()
    fireEvent.click(button('Блок А'))
    expect(onBlock).toHaveBeenLastCalledWith('А')
  })

  it('closes on Escape and on „Към сградата“', () => {
    const { onClose } = renderStage()

    fireEvent.keyDown(stage(), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(button('Към сградата'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('the plan', () => {
  const viewBox = () => document.querySelector('.ps svg.plan').getAttribute('viewBox').split(' ').map(Math.round)
  const off = () => ['Увеличете плана', 'Намалете плана', 'Целият план'].filter((name) => button(name).getAttribute('aria-disabled') === 'true')

  it('shows the floor’s own sheet with three zoom buttons', () => {
    const { update } = renderStage()
    const plan = within(stage()).getByRole('group', { name: 'План на етажа, блок А' })

    expect(plan).toHaveClass('plan', 'plan--stage')
    expect(plan.querySelector('image.drawing')).toHaveAttribute('href', '/img/gr-sheet-a5-1452.webp')
    expect(viewBox()).toEqual([0, 0, 1452, 1366])
    expect(within(document.querySelector('.ps__zoom')).getAllByRole('button')).toEqual([button('Увеличете плана'), button('Намалете плана'), button('Целият план')])
    // jsdom has no layout: a unit counts as a px, so the closest is × 2. A
    // button with nothing to do keeps the focus.
    expect(off()).toEqual(['Намалете плана', 'Целият план'])
    button('Увеличете плана').focus()
    fireEvent.click(button('Увеличете плана'))
    expect(viewBox()).toEqual([242, 228, 968, 911])
    expect(off()).toEqual([])
    fireEvent.click(button('Увеличете плана'))
    expect(viewBox()).toEqual([363, 342, 726, 683])
    expect(off()).toEqual(['Увеличете плана'])
    expect(button('Увеличете плана')).toHaveFocus()
    expect(button('Увеличете плана')).toBeEnabled()

    // The next floor shows the same part of the building as large; the other
    // block opens on its whole sheet.
    update({ floor: 1 })
    expect(viewBox()).toEqual([439, 413, 879, 827])
    update({ floor: 1, block: 'Б' })
    expect(viewBox()).toEqual([0, 0, 1757, 1653])
    fireEvent.click(button('Увеличете плана'))
    fireEvent.click(button('Целият план'))
    expect(viewBox()).toEqual([0, 0, 1757, 1653])
  })

  it('opens an apartment from the plan, by a click or the keyboard', () => {
    const { onUnit } = renderStage()

    fireEvent.keyDown(button('А 502, 3-стаен, 101,48 м², Свободен'), { key: 'Enter' })
    expect(onUnit).toHaveBeenLastCalledWith('А 502')
    fireEvent.click(within(stage()).getByRole('button', { name: /^А 506,/ }))
    expect(onUnit).toHaveBeenLastCalledWith('А 506')
  })

  it('fetches the sheets of the floors above and below once its own is in', () => {
    const asked = []
    vi.stubGlobal('Image', class {
      set src(address) { asked.push(address) }
    })
    const { update } = renderStage()
    const loaded = () => fireEvent.load(document.querySelector('.ps image.drawing'))
    expect(asked).toEqual([])
    loaded()
    expect(asked).toEqual([4, 6].map((floor) => PLANS[`А-${floor}`].drawing))

    asked.length = 0
    update({ floor: 8 })
    loaded()
    expect(asked).toEqual([PLANS['А-7'].drawing])

    // Floors 2–9 of Многофамилна share one, and the attic has none.
    asked.length = 0
    update({ ...MN, floor: 9 })
    loaded()
    expect(asked).toEqual([])
  })

  // Review Focus 4.
  it('shows the attic’s counts and table with its line, and no drawing', () => {
    renderStage({ ...MN, floor: 10 })
    const dialog = stage('Блок А · Етаж 10 · тавански')

    expect(dialog.querySelector('svg.plan')).toBeNull()
    expect(dialog.querySelector('.ps__zoom')).toBeNull()
    expect(text(dialog.querySelector('.ps__plan'))).toBe('Планът на таванския етаж с площите на стаите предстои.')
    expect(dialog.querySelector('.ps__body')).toHaveClass('ps__body--bare')
    expect([...dialog.querySelectorAll('.ps__counts li')].map(text)).toEqual(['0 свободни', '0 резервирани', '8 продадени'])
    expect(rows(dialog)).toHaveLength(8)
  })

  it('shows block Б’s line art with its line', () => {
    renderStage({ ...MN, block: 'Б' })

    expect(document.querySelector('.ps__body')).not.toHaveClass('ps__body--bare')
    expect(document.querySelector('.ps__plan image.drawing')).toHaveAttribute('href', '/img/mn-plan-line-2400.webp')
    expect(text(document.querySelector('.ps__note'))).toBe('Планът на блок Б с площите на стаите предстои.')
    expect(meta()).toBe('8 апартамента: 1 свободен, 1 резервиран, 6 продадени · по данни към 01.12.2025')
  })

  it('says how an apartment opens, and what the digits are only under a drawing that prints them', () => {
    const { update } = renderStage()
    const foot = () => text(document.querySelector('.ps__foot'))
    const open = 'Изберете апартамент на плана или в списъка, за да го отворите.'
    const digits = 'Цифрите в стаите на плана са площите им в м² по архитектурния проект; увеличете с +, за да ги прочетете отблизо.'
    expect(foot()).toBe(`${open} ${digits}`)
    expect(document.querySelector('.ps__note')).toBeNull()

    update(MN)
    expect(foot()).toBe(`${open} ${digits}`)
    update({ ...MN, block: 'Б' })
    expect(foot()).toBe(open)
    update({ ...MN, floor: 10 })
    expect(foot()).toBe('Изберете апартамент в списъка, за да го отворите.')
  })

  // Client feedback 2026-12 (B5): on a phone the floor view scrolls as one,
  // its foot far under the plan, so right under the plan and its buttons a
  // line says how an apartment opens, and the foot keeps only what the
  // digits are: nothing is said twice (explorer.css shows the one line or
  // the other). A floor with no drawing has no plan to tap, and its foot
  // says how.
  it('says right under the plan and its buttons how an apartment opens, for a phone', () => {
    const { update } = renderStage()
    const tap = () => document.querySelector('.ps__tap')
    const how = () => document.querySelector('.ps__foot .ps__how')
    const foot = () => document.querySelector('.ps__foot')
    const told = 'Докоснете апартамент на плана или в списъка, за да го отворите.'
    expect(text(tap())).toBe(told)
    expect(tap().textContent).toContain('в списъка')
    expect(tap().previousElementSibling).toBe(document.querySelector('.ps__sheet'))
    expect(document.querySelector('.ps__sheet .ps__zoom')).toBeInTheDocument()
    expect(text(how())).toBe('Изберете апартамент на плана или в списъка, за да го отворите.')
    expect(foot()).not.toHaveClass('ps__foot--how')

    // A foot that says only how an apartment opens has nothing left to say
    // on a phone.
    update({ ...MN, block: 'Б' })
    expect(text(tap())).toBe(told)
    expect(tap().nextElementSibling).toBe(document.querySelector('.ps__note'))
    expect(foot()).toHaveClass('ps__foot--how')

    update({ ...MN, floor: 10 })
    expect(tap()).toBeNull()
    expect(how()).toBeNull()
    expect(foot()).not.toHaveClass('ps__foot--how')
  })
})

describe('the side', () => {
  it('lists „Апартамент“, „Вид“, „Обща площ“, „Статус“, and a row opens its apartment', () => {
    const { onUnit } = renderStage()
    const list = rows()

    expect(within(stage()).getAllByRole('columnheader').map(text)).toEqual(['Апартамент', 'Вид', 'Обща площ', 'Статус'])
    expect(list.map((row) => text(row.querySelector('.uid')))).toEqual(Array.from({ length: 12 }, (_, i) => `А 5${String(i + 1).padStart(2, '0')}`))
    expect(within(stage()).getByRole('row', { name: named('А 501 Двустаен 62,18 м² Продаден') })).toBe(list[0])
    expect(list[0]).toHaveAttribute('tabindex', '0')

    fireEvent.click(list[2])
    expect(onUnit).toHaveBeenLastCalledWith('А 503')
    fireEvent.keyDown(list[3], { key: 'Enter' })
    expect(onUnit).toHaveBeenLastCalledWith('А 504')
    fireEvent.keyDown(list[4], { key: ' ' })
    expect(onUnit).toHaveBeenLastCalledWith('А 505')
    expect(onUnit).toHaveBeenCalledTimes(3)
  })

  it('counts the floor under the key to its colours', () => {
    renderStage()

    const [legend, counts] = stage().querySelector('.ps__scroll').children
    expect(legend).toBe(within(stage()).getByRole('list', { name: 'Легенда' }))
    expect(text(legend)).toBe('Свободен Резервиран Продаден Блокиран')
    expect([...counts.children].map(text)).toEqual(['4 свободни', '2 резервирани', '6 продадени'])
    expect([...counts.children].map((card) => card.className)).toEqual(['st--free', 'st--reserved', 'st--sold'])
  })

  // Spec §7.6: hovering a row or an apartment marks both.
  it('marks an apartment hot on the plan while its row is hovered, and the row while the apartment is', () => {
    const { update } = renderStage()
    const plan = stage().querySelector('svg.plan')
    const hot = () => [...plan.querySelectorAll('g[data-hot]')].map(({ dataset }) => dataset.suffix)

    fireEvent.pointerOver(rows()[2], { pointerType: 'mouse' })
    expect(hot()).toEqual(['03'])
    expect(rows()[2]).toHaveClass('is-hot')
    fireEvent.pointerLeave(stage().querySelector('tbody'), { pointerType: 'mouse' })
    expect(hot()).toEqual([])

    fireEvent.pointerOver(plan.querySelector('g[data-suffix="07"] .u-hit'), { pointerType: 'mouse' })
    expect(hot()).toEqual(['07'])
    expect(rows()[6]).toHaveClass('is-hot')
    update({ floor: 6 })
    expect(hot()).toEqual([])
  })
})

describe('as a dialog', () => {
  // Its ground is the page's, so the scrollbar's gutter needs no colour.
  it('holds the page still while it is open', () => {
    const { unmount } = renderStage()
    expect(document.documentElement.style.overflow).toBe('hidden')
    expect(document.documentElement.style.backgroundColor).toBe('')
    unmount()
    expect(document.documentElement.style.overflow).toBe('')
  })

  // Spec §7.6: focus moves to „Към сградата“ after 30 ms without motion.
  it('moves the focus to „Към сградата“, and keeps Tab inside', () => {
    vi.useFakeTimers()
    renderStage()
    act(() => vi.advanceTimersByTime(30))
    expect(button('Към сградата')).toHaveFocus()

    // Back from the first stop Tab goes round to the last, and on again.
    fireEvent.keyDown(document.activeElement, { key: 'Tab', shiftKey: true })
    expect(rows()[11]).toHaveFocus()
    fireEvent.keyDown(rows()[11], { key: 'Tab' })
    expect(button('Към сградата')).toHaveFocus()
  })

  // Spec §7.7: under the unit panel the view is inert and hidden, and its
  // keys wait.
  it('is inert and hidden under the unit panel, its keys off', () => {
    const { onClose, onFloor } = renderStage({ covered: true })
    const dialog = document.querySelector('.ps')

    expect(dialog).toHaveAttribute('inert')
    expect(dialog).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.keyDown(document.body, { key: 'PageUp' })
    expect(onClose).not.toHaveBeenCalled()
    expect(onFloor).not.toHaveBeenCalled()
  })

  // Before the data: the floor's plan and `—`, never a zero.
  it('reads „—“ until the data arrives', () => {
    renderStage({ model: null })

    expect(meta()).toBe('12 апартамента: — свободни')
    expect([...stage().querySelectorAll('.ps__counts li')].map(text)).toEqual(['— свободни', '— резервирани', '— продадени'])
    expect(stage().querySelector('tbody').children).toHaveLength(0)
    expect(stage().querySelectorAll('svg.plan g[data-suffix]')).toHaveLength(12)
  })

  // Client feedback §5.4: it follows the theme, light unless the visitor
  // chose dark; the sheet stays on paper in both.
  it('is light, and sets the sheet on paper in the dark theme', () => {
    renderStage()
    expect(stage().closest('.dark')).toBeNull()
    expect(stage().querySelector('.dark')).toBeNull()
    expect(stage().querySelector('.ps__plan')).toHaveClass('paper')
  })
})

// The way in and the way out with motion (extract §4.23; ruling C9.13), with
// a recording stand-in for the engine (src/test/gsap.js): the 0.35 s fade in,
// a new block's or a new floor's change, the focus once the view is in, and
// the afterimage of its close.
describe('the motion', () => {
  const FADE = { method: 'fromTo', from: { opacity: 0 }, vars: { opacity: 1, duration: 0.35, ease: 'power2.out', clearProps: 'opacity' }, position: undefined }
  const recorder = recordingMotion()
  const shape = ({ method, from, vars, position }) => (from ? { method, from, vars, position } : { method, vars, position })
  beforeEach(() => {
    recorder.reset()
    motion = recorder.motion
  })

  it.each([
    ['a floor', () => ({})],
    ['an attic, which has no plan', () => ({ ...MN, floor: 10 })],
  ])('fades in over 0.35 s power2.out on %s', (_, props) => {
    renderStage(props())
    expect(recorder.timelines).toHaveLength(0)
    expect(recorder.tweens).toHaveLength(1)
    expect(recorder.tweens[0].targets).toBe(screen.getByRole('dialog'))
    expect(shape(recorder.tweens[0])).toEqual(FADE)
  })

  // One that comes with its page (ExplorerContext.jsx) is brought by the
  // page's own change: the doors, or Back, at once. Where the floor view's
  // other block has a page of its own, its plan fades in, as it does in place.
  it.each(['doors', 'pop'])('has no way in of its own with a page that arrives (%s)', (how) => {
    renderStage({ arriving: { current: how } })
    expect(recorder.tweens).toEqual([])
  })
  it('fades its plan alone in as the other block’s page brings it', () => {
    renderStage({ arriving: { current: 'cut' } })
    expect(recorder.tweens).toHaveLength(1)
    expect(recorder.tweens[0].targets).toBe(stage().querySelector('svg.plan'))
    expect(shape(recorder.tweens[0])).toEqual(FADE)

    recorder.reset()
    renderStage({ ...MN, floor: 10, arriving: { current: 'cut' } })
    expect(recorder.tweens).toEqual([])
  })

  it('fades a new block’s plan in over 0.35 s, and crossfades a new floor’s fills', () => {
    const { update } = renderStage()
    recorder.reset()

    update({ block: 'Б' })
    expect(recorder.tweens).toHaveLength(1)
    expect(recorder.tweens[0].targets).toBe(stage('Блок Б · Етаж 5').querySelector('svg.plan'))
    expect(shape(recorder.tweens[0])).toEqual(FADE)

    recorder.reset()
    update({ block: 'Б', floor: 6 })
    expect(recorder.tweens.map(shape)).toEqual([
      { method: 'fromTo', from: { opacity: 0 }, vars: { opacity: 1, duration: 0.15, ease: 'none', clearProps: 'opacity' }, position: undefined },
    ])
  })

  it('moves nothing between the blocks’ attics, which have no plan', () => {
    const { update } = renderStage({ ...MN, floor: 10 })
    recorder.reset()
    update({ block: 'Б' })
    expect(recorder.tweens).toEqual([])
  })

  it('moves the focus to „Към сградата“ once it is in, at 700 ms', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    renderStage()
    act(() => vi.advanceTimersByTime(699))
    expect(button('Към сградата')).not.toHaveFocus()
    act(() => vi.advanceTimersByTime(1))
    expect(button('Към сградата')).toHaveFocus()
  })

  it('leaves its last frame to fade over 0.3 s power2.in as it closes', () => {
    const { unmount } = renderStage()
    recorder.reset()
    unmount()
    expect(recorder.tweens).toHaveLength(1)
    const [afterimage] = recorder.tweens
    expect(afterimage.targets).toHaveClass('ps')
    expect(afterimage.targets).toHaveAttribute('aria-hidden', 'true')
    expect(afterimage.vars).toEqual({ opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: expect.any(Function) })
    afterimage.vars.onComplete()
    expect(document.querySelector('.ps')).toBeNull()
  })
})
