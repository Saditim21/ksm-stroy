// The motion of the explorer's plans and dialogs (spec §5.7; extract §4.21,
// §4.23, §4.24; the concept's explorer.js:139-156, :784-806), for the GSAP of
// useMotionNow(). Without the engine the plan is simply there, and a dialog
// simply goes: React renders the final state, and these only animate.

// Each plan's last fade, which the next one kills first: as it ended it would
// take its opacity off again, in the middle of the new one.
const running = new WeakMap()

/** A plan whose floor changes while it is in view: the new floor's fills and
 * badges fade in over 0.15 s, the outlines staying, as the concept's two 75 ms
 * halves do. */
export function crossfadePlan(gsap, scope) {
  running.get(scope)?.kill()
  running.delete(scope)
  const nodes = scope.querySelectorAll('.u-fill, .u-badge')
  // None on an attic's plan, and GSAP warns of an empty list.
  if (!nodes.length) return
  running.set(scope, gsap.fromTo(nodes, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'none', clearProps: 'opacity' }))
}

/** A dialog that has closed (the plan stage, the unit panel): it went in the
 * commit its parameter left the address, and a clone of its last frame fades
 * over the page in its place, `duration` s on power2.in (extract §4.23:
 * 0.3 s; §4.24: 0.25 s). The clone is no dialog, takes no pointer and no
 * focus, and is gone when it has faded. It keeps the dialog's box, whatever
 * changes around it as it fades: a deep link's landing ends with its
 * dialogs, and the room they left the EU row goes with it (explorer.css). */
export function afterimage(gsap, node, duration) {
  const { top, left, width, height } = node.getBoundingClientRect()
  const clone = node.cloneNode(true)
  for (const name of ['role', 'aria-modal', 'aria-labelledby']) clone.removeAttribute(name)
  clone.setAttribute('aria-hidden', 'true')
  clone.setAttribute('inert', '')
  Object.assign(clone.style, {
    top: `${top}px`, left: `${left}px`, right: 'auto', bottom: 'auto', width: `${width}px`, height: `${height}px`, pointerEvents: 'none',
  })
  document.body.appendChild(clone)
  // A clone starts unscrolled: the floor view scrolls on a phone, and its
  // table on a desktop.
  const copies = [clone, ...clone.querySelectorAll('*')]
  for (const [i, { scrollTop, scrollLeft }] of [node, ...node.querySelectorAll('*')].entries()) {
    if (scrollTop || scrollLeft) Object.assign(copies[i], { scrollTop, scrollLeft })
  }
  gsap.to(clone, { opacity: 0, duration, ease: 'power2.in', onComplete: () => clone.remove() })
}
