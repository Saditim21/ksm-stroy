import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cwd } from 'node:process'
import { atRulesOf, rulesFor, rulesOf, valueOf } from '../test/css'

// The route change's doors and the entrance delay (spec §5.5, §5.6), all CSS
// in src/styles/motion.css. React's <ViewTransition> in root.jsx gives the
// leaving page the class `page-out` and the arriving one `page-in`.
//
// With motion (`:root.js`, prefers-reduced-motion: no-preference) the old
// view closes onto the seam in 400 ms, the seam glints, and the new view opens
// from it, 600 ms from 520 ms. Otherwise, a 200 ms crossfade. `vt-cut` turns
// the doors off for one change.

const PATH = 'src/styles/motion.css'
const rules = rulesOf(PATH)
const NO_PREFERENCE = '@media (prefers-reduced-motion: no-preference)'

// The one rule that styles `selector`; the test fails on none or several.
function only(selector) {
  const found = rulesFor(rules, selector)
  expect(found, selector).toHaveLength(1)
  return found[0]
}
// The explorer's dialogs by their names in a change (src/explorer/explorer.css):
// the floor view, and the apartment's view over it.
const DIALOGS = ['explorer-stage', 'explorer-unit']
const keyframes = (name) => rules.filter((rule) => rule.atRules.at(-1) === `@keyframes ${name}`)
const frame = (name, selector) => keyframes(name).find((rule) => rule.selector === selector)

describe('the doors', () => {
  it('close the old page in 400 ms on expo.inOut', () => {
    expect(valueOf(only(':root.js::view-transition-old(.page-out)'), 'animation')).toBe('door-close 400ms var(--e-io) both')
  })

  it('open the new page in 600 ms on expo.out, from 520 ms', () => {
    expect(valueOf(only(':root.js::view-transition-new(.page-in)'), 'animation')).toBe('door-open 600ms var(--e-out) 520ms both')
  })

  it('close the root snapshot and an open menu with the page, and open the root with it', () => {
    expect(valueOf(only(':root.js:not(.vt-cut)::view-transition-old(root)'), 'animation')).toMatch(/^door-close 400ms /)
    expect(valueOf(only(':root.js:not(.vt-cut)::view-transition-old(site-menu)'), 'animation')).toMatch(/^door-close 400ms /)
    expect(valueOf(only(':root.js:not(.vt-cut)::view-transition-new(root)'), 'animation')).toBe('door-open 600ms var(--e-out) 520ms both')
  })

  // The explorer's dialogs: the doors close an open one, and open on one the
  // arriving page has (ExplorerContext.jsx).
  it.each(DIALOGS)('close and open %s with the page', (name) => {
    expect(valueOf(only(`:root.js:not(.vt-cut)::view-transition-old(${name})`), 'animation')).toBe('door-close 400ms var(--e-io) both')
    expect(valueOf(only(`:root.js:not(.vt-cut)::view-transition-new(${name})`), 'animation')).toBe('door-open 600ms var(--e-out) 520ms both')
  })

  it('draw the seam on the new page’s image pair for the whole 1120 ms', () => {
    const pair = only(':root.js::view-transition-image-pair(.page-in)')
    expect(valueOf(pair, 'animation')).toBe('door-seam 1120ms linear both')
    expect(valueOf(pair, 'background')).toBe('linear-gradient(var(--door-seam), var(--door-seam)) 50% 0 / 1px 100% no-repeat')
  })

  it('uncover onyx', () => {
    expect(valueOf(only(':root.js::view-transition'), 'background')).toBe('var(--onyx)')
  })

  // The ground, the closing, the opening, the seam, and the cut's two.
  it('run only with motion allowed and no reduced-motion preference', () => {
    const doors = rules.filter((rule) => rule.selectors.some((selector) => selector.startsWith(':root.js') || selector.startsWith(':root.vt-cut')))
    expect(doors).toHaveLength(6)
    for (const rule of doors) expect(rule.atRules, rule.selector).toEqual([NO_PREFERENCE])
  })

  it('door-close shuts inset(0) onto the seam, and door-open undoes it', () => {
    expect(valueOf(frame('door-close', 'from'), 'clip-path')).toBe('inset(0 0 0 0)')
    expect(valueOf(frame('door-close', 'to'), 'clip-path')).toBe('inset(0 50% 0 50%)')
    expect(valueOf(frame('door-open', 'from'), 'clip-path')).toBe('inset(0 50% 0 50%)')
    expect(valueOf(frame('door-open', 'to'), 'clip-path')).toBe('inset(0 0 0 0)')
  })

  // 0–120 ms the seam appears; 400–460 ms brass-l with the glow, then brass;
  // from 670 ms it fades over 300 ms (spec §5.6).
  it('door-seam: brass, the glint at 400 ms, then the fade', () => {
    const at = (selector) => valueOf(frame('door-seam', selector), '--door-seam')
    expect(at('0%')).toBe('rgba(184, 149, 74, 0)')
    expect(at('10.7%, 35.7%')).toBe('#B8954A')
    expect(at('35.8%, 41%')).toBe('#D8BD7A')
    expect(valueOf(frame('door-seam', '35.8%, 41%'), 'filter')).toBe('drop-shadow(0 0 8px rgba(216,189,122,.7))')
    expect(at('41.1%, 59.8%')).toBe('#B8954A')
    expect(at('86.6%, 100%')).toBe('rgba(184, 149, 74, 0)')
  })

  // A registered colour, so the seam's colour animates between keyframes.
  it('registers the seam colour', () => {
    const property = atRulesOf(PATH).find((atRule) => atRule.name === 'property' && atRule.params === '--door-seam')
    expect(property.declarations.map(({ prop, value }) => [prop, value])).toEqual([
      ['syntax', "'<color>'"],
      ['inherits', 'false'],
      ['initial-value', 'rgba(184, 149, 74, 0)'],
    ])
  })
})

