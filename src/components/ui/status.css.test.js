import { expect, it } from 'vitest'
import { rulesFor, rulesOf } from '../../test/css'

// status.css: a chip is a tinted pill (client feedback 2026-12, §5.7): the
// glyph and the word in the status's -ink on its -bg. Blocked, and a status
// the rules do not know, are stone on umber-2. The legend and the counts keep
// the plain swatch and word.

const rules = rulesOf('src/components/ui/status.css')
const declared = (selector) => {
  const found = rulesFor(rules, selector)
  expect(found.length, selector).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

it('shapes a chip as a pill', () => {
  expect(declared('.st--chip')).toMatchObject({
    'border-radius': '999px', padding: '5px 11px 5px 8px', 'font-size': '14.5px', 'font-weight': '600',
  })
})

it.each(['free', 'reserved', 'sold'])('sets a %s chip in its -ink on its -bg', (look) => {
  expect(declared(`.st--${look}`)).toMatchObject({
    background: `var(--status-${look}-bg)`, color: `var(--status-${look}-ink)`,
  })
})

it('sets a blocked chip, and an unknown one, in stone on umber-2', () => {
  expect(declared('.st--blocked')).toMatchObject({ background: 'var(--umber-2)', color: 'var(--stone)' })
})

it('leaves the legend and the counts without a pill', () => {
  for (const prop of ['background', 'border-radius', 'padding']) expect(declared('.st')[prop], prop).toBeUndefined()
})
