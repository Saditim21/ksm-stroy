import defaultTheme from 'tailwindcss/defaultTheme'
import tailwindConfig from '../../../tailwind.config.js'
import { atRulesOf, firstViewportMotionProblems, NO_PREFERENCE, outweighs, rulesFor, rulesOf, valueOf } from '../../test/css'

// src/pages/home/home.css: Home's opening, company section, services, works,
// the teaser's ways and the EU poster (spec §5.5, §5.8, §6.7–6.11, §6.13).
// jsdom applies no CSS, so these read the rules (src/test/css.js).

const HOME = 'src/pages/home/home.css'
const rules = rulesOf(HOME)
// What answers a pointer needs one that hovers, and the halves side by side.
const FINE_WIDE = '@media (hover: hover) and (pointer: fine) and (min-width: 901px)'
const PHONE = '@media (max-width: 900px)'
const NARROW_PHONE = '@media (max-width: 359px)'
// The first viewport's blocks: the hero, its halves and slogan, the intro.
const FIRST_VIEWPORT = '.hero, .half, .sl, .intro-doors, .door, .doors'

// What the rules for `selector` inside exactly these at-rules declare,
// together, later over earlier.
function declaredFor(selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

describe('the first viewport’s motion (spec §5.5)', () => {
  // Every rule that declares an animation starts with :root.js and sits inside
  // @media (prefers-reduced-motion: no-preference); outside @keyframes and
  // that media query, no rule for the hero or the intro declares opacity: 0,
  // visibility: hidden, stroke-dashoffset, a translateY(…) or a scale…(…).
  it('plays only under the gate, its starting states in the keyframes', () => {
    expect(firstViewportMotionProblems(HOME, FIRST_VIEWPORT)).toEqual([])
  })

  // The checked rules exist: the slogan rises, the images settle, the infos
  // fade up, the doors part, the mark draws.
  it('animates what spec §5.5 animates, each from --arrive', () => {
    const animated = rules.filter((rule) => valueOf(rule, 'animation'))
    expect(animated.flatMap((rule) => rule.selectors)).toEqual(expect.arrayContaining([
      ':root.js .hero__title .split-line',
      ':root.js .half__media picture',
      ':root.js .half__info',
      ':root.js.intro .intro-doors',
      ':root.js.intro .door--l',
      ':root.js.intro .door--r',
      ':root.js.intro .doors__seam',
      ':root.js.intro .door__mark path',
    ]))
    for (const selector of [':root.js .hero__title .split-line', ':root.js .half__media picture', ':root.js .half__info']) {
      expect(valueOf(rulesFor(rules, selector)[0], 'animation-delay'), selector).toMatch(/^(calc\()?var\(--arrive\)/)
    }
  })

  it('outside no-preference, nothing shows the intro doors', () => {
    const showing = rules.filter((rule) =>
      rule.selectors.some((selector) => /\.intro-doors$/.test(selector))
      && valueOf(rule, 'display') !== undefined
      && valueOf(rule, 'display') !== 'none'
      && !rule.atRules.includes(NO_PREFERENCE))
    expect(showing.map((rule) => rule.selector)).toEqual([])
    expect(valueOf(rulesFor(rules, '.intro-doors')[0], 'display')).toBe('none')
  })

  // The intro plays on the first page the app renders only: a page reached by
  // a link, or by Back, carries data-arrive (src/root.jsx), and the `intro`
  // class stays on <html> for the document's life (Review Focus 4).
  it('the intro doors never show under [data-arrive]', () => {
    const rule = rulesFor(rules, ':root.js.intro [data-arrive] .intro-doors')
    expect(rule).toHaveLength(1)
    expect(valueOf(rule[0], 'display')).toBe('none')
  })

  it('the intro ends hidden, its last keyframe visibility: hidden', () => {
    const name = valueOf(rulesFor(rules, ':root.js.intro .intro-doors')[0], 'animation').split(' ')[0]
    const frames = rules.filter((rule) => rule.atRules.at(-1) === `@keyframes ${name}`)
    expect(valueOf(frames.at(-1), 'visibility')).toBe('hidden')
    expect(frames.at(-1).selector).toMatch(/^(to|100%)$/)
  })
})

// The day opening (client feedback, 2026-12): on paper the slogan in one row
// across the seam, the two photographs clear under it, and under each its
// words. The smoke run measures it in Chrome.
describe('the opening', () => {
  it('gives the slogan 15 % and the words 25 % of one screen, the photographs the rest, and grows for a reader’s spacing', () => {
    expect(declaredFor('.hero')).toMatchObject({
      'grid-template-columns': 'minmax(0, 1fr) minmax(0, 1fr)',
      'grid-template-rows': 'minmax(min-content, calc(var(--h) * .15)) minmax(200px, 1fr) minmax(min-content, calc(var(--h) * .25))',
      'min-height': 'var(--h)',
      'container-type': 'inline-size',
    })
    expect(declaredFor('.half')).toMatchObject({ 'grid-row': '2 / 4', 'grid-template-rows': 'subgrid' })
  })

  it('runs the seam down the middle, the opening’s whole height', () => {
    expect(declaredFor('.hero__seam')).toMatchObject({ top: '0', bottom: '0', left: '50%', width: '1px', 'margin-left': '-.5px' })
  })

  it('leaves the photographs clear: no shade and no text on them', () => {
    expect(rules.filter((rule) => rule.selectors.some((selector) => /\.half(--\w+)?::before|\.half__shade/.test(selector)))).toEqual([])
    for (const rule of rules.filter((r) => r.selectors.some((selector) => /\.(hero|half)\b/.test(selector)))) {
      for (const { prop, value } of rule.declarations) expect(value, `${rule.selector} { ${prop} }`).not.toMatch(/rgba\(14, 13, 11/)
    }
  })

  // The Golden Residence photograph is that page's opening picture (gr.css),
  // .62 of its size, so a click only has to scale it up.
  it('shows the Golden Residence page’s picture at .62 of its size', () => {
    expect(declaredFor('.hero')['--k']).toBe('.62')
    expect(declaredFor('.half--gr .half__media img')).toMatchObject({
      left: '-5.5cqw',
      width: 'calc(var(--k) * 100cqw)',
      height: 'calc(var(--k) * var(--h))',
    })
  })

  it('names the free count in the free status’s ink, bold', () => {
    expect(declaredFor('.half__count b')).toEqual({ color: 'var(--status-free-ink)', 'font-weight': '700' })
  })

  // Where the place takes a line of its own, the dot before it falls outside
  // the count's box, which clips it: no line starts or ends on a loose dot.
  it('drops the dot between the count and the place where the line breaks there', () => {
    expect(declaredFor('.half__count')).toMatchObject({ display: 'flex', 'flex-wrap': 'wrap', 'column-gap': '.62em', 'clip-path': 'inset(-1em 0)' })
    expect(declaredFor('.half__at').position).toBe('relative')
    expect(declaredFor('.half__dot')).toMatchObject({ position: 'absolute', right: '100%', width: '.62em', 'text-align': 'center' })
  })

  it('stacks on a phone, each photograph giving way on a short screen', () => {
    expect(declaredFor('.hero', [PHONE])).toMatchObject({ 'grid-template-columns': 'minmax(0, 1fr)', 'min-height': '0' })
    expect(declaredFor('.half__media', [PHONE]).height).toMatch(/^clamp\(max\(170px, 26cqw\), calc\(var\(--screen-h\) - var\(--header-h\) - \d+px\), 62cqw\)$/)
    expect(declaredFor('.hero__seam', [PHONE])).toMatchObject({ 'grid-area': '3 / 1', height: '1px' })
  })
})

// Nothing moves under the pointer: the halves no longer widen. The half
// pointed at, or focused, grows its photograph, and the other one pales.
describe('pointing at a half', () => {
  it('grows its photograph to 1.03, only with motion, a fine pointer and the halves side by side', () => {
    const growing = rules.filter((rule) => valueOf(rule, 'transform') === 'scale(1.03)' && rule.selector.includes('.half'))
    expect(growing.flatMap((rule) => rule.selectors)).toEqual([':root.js .half:hover .half__zoom', ':root.js .half:focus-visible .half__zoom'])
    expect(growing[0].atRules).toEqual([NO_PREFERENCE, FINE_WIDE])
  })

  it('pales only the other photograph', () => {
    const paled = declaredFor('.hero:has(.half:hover, .half:focus-visible) .half:not(:hover, :focus-visible) .half__zoom', [FINE_WIDE])
    expect(Object.keys(paled)).toEqual(['opacity'])
    expect(Number(paled.opacity)).toBeGreaterThan(0.6)
  })

  it('moves neither the seam, nor the slogan, nor the words', () => {
    const answering = rules.filter((rule) => /\.half[\w-]*:(hover|focus)/.test(rule.selector) && !rule.selector.endsWith('::after') && rule.selector !== '.half:focus-visible')
    for (const rule of answering) for (const selector of rule.selectors) expect(selector).toMatch(/ \.half__zoom$/)
    expect(atRulesOf(HOME).filter((atRule) => atRule.name === 'property' && atRule.params === '--s')).toEqual([])
  })
})

// A click on the Golden Residence half (SplitHero.jsx) sets data-moving and
// where its photograph stands in the opening (--x, --y, --r, --b).
describe('the hero move', () => {
  const MOVE = [NO_PREFERENCE, FINE_WIDE]
  const moving = rules.filter((rule) => rule.selectors.some((selector) => selector.includes('[data-moving]')))

  it('lives only with motion, where a fine pointer hovers and the halves sit side by side', () => {
    expect(moving.length).toBeGreaterThan(0)
    for (const rule of moving) {
      expect(rule.atRules, rule.selector).toEqual(MOVE)
      for (const selector of rule.selectors) expect(selector).toMatch(/^:root\.js \.hero\[data-moving\]/)
    }
  })

  // The end is the markup's own: the picture laid out as the Golden
  // Residence page lays it out, untransformed, so the two frames are one.
  it('scales the photograph up to that page’s picture over 0.8 s, its frame opening with it', () => {
    const picture = declaredFor(':root.js .hero[data-moving] .half--gr .half__media img', MOVE)
    expect(picture).toMatchObject({ width: '100cqw', height: 'var(--h)', animation: 'home-grow .8s var(--e-io) backwards' })
    expect(picture.transform).toBeUndefined()
    expect(declaredFor(':root.js .hero[data-moving] .half--gr .half__media picture', MOVE)).toEqual({ animation: 'none' })
    const frames = rules.filter((rule) => rule.atRules.at(-1) === '@keyframes home-grow')
    expect(frames.map((rule) => rule.selector)).toEqual(['from'])
    expect(valueOf(frames[0], 'transform')).toMatch(/scale\(var\(--k\)\)$/)
    expect(declaredFor(':root.js .hero[data-moving] .half--gr .half__media', MOVE)).toMatchObject({ position: 'absolute', inset: '0', animation: 'home-open .8s var(--e-io) backwards' })
    expect(declaredFor(':root.js .hero[data-moving] .half--gr .half__zoom', MOVE)).toMatchObject({ transform: 'none', transition: 'transform .8s var(--e-io)' })
  })

  // An ended animation that still fills holds the opacity it animated, and the
  // words would vanish at the click. The smoke run reads the fade in Chrome.
  it('leaves the words’ opacity free once they have come in', () => {
    expect(declaredFor(':root.js .half__info', [NO_PREFERENCE]).animation).toBe('home-info 1s var(--e-out) backwards')
  })

  it('fades the slogan and the words over 0.3 s, and brings the wash in', () => {
    for (const part of ['.hero__title', '.half__info']) {
      expect(declaredFor(`:root.js .hero[data-moving] ${part}`, MOVE), part).toMatchObject({ opacity: '0', transition: 'opacity .3s var(--e-soft)' })
    }
    expect(declaredFor(':root.js .hero[data-moving] .half--gr .half__media::after', MOVE).animation).toBe('home-wash .8s var(--e-io) backwards')
  })
})

// Spec §3.2: the phone slogan takes two lines down to 320 px, and its floor
// is 28 px, the italic's (§3.3, §14.11). At the role's -.01em, „Създаваме
// пространства“ is 10.5 em: 294 px at 28 px, where a 320 px phone has 280 px
// between the gutters. So below 360 px the title tracks tighter and gives
// its ragged right 12 px, and it never gets smaller. The smoke run's phone
// opening measures the two lines in Chrome.
it('keeps the phone slogan on two lines down to 320 px: tighter below 360 px, never smaller', () => {
  expect(declaredFor('.hero__title', [PHONE])['font-size']).toBe('clamp(28px, 8.4cqw, 56px)')
  expect(declaredFor('.hero__title', [NARROW_PHONE])).toEqual({ 'padding-right': '12px', 'letter-spacing': '-.03em' })
  expect(rules.filter((rule) => rule.atRules.includes(NARROW_PHONE)).flatMap((rule) => rule.selectors)).toEqual(['.hero__title'])
})

// Spec §11: a link over positioned media carries its ring on an inset
// overlay. It runs over the photograph too, so it lies on a band of the
// ground.
it('rings a focused half 4 px inside its edges, on a band of the ground', () => {
  const ring = declaredFor('.half:focus-visible::after')
  expect(ring).toMatchObject({ outline: '2px solid var(--ivory)', 'outline-offset': '-4px', 'box-shadow': 'inset 0 0 0 6px var(--onyx)' })
  expect(declaredFor('.half:focus-visible').outline).toBe('none')
  expect(declaredFor('.half:focus-visible::after', ['@media (forced-colors: active)'])['outline-color']).toBe('Highlight')
})

// Extract §8.3.2: `.bros__story p` beat the concept's `.triad`, which rendered
// at 17 px. Scoped, it renders at its role size (spec §3.3).
it('sets the triad at its role size, scoped so the story’s paragraphs never beat it', () => {
  const triad = declaredFor('.bros__story .triad')
  expect(triad).toMatchObject({ 'font-size': 'clamp(28px, 2.4vw, 38px)', 'line-height': '1', 'font-style': 'italic' })
  expect(rulesFor(rules, '.triad')).toEqual([])
})

// A wrapped triad starts its second line with a dash („коректност — бързина“
// / „— точност“), so where its row does not fit, the words stack, a dash
// leading the second and the third. Its row needs about 435 px at its 28 px,
// so it stacks in a column under 460 px (25 px to spare for another face's
// widths): a phone's up to about 500 px, and the split's story column from
// 901 to about 1100 px. So the column's width decides, not the screen's.
it('stacks the triad wherever its column is too narrow for its row, a phone’s or the split’s', () => {
  const NARROW_COLUMN = '@container (max-width: 460px)'
  expect(declaredFor('.bros__story')['container-type']).toBe('inline-size')
  expect(declaredFor('.bros__story .triad', [NARROW_COLUMN])).toMatchObject({ 'flex-direction': 'column', 'align-items': 'flex-start', gap: '12px' })
  expect(declaredFor('.bros__story .triad span + span::before', [NARROW_COLUMN]).margin).toBe('0 16px 6px 0')
  expect(rulesFor(rules, '.bros__story .triad').map((rule) => rule.atRules)).toEqual([[], [NARROW_COLUMN]])
})

// Ruling C4.1: the phone name keeps its binding 32 px (extract §2.2) wherever
// „Многофамилна сграда“ fits on one line at that size, from about 328 px
// (287 px of text between two 20 px gutters), and only below that scales
// with the hero's width (its container, so a scrollbar never counts).
it('keeps the phone name at 32 px, smaller only where 32 px no longer fits on a line', () => {
  expect(declaredFor('.half__name', [PHONE])['font-size']).toBe('min(32px, calc((100cqw - 2 * var(--gut)) / 9))')
})

// Ruling C4.2: a @keyframes name is global, and the stylesheet loaded last
// wins for every rule that names it, so Home's own never share a name with
// Tailwind's (HeroTitle's `hero-rise`) or another stylesheet's.
it('names its keyframes apart from Tailwind’s and the site’s', () => {
  const keyframesOf = (path) => [...new Set(rulesOf(path).flatMap((rule) => rule.atRules)
    .filter((atRule) => atRule.startsWith('@keyframes ')).map((atRule) => atRule.slice('@keyframes '.length)))]
  const own = keyframesOf(HOME)
  expect(own).toEqual(expect.arrayContaining(['home-rise', 'home-settle', 'home-info', 'home-mask']))
  const elsewhere = [
    ...Object.keys(tailwindConfig.theme.extend.keyframes),
    ...Object.keys(defaultTheme.keyframes),
    ...['src/index.css', 'src/styles/motion.css', 'src/styles/shell.css', 'src/styles/diptych.css', 'src/components/inquiry/inquiry.css']
      .flatMap(keyframesOf),
  ]
  expect(own.filter((name) => elsewhere.includes(name))).toEqual([])
})

// Ruling C4.4: a section's padding (spec §2.2) is the site's
// (src/styles/diptych.css), so a page reached first by a link gets it too.
it('leaves the section padding to the site’s stylesheet', () => {
  expect(rulesFor(rules, '.sec')).toEqual([])
})

// Spec §2.2: anything sized by the screen uses --screen-h, never vh or svh.
it('sizes nothing by vh or svh', () => {
  for (const rule of rules) {
    for (const { prop, value } of rule.declarations) expect(value, `${rule.selector} { ${prop} }`).not.toMatch(/\d(s|d|l)?vh\b/)
  }
})

describe('the services (spec §6.9; extract §4.11)', () => {
  // The section's padding is the site's (.sec, src/styles/diptych.css, which
  // loads before this stylesheet). Side by side the row runs into the works
  // with none below it; a phone keeps the section's 88 px, as in the concept,
  // where the phone `.sec` comes after `.svc` (css/diptych.css:339, :736). An
  // unscoped `.svc` here would beat that phone rule.
  it('ends the row on the works side by side, and leaves a phone the section’s 88 px below it', () => {
    expect(declaredFor('.svc', ['@media (min-width: 901px)'])).toEqual({ 'padding-bottom': '0' })
    const padding = rulesFor(rules, '.svc').filter((rule) => rule.declarations.some(({ prop }) => prop.startsWith('padding')))
    expect(padding.map((rule) => rule.atRules)).toEqual([['@media (min-width: 901px)']])
  })

  it('sets the three columns in an umber row, the screen’s .6 tall within 470–600 px', () => {
    expect(declaredFor('.svc__cols')).toMatchObject({
      display: 'flex',
      height: 'clamp(470px, calc(var(--screen-h) * .6), 600px)',
      background: 'var(--umber)',
    })
    expect(declaredFor('.svc__col')).toMatchObject({ flex: '1 1 0', transition: 'flex-grow .8s var(--e-out)' })
    // A fixed measure, so a narrowed column never rewraps its hidden line.
    expect(declaredFor('.svc__d').width).toBe('23em')
  })

  // Review Focus 3, spec §2.2: the columns widen only for a pointer that
  // hovers, with the columns side by side, and only with motion; a tap, a
  // pen, a phone, reduced motion and Save-Data keep them equal.
  it('widens a column only on a fine pointer that hovers, side by side, with motion', () => {
    const widening = rules.filter((rule) => ['.78', '1.7'].includes(valueOf(rule, 'flex-grow')))
    expect(widening.map((rule) => valueOf(rule, 'flex-grow'))).toEqual(['.78', '1.7'])
    for (const rule of widening) {
      expect(rule.atRules, rule.selector).toContain(FINE_WIDE)
      expect(rule.atRules, rule.selector).toContain(NO_PREFERENCE)
      for (const selector of rule.selectors) expect(selector).toMatch(/^:root\.js /)
    }
    expect(widening[0].selectors).toEqual([':root.js .svc__cols:hover .svc__col', ':root.js .svc__cols:has(.svc__col:focus-visible) .svc__col'])
    expect(widening[1].selectors).toEqual([':root.js .svc__cols .svc__col:hover', ':root.js .svc__cols:has(.svc__col:focus-visible) .svc__col:focus-visible'])
  })

  // The reveal itself is feedback, and stays without motion: the photo opens,
  // the numeral brightens, the line shows, the underline draws, each only for
  // a pointer that hovers, or for the keyboard's focus.
  it('reveals the photo, the numeral, the line and the underline only where a fine pointer hovers', () => {
    const reveal = rules.filter((rule) => rule.selectors.some((selector) => /\.svc__col:(hover|focus-visible)/.test(selector))
      && rule.selector !== '.svc__col:focus-visible')
    expect(reveal.length).toBeGreaterThan(4)
    for (const rule of reveal) expect(rule.atRules, rule.selector).toContain(FINE_WIDE)
    expect(declaredFor('.svc__col:hover .svc__d', [FINE_WIDE])).toMatchObject({ opacity: '1', transform: 'none', 'transition-delay': '.12s' })
  })

  // Touch screens wider than a phone have nothing to point with, nor a pen:
  // every column shows its photo at half strength and its line.
  it('shows each column’s photo and line on a touch screen wider than a phone', () => {
    const TOUCH_WIDE = '@media (hover: none) and (min-width: 901px), (pointer: coarse) and (min-width: 901px)'
    expect(declaredFor('.svc__img', [TOUCH_WIDE])).toMatchObject({ opacity: '.5', 'clip-path': 'none' })
    expect(declaredFor('.svc__d', [TOUCH_WIDE])).toMatchObject({ opacity: '1', transform: 'none', width: 'auto', 'max-width': '24em' })
  })

  // Spec §5.8, ruling F13: without motion the columns stay equal and the
  // photo, the numeral, the line and the underline only fade, over 0.25 s.
  // Each fade's duration is its own and important, so the reduced-motion
  // clamp (src/index.css: 1 ms, important, on every element) never cuts it:
  // these rules are more specific, and Home's stylesheet loads after the
  // site's.
  it('only fades the reveal over 0.25 s without motion, past the reduced-motion clamp', () => {
    const fades = rules.filter((rule) => rule.selectors.every((selector) => selector.startsWith(':root:not(.js) .svc'))
      && rule.declarations.some(({ prop, value }) => prop === 'transition' && /\.25s/.test(value)))
    expect(fades.flatMap((rule) => rule.selectors).sort()).toEqual([
      ':root:not(.js) .svc__col::after',
      ':root:not(.js) .svc__d',
      ':root:not(.js) .svc__img',
      ':root:not(.js) .svc__n',
    ])
    for (const rule of fades) {
      const transition = rule.declarations.find(({ prop }) => prop === 'transition')
      expect(transition, rule.selector).toMatchObject({ value: 'opacity .25s var(--e-soft)', important: true })
      expect(rule.atRules, rule.selector).toEqual([])
    }
    expect(declaredFor(':root:not(.js) .svc__img')['clip-path']).toBe('none')
    expect(declaredFor(':root:not(.js) .svc__img img').transform).toBe('none')
    expect(declaredFor(':root:not(.js) .svc__d').transform).toBe('none')
  })

  // Spec §5.8: hover and focus feedback stay without motion, and the line is
  // that feedback. Without the widening the columns stay equal: with no `js`
  // (reduced motion, Save-Data), or with reduced motion switched on later,
  // where `js` stays but the widening's media query no longer holds. The
  // fixed measure then has nothing to keep still, and an equal column
  // narrower than 23em (from 901 to about 1100 px) would cut the line at its
  // overflow. So the line takes its column's width, at most 23em, where a
  // fine pointer hovers; touch screens and phones keep their own measure.
  it('without motion the line takes its column’s width', () => {
    const REDUCE = '@media (prefers-reduced-motion: reduce)'
    expect(declaredFor(':root:not(.js) .svc__d', [FINE_WIDE])).toEqual({ width: 'auto', 'max-width': '23em' })
    expect(declaredFor('.svc__d', [REDUCE, FINE_WIDE])).toEqual({ width: 'auto', 'max-width': '23em' })
  })

  it('stacks the columns on a phone, each with its photo and its line', () => {
    expect(declaredFor('.svc__cols', [PHONE])).toMatchObject({ 'flex-direction': 'column', height: 'auto' })
    expect(declaredFor('.svc__col + .svc__col', [PHONE])['border-top']).toBe('1px solid var(--brass)')
    expect(declaredFor('.svc__d', [PHONE])).toMatchObject({ opacity: '1', transform: 'none' })
    expect(declaredFor('.svc__img', [PHONE])).toMatchObject({ opacity: '.62', 'clip-path': 'none' })
  })

  // Spec §11: the column's own ring, drawn inside it: the row runs from edge
  // to edge of the screen, so a ring outside the first and the last column
  // would fall off it.
  it('rings a focused column 4 px inside, otherwise the ground’s ring', () => {
    expect(declaredFor('.svc__col:focus-visible')).toEqual({ 'outline-offset': '-4px' })
  })
})

describe('the works (spec §6.10; extract §4.12)', () => {
  // Spec §5.8: no sticky works media without motion.
  it('keeps the media beside the list one screen tall, sticky only with motion and the halves side by side', () => {
    expect(declaredFor('.works__media')).toMatchObject({ position: 'relative', height: 'var(--screen-h)', background: 'var(--umber)' })
    const sticky = rules.filter((rule) => valueOf(rule, 'position') === 'sticky')
    expect(sticky.map((rule) => [rule.selector, rule.atRules])).toEqual([[':root.js .works__media', [NO_PREFERENCE, '@media (min-width: 901px)']]])
    expect(valueOf(sticky[0], 'top')).toBe('0')
  })

  // The covers on show stack in the order they were chosen, which the
  // section sets on each (WorksSection.jsx); the rest are hidden.
  it('shows only the covers on show', () => {
    expect(declaredFor('.works__img').visibility).toBe('hidden')
    expect(declaredFor('.works__img[data-shown]').visibility).toBe('visible')
  })

  it('marks the chosen work, and a hovered one only for a pointer that hovers', () => {
    const hovers = rules.filter((rule) => rule.selector.includes('.works__items') && rule.selector.includes(':hover'))
    expect(hovers.length).toBeGreaterThan(0)
    for (const rule of hovers) expect(rule.atRules, rule.selector).toContain('@media (hover: hover) and (pointer: fine)')
    expect(declaredFor(".works__items button[aria-current='true'] .serif")).toMatchObject({ color: 'var(--brass-l)', transform: 'translateX(10px)' })
  })

  it('sets the media above the list on a phone, .62 of the screen tall', () => {
    expect(declaredFor('.works__media', [PHONE]).height).toBe('calc(var(--screen-h) * .62)')
  })
})

// The teaser's two ways into the explorer are the site's Ways, whose rules
// src/components/ui/ways.css.test.js reads (M3/M4 spec §4.4).

// Spec §6.11: the stale-data notice keeps 24 px under the facade's caption.
// Its own stylesheet (src/explorer/staleNotice.css, with the facade's
// chunk) loads after Home's and sets the notice's margin whole, so the
// teaser's rule outweighs it, as Продажби's and Контакти's do (final review,
// W5).
it('keeps the teaser’s stale-data notice 24 px under the facade, over the notice’s own margin', () => {
  expect(declaredFor('.teaser .teaser__notice')['margin-top']).toBe('24px')
  expect(rulesFor(rules, '.teaser__notice')).toEqual([])
  const own = rulesFor(rulesOf('src/explorer/staleNotice.css'), '.stale').filter((rule) => valueOf(rule, 'margin') !== undefined)
  expect(own.map((rule) => valueOf(rule, 'margin'))).toEqual(['0 auto 18px'])
  expect(outweighs('.teaser .teaser__notice', '.stale')).toBe(true)
})

// Spec §2.2: every :hover rule of Home's needs a pointer that hovers, so a
// tap never leaves one behind.
it('keeps every :hover rule where a fine pointer hovers', () => {
  const hovers = rules.filter((rule) => rule.selector.includes(':hover'))
  expect(hovers.length).toBeGreaterThan(0)
  for (const rule of hovers) expect(rule.atRules.join(' '), rule.selector).toMatch(/\(hover: hover\) and \(pointer: fine\)/)
})
