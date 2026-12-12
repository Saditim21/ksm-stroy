import { describe, expect, it } from 'vitest'
import { firstViewportMotionProblems, NO_PREFERENCE, rulesFor, rulesOf, valueOf } from '../../test/css'

// src/pages/about/about.css, За нас's own (polish spec §4). jsdom applies no
// CSS, so these read the rules (src/test/css.js).

const PAGE = 'src/pages/about/about.css'
const rules = rulesOf(PAGE)
const PHONE = '@media (max-width: 900px)'
const DARK = ':root[data-theme="dark"]'
const PHONE_ON_ITS_SIDE = '@media (max-width: 900px) and (orientation: landscape)'

function declaredFor(selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

describe('#top, the wall', () => {
  it('lays the wall 7 × 5, and 5 × 7 on a phone, larger than the screen', () => {
    expect(declaredFor('.wl__grid')).toMatchObject({ 'grid-template-columns': 'repeat(7, 1fr)', 'grid-template-rows': 'repeat(5, 1fr)' })
    expect(declaredFor('.wl__grid', [PHONE])).toMatchObject({ 'grid-template-columns': 'repeat(5, 1fr)', 'grid-template-rows': 'repeat(7, 1fr)' })
  })

  // Client feedback, 2026-12: in the light theme the photographs stand at full
  // brightness under a veil of the page's own paper, and the motto is ink. The
  // dark theme keeps its wall: the photographs dimmed, the motto's second line
  // in brass.
  it('shows the wall light: its photographs undimmed, the motto in ink; dims them in the dark theme alone', () => {
    expect(declaredFor('.wl__t img').filter).toBeUndefined()
    expect(rulesFor(rules, '.wl__t--c img')).toEqual([])
    expect(declaredFor(`${DARK} .wl__t img`).filter).toBe('brightness(.5) saturate(.82)')
    expect(declaredFor(`${DARK} .wl__t--c img`).filter).toBe('brightness(.62) saturate(.9)')
    for (const rule of rules.filter((each) => /brightness/.test(valueOf(each, 'filter') ?? ''))) expect(rule.selector).toMatch(/^:root\[data-theme="dark"\] /)

    for (const veil of [declaredFor('.wl__veil'), declaredFor(`${DARK} .wl__veil`)]) {
      expect(veil.background).toMatch(/radial-gradient\(.*color-mix\(in srgb, var\(--onyx\) \d+%, transparent\)/)
      expect(veil.background).not.toMatch(/rgba?\(|#/)
    }
    // A radius that mixes % into max() or calc() makes Chrome drop the whole
    // gradient, without a word: the motto then stands on the bare photographs.
    for (const value of [declaredFor('.wl__veil').background, declaredFor('.wl__veil')['--ry'], declaredFor('.wl__veil', [PHONE])['--ry']]) expect(value).not.toMatch(/(max|min|clamp|calc)\([^()]*%/)
    expect(declaredFor('.wl__r').color).toBeUndefined()
    expect(declaredFor(`${DARK} .wl__r`).color).toBe('var(--brass-l)')
    expect(declaredFor('.wl__sub').color).toBe('var(--ivory)')
  })

  // After the zoom its words stand on a plate of the page's ground in the
  // photograph's corner, as wide as the screen on a phone, with no scrim.
  it('sets the words after the zoom on a plate, off the photograph', () => {
    expect(declaredFor('.wl__after')).toMatchObject({ left: '0', bottom: '0', background: 'var(--onyx)' })
    expect(declaredFor('.wl__after', [PHONE])).toMatchObject({ right: '0', 'max-width': 'none' })
    expect(rulesFor(rules, '.wl__after::before')).toEqual([])
  })

  // Every scrim and every word over a photograph is the theme's own: no ground
  // or ink of the dark theme is written out in the sheet.
  it('writes no dark ground out: what lies on photographs follows the theme', () => {
    for (const rule of rules) {
      for (const { prop, value } of rule.declarations) expect(`${rule.selector} { ${prop}: ${value} }`).not.toMatch(/rgba\(14, ?13, ?11|#0E0D0B|#EFE9DD/i)
    }
    expect(declaredFor('.og__ph figcaption')).toMatchObject({ background: 'color-mix(in srgb, var(--onyx) 70%, transparent)', color: 'var(--ivory)' })
  })

  it('plays the opening only under the gate, its starting states in the keyframes', () => {
    expect(firstViewportMotionProblems(PAGE, '.wl, .wl__t, .wl__h1, .wl__l, .wl__r, .wl__sub, .wl__after, .wl__full, .wl__hint')).toEqual([])
  })

  // The lines rise from masks that clip: they leave room for the letters' feet
  // („р“, „з“) and for the italic's slant, and the rise starts below that room.
  // The motto's second line lost its feet at .08em (2026-12).
  it('leaves the motto’s letters their feet', () => {
    expect(declaredFor('.wl__r')).toMatchObject({ overflow: 'clip', padding: '0 .14em .26em', margin: '0 -.14em -.18em' })
    const [start] = rules.filter((rule) => rule.atRules.includes('@keyframes about-rise') && rule.selector === 'from')
    const [, travel] = valueOf(start, 'transform').match(/^translateY\((\d+)%\)$/)
    // In the line's own height, .98em: past the line and its .26em of room.
    expect(Number(travel)).toBeGreaterThan(100 * (1 + .26 / .98))
  })

  // A tile's box keeps its size from its first frame: the page's largest
  // paint is a tile's, and a box that grew as it came up would count again,
  // larger, at the end of its rise, 1.9 s in (Lighthouse on a phone, against
  // M4's 2.5 s). The tile fades in; its photograph settles inside it.
  it('fades the tiles in at their size, their photographs settling inside them', () => {
    const tile = rules.filter((rule) => rule.atRules.includes('@keyframes about-tile'))
    expect(tile.flatMap((rule) => rule.declarations.map(({ prop }) => prop))).toEqual(['opacity', 'opacity'])
    expect(declaredFor(':root.js .wl__t picture', [NO_PREFERENCE]).animation).toMatch(/^about-settle /)
  })

  // What only the zoom shows waits for it where the motion runs, and is not
  // there at all where it cannot.
  it('keeps the full photograph and the line after the zoom for the zoom', () => {
    expect(declaredFor(':root.js .wl__full', [NO_PREFERENCE]).opacity).toBe('0')
    expect(declaredFor(':root.js .wl__after', [NO_PREFERENCE]).opacity).toBe('0')
    expect(declaredFor(':root:not(.js) .wl__after').display).toBe('none')
    expect(declaredFor(':root:not(.js) .wl__hint').display).toBe('none')
  })
})

// The call to action's photograph sinks into the footer's ground in the dark
// theme only: on paper nothing lies on it.
it('darkens the last photograph’s foot in the dark theme alone', () => {
  expect(rulesFor(rules, '.cta__ph::after')).toEqual([])
  expect(declaredFor(`${DARK} .cta__ph::after`).background).toMatch(/^linear-gradient\(.*var\(--onyx\)/)
})

describe('#obekti, the works', () => {
  // The row the works slide along, and the one screen it is pinned in, are
  // the slide's own (WorksTrack.jsx sets data-slide while it runs: a desktop
  // tall enough, with motion). Without it, on any screen, the works stand in
  // a grid, every one of them on the page and none clipped (the final
  // review's first finding: a clipped row under reduced motion).
  it('lays the works in a row only while their track slides', () => {
    expect(declaredFor('.trk__track').display).toBe('grid')
    expect(declaredFor('.trk__pin').overflow).toBeUndefined()
    expect(declaredFor('.trk__pin').height).toBeUndefined()
    expect(declaredFor('.trk[data-slide] .trk__track')).toMatchObject({ display: 'flex', width: 'max-content' })
    expect(declaredFor('.trk[data-slide] .trk__pin').height).toBe('var(--screen-h)')
  })

  // The pinned screen is clipped, never a box that scrolls: a browser brings
  // a focused link into view by scrolling its boxes, and with Tab it scrolled
  // this one sideways, under the slide: the heading went off the screen, and
  // the works ran out thousands of pixels early (2026-12).
  it('leaves the browser nothing to scroll inside the pinned screen', () => {
    expect(declaredFor('.trk[data-slide] .trk__pin').overflow).toBe('clip')
    for (const rule of rules.filter((each) => /\.trk(__pin|__track)?$/.test(each.selector))) {
      for (const prop of ['overflow', 'overflow-x', 'overflow-y']) expect(valueOf(rule, prop) ?? '', `${rule.selector} ${prop}`).not.toMatch(/auto|scroll/)
    }
  })

  // A stack's back photograph, turned 7° and moved down 5 % (about.css),
  // hangs up to a tenth of the stack's width below it: the stack keeps that
  // much room under it, so the work's name is never under a photograph, in
  // the grid or on a phone. It hangs over the sides too, up to a seventh: the
  // stack stands in from its column's edges, so no photograph is cut by the
  // screen's. The column is the work's own width: left to itself it grew an
  // eighth past it, and the photographs with it (the second review, 2026-12).
  it('keeps the fanned photographs clear of the work’s name and of the screen’s edge', () => {
    expect(declaredFor('.trk__p')['grid-template-columns']).toBe('minmax(0, 1fr)')
    expect(declaredFor('.trk__stack').margin).toBe('0 8% 10%')
    expect(rulesFor(rules, '.trk__stack').filter((rule) => rule.atRules.includes(PHONE))).toEqual([])
  })

  // Side by side the works stand two across, so their photographs stay large
  // on a low laptop window, where the track does not slide; three only from
  // 1600 px. Seven works and the way to the rest make four full rows of two.
  it('stands the works two across on a desktop, three on a wide one', () => {
    expect(declaredFor('.trk__track', ['@media (min-width: 901px)'])['grid-template-columns']).toBe('repeat(2, minmax(0, 1fr))')
    expect(declaredFor('.trk__track', ['@media (min-width: 1600px)'])['grid-template-columns']).toBe('repeat(3, minmax(0, 1fr))')
  })

  // The second review's finding, 2026-12: on a laptop's window (1366 × 625,
  // 1536 × 730) the works' names were cut by the screen's foot and a
  // photograph lay over the heading. In the row a work is as tall as the
  // screen leaves it: its words keep their room (nothing about them shrinks)
  // and its photographs take the rest, the fan's reach over and under them
  // counted in.
  it('gives a sliding work’s photographs only the room its words leave', () => {
    expect(declaredFor('.trk[data-slide] .trk__pin')['grid-template-rows']).toBe('auto minmax(0, 1fr)')
    expect(declaredFor('.trk[data-slide] .trk__p')).toMatchObject({ display: 'flex', 'flex-direction': 'column', width: 'var(--w)' })
    const room = declaredFor('.trk[data-slide] .trk__room')
    expect(room).toMatchObject({ 'container-type': 'size', 'min-height': '0' })
    expect(room.flex).toMatch(/^0 1 calc\(var\(--w\) \* [\d.]+\)$/)
    const [, tall] = room.flex.match(/\* ([\d.]+)/).map(Number)
    const stack = declaredFor('.trk[data-slide] .trk__stack')
    expect(stack['--s']).toBe(`min(100cqw, 100cqh / ${room.flex.match(/\* ([\d.]+)/)[1]})`)
    expect(stack.width).toBe('var(--s)')
    // 4:3 of the stack's width, a tenth under it, the rest over it.
    const [, over] = stack.margin.match(/^calc\(var\(--s\) \* ([\d.]+)\) 0 0$/).map(Number)
    expect(over).toBeGreaterThanOrEqual(0.12)
    expect(over + 0.75 + 0.1).toBeCloseTo(tall, 5)
    // Outside the slide the room is not there: the stack stands in the grid.
    expect(declaredFor('.trk__room').display).toBe('contents')
  })

  // „Седем обекта от Созопол до Огняново“, at the heading's other end: the
  // pinned screen's one column is the screen's, not the row's, which is
  // thousands of pixels long.
  it('keeps the whole heading on the pinned screen', () => {
    expect(declaredFor('.trk[data-slide] .trk__pin')['grid-template-columns']).toBe('minmax(0, 1fr)')
  })

  // „груб строеж“: 13 px at least, for readers who need it larger.
  it('sets a work’s tag no smaller than 13 px', () => {
    expect(declaredFor('.trk__tag').font).toBe('500 13px/1.4 var(--sans)')
  })

  // The stacks' shadow: soft ink on the light theme's paper, as the plans'
  // dialog casts (explorer.css), black in the dark theme alone.
  it('casts a soft shadow by day', () => {
    expect(declaredFor('.trk__ph')['box-shadow']).toMatch(/rgba\(23, 20, 15, \.\d+\)$/)
    expect(declaredFor(`${DARK} .trk__ph`)['box-shadow']).toMatch(/rgba\(0, 0, 0, \.55\)$/)
  })

  // A short screen: what is pinned is one screen tall, never taller, so its
  // words stay on it (a phone on its side, 844 × 390 or 932 × 430; the
  // final review's third finding).
  // The page starts below the solid header, whose height comes off the wall's
  // screen. A phone's browser takes its bar away as the reader scrolls: the
  // wall reaches the taller screen's foot (--foot, the bar's height, 0 on a
  // desktop), and what stands at its foot keeps clear of the bar.
  it('keeps the wall one screen less the header tall, and a phone’s bar taller', () => {
    expect(declaredFor('.wl__pin').height).toBe('calc(var(--screen-h) - var(--header-h) + var(--foot))')
    expect(declaredFor('.wl')['--foot']).toBe('0px')
    expect(declaredFor('.wl', ['@supports (height: 100lvh)'])['--foot']).toBe('calc(100lvh - var(--screen-h))')
    expect(declaredFor('.wl__text').inset).toBe('0 0 var(--foot)')
    expect(declaredFor('.wl__hint').bottom).toBe('calc(26px + var(--foot))')
    expect(declaredFor('.wl__after').padding).toContain('var(--foot)')
    // The veil keeps its place under the motto and the hint: its centre and
    // its thick foot are measured from the shorter screen.
    expect(declaredFor('.wl__veil').background).toMatch(/94%, transparent\) var\(--foot\),.* calc\(var\(--foot\) \+ 9%\), transparent calc\(var\(--foot\) \+ 24%\)/)
    for (const selector of ['.wl__veil', `${DARK} .wl__veil`]) expect(declaredFor(selector).background, selector).toMatch(/ at 50% calc\(var\(--foot\) \* -0?\.\d+ \+ \d+%\),/)
  })

  it('keeps the pinned wall and track within a short screen', () => {
    expect(declaredFor('.wl__pin')['min-height']).toBeUndefined()
    expect(declaredFor('.trk[data-slide] .trk__pin')['min-height']).toBeUndefined()
    expect(declaredFor('.wl__grid', [PHONE_ON_ITS_SIDE])).toMatchObject({ 'grid-template-columns': 'repeat(7, 1fr)', 'grid-template-rows': 'repeat(5, 1fr)' })
  })
})

// How it began, in three photographs: a phone shows the third, the finished
// building, under the two that led to it, as wide as both (the second
// review's finding: it was hidden there, and the story had no end).
it('shows the whole story on a phone', () => {
  expect(declaredFor('.og__ph:nth-child(3)', [PHONE])).toMatchObject({ 'grid-column': '1 / -1' })
  for (const rule of rules.filter((each) => each.selector.includes('.og__ph'))) expect(valueOf(rule, 'display'), rule.selector).not.toBe('none')
})
