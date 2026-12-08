import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { TAP_TOLERANCE } from '../components/explorer/useZoomPan'
import { usePlanSize } from './planModes'

// The zoom of a plan (client feedback §5.4, §5.5): the floor view's, which
// opens on the whole sheet, and the apartment view's, on one apartment.
//
// - `fit` is the box it opens on, { x, y, w, h } in the plan's units: the
//   least it zooms out to, and as far as it pans. `pxPerUnit` is the drawing's
//   pixels to a unit (plans.js): the most it zooms in is 2 CSS px to one of
//   them. A plan that opens barely short of that has no zoom at all.
// - zoomIn() and zoomOut() step × 1.5 around the middle; fitAll() goes back
//   to the fit. Where `readable` is given, in CSS px to a drawing pixel, a
//   step in reaches it at once.
// - Barely over the fit a plan looks fitted, and one finger would not scroll
//   the page: zoomOut(), and the last finger to lift, go to the fit from there.
// - The wheel zooms around the pointer, and never scrolls the page. But where
//   what holds the plan scrolls, as the floor view does in a narrow window, a
//   plain wheel scrolls that, and Ctrl + wheel zooms. A trackpad's pinch comes
//   as Ctrl + wheel too, and zooms as far as the fingers spread.
// - A press that travels further than its pointer's tolerance (TAP_TOLERANCE)
//   is a drag: it opens nothing, wherever it ends, and pans a zoomed plan. Two
//   fingers zoom and pan together.
// - One finger on a fitted plan is the page's: the browser scrolls with it,
//   or makes it a tap.
// - An apartment the keyboard focuses out of sight comes to the middle.
//
// How far in it is, and where, is kept relative to the fit: the next floor's
// sheet, of another size, shows the same part of the building as large. A new
// `resetKey` (the other block's) opens fitted again.
//
// PlanSvg takes `box` as its `viewBox`, and `svgRef` and `handlers` as they
// are. `scale` is in CSS px to a drawing pixel. `fitted` and `closest` say
// which steps would do nothing, and `canZoom` whether any would do something:
// by the fit alone, so it stays put while the plan zooms.
const MAX_SCALE = 2
const STEP = 1.5
// For every 100 px the wheel turns, and the most for one event with Ctrl.
const WHEEL_STEP = 1.25
// Times the fit: under it a plan looks fitted. A step in that is smaller than
// this would not show either.
const NEAR_FIT = 1.1

// A view: `level` times the fit's size, its middle `x` across the fit's box
// and `y` down it, from 0 to 1.
const FITTED = Object.freeze({ level: 1, x: 0.5, y: 0.5 })

