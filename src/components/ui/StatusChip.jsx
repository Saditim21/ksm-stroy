import { STATUS_LABEL } from '../../utils/propertyStatus'
import { statusKeyOf, statusLook } from './status'
import { StatusGlyph } from './StatusSwatch'
import './status.css'

// A unit's status (spec §7.9) as a tinted pill (client feedback 2026-12,
// §5.7): its glyph, then its label, both in the status's -ink on its -bg.
// Colour never stands alone. The plain swatch and word are the legend's and
// the counts'.
//
// Ruling R1: a status the rules do not know shows the text the owner wrote in
// the sheet (the unit's statusText, „Скоро"), as production does; without it,
// „Няма информация". It looks blocked. Every known status keeps its own
// label.
export default function StatusChip({ status, text, className = '' }) {
  const key = statusKeyOf(status)
  const label = key === 'unknown' ? text?.trim() || STATUS_LABEL.unknown : STATUS_LABEL[key]
  return (
    <span className={`st st--chip st--${statusLook(key)} ${className}`.trim()}>
      <StatusGlyph status={key} />
      {label}
    </span>
  )
}
