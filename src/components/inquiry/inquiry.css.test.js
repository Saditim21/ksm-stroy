import { LIGHT_PALETTE, PALETTE } from '../../styles/palette.js'
import { rulesFor, rulesOf, valueOf } from '../../test/css'

// src/components/inquiry/inquiry.css: the closing inquiry, the contact half
// and the form (spec §6.12, §10; extract §4.14), ported from the concept's
// css/diptych.css:232-253 and :405-412. jsdom applies no CSS, so these read
// the rules (src/test/css.js).

const rules = rulesOf('src/components/inquiry/inquiry.css')
const PHONE = '@media (max-width: 900px)'
const FINE = '@media (hover: hover) and (pointer: fine)'

function declaredFor(selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

// The contrast of two #rrggbb colours (WCAG 2.x).
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

// Client feedback 2026-12 (B5; the phone check's P3: thin lines read as no
// field at all): each field is a box, a 1.5 px border in ink on the card,
// at 3:1 or more in either theme, 52 px tall at least, its text 17 px. A
// chip keeps its hair-ctl border (spec §2.1).
it('draws each field as a box: a 1.5 px ink border on the card, 52 px tall at least, 17 px text', () => {
  for (const selector of ['.field input', '.field select', '.field textarea']) {
    const field = declaredFor(selector)
    expect(field, selector).toMatchObject({ border: '1.5px solid var(--ivory)', color: 'var(--ivory)', 'font-size': '17px', 'border-radius': '0' })
    expect(field['background-color'] ?? field.background, selector).toMatch(/^var\(--card\)/)
    expect(Number.parseFloat(field['min-height']), selector).toBeGreaterThanOrEqual(52)
  }
  expect(declaredFor('.field select').background).toMatch(/^var\(--card\) url\(/)
  for (const palette of [LIGHT_PALETTE, PALETTE]) expect(contrast(palette.ivory, palette.card)).toBeGreaterThanOrEqual(3)
  expect(declaredFor('.chip').border).toBe('1px solid var(--hair-ctl)')
})

// The label stands over its field, 16 px, semi-bold, in ink.
it('sets each label over its field in 16 px semi-bold ink', () => {
  for (const selector of ['.field label', '.field__label']) {
    expect(declaredFor(selector), selector).toMatchObject({ color: 'var(--ivory)', 'font-size': '16px', 'font-weight': '600' })
  }
})

// The tick box is 24 px, its words 16 px, and the whole line, the box and
// its words in one label (InquiryFields.jsx), a target 44 px tall at least.
it('makes the consent a 24 px tick box beside 16 px words, the line a 44 px target', () => {
  const line = declaredFor('.consent')
  expect(line['font-size']).toBe('16px')
  expect(Number.parseFloat(line['min-height'])).toBeGreaterThanOrEqual(44)
  expect(declaredFor('.consent input')).toMatchObject({ width: '24px', height: '24px' })
})

// The messages under the fields: 15 px or more.
it('sets the messages under the fields in 15 px or more', () => {
  for (const selector of ['.field__err', '.field__hint', '.form__fail']) {
    expect(Number.parseFloat(declaredFor(selector)['font-size']), selector).toBeGreaterThanOrEqual(15)
  }
})

// On a phone „Изпратете запитване“ takes the form's whole width, 56 px tall.
it('gives the send button the whole width on a phone, 56 px tall', () => {
  expect(declaredFor(".form [type='submit']", [PHONE])).toMatchObject({ width: '100%', 'min-height': '56px' })
})

// Ruling F9, spec §11: the fields keep the site's focus ring; the concept's
// brass-l underline stays as a second cue. Nothing takes the ring away.
it('keeps the site’s focus ring on every field, the brass-l underline besides', () => {
  for (const rule of rules) {
    expect(valueOf(rule, 'outline'), rule.selector).not.toBe('none')
    expect(rule.declarations.filter(({ prop }) => prop.startsWith('outline')), rule.selector).toEqual([])
  }
  expect(declaredFor('.field input:focus')['border-color']).toBe('var(--brass-l)')
})

// The form is `hidden` once sent (InquiryForm.jsx; Контакти's fields,
// ContactInquiry.jsx), and its own display would outrank the attribute's.
it('hides a sent form, for the thank-you in its place', () => {
  expect(declaredFor('.form').display).toBe('grid')
  expect(declaredFor('.form[hidden]')).toEqual({ display: 'none' })
})

// Spec §2.1: status-sold marks an invalid field.
it('marks an invalid field and its message in status-sold', () => {
  expect(declaredFor(".field [aria-invalid='true']")['border-color']).toBe('var(--status-sold)')
  expect(declaredFor('.field__err').color).toBe('var(--status-sold-ink)')
})

// A data: address takes no custom property, so each theme names its own brass.
it('sets the select’s chevron in the theme’s brass, its options on umber', () => {
  const select = declaredFor('.field select')
  expect(select.appearance).toBe('none')
  expect(select.background).toContain(LIGHT_PALETTE.brass.replace('#', '%23'))
  const dark = declaredFor(':root[data-theme="dark"] .field select')
  expect(Object.keys(dark)).toEqual(['background-image'])
  expect(dark['background-image']).toContain(PALETTE.brass.replace('#', '%23'))
  expect(declaredFor('.field select option').background).toBe('var(--umber)')
})

// Spec §2.2: a hover effect needs a pointer that hovers.
it('keeps every :hover rule where a fine pointer hovers', () => {
  const hovers = rules.filter((rule) => rule.selector.includes(':hover'))
  expect(hovers.length).toBeGreaterThan(0)
  for (const rule of hovers) expect(rule.atRules, rule.selector).toEqual([FINE])
})

it('stacks the halves and the form’s rows on a phone, the form under a brass rule', () => {
  expect(declaredFor('.form__row', [PHONE])['grid-template-columns']).toBe('1fr')
  expect(declaredFor('.contact__r', [PHONE])['border-top']).toBe('1px solid var(--brass)')
  expect(declaredFor('.contact__l', [PHONE])).toMatchObject({ 'justify-items': 'start', 'text-align': 'left' })
})

// The select gives its label the room, the chevron near the box's edge, and a
// label too long would end in an ellipsis rather than mid-word. Its text stays
// 17 px, as in every field (B5), over the 16 px iOS needs not to zoom.
it('gives the select’s label the room at every width, an ellipsis past it', () => {
  const select = declaredFor('.field select')
  expect(select['padding-right']).toBe('36px')
  expect(select.background).toMatch(/no-repeat right 12px center$/)
  expect(select['text-overflow']).toBe('ellipsis')
  expect(rulesFor(rules, '.field select').filter((rule) => rule.atRules.includes(PHONE))).toEqual([])
})

// A form's select keeps the fields' 17 px at every width: its labels are
// short enough to show whole in it from 320 px (B5 fix round 1; Chrome
// measures them). Контакти's own two selects, whose longest kind is longer,
// take 16 px under 360 px in its stylesheet (contact.css).
it('keeps the select’s text 17 px at every width', () => {
  expect(rules.filter((rule) => rule.selectors.includes('.field select') && rule.declarations.some(({ prop }) => prop === 'font-size')).map((rule) => [rule.atRules.join(), valueOf(rule, 'font-size')]))
    .toEqual([['', '17px']])
})

it('sizes nothing by vh or svh', () => {
  for (const rule of rules) {
    for (const { prop, value } of rule.declarations) expect(value, `${rule.selector} { ${prop} }`).not.toMatch(/\d(s|d|l)?vh\b/)
  }
})
