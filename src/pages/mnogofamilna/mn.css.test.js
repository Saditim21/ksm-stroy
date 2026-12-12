import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cwd } from 'node:process'
import building from '../../data/maps/mnogofamilna.building.json'
import mnImages from '../../data/images/mnogofamilna.json'
import { firstViewportMotionProblems, NO_PREFERENCE, rulesFor, rulesOf, valueOf } from '../../test/css'

// src/pages/mnogofamilna/mn.css, the Многофамилна page's own (its hero, the
// list's section, the building), src/explorer/mn-facade.css, Многофамилна's
// facade (spec M3 §6.3; client feedback 2026-12): its geometry on the building
// map's grid, its crops and the cut of its sky, and
// src/explorer/projects/mn.plans.css, what its dialogs add: its apartments'
// own plans. jsdom applies no CSS, so these read the rules (src/test/css.js).

const PAGE = 'src/pages/mnogofamilna/mn.css'
const FACADE = 'src/explorer/mn-facade.css'
const DIALOGS = 'src/explorer/projects/mn.plans.css'
const page = rulesOf(PAGE)
const facade = rulesOf(FACADE)
const dialogs = rulesOf(DIALOGS)
const PHONE = '@media (max-width: 900px)'

// What the rules for `selector` inside exactly these at-rules declare,
// together, later over earlier.
function declaredFor(rules, selector, atRules = []) {
  const found = rulesFor(rules, selector).filter((rule) => rule.atRules.join(' / ') === atRules.join(' / '))
  expect(found.length, `${selector} in ${atRules.join(' / ') || 'no at-rule'}`).toBeGreaterThan(0)
  return Object.assign({}, ...found.map((rule) => Object.fromEntries(rule.declarations.map(({ prop, value }) => [prop, value]))))
}

const animationOf = (rules, selector) => rulesFor(rules, selector).find((rule) => valueOf(rule, 'animation'))
const keyframes = (rules, name) => rules.filter((rule) => rule.atRules.at(-1) === `@keyframes ${name}`)

describe('the first viewport’s motion (Diptych §5.5, M3 §4.2)', () => {
  // Every rule that declares an animation starts with :root.js and sits
  // inside @media (prefers-reduced-motion: no-preference); outside @keyframes
  // and that media query, nothing in the hero or the facade declares
  // opacity: 0, visibility: hidden, a translateY(…) or a scale…(…).
  it('plays the hero only under the gate, its starting states in the keyframes', () => {
    expect(firstViewportMotionProblems(PAGE, '.mnhero')).toEqual([])
  })

  it('plays the facade only under the gate, its starting states in the keyframes', () => {
    expect(firstViewportMotionProblems(FACADE, '.fx')).toEqual([])
  })

  // As Golden Residence's hero: the picture settles from 1.12, then the
  // address, the title's two lines from their masks, the counts and the
  // actions, each from --arrive.
  it('animates the hero from --arrive', () => {
    for (const selector of [
      ':root.js .mnhero__settle',
      ':root.js .mnhero__addr',
      ':root.js .mnhero__title .line-mask',
      ':root.js .mnhero__title .split-line',
      ':root.js .mnhero__fact',
      ':root.js .mnhero__actions > *',
    ]) {
      const rule = animationOf(page, selector)
      expect(rule, selector).toBeDefined()
      expect(rule.atRules).toContain(NO_PREFERENCE)
      expect(valueOf(rule, 'animation-delay'), selector).toMatch(/^(calc\()?var\(--arrive\)/)
    }
    expect(valueOf(animationOf(page, ':root.js .mnhero__title .split-line'), 'animation')).toMatch(/^mn-rise \.9s var\(--e-out\) both$/)
  })

  // The day picture is the page's first: it is never faded, and it settles
  // on a box of its own, so the picture a theme switch brings in never
  // replays it.
  it('never fades the picture, and settles it on a box the theme never switches', () => {
    const picture = page.filter((rule) => rule.selectors.some((selector) => /\.mnhero__(media|settle|night)/.test(selector)))
    for (const rule of picture) expect(valueOf(rule, 'opacity'), rule.selector).toBeUndefined()
    expect(keyframes(page, 'mn-hero-settle').flatMap((frame) => frame.declarations.map(({ prop }) => prop))).toEqual(['transform'])
    const switched = page.filter((rule) => valueOf(rule, 'animation') && rule.selectors.some((selector) => /\b(picture|img)\b|\.only-|\.mnhero__night/.test(selector)))
    expect(switched.map((rule) => rule.selector)).toEqual([])
  })

  // Keyframe names never clash with Tailwind's (ruling C4.2), nor with each
  // other's: the two stylesheets are in the page together, and the last one
  // to load would win.
  it('names its keyframes for the page, each once', () => {
    const names = [page, facade].flatMap((rules) => [...new Set(rules.flatMap((rule) => rule.atRules.filter((at) => at.startsWith('@keyframes')).map((at) => at.slice(11))))])
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) expect(name).toMatch(/^mn-/)
    expect(new Set(names).size).toBe(names.length)
  })
})