describe('vt-cut: Back/Forward, and a link that asks for it', () => {
  // What the rules for `selector` declare, together, later over earlier.
  const declared = (selector) => Object.fromEntries(rulesFor(rules, selector).flatMap((rule) => rule.declarations.map(({ prop, value }) => [prop, value])))

  it('stops the page’s doors and seam', () => {
    for (const selector of [
      ':root.vt-cut::view-transition-old(.page-out)',
      ':root.vt-cut::view-transition-new(.page-in)',
      ':root.vt-cut::view-transition-image-pair(.page-in)',
    ]) {
      expect(declared(selector).animation, selector).toBe('none')
    }
  })

  // The new page at once: a rebuilt page lies on the root's onyx, so an old
  // page's snapshot left in place would show through it for the whole
  // transition (React runs one on Back and Forward too). It goes at once.
  it('takes the old page’s snapshot away at once', () => {
    const rule = rulesFor(rules, ':root.vt-cut::view-transition-old(.page-out)').find((found) => valueOf(found, 'display'))
    expect(valueOf(rule, 'display')).toBe('none')
    expect(rule.atRules).toEqual([NO_PREFERENCE])
    expect(declared(':root.vt-cut::view-transition-new(.page-in)').display).toBeUndefined()
  })

  // Back and Forward are instant (spec §5.6), as a browser's own Back from its
  // page cache is: the root (the footer, the ground) switches with the page,
  // under the grain, a group of its own. A root that faded would show the old
  // view's footer through the new page for a moment.
  it('switches the root at once', () => {
    expect(declared(':root.vt-cut::view-transition-old(root)').display).toBe('none')
    expect(declared(':root.vt-cut::view-transition-new(root)').animation).toBe('none')
    const root = [...rulesFor(rules, ':root.vt-cut::view-transition-old(root)'), ...rulesFor(rules, ':root.vt-cut::view-transition-new(root)')]
    for (const rule of root) expect(rule.atRules, rule.selector).toEqual([NO_PREFERENCE])
  })

  // So do the explorer's dialogs: the floor view's other block, on that
  // block's own page, takes the place of the one left, and Back takes an open
  // floor with its page.
  it.each(DIALOGS)('switches %s at once', (name) => {
    expect(declared(`:root.vt-cut::view-transition-old(${name})`).display).toBe('none')
    expect(declared(`:root.vt-cut::view-transition-new(${name})`).animation).toBe('none')
  })

  // The root and a menu stay out of the doors. An open menu fades out as the
  // browser does, at 200 ms, over the new page.
  it('leaves the root and a menu out of the doors, and lets a menu fade', () => {
    expect(rules.some((rule) => rule.selectors.some((selector) => /:root\.js::view-transition-(old|new)\((root|site-menu)\)/.test(selector)))).toBe(false)
    expect(rules.some((rule) => rule.selectors.some((selector) => selector.startsWith(':root.vt-cut') && selector.includes('(site-menu)')))).toBe(false)
  })
})

