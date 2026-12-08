import { useLayoutEffect, useState } from 'react'

// The plan renderer's modes (spec §7.4; extract §4.22), for PlanSvg.jsx: per
// mode, the viewBox's padding, and whether the drawing lies under the units.
// And a plan's size on screen, for the renderer and the zoom (usePlanZoom.js).
export const PLAN_MODES = {
  mini: { pad: 4, drawing: false },
  stage: { pad: 14, drawing: true },
  crop: { pad: 14, drawing: true },
}

/** The size `svg` is drawn at, { w, h } in CSS px, as it changes: null until
 * it has been measured, and the last one measured once there is no svg. A new
 * `key` measures it again before the paint, which an observer comes after. */
export function usePlanSize(svg, key) {
  const [size, setSize] = useState(null)
  useLayoutEffect(() => {
    if (!svg) return undefined
    const measure = () => {
      const { width: w, height: h } = svg.getBoundingClientRect()
      if (w && h) setSize((was) => (was?.w === w && was.h === h ? was : { w, h }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(svg)
    return () => observer.disconnect()
  }, [svg, key])
  return size
}
