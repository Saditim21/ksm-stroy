import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import StatusChip from '../components/ui/StatusChip'
import StatusLegend from '../components/ui/StatusLegend'
import { STATUS_ORDER, statusLook, statusWord } from '../components/ui/status'
import useScrollLock from '../hooks/useScrollLock'
import useMotionNow from '../motion/useMotionNow'
import { formatArea, plural } from '../utils/format'
import { typeName } from '../utils/roomTypes'
import { trapTab } from '../utils/trapTab'
import { floorKey } from './model'
import PlanSvg from './PlanSvg'
import PlanZoom, { Sign } from './PlanZoom'
import { afterimage, crossfadePlan } from './planMotion'
import usePlanZoom from './usePlanZoom'

// The floor view (client feedback §5.4; spec §7.6): one floor in full over the
// page, a modal dialog named for it, for readers who are often older: light,
// large and plain, nothing in it under 14 px (explorer.css).
// - The bar: „Към сградата“; the title „Блок А · *Етаж 5*“, with the attic's
//   word after it; the line that counts the floor; the block switch, and a
//   button for each floor.
// - The floor's own sheet, open whole, with „+“, „−“ and „Целият план“
//   (usePlanZoom.js), and the plan's line under it where it has one. A floor
//   with no drawing has the line alone, over the rest.
// - The side: the key to the colours, the counts, the table of the floor's
//   apartments, and the foot: how one opens and, where the sheet prints the
//   rooms' areas, what the digits are. On a phone, where the view scrolls
//   as one, how one opens is said right under the sheet and its buttons
//   instead (client feedback 2026-12, Task B5).
// An apartment on the plan or a row of the table opens the apartment (onUnit,
// with its label), and pointing at either marks both.
//
// What it shows is the parent's (ExplorerDialogs.jsx, from the address):
// `block` and `floor`, the floor's apartments from `model` (null until the
// data arrives: `—`, and the plan without statuses), the `project` and its
// `plans` (plans.js), `dated` (the provider's), and onFloor, onBlock and
// onClose to change them. `blockHref(letter, floor)`, on a block's page, is
// the address of the other block's, whose switch is a link there; null for
// the page's own block, which opens in place (onBlock). `covered`: the unit
// panel lies over it, so it is inert and hidden, and its keys wait (spec
// §7.7). `arriving.current`, as it mounts with its page, says how the page
// came (ExplorerContext.jsx).
//
// - Keys, anywhere while it is open: Escape closes it, Tab stays inside, and
//   PageUp and PageDown step the floor, except in the side, which they scroll.
//   The focus on an apartment whose plan goes (the attic has none) passes to
//   the open floor's button.
// - The focus moves to „Към сградата“ after 700 ms, 30 ms without motion,
//   unless it is inside already; the parent gives it back on close.
// - The page holds still under it (useScrollLock).
// - Once its sheet is in, the sheets of the floors above and below load.
// - With motion (useMotionNow) the view fades in, a new block fades its plan
//   in, a new floor crossfades its fills, and on close a clone of its last
//   frame fades out (afterimage). Without motion everything is at once. A
//   view that comes with its page has no way in of its own: the doors open on
//   it, and Back brings it at once. The other block's page brings the same
//   view on, without the doors, and fades its plan in, as a block in place.

const BLOCKS = ['А', 'Б']
const FOCUS_AFTER_MS = 700
const FOCUS_AT_ONCE_MS = 30
const CLOSE_FADE_S = 0.3

// On a phone the floors scroll sideways: an end with more of them past it
// says so (data-more), and fades (explorer.css).
function markEnds(strip) {
  const { scrollLeft, clientWidth, scrollWidth } = strip
  strip.dataset.more = [scrollLeft > 1 && 'before', scrollLeft + clientWidth < scrollWidth - 1 && 'after'].filter(Boolean).join(' ')
}

// „4 свободни“, `—` until the data arrives.
const counted = (status, count) => `${count ?? '—'}\u00a0${statusWord(status, count)}`

