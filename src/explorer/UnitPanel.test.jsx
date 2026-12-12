import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { MN_SNAPSHOT_DATA } from '../data/mnogofamilna/snapshot'
import { recordingMotion } from '../test/gsap'
import { buildModel } from './model'
import { loadPlans } from './plans'
import { GR_PROJECT } from './projects/gr'
import { MN_PROJECT } from './projects/mn'
import { named, snapshotData } from './testing'
import UnitPanel from './UnitPanel'

// The apartment view (client feedback §5.5; spec §7.7): one apartment over
// its floor, its part of the architect's sheet, its areas, and what it offers
// by its status. The sheets snapshot's apartments, and for what each status
// offers, a block А, floor 3 with one of each, as a sheet may write them.

// The motion engine as useMotionNow() hands it over: none, unless a case
// puts in a recording stand-in.
let motion = null
vi.mock('../motion/useMotionNow', () => ({ default: () => () => motion }))

const row = (unit, status, extra = {}) => ({
  unit,
  floor: '3',
  type: '2-стаен',
  area: { built: '54.36', ideal: '7.82', total: '62.18' },
  exposure: 'Юг',
  status,
  price: '',
  ...extra,
})

function eachStatus() {
  const data = snapshotData()
  data['golden-residence']['block-a'] = [
    row('А 301', 'Продадени'),
    row('А 302', 'Свободен', { exposure: '' }),
    row('А 303', 'Резервиран'),
    row('А 304', 'Скоро'),
    row('А 305', 'Блокиран', { price: '95 000 €' }),
  ]
  return data
}

// Floor 3 of block А with А 301 sold, `free` free ones, and one reserved.
function withFree(free) {
  const data = snapshotData()
  const unit = (n) => `А 3${String(n).padStart(2, '0')}`
  data['golden-residence']['block-a'] = [
    row('А 301', 'Продадени'),
    ...Array.from({ length: free }, (_, i) => row(unit(i + 2), 'Свободен')),
    row(unit(free + 2), 'Резервиран'),
  ]
  return buildModel(data, GR_PROJECT)
}

const SHEETS = buildModel(snapshotData(), GR_PROJECT)
const MODEL = buildModel(eachStatus(), GR_PROJECT)
const MN_MODEL = buildModel(MN_SNAPSHOT_DATA, MN_PROJECT)
// The plans, as the surfaces have them once they have loaded.
let PLANS
let MN_PLANS
beforeAll(async () => {
  PLANS = await loadPlans(GR_PROJECT)
  MN_PLANS = await loadPlans(MN_PROJECT)
})

const text = (element) => element.textContent.replace(/\s+/g, ' ').trim()
const panel = (name) => screen.getByRole('dialog', { name: named(name) })
const planOf = (dialog) => dialog.querySelector('svg.plan')
const inquiry = (dialog) => within(dialog).queryByRole('button', { name: /запитване|попитайте/i })
const call = (dialog) => within(dialog).queryByRole('link', { name: /обадете се/i })
const facts = (dialog) => [...dialog.querySelectorAll('.up__dl > div')].map((pair) => [...pair.children].map(text))

// Opens `unitId`; show(another) is the next one, in the same view.
function renderPanel(unitId, props = {}) {
  const handlers = { onClose: vi.fn(), onStep: vi.fn(), onInquire: vi.fn() }
  const view = (id) => <UnitPanel plans={PLANS} model={MODEL} unitId={id} {...handlers} {...props} />
  const { rerender, ...rest } = render(view(unitId))
  return { ...handlers, ...rest, dialog: panel(unitId), show: (id) => rerender(view(id)) }
}
const renderSheets = (unitId, props) => renderPanel(unitId, { model: SHEETS, ...props })
const renderMn = (unitId) => renderPanel(unitId, { plans: MN_PLANS, model: MN_MODEL, dated: '01.12.2025' })

// Sets the plan's size on screen. Gives back what reads its scale there, in
// CSS px to a unit.
function drawnIn(width, height) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width, height, left: 0, top: 0, right: width, bottom: height, x: 0, y: 0 })
  return (dialog) => {
    const [, , w, h] = planOf(dialog).getAttribute('viewBox').split(' ').map(Number)
    return Math.min(width / w, height / h)
  }
}

