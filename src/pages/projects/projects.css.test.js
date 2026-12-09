import { describe, expect, it } from 'vitest'
import { firstViewportMotionProblems, NO_PREFERENCE, rulesFor, rulesOf, valueOf } from '../../test/css'

// src/pages/projects/projects.css, Продажби's own (polish spec §3). jsdom
// applies no CSS, so these read the rules (src/test/css.js).

const PAGE = 'src/pages/projects/projects.css'
const rules = rulesOf(PAGE)
const PHONE = '@media (max-width: 900px)'

function declaredFor(selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

// The opening's rules: each names .gw or one of its parts.
const opening = rules.filter((rule) => rule.selectors.some((selector) => /\.gw(?![\w-])|\.gw(__|--)|\.sbar/.test(selector)))
// Every size a rule sets in px, its font-size or its font's: a clamp()'s
// least, a min()'s or a calc()'s first.
const sizesOf = (list) => list.flatMap((rule) => rule.declarations
  .filter(({ prop, value }) => (prop === 'font-size' || prop === 'font') && value !== 'inherit')
  .map(({ value }) => [rule.selector, Number(/(\d+(?:\.\d+)?)px/.exec(value)?.[1])]))

// Client feedback 2026-12 (Gate B; the trial's gw2,
// design/2026-12-09-light-pictures/trial): the title in a strip of sky, the
// two buildings side by side on the seam under it, their words under them
// on the page's ground, each line level with its twin; on a phone the
// title, then each building's picture and words.
describe('#top, the two buildings', () => {
  it('sets the title over both halves, the halves side by side under it, and one under the other on a phone', () => {
    expect(declaredFor('.gw')).toMatchObject({
      display: 'grid',
      'container-type': 'inline-size',
      'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)',
      'grid-template-rows': 'auto minmax(180px, 1fr) repeat(5, auto)',
      'min-height': 'calc(max(620px, var(--screen-h)) - var(--header-h))',
    })
    expect(declaredFor('.gw__title')).toMatchObject({ 'grid-column': '1 / -1', background: 'var(--sky)', 'text-align': 'center' })
    // Each half's picture and each line of its words in the opening's rows,
    // so the two pictures end on one line and each line of words, the bars
    // and the actions too, stands level with its twin.
    expect(declaredFor('.gw__half')).toMatchObject({ 'grid-row': '2 / -1', display: 'grid', 'grid-template-rows': 'subgrid' })
    expect(declaredFor('.gw__body')).toMatchObject({ 'grid-row': '2 / -1', display: 'grid', 'grid-template-rows': 'subgrid' })
    expect(declaredFor('.gw__seam')).toMatchObject({ 'grid-row': '2 / -1', 'grid-column': '1 / -1' })
    expect(declaredFor('.gw__act')['margin-top']).toBe('auto')
    expect(declaredFor('.gw', [PHONE])).toMatchObject({ display: 'block', 'min-height': '0' })
    expect(declaredFor('.gw__seam', [PHONE]).display).toBe('none')
  })

  // Requirement 5: the halves stay as they are under the pointer, or their
  // two actions would move.
  it('keeps the halves still under the pointer', () => {
    const hovers = opening.filter((rule) => rule.selector.includes(':hover') || rule.selector.includes(':has('))
    expect(hovers.map((rule) => rule.selector).filter((selector) => /\.gw__(half|ph|settle)/.test(selector))).toEqual([])
    expect(opening.filter((rule) => rule.declarations.some(({ prop }) => prop === 'flex-grow' || prop === 'filter'))).toEqual([])
  })

  // The page starts under the header (root.jsx): an offset that adds its
  // height counts it twice.
  it('counts the header once: no offset adds it', () => {
    const adding = opening.flatMap((rule) => rule.declarations
      .filter(({ value }) => [...value.matchAll(/(^|\S)\s*var\(--(header|bar|eu)-h\)/g)].some(([, before]) => before !== '-'))
      .map(({ prop, value }) => `${rule.selector} { ${prop}: ${value} }`))
    expect(adding).toEqual([])
  })

  // Each picture covers its box under the title: its half's width, and where
  // the box is taller, up to a tenth more, by its height. Measured on the
  // renders, which the light and the night picture share pixel for pixel:
  // Golden Residence's roof peaks 136 px down its 2400 × 1380, its ends 220
  // and 2250 px across; Многофамилна's roofs stand 385 px down its 2400 ×
  // 1465, its ends 130 and 2280 px across. So the box may be as low as the
  // words leave it (180 px at least) or as tall as the screen allows: each
  // roof stays whole 12 px or more under the box's top, and so under the
  // title, which has its own row above; where the picture grows by its
  // height, the building's ends stay inside its half. 15 px of classic
  // scrollbar beside the page.
  it('keeps each building’s roofs whole under the title, and its ends in its half', () => {
    const renders = {
      gr: { w: 2400, h: 1380, roof: 136, ends: [220, 2250] },
      mn: { w: 2400, h: 1465, roof: 385, ends: [130, 2280] },
    }
    const settle = declaredFor('.gw__settle')
    expect(settle).toMatchObject({ position: 'absolute', inset: 'auto 0 0' })
    const [, cap] = /^min\(100%, ([\d.]+)cqw\)$/.exec(settle.height) ?? []
    expect(Number(cap), settle.height).toBeGreaterThan(0)
    expect(declaredFor('.gw__settle img')).toMatchObject({ 'object-fit': 'cover' })
    for (const [half, { w, h, roof, ends }] of Object.entries(renders)) {
      const position = declaredFor(`.gw__half--${half} .gw__settle img`)['object-position']
      const [, x, y, room, share] = /^(\d+)% max\((\d+)%, calc\((\d+)px - ([\d.]+)cqw\)\)$/.exec(position)?.map(Number) ?? []
      expect(Number.isFinite(share), position).toBe(true)
      // The length is the roof's own height in the picture, less the room.
      expect(Math.abs(share - ((roof / w) * 50))).toBeLessThan(0.01)
      for (const width of [1024, 1280, 1366, 1440, 1536, 1680, 1920, 2560]) {
        const cqw = (width - 15) / 100
        const across = 50 * cqw
        for (let box = 180; box <= 1400; box += 10) {
          const at = `${half} at ${width} px, a box ${box} px tall`
          const tall = Math.min(box, Number(cap) * cqw)
          const scale = Math.max(across / w, tall / h)
          const [imgW, imgH] = [w * scale, h * scale]
          const top = Math.max((y / 100) * (tall - imgH), room - share * cqw)
          expect(top, at).toBeLessThanOrEqual(1e-9)
          expect(top + imgH, at).toBeGreaterThanOrEqual(tall - 1e-9)
          expect(top + roof * scale, at).toBeGreaterThanOrEqual(room - 0.5)
          const left = (x / 100) * (across - imgW)
          expect(left + ends[0] * scale, at).toBeGreaterThanOrEqual(0.01 * across)
          expect(left + ends[1] * scale, at).toBeLessThanOrEqual(0.99 * across)
        }
      }
    }
  })

  // Requirement 6: from 620 px of window the opening is one screen, its
  // words take what they need and the pictures give way, down to 180 px:
  // the solid button stays on the first screen (smoke measures it).
  it('gives the words what they need and the pictures the rest, from 620 px of window', () => {
    expect(declaredFor('.gw')['grid-template-rows']).toBe('auto minmax(180px, 1fr) repeat(5, auto)')
    expect(declaredFor('.gw__ph')).toMatchObject({ position: 'relative', overflow: 'hidden' })
  })

  // Phones (up to 900 px): each picture its crop, from its top, so its roof
  // stands whole; the name on a line of its own, one line from 320 px; the
  // place and the count under it; the two actions at full width.
  it('sets a phone’s half: the name across, the place beside the count, the actions at full width', () => {
    expect(declaredFor('.gw__ph', [PHONE]).height).toBe('min(68cqw, calc(var(--screen-h) * .5))')
    for (const half of ['gr', 'mn']) expect(declaredFor(`.gw__half--${half} .gw__settle img`, [PHONE])['object-position']).toBe('50% 0')
    expect(declaredFor('.gw__top', [PHONE])['grid-template-areas']).toBe("'name name' 'place count'")
    expect(declaredFor('.gw__name', [PHONE])['font-size']).toBe('min(32px, calc((100cqw - 2 * var(--gut)) / 9.4))')
    expect(declaredFor('.gw__act', [PHONE])).toMatchObject({ 'flex-direction': 'column', 'align-items': 'stretch' })
    // Not a grid there: its subgrid rows would compute to none, and Chrome
    // still sizes each by its line's least height, clipping a wrapped line.
    expect(declaredFor('.gw__body', [PHONE])).toMatchObject({ display: 'flex', 'flex-direction': 'column' })
    // The areas on a line of their own, which they start, so with no „·“.
    expect(declaredFor('.gw__area', [PHONE])['flex-basis']).toBe('100%')
  })

  // Sizes for older readers (ruling, 2026-12-08): no text under 14 px, the
  // words under the pictures 16 px or more, the actions at least 44 px tall.
  it('sets the opening’s text at 14 px or more, its words 16 px, and its actions at least 44 px tall', () => {
    const sizes = sizesOf(opening)
    expect(sizes.length).toBeGreaterThan(8)
    for (const [selector, size] of sizes) expect(size, selector).toBeGreaterThanOrEqual(14)
    for (const selector of ['.gw__place', '.gw__rest', '.gw__types', '.gw__count']) expect(Number.parseFloat(declaredFor(selector)['font-size']), selector).toBeGreaterThanOrEqual(16)
    expect(Number.parseFloat(declaredFor('.gw__act .btn')['min-height'])).toBeGreaterThanOrEqual(44)
    expect(Number.parseFloat(declaredFor('.gw__only')['min-height'])).toBeGreaterThanOrEqual(44)
    expect(declaredFor('.gw .sbar').height).toBe('10px')
  })

  // „·“ never starts a line: each part after the first carries its dot in
  // the gap before it, and the line clips what falls outside it, as the
  // floor list's statuses do (src/explorer/floorList.css).
  it('hides the dot of a part that starts a line', () => {
    for (const line of ['.gw__rest', '.gw__types']) expect(declaredFor(line)).toMatchObject({ display: 'flex', 'flex-wrap': 'wrap', overflow: 'clip' })
    expect(declaredFor('.gw__dot')).toMatchObject({ position: 'absolute', left: '-.6em' })
  })

  it('plays the opening only under the gate, its starting states in the keyframes', () => {
    expect(firstViewportMotionProblems(PAGE, '.gw, .gw__title, .gw__half, .gw__ph, .gw__settle, .gw__body, .gw__seam, .sbar')).toEqual([])
    const moving = rules.filter((rule) => rule.selectors.some((s) => s.startsWith(':root.js .gw')))
    expect(moving.length).toBeGreaterThan(0)
    for (const rule of moving) expect(rule.atRules[0], rule.selector).toBe(NO_PREFERENCE)
    // The pictures settle on the box that holds both themes', so the one the
    // theme switch brings in never plays it again.
    expect(rules.filter((rule) => rule.selectors.some((s) => s.startsWith(':root.js') && s.endsWith(' img')))).toEqual([])
    expect(declaredFor(':root.js .gw__settle', [NO_PREFERENCE]).animation).toMatch(/^pz-settle /)
  })
})

describe('#etazhi and #svobodni', () => {
  it('draws each square in its status’s pattern, and the free in its colour', () => {
    expect(valueOf(rulesFor(rules, '.fr__c > .s-free')[0], 'background')).toBe('var(--status-free)')
  })

  it('stacks the two blocks on a phone', () => {
    expect(declaredFor('.ff__stage', [PHONE])['grid-template-columns']).toBe('1fr')
  })

  it('lays a row of the list as a table from 901 px, and as two lines on a phone', () => {
    expect(declaredFor('.fl__row').display).toBe('grid')
    expect(declaredFor('.fl__row', [PHONE])['grid-template-areas']).toBe("'id b go' 'id meta go'")
  })
})

// Polish spec §6 (the sweep): a floor's squares shrink to the room the row
// has, never wider than 22 px, so two blocks side by side fit a 1024 px
// screen; on a phone the count goes under the squares, which take the width.
describe('a floor’s row in any width', () => {
  it('lets its squares shrink to fit', () => {
    expect(declaredFor('.fr__c')['grid-template-columns']).toBe('repeat(var(--n), minmax(0, 22px))')
    expect(declaredFor('.fr')['grid-template-columns']).toBe('3.4em minmax(0, 1fr) auto')
  })

  it('puts the count under the squares on a phone', () => {
    expect(declaredFor('.fr', [PHONE])['grid-template-areas']).toBe("'n c' 'n w'")
  })
})