describe('without the doors', () => {
  // Reduced motion, Save-Data, no matchMedia: the browser's own crossfade, at
  // 200 ms. Under the cut, an open menu still fades at that speed, while the
  // page and the root switch at once.
  it('is a 200 ms crossfade of the page, the root, a menu and the explorer’s dialogs', () => {
    const plain = rules.find((rule) => valueOf(rule, 'animation-duration') === '200ms')
    expect(plain.atRules).toEqual([])
    expect(plain.selectors).toEqual([
      '::view-transition-old(.page-out)',
      '::view-transition-new(.page-in)',
      '::view-transition-old(site-menu)',
      '::view-transition-old(root)',
      '::view-transition-new(root)',
      ...DIALOGS.flatMap((name) => [`::view-transition-old(${name})`, `::view-transition-new(${name})`]),
    ])
  })

  // The header (src/shell/SiteHeader.jsx) is a group of its own: it takes the
  // new page's look at once, and stays on top (spec §5.6). The browser stacks
  // a name only the new view has, such as the arriving page's, above the
  // others, so a page that lands scrolled, as a link to its form does, would
  // cover it for the whole transition.
  it('switches the header at once, on top', () => {
    expect(valueOf(only('::view-transition-old(site-header)'), 'display')).toBe('none')
    expect(valueOf(only('::view-transition-new(site-header)'), 'animation')).toBe('none')
    const group = only('::view-transition-group(site-header)')
    expect(valueOf(group, 'z-index')).toBe('1')
    expect(group.atRules).toEqual([])
  })
})

// An open menu (src/shell/SiteMenu.jsx) lies over the header, which it hides
// (src/styles/shell.css: .menu over .hdr), and keeps that place during the
// change, doors or crossfade: the doors close the whole menu, „Затвори“ in its
// top band with it, and uncover the header, which has switched at once. Under
// it, the header would show over the closing menu from the first frame.
it('keeps an open menu over the header during the change, as it lies live', () => {
  const shell = rulesOf('src/styles/shell.css')
  const live = (selector) => Number(rulesFor(shell, selector).map((rule) => valueOf(rule, 'z-index')).filter(Boolean).at(-1))
  expect(live('.menu')).toBeGreaterThan(live('.hdr'))
  const menu = only('::view-transition-group(site-menu)')
  const header = only('::view-transition-group(site-header)')
  expect(Number(valueOf(menu, 'z-index'))).toBeGreaterThan(Number(valueOf(header, 'z-index')))
  expect(menu.atRules).toEqual([])
})

// An open floor, and an apartment over it (src/explorer/explorer.css: .ps,
// .up), lie over the page and its header, under the menu, and keep that place
// during the change. In the root snapshot, which the browser paints beneath
// the page's group, the arriving page's words and its building lay over the
// floor's plan as the doors opened on it.
it('keeps an open floor and an apartment over the page and the header during the change, as they lie live', () => {
  const live = (file, selector) => Number(rulesFor(rulesOf(file), selector).map((rule) => valueOf(rule, 'z-index')).filter(Boolean).at(-1))
  const shell = 'src/styles/shell.css'
  const explorer = 'src/explorer/explorer.css'
  const order = [live(shell, '.hdr'), live(explorer, '.ps'), live(explorer, '.up'), live(shell, '.menu')]
  expect(order).toEqual([...order].sort((a, b) => a - b))
  expect(new Set(order).size).toBe(4)

  const groups = ['site-header', ...DIALOGS, 'site-menu'].map((name) => only(`::view-transition-group(${name})`))
  expect(groups.map((rule) => valueOf(rule, 'z-index'))).toEqual(['1', '2', '3', '4'])
  for (const rule of groups) expect(rule.atRules, rule.selector).toEqual([])
})

// The apartment's view blurs the page beneath it, and the browser gives that
// to its whole group for the whole change: the page being left would blur
// from the click.
it('leaves the apartment’s blur out of the change', () => {
  expect(valueOf(rulesFor(rulesOf('src/explorer/explorer.css'), '.up')[0], 'backdrop-filter')).toBe('blur(2px)')
  const unit = only('::view-transition-group(explorer-unit)')
  expect(valueOf(unit, 'backdrop-filter')).toBe('none')
  expect(valueOf(unit, '-webkit-backdrop-filter')).toBe('none')
})

// The theme switch's circle is one snapshot of the whole page: every named
// layer joins it while it runs.
it('takes every named layer’s name off for the theme switch’s circle', () => {
  const off = rules.find((rule) => valueOf(rule, 'view-transition-name') === 'none')
  expect(off.selectors).toEqual([':root.theme-vt .hdr', ':root.theme-vt .ps', ':root.theme-vt .up', ':root.theme-vt .menu', ':root.theme-vt .grain'])
})

