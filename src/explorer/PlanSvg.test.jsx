import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { rulesFor, rulesOf, valueOf } from '../test/css'
import { buildModel } from './model'
import { planShapes } from './planGeometry'
import { loadPlans } from './plans'
import PlanSvg from './PlanSvg'
import { GR_PROJECT } from './projects/gr'
import { snapshotData } from './testing'

// One renderer for every plan (spec §7.4; client feedback §5.4): each
// apartment an outline in its status's colour over a light tint, so every
// number printed on the sheet reads, and in the stage its own number on a
// badge. Here Golden Residence's floor А-5, on its own sheet (1452 × 1366),
// with its units from the sheets snapshot.
let PLAN
beforeAll(async () => {
  PLAN = (await loadPlans(GR_PROJECT))['А-5']
})
const UNITS = buildModel(snapshotData(), GR_PROJECT).floors.get('А-5').units
const group = (svg, suffix) => svg.querySelector(`g.u[data-suffix="${suffix}"]`)
const badges = (svg) => [...svg.querySelectorAll('.u-badge')]
const badge = (svg, suffix) => svg.querySelector(`.u-badge[data-suffix="${suffix}"]`)

// Where a badge stands, its scale, and its digits' size, in units of the
// plan, from their transforms.
function placeOf(node) {
  const [, x, y, scale] = /^translate\((\S+) (\S+)\) scale\((\S+)\)$/.exec(node.getAttribute('transform')).map(Number)
  const [, digits] = /^scale\((\S+)\)$/.exec(node.querySelector('text').getAttribute('transform')).map(Number)
  return { at: [x, y], scale, digits: 14 * scale * digits }
}

// The whole sheet, and the size its plan is drawn at: `scale` px to a unit.
const SHEET = { x: 0, y: 0, w: 1452, h: 1366 }
const OPENING = 800 / 1366
const drawnAt = (scale) => {
  const width = SHEET.w * scale
  const height = SHEET.h * scale
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width, height, left: 0, top: 0, right: width, bottom: height, x: 0, y: 0 })
}

const stage = (props) => <PlanSvg plan={PLAN} units={UNITS} mode="stage" label="План" viewBox={SHEET} {...props} />
function renderStage(props) {
  const view = render(stage(props))
  return { ...view, svg: view.container.querySelector('svg'), update: (next) => view.rerender(stage({ ...props, ...next })) }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the apartments', () => {
  it('outlines each apartment in its status colour, 3 px on screen, with no pattern', () => {
    const { svg } = renderStage()
    expect(svg.querySelectorAll('g.u .u-shape')).toHaveLength(12)
    expect(['01', '02', '06'].map((suffix) => group(svg, suffix).dataset.status)).toEqual(['sold', 'available', 'reserved'])
    expect(svg.querySelector('pattern, defs')).toBeNull()

    const rules = rulesOf('src/explorer/explorer.css')
    const colourOf = (status) => valueOf(rulesFor(rules, `.plan [data-status="${status}"]`)[0], '--st')
    expect(['available', 'reserved', 'sold', 'blocked'].map(colourOf)).toEqual(['var(--status-free)', 'var(--status-reserved)', 'var(--status-sold)', 'var(--status-blocked)'])
    const [line] = rulesFor(rules, '.plan .u-shape')
    expect(['stroke', 'stroke-width', 'vector-effect'].map((prop) => valueOf(line, prop))).toEqual(['var(--st)', '3px', 'non-scaling-stroke'])
  })

  // Review Focus 3: the sheet and the data may not match.
  it('draws an outline with no unit in grey, with no badge and no button; a unit with no outline adds nothing', () => {
    const units = [...UNITS.filter(({ suffix }) => suffix !== '07'), { ...UNITS[0], suffix: '13', label: 'А 513' }]
    const { svg } = renderStage({ units })
    const grey = group(svg, '07')

    expect(grey.dataset.status).toBe('none')
    expect(grey.querySelector('.u-shape')).not.toBeNull()
    expect(grey.querySelector('.u-fill, .u-hit, [role]')).toBeNull()
    expect(badge(svg, '07')).toBeNull()
    const [line] = rulesFor(rulesOf('src/explorer/explorer.css'), '.plan [data-status="none"] .u-shape')
    expect(['stroke', 'stroke-width'].map((prop) => valueOf(line, prop))).toEqual(['var(--stone)', '1px'])

    expect(svg.querySelectorAll('g.u')).toHaveLength(12)
    expect(svg.querySelector('[data-suffix="13"]')).toBeNull()
    expect(within(svg).getAllByRole('button')).toHaveLength(11)
  })

  it('keeps an apartment of unknown status a button, under the name it has in every list', () => {
    const units = UNITS.map((unit) => (unit.suffix === '03' ? { ...unit, status: 'unknown', statusText: 'Няма информация' } : unit))
    const { svg } = renderStage({ units })

    expect(group(svg, '03').dataset.status).toBe('unknown')
    expect(badge(svg, '03').dataset.status).toBe('unknown')
    expect(screen.getByRole('button', { name: /^А\s503, 3-стаен, 107,24\sм², Няма информация$/ })).toBe(group(svg, '03').querySelector('.u-hit'))
  })

  // A neighbour drawn later has its own line on the wall they share.
  it('draws the outline of the apartment pointed at once more, over its neighbours and under the badges', () => {
    const { svg, update } = renderStage()
    expect(svg.querySelector('.u-lit')).toBeNull()

    update({ hot: '02' })
    const lit = svg.querySelector('.u-lit')
    expect(group(svg, '02')).toHaveAttribute('data-hot')
    expect(lit).toHaveAttribute('d', group(svg, '02').querySelector('.u-shape').getAttribute('d'))
    expect(lit.dataset.status).toBe('available')
    expect(lit.previousElementSibling).toHaveClass('units')
    expect(lit.nextElementSibling).toHaveClass('u-badges')
  })
})

