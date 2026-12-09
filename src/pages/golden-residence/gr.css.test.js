import { firstViewportMotionProblems, NO_PREFERENCE, rulesFor, rulesOf, valueOf } from '../../test/css'

// src/pages/golden-residence/gr.css: the Golden Residence page's hero, story,
// gallery and parking (spec §5.5, §5.8, §6.14–6.18). jsdom applies no
// CSS, so these read the rules (src/test/css.js).

const GR = 'src/pages/golden-residence/gr.css'
const rules = rulesOf(GR)
const PHONE = '@media (max-width: 900px)'
const WIDE = '@media (min-width: 901px)'
const FINE = '@media (hover: hover) and (pointer: fine)'
// The first viewport's blocks: the hero and its facts.
const HERO = '.grhero, .fact'

// What the rules for `selector` inside exactly these at-rules declare,
// together, later over earlier.
function declaredFor(selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

describe('the hero’s entrance (spec §5.5)', () => {
  // Every rule that declares an animation starts with :root.js and sits
  // inside @media (prefers-reduced-motion: no-preference); outside @keyframes
  // and that media query, no rule for the hero declares opacity: 0,
  // visibility: hidden, a translateY(…) or a scale…(…).
  it('plays only under the gate, its starting states in the keyframes', () => {
    expect(firstViewportMotionProblems(GR, HERO)).toEqual([])
  })

  // The image settles from 1.12, the two words of the title rise, the
  // address, the facts, the status bar with its words and the actions come
  // up, each from --arrive.
  it('animates what spec §5.5 animates, each from --arrive', () => {
    const animated = [
      ':root.js .grhero__settle',
      ':root.js .grhero__title .split-line',
      ':root.js .grhero__addr',
      ':root.js .fact',
      ':root.js .grhero__mix',
      ':root.js .grhero__actions > *',
    ]
    for (const selector of animated) {
      const [rule] = rulesFor(rules, selector).filter((r) => valueOf(r, 'animation'))
      expect(rule, selector).toBeDefined()
      expect(valueOf(rule, 'animation-delay'), selector).toMatch(/^(calc\()?var\(--arrive\)/)
    }
    expect(valueOf(rulesFor(rules, ':root.js .grhero__settle')[0], 'animation')).toMatch(/^gr-settle 1\.4s var\(--e-out\) both$/)
    expect(valueOf(rulesFor(rules, ':root.js .grhero__title .split-line')[0], 'animation')).toMatch(/^gr-rise \.9s var\(--e-out\) both$/)
  })

  // Spec §5.5: the starts of the entrance's parts. The page comes in the same
  // way however it is reached: the hero move from Home, which landed on its
  // picture already in place, is gone.
  it('starts the entrance as spec §5.5 says, the same for every arrival', () => {
    expect(declaredFor('.grhero')).toMatchObject({ '--gr-addr': '.25s', '--gr-title': '.3s', '--gr-facts': '.5s', '--gr-mix': '.6s', '--gr-actions': '.7s' })
    expect(rules.filter((rule) => rule.selector.includes('data-arrive')).map((rule) => rule.selector)).toEqual([])
  })

  // Spec §5.5: the LCP image is never faded; it only settles in scale.
  it('never fades the picture', () => {
    const picture = rules.filter((rule) => rule.selectors.some((selector) => /\.grhero__(media|settle|night)/.test(selector)))
    for (const rule of picture) expect(valueOf(rule, 'opacity'), rule.selector).toBeUndefined()
    const settle = rules.filter((rule) => rule.atRules.at(-1) === '@keyframes gr-settle')
    expect(settle.flatMap((frame) => frame.declarations.map(({ prop }) => prop))).toEqual(['transform'])
  })

  // The pictures settle on a box of their own, which holds both themes'
  // pictures (ThemePicture): a picture the theme switch brings in never
  // replays the entrance, as one whose display: none ends would.
  it('settles the pictures on a box the theme never switches', () => {
    expect(declaredFor(':root.js .grhero__settle', [NO_PREFERENCE]).animation).toBe('gr-settle 1.4s var(--e-out) both')
    const switched = rules.filter((rule) => valueOf(rule, 'animation') && rule.selectors.some((selector) => /\b(picture|img)\b|\.only-|\.grhero__night/.test(selector)))
    expect(switched.map((rule) => rule.selector)).toEqual([])
  })
})

// Ruling F8: no shared element between pages, which would fade the LCP
// picture on its own.
it('names no view transition', () => {
  for (const rule of rules) expect(valueOf(rule, 'view-transition-name'), rule.selector).toBeUndefined()
})

// The day opening (client feedback, 2026-12): the picture under a light wash
// at the left, where the text stands on the theme's own ground.
const WASH = 'linear-gradient(90deg, color-mix(in srgb, var(--onyx) 97%, transparent) 0%, color-mix(in srgb, var(--onyx) 93%, transparent) 30%, color-mix(in srgb, var(--onyx) 55%, transparent) 46%, transparent 60%)'
// Every object-position a stylesheet gives the picture, whatever the screen.
const framingsOf = (sheet, selector) => rulesFor(sheet, selector).map((rule) => valueOf(rule, 'object-position')).filter(Boolean)

describe('the hero (client feedback 2026-12)', () => {
  it('washes the picture light under the text, with the theme’s ground', () => {
    expect(declaredFor('.grhero::after').background).toBe(WASH)
    for (const rule of rules.filter(({ selector }) => selector.includes('.grhero'))) {
      for (const { prop, value } of rule.declarations) expect(value, `${rule.selector} { ${prop} }`).not.toMatch(/rgba?\(|#[0-9a-f]{3}/i)
    }
  })

  // The day picture as before; the night one (gr-dusk, wider) further right,
  // so its tower stands clear of the text and whole wherever the window is
  // squarer than the picture. On a phone the night picture is its crop
  // (gr-dusk-m), from its top.
  it('frames the day picture as before, and the night one by its tower', () => {
    expect(declaredFor('.grhero')['min-height']).toBe('calc(max(640px, var(--screen-h)) - var(--header-h))')
    expect(framingsOf(rules, '.grhero__media img')).toEqual(['62% 10%'])
    expect(declaredFor('.grhero__media .grhero__night')['object-position']).toBe('80% 10%')
    expect(declaredFor('.grhero__media .grhero__night', [PHONE])['object-position']).toBe('50% 0')
  })

  // The day picture is 2222 × 1728, its roof's top 164 px down; the night
  // one 2400 × 1380, its roof's 136 px. Each covers the opening, so a wide,
  // low window hides the most of it: the share framed away above never
  // reaches the roof.
  it('keeps the whole roof under the header in any window, by day and at night', () => {
    const pictures = [
      { framing: framingsOf(rules, '.grhero__media img')[0], w: 2222, h: 1728, roof: 164 },
      { framing: declaredFor('.grhero__media .grhero__night')['object-position'], w: 2400, h: 1380, roof: 136 },
    ]
    for (const { framing, w, h, roof } of pictures) {
      const down = parseFloat(framing.split(' ')[1]) / 100
      for (const width of [901, 1440, 1920, 2560, 3440, 5120]) {
        const drawn = width * h / w
        expect(down * (drawn - (640 - 76)), `${framing} at ${width} × 640`).toBeLessThan(drawn * roof / h)
      }
    }
  })

  // 4.5:1 against the picture's worst pixel: the small text and the brass
  // word hold to 34 % of the width, ink to 48 %, in both themes. The second
  // action's words end 27 px inside its box.
  it('keeps every text on the washed part of the picture', () => {
    expect(declaredFor('.grhero__in')['--w']).toBe('calc(34cqw - var(--gut))')
    for (const part of ['.grhero__addr', '.grhero__facts', '.grhero__words']) expect(declaredFor(part)['max-width'], part).toBe('var(--w)')
    expect(declaredFor('.grhero__title')['font-size']).toBe('min(104px, calc(var(--w) / 3.4))')
    expect(declaredFor('.grhero__actions')).toMatchObject({ 'flex-wrap': 'wrap', 'max-width': 'calc(49.5cqw - var(--gut))' })
    expect(declaredFor('.grhero')['container-type']).toBe('inline-size')
  })

  // „Residence“ ends by --w, at 4.4:1 in places, and a reader's letter spacing
  // (WCAG 1.4.12) takes it further: the ground's halo keeps it readable over
  // the picture. On a phone it stands on the plain ground, where a halo would
  // show.
  it('holds the title’s brass word on a halo of the ground, over the picture only', () => {
    expect(declaredFor('.grhero__title em')['text-shadow']).toBeUndefined()
    expect(declaredFor('.grhero__title em', ['@media (min-width: 901px)'])['text-shadow']).toMatch(/^(0 0 [\d.]+em var\(--onyx\)(, )?)+$/)
  })

  // Three or four statuses take one line or two, by the width: the words keep
  // two lines' room before the data, and after it.
  it('keeps the status words’ room, so nothing moves when the data arrives', () => {
    expect(declaredFor('.grhero__words')).toMatchObject({ 'line-height': '24px', 'min-height': '50px', 'row-gap': '2px' })
    expect(declaredFor('.grhero__bar').height).toBe('8px')
  })

  it('repeats none of the hero’s own values in a low window', () => {
    const low = rules.filter(({ atRules }) => atRules.join() === '@media (min-width: 901px) and (max-width: 1240px) and (max-height: 780px)')
    expect(low.length).toBeGreaterThan(0)
    for (const { selector, declarations } of low) {
      for (const { prop, value } of declarations) expect(value, `${selector} { ${prop} }`).not.toBe(declaredFor(selector)[prop])
    }
  })

  it('sets the actions 58 px tall, in 17 px', () => {
    expect(declaredFor('.grhero__actions .btn')).toMatchObject({ 'min-height': '58px', 'font-size': '17px' })
  })

  it('puts the text under the picture on a phone, with no wash, the picture giving way on a short screen', () => {
    expect(declaredFor('.grhero::after', [PHONE]).display).toBe('none')
    expect(declaredFor('.grhero__media', [PHONE])).toMatchObject({ position: 'relative', inset: 'auto' })
    expect(declaredFor('.grhero__media', [PHONE]).height).toMatch(/^clamp\(max\(\d+px, 26cqw\), calc\(var\(--screen-h\) - var\(--header-h\) - \d+px\), 78cqw\)$/)
  })

  // The title's word masks reach .14 em past their words (src/styles/
  // diptych.css: .line-mask), which may pass a narrow screen's edge.
  it('clips across, where a word mask’s room may pass the screen’s edge', () => {
    expect(declaredFor('.grhero')['overflow-x']).toBe('clip')
  })
})

describe('the story (spec §6.15, §5.8)', () => {
  // Spec §5.8: no sticky story without motion, and inline figures instead.
  it('keeps its picture beside the text only with motion and the halves side by side', () => {
    const sticky = rules.filter((rule) => valueOf(rule, 'position') === 'sticky')
    expect(sticky.map((rule) => [rule.selector, rule.atRules])).toEqual([[':root.js .story__pin', [NO_PREFERENCE, WIDE]]])
    expect(declaredFor(':root.js .story__pin', [NO_PREFERENCE, WIDE])).toMatchObject({ display: 'block', top: '0', height: 'var(--screen-h)' })
    expect(declaredFor('.story__pin').display).toBe('none')
  })

  it('shows the inline figures except beside the picture: on a phone, and without motion', () => {
    expect(declaredFor('.story__inline').display).toBe('block')
    expect(declaredFor(':root.js .story__inline', [NO_PREFERENCE, WIDE]).display).toBe('none')
    expect(declaredFor('.story__inline', [PHONE])['aspect-ratio']).toBe('4 / 3')
  })

  it('sets the first block one screen tall and the others .84 of it, beside the picture', () => {
    expect(declaredFor(':root.js .story__block', [NO_PREFERENCE, WIDE])['min-height']).toBe('calc(var(--screen-h) * .84)')
    expect(declaredFor(':root.js .story__block:first-child', [NO_PREFERENCE, WIDE])['min-height']).toBe('var(--screen-h)')
  })

  // Spec §11, WCAG 1.4.12: with a reader's text spacing, „500 м“ and
  // „метростанция“ side by side are 320 px, wider than a 320 px phone's line,
  // and the page widened under the fixed header. The line goes under the
  // figure then; at the site's spacing the two still fit side by side.
  it('takes „до метростанция“ under „500 м“ once the two no longer fit side by side', () => {
    expect(declaredFor('.metro')['flex-wrap']).toBe('wrap')
    expect(declaredFor('.metro p').flex).toBe('1 1 0')
  })
})

// The gallery's own rules are its component's, a gallery of spreads
// (src/components/gallery/spreads.css.test.js); here, how this page frames
// its renders.
it('frames the gallery’s renders, each its spread half’s photo class', () => {
  expect(declaredFor('.gal__photo--corner')['object-position']).toBe('50% 40%')
  expect(declaredFor('.gal__photo--dusk')['object-position']).toBe('18% 60%')
})

// Spec §4: the story's seam shows only beside its picture half, with motion.
it('hides the story’s seam wherever its halves are not side by side', () => {
  expect(declaredFor('.story > .seam').display).toBe('none')
  expect(rules.filter((rule) => rule.selectors.includes(':root.js .story > .seam')).map((rule) => [valueOf(rule, 'display'), rule.atRules]))
    .toEqual([['block', [NO_PREFERENCE, WIDE]]])
})

describe('the garages and parking places (spec §6.18)', () => {
  // The size the blocks' names had (src/explorer/blockGrid.css, which this
  // page no longer loads).
  it('sets each half’s name in the serif', () => {
    expect(declaredFor('.blk__name')).toEqual({ 'font-family': 'var(--serif)', 'font-size': 'clamp(52px, 5.2vw, 88px)', 'font-weight': '500', 'line-height': '.9' })
  })

  // Client feedback 2026-12 (B4): no squares. The bar and its words are the
  // floor rows' (src/explorer/floorList.css: .flr__bar, .flr__words, whose
  // statuses' patterns tell blocked from the rest without colour), in a box
  // of their own, the list's column: a grid item of the half, so the rows'
  // grid areas, which this grid doesn't have, place nothing. Before the data
  // the words („— свободни“) keep two lines' room, the most that four
  // statuses take at 320 px, so nothing moves when the data comes.
  it('sets the bar and its words in the list’s column, the words’ room kept before the data', () => {
    expect(declaredFor('.park')).toMatchObject({ background: 'var(--umber)' })
    expect(declaredFor('.park__mix')).toMatchObject({ width: '100%', 'max-width': declaredFor('.park details')['max-width'] })
    expect(declaredFor('.park__words')).toMatchObject({ 'min-height': '2lh', 'margin-top': '12px' })
    const flr = rulesOf('src/explorer/floorList.css')
    expect(rulesFor(flr, '.flr__bar').map((rule) => valueOf(rule, 'height'))).toEqual(['12px'])
    expect(rulesFor(flr, '.flr__words').map((rule) => valueOf(rule, 'line-height'))).toEqual(['1.4'])
    expect(rules.filter((rule) => rule.selector.includes('park__cells'))).toEqual([])
  })

  // Sizes for older readers (ruling, 2026-12-08): the list's summary is a
  // target 44 px tall at least, its text 16 px; the places in it 16 px too.
  it('makes the list’s summary a 44 px target in 16 px, and its places 16 px', () => {
    const summary = declaredFor('.park summary')
    expect(parseFloat(summary['min-height'])).toBeGreaterThanOrEqual(44)
    expect(summary).toMatchObject({ 'align-items': 'center', 'font-size': '16px' })
    expect(declaredFor('.park__list')['font-size']).toBe('16px')
  })
})

// Ruling F9, spec §11: nothing takes the site's focus ring away.
it('keeps the site’s focus ring on every control', () => {
  for (const rule of rules) {
    expect(valueOf(rule, 'outline'), rule.selector).not.toBe('none')
  }
})

// Spec §2.2: anything sized by the screen uses --screen-h, never vh or svh.
it('sizes nothing by vh or svh', () => {
  for (const rule of rules) {
    for (const { prop, value } of rule.declarations) expect(value, `${rule.selector} { ${prop} }`).not.toMatch(/\d(s|d|l)?vh\b/)
  }
})

// Spec §2.2: a hover effect needs a pointer that hovers, so a tap never
// leaves one behind.
// The squares' hover moved with them (src/explorer/blockGrid.css.test.js
// pins it, and counts it); any :hover rule this page gains needs one too.
it('keeps every :hover rule where a fine pointer hovers', () => {
  const hovers = rules.filter((rule) => rule.selector.includes(':hover'))
  for (const rule of hovers) expect(rule.atRules, rule.selector).toContain(FINE)
})
