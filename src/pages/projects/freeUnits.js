// Продажби's free apartments (polish spec §3, #svobodni): one building's free
// units, filtered by rooms and a band of floors. Never both buildings' at
// once (the user's answer at Gate C, 2026-12-13).
//
// `buildings` is [{ key: 'gr' | 'mn', project, model }], each model
// buildModel()'s (src/explorer/model.js) or null until its data is in; a unit
// is named by its project's label („А 501“, „А-101“ on Многофамилна's floor 2).
// A filter is { building, type, band }: a building's key, then the rooms and
// the floors, each null for „all“.

/** The rooms a visitor can choose, in the page's words. */
export const TYPES = Object.freeze([
  { key: null, label: 'Всички' },
  { key: 'Ателие', label: 'Ателие' },
  { key: '2-стаен', label: 'Двустаен' },
  { key: '3-стаен', label: 'Тристаен' },
])

/** The floors, by the number each building's page gives them. */
export const BANDS = Object.freeze([
  { key: null, label: 'Всеки' },
  { key: 'low', label: '1–3', from: 1, to: 3 },
  { key: 'mid', label: '4–6', from: 4, to: 6 },
  { key: 'high', label: '7 и нагоре', from: 7, to: Infinity },
])

const bandOf = (key) => BANDS.find((band) => band.key === key)

function matches(unit, { type, band }) {
  if (type && unit.type !== type) return false
  const range = band ? bandOf(band) : null
  return !range || (unit.floor >= range.from && unit.floor <= range.to)
}

/** The free apartments of the filter's building that match it, as
 * [{ unit, label }], by floor, then by number; null until its data is in. */
export function freeUnits(buildings, filter) {
  const { project, model } = buildings.find(({ key }) => key === filter.building)
  if (!model) return null
  return model.units
    .filter((unit) => unit.status === 'available' && matches(unit, filter))
    .sort((a, b) => a.floor - b.floor || a.block.localeCompare(b.block, 'bg') || a.suffix.localeCompare(b.suffix))
    .map((unit) => ({ unit, label: project.unitLabel(unit) }))
}

/** How many free apartments the choice `value` for `field` ('building',
 * 'type' or 'band') would show, the rest of `filter` kept; null until the
 * data of the building it counts is in, never a false 0. */
export function countFree(buildings, filter, field, value) {
  return freeUnits(buildings, { ...filter, [field]: value })?.length ?? null
}