// Client feedback 2026-12: Golden Residence's hero (gr.css.test.js), with this
// building's pictures and title.
describe('the hero', () => {
  const GR = rulesOf('src/pages/golden-residence/gr.css')

  it('washes the picture under the text as Golden Residence’s, with the theme’s ground alone', () => {
    expect(declaredFor(page, '.mnhero::after').background).toBe(declaredFor(GR, '.grhero::after').background)
    for (const rule of page.filter(({ selector }) => selector.includes('.mnhero'))) {
      for (const { prop, value } of rule.declarations) expect(value, `${rule.selector} { ${prop} }`).not.toMatch(/rgba?\(|#[0-9a-f]{3}/i)
    }
  })

  // Contrast against each picture's worst pixel (measured in Chrome, 901 to
  // 2560 px): the address and the title's brass word hold 4.5:1 up to 34 % of
  // the hero, the counts' small words, over the night picture's lit windows,
  // up to 31 %. The second action's words end on the washed part too.
  it('keeps every text on the washed part of the picture', () => {
    expect(declaredFor(page, '.mnhero')['container-type']).toBe('inline-size')
    expect(declaredFor(page, '.mnhero__in')['--w']).toBe('calc(34cqw - var(--gut))')
    expect(declaredFor(page, '.mnhero__addr')['max-width']).toBe('var(--w)')
    expect(declaredFor(page, '.mnhero__title')).toMatchObject({ 'font-size': 'min(104px, calc(var(--w) / 6.3))', 'white-space': 'nowrap' })
    expect(declaredFor(page, '.mnhero__facts')['max-width']).toBe('calc(31cqw - var(--gut))')
    expect(declaredFor(page, '.mnhero__actions')).toMatchObject({ 'flex-wrap': 'wrap', 'max-width': 'calc(49.5cqw - var(--gut))' })
  })

  it('keeps the hero one screen tall, clipped across, and its roofs whole', () => {
    expect(declaredFor(page, '.mnhero')).toMatchObject({ 'min-height': 'calc(max(640px, var(--screen-h)) - var(--header-h))', 'overflow-x': 'clip' })
    expect(declaredFor(page, '.mnhero__media img')['object-position']).toBe('75% 0')
    expect(declaredFor(page, '.mnhero__media .mnhero__night')['object-position']).toBe('80% 40%')
    expect(declaredFor(page, '.mnhero__media .mnhero__night', [PHONE])['object-position']).toBe('50% 0')
  })

  it('sets the actions 58 px tall, in 17 px', () => {
    expect(declaredFor(page, '.mnhero__actions .btn')).toMatchObject({ 'min-height': '58px', 'font-size': '17px' })
  })

  it('puts the text under the picture on a phone, with no wash, the picture giving way on a short screen', () => {
    expect(declaredFor(page, '.mnhero::after', [PHONE]).display).toBe('none')
    expect(declaredFor(page, '.mnhero__media', [PHONE])).toMatchObject({ position: 'relative', inset: 'auto' })
    expect(declaredFor(page, '.mnhero__media', [PHONE]).height).toMatch(/^clamp\(max\(\d+px, 26cqw\), calc\(var\(--screen-h\) - var\(--header-h\) - \d+px\), 78cqw\)$/)
  })
})

// Sizes that set the page's length come from --screen-h (Global
// Constraints): never vh or svh.
it('sizes nothing in vh or svh', () => {
  for (const rule of [...page, ...facade]) {
    for (const { prop, value } of rule.declarations) expect(`${rule.selector} { ${prop}: ${value} }`).not.toMatch(/\d(s|l|d)?vh\b/)
  }
})

// Spec M3 §6.3 (the concept's mnogofamilna.js:257-266, :403-409), on the
// building map's grid of 1200 × 848: the facade with its rails, which the
// block pages show.
describe('the facade’s geometry', () => {
  it('shows the desktop crop 0 / 150 / 1200 × 480, the courtyard at the page’s centre', () => {
    expect(declaredFor(facade, '.fx.fx--mn')).toMatchObject({ '--vbx': '0', '--vby': '150', '--vbw': '1200', '--vbh': '480' })
    expect(declaredFor(facade, '.fx--mn .fx__stage')).toMatchObject({ left: 'calc(50% - var(--sw) * .507917)' })
  })

  it('crops a phone to one block: А −36 / 208 / 652 × 412, Б from 600', () => {
    expect(declaredFor(facade, '.fx.fx--mn', [PHONE])).toMatchObject({ '--vbx': '-36', '--vby': '208', '--vbw': '652', '--vbh': '412' })
    expect(declaredFor(facade, '.fx.fx--mn[data-block="Б"]', [PHONE])).toMatchObject({ '--vbx': '600' })
    expect(declaredFor(facade, '.fx--mn .fx__stage', [PHONE])).toMatchObject({ 'aspect-ratio': '652 / 412' })
  })

  it('stands the rails at x 72 and 1142', () => {
    expect(declaredFor(facade, '.fx--mn .fx__rail--a').left).toBe('calc((72 - var(--vbx)) / var(--vbw) * 100%)')
    expect(declaredFor(facade, '.fx--mn .fx__rail--b').left).toBe('calc((1142 - var(--vbx)) / var(--vbw) * 100%)')
  })

  // The front without its margins lies at y 56.2, 1200 × 732.5, in the
  // grid's frame, 848 tall.
  it('places the picture at y 56.2, 1200 × 732.5 on the grid', () => {
    expect(declaredFor(facade, '.fx--mn .fx__frame').height).toBe('calc(848 / var(--vbh) * 100%)')
    expect(declaredFor(facade, '.fx--mn .fx__pic')).toMatchObject({ top: 'calc(56.2 / 848 * 100%)', height: 'calc(732.5 / 848 * 100%)' })
  })

  // The edge fades (the concept's :438-452): the picture fades into the
  // page's ground at the crop's edges.
  it('fades the picture at the crop’s edges', () => {
    const declared = declaredFor(facade, '.fx--mn .fx__pic')
    expect(declared['mask-image']).toMatch(/linear-gradient\(to bottom[\s\S]*linear-gradient\(to right/)
    expect(declared['mask-composite']).toBe('intersect')
  })
})

// Client feedback 2026-12, §5.3: the floor picker's building, by day, in
// floorPicker.css's box, on this building's grid.
describe('the floor picker’s building', () => {
  const PICKER = '.fx.fx--picker.fx--mn'
  const OTHER = '.fx.fx--picker.fx--mn[data-block="Б"]'
  const HALF = '@media (max-width: 1359px)'
  const STRIP = '@media (max-width: 999px)'
  const SMALL = '@media (max-width: 640px)'
  const floors = building.shapes.filter(({ type }) => type === 'floor').map(({ block, floor, polygons: [points] }) => {
    const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)]
    return { block, floor, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), foot: Math.max(...ys) }
  })
  // What the box shows at a width: the rules up to it, the last over the rest.
  const boxOf = (block, ...atRules) => {
    const box = declaredFor(facade, PICKER)
    for (const at of atRules) Object.assign(box, rulesFor(facade, PICKER).some((rule) => rule.atRules.join() === at) ? declaredFor(facade, PICKER, [at]) : {}, block === 'Б' && at === HALF ? declaredFor(facade, OTHER, [at]) : {})
    const [x, y, w, h] = ['--vbx', '--vby', '--vbw', '--vbh'].map((name) => Number(box[name]))
    return { left: x, top: y, right: x + w, foot: y + h }
  }

  // Two blocks' floors from 1360 px, the selected block's alone below it: in
  // every crop each of its floors is whole, from 20 of the grid under the
  // box's top, where the roof is, to over its foot.
  it.each([
    ['both blocks from 1360 px', ['А', 'Б'], []],
    ['block А’s half below that', ['А'], [HALF]],
    ['block Б’s half', ['Б'], [HALF]],
    ['block А’s in the strip over the rows', ['А'], [HALF, STRIP]],
    ['block Б’s in the strip', ['Б'], [HALF, STRIP]],
    ['block А’s on a phone', ['А'], [HALF, STRIP, SMALL]],
    ['block Б’s on a phone', ['Б'], [HALF, STRIP, SMALL]],
  ])('shows every floor whole: %s', (_, blocks, atRules) => {
    for (const block of blocks) {
      const box = boxOf(block, ...atRules)
      for (const floor of floors.filter((each) => each.block === block)) {
        expect(floor.left, `${block}-${floor.floor}`).toBeGreaterThan(box.left)
        expect(floor.right, `${block}-${floor.floor}`).toBeLessThan(box.right)
        expect(floor.top - box.top, `${block}-${floor.floor}`).toBeGreaterThanOrEqual(14)
        expect(box.foot, `${block}-${floor.floor}`).toBeGreaterThan(floor.foot)
      }
    }
  })

  // The caption says „Блок А е лявата половина, Блок Б дясната“, which is so
  // only where both blocks show.
  it('leaves out, with the other half, the caption that names the halves', () => {
    expect(declaredFor(facade, '.fx--picker.fx--mn .fx__cap', [HALF]).display).toBe('none')
    expect(declaredFor(facade, PICKER, [HALF])['--vbw']).toBe('613')
    expect(declaredFor(facade, OTHER, [HALF])['--vbx']).toBe('611')
  })

  // Its longest line, „няма свободни · 1 резервиран · 7 продадени“, is 345 px
  // (Chrome), more than a row of 660 px holds beside „8 апартамента“ and the
  // way in (smoke's „laptops“ step reads every row's lines).
  it('keeps the list beside it 680 px wide from 1100 px, so every row’s statuses stay on a line', () => {
    expect(declaredFor(facade, '.fp__grid:has(> .fx--mn)', ['@media (min-width: 1100px)'])).toEqual({ 'grid-template-columns': 'minmax(0, 1fr) minmax(680px, 1.08fr)' })
  })

  // The sky is cut away along the towers' outline, in the picture's own
  // pixels, stretched with it: never letterboxed, so never out of line.
  it('cuts the sky away along the towers, the outline stretched with the picture', () => {
    const picture = declaredFor(facade, '.fx--picker.fx--mn .fx__pic')
    const svg = decodeURIComponent(/^url\("data:image\/svg\+xml,(.*)"\)$/.exec(picture['--cut'])?.[1] ?? '')
    const { w, h } = mnImages['mn-front']
    expect(svg).toContain(`viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'`)
    expect([...svg.matchAll(/<path d='M[\d .]+Z'\/>/g)]).toHaveLength(1)
    expect(picture).toMatchObject({ 'mask-image': 'var(--cut), var(--sides)', 'mask-size': '100% 100%', 'mask-position': '0 0', 'mask-repeat': 'no-repeat', 'mask-composite': 'intersect' })
    expect(declaredFor(facade, '.fx--picker.fx--mn .fx__pic img')['object-fit']).toBe('fill')
  })

  // floorPicker.css and the rails' rules above meet these on the same
  // elements, and which stylesheet a page loads last is the build's: each
  // rule here has more classes than any of theirs for the same element.
  it('outweighs floorPicker.css and the facade with the rails, whichever loads last', () => {
    const weight = (selector) => (selector.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) ?? []).length
    const lightest = (rules, element, own) => rules.flatMap((rule) => rule.selectors.map((selector) => ({ rule, selector })))
      .filter(({ rule, selector }) => element.test(selector) && own(selector) && !rule.atRules.some((at) => at.startsWith('@keyframes')) && !/^:root/.test(selector))
      .map(({ selector }) => weight(selector))
    const mine = (selector) => /\.fx--picker\.fx--mn/.test(selector)
    for (const element of [/(^|\s)\S*\.fx--(picker|mn)\S*$/, /\.fx__stage$/, /\.fx__pic$/, /\.fx__cap$/]) {
      const ours = lightest(facade, element, mine)
      const theirs = [...lightest(rulesOf('src/explorer/floorPicker.css'), element, () => true), ...lightest(facade, element, (selector) => !mine(selector))]
      expect(ours.length, String(element)).toBeGreaterThan(0)
      expect(theirs.length, String(element)).toBeGreaterThan(0)
      // Block Б's crop, with its [data-block], is level with the base rule
      // of the picker here; block Б's own rule outweighs it.
      expect(Math.min(...ours), String(element)).toBeGreaterThanOrEqual(Math.max(...theirs))
    }
    expect(weight(OTHER)).toBeGreaterThan(weight('.fx.fx--picker[data-block="Б"]'))
  })
})