describe('the badges', () => {
  it('puts each number on a badge at the sheet’s corridor label, and names the apartment with its status', () => {
    drawnAt(OPENING)
    const { svg } = renderStage()

    expect(badges(svg).map((node) => node.textContent)).toEqual(Array.from({ length: 12 }, (_, i) => `5${String(i + 1).padStart(2, '0')}`))
    for (const { unitSuffix, badge: at } of PLAN.shapes) expect(placeOf(badge(svg, unitSuffix)).at, unitSuffix).toEqual(at)
    expect(badge(svg, '02').dataset.status).toBe('available')
    expect(screen.getByRole('button', { name: /^А\s502, 3-стаен, 101,48\sм², Свободен$/ })).toBe(group(svg, '02').querySelector('.u-hit'))
  })

  it('keeps the badge its size on screen up to 1.5 times the opening size, and from there grows it and its digits with the plan', () => {
    drawnAt(OPENING)
    const { svg, update } = renderStage()
    const zoomedTo = (r) => {
      update({ viewBox: { x: 400, y: 300, w: SHEET.w / r, h: SHEET.h / r } })
      const { at, scale, digits } = placeOf(badge(svg, '02'))
      return { at, size: +(scale * OPENING * r).toFixed(3), digits: +(digits * OPENING * r).toFixed(3) }
    }
    const { badge: first, zoomed } = PLAN.shapes[1]
    expect(zoomedTo(1)).toEqual({ at: first, size: 1, digits: 14 })
    expect(zoomedTo(1.5)).toEqual({ at: zoomed, size: 1, digits: 14 })
    expect(zoomedTo(3)).toEqual({ at: zoomed, size: 2, digits: 28 })
  })

  it('shrinks the badges with the plan below the opening size, their digits staying 14 px', () => {
    for (const size of [0.9, 0.785]) {
      drawnAt(OPENING * size)
      const { svg, unmount } = renderStage()
      const { at, scale, digits } = placeOf(badge(svg, '02'))
      expect(at).toEqual(PLAN.shapes[1].badge)
      expect(scale * OPENING * size, `${size}`).toBeCloseTo(size)
      expect(digits * OPENING * size, `${size}`).toBeCloseTo(14)
      unmount()
    }
  })

  it('puts each number in the middle of its apartment on a phone, and back at its label once zoomed in', () => {
    const phone = 366 / SHEET.w
    drawnAt(phone)
    const { svg, update } = renderStage()
    for (const { suffix, label } of planShapes(PLAN)) {
      const { at, scale } = placeOf(badge(svg, suffix))
      expect(at, suffix).toEqual(label)
      expect(scale * phone, suffix).toBeCloseTo(1)
    }

    update({ viewBox: { x: 400, y: 300, w: SHEET.w / 2.2, h: SHEET.h / 2.2 } })
    expect(placeOf(badge(svg, '02')).at).toEqual(PLAN.shapes[1].badge)
    expect(placeOf(badge(svg, '02')).digits * phone * 2.2).toBeCloseTo(14)
  })

  it('draws none where the sheet has no place for it', () => {
    const shapes = PLAN.shapes.map((shape) => (shape.unitSuffix === '04' ? { ...shape, badge: null } : shape))
    for (const scale of [OPENING, 366 / SHEET.w]) {
      drawnAt(scale)
      const { svg, unmount } = renderStage({ plan: { ...PLAN, shapes } })
      expect(badge(svg, '04')).toBeNull()
      expect(badges(svg)).toHaveLength(11)
      unmount()
    }
  })

  // Part of its apartment for a pointer; for assistive technology the
  // apartment's button says the number already.
  it('takes a badge for its apartment: a click opens it and leaves the focus on its button, a pointer makes it hot', () => {
    const onUnit = vi.fn()
    const onHot = vi.fn()
    const { svg } = renderStage({ onUnit, onHot })
    const text = badge(svg, '02').querySelector('text')

    fireEvent.pointerOver(text, { pointerType: 'mouse' })
    expect(onHot).toHaveBeenLastCalledWith('02')
    onUnit.mockImplementation(() => expect(document.activeElement).toBe(group(svg, '02').querySelector('.u-hit')))
    fireEvent.click(text)
    expect(onUnit).toHaveBeenCalledTimes(1)
    expect(onUnit.mock.calls[0][0]).toMatchObject({ label: 'А 502' })
    expect(svg.querySelector('.u-badges')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('the drawing', () => {
  // The paper is what holds the plan: the two dialogs' .paper.
  it.each(['stage', 'crop'])('lies under the %s, full size, and shows once it has loaded', (mode) => {
    const { container } = render(<PlanSvg plan={PLAN} units={UNITS} mode={mode} />)
    const svg = container.querySelector('svg')
    const [image] = svg.children

    expect(svg).toHaveClass('plan', `plan--${mode}`, { exact: true })
    expect(image).toHaveAttribute('href', '/img/gr-sheet-a5-1452.webp')
    expect(['x', 'y', 'width', 'height'].map((name) => image.getAttribute(name))).toEqual(['0', '0', '1452', '1366'])
    expect(image).not.toHaveAttribute('data-loaded')
    fireEvent.load(image)
    expect(image).toHaveAttribute('data-loaded')
  })

  // Многофамилна's block Б: light lines, made for a dark ground. Safari
  // applies no CSS filter inside an svg (WebKit bug 246106): brightness(0)
  // left them white on the paper there.
  it('is drawn in black where it is line art, by a filter of the plan’s own', () => {
    const { svg } = renderStage()
    expect(svg.querySelector('filter, .drawing[filter]')).toBeNull()

    // Two at once, as the floor view under the apartment's.
    const line = stage({ plan: { ...PLAN, className: 'plan--mn plan--line' } })
    const { container } = render(<div>{line}<div>{line}</div></div>)
    const ids = [...container.querySelectorAll('svg')].map((plan) => {
      const filter = plan.querySelector('filter')
      expect(plan.querySelector('.drawing')).toHaveAttribute('filter', `url(#${filter.id})`)
      // Red, green and blue to 0, and the alpha as it is.
      expect(filter.querySelector('feColorMatrix')).toHaveAttribute('values', '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')
      return filter.id
    })
    expect(new Set(ids).size).toBe(2)
  })

  it('is left out of a plan that has none', () => {
    const { container } = render(<PlanSvg plan={{ ...PLAN, drawing: null }} units={UNITS} mode="stage" />)
    expect(container.querySelector('image')).toBeNull()
  })
})

// The apartment view's plan and the floors' mini plans: no numbers.
describe('crop and mini', () => {
  // The veil reaches far past the sheet's edge, which would show through it,
  // with the apartment for a hole.
  it('veils the crop but for its own apartment, which it outlines alone, with no tint and nothing to click', () => {
    const { container } = render(<PlanSvg plan={PLAN} units={UNITS} mode="crop" focus="02" />)
    const svg = container.querySelector('svg')
    const { d } = planShapes(PLAN)[1]

    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect([...svg.children].map((node) => node.getAttribute('class'))).toEqual(['drawing', 'u-veil', 'units'])
    expect(svg.querySelector('.u-veil')).toHaveAttribute('d', `M-1e4-1e4h3e4v3e4h-3e4z${d}`)
    expect(svg.querySelectorAll('.units path')).toHaveLength(1)
    expect(group(svg, '02').dataset.status).toBe('available')
    expect(group(svg, '02').querySelector('.u-shape')).toHaveAttribute('d', d)
  })

  // An apartment's own plan (Многофамилна's) is a drawing alone.
  it('draws a crop with no outlines unveiled, and names it as a picture where it has a name', () => {
    const { container } = render(<PlanSvg plan={{ ...PLAN, shapes: [] }} units={UNITS} mode="crop" focus="02" label="План на апартамент" />)
    const svg = container.querySelector('svg')
    expect(screen.getByRole('img', { name: 'План на апартамент' })).toBe(svg)
    expect(svg).not.toHaveAttribute('aria-hidden')
    expect(svg.querySelector('image.drawing')).not.toBeNull()
    expect(svg.querySelector('path')).toBeNull()
  })

  it('draws the mini plan’s 12 apartments by status, with no number and no drawing, hidden from assistive technology', () => {
    const { container } = render(<PlanSvg plan={PLAN} units={UNITS} mode="mini" />)
    const svg = container.querySelector('svg')

    expect(svg).toHaveClass('plan', 'plan--mini')
    expect(svg).not.toHaveClass('paper')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg.querySelectorAll('g.u .u-fill')).toHaveLength(12)
    expect(group(svg, '06').dataset.status).toBe('reserved')
    expect(svg.querySelector('text, image, [role]')).toBeNull()
    // Its outlines draw as its panel opens (planMotion.js).
    expect(group(svg, '01').querySelector('.u-shape')).toHaveAttribute('pathLength', '1')
  })

  // The viewBox is the union of the block's 12 units, padded 4 in mini.
  it('crops the mini plan to the block’s apartments, padded 4', () => {
    const { container } = render(<PlanSvg plan={PLAN} units={UNITS} mode="mini" />)
    const [x, y, w, h] = container.querySelector('svg').getAttribute('viewBox').split(' ').map(Number)
    const points = PLAN.shapes.flatMap((shape) => shape.polygons[0])
    expect(x).toBe(Math.min(...points.map(([px]) => px)) - 4)
    expect(y).toBe(Math.min(...points.map(([, py]) => py)) - 4)
    expect(x + w).toBe(Math.max(...points.map(([px]) => px)) + 4)
    expect(y + h).toBe(Math.max(...points.map(([, py]) => py)) + 4)
  })

  // A unit of the mini plan opens the stage on it (spec §7.3).
  it('hands a clicked unit to onUnit', () => {
    const onUnit = vi.fn()
    const { container } = render(<PlanSvg plan={PLAN} units={UNITS} mode="mini" onUnit={onUnit} />)

    fireEvent.click(group(container.querySelector('svg'), '02').querySelector('.u-hit'))
    expect(onUnit).toHaveBeenCalledTimes(1)
    expect(onUnit.mock.calls[0][0]).toMatchObject({ label: 'А 502', suffix: '02' })
  })
})