afterEach(() => {
  motion = null
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('the plan', () => {
  it('shows the apartment on its floor’s sheet, the rest veiled, outlined in its status colour without a tint', () => {
    const plan = planOf(renderSheets('А 502').dialog)
    const [drawing, veil, units] = plan.children

    expect(plan).toHaveClass('plan--crop')
    expect(plan).toHaveAttribute('aria-hidden', 'true')
    expect(drawing).toHaveAttribute('href', '/img/gr-sheet-a5-1452.webp')
    // One apartment, its outline the hole in the veil.
    expect([...units.children].map(({ dataset }) => ({ ...dataset }))).toEqual([{ suffix: '02', status: 'available' }])
    const outline = units.querySelector('.u-shape')
    expect(veil).toHaveClass('u-veil')
    expect(veil.getAttribute('d')).toContain(outline.getAttribute('d'))
    // Nothing else over the sheet, whose own „А 502“ stays in sight.
    expect(plan.querySelector('.u-fill, .u-hit, .u-lit, .u-badge, .ground')).toBeNull()
  })

  // The printed areas read without zooming. 776 × 812 is the least the plan
  // has at 1440 × 900 (PANEL_PLAN_1440).
  it('opens framed so the digits reach 12 px at 1440 × 900', () => {
    const scaleIn = drawnIn(776, 812)
    for (const unitId of ['А 502', 'А 510', 'Б 506', 'Б 510']) {
      const { dialog, unmount } = renderSheets(unitId)
      expect(scaleIn(dialog) * PLANS[`${unitId[0]}-5`].digitPx, unitId).toBeGreaterThanOrEqual(12)
      unmount()
    }
  })

  it('reaches 12 px digits in one „+“ at 390 px', () => {
    const scaleIn = drawnIn(366, 420)
    for (const unitId of ['А 502', 'А 510', 'Б 510']) {
      const { dialog, unmount } = renderSheets(unitId)
      // But for the rounding: „+“ goes to 12 px exactly.
      const digits = () => Number((scaleIn(dialog) * PLANS[`${unitId[0]}-5`].digitPx).toFixed(6))
      expect(digits(), unitId).toBeLessThan(12)
      fireEvent.click(within(dialog).getByRole('button', { name: 'Увеличете плана' }))
      expect(digits(), unitId).toBeGreaterThanOrEqual(12)
      unmount()
    }
  })

  // At 1440 × 900 most apartments open at their closest, where all three
  // buttons would do nothing.
  it('offers the zoom where there is something to zoom, „Целият апартамент“ back to the whole of it', () => {
    const scaleIn = drawnIn(776, 812)
    const { dialog, show } = renderSheets('А 502')
    expect(scaleIn(dialog)).toBe(2)
    expect(dialog.querySelector('.up__zoom')).toBeNull()

    show('А 510')
    const opening = scaleIn(dialog)
    const buttons = within(dialog.querySelector('.up__zoom')).getAllByRole('button')
    expect(buttons.map((button) => button.getAttribute('aria-label') ?? text(button))).toEqual(['Увеличете плана', 'Намалете плана', 'Целият апартамент'])
    expect(buttons.map((button) => button.getAttribute('aria-disabled'))).toEqual(['false', 'true', 'true'])
    fireEvent.click(buttons[0])
    expect(scaleIn(dialog)).toBeCloseTo(2)
    fireEvent.click(buttons[2])
    expect(scaleIn(dialog)).toBe(opening)
  })

  // А 506 opens within a tenth of its closest there. A turn of the wheel used
  // to bring the buttons up, and „−“ to take them away from under the focus.
  it('brings up no zoom by a wheel where it offers none, and keeps the one it offers', () => {
    drawnIn(776, 812)
    const { dialog, show } = renderSheets('А 506')
    const opening = planOf(dialog).getAttribute('viewBox')
    const turn = (deltaY) => fireEvent.wheel(planOf(dialog), { deltaY, clientX: 388, clientY: 406 })
    turn(-100)
    expect(dialog.querySelector('.up__zoom')).toBeNull()
    expect(planOf(dialog)).toHaveAttribute('viewBox', opening)

    show('А 510')
    const out = within(dialog).getByRole('button', { name: 'Намалете плана' })
    turn(-100)
    act(() => out.focus())
    fireEvent.click(out)
    expect(out).toHaveAttribute('aria-disabled', 'true')
    expect(document.activeElement).toBe(out)
  })

  // A phone's plan has the apartment's shape (explorer.css), so its size
  // changes with a step and with the switch. An observer hears of that only
  // after a paint, which showed the next one at .66 to .85 of its size.
  it('frames the next plan by its new size at once, the apartment 12 px from both sides', () => {
    const shapeOf = (node) => (node.closest('.up__sheet')?.style.getPropertyValue('--unit') ?? '1 / 1').split(' / ').map(Number)
    const heightOf = ([w, h]) => (366 * h) / w + 24
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure() {
      return { left: 0, top: 0, width: 390, height: heightOf(shapeOf(this)) }
    })
    const expectWide = (dialog, name) => {
      const [, , w, h] = planOf(dialog).getAttribute('viewBox').split(' ').map(Number)
      const shape = shapeOf(planOf(dialog))
      expect(shape[0] * Math.min(390 / w, heightOf(shape) / h), name).toBeCloseTo(366)
    }
    const { dialog, show, unmount } = renderSheets('А 502')
    for (const unitId of ['А 502', 'А 503', 'А 506', 'А 510']) {
      show(unitId)
      expectWide(dialog, unitId)
    }
    unmount()

    const { dialog: own } = renderMn('Б-407')
    expectWide(own, 'its own plan')
    fireEvent.click(within(own).getByRole('button', { name: 'План на етажа' }))
    expectWide(own, 'its floor’s')
  })

  it('opens the next apartment whole', () => {
    const scaleIn = drawnIn(366, 420)
    const { dialog, show } = renderSheets('А 511')
    const opening = scaleIn(dialog)
    show('А 510')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Увеличете плана' }))
    show('А 511')
    expect(scaleIn(dialog)).toBe(opening)
  })

  it('captions the plan „Разпределение по архитектурния проект, блок А, етаж 5. Цифрите в стаите са площите им в м².“', () => {
    const caption = renderSheets('А 502').dialog.querySelector('.up__cap')
    expect(text(caption)).toBe('Разпределение по архитектурния проект, блок А, етаж 5. Цифрите в стаите са площите им в м².')
    // Spec §3.3: each one-letter word bound to the word after it.
    expect(caption.textContent).toContain('Цифрите в стаите са площите им в м².')
  })

  // The sheet and the data may not match.
  it('shows the whole sheet, unveiled, for an apartment it has no outline for', () => {
    const plan = { ...PLANS['А-5'], shapes: PLANS['А-5'].shapes.filter(({ unitSuffix }) => unitSuffix !== '02') }
    const { dialog } = renderSheets('А 502', { plans: { ...PLANS, 'А-5': plan } })
    // All of it in the frame, 12 px clear of the view's sides.
    const [x, y, w, h] = planOf(dialog).getAttribute('viewBox').split(' ').map(Number)
    expect(Math.min(-x, -y, x + w - 1452, y + h - 1366)).toBeGreaterThan(0)
    expect(Math.min(776 / w, 812 / h)).toBeCloseTo((776 - 24) / 1452)
    expect(planOf(dialog).querySelector('.u-veil, .u')).toBeNull()
    expect(facts(dialog)).toHaveLength(3)
  })

  it('is light, and sets the sheet on paper in the dark theme', () => {
    const { dialog } = renderSheets('А 502')
    expect(dialog.closest('.dark')).toBeNull()
    expect(dialog.querySelector('.dark')).toBeNull()
    expect(planOf(dialog).closest('.paper')).toBe(dialog.querySelector('.up__l'))
  })
})

describe('the facts', () => {
  it('names the view for the apartment, its status beside the name', () => {
    const { dialog } = renderSheets('А 502')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleName('А 502')
    expect(text(dialog.querySelector('.up__id'))).toBe('А 502 Свободен')
    expect(dialog.querySelector('.up__id em')).toHaveTextContent(/^502$/)
  })

  it('gives „Блок А · Етаж 5 · Тристаен“, Обща площ, Застроена площ and Идеални части from the sheet', () => {
    const { dialog } = renderSheets('А 502')
    expect(text(dialog.querySelector('.up__sub'))).toBe('Блок А · Етаж 5 · Тристаен')
    expect(facts(dialog)).toEqual([['Обща площ', '101,48 м²'], ['Застроена площ', '88,75 м²'], ['Идеални части', '12,73 м²']])
  })

  it('adds the exposure and the price where the sheet has them', () => {
    const { dialog } = renderPanel('А 305')
    expect(text(dialog.querySelector('.up__sub'))).toBe('Блок А · Етаж 3 · Двустаен · Изложение: Юг')
    expect(facts(dialog).at(-1)).toEqual(['Цена', '95 000 €'])
  })

  it('steps to the previous and the next apartment on the floor, round from either end', () => {
    const { dialog, onStep, show } = renderPanel('А 301')
    const nav = within(dialog).getByRole('navigation', { name: 'Апартаменти на етажа' })
    const [previous, next] = within(nav).getAllByRole('button')

    expect([previous, next].map(text)).toEqual(['А 305', 'А 302'])
    fireEvent.click(previous)
    expect(onStep).toHaveBeenLastCalledWith(-1)
    fireEvent.click(next)
    expect(onStep).toHaveBeenLastCalledWith(1)

    show('А 305')
    expect([previous, next].map(text)).toEqual(['А 304', 'А 301'])
  })

  // On a phone the view scrolls as one, and in a short window the facts do:
  // the two buttons are at the end of either.
  it('goes back to its top for the next apartment', () => {
    const { dialog, show } = renderPanel('А 301')
    const scrollers = ['.up__box', '.up__r'].map((selector) => dialog.querySelector(selector))
    for (const each of scrollers) each.scrollTop = 400
    show('А 302')
    expect(scrollers.map(({ scrollTop }) => scrollTop)).toEqual([0, 0])
  })
})

describe('what it offers', () => {
  it('offers „Изпратете запитване за А 502“ and „Обадете се: +359 887 886 166“ for a free apartment, and neither for a blocked one', () => {
    const { dialog, onInquire, unmount } = renderSheets('А 502')
    const ask = within(dialog).getByRole('button', { name: named('Изпратете запитване за А 502') })
    expect(ask).toHaveClass('btn--solid')
    expect(within(dialog).getByRole('link', { name: named('Обадете се: +359 887 886 166') })).toHaveAttribute('href', 'tel:+359887886166')
    // Neither the apartment's name nor the number breaks in two.
    expect(ask.textContent).toBe('Изпратете запитване за А 502')
    expect(call(dialog).textContent).toBe('Обадете се: +359 887 886 166')
    fireEvent.click(ask)
    expect(onInquire).toHaveBeenCalledTimes(1)
    expect(onInquire.mock.calls[0][0]).toMatchObject({ label: 'А 502', status: 'available' })
    unmount()

    const { dialog: blocked } = renderPanel('А 305')
    expect(inquiry(blocked)).toBeNull()
    expect(call(blocked)).toBeNull()
    expect(text(blocked.querySelector('.up__note'))).toBe('Този апартамент не се предлага в момента.')
    expect(blocked.textContent).toContain('предлага в момента')
  })

  // Ruling R1: a status the rules do not know reads as the sheet wrote it.
  it('offers the same for a reserved one, and for one of a status the rules do not know', () => {
    for (const [unitId, status] of [['А 303', 'Резервиран'], ['А 304', 'Скоро']]) {
      const { dialog, onInquire, unmount } = renderPanel(unitId)
      expect(text(dialog.querySelector('.up__id .st'))).toBe(status)
      expect(call(dialog)).not.toBeNull()
      fireEvent.click(within(dialog).getByRole('button', { name: named(`Изпратете запитване за ${unitId}`) }))
      expect(onInquire.mock.calls[0][0]).toMatchObject({ label: unitId })
      unmount()
    }
  })

  // Counted from the floor's units: a reserved one is not free.
  it.each([
    [0, 'Този апартамент е продаден. На етажа няма свободни.'],
    [1, 'Този апартамент е продаден. На етажа има 1 свободен.'],
    [4, 'Този апартамент е продаден. На етажа има 4 свободни.'],
  ])('says a sold one is sold and how many are free on its floor, %i, and offers neither', (free, note) => {
    const { dialog } = renderPanel('А 301', { model: withFree(free) })
    expect(dialog.querySelector('.up__note').textContent).toBe(note)
    expect(inquiry(dialog)).toBeNull()
    expect(call(dialog)).toBeNull()
  })
})

describe('as a dialog', () => {
  it('closes on Escape, which goes no further', () => {
    const outside = vi.fn()
    document.addEventListener('keydown', outside)
    const { dialog, onClose } = renderPanel('А 302')

    fireEvent.keyDown(within(dialog).getByRole('button', { name: 'Затворете' }), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(outside).not.toHaveBeenCalled()
    document.removeEventListener('keydown', outside)
  })

  // A press that began in one place and ended in another clicks what holds
  // both: the backdrop, for a drag off the plan's edge.
  it('closes on its × and on its backdrop, but not on a press that began or ended inside', () => {
    const { dialog, onClose } = renderPanel('А 302')
    const inside = dialog.querySelector('.up__r')
    const press = (from, to, clicked) => {
      fireEvent.pointerDown(from)
      fireEvent.pointerUp(to)
      fireEvent.click(clicked)
    }

    press(inside, inside, inside)
    press(planOf(dialog), dialog, dialog)
    press(dialog, inside, dialog)
    expect(onClose).not.toHaveBeenCalled()
    press(dialog, dialog, dialog)
    expect(onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Затворете' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  // 20 ms without motion.
  it('moves the focus to the inquiry, or to the close where it offers none', () => {
    vi.useFakeTimers()
    const { dialog, unmount } = renderPanel('А 302')
    act(() => vi.advanceTimersByTime(20))
    expect(document.activeElement).toBe(inquiry(dialog))
    unmount()

    const { dialog: sold } = renderPanel('А 301')
    act(() => vi.advanceTimersByTime(20))
    expect(document.activeElement).toBe(within(sold).getByRole('button', { name: 'Затворете' }))
  })

  // FR11: where a classic scrollbar (Windows) keeps its gutter, the strip
  // takes the colour beside it, in either theme (--up-strip, explorer.css).
  it('holds the page still while it is open, the scrollbar’s strip the colour beside it', () => {
    const { unmount } = renderPanel('А 302')
    expect(document.documentElement.style.overflow).toBe('hidden')
    expect(document.documentElement.style.backgroundColor).toBe('var(--up-strip)')
    unmount()
    expect(document.documentElement.style.overflow).toBe('')
    expect(document.documentElement.style.backgroundColor).toBe('')
  })
})

describe('with motion', () => {
  // A step fades the facts out first, then asks for the apartment (extract
  // §4.24). A view closed during that fade asks for nothing, and a clone of
  // its last frame fades out where it was (0.25 s).
  it('drops a step still fading out when it closes, and leaves its last frame to fade', () => {
    const recorder = recordingMotion()
    motion = recorder.motion
    const { dialog, onStep, unmount } = renderPanel('А 301')

    fireEvent.click(within(within(dialog).getByRole('navigation')).getAllByRole('button')[1])
    const [fade] = recorder.tweens
    expect(fade.targets).toBe(dialog.querySelector('.up__r'))
    expect(fade.vars).toMatchObject({ opacity: 0, duration: 0.12 })
    expect(onStep).not.toHaveBeenCalled()

    unmount()
    expect(fade.kill).toHaveBeenCalled()
    expect(onStep).not.toHaveBeenCalled()
    const [, afterimage] = recorder.tweens
    expect(afterimage.targets).toHaveClass('up')
    expect(afterimage.targets).toHaveAttribute('aria-hidden', 'true')
    expect(afterimage.targets).not.toHaveAttribute('role')
    expect(afterimage.vars).toMatchObject({ opacity: 0, duration: 0.25, ease: 'power2.in' })
    afterimage.vars.onComplete()
    expect(document.querySelector('.up')).toBeNull()
  })

  // The way in (extract §4.24; ruling C9.13), before the first paint; once in,
  // it takes off what it set. A step's arrival fades the next one's facts in.
  it('opens with the halves parting from the seam over 0.7 s, the view fading in over 0.3 s, the seam drawing over 0.6 s', () => {
    const recorder = recordingMotion()
    motion = recorder.motion
    const { dialog, show } = renderPanel('А 301')
    const left = dialog.querySelector('.up__l')
    const right = dialog.querySelector('.up__r')
    const seam = dialog.querySelector('.up__box > .seam')
    expect(seam).not.toBeNull()

    expect(recorder.timelines).toHaveLength(1)
    const [opening] = recorder.timelines
    expect(opening.steps.map(({ targets }) => targets)).toEqual([dialog, left, right, seam])
    expect(opening.steps.map(({ method, from, vars, position }) => ({ method, from, vars, position }))).toEqual([
      { method: 'fromTo', from: { opacity: 0 }, vars: { opacity: 1, duration: 0.3, ease: 'power2.out' }, position: 0 },
      { method: 'fromTo', from: { clipPath: 'inset(0% 0% 0% 100%)' }, vars: { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'expo.inOut' }, position: 0.05 },
      { method: 'fromTo', from: { clipPath: 'inset(0% 100% 0% 0%)' }, vars: { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'expo.inOut' }, position: 0.05 },
      { method: 'fromTo', from: { scaleY: 0 }, vars: { scaleY: 1, duration: 0.6, ease: 'expo.out' }, position: 0 },
    ])
    act(() => opening.vars.onComplete())
    expect(recorder.tweens).toHaveLength(1)
    expect(recorder.tweens[0].targets).toEqual([dialog, left, right, seam])
    expect(recorder.tweens[0].vars).toEqual({ clearProps: 'opacity,clipPath,transform' })

    recorder.reset()
    show('А 302')
    expect(recorder.timelines).toHaveLength(0)
    expect(recorder.tweens).toHaveLength(1)
    expect(recorder.tweens[0].targets).toBe(right)
    expect(recorder.tweens[0].from).toEqual({ opacity: 0 })
    expect(recorder.tweens[0].vars).toEqual({ opacity: 1, duration: 0.25, clearProps: 'opacity' })
  })

  // One that comes with its page (ExplorerContext.jsx) is brought by the
  // page's own change.
  it.each(['doors', 'cut', 'pop'])('has no way in of its own with a page that arrives (%s)', (how) => {
    const recorder = recordingMotion()
    motion = recorder.motion
    renderPanel('А 301', { arriving: { current: how } })
    expect(recorder.timelines).toEqual([])
    expect(recorder.tweens).toEqual([])
  })

  // A phone's facts have no box of their own (explorer.css), so a fade or a
  // clip on it would not show: what they hold moves.
  it('moves what the facts hold on a phone, where they have no box', () => {
    const phone = document.head.appendChild(document.createElement('style'))
    phone.textContent = '.up__r { display: contents }'
    try {
      const recorder = recordingMotion()
      motion = recorder.motion
      const { dialog } = renderPanel('А 302')
      const held = [...dialog.querySelector('.up__r').children]

      expect(held.length).toBeGreaterThan(3)
      expect(recorder.timelines[0].steps[2].targets).toEqual(held)
      fireEvent.click(within(within(dialog).getByRole('navigation')).getAllByRole('button')[1])
      expect(recorder.tweens[0].targets).toEqual(held)
    } finally {
      phone.remove()
    }
  })
})

// Многофамилна's plans each carry a line (mn.js), the caption here. An
// apartment production has a plan of its own for (spec M3 §6.4; its
// src/constants/apartmentImages.js, less А-858 and А-864) opens on it, in both
// blocks (client feedback §5.6.4), its floor's one press away: „План на етажа /
// План на апартамента“.
describe('Многофамилна', () => {
  const TYPICAL = 'Разпределение на типов етаж (етажи 2–9) по архитектурния проект'

  const drawingIn = (dialog) => planOf(dialog).querySelector('image.drawing').getAttribute('href')
  const FLOOR = 'План на етажа'
  const OWN = 'План на апартамента'
  const turnTo = (dialog, name) => fireEvent.click(within(dialog).getByRole('button', { name }))
  // Which of the two is pressed, or null where there is no switch.
  const pressed = (dialog) => {
    const views = within(dialog).queryByRole('group', { name: 'План' })
    return views && text(within(views).getByRole('button', { pressed: true }))
  }

  it.each([
    ['А-808', 'a808', '/img/mn-plan-drawing-1748.webp', TYPICAL],
    ['Б-407', 'b407', '/img/mn-plan-line-2400.webp', 'Планът на блок Б с площите на стаите предстои.'],
  ])('opens %s on its own plan, and its floor’s in one press, the caption with it', (unitId, file, floors, line) => {
    const { dialog } = renderMn(unitId)
    expect(pressed(dialog)).toBe(OWN)
    expect(text(dialog.querySelector('.up__cap'))).toBe(`План на апартамент ${unitId}.`)
    expect(drawingIn(dialog)).toBe(`/img/mn-apt-${file}-1000.webp`)
    // The drawing alone, a picture with a name.
    expect(within(dialog).getByRole('img', { name: `План на апартамент ${unitId}: стаите и площите им` })).toBe(planOf(dialog))
    expect(dialog.querySelectorAll('svg.plan')).toHaveLength(1)
    expect(planOf(dialog).querySelector('path')).toBeNull()

    turnTo(dialog, FLOOR)
    expect(pressed(dialog)).toBe(FLOOR)
    expect(text(dialog.querySelector('.up__cap'))).toBe(line)
    expect(drawingIn(dialog)).toBe(floors)
    expect(planOf(dialog)).toHaveAttribute('aria-hidden', 'true')
    expect(planOf(dialog).querySelector('.u-veil')).not.toBeNull()
    turnTo(dialog, OWN)
    expect(drawingIn(dialog)).toBe(`/img/mn-apt-${file}-1000.webp`)
  })

  it('keeps to the plan the visitor turned to, and starts over with each step', () => {
    const { dialog, show } = renderMn('А-808')
    turnTo(dialog, FLOOR)
    show('А-808')
    expect(pressed(dialog)).toBe(FLOOR)
    for (const [unitId, opensOn] of [['А-801', null], ['А-808', OWN]]) {
      show(unitId)
      expect(pressed(dialog), unitId).toBe(opensOn)
    }
    expect(drawingIn(dialog)).toBe('/img/mn-apt-a808-1000.webp')
  })

  // On a phone the digits printed on it open at 4 to 7 px.
  it('zooms an apartment’s own plan, its printed digits to 12 px in one „+“, and back to the whole of it', () => {
    const scaleIn = drawnIn(390, 376)
    for (const [unitId, { digitPx }] of Object.entries(MN_PLANS['А-9'].own)) {
      const { dialog, unmount } = renderMn(unitId)
      const digits = () => Number((scaleIn(dialog) * digitPx).toFixed(6))
      const opening = digits()
      expect(opening, unitId).toBeLessThan(7)
      fireEvent.click(within(dialog).getByRole('button', { name: 'Увеличете плана' }))
      expect(digits(), unitId).toBeGreaterThanOrEqual(12)
      fireEvent.click(within(dialog).getByRole('button', { name: 'Целият апартамент' }))
      expect(digits(), unitId).toBe(opening)
      unmount()
    }
  })

  // Its drawing has white corners, which would show on the sheets' tone.
  it('lays an apartment’s own plan on a ground of its own, on the paper', () => {
    const { dialog } = renderMn('А-808')
    expect(dialog.querySelector('.up__sheet')).toHaveClass('up__own')
    expect(planOf(dialog).closest('.paper')).toBe(dialog.querySelector('.up__l'))
    turnTo(dialog, FLOOR)
    expect(dialog.querySelector('.up__own')).toBeNull()
  })

  it('fades in the plan it switches to over 0.35 s', () => {
    const recorder = recordingMotion()
    motion = recorder.motion
    const { dialog } = renderMn('А-808')
    expect(recorder.tweens).toHaveLength(0)
    for (const name of [FLOOR, OWN]) {
      recorder.reset()
      turnTo(dialog, name)
      expect(recorder.tweens[0].targets, name).toBe(planOf(dialog))
      expect(recorder.tweens[0].vars, name).toEqual({ opacity: 1, duration: 0.35, ease: 'power2.out', clearProps: 'opacity' })
    }
  })

  // Ruling FW3: production maps А-802 to apartment-a58-floor8, which is block
  // Б's drawing, labelled „Б58“, the mirror of А-102's „А2“. Until KSM sends
  // block А's, А-802 shows its floor's plan alone.
  it('offers no switch to А-802, whose file is block Б’s drawing, nor to А-101, which has none', () => {
    expect(MN_PLANS['А-9'].own['А-802']).toBeUndefined()
    for (const unitId of ['А-802', 'А-101']) {
      const { dialog, unmount } = renderMn(unitId)
      expect(within(dialog).queryByRole('group', { name: 'План' })).toBeNull()
      expect(within(dialog).queryByRole('button', { name: 'План на апартамента' })).toBeNull()
      expect(text(dialog.querySelector('.up__cap'))).toBe(TYPICAL)
      unmount()
    }
  })

  // Ruling PF14: Б-202 and Б-206 show Б-102's and Б-106's plans.
  it('shows Б-202 the plan of Б-102', () => {
    expect(drawingIn(renderMn('Б-202').dialog)).toBe('/img/mn-apt-b102-1000.webp')
  })

  it('draws block А’s apartments on the typical floor’s drawing, and block Б’s on the line art, under its line', () => {
    const { dialog, unmount } = renderMn('А-802')
    expect(planOf(dialog)).toHaveClass('plan--mn')
    expect(planOf(dialog)).not.toHaveClass('plan--line')
    expect(planOf(dialog).querySelector('image.drawing')).toHaveAttribute('href', '/img/mn-plan-drawing-1748.webp')
    unmount()

    const { dialog: lineArt } = renderMn('Б-802')
    expect(planOf(lineArt)).toHaveClass('plan--mn', 'plan--line')
    expect(planOf(lineArt).querySelector('image.drawing')).toHaveAttribute('href', '/img/mn-plan-line-2400.webp')
    expect(text(lineArt.querySelector('.up__cap'))).toBe('Планът на блок Б с площите на стаите предстои.')
  })

  // Block А's drawing has more pixels to a unit than a sheet, and prints the
  // areas smaller. The line art has none that read.
  it('opens block А’s apartments as close as the drawing’s pixels allow, and block Б’s at 2 px to a unit', () => {
    const scaleIn = drawnIn(776, 738)
    const { dialog, unmount } = renderMn('А-801')
    expect(scaleIn(dialog)).toBeCloseTo(2 * MN_PLANS['А-9'].pxPerUnit)
    expect(dialog.querySelector('.up__zoom')).toBeNull()
    unmount()
    expect(scaleIn(renderMn('Б-802').dialog)).toBe(2)
  })

  // Review Focus 4: the attic has no drawing and no outlines.
  it('shows an attic apartment’s facts and the line, with no plan', () => {
    const { dialog } = renderMn('А-901')
    expect(text(dialog.querySelector('.up__l'))).toBe('Планът на таванския етаж с площите на стаите предстои.')
    expect(dialog.querySelector('svg.plan, .up__zoom, .paper')).toBeNull()
    expect(text(dialog.querySelector('.up__sub'))).toBe('Блок А · Етаж 10, тавански · Двустаен · Изложение: Юг/Изток')
    expect(facts(dialog).map(([term]) => term)).toEqual(['Обща площ', 'Застроена площ'])
    expect(text(dialog.querySelector('.up__date'))).toBe('По данни към 01.12.2025.')
  })
})

// Its кота is the floor's word on its plans (floorMeta), not its apartments'.
it('says no кота for an apartment of Golden Residence’s А-1', () => {
  expect(PLANS['А-1'].floorMeta({ block: 'А', floor: 1 })).toBe('кота +3,06')
  expect(text(renderSheets('А 101').dialog.querySelector('.up__sub'))).toBe('Блок А · Етаж 1 · Двустаен')
})
