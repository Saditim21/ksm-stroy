import { act, render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import About from '../../routes/about'
import { recordingMotion, stubIdle } from '../../test/gsap'
import { mockMatchMedia } from '../../test/media'

// За нас's motion (polish spec §4): the wall's zoom and the works' sideways
// track, both scrubbed by the scroll and pinned. The engine is a recording
// stand-in (src/test/gsap.js): nothing moves, and what would is kept.

const engine = vi.hoisted(() => ({ motion: null }))
vi.mock('../../motion/engine.js', () => ({ default: engine.motion }))
vi.mock('../../motion/useMotionNow', () => ({ default: () => () => engine.motion }))
const recorder = recordingMotion()
// WorksTrack.jsx's line: below it the works stand still.
const STILL = '(max-width: 900px), (max-height: 679px)'
engine.motion = recorder.motion

let restoreMedia
let flushMotion
beforeEach(() => {
  recorder.reset()
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline') }))
  flushMotion = stubIdle()
})
afterEach(async () => {
  await flushMotion()
  restoreMedia?.()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const renderPage = async (media) => {
  restoreMedia = mockMatchMedia(media)
  render(<MemoryRouter initialEntries={['/about']}><About /></MemoryRouter>)
  await flushMotion()
}

it('pins the wall and zooms it into its centre with the scroll', async () => {
  await renderPage({ fine: true })

  const zoom = recorder.timelines.find((t) => t.vars.scrollTrigger?.trigger === document.querySelector('.wl__pin'))
  expect(zoom).toBeDefined()
  // It pins where it stands, under the header, at the first scroll: pinned at
  // the screen's top, under the solid header, it left a blank band as tall
  // below it through the whole zoom (the second review, 2026-12).
  expect(zoom.vars.scrollTrigger).toMatchObject({ pin: true, start: 0 })
  expect(zoom.vars.scrollTrigger.scrub).toBeTruthy()
  const grow = zoom.steps.find((step) => step.targets === document.querySelector('.wl__grid'))
  expect(typeof grow.vars.scale).toBe('function')
  // The full-size photograph the zoom ends on comes with the reader's first
  // scroll into it, never with the page's first load (its LCP).
  expect(document.querySelector('.wl__full img')).toBeNull()
  // A pin at the very top starts a hair above it (-0.001 px), so at the top,
  // before any scroll, its progress is a hair above 0 (6e-7 in Chrome).
  act(() => zoom.vars.scrollTrigger.onUpdate({ progress: 6e-7 }))
  expect(document.querySelector('.wl__full img')).toBeNull()
  act(() => zoom.vars.scrollTrigger.onUpdate({ progress: 0.02 }))
  expect(document.querySelector('.wl__full img')).not.toBeNull()
})

it('pins the works and slides their track sideways on a desktop', async () => {
  await renderPage({ fine: true })

  const slide = recorder.tweens.find((t) => t.targets === document.querySelector('.trk__track'))
  expect(slide).toBeDefined()
  expect(slide.vars.scrollTrigger).toMatchObject({ pin: true })
  // The row it slides along is laid out only while it slides (about.css).
  expect(document.querySelector('.trk').hasAttribute('data-slide')).toBe(true)
})

// Tab reaches the works' links in the row, most of them off the screen: the
// page goes to where the slide has that work in the middle, at once. A click
// moves nothing, or the link would go from under the pointer.
it('brings a work the keyboard reaches to the middle of the screen', async () => {
  const jumps = []
  vi.stubGlobal('scrollTo', (x, y) => jumps.push(y))
  await renderPage({ fine: true })
  const slide = recorder.tweens.find((t) => t.targets === document.querySelector('.trk__track'))
  // Where ScrollTrigger pinned it, and what jsdom does not lay out: a row of
  // works 500 px wide, 700 px apart, 5,000 px in all.
  slide.scrollTrigger = { start: 3000 }
  Object.defineProperty(document.querySelector('.trk__track'), 'scrollWidth', { value: 5000 })
  const works = [...document.querySelectorAll('.trk__track > li')]
  works.forEach((work, i) => {
    Object.defineProperty(work, 'offsetLeft', { value: 400 + i * 700 })
    Object.defineProperty(work, 'offsetWidth', { value: 500 })
  })
  const reach = (link, byKeyboard) => {
    const matches = link.matches.bind(link)
    link.matches = (selector) => (selector === ':focus-visible' ? byKeyboard : matches(selector))
    act(() => link.focus())
  }

  reach(works[3].querySelector('a'), true)
  // 400 + 3 × 700 + 250 is the fourth work's middle; jsdom's window is 1024.
  expect(jumps).toEqual([3000 + 2750 - window.innerWidth / 2])
  // Never before the slide begins, nor past its end.
  reach(works[0].querySelector('a'), true)
  expect(jumps.at(-1)).toBe(3000 + 650 - window.innerWidth / 2)
  reach(works.at(-1).querySelector('a'), true)
  expect(jumps.at(-1)).toBe(3000 + 5000 - window.innerWidth + 40)

  reach(works[2].querySelector('a'), false)
  expect(jumps).toHaveLength(3)
})

// A phone, or a screen too short for the works' names under their photographs
// (a phone on its side): the works stand in a grid and nothing pins. Turning
// the screen across that line undoes the slide (the final review's first
// finding: an iPad turned from upright to its side).
it('keeps the works still on a phone or a short screen, and follows a turn of the screen', async () => {
  await renderPage({ fine: true })
  expect(document.querySelector('.trk').hasAttribute('data-slide')).toBe(true)

  const still = window.matchMedia(STILL)
  act(() => {
    still.matches = true
    still.dispatchEvent(new Event('change'))
  })
  await flushMotion()

  expect(document.querySelector('.trk').hasAttribute('data-slide')).toBe(false)
  expect(recorder.tweens.filter((t) => t.targets === document.querySelector('.trk__track'))).toHaveLength(1)
})

it('moves nothing under reduced motion', async () => {
  await renderPage({ reduce: true })

  expect(recorder.tweens).toEqual([])
  expect(recorder.timelines).toEqual([])
})