// Client feedback §5.6.4: the architect's drawing on paper, at full opacity
// like Golden Residence's sheets (explorer.css), where ruling PF5 had it
// quieter on the dark stage.
it('leaves the plan’s drawing as the explorer draws it', () => {
  expect(dialogs.flatMap((rule) => rule.selectors).filter((selector) => /\.plan|\.drawing/.test(selector))).toEqual([])
})

// Client feedback §5.5: light in both themes, from the paper it lies on, and
// never --ivory, which is ink there. It outweighs the sheet's own ground.
it('lays an apartment’s own plan on a light ground', () => {
  expect(declaredFor(dialogs, '.up__sheet.up__own')).toEqual({ background: 'var(--card)' })
})

// What Многофамилна's dialogs add, its apartments' own plans (the unit
// panel's switch and plate), comes with its plans (mn.plans.js, which every
// opening of the dialogs loads), not with the facade (M4 Task 8).
it('styles the dialogs with the plans, not with the facade', () => {
  const plansModule = readFileSync(join(cwd(), 'src/explorer/projects/mn.plans.js'), 'utf8')
  expect(plansModule).toMatch(/^import '\.\/mn\.plans\.css'$/m)
  expect(dialogs.flatMap((rule) => rule.selectors).filter((selector) => /\.up__/.test(selector)).length).toBeGreaterThan(0)
  expect(facade.flatMap((rule) => rule.selectors).filter((selector) => /\.up__|\.plan/.test(selector))).toEqual([])
})

