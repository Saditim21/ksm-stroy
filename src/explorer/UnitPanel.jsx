import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Button from '../components/ui/Button'
import Seam from '../components/ui/Seam'
import StatusChip from '../components/ui/StatusChip'
import { statusKeyOf, statusWord } from '../components/ui/status'
import { PRIMARY_PHONE } from '../config/site'
import useScrollLock from '../hooks/useScrollLock'
import useMotionNow from '../motion/useMotionNow'
import { formatDecimal } from '../utils/format'
import { typeName } from '../utils/roomTypes'
import { trapTab } from '../utils/trapTab'
import { frameUnit, PANEL_PLAN_1440, planShapes } from './planGeometry'
import { findUnit, floorKey } from './model'
import PlanSvg from './PlanSvg'
import PlanZoom, { Sign } from './PlanZoom'
import { afterimage } from './planMotion'
import { stepUnit } from './surfaceModel'
import usePlanSize from './usePlanSize'
import usePlanZoom from './usePlanZoom'

// The apartment view (client feedback §5.5; spec §7.7; M3 §6.4): one apartment
// over its floor, a modal dialog named for it, for readers who are often older:
// light, large and plain, nothing in it under 14 px (explorer.css).
// - The plan: the apartment on its floor's own sheet, framed so that the areas
//   printed in its rooms read, outlined in its status's colour, the rest
//   veiled. Nothing lies over it: the bar under it says what it is, and has
//   „+“, „−“ and „Целият апартамент“ (usePlanZoom.js) where there is something
//   to zoom. A floor with no drawing (Многофамилна's attic) has its line alone.
// - Where production has a plan of the apartment itself (plan.own,
//   Многофамилна's), it opens on that one, drawn whole and zoomed alike. A
//   switch over it, „План на етажа / План на апартамента“, turns to the
//   floor's (projects/mn.plans.css), for this apartment: each step starts over.
// - The facts: „А *502*“ („А-*101*“ on Многофамилна) and its status; its block,
//   floor (with the project's word after it, plans.js's floorWord), type and
//   exposure; its areas and its price, those the sheet gives; the date of
//   numbers that are not live; and the inquiry and KSM's phone, or why a sold
//   or a blocked apartment has neither, a sold one's with how many are free on
//   its floor. Then the previous and the next on the floor, round from either
//   end.
//
// `unitId` is a label („А 501“), looked up through normalizeUnitId; the parent
// (ExplorerDialogs.jsx) shows the view only for a unit the model has.
// onStep(-1 | 1) asks for the previous or the next, and onInquire gets the
// unit. `plans` are the project's (plans.js), and `dated` the provider's.
//
// - Escape closes it, anywhere, and goes no further: the floor view under it
//   stays (its own keys wait while it is covered). Tab stays inside. A press on
//   the backdrop closes it too. The focus moves to the inquiry after 500 ms
//   (20 ms without motion), else to the close; the parent gives it back.
// - The page holds still under it (useScrollLock).
// - With motion (useMotionNow): the view fades in, its halves open outward from
//   the seam and the seam draws; a step fades the facts out and the next
//   one's in; on close a clone of its last frame fades out.

const FOCUS_AFTER_MS = 500
const FOCUS_AT_ONCE_MS = 20
const CLOSE_FADE_S = 0.25
const NBSP = String.fromCharCode(0xa0)
const bound = (words) => words.replaceAll(' ', NBSP)

// Why a status has nothing to offer; any other has the inquiry and the phone.
// `free` is how many on the floor are. A no-break space after each one-letter
// word and each number (spec §3.3).
const NOTES = {
  sold: (free) => `Този апартамент е${NBSP}продаден. На етажа ${free ? `има ${free}${NBSP}${statusWord('available', free)}` : 'няма свободни'}.`,
  blocked: () => 'Този апартамент не се предлага в момента.',
}

// „А 501“ and „А-101“ as the title sets them: the block's letter with the
// space or the dash after it, and the number in the italic.
function splitLabel(label) {
  const match = /^(\S+?[\s-]+)(.+)$/.exec(label)
  return match ? [match[1], match[2]] : [null, label]
}

