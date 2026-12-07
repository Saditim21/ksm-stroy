import { useLayoutEffect, useRef } from 'react'
import a5 from '../../data/maps/golden-residence.a5.json'

// The 404 page's drawing (spec M3/M4 §7.6; the concept's 404.html:86-107):
// Golden Residence's block А, its 5th floor, on that floor's own architect's
// sheet, as the explorer's plan stage shows it, with one apartment missing.
// The page is not in the drawing, and the drawing shows it.
//
// - The explorer's own sheet of блок А's 5th floor (gr-sheet-a5, from the
//   image pipeline: src/data/images/gr-sheets.json, its one 1452 px rung),
//   its AVIF, else its WebP, at .4 (notfound.css). It is the page's largest
//   picture, so it is fetched first and never faded (Diptych §5.5). Its
//   manifest stays with Golden Residence's chunks: this module names the two
//   files itself, and not-found.prerender.test.jsx holds them to the
//   manifest.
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

const PLAN = '/img/gr-sheet-a5-1452'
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
          <source type="image/avif" srcSet={`${PLAN}.avif`} />
          <img className="lost__drawing" src={`${PLAN}.webp`} width={width} height={height} alt="" fetchPriority="high" decoding="async" />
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