// Spec M3 §6.2 #3: the list loads lazily, and the room it takes is kept
// before it comes, so nothing visible moves when it lands: its bar's height
// over its table's box, which then fills what the bar leaves.
it('keeps the list’s room before it loads', () => {
  expect(declaredFor(page, '.mnl')['--list-table']).toMatch(/var\(--screen-h\)/)
  expect(declaredFor(page, '.mnl__list')['min-height']).toMatch(/^calc\(var\(--list-table\) \+ \d+px\)$/)
  expect(declaredFor(page, '.mnl .lv__table')).toMatchObject({ height: 'var(--list-table)', flex: '1 0 auto' })
})

// Client feedback 2026-12, Task 12b: the box takes what its bar leaves of that
// room, but a fifth of a phone's screen stays outside it, where a thumb finds
// the page.
it('leaves a fifth of a phone’s screen free of the list’s box', () => {
  expect(declaredFor(page, '.mnl .lv__table', [PHONE])).toEqual({ 'max-height': 'calc(var(--screen-h) * .8)' })
})

// Client feedback 2026-12 (B5): up to 809 px the list's rows run on the
// page, the first 12, then „Покажете още 24“ (UnitList.jsx), with no box of
// their own. The room kept is theirs and the button's, measured, more as
// narrower rows wrap (smoke measures it in Chrome), and the table is as tall
// as its rows. The room stays as the list lands, so nothing under it moves
// (B5 fix round 1: within a step the rows wrap less and the list is up to
// 133 px shorter), and goes once the visitor first changes the list
// (MnList.jsx's data-changed), so that a filter that leaves a few rows
// leaves no gap under them.
it('keeps the room of the first 12 rows up to 809 px, the table as tall as its rows, until the visitor changes the list', () => {
  const TWO_LINES = '@media (max-width: 809px)'
  const steps = page
    .filter((rule) => rule.selectors.includes('.mnl') && valueOf(rule, '--list-table') && /^@media \(max-width: \d+px\)$/.test(rule.atRules.join()))
    .map((rule) => [Number.parseFloat(/\d+/.exec(rule.atRules[0])[0]), valueOf(rule, '--list-table')])
    .filter(([width]) => width <= 809)
    .sort(([a], [b]) => b - a)
  expect(steps[0]).toEqual([809, expect.stringMatching(/^\d+px$/)])
  for (const [, value] of steps) expect(value).toMatch(/^\d+px$/)
  const heights = steps.map(([, value]) => Number.parseFloat(value))
  expect(heights).toEqual([...heights].sort((a, b) => a - b))
  expect(declaredFor(page, '.mnl .lv__table', [TWO_LINES])).toEqual({ flex: 'none', height: 'auto', 'max-height': 'none' })
  expect(declaredFor(page, '.mnl__list[data-changed]', [TWO_LINES])).toEqual({ 'min-height': '0' })
  // Not as the list lands.
  expect(page.filter((rule) => rule.selectors.some((selector) => selector.startsWith('.mnl__list:')))).toEqual([])
})

