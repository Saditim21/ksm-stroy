import map from '../data/maps/golden-residence.building.json'
import { rulesFor, rulesOf, valueOf } from '../test/css'

// src/explorer/floorPicker.css: the block tabs, the building and where it
// stands (FloorPicker.jsx; client feedback 2026-12, §5.3). jsdom applies no
// CSS, so these read the rules (src/test/css.js).

const rules = rulesOf('src/explorer/floorPicker.css')

// What the rules for `selector` inside exactly these at-rules declare,
// together, later over earlier.
function declaredFor(selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

// The hot floor's fill is the approved mockup's: the plan's brass at .22 does
// not show on the photograph's dark balconies.
it('veils the other block at .7, and lights the hot floor warm, with a 2 px brass edge', () => {
  expect(declaredFor('.fx__veil').opacity).toBe('.7')
  expect(declaredFor('.fx--picker .is-hot .fx__floor')).toMatchObject({
    fill: 'rgba(255, 214, 120, .42)',
    stroke: 'var(--brass)',
    'stroke-width': '2px',
  })
})

// Sizes for older readers (ruling, 2026-12-08).
it('sets every text at 14 px or more, and the block tabs at least 56 px tall', () => {
  expect(Number.parseFloat(declaredFor('.fp__tab')['min-height'])).toBeGreaterThanOrEqual(56)
  const sizes = rules.flatMap((rule) => [valueOf(rule, 'font-size'), /(\d[\d.]*px)(\/|\s)/.exec(valueOf(rule, 'font') ?? '')?.[1]]).filter(Boolean)
  expect(sizes.length).toBeGreaterThan(0)
  for (const size of sizes) expect(Number.parseFloat(size.replace('clamp(', '')), size).toBeGreaterThanOrEqual(14)
})

// Three statuses fit on a line of a 660 px row (FloorList.jsx), so from
// 1100 px the rows are even (smoke measures them). Beside a list that wide,
// the numbers have room on the whole building from 1250 px.
it('keeps the list 660 px wide from 1100 px, and shows both blocks from 1250 px', () => {
  expect(declaredFor('.fp__grid')['grid-template-columns']).toBe('minmax(0, 1fr) minmax(660px, 1.08fr)')
  expect(declaredFor('.fp__grid', ['@media (max-width: 1099px)'])['grid-template-columns']).toBe('minmax(0, 1fr) minmax(560px, 1.08fr)')
  const half = ['@media (max-width: 1249px)']
  expect(declaredFor('.fx.fx--picker', half)['--vbw']).toBe('613')
  expect(declaredFor('.fx--picker .fx__cap', half).display).toBe('none')
})

// 390 px of phone leave the building 350. The strip gives up sky and street,
// never a floor, so that the first row shows under it.
it('crops a phone’s strip to about 180 px, every floor whole', () => {
  const { '--vby': top, '--vbh': height } = declaredFor('.fx.fx--picker', ['@media (max-width: 640px)'])
  expect(Math.abs((350 / 613) * height - 180)).toBeLessThanOrEqual(3)
  const ys = map.shapes.flatMap(({ polygons }) => polygons.flat()).map(([, y]) => y)
  expect(Number(top)).toBeLessThan(Math.min(...ys))
  expect(Number(top) + Number(height)).toBeGreaterThan(Math.max(...ys))
})

// The focus goes back to a row as its floor closes, and the row onto the
// screen (showRow, ExplorerDialogs.jsx) with its ring: 2 px, 3 px off it
// (src/index.css).
it('keeps room for a row’s ring at the screen’s edge', () => {
  expect(Number.parseFloat(declaredFor('.fp .flr')['scroll-margin'])).toBeGreaterThanOrEqual(5)
})

// „12 апартамента“ never breaks, and with a reader's text spacing (WCAG
// 1.4.12) it takes 150 px. In a narrower column it ran over what is beside
// it: „6 свободни“, and on a phone „Вижте етажа“, at 320 px without any
// spacing too. (Smoke measures the rows.)
it('never makes the list’s first column narrower than its text', () => {
  const rows = rulesOf('src/explorer/floorList.css')
  const columns = (atRule) => valueOf(rulesFor(rows, '.flr').find((rule) => rule.atRules.join() === atRule), 'grid-template-columns')
  expect(columns('')).toBe('minmax(124px, max-content) minmax(0, 1fr) auto')
  const phone = '@media (max-width: 640px)'
  expect(columns(phone)).toBe('minmax(min-content, 1fr) minmax(min-content, max-content)')
  // The way in gives way: it breaks into two lines.
  expect(valueOf(rulesFor(rows, '.flr__go').find((rule) => rule.atRules.join() === phone), 'white-space')).toBe('normal')
})

// Spec §2.2: anything sized by the screen uses --screen-h, never vh or svh;
// a hover effect needs a pointer that hovers.
it('sizes nothing by vh, and hovers only where a fine pointer does', () => {
  for (const rule of rules) {
    for (const { prop, value } of rule.declarations) expect(value, `${rule.selector} { ${prop} }`).not.toMatch(/\d(s|d|l)?vh\b/)
    if (rule.selector.includes(':hover')) expect(rule.atRules, rule.selector).toContain('@media (hover: hover) and (pointer: fine)')
  }
})
