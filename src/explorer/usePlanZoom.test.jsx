import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildModel } from './model'
import { loadPlans } from './plans'
import PlanSvg from './PlanSvg'
import { GR_PROJECT } from './projects/gr'
import { snapshotData } from './testing'
import usePlanZoom from './usePlanZoom'

// The plan's zoom (client feedback §5.4, §5.5), wired to the plan as the
// floor view and the apartment view wire it. Golden Residence's sheets: А-5
// is 1452 × 1366, А-1 1757 × 1653, a drawing pixel to a unit.
let PLANS
beforeAll(async () => {
  PLANS = await loadPlans(GR_PROJECT)
})
const FLOORS = buildModel(snapshotData(), GR_PROJECT).floors
const sheetOf = ({ imageWidth, imageHeight }) => ({ x: 0, y: 0, w: imageWidth, h: imageHeight })

function Plan({ floor = 'А-5', fit = sheetOf(PLANS[floor]), pxPerUnit = 1, readable, onUnit = () => {} }) {
  const zoom = usePlanZoom({ fit, pxPerUnit, readable, resetKey: floor[0] })
  return (
    <>
      <PlanSvg plan={PLANS[floor]} units={FLOORS.get(floor).units} mode="stage" label="План" viewBox={zoom.box} svgRef={zoom.svgRef} handlers={zoom.handlers} onUnit={onUnit} />
      <button type="button" aria-disabled={zoom.closest} onClick={zoom.zoomIn}>+</button>
      <button type="button" aria-disabled={zoom.fitted} onClick={zoom.zoomOut}>−</button>
      <button type="button" aria-disabled={zoom.fitted} onClick={zoom.fitAll}>Целият план</button>
      <output data-can-zoom={zoom.canZoom}>{zoom.scale}</output>
    </>
  )
}