// A jump to the list, a ?view=list landing's or „Всички апартаменти“'s, leaves
// its heading 28 px clear of the header, as Контакти's landing leaves its own
// (src/pages/contact/ContactInquiry.jsx, CLEAR): the section has no padding of
// its own above its heading (M4 Task 8; src/utils/scroll.js honours it).
it('lands the list’s heading 28 px clear of the header', () => {
  expect(declaredFor(page, '.explorer + .mnl')['padding-top']).toBe('0')
  expect(declaredFor(page, '.mnl')['scroll-margin-top']).toBe('28px')
})

// Spec M3 §6.2 #4: the building's picture and words side by side, the
// picture .72 of the screen tall; on a phone the picture first, at 4:3, the
// words under a brass rule.
it('sets the building’s picture beside its words, stacked on a phone', () => {
  expect(declaredFor(page, '.mns__media')['min-height']).toBe('clamp(460px, calc(var(--screen-h) * .72), 780px)')
  expect(declaredFor(page, '.mns__media img')['object-fit']).toBe('cover')
  expect(declaredFor(page, '.mns .kv')['grid-template-columns']).toBe('repeat(2, minmax(0, 1fr))')
  expect(declaredFor(page, '.mns__media', [PHONE])).toMatchObject({ 'min-height': '0', 'aspect-ratio': '4 / 3' })
  expect(declaredFor(page, '.mns__text', [PHONE])['border-top']).toBe('1px solid var(--brass)')
})

