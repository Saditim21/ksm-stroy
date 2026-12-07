import { useLayoutEffect, useRef } from 'react'
import a5 from '../../data/maps/golden-residence.a5.json'

// The 404 page's drawing (spec M3/M4 §7.6; the concept's 404.html:86-107):
// Golden Residence's block А, its 5th floor, on that floor's own architect's
// sheet, as the explorer's plan stage shows it, with one apartment missing.
// The page is not in the drawing, and the drawing shows it.
//
// - The explorer's sheet of блок А's 5th floor, cut as gr-sheet-a5 is but
//   a picture of its own (lost-plan, from the image pipeline:
//   src/data/images/lost.json, rungs of 760 and 1452 px: here it is a
//   decoration, at .4, so it need not be as sharp as the explorer's), its
//   AVIF, else its WebP (notfound.css). It is the page's largest picture, so
//   it is fetched first and never faded (Diptych §5.5). Its manifest is
//   imported by no module: this one names the files itself, and
//   not-found.prerender.test.jsx holds them to the manifest.
// - Over it, in the sheet's own pixels (the viewBox is the whole sheet), the
//   explorer's brass outlines of the floor's apartments, from
//   src/data/maps/golden-residence.a5.json (the 5th floor alone, which the
//   prerender test compares), but for apartment 04: its walls are cut out
//   of the drawing (its outline filled with the stage's ground) and its
//   outline is left dashed. Nothing on the page says which apartment it is,
//   or whose floor: the figure is a picture only, hidden from assistive
//   technology, with no text in it (src/routes.test.jsx).
// - The outlines stay one screen pixel wide, as the explorer's do
//   (PlanSvg.jsx's fit()): the drawing's units per pixel, --u, its viewBox's
//   width over its width on screen, measured as it changes size, the only
//   work done in JS. Until then notfound.css gives the width at the drawing's
//   common sizes. The outlines draw themselves in turn on arrival (pathLength
//   1, --i), the missing apartment last: notfound.css, all CSS.
//
// A static module, imported only by the 404 page (src/routes/not-found.jsx),
// so none of it reaches another route's first load: the block pages load the
// 404 page lazily (src/routes/BlockRoute.jsx).

// Each rung's stem, as the pipeline names it (assets.test.js finds them here).
const RUNGS = [
  { stem: '/img/lost-plan-760', w: 760 },
  { stem: '/img/lost-plan-1452', w: 1452 },
]
const srcSet = (ext) => RUNGS.map(({ stem, w }) => `${stem}.${ext} ${w}w`).join(', ')
// The drawing's width on screen: the figure's half of the page less its
// padding on a desktop, at most 760 px; the page's width less its gutters
// on a phone.
const SIZES = '(max-width: 900px) min(760px, calc(100vw - 40px)), min(760px, 42vw)'
const { width, height } = a5

// An outline as an SVG path.
const outline = ({ polygons }) => `M${polygons[0].map((point) => point.join(' ')).join('L')}Z`

// Apartment 04, the one that is not in the drawing.
const MISSING = '04'
const GONE = outline(a5.units[MISSING])

// The floor's other apartments, 01–03 and 05–12, in the order of their
// numbers (a JSON object lists „10“ to „12“ before „01“): one outline each.
const OUTLINES = Object.entries(a5.units)
  .filter(([suffix]) => suffix !== MISSING)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, unit]) => outline(unit))

export default function LostPlan() {
  const ref = useRef(null)

  // --u: the drawing's units per screen pixel, as it is drawn now.
  useLayoutEffect(() => {
    const svg = ref.current
    const fit = () => {
      const { width: drawn } = svg.getBoundingClientRect()
      if (drawn) svg.style.setProperty('--u', (width / drawn).toFixed(3))
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(svg)
    return () => observer.disconnect()
  }, [])

  return (
    <figure className="lost__plan" aria-hidden="true">
      <div className="lost__draw">
        <picture>
          <source type="image/avif" srcSet={srcSet('avif')} sizes={SIZES} />
          <img className="lost__drawing" src={`${RUNGS[0].stem}.webp`} srcSet={srcSet('webp')} sizes={SIZES} width={width} height={height} alt="" fetchPriority="high" decoding="async" />
        </picture>
        <svg ref={ref} viewBox={`0 0 ${width} ${height}`} focusable="false">
          <path className="lost__cut" d={GONE} />
          <g className="lost__units">
            {OUTLINES.map((d, i) => (
              <path key={d} d={d} pathLength="1" style={{ '--i': i }} />
            ))}
          </g>
          <path className="lost__gone" d={GONE} />
        </svg>
      </div>
    </figure>
  )
}
