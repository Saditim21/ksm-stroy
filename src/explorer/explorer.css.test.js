import { describe, expect, it } from 'vitest'
import { rulesFor, rulesOf, valueOf } from '../test/css'
import { PANEL_PLAN_1440 } from './planGeometry'

// src/explorer/explorer.css: the explorer's section, the facade, its rails,
// the edge panel, the plans and the phone sheet (spec §7.2–7.5, §7.9; extract
// §4.19–4.22, §4.25). jsdom applies no CSS, so these read the rules
// (src/test/css.js).

const CSS = 'src/explorer/explorer.css'
const rules = rulesOf(CSS)
const PHONE = '@media (max-width: 900px)'
const WIDE = '@media (min-width: 901px)'
const FINE = '@media (hover: hover) and (pointer: fine)'

// What the rules for `selector` inside exactly these at-rules declare,
// together, later over earlier.
function declaredFor(selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

const declaring = (prop) => rules.filter((rule) => rule.declarations.some((declaration) => declaration.prop === prop))

// Whether a rule for `selector` inside exactly these at-rules declares
// `prop: value !important`.
const important = (selector, atRules, prop, value) => rulesFor(rules, selector)
  .filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  .some((rule) => rule.declarations.some((declaration) => declaration.prop === prop && declaration.value === value && declaration.important))

describe('the facade’s layout (spec §7.2)', () => {
  // The 860 px floor: from 901 px the floors stay at least 24 px apart. Home's
  // compact mode, with a formula of its own, gave way to the floor picker
  // (client feedback 2026-12, B4).
  it('never sets the stage narrower than 860 px', () => {
    const formulas = declaring('--sw').filter((rule) => rule.atRules.length === 0)
    expect(formulas.map((rule) => rule.selector)).toEqual(['.fx'])
    for (const rule of formulas) expect(valueOf(rule, '--sw')).toMatch(/^max\(860px,/)
    expect(declaredFor('.fx')['--sw']).toBe('max(860px, min(calc((50cqw - var(--pw) - 18px) * 2.6087), calc((var(--screen-h) - 300px) * 2.6432), 1500px))')
    expect(rules.filter((rule) => rule.selector.includes('fx--compact'))).toEqual([])
    expect(declaredFor('.fx')).toMatchObject({
      '--pw': 'clamp(284px, 20cqw, 380px)',
      '--sh': 'calc(var(--sw) * 454 / 1200)',
      '--pitch': 'calc(var(--sw) * 33.5 / 1200)',
    })
  })

  // Container units never resolve against the element that declares the
  // container, so the root's sizes need a wrapper's.
  it('measures the root on a wrapper: the container is not the rule that sets the sizes', () => {
    const containers = declaring('container-type')
    // The floor view's side is one too, for its table (below).
    expect(containers.map((rule) => [rule.selector, valueOf(rule, 'container-type')])).toEqual([['.fx-wrap', 'inline-size'], ['.ps__side', 'inline-size']])
    for (const rule of containers) expect(valueOf(rule, '--sw')).toBeUndefined()
  })

  it('places the stage so x 605 is the page’s centre, the root its height plus 100 px', () => {
    expect(declaredFor('.fx').height).toBe('calc(var(--sh) + 100px)')
    expect(declaredFor('.fx__stage')).toMatchObject({ width: 'var(--sw)', height: 'var(--sh)', left: 'calc(50% - var(--sw) * .504167)', top: '52px' })
  })

  // Phones crop one block with CSS (spec §7.2): the stage keeps the crop's
  // aspect, and the root's data-block moves the grid under it.
  it('crops one block on a phone, by the root’s data-block', () => {
    expect(declaredFor('.fx__stage', [PHONE])['aspect-ratio']).toBe('628 / 388')
    expect(declaredFor('.fx', [PHONE])).toMatchObject({ '--vby': '132', '--vbw': '628', '--vbh': '388' })
    expect(declaredFor('.fx[data-block="Б"]', [PHONE])['--vbx']).toBe('572')
    expect(declaredFor('.fx[data-block="А"] .fx__rail--b', [PHONE]).display).toBe('none')
    expect(declaredFor('.fx[data-block="Б"] .fx__rail--a', [PHONE]).display).toBe('none')
    expect(declaredFor('.fx')).toMatchObject({ '--vbx': '0', '--vby': '112', '--vbw': '1200', '--vbh': '454' })
    expect(declaredFor('.fx', [PHONE])['--pitch']).toBe('calc((100cqw - 2 * var(--gut)) * 33.5 / 628)')
  })
})

describe('the rails (spec §7.2)', () => {
  // Golden Residence's, the stylesheet's defaults: just outside each block's
  // outer edge, at grid x 71 and 1129, over the picture and its drawing on
  // the building map's whole grid, 1200 × 599.
  it('stands each block’s rail at grid x 71 and 1129, on the 1200 × 599 grid', () => {
    expect(declaredFor('.fx__rail--a').left).toBe('calc((71 - var(--vbx)) / var(--vbw) * 100%)')
    expect(declaredFor('.fx__rail--b').left).toBe('calc((1129 - var(--vbx)) / var(--vbw) * 100%)')
    expect(declaredFor('.fx__frame')).toMatchObject({ width: 'calc(1200 / var(--vbw) * 100%)', height: 'calc(599 / var(--vbh) * 100%)' })
  })

  it('sets each row min(30px, var(--pitch)) tall, centred on its floor, so no two overlap', () => {
    expect(declaredFor('.fx__cnt')).toMatchObject({ height: 'min(30px, var(--pitch))', 'margin-top': 'calc(min(30px, var(--pitch)) / -2)' })
  })

  it('sets the count by the pitch on a desktop, 24 to 28 px, and 24 px on a phone', () => {
    expect(declaredFor('.fx__cnt .n')['font-size']).toBe('clamp(24px, calc(var(--pitch) * .93), 28px)')
    expect(declaredFor('.fx__cnt .n', [PHONE])['font-size']).toBe('24px')
  })

  // A zero count dims to 3.36:1 on onyx (src/styles/tokens.test.js), a hot
  // one turns brass-l and the others fade back.
  it('dims a zero, lights the hot count and fades the others', () => {
    expect(declaredFor('.fx__cnt.is-zero .n').color).toBe('color-mix(in srgb, var(--stone) 65%, transparent)')
    expect(declaredFor('.fx__cnt.is-hot .n').color).toBe('var(--brass-l)')
    expect(declaredFor('.fx.is-hot .fx__cnt:not(.is-hot) > span').opacity).toBe('.32')
  })

  // Below 1000 px the floor numbers hide, so the counts stay on screen.
  it('hides the floor numbers below 1000 px', () => {
    expect(declaredFor('.fx__cnt .f', ['@media (max-width: 999px)']).display).toBe('none')
  })

  it('marks each floor with its colour’s 10 × 10 glyph', () => {
    expect(declaredFor('.fx__cnt .g')).toMatchObject({ width: '10px', height: '10px' })
  })
})

describe('the edge panel and the sheet (spec §7.3, §7.5)', () => {
  it('sets the panel var(--pw) wide, 470 px tall at least, over the block’s edge', () => {
    expect(declaredFor('.fxp')).toMatchObject({ width: 'var(--pw)', 'min-height': '470px', background: 'color-mix(in srgb, var(--umber) 97%, transparent)', visibility: 'hidden' })
    expect(declaredFor('.fxp[data-open]').visibility).toBe('visible')
    expect(declaredFor('.fxp--a')['border-right']).toBe('1px solid var(--brass)')
    expect(declaredFor('.fxp--b')['border-left']).toBe('1px solid var(--brass)')
    expect(important('.fxp', [PHONE], 'display', 'none')).toBe(true)
  })

  it('sets the sheet at z 45, never from 901 px', () => {
    expect(declaredFor('.sheet', [PHONE])).toMatchObject({ position: 'fixed', 'z-index': '45', background: 'var(--umber)', 'border-top': '1px solid var(--brass)', 'box-shadow': '0 -24px 60px rgba(0, 0, 0, .55)' })
    expect(important('.sheet', [WIDE], 'display', 'none')).toBe(true)
    expect(declaredFor('.sheet__plan', [PHONE]).height).toBe('150px')
  })

  it('says „Разпродаден етаж“ in the sold colour, in the 28 px italic', () => {
    expect(declaredFor('.fxp__soldout')).toMatchObject({ 'font-style': 'italic', 'font-size': '28px', color: 'var(--status-sold-ink)' })
  })
})

// Ruling C7.3, spec §3.3: figures are tabular in the rails and the stepper.
// The `font` shorthand on the stepper's floor resets them, so they come after.
it('sets the rails’ counts and the stepper’s floor in tabular figures', () => {
  expect(declaredFor('.fx__cnt .n')['font-variant-numeric']).toMatch(/tabular-nums/)
  const [floor] = rulesFor(rules, '.step output b')
  const props = floor.declarations.map(({ prop }) => prop)
  expect(props.lastIndexOf('font-variant-numeric')).toBeGreaterThan(props.lastIndexOf('font'))
  expect(valueOf(floor, 'font-variant-numeric')).toMatch(/tabular-nums/)
})

describe('the plan stage and the unit panel (spec §2.2, §7.4, §7.6, §7.7)', () => {
  // Spec §2.2's layers, over the header (40) and the sheet (45), under the
  // menu (60).
  it('stacks the stage at 50, the morph’s plan at 51 and the unit panel at 52, fixed over the screen', () => {
    expect(declaredFor('.ps')).toMatchObject({ position: 'fixed', inset: '0', 'z-index': '50', background: 'var(--onyx)' })
    expect(declaredFor('.ps__ghost')).toMatchObject({ position: 'fixed', 'z-index': '51', 'pointer-events': 'none', 'transform-origin': '0 0' })
    expect(declaredFor('.up')).toMatchObject({ position: 'fixed', inset: '0', 'z-index': '52', background: 'rgba(40, 34, 26, .38)' })
  })

  // Spec §7.10 with §1.9, §14.1: on a deep link's landing the header keeps
  // its EU row in view (src/styles/shell.css), and the dialogs leave the row
  // its 36 px, for as long as ExplorerContext.jsx holds data-eu-hold.
  it('leaves the EU row its 36 px on a deep link’s landing', () => {
    expect(declaredFor(':root[data-eu-hold] .ps').top).toBe('var(--eu-h)')
    expect(declaredFor(':root[data-eu-hold] .up').top).toBe('var(--eu-h)')
  })

  // Ruling F9: a row takes the ground's ring, 2 px inside itself, so the
  // scrolling column never clips it.
  it('rings a focused row inside itself, in the ground’s colour', () => {
    expect(declaredFor('.utable tr.row:focus-visible')).toEqual({ 'outline-offset': '-2px' })
  })

  // Client feedback §5.4: what lies over a sheet leaves its printed numbers
  // readable. The outlines are PlanSvg.test.jsx's.
  it('tints free .13, reserved .16, sold .09, a little more under hover or focus', () => {
    const tintOf = (status) => declaredFor(`.plan [data-status="${status}"]`)['--tint']
    expect(['available', 'reserved', 'sold', 'blocked', 'unknown'].map(tintOf)).toEqual(['.13', '.16', '.09', '.1', '0'])
    expect(declaredFor('.plan .u-fill')).toMatchObject({ fill: 'var(--st)', 'fill-opacity': 'calc(var(--tint) + var(--lift, 0))' })
    expect(declaredFor('.plan .u[data-hot]')).toEqual({ '--lift': '.08' })
  })

  // An unknown status's grey is the blocked one's, dashed as its glyph is.
  it('draws the apartment pointed at or focused at 5 px, the keyboard’s cased in ink, and a blocked one dashed', () => {
    expect(declaredFor('.plan .u-lit')).toMatchObject({ stroke: 'var(--st)', 'stroke-width': '5px', 'vector-effect': 'non-scaling-stroke', 'pointer-events': 'none' })
    expect(declaredFor('.plan .u-hit:focus-visible')).toMatchObject({ stroke: 'var(--ivory)', 'stroke-width': '9px', 'outline-color': 'transparent' })
    expect(declaredFor('.plan [data-status="unknown"]')['--st']).toBe('var(--status-blocked)')
    for (const status of ['blocked', 'unknown']) expect(declaredFor(`.plan [data-status="${status}"] .u-shape`), status).toEqual({ 'stroke-dasharray': '6 5' })
  })

  // Task 3's pairs, each 4.5:1 (tokens.test.js).
  it('sets each number in white on its status’s colour, the free one’s darker, and in ink on the yellow', () => {
    expect(declaredFor('.plan .u-badge rect').fill).toBe('var(--st)')
    expect(declaredFor('.plan .u-badge[data-status="available"] rect').fill).toBe('var(--status-free-ink)')
    expect(declaredFor('.plan .u-badge text')).toMatchObject({ fill: '#fff', font: '600 14px/1 var(--sans)' })
    expect(declaredFor('.plan .u-badge[data-status="reserved"] text').fill).toBe('var(--ivory)')
  })

  // The line art is Многофамилна's block Б's, in black by its plan's filter
  // (PlanSvg.jsx): one here would replace that. The stage's opening reads
  // --drawing (PlanStage.jsx).
  it('draws the sheet at full opacity, and line art at .55', () => {
    expect(declaredFor('.plan .drawing').opacity).toBe('0')
    expect(declaredFor('.plan .drawing[data-loaded]').opacity).toBe('var(--drawing, 1)')
    expect(declaredFor('.plan--line')).toEqual({ '--drawing': '.55' })
    expect(declaredFor('.plan .drawing').filter).toBeUndefined()
    expect(rulesFor(rules, '.plan--line .drawing')).toEqual([])
  })

  // Spec §11, WCAG 1.4.10 and 1.4.12: down to 320 px, and with a reader's
  // text spacing, the stage and the sheet stay within the screen, their
  // controls whole. An `auto` column takes its content's widest line: the
  // table's nowrap cells, the sheet's action row. Columns of minmax(0, 1fr)
  // take the screen's width instead; the stage's bar and its switches wrap
  // rather than run past it, and the ×'s 44 px never shrink.
  it('keeps the stage and the sheet within the screen, their columns no wider than it', () => {
    expect(declaredFor('.ps')['grid-template-columns']).toBe('minmax(0, 1fr)')
    for (const selector of ['.ps__bar', '.ps__ctl']) expect(declaredFor(selector), selector).toMatchObject({ display: 'flex', 'flex-wrap': 'wrap' })
    expect(declaredFor('.sheet', [PHONE])['grid-template-columns']).toBe('minmax(0, 1fr)')
    expect(declaredFor('.sheet__act', [PHONE])['grid-template-columns']).toBe('minmax(0, 1fr) auto')
    expect(declaredFor('.sheet__x', [PHONE]).flex).toBe('none')
  })

  // Under 360 px the sheet's „Отворете плана“ takes its label on two lines
  // beside the stepper.
  it('sets the sheet’s button closer on a small phone', () => {
    expect(declaredFor('.sheet__open', ['@media (max-width: 359px)'])).toEqual({ 'padding-inline': '12px' })
  })
})

// Client feedback §5.4: the floor view, for readers who are often older.
describe('the floor view', () => {
  const ofView = rules.filter((rule) => rule.selectors.some((selector) => /\.ps(?!__ghost)(__|[\s>]|$)/.test(selector)))

  // A laptop's side column has room for the table's four columns and a
  // classic scrollbar (Windows); a smaller window's gives the sheet more of
  // the width, and its switches a row of their own.
  const SMALLER = '@media (min-width: 901px) and (max-width: 1239px)'
  it('splits into the sheet and a side column of 500 px, 372 px up to 1239 px; with no drawing the side spans the width', () => {
    expect(declaredFor('.ps__body')['grid-template-columns']).toBe('minmax(0, 1fr) 500px')
    expect(declaredFor('.ps__body', [SMALLER])['grid-template-columns']).toBe('minmax(0, 1fr) 372px')
    expect(declaredFor('.ps__ctl', [SMALLER])['flex-basis']).toBe('100%')
    expect(declaredFor('.ps__body--bare')['grid-template']).toBe('auto minmax(0, 1fr) / minmax(0, 1fr)')
  })

  // Client feedback 2026-12 (B5): on a phone the line under the plan says
  // how an apartment opens, in the plan's ink, and the foot no longer does;
  // from 901 px the foot alone says it, beside the plan.
  it('says how an apartment opens under the plan on a phone, and in the foot from 901 px', () => {
    expect(declaredFor('.ps__tap')).toEqual({ display: 'none' })
    expect(declaredFor('.ps__tap', [PHONE])).toMatchObject({ display: 'block', color: 'var(--ivory)', 'font-size': '16px' })
    expect(declaredFor('.ps__how', [PHONE])).toEqual({ display: 'none' })
    expect(declaredFor('.ps__foot--how', [PHONE])).toEqual({ display: 'none' })
  })

  // The paper every Golden Residence sheet is drawn on: around it, another
  // tone would show the sheet's edge.
  it('lies the sheet on its own paper’s tone, as the apartment view does', () => {
    for (const selector of ['.ps__plan', '.up__sheet']) expect(declaredFor(selector).background, selector).toBe('#F5F4ED')
    expect(rules.filter((rule) => rule.selector.includes('.ground'))).toEqual([])
  })

  // From 701 px up every sheet has the room for a row under its lowest
  // apartment. In a shorter window a row would lie over some (fix round 1).
  it('sets the zoom in one row, and in a short window in a column beside the sheet, „Целият план“ in words', () => {
    expect(declaredFor('.ps__zoom')).toMatchObject({ position: 'absolute', display: 'flex' })
    expect(declaredFor('.ps__zoom', [PHONE]).position).toBe('static')
    const LOW = ['@media (min-width: 901px) and (max-height: 700px)']
    const column = declaredFor('.ps__zoom', LOW)
    expect(column).toMatchObject({ inset: '0 0 auto auto', 'flex-direction': 'column', width: '68px', 'min-height': '100%' })
    expect(declaredFor('.ps__sheet > svg', LOW)).toEqual({ width: `calc(100% - ${column.width})` })
    // Three of 44 px fit a large phone on its side; on a lower one the column
    // is longer than the sheet, with its own ground over the note's line.
    expect(declaredFor('.ps__zoom button', LOW)).toMatchObject({ flex: '1 0 44px', 'max-height': '52px' })
    expect(declaredFor('.ps__zoom button:last-child', LOW)['font-size']).toBe('14px')
    expect(rules.filter((rule) => rule.selectors.includes('.ps__zoom span'))).toEqual([])
  })

  it('keeps a step with nothing to do readable', () => {
    expect(declaredFor('.ps__zoom [aria-disabled="true"]').color).toBe('color-mix(in srgb, var(--ivory) 50%, transparent)')
  })

  // --brass is 4.30:1 on the page's ground, where a phone's title lies.
  it('sets a phone’s title in the darker gold', () => {
    expect(declaredFor('.ps__title em').color).toBe('var(--brass)')
    expect(declaredFor('.ps__title em', [PHONE]).color).toBe('var(--brass-l)')
  })

  // What holds a plan clips it (extract §8.3.4): the plan's own box does.
  it('clips the sheet to its area', () => {
    expect(declaredFor('.ps__sheet > svg')).toMatchObject({ width: '100%', overflow: 'hidden' })
  })

  it('sets nothing under 14 px', () => {
    const sizes = ofView.flatMap(({ selector, declarations }) => declarations
      .filter(({ prop }) => prop === 'font-size' || prop === 'font')
      .map(({ value }) => [selector, Number(/(\d+(?:\.\d+)?)px/.exec(value)?.[1])]))
    expect(sizes.length).toBeGreaterThan(8)
    for (const [selector, size] of sizes) expect(size, selector).toBeGreaterThanOrEqual(14)
    // What it takes from elsewhere at 12 or 13 px.
    for (const selector of ['.ps__legend .st', '.ps .utable', '.ps .utable th']) expect(declaredFor(selector)['font-size'], selector).toBeDefined()
  })

  // The table's scroll would leave a short screen few rows of its own.
  it('scrolls the key, the counts and the table together, the foot pinned under them', () => {
    expect(declaredFor('.ps__side')).toMatchObject({ display: 'flex', 'flex-direction': 'column', 'min-height': '0' })
    expect(declaredFor('.ps__scroll')).toMatchObject({ flex: '1', 'min-height': '0', overflow: 'auto', 'overscroll-behavior': 'contain' })
    expect(declaredFor('.ps__foot').flex).toBe('none')
  })

  // A laptop zoomed in, or a large phone on its side: pinned, the foot would
  // leave the table no room.
  it('scrolls the foot with them on a short screen', () => {
    const SHORT = ['@media (min-width: 901px) and (max-height: 560px)']
    expect(declaredFor('.ps__side', SHORT)).toMatchObject({ display: 'block', overflow: 'auto', 'overscroll-behavior': 'contain' })
    expect(declaredFor('.ps__scroll', SHORT)).toEqual({ overflow: 'visible' })
  })

  // Fix round 1. A sticky head stops below its scroller's padding, and rows
  // showed over it; a collapsed border is the table's, and scrolled away.
  it('sticks the table’s head to the very top, with its rule', () => {
    expect(declaredFor('.ps__scroll').padding).toBe('0 20px')
    expect(declaredFor('.ps__legend')['margin-top']).toBe('18px')
    expect(declaredFor('.ps .utable th')).toMatchObject({ 'border-bottom': '0', 'box-shadow': 'inset 0 -1.5px var(--ivory)' })
  })

  // Fix round 1, WCAG 2.4.11. The head is 66 px where „Обща площ“ takes two
  // lines, and 47 px on a phone, under the 54 px of „Към сградата“.
  it('stops what the keyboard reaches below the head', () => {
    const room = (...of) => Number.parseFloat(declaredFor(...of)['scroll-padding-top'])
    expect(room('.ps__scroll')).toBeGreaterThanOrEqual(66)
    expect(room('.ps__side', ['@media (min-width: 901px) and (max-height: 560px)'])).toBeGreaterThanOrEqual(66)
    expect(room('.ps', [PHONE])).toBeGreaterThanOrEqual(54 + 47)
    // A small phone's table shows no head.
    expect(room('.ps', ['@media (max-width: 560px)'])).toBe(62)
  })

  it('scrolls as one on a phone, under „Към сградата“, and its floors sideways', () => {
    expect(declaredFor('.ps', [PHONE])).toMatchObject({ display: 'block', overflow: 'hidden auto', 'overscroll-behavior': 'contain' })
    expect(declaredFor('.ps__bar', [PHONE])).toEqual({ display: 'contents' })
    expect(declaredFor('.ps__close', [PHONE])).toMatchObject({ position: 'sticky', top: '0', width: '100%' })
    expect(declaredFor('.ps__scroll', [PHONE]).overflow).toBe('visible')
    expect(declaredFor('.ps__floors', [PHONE])['overflow-x']).toBe('auto')
    // An end with more floors past it fades: cut clean, it would look like
    // the last of them.
    for (const [more, side] of [['after', 'left'], ['before', 'right']]) {
      expect(declaredFor(`.ps__floors[data-more="${more}"]`, [PHONE])['mask-image'], more).toBe(`linear-gradient(to ${side}, transparent, #000 28px)`)
    }
    expect(declaredFor('.ps__floors[data-more="before after"]', [PHONE])['mask-image']).toBe('linear-gradient(to right, transparent, #000 28px calc(100% - 28px), transparent)')
    // The table's head stops under it.
    expect(declaredFor('.ps .utable th', [PHONE]).top).toBe(declaredFor('.ps__close', [PHONE])['min-height'])
  })

  // One finger pans a zoomed sheet: there has to be a place left to scroll
  // the view by, on a phone on its side too.
  it('leaves a phone’s sheet at most .7 of the screen', () => {
    expect(declaredFor('.ps__sheet > svg', [PHONE])).toMatchObject({ 'aspect-ratio': 'var(--sheet)', 'max-height': 'calc(var(--screen-h) * .7)' })
  })

  // Four columns at 14 px or more are wider than a small phone, and than the
  // 372 px side. The attic's side is as wide as the window, and keeps them
  // there (fix round 1): its container leaves it out.
  it('lays a narrow table’s rows in two lines, the area with its word', () => {
    const SMALL = ['@media (max-width: 560px), (min-width: 901px) and (max-width: 1239px)', '@container (max-width: 560px)']
    expect(declaredFor('.ps .utable tr.row', SMALL)).toMatchObject({ display: 'grid', 'grid-template-columns': 'minmax(0, 1fr) auto' })
    expect(declaredFor('.ps .utable .cst', SMALL)['grid-area']).toBe('1 / 2')
    expect(declaredFor('.ps .utable .car::before', SMALL).content).toBe("'Обща площ '")
  })
})

// Client feedback §5.5: one apartment, for readers who are often older.
describe('the apartment view', () => {
  const ofView = [...rules, ...rulesOf('src/explorer/projects/mn.plans.css')].filter((rule) => rule.selectors.some((selector) => /\.up(__|[\s>]|$)/.test(selector)))
  // A length in px, its % of `whole`.
  const px = (value, whole) => Function('min', 'max', `return ${value.replace(/clamp\((.*?), (.*), (.*?)\)/, 'max($1, min($2, $3))').replaceAll('calc', '').replaceAll('px', '').replace(/([\d.]+)%/g, `$1 / 100 * ${whole}`)}`)(Math.min, Math.max)

  // The 12 px digits rest on this size (geometry.test.js).
  it('gives the plan at least 776 × 812 px at 1440 × 900, the box 15 px clear of the screen', () => {
    const { width, height, border, 'grid-template-columns': columns } = declaredFor('.up__box')
    expect(border).toBe('1px solid var(--hair)')
    const inside = { w: px(width, 1440) - 2, h: px(height, 900) - 2 }
    expect(inside).toEqual({ w: 1318, h: 868 })
    expect(inside.w - px(columns.replace('minmax(0, 1fr) ', ''), inside.w)).toBeGreaterThanOrEqual(PANEL_PLAN_1440.w)
    expect(inside.h - px(declaredFor('.up__bar')['min-height'])).toBeGreaterThanOrEqual(PANEL_PLAN_1440.h)
    expect(px(width, 2560)).toBe(1320)
  })

  // A tall apartment fills the plan's height, and a wide one its width.
  it('lays nothing over the plan: the caption and the zoom share a bar under it', () => {
    const over = ofView.filter((rule) => valueOf(rule, 'position') === 'absolute').flatMap((rule) => rule.selectors)
    expect(over.filter((selector) => /cap|zoom|bar|views/.test(selector) && selector.includes('.up'))).toEqual([])
    expect(declaredFor('.up__bar')).toMatchObject({ display: 'flex', 'align-items': 'center', 'border-top': '1px solid var(--hair)' })
  })

  it('veils the sheet around the apartment, and outlines it at 4 px', () => {
    expect(declaredFor('.plan .u-veil')).toEqual({ fill: 'var(--onyx)', 'fill-opacity': '.72', 'fill-rule': 'evenodd' })
    expect(declaredFor('.plan--crop .u-shape')).toEqual({ 'stroke-width': '4px' })
  })

  // A sticky child stops at its scroller's padding: there is none under it.
  it('keeps the inquiry in view wherever the facts scroll, on a phone from the first frame', () => {
    expect(declaredFor('.up__ask')).toMatchObject({ position: 'sticky', bottom: '0', background: 'var(--card)' })
    expect(declaredFor('.up__r')).toMatchObject({ overflow: 'auto', 'overscroll-behavior': 'contain' })
    expect(declaredFor('.up__r').padding).toMatch(/ 0$/)
    expect(declaredFor('.up__r', [PHONE])).toEqual({ display: 'contents' })
  })

  it('fills a phone’s screen and scrolls there as one, under „Затворете“', () => {
    expect(declaredFor('.up__box', [PHONE])).toMatchObject({ display: 'block', width: '100%', height: '100%', overflow: 'hidden auto', 'overscroll-behavior': 'contain', border: '0' })
    expect(declaredFor('.up__close', [PHONE])).toMatchObject({ position: 'sticky', top: '0', width: '100%', 'min-height': '54px' })
    // What the keyboard reaches stops clear of both bars (WCAG 2.4.11), the
    // lower one taller by what a phone keeps free at its foot.
    const [, top, bottom] = /^(\d+)px 0 calc\((\d+)px \+ env\(safe-area-inset-bottom\)\)$/.exec(declaredFor('.up__box', [PHONE])['scroll-padding']).map(Number)
    expect(top).toBeGreaterThanOrEqual(54)
    expect(bottom).toBeGreaterThanOrEqual(58 + 2 * 12)
  })

  // Beside the facts the bar's height sets the plan's, and the plan's whether
  // there is a zoom: the bar is as tall without its row, or the way to an
  // apartment would decide. From 1280 px on they lie side by side, and the
  // bar's 56 px take the caption's two lines; in a narrower window it would
  // have three. A phone's plan has a height of its own.
  it('keeps the bar as tall with the zoom’s row as without it, where the two lie one over the other', () => {
    const { 'min-height': least, gap, 'padding-block': padding } = declaredFor('.up__bar', ['@media (max-width: 1279px)'])
    const line = Number(declaredFor('.up__cap')['line-height']) * px(declaredFor('.up__cap')['font-size'])
    const row = px(declaredFor('.up__zoom button').height) + 2 * 1.5
    expect(px(least)).toBeGreaterThanOrEqual(1 + 2 * px(padding) + row + px(gap) + 2 * line)
    expect(declaredFor('.up__bar', [PHONE])['min-height']).toBe('56px')
  })

  // The frame measures the sheet, and the zoom the svg in it.
  it('gives the plan’s sheet no border, which would part the two', () => {
    const borders = ofView.filter((rule) => rule.selectors.some((selector) => /\.up__(sheet|own)$/.test(selector))).flatMap((rule) => rule.declarations).filter(({ prop }) => prop.startsWith('border'))
    expect(borders).toEqual([])
  })

  // `auto`: the ratio is that of what is within the padding. Safari gets a
  // content-box sheet wrong, taking its padding off the width twice, and drew
  // the plans up to 33 px shorter than Chrome.
  it('gives a phone’s plan the apartment’s own shape, 12 px in from the screen’s sides', () => {
    const sheet = declaredFor('.up__sheet', [PHONE])
    expect(sheet).toMatchObject({ width: '100%', padding: '12px', 'aspect-ratio': 'auto var(--unit)' })
    expect(sheet).not.toHaveProperty('box-sizing')
    // At once, too: without motion every change takes 1 ms (index.css), and a
    // step would measure the last apartment's shape.
    expect(sheet.transition).toBe('none')
  })

  it('sets nothing under 14 px, and every control at least 44 px high', () => {
    const sizes = ofView.flatMap(({ selector, declarations }) => declarations
      .filter(({ prop }) => prop === 'font-size' || prop === 'font')
      .map(({ value }) => [selector, Number(/(\d+(?:\.\d+)?)px/.exec(value)?.[1])]))
    expect(sizes.length).toBeGreaterThan(8)
    for (const [selector, size] of sizes) expect(size, selector).toBeGreaterThanOrEqual(14)
    const heights = ofView.filter((rule) => /button|__close|\.btn/.test(rule.selector)).flatMap(({ selector, declarations }) => declarations
      .filter(({ prop, value }) => /^(min-)?height$/.test(prop) && value !== 'auto')
      .map(({ value }) => [selector, Number.parseFloat(value)]))
    expect(heights.length).toBeGreaterThan(3)
    for (const [selector, height] of heights) expect(height, selector).toBeGreaterThanOrEqual(44)
  })

  // FR11: where a classic scrollbar (Windows) keeps its gutter, the strip
  // takes the colour beside it (UnitPanel.jsx): the scrim's over the page, or
  // the view's own where it fills the screen.
  it('colours the scrollbar’s strip as what lies beside it', () => {
    const [r, g, b, alpha] = declaredFor('.up').background.match(/[\d.]+/g).map(Number)
    const scrim = [r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('').toUpperCase()
    expect(declaredFor(':root')['--up-strip']).toBe(`color-mix(in srgb, #${scrim} ${alpha * 100}%, var(--onyx))`)
    expect(declaredFor(':root', [PHONE])['--up-strip']).toBe(declaredFor('.up__box').background)
  })
})

// Client feedback 2026-12, Task 12: every row says its statuses in words, and
// the key would push the first one off a phone's screen (smoke measures it).
it('leaves the key to the statuses out on a phone, and starts the section higher', () => {
  const SMALL = ['@media (max-width: 640px)']
  expect(declaredFor('.explorer__head .legend', SMALL).display).toBe('none')
  expect(Number.parseFloat(declaredFor('.explorer', SMALL)['padding-top'])).toBeLessThan(36)
})

describe('„По етажи“ and „Всички апартаменти“ (spec §7.8; extract §4.19)', () => {
  it('sets the tabs in the serif, stone, the selected one ivory, 34 px apart', () => {
    expect(declaredFor('.toggle')).toMatchObject({ display: 'grid', 'grid-template-columns': 'auto auto', 'column-gap': '34px' })
    // 46 px tall at this size, a touch target (44 px at least at every
    // width: below).
    expect(declaredFor('.toggle button')).toMatchObject({ padding: '8px 0 12px', font: '500 26px/1 var(--serif)', color: 'var(--stone)' })
    expect(declaredFor('.toggle button[aria-selected="true"]').color).toBe('var(--ivory)')
    expect(declaredFor('.toggle button:hover', [FINE]).color).toBe('var(--ivory)')
  })

  // The underline lies in the selected tab's column by CSS alone, so the
  // prerendered HTML shows it in place; Flip moves it on a switch
  // (ExplorerSection.jsx).
  it('lays the 1 px brass-l underline under the selected tab, by the tablist’s data-view', () => {
    expect(declaredFor('.toggle__bar')).toMatchObject({ 'grid-row': '1', 'grid-column': '1', 'align-self': 'end', height: '1px', background: 'var(--brass-l)' })
    expect(declaredFor('.toggle[data-view="list"] .toggle__bar')['grid-column']).toBe('2')
    // Both tabs placed by hand: an auto-placed first tab would go past the
    // cells the underline and the second tab hold, into a third column.
    expect(declaredFor('.toggle [role="tab"]:nth-of-type(1)')['grid-column']).toBe('1')
    expect(declaredFor('.toggle [role="tab"]:nth-of-type(2)')['grid-column']).toBe('2')
  })

  // Client feedback 2026-12, Task 12: one row of controls on a desktop. The
  // views are positioned, so the tabs need a layer over them to be clicked.
  it('floats the tabs over the views at the end of the block tabs’ row from 1000 px, the list starting under them', () => {
    const DESKTOP = ['@media (min-width: 1000px)']
    expect(declaredFor('.toggle', DESKTOP)).toMatchObject({ position: 'relative', 'z-index': '1', float: 'right' })
    expect(declaredFor('.views .lv', DESKTOP).clear).toBe('both')
    expect(declaredFor('.views').position).toBe('relative')
  })

  // Client feedback 2026-12 (B5): „Всички апартаменти“ is longer than the
  // name it took over, so on a phone the tabs take a smaller step, both on
  // one line (from 360 px; smoke and the screens measure them). Spec §11,
  // WCAG 1.4.12: under 360 px a smaller one still, so that with a reader's
  // text spacing neither they nor the lead's line ends run past the
  // section's clip, as the opening's names take (ruling C4.1). From 430 px
  // the extract's size.
  it('sets the tabs smaller and closer on a phone, smaller still under 360 px', () => {
    const PHONE_TABS = '@media (max-width: 429px)'
    const NARROW = '@media (max-width: 359px)'
    expect(declaredFor('.toggle button')).toMatchObject({ font: '500 26px/1 var(--serif)' })
    expect(declaredFor('.toggle', [PHONE_TABS])).toEqual({ 'column-gap': '24px' })
    expect(declaredFor('.toggle button', [PHONE_TABS])).toEqual({ 'font-size': '22px' })
    expect(declaredFor('.toggle', [NARROW])).toEqual({ 'column-gap': '18px' })
    expect(declaredFor('.toggle button', [NARROW])).toEqual({ 'font-size': '19px' })
  })

  // A touch target at every width (B5 fix round 1: the phone steps' smaller
  // type left a tab 42 px tall up to 429 px, 39 px under 360 px): a tab's
  // height, from every rule of `.toggle button` whose width conditions hold,
  // in source order, is its padding and its line, or its min-height, if more.
  it('keeps each tab at least 44 px tall at every width', () => {
    const px = (value) => Number.parseFloat(value)
    const tabHeight = (width) => {
      const holds = (atRule) => {
        const max = /max-width:\s*(\d+)px/.exec(atRule)
        const min = /min-width:\s*(\d+)px/.exec(atRule)
        return (!max || width <= Number(max[1])) && (!min || width >= Number(min[1]))
      }
      const tab = { top: 0, bottom: 0, size: null, line: null, min: 0 }
      for (const rule of rulesFor(rules, '.toggle button').filter((each) => each.atRules.every(holds))) {
        for (const { prop, value } of rule.declarations) {
          if (prop === 'font') {
            const [, size, line] = /(\d+(?:\.\d+)?)px\/(\d+(?:\.\d+)?)\s/.exec(value)
            Object.assign(tab, { size: px(size), line: px(line) })
          }
          if (prop === 'font-size') tab.size = px(value)
          if (prop === 'line-height') tab.line = px(value)
          if (prop === 'padding') {
            const sides = value.split(/\s+/).map(px)
            Object.assign(tab, { top: sides[0], bottom: sides[sides.length === 4 || sides.length === 3 ? 2 : 0] })
          }
          if (prop === 'padding-top') tab.top = px(value)
          if (prop === 'padding-bottom') tab.bottom = px(value)
          if (prop === 'min-height') tab.min = px(value)
        }
      }
      return Math.max(tab.min, tab.top + tab.size * tab.line + tab.bottom)
    }
    for (const width of [320, 340, 359, 360, 375, 390, 414, 429, 430, 809, 900, 1000, 1440]) {
      expect(tabHeight(width), `a tab at ${width} px`).toBeGreaterThanOrEqual(44)
    }
  })
})

// Client feedback 2026-12, Task 12b: the list in an older reader's sizes, its
// table the floor view's. Smoke measures it in Chrome.
describe('the list (spec §7.8; extract §4.26)', () => {
  // Up to where the six columns fit, with a reader's text spacing beside two
  // classic scrollbars.
  const TWO_LINES = '@media (max-width: 809px)'
  const ofList = rules.filter((rule) => rule.selectors.some((selector) => /\.(lv|pills|utable)(?![a-z-])/.test(selector) && !selector.includes('.ps')))
  const px = (value) => Number.parseFloat(value)

  // The concept's diptych.css:723-725: up to 1100 px the meta follows the
  // filters, on the left, or starts a line of its own.
  it('sets the filters in a ruled bar, the meta at its end, and after the filters up to 1100 px', () => {
    expect(declaredFor('.lv').padding).toBe('0 var(--gut)')
    expect(declaredFor('.lv__bar')).toMatchObject({ display: 'flex', 'flex-wrap': 'wrap', 'border-top': '1px solid var(--hair-2)', 'border-bottom': '1px solid var(--hair-2)' })
    expect(declaredFor('.lv__meta')).toMatchObject({ 'margin-left': 'auto', 'align-self': 'flex-end', 'text-align': 'right' })
    expect(declaredFor('.lv__meta', ['@media (max-width: 1100px)'])).toMatchObject({ 'margin-left': '0', 'text-align': 'left' })
    expect(declaredFor('.lv__meta b')).toMatchObject({ font: '600 30px/1 var(--serif)', color: 'var(--ivory)' })
  })

  it('sets nothing under 14 px, the words around the table 15 px or more, the controls and the table 16 or more', () => {
    const sizes = ofList.flatMap(({ selector, declarations }) => declarations
      .filter(({ prop, value }) => (prop === 'font-size' || prop === 'font') && value !== 'inherit')
      .map(({ value }) => [selector, Number(/(\d+(?:\.\d+)?)px/.exec(value)?.[1])]))
    expect(sizes.length).toBeGreaterThan(8)
    for (const [selector, size] of sizes) expect(size, selector).toBeGreaterThanOrEqual(14)
    for (const selector of ['.lv__f > span', '.lv__f > label', '.lv__meta', '.lv__note']) expect(px(declaredFor(selector)['font-size']), selector).toBeGreaterThanOrEqual(15)
    // Under 16 px an iPhone zooms the page to the select that takes the focus.
    for (const selector of ['.pills button', '.lv__sel', '.lv .utable']) expect(px(declaredFor(selector)['font-size']), selector).toBeGreaterThanOrEqual(16)
  })

  it('makes every pill, select and sort button at least 44 px each way', () => {
    const controls = ['.pills button', '.lv__sel', '.lv .utable th button']
    for (const selector of controls) {
      for (const side of ['min-height', 'min-width']) expect(px(declaredFor(selector)[side]), `${selector} { ${side} }`).toBeGreaterThanOrEqual(44)
    }
    // And no other rule makes one smaller.
    const limits = ofList.filter((rule) => /(button|__sel)(\[[^\]]*\])*$/.test(rule.selector)).flatMap(({ selector, declarations }) => declarations
      .filter(({ prop }) => /^(m..-)?(height|width)$/.test(prop))
      .map(({ value }) => [selector, value]))
    for (const [selector, value] of limits) expect(value === '100%' ? 44 : px(value), selector).toBeGreaterThanOrEqual(44)
  })

  // Spec §2.1: a control's border is hair-ctl, where the concept's hair gave
  // 1.6:1. The hover leaves a pressed pill alone: it comes later in the file
  // than the pressed rule, with the same weight, and would set ivory words on
  // the ivory pill.
  it('borders the pills in hair-ctl, a pressed one ivory with onyx words', () => {
    expect(declaredFor('.pills')['flex-wrap']).toBe('wrap')
    expect(declaredFor('.pills button')).toMatchObject({ border: '1px solid var(--hair-ctl)', 'white-space': 'nowrap' })
    expect(declaredFor('.pills button[aria-pressed="true"]')).toMatchObject({ 'border-color': 'var(--ivory)', background: 'var(--ivory)', color: 'var(--onyx)' })
    expect(declaredFor('.pills button:not([aria-pressed="true"]):hover', [FINE])).toMatchObject({ 'border-color': 'var(--brass)', color: 'var(--ivory)' })
    expect(rulesFor(rules, '.pills button:hover')).toEqual([])
  })

  // The menus are the browser's own. The arrow is borders, not a picture,
  // whose colour could not follow the theme.
  it('borders the selects in hair-ctl, each with an arrow in the theme’s ink', () => {
    expect(declaredFor('.lv__sel')).toMatchObject({ border: '1px solid var(--hair-ctl)', appearance: 'none', background: 'transparent' })
    expect(declaredFor('.lv__f--sel::after')).toMatchObject({ position: 'absolute', 'pointer-events': 'none', border: 'solid var(--ivory)' })
  })

  it('has the floor view’s table: its type, its weights, its head’s rule, its hover', () => {
    for (const part of ['.utable', '.utable th', '.utable td', '.utable .uid', '.utable .st']) expect(declaredFor(`.lv ${part}`), part).toMatchObject(declaredFor(`.ps ${part}`))
    expect(declaredFor('.lv .utable tr.row:hover', [FINE])).toEqual(declaredFor('.ps .utable tr.row.is-hot'))
  })

  // At 4.5:1 or more: src/styles/tokens.test.js.
  it('dims a sold row, but not its chip', () => {
    expect(declaredFor('.utable tr.is-sold td:not(.cst)')).toEqual({ color: 'var(--ivory-3)' })
  })

  // Spec §2.2: sizes from the screen use --screen-h. A fifth of a phone's
  // screen or more stays outside the box, where a thumb finds the page.
  it('scrolls the table in a box of the screen’s .7, at most 720 px, and never over .8 on a phone', () => {
    expect(declaredFor('.lv__table')).toMatchObject({ 'max-height': 'min(calc(var(--screen-h) * .7), 720px)', overflow: 'auto' })
    const [, share] = /^calc\(var\(--screen-h\) \* (\.\d+)\)$/.exec(declaredFor('.lv__table', [PHONE])['max-height'])
    expect(Number(share)).toBeLessThanOrEqual(0.8)
  })

  // WCAG 2.4.11. The head is 48 px high. Up to 809 px the rows run on the
  // page (client feedback 2026-12, B5), whose own padding keeps them clear
  // of its bar.
  it('stops what the keyboard reaches below the head', () => {
    expect(px(declaredFor('.lv__table')['scroll-padding-top'])).toBeGreaterThanOrEqual(48)
    expect(declaredFor('.lv__table', [TWO_LINES])).toEqual({ 'max-height': 'none', overflow: 'visible' })
  })

  // The sort's indicator: a brass triangle, turned up for ascending.
  it('marks the sorted column with a brass triangle', () => {
    expect(declaredFor('.lv .utable th button[data-dir]::after')).toMatchObject({ 'border-top': '6px solid var(--brass)' })
    expect(declaredFor('.lv .utable th button[data-dir="asc"]::after').transform).toBe('rotate(180deg)')
  })

  // The table's box clips what passes its edge, where the first one starts.
  it('rings a focused sort button inside itself', () => {
    expect(declaredFor('.lv .utable th button:focus-visible')).toEqual({ 'outline-offset': '-2px' })
  })

  // „А 501“ and its chip; then „Тристаен · 101,48 м² · етаж 5 · Изток/Юг“,
  // each part whole.
  it('lays a narrow list’s rows in two lines', () => {
    const of = (part) => declaredFor(`.lv .utable ${part}`, [TWO_LINES])
    expect(of('tr.row')).toMatchObject({ display: 'flex', 'flex-wrap': 'wrap' })
    expect(of('.uid')).toMatchObject({ order: '0', 'font-size': '20px' })
    expect(of('.cst')).toMatchObject({ order: '0', 'margin-left': 'auto' })
    // The second line starts after a break; what has no order of its own
    // takes the cells'.
    expect(of('tr.row::after')).toEqual({ content: "''", order: '1', 'flex-basis': '100%' })
    expect([of('td'), of('.c-floor'), of('.c-expo')].map(({ order }) => order)).toEqual(['2', '3', '4'])
    expect(declaredFor('.utable td')['white-space']).toBe('nowrap')
    expect(of('.c-floor::before').content).toBe("'етаж '")
    for (const part of ['.c-area', '.c-floor', '.c-expo']) expect(of(`${part}::after`)).toMatchObject({ content: "'·' / ''", position: 'absolute' })
  })

  // They share the row, so that a reader's text spacing leaves them in it at
  // 320 px. With the rows on the page, they go up with them.
  it('keeps the sort buttons over them in one row, under „Подредете по“', () => {
    expect(declaredFor('.lv .utable thead', [TWO_LINES])).toMatchObject({ position: 'relative', background: 'var(--onyx)', 'box-shadow': declaredFor('.ps .utable th')['box-shadow'] })
    expect(declaredFor('.lv .utable thead', [TWO_LINES]).top).toBeUndefined()
    expect(declaredFor('.lv .utable thead tr::before', [TWO_LINES])).toMatchObject({ content: "'Подредете по'", 'flex-basis': '100%' })
    expect(declaredFor('.lv .utable .c-sort', [TWO_LINES])).toEqual({ flex: '1 1 auto', 'max-width': '140px' })
    expect(declaredFor('.lv .utable th button', [TWO_LINES])).toMatchObject({ width: '100%', padding: '0 5px' })
  })

  // Out of sight, the heads with nothing to sort by and the „—“ of no
  // exposure: still there for a screen reader, which counts a row's cells.
  // Left out: the rows not yet on show on a phone, and „Покажете още“ where
  // the box shows them all (B5; UnitList.test.jsx).
  it('hides nothing at any width, but the rows a phone does not show yet', () => {
    expect(ofList.filter((rule) => valueOf(rule, 'display') === 'none' || valueOf(rule, 'visibility') === 'hidden').map((rule) => [rule.selector, rule.atRules])).toEqual([
      ['.lv__more', []],
      ['.lv .utable tr.row[data-later]', [TWO_LINES]],
    ])
    const unseen = ofList.filter((rule) => rule.declarations.some(({ prop }) => /^clip/.test(prop)))
    expect(unseen.flatMap((rule) => [rule.selectors, rule.atRules])).toEqual([['.lv .utable th:not(.c-sort)', '.lv .utable .is-none'], [TWO_LINES]])
  })

  // It may wrap: a table's cell does not.
  it('wraps the empty list’s line on a phone', () => {
    expect(declaredFor('.lv .utable .lv__empty')['white-space']).toBe('normal')
  })
})

// WCAG 2.4.7: the facade's intro holds the picture and the rails at opacity
// 0, the rails 10 px low, until the facade reaches 70 % of the screen, and the
// focus can arrive before that with no scroll (a click on a tab, then Tab).
// While it is inside the facade they show, a rail's ring with it: important,
// over the intro's inline values.
it('shows the facade’s picture and rails while the focus is inside it, over the intro', () => {
  for (const selector of ['.fx:focus-within .fx__cnt', '.fx:focus-within .fx__pic']) {
    expect(important(selector, [], 'opacity', '1'), selector).toBe(true)
    expect(important(selector, [], 'transform', 'none'), selector).toBe(true)
  }
})

// Spec §2.1: a control's border is hair-ctl.
it('borders the segmented control and the stepper in hair-ctl', () => {
  expect(declaredFor('.seg').border).toBe('1px solid var(--hair-ctl)')
  expect(declaredFor('.step').border).toBe('1px solid var(--hair-ctl)')
})

// Ruling F9, spec §11: nothing takes the site's focus ring away.
it('keeps the site’s focus ring on every control', () => {
  for (const rule of rules) expect(valueOf(rule, 'outline'), rule.selector).not.toBe('none')
})

// Spec §2.2: sizes from the screen use --screen-h, never vh or svh.
it('sizes nothing by vh or svh', () => {
  for (const rule of rules) {
    for (const { prop, value } of rule.declarations) expect(value, `${rule.selector} { ${prop} }`).not.toMatch(/\d(s|d|l)?vh\b/)
  }
})

// Spec §2.2: a hover effect needs a pointer that hovers.
it('keeps every :hover rule where a fine pointer hovers', () => {
  const hovers = rules.filter((rule) => rule.selector.includes(':hover'))
  expect(hovers.length).toBeGreaterThan(0)
  for (const rule of hovers) expect(rule.atRules, rule.selector).toContain(FINE)
})

// Ruling C9.14: the facade's data-block, the block a phone shows, changes on
// a desktop too (a rail given the focus back turns it). Only a phone reads
// it: from 901 px both blocks show and answer whatever it says.
it('reads the facade’s data-block only on a phone', () => {
  const reading = rules.filter((rule) => rule.selectors.some((selector) => /\.fx\[data-block/.test(selector)))
  expect(reading.length).toBeGreaterThan(0)
  for (const rule of reading) expect(rule.atRules, rule.selector).toEqual([PHONE])
})
