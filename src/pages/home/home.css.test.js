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
// A phone held upright, where each half shows its building's phone crop
// (SplitHero.jsx: UPRIGHT).
const UPRIGHT = '@media (max-width: 900px) and (max-aspect-ratio: 4/5)'
// The first viewport's blocks: the opening, its halves, the intro.
const FIRST_VIEWPORT = '.hero, .half, .intro-doors, .door, .doors'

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

  // The checked rules exist: the pictures settle, the words fade up, the
  // doors part, the mark draws.
  it('animates what spec §5.5 animates, each from --arrive', () => {
    const animated = rules.filter((rule) => valueOf(rule, 'animation'))
    expect(animated.flatMap((rule) => rule.selectors)).toEqual(expect.arrayContaining([
      ':root.js .half__settle',
      ':root.js .half__info',
      ':root.js.intro .intro-doors',
      ':root.js.intro .door--l',
      ':root.js.intro .door--r',
      ':root.js.intro .doors__seam',
      ':root.js.intro .door__mark path',
    ]))
    for (const selector of [':root.js .half__settle', ':root.js .half__info']) {
      expect(valueOf(rulesFor(rules, selector)[0], 'animation-delay'), selector).toMatch(/^(calc\()?var\(--arrive\)/)
    }
  })

  // The pictures settle from 1.12 (never faded: the light Golden Residence
  // one is the page's LCP image) on a box of their own, which holds both
  // themes' pictures: a picture the theme switch brings in never replays
  // the entrance, as one whose display: none ends would.
  it('settles the pictures on a box the theme never switches', () => {
    expect(declaredFor(':root.js .half__settle', [NO_PREFERENCE])).toMatchObject({ animation: 'home-settle 1.4s var(--e-out) both', 'animation-delay': 'var(--arrive)' })
    const frames = rules.filter((rule) => rule.atRules.at(-1) === '@keyframes home-settle')
    expect(frames.flatMap((frame) => frame.declarations.map(({ prop, value }) => `${prop}: ${value}`))).toEqual(['transform: scale(1.12)'])
    const switched = rules.filter((rule) => valueOf(rule, 'animation') && rule.selectors.some((selector) => /\b(picture|img)\b|\.only-/.test(selector)))
    expect(switched.map((rule) => rule.selector)).toEqual([])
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

// The opening (client feedback, 2026-12): acecc2c's split hero, the one the
// owner liked. Each half is a link across the whole opening, clipped at the
// seam, the registered number --s; in it its building, on a light sky or at
// night as the theme has it (ThemePicture), kept in its half by --xg and
// --xm; at its foot its words, on a wash of the ground. The smoke run
// measures it in Chrome.
describe('the opening', () => {
  it('is one screen under the header, 640 px at least, split at --s', () => {
    expect(declaredFor('.hero')).toMatchObject({
      '--s': '.5',
      '--xg': 'min(0px, max(calc((var(--s) - 1) * 100cqw), calc(var(--s) * 50cqw - 68cqw)))',
      '--xm': 'min(calc(var(--s) * 100cqw), max(0px, calc((1 + var(--s)) * 50cqw - 73cqw)))',
      height: 'calc(max(640px, var(--screen-h)) - var(--header-h))',
      overflow: 'hidden',
      'container-type': 'inline-size',
    })
    const registered = atRulesOf(HOME).filter((atRule) => atRule.name === 'property' && atRule.params === '--s')
    expect(registered.map((atRule) => Object.fromEntries(atRule.declarations.map(({ prop, value }) => [prop, value]))))
      .toEqual([{ syntax: "'<number>'", inherits: 'true', 'initial-value': '.5' }])
  })

  it('lays each half across the whole opening, clipped at the seam, its building kept in it', () => {
    expect(declaredFor('.half')).toMatchObject({ position: 'absolute', inset: '0', display: 'grid', 'grid-template-rows': 'minmax(0, 1fr) auto' })
    expect(declaredFor('.half--gr')['clip-path']).toBe('inset(0 calc((1 - var(--s)) * 100%) 0 0)')
    expect(declaredFor('.half--mn')['clip-path']).toBe('inset(0 0 0 calc(var(--s) * 100%))')
    expect(declaredFor('.half--gr .half__media').transform).toBe('translateX(var(--xg))')
    expect(declaredFor('.half--mn .half__media').transform).toBe('translateX(var(--xm))')
  })

  it('runs the seam at --s, the opening’s whole height', () => {
    expect(declaredFor('.hero__seam')).toMatchObject({ top: '0', bottom: '0', width: '1px', 'margin-left': '-.5px', transform: 'translateX(calc(var(--s) * 100cqw))' })
  })

  // The header is in the flow, above the opening (src/root.jsx): an offset
  // that added its height, the bar's or the EU row's would count it twice.
  // The opening's screen takes it off, once.
  it('counts the header once: no offset adds it', () => {
    const opening = rules.filter((rule) => rule.selectors.some((selector) => /\.(hero|half)\b/.test(selector)))
    const adding = opening.flatMap((rule) => rule.declarations
      .filter(({ value }) => [...value.matchAll(/(^|\S)\s*var\(--(header|bar|eu)-h\)/g)].some(([, before]) => before !== '-'))
      .map(({ prop, value }) => `${rule.selector} { ${prop}: ${value} }`))
    expect(adding).toEqual([])
  })

  // acecc2c's framing, 62 % and 58 % down, but never above a roof: the
  // vertical position is also a length, the roof's height in the picture (a
  // share of its width, which covers the opening's) less 16 px, and the
  // larger of the two holds. Across, where a squarer window shows less of a
  // picture's width than the picture has, Golden Residence's peak stays where
  // a wide window has it, clear of the seam, and Многофамилна's pair inside
  // its half (acecc2c's 50 % and 70 % took them past the seam and the edge
  // at 1024 × 768). Measured on the renders, which the light and the night
  // picture share pixel for pixel: Golden Residence's roof peaks 136 px down
  // its 2400 × 1380, 2122 px across; Многофамилна's roofs stand 385 px down
  // its 2400 × 1465, its pair from 1350 to 2300 px across. So from 600 px of
  // window height, 1024 to 1920 px wide, both roofs are whole under 16 px of
  // picture or more, and no window leaves a gap at the picture's foot; and
  // in every window from 5:4 on, wider, the roofs are whole across too.
  it('frames the buildings as acecc2c did, their roofs whole under 16 px of picture', () => {
    const renders = {
      gr: { w: 2400, h: 1380, roof: 136, framing: [88, 62] },
      mn: { w: 2400, h: 1465, roof: 385, framing: [90, 58] },
    }
    for (const [half, { w, h, roof, framing }] of Object.entries(renders)) {
      const position = declaredFor(`.half--${half} .half__media img`)['object-position']
      const [, x, y, share] = /^(\d+)% max\((\d+)%, calc\(16px - ([\d.]+)cqw\)\)$/.exec(position) ?? []
      expect([Number(x), Number(y)], position).toEqual(framing)
      for (const width of [1024, 1280, 1366, 1440, 1536, 1680, 1920]) {
        for (const height of [600, 650, 700, 768, 800, 900, 1024, 1080, 1200]) {
          const at = `${half} at ${width} × ${height}`
          const opening = Math.max(640, height) - 76
          const scale = Math.max(width / w, opening / h)
          const overflow = opening - h * scale
          const top = Math.max((y / 100) * overflow, 16 - (share / 100) * width)
          expect(top + roof * scale, at).toBeGreaterThanOrEqual(15.5)
          expect(top, at).toBeGreaterThanOrEqual(overflow - 1e-9)
          if (width < 1.25 * height) continue
          // Across, at --s .5: the picture's left edge, and --xg or --xm.
          const left = (x / 100) * (width - w * scale)
          const across = (px) => left + px * scale
          if (half === 'gr') {
            const xg = Math.min(0, Math.max(-0.5 * width, 0.25 * width - 0.68 * width))
            expect(across(2122) + xg, at).toBeLessThanOrEqual(0.5 * width - 16)
          } else {
            const xm = Math.min(0.5 * width, Math.max(0, 0.75 * width - 0.73 * width))
            expect(across(1350) + xm, at).toBeGreaterThanOrEqual(0.5 * width)
            expect(across(2300) + xm, at).toBeLessThanOrEqual(width)
          }
        }
      }
    }
  })

  // The words' wash is the theme's ground, paper in light and black in dark
  // (--onyx, mixed), on their foot: it starts its padding above the name, so
  // a block that a reader spaces taller takes the wash up with it.
  it('washes the words with the ground, from the top of their block', () => {
    const foot = declaredFor('.half__foot')
    expect(foot['grid-row']).toBe('2')
    expect(foot.padding).toMatch(/^\d+px /)
    const WASH = /^linear-gradient\(180deg, transparent 0(px)?(, color-mix\(in srgb, var\(--onyx\) \d+%, transparent\) \d+px)+\)$/
    expect(foot.background).toMatch(WASH)
    expect(declaredFor(':root[data-theme="dark"] .half__foot').background).toMatch(WASH)
  })

  // Golden Residence at the left gutter, Многофамилна at the right one; each
  // within what shows of its half when the other one widens to .62.
  it('sets the words of each half at its own gutter, clear of the seam', () => {
    expect(declaredFor('.half__foot')).toMatchObject({ display: 'flex', padding: '110px var(--gut) clamp(24px, calc(var(--screen-h) * .044), 48px)' })
    expect(declaredFor('.half--mn .half__foot')['justify-content']).toBe('flex-end')
    expect(declaredFor('.half__info')['max-width']).toMatch(/^calc\(38cqw - var\(--gut\) - \d+px\)$/)
    // One column, no wider than the cap: what a reader spaces wider wraps
    // in it rather than widen it past the seam or the opening's edge.
    expect(declaredFor('.half__info')['grid-template-columns']).toBe('minmax(0, 1fr)')
    expect(declaredFor('.half--mn .half__info')).toMatchObject({ 'justify-items': 'end', 'text-align': 'right' })
  })

  // The name; the free count in the serif, green, beside its two lines, how
  // many of all and the place; the solid action, 46 px tall. The name, the
  // count and the action, and the name's and the action's margins, are about
  // a seventh smaller than at first, so more of the buildings shows (the
  // user, 2026-12-14: "a little bit smaller, so the images are more visible,
  // but dont make it too small"); the two small lines keep their sizes. The
  // count is a RollingNumber in both halves, so the two names stand on one
  // baseline.
  it('sets the words on a desktop: the name, the free count beside its two lines, the action', () => {
    expect(declaredFor('.half__name')).toMatchObject({ 'margin-bottom': '9px', 'font-family': 'var(--serif)', 'font-size': 'clamp(29px, 2.85vw, 48px)', 'line-height': '1' })
    expect(declaredFor('.half__count')).toMatchObject({ display: 'flex', 'align-items': 'center' })
    expect(declaredFor('.half__count .num')).toMatchObject({ color: 'var(--status-free-ink)', 'font-family': 'var(--serif)', 'font-size': 'clamp(43px, 3.6vw, 58px)' })
    expect(declaredFor('.half__of')).toMatchObject({ display: 'block', 'font-size': '18px', 'font-weight': '600' })
    expect(declaredFor('.half__place')).toMatchObject({ 'font-size': '16px' })
    expect(declaredFor('.half__cta')).toMatchObject({ 'min-height': '46px', 'margin-top': '16px', 'font-size': '16px' })
    expect(declaredFor('.half__short').display).toBe('none')
  })

  // The action keeps its one line as the site sets its text, at every
  // desktop width and wherever the seam stands: the words' column is
  // narrowest at 901 px beside a 17 px scrollbar, and the action fits it
  // there with its own padding and the button's 12 px gap
  // (src/styles/diptych.css), so no width needs them closer. The label is
  // „Изберете апартамент“ at 16 px and 600 in the site's sans, 201.4 px as
  // Chrome sets it; the arrow is 18 px, the border 1 px. A reader's spacing
  // (WCAG 1.4.12) makes the label wider than the column: it wraps there, its
  // lines centred, as a phone's buttons do (src/styles/diptych.css).
  it('keeps the action on one line from 901 px, and wraps it in the words’ column when a reader spaces it wider', () => {
    const LABEL_PX = 202
    const ARROW_PX = 18
    const GAP_PX = 12
    const cta = declaredFor('.half__cta')
    expect(cta).toMatchObject({ 'white-space': 'normal', 'text-align': 'center', 'line-height': '1.25', padding: '8px 20px', 'font-size': '16px' })
    const [, share, room] = declaredFor('.half__info')['max-width'].match(/^calc\((\d+)cqw - var\(--gut\) - (\d+)px\)$/).map(Number)
    const gut = (width) => Math.min(60, Math.max(20, width * 0.036))
    const column = (width) => ((width - 17) * share) / 100 - gut(width) - room
    const line = (padding) => LABEL_PX + GAP_PX + ARROW_PX + 2 * padding + 2
    expect(line(parseFloat(cta.padding.split(' ')[1]))).toBeLessThanOrEqual(column(901))
  })

  // The place and its date (SplitHero.jsx), each whole, as the floor list
  // sets its statuses (src/explorer/floorList.css): the „·“ hangs in the gap
  // before the date, and where the date has to start a line of its own, the
  // dot falls outside the place's clipped box, so no line starts or ends
  // with it. The place's lines start at its left edge in both halves (the
  // count's text-align), so a date that starts a line starts there.
  it('sets the date after its place, its „·“ in the gap, gone where the date starts a line', () => {
    const place = declaredFor('.half__place')
    expect(place).toMatchObject({ display: 'flex', 'flex-wrap': 'wrap', 'column-gap': '.9em', overflow: 'clip' })
    expect(place).not.toHaveProperty('justify-content')
    expect(declaredFor('.half__count')['text-align']).toBe('left')
    expect(declaredFor('.half__place > span').position).toBe('relative')
    const dot = declaredFor('.half__dot')
    expect(dot).toMatchObject({ position: 'absolute', left: '-.6em' })
    expect(-parseFloat(dot.left)).toBeLessThan(parseFloat(place['column-gap']))
    // A phone changes only its size.
    expect(Object.keys(declaredFor('.half__place', [PHONE]))).toEqual(['font-size'])
  })
})

// Pointing at a half, or focusing it, widens it: the seam to .62 or .38
// over 0.9 s, the pictures with it, and the other half shades 40 % with the
// ground. Only where a pointer hovers and the halves sit side by side, and
// with motion: a tap, a pen, a phone and reduced motion keep them equal.
describe('pointing at a half', () => {
  const WIDEN = [NO_PREFERENCE, FINE_WIDE]

  it('moves the seam to .62 or .38 over .9 s, only with motion, a fine pointer and the halves side by side', () => {
    expect(declaredFor(':root.js .hero', WIDEN).transition).toBe('--s .9s var(--e-out)')
    expect(declaredFor(':root.js .hero:has(.half--gr:hover, .half--gr:focus-visible)', WIDEN)['--s']).toBe('.62')
    expect(declaredFor(':root.js .hero:has(.half--mn:hover, .half--mn:focus-visible)', WIDEN)['--s']).toBe('.38')
    const moving = rules.filter((rule) => valueOf(rule, '--s') !== undefined && rule.selector !== '.hero')
    for (const rule of moving) expect(rule.atRules, rule.selector).toEqual(WIDEN)
  })

  it('shades the other half 40 % with the ground', () => {
    expect(declaredFor('.half__shade')).toEqual({ position: 'absolute', inset: '0', 'pointer-events': 'none' })
    expect(declaredFor(':root.js .half__shade', WIDEN)).toEqual({ background: 'var(--onyx)', opacity: '0', transition: 'opacity .9s var(--e-out)' })
    expect(declaredFor(':root.js .hero:has(.half--gr:hover, .half--gr:focus-visible) .half--mn .half__shade', WIDEN).opacity).toBe('.4')
    expect(declaredFor(':root.js .hero:has(.half--mn:hover, .half--mn:focus-visible) .half--gr .half__shade', WIDEN).opacity).toBe('.4')
  })
})

// Phones (client feedback, 2026-12: the buildings first). The halves stack,
// two equal rows that fill the screen under the header, each its building's
// phone crop over the whole half and its words at the very bottom.
describe('the opening on a phone', () => {
  it('fills the screen under the header with two equal halves, 248 px tall at least', () => {
    expect(declaredFor('.hero', [PHONE])).toMatchObject({
      display: 'grid',
      'grid-template-rows': '1fr 1fr',
      height: 'auto',
      'min-height': 'calc(max(560px, var(--screen-h)) - var(--header-h))',
    })
    expect(declaredFor('.half', [PHONE])).toMatchObject({ position: 'relative', inset: 'auto', 'clip-path': 'none', 'min-height': '248px' })
    expect(declaredFor('.hero', [PHONE])).toMatchObject({ '--xg': '0px', '--xm': '0px' })
  })

  // The building's room above the words keeps a floor, so a half that a
  // reader's spacing makes taller grows, and both with it (the opening's
  // equal rows), rather than cutting its words.
  it('keeps its words at the very bottom of each half, which grows with them', () => {
    expect(declaredFor('.half', [PHONE])['grid-template-rows']).toMatch(/^minmax\(\d+px, 1fr\) auto$/)
    expect(declaredFor('.half__info', [PHONE])).toMatchObject({ 'grid-template-columns': 'minmax(0, 1fr) auto', 'max-width': 'none' })
  })

  // 320 × 568, the smallest screen the opening is drawn for, leaves each half
  // (568 − 64) / 2 = 252 px under the 64 px header. Multifamily's words take
  // five lines there: the name, then „16 свободни / от 144“ and its place,
  // two lines each beside „Вижте“. The building's floor, the foot's wash
  // above the words and the words themselves must fit in it, or the halves
  // grow past the screen.
  it('fits the building’s floor and the longest words into a half at 320 × 568', () => {
    const floor = parseFloat(declaredFor('.half', [PHONE])['grid-template-rows'].match(/^minmax\((\d+)px/)[1])
    const [above, , below] = declaredFor('.half__foot', [PHONE]).padding.split(' ').map(parseFloat)
    const words = 27 * 1.12 + 2 + 2 * 16.5 * 1.35 + 2 * 14.5 * 1.4
    expect(floor + above + words + below).toBeLessThanOrEqual((568 - 64) / 2)
  })

  // Upright, the crops: the whole roof at the top, then the floors down to
  // the words. On its side, a phone shows the wide picture, framed as on a
  // desktop, its roof 16 px down at least (above).
  it('frames each phone crop from its roof, and the wide picture as a desktop does', () => {
    expect(declaredFor('.half--gr .half__media img', [UPRIGHT])['object-position']).toBe('92% 0')
    expect(declaredFor('.half--mn .half__media img', [UPRIGHT])['object-position']).toBe('88% 0')
    for (const half of ['gr', 'mn']) {
      expect(rulesFor(rules, `.half--${half} .half__media img`).map((rule) => rule.atRules.join(' / ')), half).toEqual(['', UPRIGHT])
    }
  })

  // The name in 27 px, smaller only where „Многофамилна сграда“ would no
  // longer fit on one line (below 283 px); „69 свободни от 192“ in 16.5 px,
  // its first two words green and bold; the place in 14.5 px; and „Вижте →“
  // at the right of those two lines, 44 px tall at least.
  it('sets the words on a phone: 27 px, 16.5 px and 14.5 px, „Вижте“ at the right', () => {
    expect(declaredFor('.half__name', [PHONE])['font-size']).toBe('min(27px, calc((100cqw - 2 * var(--gut)) / 9))')
    expect(declaredFor('.half__count', [PHONE])).toMatchObject({ display: 'block', 'font-size': '16.5px' })
    expect(declaredFor('.half__count .num', [PHONE])).toMatchObject({ color: 'var(--status-free-ink)', 'font-family': 'inherit', 'font-size': 'inherit', 'font-weight': '700' })
    // No `font` shorthand on the count: it would reset the tabular figures
    // (.nums), and a narrow 1 would stand apart in its digit's column.
    for (const rule of rulesFor(rules, '.half__count .num')) expect(valueOf(rule, 'font'), rule.atRules.join(' / ')).toBeUndefined()
    expect(declaredFor('.half__of i', [PHONE])).toMatchObject({ color: 'var(--status-free-ink)', 'font-weight': '700' })
    expect(declaredFor('.half__place', [PHONE])['font-size']).toBe('14.5px')
    const cta = declaredFor('.half__cta', [PHONE])
    expect(parseFloat(cta['min-height'])).toBeGreaterThanOrEqual(44)
    expect(cta).toMatchObject({ 'grid-area': '2 / 2', 'align-self': 'end', 'justify-self': 'end' })
    expect(declaredFor('.half__long', [PHONE]).display).toBe('none')
    expect(declaredFor('.half__short', [PHONE]).display).toBe('inline')
  })

  it('lays the seam across, between the halves', () => {
    expect(declaredFor('.hero__seam', [PHONE])).toMatchObject({ top: '50%', bottom: 'auto', width: 'auto', height: '1px', transform: 'none' })
  })
})

// Spec §11: a link over positioned media carries its ring on an inset
// overlay, over what shows of the half (--s), from the opening's top. It runs
// over the picture too, so it lies on a band of the ground.
it('rings a focused half 4 px inside what shows of it, on a band of the ground', () => {
  expect(declaredFor('.half::after')).toMatchObject({ top: '0', bottom: '0', left: '0', width: 'calc(var(--s) * 100%)' })
  expect(declaredFor('.half--mn::after')).toMatchObject({ left: 'auto', right: '0', width: 'calc((1 - var(--s)) * 100%)' })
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

// The user's screenshot (2026-12-14): under 560 px the three facts stood in
// two columns, the third alone on its row. There each fact is a row of its
// own, its number in a column the three share and its words beside it, at a
// size a phone reads.
it('sets a fact to a row on a narrow phone, the numbers in one column, so none stands alone', () => {
  const NARROW = '@media (max-width: 560px)'
  expect(declaredFor('.facts-row', [NARROW])).toMatchObject({ 'grid-template-columns': 'max-content minmax(0, 1fr)', 'align-items': 'center' })
  expect(declaredFor('.facts-row > div', [NARROW]).display).toBe('contents')
  expect(declaredFor('.facts-row dd', [NARROW])).toMatchObject({ 'max-width': 'none', 'margin-top': '0', 'font-size': '15px' })
})

// Ruling C4.2: a @keyframes name is global, and the stylesheet loaded last
// wins for every rule that names it, so Home's own never share a name with
// Tailwind's (HeroTitle's `hero-rise`) or another stylesheet's.
it('names its keyframes apart from Tailwind’s and the site’s', () => {
  const keyframesOf = (path) => [...new Set(rulesOf(path).flatMap((rule) => rule.atRules)
    .filter((atRule) => atRule.startsWith('@keyframes ')).map((atRule) => atRule.slice('@keyframes '.length)))]
  const own = keyframesOf(HOME)
  expect(own).toEqual(expect.arrayContaining(['home-settle', 'home-info']))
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

describe('the services (spec §6.9; extract §4.11; client feedback 2026-12, §5.8)', () => {
  const widening = () => rules.filter((rule) => valueOf(rule, 'flex-grow'))
  const servicesRules = (pattern) => rules.filter((rule) => rule.selectors.some((selector) => pattern.test(selector)))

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

  it('sets the three columns in a row on the theme’s umber, as tall as what they hold', () => {
    expect(declaredFor('.svc__cols')).toMatchObject({ display: 'flex', background: 'var(--umber)' })
    expect(declaredFor('.svc__cols')).not.toHaveProperty('height')
    expect(declaredFor('.svc__col')).toMatchObject({ flex: '1 1 0', transition: 'flex-grow .8s var(--e-out)' })
  })

  // The photographs stand in frames of their own, in their own light, for
  // every visitor: nothing darkens, dims or hides one, at rest or under a
  // pointer, and none lies under the words.
  it('frames the photographs in their own light, at rest too', () => {
    const photos = servicesRules(/\.svc__(img|photo)/)
    expect(photos.length).toBeGreaterThan(2)
    for (const rule of photos) {
      expect(rule.selector, 'nothing over a photograph').not.toMatch(/::(before|after)/)
      for (const { prop, value } of rule.declarations) {
        expect(['filter', 'opacity', 'clip-path', 'visibility', 'z-index'], `${rule.selector} { ${prop} }`).not.toContain(prop)
        expect(value, `${rule.selector} { ${prop} }`).not.toBe('absolute')
      }
    }
    expect(declaredFor('.svc__img').overflow).toBe('hidden')
  })

  it('shows every sentence at rest', () => {
    for (const rule of servicesRules(/\.svc__d\b/)) {
      for (const { prop } of rule.declarations) expect(['opacity', 'transform', 'visibility'], `${rule.selector} { ${prop} }`).not.toContain(prop)
    }
  })

  // Review Focus 3, spec §2.2: the columns widen only for a pointer that
  // hovers, with the columns side by side, and only with motion; a tap, a
  // pen, a phone, reduced motion and Save-Data keep them equal.
  it('widens a column only on a fine pointer that hovers, side by side, with motion', () => {
    expect(widening().map((rule) => rule.selector)).toEqual([':root.js .svc__cols:hover .svc__col', ':root.js .svc__cols .svc__col:hover'])
    for (const rule of widening()) {
      expect(rule.atRules, rule.selector).toContain(FINE_WIDE)
      expect(rule.atRules, rule.selector).toContain(NO_PREFERENCE)
    }
    const [narrow, wide] = widening().map((rule) => Number(valueOf(rule, 'flex-grow')))
    expect(narrow).toBeLessThan(1)
    expect(wide).toBeGreaterThan(1)
  })

  // The sentence keeps the measure of a column at its narrowest, the two
  // beside the widened one, less its padding. So its lines never break anew
  // as the columns move, nor run past a narrow one's edge, and the photograph,
  // of a height of its own, never moves them up or down.
  it('holds the words still as the columns widen and narrow', () => {
    const [narrow, wide] = widening().map((rule) => Number(valueOf(rule, 'flex-grow')))
    const narrowest = (narrow / (2 * narrow + wide)) * 100
    expect(declaredFor('.svc__cols')['container-type']).toBe('inline-size')
    const [, share] = /^calc\(([\d.]+)cqi - 2 \* var\(--pad\)\)$/.exec(declaredFor('.svc__d').width)
    expect(Number(share)).toBeLessThanOrEqual(narrowest)
    expect(Number(share)).toBeGreaterThan(narrowest - 0.5)
    expect(declaredFor('.svc__col').padding).toMatch(/\) var\(--pad\) clamp\(/)
    expect(declaredFor('.svc__img').height).toMatch(/--screen-h/)
  })

  // What answers a pointer needs one that hovers, with the columns side by
  // side: the numeral brightens and the underline draws.
  it('answers a pointer only where a fine one hovers', () => {
    const answers = servicesRules(/\.svc__col:(hover|focus)/)
    expect(answers.length).toBeGreaterThan(2)
    for (const rule of answers) {
      expect(rule.atRules, rule.selector).toContain(FINE_WIDE)
      expect(rule.selector, 'a column is no stop for the keyboard').not.toMatch(/:focus/)
    }
    expect(declaredFor('.svc__col:hover .svc__n', [FINE_WIDE])).toEqual({ opacity: '1' })
    expect(declaredFor('.svc__col:hover::after', [FINE_WIDE])).toEqual({ transform: 'scaleX(1)' })
  })

  // Spec §5.8, ruling F13: without motion the columns stay equal and the
  // numeral and the underline only fade, over 0.25 s. Each fade's duration is
  // its own and important, so the reduced-motion clamp (src/index.css: 1 ms,
  // important, on every element) never cuts it: these rules are more
  // specific, and Home's stylesheet loads after the site's.
  it('only fades the numeral and the underline over 0.25 s without motion, past the reduced-motion clamp', () => {
    const fades = rules.filter((rule) => rule.selectors.every((selector) => selector.startsWith(':root:not(.js) .svc'))
      && rule.declarations.some(({ prop, value }) => prop === 'transition' && /\.25s/.test(value)))
    expect(fades.flatMap((rule) => rule.selectors).sort()).toEqual([':root:not(.js) .svc__col::after', ':root:not(.js) .svc__n'])
    for (const rule of fades) {
      const transition = rule.declarations.find(({ prop }) => prop === 'transition')
      expect(transition, rule.selector).toMatchObject({ value: 'opacity .25s var(--e-soft)', important: true })
      expect(rule.atRules, rule.selector).toEqual([])
    }
    expect(declaredFor(':root:not(.js) .svc__col:hover::after', [FINE_WIDE])).toEqual({ opacity: '1' })
  })

  // A phone's columns stack, each its photograph over its numeral and its
  // words side by side.
  it('stacks the columns on a phone, each photograph over its words', () => {
    expect(declaredFor('.svc__cols', [PHONE])['flex-direction']).toBe('column')
    expect(declaredFor('.svc__col + .svc__col', [PHONE])['border-top']).toBe('1px solid var(--brass)')
    expect(declaredFor('.svc__col', [PHONE])['grid-template-areas'].replace(/\s+/g, ' ')).toBe("'img img' 'n words'")
    expect(declaredFor('.svc__d', [PHONE]).width).toBe('auto')
  })
})

describe('the works (spec §6.10; extract §4.12)', () => {
  // A phone held upright stacks the section; on its side it has the halves
  // side by side, as a desktop.
  const STACKED = '@media (max-width: 900px) and (orientation: portrait)'
  const ON_ITS_SIDE = '@media (max-width: 900px) and (orientation: landscape)'

  // Spec §5.8: no sticky works media without motion. With it the chosen
  // work's cover stays on the screen while the list passes: beside the list,
  // or on a phone above it, under the header (the second review, 2026-12: a
  // tap on a phone changed a cover that was off the screen).
  it('keeps the media on the screen as the list passes, only with motion', () => {
    expect(declaredFor('.works__media')).toMatchObject({ position: 'relative', height: 'var(--screen-h)', background: 'var(--umber)' })
    const sticky = rules.filter((rule) => valueOf(rule, 'position') === 'sticky')
    expect(sticky.map((rule) => [rule.selector, rule.atRules])).toEqual([[':root.js .works__media', [NO_PREFERENCE]]])
    expect(valueOf(sticky[0], 'top')).toBe('0')
    // Stacked, the rows pass under it: it stands over them, below the bar,
    // and a row the keyboard reaches scrolls clear of it.
    expect(declaredFor(':root.js .works__media', [NO_PREFERENCE, STACKED])).toMatchObject({ top: 'var(--bar-h)', 'z-index': '1' })
    // A row going under the caption fades into the page's ground under its
    // foot, not cut across its name (the user's screenshot, 2026-12-14).
    expect(declaredFor(':root.js .works__media', [NO_PREFERENCE, STACKED])['box-shadow']).toMatch(/^0 \d+px \d+px -?\d+px var\(--onyx\)$/)
    expect(declaredFor(':root.js .works__items button', [NO_PREFERENCE, STACKED])['scroll-margin-top']).toBe('calc(var(--cover) + 60px)')
    // Under the list, a section's room on a phone (src/styles/diptych.css:
    // .sec), not 80 px of blank (the user, 2026-12-14).
    expect(declaredFor('.works__items', [STACKED]).margin).toBe('0 var(--gut) 56px')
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

  // Client feedback, 2026-12 (§5.8): the caption stands under the cover, on
  // the panel's own ground, never on the photograph. Its row keeps room for two
  // lines, so a work with a longer name moves neither the cover nor, on a
  // phone, the list under the finger; a reader's wider text spacing can still
  // make it taller, for nothing cuts it off.
  it('sets the caption under the cover, in a row of its own that two lines fit', () => {
    expect(declaredFor('.works__media')).toMatchObject({ display: 'grid', 'grid-template-rows': 'minmax(0, 1fr) auto' })
    expect(declaredFor('.works__frame').position).toBe('relative')
    for (const atRules of [[], [STACKED]]) {
      const caption = declaredFor('.works__cap', atRules)
      for (const prop of ['position', 'background', 'height', 'z-index']) expect(caption, prop).not.toHaveProperty(prop)
      expect(caption['min-height'], 'room for two lines').toBeTruthy()
    }
  })

  // The heading and its lead, then the cover over the list it belongs to, as
  // Контакти stacks its subjects. The cover is 3:2, near the photographs' own
  // shape, and two fifths of the screen at most, so the list has the larger
  // part of it. The flex column is what lets the cover stay for the whole list:
  // in a grid it could not leave its own row.
  it('stacks the heading, the cover and the list on a phone held upright', () => {
    expect(declaredFor('.works', [STACKED])).toMatchObject({ display: 'flex', 'flex-direction': 'column', '--cover': 'min(calc(100vw * 2 / 3), calc(var(--screen-h) * .4))' })
    expect(declaredFor('.works__list', [STACKED]).display).toBe('contents')
    expect(declaredFor('.works__media', [STACKED])).toMatchObject({ height: 'auto', 'grid-template-rows': 'var(--cover) auto' })
    const order = (selector) => Number(declaredFor(selector, [STACKED]).order)
    const places = ['.works__list .h2', '.works__list .lead', '.works__media', '.works__items'].map(order)
    expect(places).toEqual([...places].sort((a, b) => a - b))
    expect(new Set(places).size).toBe(4)
  })

  it('sets a phone on its side as a desktop, the seam between the halves', () => {
    expect(declaredFor('.works', [ON_ITS_SIDE])['grid-template-columns']).toBe('1fr 1fr')
    expect(declaredFor('.works > .seam', [ON_ITS_SIDE]).display).toBe('block')
    for (const selector of ['.works__media', '.works__cap', '.works__list']) {
      expect(rulesFor(rules, selector).filter((rule) => rule.atRules.includes(PHONE)).map((rule) => rule.selector), selector).toEqual([])
    }
  })

  // The places and „груб строеж“: 14 and 13 px at least, for readers who need
  // them larger.
  it('sets a work’s place no smaller than 14 px', () => {
    expect(Number.parseFloat(declaredFor('.works__items .small')['font-size'])).toBeGreaterThanOrEqual(14)
    expect(Number.parseFloat(declaredFor('.works__items .tag')['font-size'])).toBeGreaterThanOrEqual(13)
  })
})

// The teaser is the floor picker (client feedback 2026-12, B4), whose rules
// are src/explorer/floorPicker.css's and floorList.css's, as on Golden
// Residence's page.

// Spec §6.11: the stale-data notice stands over the picker as it stands over
// Golden Residence's explorer (src/explorer/explorer.css: .explorer .stale):
// flush with the gutter, in 16 px (the sizes ruling, 2026-12-08), 24 px over
// the block tabs. Its own stylesheet (src/explorer/staleNotice.css, with the
// facade's chunk) loads after Home's and sets the notice's margin whole, so
// the teaser's rule outweighs it, as Продажби's and Контакти's do (final
// review, W5).
it('sets the teaser’s stale-data notice over the picker as the explorer’s, over the notice’s own margin', () => {
  const explorer = rulesFor(rulesOf('src/explorer/explorer.css'), '.explorer .stale')
  expect(declaredFor('.teaser .teaser__notice')).toEqual(Object.fromEntries(explorer[0].declarations.map(({ prop, value }) => [prop, value])))
  expect(declaredFor('.teaser .teaser__notice')).toMatchObject({ margin: '0 var(--gut) 24px', 'font-size': '16px', 'text-align': 'left' })
  expect(rulesFor(rules, '.teaser__notice')).toEqual([])
  const own = rulesFor(rulesOf('src/explorer/staleNotice.css'), '.stale').filter((rule) => valueOf(rule, 'margin') !== undefined)
  expect(own.map((rule) => valueOf(rule, 'margin'))).toEqual(['0 auto 18px'])
  expect(outweighs('.teaser .teaser__notice', '.stale')).toBe(true)
})

// Its phone a target 44 px tall, as over the explorer (explorer.css:
// .explorer .stale__tel): inline in the notice's 16 px line it was 22 px
// (B4 fix round 1).
it('gives the teaser’s notice’s phone a target 44 px tall, as the explorer’s', () => {
  const explorer = rulesFor(rulesOf('src/explorer/explorer.css'), '.explorer .stale__tel')
  expect(declaredFor('.teaser .stale__tel')).toEqual(Object.fromEntries(explorer[0].declarations.map(({ prop, value }) => [prop, value])))
  expect(declaredFor('.teaser .stale__tel')).toMatchObject({ display: 'inline-block', margin: '-10px 0', padding: '10px 0' })
  expect(outweighs('.teaser .stale__tel', '.stale__tel')).toBe(true)
})

// Under the picker, the link to the list of every apartment: the site's link
// action (Button's `link`, src/styles/diptych.css), whose hit box is 44 px
// at least, in 17 px, flush with the picker's gutter.
it('sets the link to the list under the picker in 17 px, at the gutter', () => {
  expect(declaredFor('.teaser__all')).toMatchObject({ margin: '40px var(--gut) 0' })
  expect(declaredFor('.teaser__all .link')['font-size']).toBe('17px')
  const site = rulesOf('src/styles/diptych.css')
  expect(rulesFor(site, '.link::before').map((rule) => valueOf(rule, 'inset'))).toEqual(['min(0px, (100% - 44px) / 2)'])
})

// Spec §2.2: every :hover rule of Home's needs a pointer that hovers, so a
// tap never leaves one behind.
it('keeps every :hover rule where a fine pointer hovers', () => {
  const hovers = rules.filter((rule) => rule.selector.includes(':hover'))
  expect(hovers.length).toBeGreaterThan(0)
  for (const rule of hovers) expect(rule.atRules.join(' '), rule.selector).toMatch(/\(hover: hover\) and \(pointer: fine\)/)
})