// The line that counts the floor: „кота +3,06 · 12 апартамента: 9 свободни, 3
// продадени“, with the project's word on the floor before it and the date of
// numbers that are not live after it, where there is one. The free ones are
// always in it, the others where there are any.
function Meta({ project, plan, floor, dated }) {
  const { units, counts } = floor
  const total = units.length || project.perFloor
  const word = plan.floorMeta?.(floor)
  const free = counted('available', counts?.available)
  return (
    <p className="ps__meta">
      {word ? `${word} · ` : null}
      {total}&nbsp;{plural(total, 'апартамент', 'апартамента')}: {counts?.available ? <b>{free}</b> : free}
      {STATUS_ORDER.slice(1).map((status) => (counts?.[status] ? `, ${counted(status, counts[status])}` : null))}
      {dated ? ` · по данни към\u00a0${dated}` : null}
    </p>
  )
}

// One of the bar's two switches, under its name.
function Switch({ label, children, ...group }) {
  const id = useId()
  return (
    <div className="ps__switch">
      <span id={id}>{label}</span>
      <div role="group" aria-labelledby={id} {...group}>
        {children}
      </div>
    </div>
  )
}

// The floor's sheet, whole until it is zoomed.
function Sheet({ plan, block, ...svg }) {
  const { imageWidth: w, imageHeight: h, pxPerUnit } = plan
  const zoom = usePlanZoom({ fit: { x: 0, y: 0, w, h }, pxPerUnit, resetKey: block })
  return (
    <div className="ps__sheet" style={{ '--sheet': `${w} / ${h}` }}>
      <PlanSvg plan={plan} mode="stage" label={`План на етажа, блок ${block}`} viewBox={zoom.box} svgRef={zoom.svgRef} handlers={zoom.handlers} {...svg} />
      <PlanZoom className="ps__zoom" zoom={zoom} whole="Целият план" />
    </div>
  )
}