// The plan's place on screen: its middle is at (600, 450). At 1000 × 800 А-5
// opens at 800 / 1366 px to a unit.
let area
const centre = () => [area.left + area.width / 2, area.top + area.height / 2]
const OPENING = 800 / 1366
// An apartment's box on screen, for the focus.
let apartment
beforeEach(() => {
  area = { left: 100, top: 50, width: 1000, height: 800 }
  apartment = null
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure() {
    return (this.matches('.u-hit') && apartment) || area
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function renderPlan(props) {
  const view = render(<Plan {...props} />)
  const svg = view.container.querySelector('svg')
  // jsdom has no pointer capture.
  svg.setPointerCapture = vi.fn()
  return { ...view, svg, update: (next) => view.rerender(<Plan {...props} {...next} />) }
}
const press = (name) => fireEvent.click(screen.getByRole('button', { name }))
const scale = () => Number(screen.getByRole('status').textContent)
const canZoom = () => screen.getByRole('status').dataset.canZoom === 'true'
const hit = (svg, suffix) => svg.querySelector(`.u-hit[data-suffix="${suffix}"]`)

function boxOf(svg) {
  const [x, y, w, h] = svg.getAttribute('viewBox').split(' ').map(Number)
  return { x, y, w, h }
}
// The sheet's point under a point of the screen.
function under(svg, [left, top]) {
  const { x, y, w, h } = boxOf(svg)
  const px = Math.min(area.width / w, area.height / h)
  return [x + w / 2 + (left - centre()[0]) / px, y + h / 2 + (top - centre()[1]) / px]
}
function expectPoint(point, expected) {
  expect(point[0]).toBeCloseTo(expected[0], 6)
  expect(point[1]).toBeCloseTo(expected[1], 6)
}

const MOUSE = { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1 }
const FINGER = { ...MOUSE, pointerType: 'touch' }
const SECOND = { ...FINGER, pointerId: 2, isPrimary: false }
const at = ([clientX, clientY], pointer = MOUSE) => ({ ...pointer, clientX, clientY })
// A pointer's click, as a browser sends it after the press.
const CLICK = { detail: 1 }

describe('the steps', () => {
  it('opens fitted and steps ×1.5 up to 2 CSS px per drawing px', () => {
    const { svg } = renderPlan()
    expect(boxOf(svg)).toEqual({ x: 0, y: 0, w: 1452, h: 1366 })
    expect(scale()).toBeCloseTo(OPENING)

    for (const step of [OPENING * 1.5, OPENING * 2.25, OPENING * 3.375, 2, 2]) {
      press('+')
      expect(scale()).toBeCloseTo(step)
    }
    expect(area.height / boxOf(svg).h).toBeCloseTo(2)
    // A third step would leave it 1.012 times the fit: it goes all the way.
    for (const step of [2 / 1.5, 2 / 2.25, OPENING, OPENING]) {
      press('−')
      expect(scale()).toBeCloseTo(step)
    }
    expect(boxOf(svg)).toEqual({ x: 0, y: 0, w: 1452, h: 1366 })

    press('+')
    press('+')
    press('Целият план')
    expect(boxOf(svg)).toEqual({ x: 0, y: 0, w: 1452, h: 1366 })
  })

  it('stays fitted where the fit is larger than that', () => {
    const { svg, update } = renderPlan()
    press('+')
    const fit = { x: 100, y: 100, w: 300, h: 300 }
    update({ fit })
    expect(scale()).toBeCloseTo(800 / 300)
    press('+')
    expect(scale()).toBeCloseTo(800 / 300)
    expect(boxOf(svg)).toEqual(fit)
  })

  // The buttons that would do nothing.
  it('says when it is fitted, and when it is at its closest', () => {
    const { update } = renderPlan()
    const off = () => screen.queryAllByRole('button').filter((button) => button.getAttribute('aria-disabled') === 'true' && !button.closest('svg')).map((button) => button.textContent)
    expect(off()).toEqual(['−', 'Целият план'])
    press('+')
    expect(off()).toEqual([])
    press('+')
    expect(off()).toEqual([])
    // At 1.98 of its 2 px: one more step would not show.
    press('+')
    expect(scale()).toBeCloseTo(OPENING * 1.5 ** 3)
    expect(off()).toEqual(['+'])
    press('+')
    expect(scale()).toBe(2)
    expect(off()).toEqual(['+'])
    // Nor once the plan's size has changed by a hair.
    update({ fit: { x: 0, y: 0, w: 1452, h: 1368 } })
    expect(off()).toEqual(['+'])
    press('−')
    expect(off()).toEqual([])
    press('Целият план')
    expect(off()).toEqual(['−', 'Целият план'])
    // Where the fit is larger than the closest, nothing zooms.
    update({ fit: { x: 100, y: 100, w: 300, h: 300 } })
    expect(off()).toEqual(['+', '−', 'Целият план'])
  })

  // Such a zoom would not show, and a wheel or a pinch alone brought it on,
  // the buttons coming and going with it (the apartment view's fix round 1).
  it('has none at all where the closest is within 1.1 times the fit, and says so by the fit alone', () => {
    const near = { x: 0, y: 0, w: 430, h: 430 }
    const { svg, update } = renderPlan({ fit: near })
    expect(2 / scale()).toBeCloseTo(1.075)
    expect(canZoom()).toBe(false)
    press('+')
    fireEvent.wheel(svg, { deltaY: -300, clientX: 600, clientY: 450 })
    fireEvent.pointerDown(svg, at([500, 450], FINGER))
    fireEvent.pointerDown(svg, at([700, 450], SECOND))
    fireEvent.pointerMove(svg, at([900, 450], SECOND))
    expect(boxOf(svg)).toEqual(near)
    expect(canZoom()).toBe(false)

    // 1.125 times: one step, there and back.
    update({ fit: { x: 0, y: 0, w: 450, h: 450 } })
    for (const [name, expected] of [['Целият план', 800 / 450], ['+', 2], ['−', 800 / 450]]) {
      press(name)
      expect(scale()).toBeCloseTo(expected)
      expect(canZoom()).toBe(true)
    }
  })

  // Многофамилна's line art has 2 of its pixels to a unit of the grid.
  it('counts a drawing’s own pixels', () => {
    const { svg } = renderPlan({ fit: { x: 0, y: 0, w: 1200, h: 618 }, pxPerUnit: 2 })
    expect(scale()).toBeCloseTo(1000 / 2400)
    for (let i = 0; i < 6; i += 1) press('+')
    expect(scale()).toBe(2)
    expect(area.width / boxOf(svg).w).toBeCloseTo(4)
  })

  it('reaches the readable scale in one „+“', () => {
    area = { left: 0, top: 0, width: 800, height: 800 }
    renderPlan({ fit: { x: 200, y: 100, w: 1000, h: 1000 }, readable: 1.5 })
    expect(scale()).toBeCloseTo(0.8)
    press('+')
    expect(scale()).toBeCloseTo(1.5)
    press('+')
    expect(scale()).toBe(2)
  })
})

describe('the pointer', () => {
  // React's own wheel listener is passive: the hook's is the plan's.
  it('zooms on the wheel around the pointer without scrolling the page', () => {
    const { svg } = renderPlan()
    const pointer = [550, 300]
    const point = under(svg, pointer)

    expect(fireEvent.wheel(hit(svg, '02'), { deltaY: -100, clientX: 550, clientY: 300 })).toBe(false)
    expect(scale()).toBeCloseTo(OPENING * 1.25)
    expectPoint(under(svg, pointer), point)
    fireEvent.wheel(svg, { deltaY: -50, clientX: 550, clientY: 300 })
    expect(scale()).toBeCloseTo(OPENING * 1.25 ** 1.5)
    expectPoint(under(svg, pointer), point)

    // Fitted again, it still keeps the page still.
    expect(fireEvent.wheel(svg, { deltaY: 900, clientX: 550, clientY: 300 })).toBe(false)
    expect(boxOf(svg)).toEqual({ x: 0, y: 0, w: 1452, h: 1366 })
  })

  // Fix round 1: in a narrow window the floor view scrolls as one, and the
  // sheet spans it. A plan that took the wheel there left no way past it.
  it('leaves a plain wheel to a view that scrolls, and zooms there with Ctrl', () => {
    const { svg, container } = renderPlan()
    let content = 900
    container.style.overflowY = 'auto'
    Object.defineProperties(container, { clientHeight: { value: 400 }, scrollHeight: { get: () => content } })
    for (const deltaY of [100, -100]) expect(fireEvent.wheel(svg, { deltaY, clientX: 550, clientY: 300 })).toBe(true)
    expect(scale()).toBeCloseTo(OPENING)

    expect(fireEvent.wheel(svg, { deltaY: -100, ctrlKey: true, clientX: 550, clientY: 300 })).toBe(false)
    expect(scale()).toBeCloseTo(OPENING * 1.25)
    // Zoomed in too, and back to a view with nothing to scroll.
    expect(fireEvent.wheel(svg, { deltaY: 100, clientX: 550, clientY: 300 })).toBe(true)
    expect(scale()).toBeCloseTo(OPENING * 1.25)
    content = 400
    expect(fireEvent.wheel(svg, { deltaY: 100, clientX: 550, clientY: 300 })).toBe(false)
    expect(scale()).toBeCloseTo(OPENING)
  })

  // A browser sends a trackpad's pinch as Ctrl and the wheel, in small steps:
  // of a pinch to 1.1 times the size, deltaY is -100 * ln 1.1.
  it('zooms as far as a trackpad’s pinch, and with Ctrl a mouse’s wheel by its usual step', () => {
    const { svg } = renderPlan()
    for (let i = 0; i < 4; i += 1) fireEvent.wheel(svg, { deltaY: -100 * Math.log(1.1), ctrlKey: true, clientX: 600, clientY: 450 })
    expect(scale()).toBeCloseTo(OPENING * 1.1 ** 4)
    press('Целият план')
    for (const [deltaY, level] of [[-100, 1.25], [-120, 1.25 ** 2], [100, 1.25]]) {
      fireEvent.wheel(svg, { deltaY, ctrlKey: true, clientX: 600, clientY: 450 })
      expect(scale()).toBeCloseTo(OPENING * level)
    }
  })

  // Review Focus 5.
  it('pans on a drag, and a drag that ends on an apartment opens nothing', () => {
    const onUnit = vi.fn()
    const { svg } = renderPlan({ onUnit })
    const unit = hit(svg, '02')
    press('+')
    press('+')
    const fitted = boxOf(svg)
    const point = under(svg, [600, 450])

    // Within a mouse's 4 px it is still a click, and captures nothing: the
    // click would go to whatever holds the capture.
    fireEvent.pointerDown(unit, at([600, 450]))
    fireEvent.pointerMove(unit, at([603, 452]))
    expect(boxOf(svg)).toEqual(fitted)
    expect(svg.setPointerCapture).not.toHaveBeenCalled()
    fireEvent.pointerMove(unit, at([560, 480]))
    expect(svg.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1)
    expectPoint(under(svg, [560, 480]), point)
    fireEvent.pointerMove(svg, at([520, 500]))
    expectPoint(under(svg, [520, 500]), point)
    fireEvent.pointerUp(svg, at([520, 500], { ...MOUSE, buttons: 0 }))
    fireEvent.click(unit, CLICK)
    expect(onUnit).not.toHaveBeenCalled()

    // A screen reader's click has no press before it to clear the drag.
    fireEvent.click(unit, { detail: 0 })
    expect(onUnit).toHaveBeenCalledTimes(1)
    // And the next press is a click again.
    fireEvent.pointerDown(unit, at([600, 450]))
    fireEvent.pointerUp(unit, at([602, 450], { ...MOUSE, buttons: 0 }))
    fireEvent.click(unit, CLICK)
    expect(onUnit).toHaveBeenCalledTimes(2)
  })

  it('pans no further than the sheet, and comes straight back', () => {
    const { svg } = renderPlan()
    press('+')
    press('+')
    press('+')
    fireEvent.pointerDown(svg, at([600, 450]))
    fireEvent.pointerMove(svg, at([4000, 4000]))
    expectPoint(under(svg, [area.left, area.top]), [0, 0])
    fireEvent.pointerMove(svg, at([3900, 3950]))
    expectPoint(under(svg, [area.left - 100, area.top - 50]), [0, 0])
  })

  it('forgets a press that ended off the plan', () => {
    const { svg } = renderPlan()
    press('+')
    const box = boxOf(svg)
    fireEvent.pointerDown(svg, at([600, 450]))
    fireEvent.pointerMove(svg, at([500, 400], { ...MOUSE, buttons: 0 }))
    expect(boxOf(svg)).toEqual(box)

    // A finger's is over once another comes down first: one finger, no pinch.
    const next = { ...FINGER, pointerId: 5 }
    fireEvent.pointerDown(svg, at([600, 450], FINGER))
    fireEvent.pointerDown(svg, at([500, 450], next))
    fireEvent.pointerMove(svg, at([520, 450], next))
    expect(scale()).toBeCloseTo(OPENING * 1.5)
    expect(boxOf(svg).x).toBeLessThan(box.x)
  })

  it('pinches with two pointers', () => {
    const onUnit = vi.fn()
    const { svg } = renderPlan({ onUnit })
    const unit = hit(svg, '02')

    fireEvent.pointerDown(unit, at([500, 450], FINGER))
    fireEvent.pointerDown(unit, at([700, 450], SECOND))
    // From the first pixel: two fingers are no tap.
    fireEvent.pointerMove(unit, at([704, 450], SECOND))
    expect(scale()).toBeCloseTo(OPENING * 1.02)
    const point = under(svg, [602, 450])
    fireEvent.pointerMove(unit, at([800, 450], SECOND))
    expect(scale()).toBeCloseTo(OPENING * 1.5)
    expectPoint(under(svg, [650, 450]), point)

    // One finger up, the other pans on.
    fireEvent.pointerUp(unit, at([500, 450], { ...FINGER, buttons: 0 }))
    const held = under(svg, [800, 450])
    fireEvent.pointerMove(unit, at([790, 440], SECOND))
    expectPoint(under(svg, [790, 440]), held)
    fireEvent.pointerUp(unit, at([790, 440], { ...SECOND, buttons: 0 }))
    fireEvent.click(unit, CLICK)
    expect(onUnit).not.toHaveBeenCalled()
  })

  // Fix round 1: a pinch or a wheel starts from where the pointers are by
  // then, also where the plan did not move with them.
  it.each([
    ['a fitted plan', 0, 12],
    ['a zoomed plan, still a tap', 1, 6],
  ])('pinches from where the first finger has drifted to, on %s', (_, steps, drift) => {
    const { svg } = renderPlan()
    for (let i = 0; i < steps; i += 1) press('+')
    const before = scale()
    fireEvent.pointerDown(svg, at([500, 450], FINGER))
    fireEvent.pointerMove(svg, at([500 - drift, 450], FINGER))
    // 100 px apart, and then 104.
    fireEvent.pointerDown(svg, at([600 - drift, 450], SECOND))
    fireEvent.pointerMove(svg, at([602 - drift, 450], SECOND))
    fireEvent.pointerMove(svg, at([498 - drift, 450], FINGER))
    expect(scale() / before).toBeCloseTo(1.04)
  })

  it('pinches from where the finger left has moved to, after a pinch back to the fit', () => {
    const { svg } = renderPlan()
    press('+')
    fireEvent.pointerDown(svg, at([400, 450], FINGER))
    fireEvent.pointerDown(svg, at([700, 450], SECOND))
    fireEvent.pointerMove(svg, at([500, 450], SECOND))
    expect(scale()).toBeCloseTo(OPENING)
    fireEvent.pointerUp(svg, at([400, 450], { ...FINGER, buttons: 0 }))
    fireEvent.pointerMove(svg, at([500, 370], SECOND))

    const third = { ...SECOND, pointerId: 3 }
    fireEvent.pointerDown(svg, at([500, 470], third))
    fireEvent.pointerMove(svg, at([500, 472], third))
    fireEvent.pointerMove(svg, at([500, 368], SECOND))
    expect(scale() / OPENING).toBeCloseTo(1.04)
  })

  it('pans on from where the mouse is, after the wheel has zoomed under its drag', () => {
    const { svg } = renderPlan()
    fireEvent.pointerDown(svg, at([600, 300]))
    fireEvent.pointerMove(svg, at([600, 500]))
    fireEvent.wheel(svg, { deltaY: -300, clientX: 600, clientY: 500 })
    const held = under(svg, [600, 500])
    fireEvent.pointerMove(svg, at([601, 501]))
    expectPoint(under(svg, [601, 501]), held)
  })

  it('starts a pinch however slowly the fingers spread', () => {
    const { svg } = renderPlan()
    fireEvent.pointerDown(svg, at([0, 450], FINGER))
    fireEvent.pointerDown(svg, at([1200, 450], SECOND))
    for (let i = 1; i <= 60; i += 1) fireEvent.pointerMove(svg, at([1200 + i, 450], SECOND))
    expect(scale() / OPENING).toBeCloseTo(1.05)
  })

  // It looks fitted there, and one finger would not scroll the page.
  it('goes back to the fit when the last finger leaves it under 1.1 times that', () => {
    const { svg } = renderPlan()
    // Two fingers 200 px apart, then `apart`: the level as the first lifts,
    // and as the second does.
    const pinch = (apart) => {
      fireEvent.pointerDown(svg, at([500, 450], FINGER))
      fireEvent.pointerDown(svg, at([700, 450], SECOND))
      fireEvent.pointerMove(svg, at([500 + apart, 450], SECOND))
      fireEvent.pointerUp(svg, at([500, 450], { ...FINGER, buttons: 0 }))
      const held = scale()
      fireEvent.pointerUp(svg, at([500 + apart, 450], { ...SECOND, buttons: 0 }))
      return [held, scale()].map((each) => Number((each / OPENING).toFixed(3)))
    }
    expect(pinch(210)).toEqual([1.05, 1])
    expect(svg.style.touchAction).toBe('pan-x pan-y')
    expect(pinch(230)).toEqual([1.15, 1.15])

    // A mouse's click leaves it where the wheel did.
    press('Целият план')
    fireEvent.wheel(svg, { deltaY: -20, clientX: 600, clientY: 450 })
    fireEvent.pointerDown(svg, at([600, 450]))
    fireEvent.pointerUp(svg, at([600, 450], { ...MOUSE, buttons: 0 }))
    expect(scale() / OPENING).toBeCloseTo(1.25 ** 0.2)
  })

  // The click of a drag that nothing captured goes to what it ends on: on the
  // apartment view's backdrop it would close the view (UnitPanel.jsx).
  it('takes a mouse’s drag on a fitted plan for one, however slow, and captures it', () => {
    const onUnit = vi.fn()
    const { svg } = renderPlan({ onUnit })
    const unit = hit(svg, '02')
    fireEvent.pointerDown(unit, at([600, 450]))
    for (let i = 1; i <= 8; i += 1) fireEvent.pointerMove(unit, at([600 + i, 450]))
    expect(svg.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1)
    expect(boxOf(svg)).toEqual(sheetOf(PLANS['А-5']))
    fireEvent.pointerUp(unit, at([608, 450], { ...MOUSE, buttons: 0 }))
    fireEvent.click(unit, CLICK)
    expect(onUnit).not.toHaveBeenCalled()
  })

  // On a phone one finger on a fitted plan scrolls the page, and two zoom.
  it('leaves one finger to the page until the plan is zoomed, and two never', () => {
    const onUnit = vi.fn()
    const { svg } = renderPlan({ onUnit })
    const unit = hit(svg, '02')
    const touchMove = (fingers) => {
      const event = new Event('touchmove', { bubbles: true, cancelable: true })
      event.touches = Array.from({ length: fingers })
      act(() => unit.dispatchEvent(event))
      return event.defaultPrevented ? 'stopped' : 'let be'
    }
    expect(svg.style.touchAction).toBe('pan-x pan-y')
    expect([touchMove(1), touchMove(2)]).toEqual(['let be', 'stopped'])
    // The browser tells a scroll from a tap, and a shaky one still opens.
    fireEvent.pointerDown(unit, at([600, 450], FINGER))
    fireEvent.pointerMove(unit, at([600, 438], FINGER))
    expect(svg.setPointerCapture).not.toHaveBeenCalled()
    fireEvent.click(unit, CLICK)
    expect(onUnit).toHaveBeenCalledTimes(1)
    // A scroll under way can't be stopped when a second finger joins it, and
    // Chrome logs an error for trying.
    const late = Object.assign(new Event('touchmove', { bubbles: true }), { touches: [{}, {}], preventDefault: vi.fn() })
    unit.dispatchEvent(late)
    expect(late.preventDefault).not.toHaveBeenCalled()

    press('+')
    expect(svg.style.touchAction).toBe('none')
    // Within a finger's 8 px it is still a tap, and stopping it might cost it
    // its click.
    fireEvent.pointerDown(unit, at([600, 450], FINGER))
    fireEvent.pointerMove(unit, at([604, 454], FINGER))
    expect(touchMove(1)).toBe('let be')
    fireEvent.pointerMove(unit, at([600, 430], FINGER))
    expect([touchMove(1), touchMove(2)]).toEqual(['stopped', 'stopped'])
    press('−')
    expect(svg.style.touchAction).toBe('pan-x pan-y')
  })
})

// Review Focus 5: А-5's sheet to А-1's, which is larger.
it('keeps the level and the centre across sheets of different size, and fits again on a new block', () => {
  const { svg, update } = renderPlan()
  press('+')
  press('+')
  fireEvent.pointerDown(svg, at([600, 450]))
  fireEvent.pointerMove(svg, at([660, 400]))
  fireEvent.pointerUp(svg, at([660, 400], { ...MOUSE, buttons: 0 }))
  const [x, y] = under(svg, centre())
  expect(x).toBeLessThan(726)
  expect(y).toBeGreaterThan(683)

  update({ floor: 'А-1' })
  expect(scale()).toBeCloseTo((800 / 1653) * 2.25)
  expectPoint(under(svg, centre()), [(x / 1452) * 1757, (y / 1366) * 1653])
  update({ floor: 'Б-1' })
  expect(boxOf(svg)).toEqual(sheetOf(PLANS['Б-1']))
})

it('keeps the level and the centre as the plan changes size, and its badges their own', () => {
  const observed = new Set()
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback) { this.callback = callback }
    observe() { observed.add(this.callback) }
    disconnect() { observed.delete(this.callback) }
  })
  const { svg } = renderPlan()
  press('+')
  press('+')
  fireEvent.pointerDown(svg, at([600, 450]))
  fireEvent.pointerMove(svg, at([620, 430]))
  const point = under(svg, centre())

  area = { left: 0, top: 0, width: 700, height: 600 }
  act(() => observed.forEach((measure) => measure()))
  expect(scale()).toBeCloseTo((600 / 1366) * 2.25)
  expectPoint(under(svg, centre()), point)
  // Full size up to 1.5 times the scale a sheet opens at in 960 × 800 px.
  expect(Number(/scale\((\S+)\)/.exec(svg.querySelector('.u-badge').getAttribute('transform'))[1])).toBeCloseTo(((600 / 800) * 2.25) / 1.5 / scale())
})

