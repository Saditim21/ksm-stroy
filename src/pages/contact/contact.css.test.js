import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cwd } from 'node:process'
import { firstViewportMotionProblems, NO_PREFERENCE, outweighs, rulesFor, rulesOf, valueOf } from '../../test/css'

// src/pages/contact/contact.css, Контакти's own (spec M3/M4 §7.3; Diptych
// §5.5, §11): its opening's entrance, the form's sticky picture, the
// subject's picture opening from the seam, the construction group's fold,
// the offices and the phones. jsdom applies no CSS, so these read the rules
// (src/test/css.js).

const PAGE = 'src/pages/contact/contact.css'
const rules = rulesOf(PAGE)
const PHONE = '@media (max-width: 900px)'
const DESKTOP = '@media (min-width: 901px)'
const FINE_POINTER = '@media (hover: hover) and (pointer: fine)'

// What the rules for `selector` inside exactly these at-rules declare,
// together, later over earlier.
function declaredFor(selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

const animationOf = (selector) => rulesFor(rules, selector).find((rule) => valueOf(rule, 'animation') || valueOf(rule, 'animation-name'))
const keyframes = (name) => rules.filter((rule) => rule.atRules.at(-1) === `@keyframes ${name}`)

describe('the opening’s motion (Diptych §5.5, M3/M4 §4.2)', () => {
  // Every rule that declares an animation starts with :root.js and sits
  // inside @media (prefers-reduced-motion: no-preference); outside @keyframes
  // and that media query, nothing in the opening declares opacity: 0,
  // visibility: hidden, a translateY(…) or a scale…(…).
  it('plays the opening only under the gate, its starting states in the keyframes', () => {
    expect(firstViewportMotionProblems(PAGE, '.reach')).toEqual([])
  })

  // Spec §7.3: the seam draws down, the H1's lines rise from their masks,
  // 0.1 s apart, and the answer follows down the seam, each from --arrive.
  it('draws the seam, raises the lines and brings the answer down the seam, from --arrive', () => {
    const seam = animationOf(':root.js .reach > .seam')
    expect(valueOf(seam, 'animation')).toBe('contact-draw 1.3s var(--e-out) both')
    expect(valueOf(seam, 'animation-delay')).toBe('var(--arrive)')
    const lines = animationOf(':root.js .reach__h1 .split-line')
    expect(valueOf(lines, 'animation')).toBe('contact-rise .9s var(--e-out) both')
    expect(valueOf(lines, 'animation-delay')).toBe('calc(var(--arrive) + .12s + var(--n, 0) * .1s)')
    expect(valueOf(animationOf(':root.js .reach__a > *'), 'animation-delay')).toBe('calc(var(--arrive) + .42s + var(--i, 0) * .09s)')
    for (const selector of [':root.js .reach > .seam', ':root.js .reach__h1 .line-mask', ':root.js .reach__h1 .split-line', ':root.js .reach__lead', ':root.js .reach__a > *']) {
      const rule = animationOf(selector)
      expect(rule, selector).toBeDefined()
      expect(rule.atRules, selector).toEqual([NO_PREFERENCE])
      expect(valueOf(rule, 'animation-delay'), selector).toMatch(/^(calc\()?var\(--arrive\)/)
    }
    expect(keyframes('contact-rise')[0].declarations).toEqual([{ prop: 'transform', value: 'translateY(112%)', important: false }])
  })

  // Keyframe names never clash with Tailwind's (ruling C4.2).
  it('names its keyframes for the page', () => {
    const names = rules.flatMap((rule) => rule.atRules.filter((at) => at.startsWith('@keyframes')).map((at) => at.slice(11)))
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) expect(name).toMatch(/^contact-/)
  })
})

// Spec §4.1: the H1 reads across the seam at --fs-slogan; no heading
// outsizes its section's h2, so the cities stand at the h2's own size.
it('sets the H1 at the slogan’s size, and the cities at their section’s h2’s', () => {
  expect(declaredFor('.reach__h1')['font-size']).toBe('var(--fs-slogan)')
  expect(declaredFor('.office__city')['font-size']).toBe('var(--fs-h2)')
  expect(declaredFor('.office__city', [PHONE])['font-size']).toBeUndefined()
})

// Global Constraints: sizes that set the page's length come from --screen-h.
it('sizes nothing in vh or svh', () => {
  for (const rule of rules) {
    for (const { prop, value } of rule.declarations) expect(`${rule.selector} { ${prop}: ${value} }`).not.toMatch(/\d(s|l|d)?vh\b/)
  }
})

// Spec §11, ruling F9: the radio is visually hidden, so its row carries the
// site's ring (2 px ivory, 3 px off), Highlight under forced colours; no rule
// takes a ring away.
it('rings the subject’s row as the keyboard reaches its radio, and takes no ring away', () => {
  expect(declaredFor('.subj__opt:has(:focus-visible)')).toMatchObject({ outline: '2px solid var(--ivory)', 'outline-offset': '3px' })
  expect(declaredFor('.subj__opt:has(:focus-visible)', ['@media (forced-colors: active)'])['outline-color']).toBe('Highlight')
  for (const rule of rules) {
    for (const { prop, value } of rule.declarations) {
      if (prop.startsWith('outline')) expect(`${rule.selector} { ${prop}: ${value} }`).not.toMatch(/none|\b0(px)?\b/)
    }
  }
})

// Diptych §5.8: the subjects' picture is sticky only where motion is
// allowed, and side by side; held, the picture starts below the whole header.
it('pins the picture only with motion, on a desktop', () => {
  expect(declaredFor(':root.js .ask__media', [NO_PREFERENCE, DESKTOP])).toMatchObject({ position: 'sticky', top: '0' })
  expect(rulesFor(rules, '.ask__media').every((rule) => valueOf(rule, 'position') !== 'sticky')).toBe(true)
  expect(declaredFor(':root[data-eu-hold] .ask__frame', [DESKTOP]).top).toBe('var(--header-h)')
})

// Spec §5.2, §5.3, Diptych §9: the stale-data notice sits under the subjects
// as they are set, against the seam on a desktop and flush with the legend on
// a phone; its words and its phone are the component's own stylesheet's
// (src/explorer/staleNotice.css).
it('sets the stale-data notice under the subjects, as they are set', () => {
  expect(declaredFor('.subj .subj__notice')).toMatchObject({ margin: '14px 0 0', padding: '0', 'text-align': 'right' })
  expect(declaredFor('.subj .subj__notice', [PHONE])['text-align']).toBe('left')
})

// Spec §7.3: the visitor's subject opens its picture from the seam (the left
// half's right edge), 1 s; on a phone from the band's foot; at once without
// motion.
it('opens the chosen picture from the seam in 1 s, only with motion', () => {
  const opening = animationOf(':root.js .plate.is-opening')
  expect(opening.atRules).toEqual([NO_PREFERENCE])
  expect(valueOf(opening, 'animation')).toBe('contact-open 1s var(--e-io) both')
  // Both ends are shapes, so the clip moves (clip-path cannot interpolate to
  // none: it would flip half-way).
  expect(keyframes('contact-open').map((frame) => [frame.selector, valueOf(frame, 'clip-path')])).toEqual([['from', 'inset(0 0 0 100%)'], ['to', 'inset(0 0 0 0)']])
  expect(declaredFor(':root.js .plate.is-opening', [NO_PREFERENCE, PHONE])['animation-name']).toBe('contact-open-up')
  expect(keyframes('contact-open-up').map((frame) => [frame.selector, valueOf(frame, 'clip-path')])).toEqual([['from', 'inset(100% 0 0 0)'], ['to', 'inset(0 0 0 0)']])
})

// Spec §7.3: the construction group folds open and closed in 0.55 s, and
// clips only while it folds, so no ring is cut once it is open (ruling F9).
it('folds the construction group in 0.55 s, clipping only while it folds', () => {
  expect(valueOf(animationOf(':root.js .fold.is-opening'), 'animation')).toBe('contact-fold-open .55s var(--e-out) both')
  expect(valueOf(animationOf(':root.js .fold.is-closing'), 'animation')).toBe('contact-fold-close .55s var(--e-out) forwards')
  expect(keyframes('contact-fold-open')[0].declarations).toEqual(expect.arrayContaining([{ prop: 'grid-template-rows', value: '0fr', important: false }]))
  expect(declaredFor('.fold__in')).toEqual({ 'min-height': '0' })
  expect(declaredFor(':root.js .fold.is-opening > .fold__in', [NO_PREFERENCE]).overflow).toBe('hidden')
})

// Spec §2.2: hover belongs to pointers that hover.
it('hovers only where a pointer hovers', () => {
  for (const rule of rules.filter(({ selector }) => selector.includes(':hover'))) expect(rule.atRules, rule.selector).toContain(FINE_POINTER)
})

// M3/M4 §4.1: the halves stack on a phone, the seams hide and the second
// half takes the brass rule.
it('stacks the halves on a phone, each second half under a brass rule', () => {
  expect(declaredFor('.reach', [PHONE])['grid-template-columns']).toBe('1fr')
  expect(declaredFor('.reach > .seam', [PHONE]).display).toBe('none')
  expect(declaredFor('.reach__a', [PHONE])['border-top']).toBe('1px solid var(--brass)')
  expect(declaredFor('.ask__grid > .seam', [PHONE]).display).toBe('none')
  expect(declaredFor('.ask__fields', [PHONE])['border-top']).toBe('1px solid var(--brass)')
  expect(declaredFor('.doorway', [PHONE])['grid-template-columns']).toBe('1fr')
})

// The subjects take the theme's values: contact.css keeps no copy of a theme's
// palette (src/index.css holds them).
it('leaves the subjects to the theme', () => {
  const css = readFileSync(join(cwd(), PAGE), 'utf8')
  expect(css).not.toContain('data-theme')
})

// Client feedback, 2026-12: the pictures stand undimmed and unveiled, and the
// subjects stand under them, on the panel's own ground, at every width. No
// picture's own words lie on it either: each strip's name is under it.
it('stands the subjects under their picture, never on it, and dims no picture', () => {
  expect(declaredFor('.ask__frame')).toMatchObject({ display: 'grid', 'grid-template-rows': 'minmax(0, 1fr) auto', background: 'var(--umber)' })
  expect(rulesFor(rules, '.ask__frame::after')).toEqual([])
  expect(declaredFor('.ask__plates')).toMatchObject({ position: 'relative', overflow: 'hidden' })
  expect(declaredFor('.subj').position).not.toBe('absolute')
  expect(declaredFor('.plate--build')).toMatchObject({ 'grid-template-columns': 'repeat(3, minmax(0, 1fr))', 'grid-template-rows': 'minmax(0, 1fr) auto' })
  expect(declaredFor('.strip')['grid-template-rows']).toBe('subgrid')
  expect(declaredFor('.strip figcaption').position).toBeUndefined()
  // „строителство“ in a third of a 320 px phone, with the reader's own letter
  // spacing (WCAG 1.4.12): it breaks rather than run under the next still.
  expect(declaredFor('.strip figcaption')['overflow-wrap']).toBe('anywhere')
  for (const rule of rules) {
    for (const { prop, value } of rule.declarations) {
      expect(`${rule.selector} { ${prop}: ${value} }`).not.toMatch(/brightness|text-shadow|rgba\(14, ?13, ?11/)
    }
  }
})

// The panel stays beside the form, so it is never taller than the screen: on a
// window 430 to 620 px tall it was, and the subjects under its picture were
// off the screen while the form was filled in (the second review, 2026-12).
// 360 px is what the header and the four subjects take. A window too short
// for a picture over them shows the subjects alone, in the middle of the panel.
it('keeps every subject on a short screen, and the picture where there is room for it', () => {
  expect(declaredFor('.ask__media').height).toBe('max(var(--screen-h), 360px)')
  const SHORT = '@media (min-width: 901px) and (max-height: 519px)'
  expect(declaredFor('.ask__plates', [SHORT]).display).toBe('none')
  expect(declaredFor('.ask__frame', [SHORT])).toMatchObject({ 'grid-template-rows': 'none', 'align-content': 'center' })
})

// The free counts under the two buildings' names: 14 px at least, for readers
// who need it larger.
it('sets the subjects’ counts no smaller than 14 px', () => {
  expect(Number.parseFloat(declaredFor('.subj__meta')['font-size'])).toBeGreaterThanOrEqual(14)
})

// The construction group's two selects stand side by side only where each
// shows its longest option whole in the form's 17 px: 294.5 px for „Архитектурно
// проектиране“ with its box, 235.2 for „500 000 – 1 000 000 лв.“ (measured in
// Chrome), of the 538 the form gives them from 1340 px up. Under that, one
// stands over the other.
it('gives each of its selects room for its longest option', () => {
  const columns = declaredFor('.ask .ask__kinds')['grid-template-columns']
  expect(outweighs('.ask .ask__kinds', '.form__row')).toBe(true)
  const [kind, budget] = columns.match(/([\d.]+)fr/g).map(Number.parseFloat)
  expect(538 * kind / (kind + budget)).toBeGreaterThanOrEqual(294.5)
  expect(538 * budget / (kind + budget)).toBeGreaterThanOrEqual(235.2)
  expect(declaredFor('.ask .ask__kinds', ['@media (max-width: 1339px)'])['grid-template-columns']).toBe('1fr')
})

// The phones break at their spaces where a reader's own letter spacing (WCAG
// 1.4.12) leaves no room for them on one line; nothing else widens the page.
it('lets the phone numbers break on a phone', () => {
  expect(declaredFor('.reach__tel')['white-space']).toBe('nowrap')
  expect(declaredFor('.reach__tel', [PHONE])['white-space']).toBe('normal')
})

// The construction group's two selects, Тип проект and Бюджет: under 360 px
// their text takes 16 px, still no zoom on iOS, so that the longest kind,
// „Архитектурно проектиране“, 241.6 px in the form's 17 px, shows whole in
// the 228 px a select has at 320 px (227.3 px in 16 px, measured in Chrome).
// Every other form's select keeps 17 px (B5 fix round 1).
it('sets its selects’ text in 16 px under 360 px, over the form’s 17 px', () => {
  expect(declaredFor('.ask .field select', ['@media (max-width: 359px)'])).toEqual({ 'font-size': '16px' })
  expect(rulesFor(rules, '.ask .field select').map((rule) => rule.atRules)).toEqual([['@media (max-width: 359px)']])
  expect(outweighs('.ask .field select', '.field select')).toBe(true)
})