export default function PlanStage({ project, plans, dated = null, model, block, floor, covered = false, blockHref = null, arriving = null, onClose, onFloor, onBlock, onUnit }) {
  const { min, max } = project.floors
  const rootRef = useRef(null)
  const floorsRef = useRef(null)
  const titleId = useId()
  const motionNow = useMotionNow()
  useScrollLock()
  const data = model?.floors.get(floorKey(block, floor)) ?? { block, floor, units: [], counts: null }
  // The floor's own plan: its sheet, its outlines.
  const plan = plans[floorKey(block, floor)]
  // „тавански“, after the attic's number.
  const wordOn = (n) => plans[floorKey(block, n)].floorWord?.({ block, floor: n })
  const word = wordOn(floor)
  // The unit pointed at, on the plan or in the table.
  const [hot, setHot] = useState(null)

  // By a key: whether the focus was in the view then.
  const held = useRef(false)
  const step = (delta) => {
    const next = floor + delta
    if (next < min || next > max) return
    held.current = rootRef.current.contains(document.activeElement)
    onFloor(next)
  }
  useLayoutEffect(() => {
    if (held.current && !rootRef.current.contains(document.activeElement)) floorsRef.current.querySelector('[aria-pressed="true"]').focus({ preventScroll: true })
    held.current = false
  }, [floor])

  // The floors above and below are the likeliest next.
  const fetchNeighbours = () => {
    for (const n of [floor - 1, floor + 1]) {
      const drawing = plans[floorKey(block, n)]?.drawing
      if (drawing && drawing !== plan.drawing) new Image().src = drawing
    }
  }

  // The way in, before the first paint: the view's, or, with its page, the
  // other block's plan's, or none.
  useLayoutEffect(() => {
    const motion = motionNow()
    const how = arriving?.current
    const coming = how === 'cut' ? rootRef.current.querySelector('svg.plan') : how ? null : rootRef.current
    if (!motion || !coming) return undefined
    const fade = motion.gsap.fromTo(coming, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out', clearProps: 'opacity' })
    return () => fade.kill()
    // The way in runs once, as the stage mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The way out: the stage goes with its parameter, and a clone of its last
  // frame fades where it was, unless the page itself is going.
  useLayoutEffect(() => {
    const node = rootRef.current
    const page = window.location.pathname
    return () => {
      const motion = motionNow()
      if (motion && window.location.pathname === page) afterimage(motion.gsap, node, CLOSE_FADE_S)
    }
    // Once, as the stage goes: never on a change of the motion setting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A new block or a new floor: no unit is pointed at; with motion, a new
  // block's plan fades in and a new floor's fills crossfade.
  const shown = useRef({ block, floor })
  useLayoutEffect(() => {
    const was = shown.current
    shown.current = { block, floor }
    if (was.block === block && was.floor === floor) return
    setHot(null)
    const motion = motionNow()
    const holder = rootRef.current.querySelector('.ps__plan')
    const svg = holder.querySelector('svg.plan')
    if (!motion || !svg) return
    if (was.block === block) crossfadePlan(motion.gsap, holder)
    else motion.gsap.fromTo(svg, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out', clearProps: 'opacity' })
  }, [block, floor, motionNow])

  // Where the floors scroll, the open one's button comes to the middle.
  useLayoutEffect(() => {
    const strip = floorsRef.current
    const { offsetLeft, offsetWidth } = strip.querySelector('[aria-pressed="true"]')
    strip.scrollLeft = offsetLeft - (strip.clientWidth - offsetWidth) / 2
    markEnds(strip)
  }, [floor])
  useEffect(() => {
    const onResize = () => markEnds(floorsRef.current)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // The focus moves in, unless the keyboard has taken it there already, or
  // the unit panel has come over the stage.
  useEffect(() => {
    const timer = setTimeout(() => {
      const root = rootRef.current
      if (!root || root.hasAttribute('inert') || root.contains(document.activeElement)) return
      root.querySelector('.ps__close')?.focus({ preventScroll: true })
    }, motionNow() ? FOCUS_AFTER_MS : FOCUS_AT_ONCE_MS)
    return () => clearTimeout(timer)
    // Once, as the stage opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The keys, wherever the focus is while the stage is on top.
  useEffect(() => {
    if (covered) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'Tab') {
        trapTab(event, rootRef.current)
      } else if ((event.key === 'PageUp' || event.key === 'PageDown') && !event.target.closest?.('.ps__scroll')) {
        event.preventDefault()
        step(event.key === 'PageUp' ? 1 : -1)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  })

  const rowKeys = (unit) => (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onUnit(unit.label)
  }
  const pointing = (event) => event.pointerType !== 'touch' && event.pointerType !== 'pen'

  return createPortal(
    <div
      ref={rootRef}
      className="ps"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-hidden={covered ? 'true' : undefined}
      inert={covered}
      data-lenis-prevent=""
    >
      <div className="ps__bar">
        <button type="button" className="ps__close" onClick={onClose}>
          <Sign size={18} d="M15 9H4M8 4L3 9l5 5" />
          Към сградата
        </button>
        <div className="ps__id">
          <h2 className="ps__title" id={titleId}>
            Блок&nbsp;{block} · <em>Етаж&nbsp;{floor}</em>
            {word ? <> <span>· {word}</span></> : null}
          </h2>
          <Meta project={project} plan={plan} floor={data} dated={dated} />
        </div>
        <div className="ps__ctl">
          <Switch label="Блок" className="ps__blocks">
            {BLOCKS.map((letter) => {
              const href = letter === block ? null : blockHref?.(letter, floor)
              return href ? (
                <Link key={letter} to={href} state={{ arrive: 'cut' }} prefetch="intent">
                  Блок&nbsp;{letter}
                </Link>
              ) : (
                <button key={letter} type="button" aria-pressed={letter === block} onClick={() => letter !== block && onBlock(letter)}>
                  Блок&nbsp;{letter}
                </button>
              )
            })}
          </Switch>
          <Switch label="Етаж" className="ps__floors" ref={floorsRef} onScroll={(event) => markEnds(event.currentTarget)}>
            {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => (
              <button key={n} type="button" aria-label={[`Етаж ${n}`, wordOn(n)].filter(Boolean).join(', ')} aria-pressed={n === floor} onClick={() => n !== floor && onFloor(n)}>
                {n}
              </button>
            ))}
          </Switch>
          <output className="sr-only" aria-live="polite">
            {[`Блок ${block}`, `етаж ${floor}`, word].filter(Boolean).join(', ')}
          </output>
        </div>
      </div>
      <div className={plan.drawing ? 'ps__body' : 'ps__body ps__body--bare'}>
        <div className={plan.drawing ? 'ps__plan paper' : 'ps__plan'} onLoadCapture={fetchNeighbours}>
          {plan.drawing ? <Sheet plan={plan} block={block} units={data.units} hot={hot} onHot={setHot} onUnit={(unit) => onUnit(unit.label)} /> : null}
          {/* On a phone the view scrolls as one, the foot far below: right
              under the plan and its buttons, how an apartment opens, which
              the foot then leaves out (explorer.css; client feedback
              2026-12, Task B5). */}
          {plan.drawing ? <p className="ps__tap">Докоснете апартамент на плана или в&nbsp;списъка, за да го отворите.</p> : null}
          {plan.note ? <p className="ps__note">{plan.note}</p> : null}
        </div>
        <div className="ps__side">
          {/* These scroll as one, the foot under them in view, or with them
              on a short screen; on a phone the whole view does. */}
          <div className="ps__scroll">
            <StatusLegend className="ps__legend" />
            <ul className="ps__counts">
              {STATUS_ORDER.filter((status) => status !== 'blocked' || data.counts?.blocked > 0).map((status) => (
                <li key={status} className={`st--${statusLook(status)}`}>
                  <b>{data.counts ? data.counts[status] : '—'}</b> {statusWord(status, data.counts?.[status])}
                </li>
              ))}
            </ul>
            {/* The roles are the elements' own: Safari drops them where a
                phone's rows are no longer laid out as a table's. */}
            <table className="utable" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  {['Апартамент', 'Вид', 'Обща площ', 'Статус'].map((head) => (
                    <th key={head} scope="col" role="columnheader">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody role="rowgroup" onPointerLeave={(event) => pointing(event) && setHot(null)}>
                {data.units.map((unit) => (
                  <tr
                    key={unit.suffix}
                    role="row"
                    className={hot === unit.suffix ? 'row is-hot' : 'row'}
                    tabIndex={0}
                    data-suffix={unit.suffix}
                    onClick={() => onUnit(unit.label)}
                    onKeyDown={rowKeys(unit)}
                    onPointerOver={(event) => pointing(event) && setHot(unit.suffix)}
                    onFocus={() => setHot(unit.suffix)}
                    onBlur={() => setHot(null)}
                  >
                    <td className="uid" role="cell">{unit.label}</td>
                    <td role="cell">{typeName(unit.type)}</td>
                    <td className="car" role="cell">{formatArea(unit.totalArea)}</td>
                    <td className="cst" role="cell">
                      <StatusChip status={unit.status} text={unit.statusText} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* What the digits are stays at the end; a foot with nothing
              else to say has none on a phone. */}
          <p className={plan.drawing && !plan.areas ? 'ps__foot ps__foot--how' : 'ps__foot'}>
            {plan.drawing ? (
              <span className="ps__how">Изберете апартамент на плана или в&nbsp;списъка, за да го отворите.</span>
            ) : (
              <>Изберете апартамент в&nbsp;списъка, за да го отворите.</>
            )}
            {plan.areas ? (
              <>
                {' '}
                Цифрите в&nbsp;стаите на плана са <b>площите им в&nbsp;м² по архитектурния проект</b>; увеличете с&nbsp;<b>+</b>, за да ги прочетете отблизо.
              </>
            ) : null}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
