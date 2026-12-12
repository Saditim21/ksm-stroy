import { useLayoutEffect, useState } from 'react'

/** The size `svg` is drawn at, { w, h } in CSS px, as it changes: null until
 * it has been measured, and the last one measured once there is no svg. A new
 * `key` measures it again before the paint, which an observer comes after.
 * For the plans' renderer (PlanSvg.jsx), the zoom (usePlanZoom.js) and the
 * apartment view (UnitPanel.jsx). */
export default function usePlanSize(svg, key) {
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
