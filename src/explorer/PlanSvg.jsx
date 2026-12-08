import { useId, useImperativeHandle, useState } from 'react'
import { statusKeyOf } from '../components/ui/status'
import { unitButtonLabel } from '../utils/units'
import { badgeFit, planBox, planShapes } from './planGeometry'
import { PLAN_MODES, usePlanSize } from './planModes'
import './explorer.css'

// One renderer for every plan of a floor (spec §7.4; M3 §6.4; client feedback
// §5.4): a project's plan (plans.js), its outlines matched by suffix to the
// floor's units from the sheets. What it draws over the architect's sheet
// leaves every number printed there readable (explorer.css has the looks):
// - an apartment is an outline in its status's colour, 3 px on screen at any
//   size, over a light tint of it. A blocked one's is dashed, and so is one
//   of a status the rules do not know, which has no tint; in mini, whose
//   outlines count as 1 long, both come out solid;
// - an outline the data has no unit for is a thin grey line (data-status
//   none), and a unit with no outline adds nothing;
// - the stage's badges have the numbers, one layer over every apartment: out
//   in the corridor, over the numbers the sheet prints, or inside the
//   apartments on a plan too small for that (badgeFit). Their digits are 14 px
//   or more on screen, whatever the badge's size. A badge with no place on the
//   sheet is not drawn. The number is the plan's (plan.unitNumber, its project's,
//   plans.js): „501“ on Golden Residence's floor 5, „101“ on Многофамилна's
//   floor 2. For a pointer a badge is its apartment; assistive technology
//   skips it, for the apartment's button says the number and the status.
//
// The modes:
// - mini, the edge panel's and the sheet's: the union of the block's units,
//   padded 4, with no drawing and no numbers, hidden from assistive
//   technology; a pointer opens a unit (onUnit). Its outlines have a
//   pathLength of 1, so they can draw (planMotion.js);
// - stage, the plan stage's: padded 14, or framed by `viewBox`, over the
//   drawing. Interactive: a group named `label`, its units buttons named as
//   every unit list names them (unitButtonLabel), which Enter, Space or a
//   click opens (onUnit). Pointing at a unit, or focusing it, makes it hot
//   (onHot);
// - crop, the apartment view's: `viewBox` frames one unit, `focus` (a
//   suffix), over the drawing. It has its outline, with no tint and nothing to
//   click, and a veil over everything else, the sheet's edge too. Hidden from
//   assistive technology, but for an apartment's own plan, a drawing with no
//   outlines: a picture named `label`.
// The drawing is the plan's own (plan.drawing), where its project has one. It
// fades in once it has loaded (explorer.css), under the plan's own class where
// it has one (plan.className). What holds the plan is its paper, light in both
// themes (.paper), and clips it (extract §8.3.4).
//
// `hot` (a suffix) is the unit a pointer, the keyboard or the stage's table
// is on. Its outline is drawn once more, at 5 px, over the others': neighbours
// share a wall, where the later one's line covers the earlier's.
//
// `svgRef` and `handlers` are the zoom's (usePlanZoom.js), whose `box` is the
// `viewBox`.

// The veil's outside: past anything a crop can show around its sheet. The
// apartment's outline after it is its hole (even-odd).
const VEIL = 'M-1e4-1e4h3e4v3e4h-3e4z'

