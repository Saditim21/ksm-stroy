// The buttons of a plan's zoom (client feedback §5.4, §5.5), the same in the
// floor view and the apartment view: „+“, „−“, and `whole`, in words, back to
// what the plan opened on. `zoom` is usePlanZoom's. A button with nothing to
// do is aria-disabled, not disabled, which would drop the keyboard's focus.

/** A control's sign, drawn, on a box of `size`. */
export function Sign({ size, d }) {
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

export default function PlanZoom({ zoom: { fitted, closest, zoomIn, zoomOut, fitAll }, whole, className }) {
  return (
    <div className={className}>
      <button type="button" aria-label="Увеличете плана" aria-disabled={closest} onClick={zoomIn}>
        <Sign size={22} d="M11 4v14M4 11h14" />
      </button>
      <button type="button" aria-label="Намалете плана" aria-disabled={fitted} onClick={zoomOut}>
        <Sign size={22} d="M4 11h14" />
      </button>
      <button type="button" aria-disabled={fitted} onClick={fitAll}>
        <Sign size={22} d="M3 8V3h5M19 8V3h-5M3 14v5h5M19 14v5h-5" />
        {whole}
      </button>
    </div>
  )
}
