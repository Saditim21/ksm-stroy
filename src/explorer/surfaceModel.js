// What only the surfaces read from the explorer's model (model.js): the unit
// panel's previous and next (ExplorerDialogs.jsx, UnitPanel.jsx, spec §7.7).
// Only modules of the surfaces' lazy chunk (surfaces.js) import it, so it
// travels in no route's first-load JS, as model.js does for buildModel and
// findUnit, which every explorer's first load needs (rulings C7.7, FR5).
import { floorKey } from './model'

/** The unit `delta` places from `unit` on its floor, going round from either
 * end (spec §7.7): the unit panel's previous and next. */
export function stepUnit(model, unit, delta) {
  const units = model.floors.get(floorKey(unit.block, unit.floor))?.units ?? [unit]
  const at = Math.max(0, units.indexOf(unit))
  return units[(((at + delta) % units.length) + units.length) % units.length]
}