export default function PlanSvg({ plan, units, mode = 'mini', viewBox, hot = null, focus = null, label, svgRef = null, handlers, onUnit, onHot }) {
  const { pad, drawing } = PLAN_MODES[mode] ?? PLAN_MODES.mini
  const interactive = mode === 'stage'
  const crop = mode === 'crop'
  const [svg, setSvg] = useState(null)
  useImperativeHandle(svgRef, () => svg, [svg])
  const size = usePlanSize(interactive ? svg : null)
  const box = viewBox ?? planBox(plan, pad)
  const shapes = planShapes(plan).filter(({ suffix }) => !crop || suffix === focus)
  const bySuffix = new Map(units.map((unit) => [unit.suffix, unit]))
  const statusOf = (suffix) => (bySuffix.has(suffix) ? statusKeyOf(bySuffix.get(suffix).status) : 'none')
  const lit = shapes.find(({ suffix }) => suffix === hot && bySuffix.has(suffix))
  const href = drawing ? plan.drawing ?? null : null
  // The drawing that has loaded: a new floor's waits for its own.
  const [loaded, setLoaded] = useState(null)
  // Line art is light, made for a dark ground: a filter draws it in black. It
  // is the svg's own, for Safari applies no CSS filter inside an svg (WebKit
  // bug 246106).
  const inkId = useId()
  const ink = plan.className?.includes('plan--line') ? `url(#${inkId})` : undefined

  // The badges: k units of the viewBox to a px on screen (1 until measured).
  const k = size ? Math.max(box.w / size.w, box.h / size.h) : 1
  const { size: badgeSize, placeOf } = badgeFit(k, plan)

  const suffixOf = (event) => event.target.closest?.('[data-suffix]')?.dataset.suffix
  const openUnit = (event) => {
    const unit = bySuffix.get(suffixOf(event))
    if (!unit) return
    // A badge takes no focus: its apartment's button does, as from a click on
    // the apartment, so that what opens can give it back.
    if (event.target.closest('.u-badge')) svg.querySelector(`.u-hit[data-suffix="${unit.suffix}"]`).focus({ preventScroll: true })
    onUnit(unit, event)
  }
  const onKeyDown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    const unit = bySuffix.get(suffixOf(event))
    if (!unit) return
    event.preventDefault()
    onUnit?.(unit, event)
  }
  // A unit is hot while a hovering pointer is on it (never a finger passing
  // over), or while it has the focus.
  const hotFrom = (event) => {
    const suffix = suffixOf(event)
    if (bySuffix.has(suffix)) onHot(suffix)
  }
  const pointing = interactive && onHot
    ? {
        onPointerOver: (event) => {
          if (event.pointerType !== 'touch' && event.pointerType !== 'pen') hotFrom(event)
        },
        onPointerLeave: (event) => {
          if (event.pointerType !== 'touch' && event.pointerType !== 'pen') onHot(null)
        },
        onFocus: hotFrom,
        onBlur: () => onHot(null),
      }
    : {}

  return (
    <svg
      ref={mode === 'mini' ? undefined : setSvg}
      className={['plan', `plan--${mode}`, plan.className].filter(Boolean).join(' ')}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      preserveAspectRatio="xMidYMid meet"
      role={interactive ? 'group' : label && 'img'}
      aria-label={label}
      aria-hidden={interactive || label ? undefined : 'true'}
      focusable="false"
      onClick={onUnit ? openUnit : undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
      {...pointing}
      {...handlers}
    >
      {href ? (
        <>
          {ink ? <filter id={inkId}><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" /></filter> : null}
          <image
            className="drawing"
            href={href}
            filter={ink}
            x="0"
            y="0"
            width={plan.imageWidth}
            height={plan.imageHeight}
            preserveAspectRatio="none"
            data-loaded={loaded === href ? '' : undefined}
            onLoad={() => setLoaded(href)}
          />
        </>
      ) : null}
      {crop && shapes.length > 0 ? <path className="u-veil" d={VEIL + shapes[0].d} /> : null}
      <g className="units">
        {shapes.map(({ suffix, d }) => {
          const unit = bySuffix.get(suffix)
          const button = interactive && unit ? { tabIndex: 0, role: 'button', 'aria-label': unitButtonLabel(unit) } : {}
          return (
            <g
              key={suffix}
              className="u"
              data-suffix={suffix}
              data-status={statusOf(suffix)}
              data-hot={hot === suffix && unit ? '' : undefined}
            >
              {unit && !crop ? <path className="u-fill" d={d} /> : null}
              <path className="u-shape" d={d} pathLength={mode === 'mini' ? '1' : undefined} />
              {unit && !crop ? <path className="u-hit" d={d} data-suffix={suffix} {...button} /> : null}
            </g>
          )
        })}
      </g>
      {lit ? <path className="u-lit" d={lit.d} data-status={statusOf(lit.suffix)} /> : null}
      {interactive ? (
        <g className="u-badges" aria-hidden="true">
          {shapes.filter(({ suffix, badge }) => badge && bySuffix.has(suffix)).map((shape) => {
            const { suffix } = shape
            return (
              <g key={suffix} className="u-badge" data-suffix={suffix} data-status={statusOf(suffix)} transform={`translate(${placeOf(shape).join(' ')}) scale(${k * badgeSize})`}>
                <rect x="-23" y="-14" width="46" height="28" rx="14" />
                <text transform={`scale(${Math.max(1, 1 / badgeSize)})`}>{plan.unitNumber(bySuffix.get(suffix))}</text>
              </g>
            )
          })}
        </g>
      ) : null}
    </svg>
  )
}
