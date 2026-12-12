import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cwd } from 'node:process'
import { expect, it } from 'vitest'

// The focus ring every element gets (src/index.css; spec §11): 2 px, 3 px off
// the element, in the page's text colour, --ivory, which each theme sets
// against its own ground (palette.js). Never currentColor, which a filled
// button's label makes the ground's own colour.
// Under forced colours, the system's Highlight. jsdom applies no CSS, so this
// reads the rules themselves. And what is chosen, a pressed button or the tab
// on show, whose mark is its ground, which forced colours take away.

const css = readFileSync(join(cwd(), 'src/index.css'), 'utf8')
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// The declarations of the first rule whose selector is exactly `selector`.
const rule = (selector) => new RegExp(`(?:^|\\n)\\s*${escape(selector)}\\s*\\{([^}]*)\\}`).exec(css)?.[1]

it('is 2 px of ivory, 3 px off the element', () => {
  expect(rule(':focus-visible')).toMatch(/outline:\s*2px solid var\(--ivory\);/)
  expect(rule(':focus-visible')).toMatch(/outline-offset:\s*3px;/)
  expect(rule(':focus-visible')).not.toMatch(/currentColor/)
})

it('is Highlight under forced colours', () => {
  const block = /@media \(forced-colors: active\) \{\s*([^{]+)\{([^}]*)\}\s*\}/.exec(css)
  expect(block?.[1].trim()).toBe(':focus-visible')
  expect(block[2]).toMatch(/outline-color:\s*Highlight;/)
})

it('marks what is chosen with Highlight under forced colours, its words on it', () => {
  const blocks = [...css.matchAll(/@media \(forced-colors: active\) \{([\s\S]*?\})\s*\}/g)].map(([, body]) => body)
  const chosen = blocks.find((body) => body.includes('[aria-pressed="true"]'))
  expect(chosen).toMatch(/\[aria-pressed="true"\],\s*\[aria-selected="true"\]\s*\{[^}]*forced-color-adjust:\s*none;[^}]*background:\s*Highlight !important;[^}]*color:\s*HighlightText !important;/)
  expect(chosen).toMatch(/\[aria-pressed="true"\] \*,\s*\[aria-selected="true"\] \*\s*\{[^}]*color:\s*inherit !important;/)
})

// Spec M3/M4 §9: the legacy pages' ground went with them, and with it the
// dark region inside it (.on-dusk) that gave the ring back its ivory. The
// light plate (.on-light) went with the light theme, whose every page is one.
it('knows no ground but the theme’s', () => {
  expect(css).not.toMatch(/\.on-dusk|\.on-light|\.legacy-ground/)
})

// Spec §2.2: the ring's 1 px radius, the one corner Diptych rounds, which the
// offset widens, on every ground. The rule weighs as a class does (:root), as
// it always has, so a control whose own radius one class sets takes it while
// focused.
it('has a 1 px radius on every ground', () => {
  expect(rule(':root :focus-visible')).toMatch(/^\s*border-radius:\s*1px;\s*$/)
  expect(rule(':focus-visible')).not.toMatch(/border-radius/)
})