// On a phone the facts have no box of their own (explorer.css), so a fade or a
// clip set on it would not show: what they hold moves.
const moving = (facts) => (getComputedStyle(facts).display === 'contents' ? [...facts.children] : facts)

// An area's figure, a small „м²“ after it.
const area = (value) => (value == null ? '—' : (
  <>
    {formatDecimal(value)}
    <small>{NBSP}м²</small>
  </>
))

function Fact({ term, children }) {
  return (
    <div>
      <dt>{term}</dt>
      <dd>{children}</dd>
    </div>
  )
}

// The apartment's own plan, or its part of its floor's sheet, and the bar
// under it.
function Plan({ plan, unit, units }) {
  const motionNow = useMotionNow()
  const own = plan.own?.[unit.label] ?? null
  // Whether the visitor turned to the floor's, for this apartment.
  const [turned, setTurned] = useState(false)
  const [openedFor, setOpenedFor] = useState(unit.id)
  if (openedFor !== unit.id) {
    setOpenedFor(unit.id)
    setTurned(false)
  }
  const showOwn = Boolean(own) && !turned
  const shown = showOwn ? own : plan
  const { drawing, pxPerUnit, digitPx } = shown
  // How close it opens, in px to a unit: as close as the zoom goes, for the
  // areas printed in the rooms. Многофамилна's line art has none that read.
  const max = shown.areas ? 2 * pxPerUnit : 2
  // All of a drawing that has no outline of the apartment, as its own plan.
  const { bbox } = planShapes(shown).find(({ suffix }) => suffix === unit.suffix)
    ?? { bbox: { x: 0, y: 0, w: shown.imageWidth, h: shown.imageHeight } }
  // Each plan opens whole, by the size the sheet has with it.
  const opened = `${unit.id} ${drawing}`
  const [sheet, setSheet] = useState(null)
  const zoom = usePlanZoom({
    fit: frameUnit(bbox, usePlanSize(sheet, opened) ?? PANEL_PLAN_1440, { max }).box,
    pxPerUnit,
    readable: digitPx ? 12 / digitPx : null,
    resetKey: opened,
  })

  // Another drawing fades in (the concept's mnogofamilna.js:881).
  const drawn = useRef(drawing)
  useLayoutEffect(() => {
    if (drawn.current === drawing) return
    drawn.current = drawing
    motionNow()?.gsap.fromTo(sheet.querySelector('svg.plan'), { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out', clearProps: 'opacity' })
  }, [drawing, sheet, motionNow])

  return (
    <>
      {own ? (
        <div className="seg up__views" role="group" aria-label="План">
          <button type="button" aria-pressed={!showOwn} onClick={() => setTurned(true)}>
            План на етажа
          </button>
          <button type="button" aria-pressed={showOwn} onClick={() => setTurned(false)}>
            План на апартамента
          </button>
        </div>
      ) : null}
      {/* A phone's plan is the apartment's shape, and no taller than it opens
          (explorer.css). Another drawing is another svg: in the same one the
          last would show, stretched, until it loads. */}
      <div ref={setSheet} className={showOwn ? 'up__sheet up__own' : 'up__sheet'} style={{ '--unit': `${bbox.w} / ${bbox.h}`, '--tallest': `${max * bbox.h}px` }}>
        <PlanSvg
          key={drawing}
          plan={shown}
          units={units}
          mode="crop"
          focus={unit.suffix}
          label={showOwn ? `План на апартамент ${unit.label}: стаите и площите им` : undefined}
          viewBox={zoom.box}
          svgRef={zoom.svgRef}
          handlers={zoom.handlers}
        />
      </div>
      <div className="up__bar">
        <p className="up__cap">
          {showOwn ? <>План на апартамент {unit.label}.</> : plan.note ?? (
            <>
              Разпределение по архитектурния проект, блок{NBSP}{unit.block}, етаж{NBSP}{unit.floor}. Цифрите в{NBSP}стаите са площите им в{NBSP}м².
            </>
          )}
        </p>
        {zoom.canZoom ? <PlanZoom className="up__zoom" zoom={zoom} whole="Целият апартамент" /> : null}
      </div>
    </>
  )
}

/** The view of the unit `unitId` names, or nothing for a unit the model does
 * not have. */
export default function UnitPanel({ model, unitId, ...handlers }) {
  const unit = findUnit(model, unitId)
  return unit ? <Panel model={model} unit={unit} {...handlers} /> : null
}

function Panel({ plans, dated = null, model, unit, arriving = null, onClose, onStep, onInquire }) {
  const rootRef = useRef(null)
  const boxRef = useRef(null)
  const leftRef = useRef(null)
  const rightRef = useRef(null)
  const titleId = useId()
  const motionNow = useMotionNow()
  // Where a classic scrollbar (Windows) keeps its gutter, the strip takes the
  // colour beside it (explorer.css).
  useScrollLock('var(--up-strip)')
  const plan = plans[floorKey(unit.block, unit.floor)]

  // The way in, before the first paint. None for a view that comes with its
  // page (`arriving.current`, how the page came: ExplorerContext.jsx): the
  // doors open on it, and Back brings it at once.
  useLayoutEffect(() => {
    const motion = motionNow()
    const root = rootRef.current
    if (!motion || !root || arriving?.current) return undefined
    const { gsap } = motion
    const halves = [leftRef.current, moving(rightRef.current)]
    const seam = root.querySelector('.up__box > .seam')
    const timeline = gsap.timeline({ onComplete: () => gsap.set([root, ...halves, seam].flat(), { clearProps: 'opacity,clipPath,transform' }) })
      .fromTo(root, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0)
      .fromTo(halves[0], { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'expo.inOut' }, 0.05)
      .fromTo(halves[1], { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'expo.inOut' }, 0.05)
      .fromTo(seam, { scaleY: 0 }, { scaleY: 1, duration: 0.6, ease: 'expo.out' }, 0)
    return () => timeline.kill()
    // The way in runs once, as the view mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A step's arrival: the next one's facts fade in, from their top. On a phone
  // the view scrolls as one, and its top has the plan.
  const shownId = useRef(unit.id)
  useLayoutEffect(() => {
    if (shownId.current === unit.id) return
    shownId.current = unit.id
    for (const { current } of [boxRef, rightRef]) current.scrollTop = 0
    motionNow()?.gsap.fromTo(moving(rightRef.current), { opacity: 0 }, { opacity: 1, duration: 0.25, clearProps: 'opacity' })
  }, [unit, motionNow])

  // The way out: a clone of the last frame fades where the view was, unless
  // the page itself is going. A step still fading out goes with the view, so
  // it never asks for the next unit once the view has closed.
  const stepping = useRef(null)
  useLayoutEffect(() => {
    const node = rootRef.current
    const page = window.location.pathname
    return () => {
      stepping.current?.kill()
      const motion = motionNow()
      if (motion && window.location.pathname === page) afterimage(motion.gsap, node, CLOSE_FADE_S)
    }
    // Once, as the view goes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The focus moves in: to the inquiry, or to the close where there is none.
  useEffect(() => {
    const timer = setTimeout(() => {
      const root = rootRef.current
      if (!root || root.contains(document.activeElement)) return
      ;(root.querySelector('.up__ask .btn') ?? root.querySelector('.up__close')).focus({ preventScroll: true })
    }, motionNow() ? FOCUS_AFTER_MS : FOCUS_AT_ONCE_MS)
    return () => clearTimeout(timer)
    // Once, as the view opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Escape and Tab, wherever the focus is, before anything under the view
  // hears them.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
      } else if (event.key === 'Tab' && rootRef.current) {
        trapTab(event, rootRef.current)
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => document.removeEventListener('keydown', onKeyDown, true)
  }, [onClose])

  // A press on the backdrop, begun and ended there. A drag that leaves the box,
  // off the plan's edge, clicks the backdrop too.
  const pressed = useRef(false)
  const backdrop = {
    onPointerDown: (event) => {
      pressed.current = event.target === event.currentTarget
    },
    onPointerUp: (event) => {
      if (event.target !== event.currentTarget) pressed.current = false
    },
    onClick: (event) => {
      if (pressed.current && event.target === event.currentTarget) onClose()
    },
  }

  const units = model.floors.get(floorKey(unit.block, unit.floor))?.units ?? [unit]
  const [previous, next] = [stepUnit(model, unit, -1), stepUnit(model, unit, 1)]
  const [letter, number] = splitLabel(unit.label)
  const note = NOTES[statusKeyOf(unit.status)]?.(units.filter(({ status }) => status === 'available').length)
  // „Блок А · Етаж 5 · Тристаен“; the exposure follows in a span of its own.
  const word = plan.floorWord?.(unit)
  const sub = [`Блок${NBSP}${unit.block}`, `Етаж${NBSP}${unit.floor}${word ? `, ${word}` : ''}`, typeName(unit.type)].filter(Boolean).join(' · ')

  // A step: the facts fade out first, with motion.
  const step = (delta) => {
    const motion = motionNow()
    stepping.current?.kill()
    if (!motion) onStep(delta)
    else stepping.current = motion.gsap.to(moving(rightRef.current), { opacity: 0, duration: 0.12, onComplete: () => onStep(delta) })
  }

  return createPortal(
    <div ref={rootRef} className="up" role="dialog" aria-modal="true" aria-labelledby={titleId} data-lenis-prevent="" {...backdrop}>
      <div ref={boxRef} className={plan.drawing ? 'up__box' : 'up__box up__box--bare'}>
        {/* Its word shows on a phone. */}
        <button type="button" className="up__close" aria-label="Затворете" onClick={onClose}>
          <Sign size={22} d="M4 4l14 14M18 4L4 18" />
          <span>Затворете</span>
        </button>
        <Seam />
        <div ref={leftRef} className={plan.drawing ? 'up__l paper' : 'up__l'}>
          {plan.drawing ? <Plan plan={plan} unit={unit} units={units} /> : <p className="up__cap">{plan.note}</p>}
        </div>
        <div ref={rightRef} className="up__r">
          <div className="up__head">
            <p className="up__id">
              <span id={titleId} className="up__name">
                {letter}
                <em>{number}</em>
              </span>{' '}
              <StatusChip status={unit.status} text={unit.statusText} />
            </p>
            <p className="up__sub">
              {sub}
              {unit.exposure ? <> · <span>Изложение:{NBSP}{unit.exposure}</span></> : null}
            </p>
          </div>
          <dl className="up__dl">
            <Fact term="Обща площ">{area(unit.totalArea)}</Fact>
            <Fact term="Застроена площ">{area(unit.builtArea)}</Fact>
            {unit.idealParts == null ? null : <Fact term="Идеални части">{area(unit.idealParts)}</Fact>}
            {unit.price ? <Fact term="Цена">{unit.price}</Fact> : null}
          </dl>
          {dated ? <p className="up__date">По данни към {dated}.</p> : null}
          {note ? <p className="up__note">{note}</p> : (
            <>
              <div className="up__ask">
                <Button variant="solid" onClick={() => onInquire(unit)}>
                  Изпратете запитване за{NBSP}{bound(unit.label)}
                </Button>
              </div>
              <Button className="up__call" href={`tel:${PRIMARY_PHONE.tel}`}>
                Обадете се: {bound(PRIMARY_PHONE.label)}
              </Button>
            </>
          )}
          {units.length > 1 ? (
            <nav className="up__nav" aria-label="Апартаменти на етажа">
              <button type="button" onClick={() => step(-1)}>
                <Sign size={18} d="M15 9H4M8 4L3 9l5 5" />
                {previous.label}
              </button>
              <button type="button" onClick={() => step(1)}>
                {next.label}
                <Sign size={18} d="M3 9h11M10 4l5 5-5 5" />
              </button>
            </nav>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  )
}