const distance = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by)
// The middle of one point or two.
const middleOf = (points) => [0, 1].map((axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length)

// Whether what holds the plan scrolls. The page doesn't count: a dialog locks
// it.
function inScroller(svg) {
  for (let node = svg.parentElement; node && node !== document.body; node = node.parentElement) {
    if (node.scrollHeight > node.clientHeight && /auto|scroll/.test(getComputedStyle(node).overflowY)) return true
  }
  return false
}

export default function usePlanZoom({ fit, pxPerUnit = 1, readable = null, resetKey }) {
  const [svg, svgRef] = useState(null)
  // Until it has been measured, a unit counts as a pixel.
  const size = usePlanSize(svg, resetKey) ?? fit
  const fitPx = Math.min(size.w / fit.w, size.h / fit.h)
  const [view, setView] = useState(FITTED)
  const [openedFor, setOpenedFor] = useState(resetKey)
  if (openedFor !== resetKey) {
    setOpenedFor(resetKey)
    setView(FITTED)
  }

  const most = (MAX_SCALE * pxPerUnit) / fitPx
  const canZoom = most >= NEAR_FIT
  // The fit, but for the rounding: the slowest pinch grows by less than .001.
  const limit = (level) => (!canZoom || level < 1 + 1e-6 ? 1 : Math.min(level, most))
  // A view within its limits: never past the fit's box, which stays in the
  // middle where the view is wider or taller than it.
  const hold = ({ level: asked, x, y }) => {
    const level = limit(asked)
    const along = (at, shown, whole) => {
      const half = shown / (whole * fitPx * level) / 2
      return half >= 0.5 ? 0.5 : Math.min(1 - half, Math.max(half, at))
    }
    return { level, x: along(x, size.w, fit.w), y: along(y, size.h, fit.h) }
  }
  // Zooms to `next(level)`, what lies under `from` coming to lie under `to`:
  // points on screen, from the plan's middle.
  const zoomTo = (next, from = [0, 0], to = from) => setView((was) => {
    const { level: before, x, y } = hold(was)
    const level = limit(next(before))
    const moved = (axis, whole) => (from[axis] / before - to[axis] / level) / (whole * fitPx)
    return hold({ level, x: x + moved(0, fit.w), y: y + moved(1, fit.h) })
  })
  const fromMiddle = ([left, top]) => {
    const box = svg.getBoundingClientRect()
    return [left - box.left - box.width / 2, top - box.top - box.height / 2]
  }

  const shown = hold(view)
  const zoomed = shown.level > 1
  // The pointers down on the plan, by id, each where it was last seen; where
  // the press began; and whether it has become a drag.
  const press = useRef({ pointers: new Map(), start: null, dragged: false })

  // One finger scrolls the page over a fitted plan, and pans a zoomed one.
  // Two are the plan's in both: the browser's own pinch is off.
  useLayoutEffect(() => {
    if (svg) Object.assign(svg.style, zoomed ? { touchAction: 'none', cursor: 'grab' } : { touchAction: 'pan-x pan-y', cursor: '' })
  }, [svg, zoomed])

  // What React can't do for the plan: its wheel and touchmove listeners are
  // passive, which can't stop a scroll, and the plan's onFocus is PlanSvg's.
  // An svg another has just replaced is out of the page, and held by nothing.
  useEffect(() => {
    const holder = svg?.parentElement
    if (!holder) return undefined
    const onWheel = (event) => {
      const { ctrlKey, deltaY } = event
      if (!ctrlKey && inScroller(svg)) return
      event.preventDefault()
      // With Ctrl, a pinch's own scale; for a mouse's wheel, at most a step.
      const times = ctrlKey ? Math.min(WHEEL_STEP, Math.max(1 / WHEEL_STEP, Math.exp(-deltaY / 100))) : WHEEL_STEP ** (-deltaY / 100)
      zoomTo((level) => level * times, fromMiddle([event.clientX, event.clientY]))
    }
    // For Safari, which may scroll with two fingers wherever it may with one,
    // and go on with the one a pinch leaves; Chrome does neither. A tap's own
    // touchmove is let be: stopping it might cost the tap its click. So is a
    // scroll under way, which can't be stopped.
    const onTouchMove = (event) => {
      if (event.cancelable && (event.touches.length > 1 || (zoomed && press.current.dragged))) event.preventDefault()
    }
    const onFocusIn = ({ target }) => {
      if (!zoomed || !svg.contains(target) || !target.matches(':focus-visible')) return
      const { left, top, width, height } = target.getBoundingClientRect()
      const at = fromMiddle([left + width / 2, top + height / 2])
      if (Math.abs(at[0]) > size.w / 2 || Math.abs(at[1]) > size.h / 2) zoomTo((level) => level, at, [0, 0])
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    svg.addEventListener('touchmove', onTouchMove, { passive: false })
    // Heard on what holds the plan: Chrome lets an svg that listens for the
    // focus take it, by a press on its bare paper, and Tab stop at it.
    holder.addEventListener('focusin', onFocusIn)
    return () => {
      svg.removeEventListener('wheel', onWheel)
      svg.removeEventListener('touchmove', onTouchMove)
      holder.removeEventListener('focusin', onFocusIn)
    }
  })

  const onPointerDown = (event) => {
    if (event.button !== 0) return
    const { pointers } = press.current
    // A first finger is down alone: any other here was let go unheard.
    if (event.isPrimary) pointers.clear()
    const point = [event.clientX, event.clientY]
    pointers.set(event.pointerId, point)
    Object.assign(press.current, { start: point, dragged: pointers.size > 1 })
  }
  const onPointerMove = (event) => {
    const { pointers, start, dragged } = press.current
    // Let go off the plan, its pointerup unheard.
    if (event.buttons === 0) pointers.delete(event.pointerId)
    if (!pointers.has(event.pointerId)) return
    // Seen also where the plan stays still: a second finger, or the wheel,
    // goes on from here.
    const point = [event.clientX, event.clientY]
    const before = [...pointers.values()].slice(0, 2)
    pointers.set(event.pointerId, point)
    const after = [...pointers.values()].slice(0, 2)
    const alone = pointers.size === 1
    if (alone && !zoomed && event.pointerType === 'touch') return
    if (!dragged) {
      if (distance(start, point) <= (TAP_TOLERANCE[event.pointerType] ?? TAP_TOLERANCE.mouse)) return
      press.current.dragged = true
      // No sooner: a browser sends the click to whatever holds the capture
      // (useZoomPan.js), and until now this was one. From now on the click is
      // the plan's to stop, wherever the drag ends.
      svg.setPointerCapture(event.pointerId)
    }
    if (alone && !zoomed) return
    const spread = alone ? 1 : distance(...after) / Math.max(1, distance(...before))
    // A drag's first step makes up for its tolerance.
    zoomTo((level) => level * spread, fromMiddle(middleOf(dragged ? before : [start])), fromMiddle(middleOf(after)))
  }
  const onPointerEnd = (event) => {
    const { pointers } = press.current
    pointers.delete(event.pointerId)
    if (event.pointerType === 'touch' && pointers.size === 0) setView((was) => (hold(was).level < NEAR_FIT ? FITTED : was))
  }
  // The click a drag ends with opens nothing. A screen reader's, which ends
  // no press, has a detail of 0.
  const onClickCapture = (event) => {
    if (press.current.dragged && event.detail !== 0) event.stopPropagation()
  }

  // At its closest, or so near that a step would not show.
  const closest = shown.level * NEAR_FIT > limit(Infinity)
  const w = fit.w / shown.level
  const h = fit.h / shown.level
  return {
    box: zoomed ? { x: fit.x + fit.w * shown.x - w / 2, y: fit.y + fit.h * shown.y - h / 2, w, h } : fit,
    scale: (fitPx * shown.level) / pxPerUnit,
    canZoom,
    fitted: !zoomed,
    closest,
    zoomIn: () => zoomTo((level) => Math.max(level * STEP, ((readable ?? 0) * pxPerUnit) / fitPx)),
    zoomOut: () => zoomTo((level) => (level / STEP < NEAR_FIT ? 1 : level / STEP)),
    fitAll: () => setView(FITTED),
    svgRef,
    handlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onClickCapture },
  }
}
