import { describe, expect, it } from 'vitest'
import { firstViewportMotionProblems, NO_PREFERENCE, rulesFor, rulesOf } from '../../test/css'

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
      'min-height': 'min(calc(max(620px, var(--screen-h)) - var(--header-h)), max(800px, 82vw))',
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

  // A window much taller than wide (a tablet held upright) would leave a
  // screen of empty sky over the two buildings: there the opening is as tall
  // as its pictures and words want. Any window wider than tall, down to 5:4,
  // still gets its whole screen.
  it('is no taller than its width asks for in an upright window', () => {
    const [, least, share] = declaredFor('.gw')['min-height'].match(/max\((\d+)px, (\d+)vw\)\)$/).map(Number)
    const cap = (width) => Math.max(least, (share / 100) * width)
    for (const [width, height] of [[1024, 768], [1280, 1024], [1366, 768], [1440, 900], [1920, 1200], [2560, 1600]]) expect(cap(width), `${width} x ${height}`).toBeGreaterThanOrEqual(height - 76)
    expect(cap(1024)).toBeLessThan(0.65 * 1366)
    expect(cap(912)).toBeLessThan(0.65 * 1368)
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

  // B3's review: nothing in the opening moves when the data comes. Each part
  // of the rest and of the types is as wide as the most it can say, whatever
  // the data: a count of three digits (a type's free apartments, up to
  // Golden Residence's 112 двустайни; the reserved and the sold, up to 192)
  // with its plural, the longer word; areas of three digits either side;
  // Многофамилна's date, whose room stays when its sheets are live and it
  // goes; and „свободни от 192“, which „свободен“ would narrow. Digits are
  // tabular, so three 8s are as wide as any three. The widths are Chrome's,
  // in KSM Text at each line's size, measured on the build; smoke's still
  // opening holds the page to them.
  it('keeps the room of the numbers to come, so nothing moves when they do', () => {
    const most = [
      ['.gw__types > [data-type="Ателие"]', 16.5, 117.22, '888 ателиета'],
      ['.gw__types > [data-type="2-стаен"]', 16.5, 123.17, '888 двустайни'],
      ['.gw__types > [data-type="3-стаен"]', 16.5, 129.22, '888 тристайни'],
      ['.gw__area', 16.5, 185.56, 'от 888,88 до 888,88 м²'],
      ['.gw__tally', 16, 261.27, '888 резервирани, 888 продадени'],
      ['.gw__dated', 16, 190.77, 'по данни към 00.00.0000'],
      ['.gw__of', 17, 141.56, 'свободни от 192'],
    ]
    for (const [selector, size, px, words] of most) {
      const room = declaredFor(selector)['min-width']
      const [, em] = /^(?:min\()?([\d.]+)em\b/.exec(room) ?? []
      expect(Number(em) * size, `${selector} { min-width: ${room} } holds „${words}“, ${px} px`).toBeGreaterThanOrEqual(px)
    }
    // Never wider than its line, which a reader's text spacing may need.
    expect(declaredFor('.gw__tally')['min-width']).toMatch(/^min\([\d.]+em, 100%\)$/)
    for (const line of ['.gw__rest', '.gw__types']) expect(declaredFor(line)['font-variant-numeric'], line).toBe('tabular-nums')
    // Each part a line tall, said or not: a date gone keeps its line.
    for (const parts of ['.gw__rest > span', '.gw__types > span']) expect(declaredFor(parts)['min-height'], parts).toBe('1.4em')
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

// Client feedback 2026-12: the floors as the explorer lists them
// (src/explorer/floorList.css styles the rows). From 1250 px the two blocks'
// lists stand side by side either side of the seam, each under its name;
// below that the blocks are tabs, in the look of the floor picker's
// (src/explorer/floorPicker.css: .fp__tab, copied: that stylesheet is the
// explorer's own, and its other rules lay out the picker), and one list
// shows.
const WIDE = '@media (min-width: 1250px)'
const NARROW = '@media (max-width: 1249px)'
const FINE = '@media (hover: hover) and (pointer: fine)'
const picker = rulesOf('src/explorer/floorPicker.css')

function pickerFor(selector, atRules = []) {
  const found = rulesFor(picker, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `floorPicker.css: ${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

describe('#etazhi, floor by floor', () => {
  it('has no squares', () => {
    expect(rules.filter((rule) => rule.selectors.some((selector) => /\.fr(?![\w-])|\.fr__/.test(selector))).map((rule) => rule.selector)).toEqual([])
  })

  it('sets the blocks side by side from 1250 px, and as tabs below', () => {
    expect(declaredFor('.ff__stage', [WIDE])).toMatchObject({ display: 'grid', 'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)' })
    expect(declaredFor('.ff__btabs', [WIDE]).display).toBe('none')
    expect(declaredFor('.ff__btabs').display).toBe('flex')
    expect(declaredFor('.ff__blk[data-shown="false"]', [NARROW]).display).toBe('none')
    expect(declaredFor('.ff__seam', [NARROW]).display).toBe('none')
    // The block's name stays for a screen reader, out of sight: its tab says
    // it on the screen.
    expect(declaredFor('.ff__bt', [NARROW])).toMatchObject({ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden' })
  })

  // The tabs are a script's: with JavaScript off they could not turn to block
  // Б, so it is shown under block А, each under its name, and they go.
  it('shows both blocks, one under the other, where JavaScript is off', () => {
    const OFF = `${NARROW} and (scripting: none)`
    expect(declaredFor('.ff__btabs', [OFF]).display).toBe('none')
    expect(declaredFor('.ff__blk[data-shown="false"]', [OFF]).display).toBe('block')
    expect(declaredFor('.ff__bt', [OFF])).toMatchObject({ position: 'static', width: 'auto', height: 'auto', overflow: 'visible' })
    const order = (selector, at) => rules.findIndex((rule) => rule.selectors.includes(selector) && rule.atRules[0] === at)
    for (const selector of ['.ff__blk[data-shown="false"]', '.ff__bt']) expect(order(selector, OFF), selector).toBeGreaterThan(order(selector, NARROW))
  })

  it('draws the block tabs as the floor picker draws its own', () => {
    const twins = [
      ['.fp__tabs', '.ff__btabs'],
      ['.fp__tab', '.ff__btab'],
      ['.fp__tab span', '.ff__btab span'],
      ['.fp__tab .fp__free', '.ff__btab .ff__free'],
      ['.fp__tab[aria-pressed="true"]', '.ff__btab[aria-pressed="true"]'],
      ['.fp__tab[aria-pressed="true"] .fp__free', '.ff__btab[aria-pressed="true"] .ff__free'],
      [':root[data-theme="dark"] .fp__tab[aria-pressed="true"] .fp__free', ':root[data-theme="dark"] .ff__btab[aria-pressed="true"] .ff__free'],
      ['.fp__tab:focus-visible', '.ff__btab:focus-visible'],
      ['.fp__tab[aria-pressed="true"]:focus-visible', '.ff__btab[aria-pressed="true"]:focus-visible'],
    ]
    for (const [theirs, ours] of twins) expect(declaredFor(ours), ours).toMatchObject(pickerFor(theirs))
    expect(declaredFor('.ff__btab[aria-pressed="false"]:hover', [FINE])).toMatchObject(pickerFor('.fp__tab[aria-pressed="false"]:hover', [FINE]))
    expect(declaredFor('.ff__btab', ['@media (max-width: 559px)'])).toMatchObject(pickerFor('.fp__tab', ['@media (max-width: 559px)']))
  })
})

describe('#svobodni, the free apartments', () => {
  it('lays a row of the list as a table from 901 px, and as two lines on a phone', () => {
    expect(declaredFor('.fl__row').display).toBe('grid')
    expect(declaredFor('.fl__row', [PHONE])['grid-template-areas']).toBe("'id b go' 'id meta go'")
  })

  // Below 360 px „Вижте“ goes under the text (ruling, B3's review): beside
  // the number and „Вижте“, the text had 108 px of a 320 px phone, so rows
  // grew to 187 px and exposures broke at their slash („Юг/|Изток“).
  it('puts „Вижте“ under the text below 360 px', () => {
    const NARROW = '@media (max-width: 359px)'
    expect(declaredFor('.fl__row', [NARROW])).toMatchObject({
      'grid-template-columns': 'auto minmax(0, 1fr)',
      'grid-template-areas': "'id b' 'id meta' 'id go'",
    })
    expect(declaredFor('.fl__go', [NARROW])['justify-self']).toBe('start')
  })
})

// Sizes for older readers (ruling, 2026-12-08): the choices, the rows' text
// and „Вижте“ 16 px, the labels 15 px or more, every target 44 px tall or
// more, and no text on the page under 14 px.
describe('sizes for older readers', () => {
  it('sets the choices, the rows and „Вижте“ at 16 px, and the labels at 15 px or more', () => {
    for (const selector of ['.fl__chips button', '.ff__tabs button', '.fl__row', '.fl__go']) expect(declaredFor(selector)['font-size'], selector).toBe('16px')
    for (const selector of ['.fl__k', '.fl__sum']) expect(Number.parseFloat(declaredFor(selector)['font-size']), selector).toBeGreaterThanOrEqual(15)
    // On a phone a row's text is its second line, under the number.
    expect(declaredFor('.fl__meta', [PHONE])['font-size']).toBe('16px')
  })

  it('makes every target 44 px tall or more', () => {
    for (const selector of ['.fl__chips button', '.ff__tabs button', '.fl__row', '.ff__btab']) expect(Number.parseFloat(declaredFor(selector)['min-height']), selector).toBeGreaterThanOrEqual(44)
  })

  it('sets no text under 14 px', () => {
    const sizes = sizesOf(rules)
    expect(sizes.length).toBeGreaterThan(20)
    for (const [selector, size] of sizes) expect(size, selector).toBeGreaterThanOrEqual(14)
  })
})
