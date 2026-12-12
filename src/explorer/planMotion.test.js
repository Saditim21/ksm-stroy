import { afterEach, describe, expect, it, vi } from 'vitest'
import { recordingMotion } from '../test/gsap'
import { afterimage, crossfadePlan } from './planMotion'

// A dialog's close (extract §4.23: 0.3 s; §4.24: 0.25 s): the dialog went in
// the commit its parameter left the address, and a clone of its last frame
// fades over the page in its place, for the GSAP useMotionNow() hands over.
//
// And the crossfade of the floor view's plan as its floor changes (extract
// §4.21; ruling C9.10), with a recording stand-in for that GSAP
// (src/test/gsap.js).

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

describe('afterimage', () => {
  // The clone stays exactly where the dialog was, whatever changes around it
  // as it fades: a deep link's landing ends with its dialogs, and the room
  // they left the EU row (top: var(--eu-h)) goes with it.
  it('fades a clone of the dialog over its own box, as no dialog, and removes it once faded', () => {
    const dialog = document.createElement('div')
    dialog.className = 'ps'
    dialog.setAttribute('role', 'dialog')
    dialog.setAttribute('aria-modal', 'true')
    dialog.setAttribute('aria-labelledby', 'title')
    dialog.innerHTML = '<button type="button">Към сградата</button>'
    document.body.append(dialog)
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 36, width: 1440, height: 864, right: 1440, bottom: 900, x: 0, y: 36 })
    const tweens = []
    const gsap = { to: (target, vars) => tweens.push({ target, vars }) }

    afterimage(gsap, dialog, 0.3)
    dialog.remove()
    const [{ target: clone, vars }] = tweens

    expect(clone).not.toBe(dialog)
    expect(clone.isConnected).toBe(true)
    expect(clone).toHaveClass('ps')
    expect(clone.style).toMatchObject({ top: '36px', left: '0px', right: 'auto', bottom: 'auto', width: '1440px', height: '864px', pointerEvents: 'none' })
    for (const name of ['role', 'aria-modal', 'aria-labelledby']) expect(clone).not.toHaveAttribute(name)
    expect(clone).toHaveAttribute('aria-hidden', 'true')
    expect(clone).toHaveAttribute('inert')
    expect(vars).toMatchObject({ opacity: 0, duration: 0.3, ease: 'power2.in' })

    vars.onComplete()
    expect(clone.isConnected).toBe(false)
  })

  // The floor view scrolls on a phone, and its table on a desktop: a clone
  // starts at the top, and would jump there as it fades.
  it('keeps the dialog, and what scrolls in it, where they were scrolled to', () => {
    const dialog = document.createElement('div')
    dialog.innerHTML = '<p></p><div></div>'
    document.body.append(dialog)
    dialog.scrollTop = 240
    Object.assign(dialog.lastChild, { scrollTop: 90, scrollLeft: 44 })
    const to = vi.fn()

    afterimage({ to }, dialog, 0.3)

    const [clone] = to.mock.calls[0]
    expect(clone.scrollTop).toBe(240)
    expect(clone.lastChild).toMatchObject({ scrollTop: 90, scrollLeft: 44 })
  })
})

// A plan's parts: two outlines, a fill and a badge.
function planScope() {
  const scope = document.createElement('div')
  scope.innerHTML = '<svg><path class="u-shape"/><path class="u-shape"/><path class="u-fill"/><g class="u-badge"><text>501</text></g></svg>'
  return scope
}
const changing = (scope) => [...scope.querySelectorAll('.u-fill, .u-badge')]

describe('crossfadePlan', () => {
  it('fades a new floor’s fills and badges in over 0.15 s, the outlines staying', () => {
    const { motion: { gsap }, tweens } = recordingMotion()
    const scope = planScope()
    crossfadePlan(gsap, scope)

    expect(tweens).toHaveLength(1)
    const [{ method, from, vars, targets }] = tweens
    expect({ method, from, vars }).toEqual({ method: 'fromTo', from: { opacity: 0 }, vars: { opacity: 1, duration: 0.15, ease: 'none', clearProps: 'opacity' } })
    expect([...targets]).toEqual(changing(scope))
  })

  // Task 6's bug: a fade still under way took its opacity off again as it
  // ended, in the middle of the next floor's. The plan's own fade is killed
  // first; another plan's carries on.
  it('kills the plan’s fade still under way first, and leaves another plan’s alone', () => {
    const { motion: { gsap }, tweens } = recordingMotion()
    const scope = planScope()
    crossfadePlan(gsap, scope)
    crossfadePlan(gsap, planScope())
    const [first, other] = tweens

    crossfadePlan(gsap, scope)
    expect(first.kill).toHaveBeenCalledTimes(1)
    expect(other.kill).not.toHaveBeenCalled()
    expect(tweens[2].kill).not.toHaveBeenCalled()
  })

  // An attic's plan has no outlines, and GSAP warns of a list with nothing in
  // it. What was under way on the floor before stops all the same.
  it('starts nothing on a plan with no apartments', () => {
    const { motion: { gsap }, tweens } = recordingMotion()
    const scope = planScope()
    crossfadePlan(gsap, scope)
    scope.querySelector('svg').replaceChildren()

    crossfadePlan(gsap, scope)
    crossfadePlan(gsap, scope)
    expect(tweens).toHaveLength(1)
    expect(tweens[0].kill).toHaveBeenCalledTimes(1)
  })
})
