import { firstViewportMotionProblems, NO_PREFERENCE, rulesFor, rulesOf, valueOf } from '../../test/css'

// src/pages/mnogofamilna/mn-block.css, a Многофамилна block page's own (spec
// M3 §6.5; the concept's css/mnogofamilna-block-a.css): the head and its
// entrance. The floors are the floor picker's (src/explorer/floorPicker.css),
// the block's half of the building mn-facade.css's (mn.css.test.js). jsdom
// applies no CSS, so these read the rules (src/test/css.js).

const PATH = 'src/pages/mnogofamilna/mn-block.css'
const rules = rulesOf(PATH)
const PHONE = '@media (max-width: 900px)'

// What the rules for `selector` inside exactly these at-rules declare,
// together, later over earlier.
function declaredFor(selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

// The building's long name keeps whole at 320 px, in a reader's text spacing
// too.
it('sets the title smaller on a phone', () => {
  expect(declaredFor('.mbp .bp__title', [PHONE])['font-size']).toBe('clamp(34px, 10.6vw, 52px)')
})

describe('the head’s entrance (Diptych §5.5, M3 §4.2)', () => {
  // Every rule that declares an animation starts with :root.js and sits
  // inside @media (prefers-reduced-motion: no-preference); outside @keyframes
  // and that media query, nothing in the head declares opacity: 0,
  // visibility: hidden, a translateY(…) or a scale…(…).
  it('plays only under the gate, its starting states in the keyframes', () => {
    expect(firstViewportMotionProblems(PATH, '.mbp, .mbh, .bp')).toEqual([])
  })

  // The other block's page, which the block tabs bring without the doors
  // (FloorPickerView.jsx: arrive 'cut'), is the same page at another block:
  // its head is there at once, as its tabs, its building and its floors are.
  it('plays none as the block tabs bring the other block’s page', () => {
    const moving = rules.filter((rule) => ![undefined, 'none'].includes(valueOf(rule, 'animation'))).flatMap((rule) => rule.selectors)
    expect(moving).toHaveLength(5)
    const still = rules.filter((rule) => valueOf(rule, 'animation') === 'none')
    expect(still).toHaveLength(1)
    expect(still[0].atRules).toEqual([NO_PREFERENCE])
    expect(still[0].selectors).toEqual(moving.map((selector) => selector.replace(':root.js ', ':root.js [data-arrive="cut"] ')))
  })

  it('animates the head from --arrive', () => {
    const animated = rules.filter((rule) => valueOf(rule, 'animation') && valueOf(rule, 'animation') !== 'none')
    expect(animated.length).toBeGreaterThan(0)
    for (const rule of animated) {
      expect(rule.atRules, rule.selector).toEqual([NO_PREFERENCE])
      expect(valueOf(rule, 'animation-delay'), rule.selector).toMatch(/^(calc\()?var\(--arrive\)/)
    }
  })

  // The concept's title rises line by line, 0.1 s apart
  // (js/mnogofamilna-block-a.js:101-102; M3's deferred minor,
  // MnBlockPage.jsx:98-99). Its words stand in masks side by side
  // (MnBlockPage.jsx), so it breaks as it always did; each mask rises --n
  // lines late, by the line its words stand on at each width: „Многофамилна“
  // | „сграда, блок А“ up to 528 px and from 901 to 1840 px, „Многофамилна
  // сграда,“ | „блок А“ from 529 and from 1841 px, one line from 688 to 900
  // and from 2349 px (measured in Chrome with the page's faces).
  it('rises the title line by line, 0.1 s apart', () => {
    expect(declaredFor('.mbp .bp__title .line-mask').display).toBe('inline-block')
    expect(declaredFor('.mbp .bp__title .line-mask + .line-mask')['--n']).toBe('1')
    const sameLine = '@media (min-width: 529px) and (max-width: 900px), (min-width: 1841px)'
    const oneLine = '@media (min-width: 688px) and (max-width: 900px), (min-width: 2349px)'
    expect(declaredFor('.mbp .bp__title .line-mask:nth-child(2)', [sameLine])['--n']).toBe('0')
    expect(declaredFor('.mbp .bp__title .line-mask:nth-child(3)', [oneLine])['--n']).toBe('0')
    // The overrides come after the rule they override, at its weight.
    const order = (selector) => rules.findIndex((rule) => rule.selectors.includes(selector))
    expect(order('.mbp .bp__title .line-mask:nth-child(2)')).toBeGreaterThan(order('.mbp .bp__title .line-mask + .line-mask'))
    for (const part of ['.line-mask', '.split-line']) {
      expect(declaredFor(`:root.js .mbp .bp__title ${part}`, [NO_PREFERENCE])['animation-delay']).toBe('calc(var(--arrive) + .15s + var(--n, 0) * .1s)')
    }
  })

  // Keyframe names never clash with Tailwind's (ruling C4.2), nor with the
  // main page's (mn.css), which can be in the page as the doors close.
  it('names its keyframes for the block page', () => {
    const names = rules.flatMap((rule) => rule.atRules.filter((at) => at.startsWith('@keyframes')).map((at) => at.slice(11)))
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) expect(name).toMatch(/^mnb-/)
  })
})

// Spec M3 §4.1: from 901 px the head keeps out of the page's gutter, by the
// site's rule for every hinge (src/styles/diptych.css; M3 ruling T5d), which
// the page leaves to it.
it('leaves the head’s gutter to the site’s hinge rule', () => {
  const own = rules.filter((rule) => rule.selectors.some((selector) => /\.hinge\b/.test(selector)))
  expect(own.map((rule) => rule.selector)).toEqual([])
})

// Sizes that set the page's length come from --screen-h (Global
// Constraints): never vh or svh.
it('sizes nothing in vh or svh', () => {
  for (const rule of rules) {
    for (const { prop, value } of rule.declarations) expect(`${rule.selector} { ${prop}: ${value} }`).not.toMatch(/\d(s|d|l)?vh\b/)
  }
})
