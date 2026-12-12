import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { goOffline } from '../../../tests/contracts/site'
import { resetInquiry } from '../../components/inquiry/inquiryStore'
import { named } from '../../explorer/testing'
import { recordingMotion, stubIdle } from '../../test/gsap'
import { mockMatchMedia } from '../../test/media'
import { mouseClick } from '../../test/pointer'
import MnBlockPage from './MnBlockPage'

// A block page's motion once it has loaded (client feedback 2026-12, Task
// 15): no floor lights as the page scrolls, as the row across the middle of
// the screen did beside the pinned facade, and a floor's view fades in, as
// from every floor picker. The head's entrance is CSS's (mn-block.css).
//
// The motion engine is a recording stand-in (src/test/gsap.js), as the
// engine module useMotion() loads and as what useMotionNow() hands over; the
// matchMedia mock allows motion, with a mouse.

const engine = vi.hoisted(() => ({ motion: null }))
vi.mock('../../motion/engine.js', () => ({ default: engine.motion }))
vi.mock('../../motion/useMotionNow', () => ({ default: () => () => engine.motion }))
const recorder = recordingMotion()
engine.motion = recorder.motion

let restoreMedia
let flushMotion
beforeEach(async () => {
  goOffline()
  recorder.reset()
  flushMotion = stubIdle()
  restoreMedia = mockMatchMedia({ fine: true })
  render(
    <MemoryRouter initialEntries={['/projects/mnogofamilna-sgrada/block-a']}>
      <MnBlockPage block="А" />
    </MemoryRouter>,
  )
  await flushMotion()
})
afterEach(async () => {
  await flushMotion()
  restoreMedia()
  resetInquiry()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const floors = () => document.getElementById('explorer')

it('ties none of its floors to the scroll', () => {
  expect(recorder.triggers.filter(({ trigger }) => floors().contains(trigger))).toEqual([])
  expect(floors().querySelector('.is-hot')).toBeNull()
})

// The view once grew out of the row's mini plan.
it('opens a row’s floor with the floor view’s plain fade', async () => {
  mouseClick(floors().querySelector('.flr[data-k="А-7"]'))
  const stage = await screen.findByRole('dialog', { name: named('Блок А · Етаж 7') }, { timeout: 15000 })

  const way = recorder.tweens.find(({ targets }) => targets === stage)
  expect([way.method, way.from, way.vars.opacity]).toEqual(['fromTo', { opacity: 0 }, 1])
  expect(document.querySelector('.ps__ghost')).toBeNull()
}, 30000)
