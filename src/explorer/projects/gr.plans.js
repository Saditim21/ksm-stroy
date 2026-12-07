// Golden Residence's plans, as the surfaces read a project's (plans.js; the
// shape is useExplorer.js's), each a named export, so the module is the
// plans GR_PROJECT.loadPlans() hands over: each floor's own architect's
// sheet (golden-residence.sheets.json: the sixteen floors, cropped to the
// building, with each apartment's outline and its number badge's two places
// in the sheet's own pixels; client feedback §5.6.2), the sheets' pictures
// (gr-sheets.json: one width each), the number each apartment shows on them
// and the word they give a floor. A chunk of its own, loaded with an opened
// floor's surfaces (gr.js), so none of it is in a route's first-load JS
// (M3 §10).
import { GR_FACTS } from '../../config/facts'
import grSheets from '../../data/images/gr-sheets.json'
import sheets from '../../data/maps/golden-residence.sheets.json'
import { formatDecimal } from '../../utils/format'
import { floorKey } from '../model'

// A sheet's apartments in their order, by suffix: a JSON object lists „10“ to
// „12“ before „01“.
const shapesOf = ({ units }) => Object.entries(units)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([unitSuffix, { polygons, badge, zoomed }]) => Object.freeze({ type: 'apartment', unitSuffix, polygons, badge, zoomed }))

const cache = new Map()

/** A floor's plan: its own sheet and the 12 apartments on it, on the sheet's
 * own pixels (a unit of the grid is a pixel); each sheet gives its rooms'
 * areas, so there is no note. */
export function floorPlan(block, floor) {
  const key = floorKey(block, floor)
  if (!cache.has(key)) {
    const sheet = sheets[key]
    cache.set(key, Object.freeze({
      image: grSheets[sheet.image],
      imageWidth: sheet.width,
      imageHeight: sheet.height,
      pxPerUnit: 1,
      shapes: Object.freeze(shapesOf(sheet)),
      areas: true,
      note: null,
      digitPx: sheet.digitPx,
    }))
  }
  return cache.get(key)
}

// „501“: the floor, then the unit's number on it.
export const unitNumber = (unit) => `${unit.floor}${unit.suffix}`

// The floor's кота, where the drawings give it (spec §9: only А1).
export function floorMeta({ block, floor }) {
  const level = GR_FACTS.elevations[`${block}-${floor}`]
  return level == null ? null : `кота +${formatDecimal(level)}`
}