// The grain (src/styles/shell.css, view-transition-name: grain) lies over the
// whole site live, over the header and an open menu, and keeps that place
// through every change, doors, cut or crossfade: a group of its own over all
// the others, with the browser's own crossfade on its two images. They are the
// same, so it stays as it is; to or from a legacy page, which has no grain, it
// fades out or in over the browser's 0.25 s. The doors close the page, the
// root and a menu beneath it, and uncover onyx under it, as the live ground
// shows it. In the root snapshot, which the browser paints beneath the page's
// group, the grain went missing over an opaque arriving page (Home's halves,
// the Golden Residence hero) until the change was over: a cut change dipped
// 3.9/255, and Back onto Home ended on a step of as much.
describe('the grain', () => {
  it('is a group of its own over all the others, as it lies live, with or without motion', () => {
    const grain = only('::view-transition-group(grain)')
    expect(grain.declarations.map(({ prop, value }) => [prop, value])).toEqual([['z-index', '5']])
    expect(grain.atRules).toEqual([])
    const others = rules.filter((rule) => rule !== grain && rule.selectors.some((selector) => selector.startsWith('::view-transition-group(')))
    expect(others.map((rule) => rule.selector).sort()).toEqual([...DIALOGS, 'site-header', 'site-menu'].map((name) => `::view-transition-group(${name})`))
    for (const rule of others) expect(Number(valueOf(rule, 'z-index')), rule.selector).toBeLessThan(5)
    const shell = rulesOf('src/styles/shell.css')
    const live = (selector) => Number(rulesFor(shell, selector).map((rule) => valueOf(rule, 'z-index')).filter(Boolean).at(-1))
    expect(live('.grain')).toBeGreaterThan(live('.menu'))
    expect(live('.grain')).toBeGreaterThan(live('.hdr'))
  })

  // No rule anywhere styles its images, or its image pair: the browser's own
  // crossfade and timing. A name's wildcard (*) would reach them too.
  it('keeps the browser’s own crossfade: no stylesheet reaches its images', () => {
    const sheets = readdirSync(join(cwd(), 'src'), { recursive: true }).filter((file) => file.endsWith('.css'))
    const motion = join('styles', 'motion.css')
    expect(sheets).toContain(motion)
    const reaching = sheets.flatMap((file) => rulesOf(join('src', file)).flatMap((rule) => rule.selectors
      .filter((selector) => /::view-transition-(old|new|image-pair|group)\(\s*(grain|\*)[\s).]/.test(selector))
      .map((selector) => `${file}: ${selector}`)))
    expect(reaching).toEqual([`${motion}: ::view-transition-group(grain)`])
  })
})

// The entrance delay (spec §5.5): the first page waits for the intro, a page
// the doors bring waits for them to open, a page a link brings without the
// doors and a page Back or Forward brings start at once. The hero move's
// arrival is gone.
it('sets --arrive for each way a page arrives', () => {
  const arrive = (selector) => valueOf(only(selector), '--arrive')
  expect(arrive(':root')).toBe('0s')
  expect(arrive(':root.intro')).toBe('.95s')
  expect(arrive('[data-arrive="doors"]')).toBe('.52s')
  expect(arrive('[data-arrive="cut"]')).toBe('0s')
  expect(arrive('[data-arrive="pop"]')).toBe('0s')
  expect(rules.filter((rule) => rule.selector.includes('"hero"'))).toEqual([])
})

// Hidden starting states exist only under :root.js (spec §5.5).
it('hides nothing outside :root.js or a @keyframes block', () => {
  const hiding = rules.filter((rule) => /^0(\.0*)?$/.test(valueOf(rule, 'opacity') ?? ''))
  for (const rule of hiding) {
    const underGate = rule.selectors.every((selector) => selector.startsWith(':root.js'))
    const keyframe = rule.atRules.some((atRule) => atRule.startsWith('@keyframes'))
    expect(underGate || keyframe, rule.selector).toBe(true)
  }
})

// index.css hands the route change to motion.css: no crossfade of its own,
// and no rule that cuts the view transition under reduced motion.
it('is the only place that styles the route change', () => {
  const index = readFileSync(join(cwd(), 'src/index.css'), 'utf8').replace(/\r\n/g, '\n')
  expect(index).toMatch(/^@import '\.\/styles\/fonts\.css';\n@import '\.\/styles\/diptych\.css';\n@import '\.\/styles\/shell\.css';\n@import '\.\/styles\/motion\.css';\n/)
  expect(rulesOf('src/index.css').filter((rule) => rule.selector.includes('::view-transition'))).toEqual([])
})