// An observer hears of a new size only after the next paint.
it('measures the plan again at once for a new block', () => {
  const { update } = renderPlan()
  area = { left: 0, top: 0, width: 700, height: 600 }
  update({ floor: 'Б-5' })
  const { imageWidth, imageHeight } = PLANS['Б-5']
  expect(scale()).toBeCloseTo(Math.min(700 / imageWidth, 600 / imageHeight))
})

// Chrome lets an svg that listens for the focus take it: a press on the
// sheet's bare paper would ring the whole plan, and Tab would stop at it.
it('puts no focus listener on the plan itself', () => {
  const listen = vi.spyOn(EventTarget.prototype, 'addEventListener')
  const { svg } = renderPlan()
  const own = listen.mock.calls.filter((_, i) => listen.mock.contexts[i] === svg).map(([type]) => type)
  expect(own).toContain('wheel')
  expect(own.filter((type) => /focus|blur/.test(type))).toEqual([])
})

// What holds the plan clips it, so the browser can't scroll to the focus.
it('brings an apartment the keyboard reaches out of view to the middle, and never moves under a pointer', () => {
  const { svg } = renderPlan()
  for (let i = 0; i < 3; i += 1) press('+')
  const box = boxOf(svg)
  // Its middle is at (1150, 900), past the plan's lower right corner.
  const past = { left: 1050, top: 800, width: 200, height: 200 }
  const point = under(svg, [1150, 900])

  // A press focuses an apartment too, wherever its middle is.
  apartment = past
  fireEvent.mouseDown(hit(svg, '02'))
  act(() => hit(svg, '02').focus())
  expect(boxOf(svg)).toEqual(box)

  fireEvent.keyDown(document.activeElement, { key: 'Tab' })
  apartment = { left: 900, top: 700, width: 150, height: 100 }
  act(() => hit(svg, '03').focus())
  expect(boxOf(svg)).toEqual(box)
  apartment = past
  act(() => hit(svg, '04').focus())
  expectPoint(under(svg, centre()), point)
})