// Client feedback 2026-12: the photos by day, as they were rendered, with no
// grade and no cut, the blocks framed on their towers and the perspective on
// its nearer pair (the concept's mnogofamilna.js:1101-1102).
it('shows the photos by day, framing the blocks at 50% 46% and the gallery’s perspective at 58% 50%', () => {
  expect(declaredFor(page, '.mn-gal--block')).toEqual({ 'object-position': '50% 46%' })
  expect(declaredFor(page, '.mn-gal--persp')).toEqual({ 'object-position': '58% 50%' })
  for (const rule of page) for (const prop of ['filter', 'mask-image']) expect(valueOf(rule, prop), rule.selector).toBeUndefined()
})

// Spec M3 §4.1 (the critic's hinge fix): from 901 px no hinge's title or lead
// runs into the page's gutter. That is now the site's rule, for every hinge
// (src/styles/diptych.css; M3 ruling T5d), so the page sets no margin or
// padding of its own on a hinge or its halves, which would undo it.
it('leaves its hinges’ gutter to the site’s rule', () => {
  const own = page.filter((rule) => rule.selectors.some((selector) => /\.hinge\b/.test(selector)))
  expect(own.map((rule) => rule.selector)).toEqual([])
})

// Ruling F9, spec §11: nothing on the page takes the site's focus ring away.
it('keeps the site’s focus ring on every control', () => {
  for (const rule of page) expect(valueOf(rule, 'outline'), rule.selector).not.toBe('none')
})
