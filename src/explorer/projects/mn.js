// Многофамилна жилищна сграда, as the one explorer reads a project (spec M3
// §2, §5, §6.3, §6.4; the shape is useExplorer.js's): two blocks of
// apartments on floors 2–10, eight a floor, numbered by the data (А-101 is on
// floor 2), the top floor the attic. Its apartments, as a page counts and
// names them, are MN_UNITS (mn.units.js): its id, floors and labels, and its
// numbers, the dated snapshot of 01.12.2025 until the store holds live rows
// of both its blocks, which its sheets would give once they are published:
// the date goes with them. Продажби's board reads MN_UNITS alone.
//
// Its facade is the front by day (client feedback 2026-12; mn-front), which
// lies where the night render the map was drawn on did, taken by the same
// camera. Its geometry on the building map's grid of 1200 × 848, its crops
// and the cut of its sky are its stylesheet's (src/explorer/mn-facade.css),
// under the facade's class; this module brings it, so no other project's
// pages load it (M3 §10).
//
// Its plans' data are there at once (ruling PF3: the block pages prerender
// mini plans of its typical floor, which serves floors 2–9; the attic has
// none); its drawings and its apartments' own plans are a chunk of their own
// (mn.plans.js), which the dialogs load.
import mnImages from '../../data/images/mnogofamilna.json'
import building from '../../data/maps/mnogofamilna.building.json'
import floors from '../../data/maps/mnogofamilna.floors.json'
import { MN_FACTS } from '../../data/mnogofamilna/facts'
import { floorMeta, floorWord, MN_UNITS } from './mn.units'
import '../mn-facade.css'

// A floor's plan, from the data alone and, once the chunk is in, its drawings
// and look (plans.js; planGeometry.js's planOf). Each block has a typical
// floor for its floors 2–9, on the grid of 1200 × 618: block Б's outlines are
// the mirror image of block А's, as KSM's drawings of its apartments are
// (client feedback 2026-12, Task 14a). Under them is the block's drawing:
// - block А, the architect's drawing of the typical floor (mn-plan-drawing,
//   1748 px wide: 1748 / 1200 pixels to a unit of the grid), with its rooms'
//   areas, for which it carries a caption;
// - block Б, the line art (mn-plan-line, 2400 px: 2 pixels to a unit), made
//   of block А's: turned left to right, without its numbers and areas. Its
//   own areas are still to come. Under its own class (plan--line).
// The attic has none: no drawing, no outlines, and a line saying so. The
// numbers of the 12 px rule of Golden Residence's sheets are not here: the
// drawing's digits are not measured (digitPx is null).
const GRID = Object.freeze({ imageWidth: floors[0].imageWidth, imageHeight: floors[0].imageHeight })
// No-break spaces in „етажи 2–9“ and „блок Б“, and after „с“.
const NOTES = Object.freeze({
  typical: 'Разпределение на типов етаж (етажи 2–9) по архитектурния проект',
  lineArt: 'Планът на блок Б с площите на стаите предстои.',
  attic: 'Планът на таванския етаж с площите на стаите предстои.',
})
const DRAWN = Object.freeze({
  'А': Object.freeze({ pxPerUnit: 1748 / GRID.imageWidth, areas: true, note: NOTES.typical }),
  'Б': Object.freeze({ pxPerUnit: 2400 / GRID.imageWidth, areas: false, note: NOTES.lineArt }),
})

function floorPlanOf(block, floor, { drawings, className } = {}) {
  const base = { ...GRID, digitPx: null }
  const map = floors.find(({ appliesTo }) => appliesTo.blocks.includes(block) && appliesTo.floors.includes(floor))
  if (!map) return { ...base, image: null, pxPerUnit: 1, shapes: [], areas: false, note: NOTES.attic }
  const line = block === 'Б'
  return {
    ...base,
    ...DRAWN[block],
    image: drawings?.[block] ?? null,
    shapes: map.shapes,
    className: className && (line ? `${className} plan--line` : className),
  }
}

// Each block's band on the grid, as wide as its towers (the concept's
// mnogofamilna.js:262).
const BANDS = Object.freeze({ 'А': Object.freeze([70, 516]), 'Б': Object.freeze([700, 1146]) })

// The facade's floors are its bands, 6 inside them, at each floor's height
// on the building map (the concept's :455-458): a floor that lights, lights
// across its block's towers.
const map = Object.freeze({
  ...building,
  shapes: building.shapes.map((shape) => {
    if (shape.type !== 'floor') return shape
    const ys = shape.polygons[0].map(([, y]) => y)
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)]
    const [left, right] = [BANDS[shape.block][0] + 6, BANDS[shape.block][1] - 6]
    return { ...shape, polygons: [[[left, top], [right, top], [right, bottom], [left, bottom]]] }
  }),
})

export const MN_PROJECT = Object.freeze({
  ...MN_UNITS,
  types: Object.freeze(Object.keys(MN_FACTS.types).sort()),
  exposureNote: null,
  facade: Object.freeze({
    map,
    // The front by day. Its sky is cut away (mn-facade.css), so it waits on
    // the page's ground, not on a block of its colour.
    picture: Object.freeze({ ...mnImages['mn-front'], color: 'transparent' }),
    // The picture's width by the window's, as Golden Residence's is
    // (projects/gr.js); both blocks show from 1360 px here (mn-facade.css).
    sizes: '(max-width: 559px) 144vw, (max-width: 999px) 861px, (max-width: 1359px) 74vw, 44vw',
    alt: 'Фасада на Многофамилна жилищна сграда',
    className: 'fx--mn',
    // The courtyard between the blocks (the concept's mnogofamilna.js:258).
    seam: Object.freeze({ x: 609.5, top: 150, bottom: 598 }),
    // Its block names apart in the page's text, „Блок А Блок Б“, as they are
    // on the screen, not run together: the page names its blocks on its
    // facade (the routes contract reads „блок А“ before anything but a
    // letter, tests/contracts/site.jsx). Golden Residence's and Home's
    // markup stays as it was (M3 §6.4).
    namesApart: true,
  }),
  plans: Object.freeze({
    floors,
    floorPlan: floorPlanOf,
    // „101“ on floor 2, as its label has it.
    unitNumber: (unit) => `${unit.floor - 1}${unit.suffix}`,
    // The attic's words, „тавански етаж“ and „етаж 10, тавански“, the
    // apartments' own (mn.units.js).
    floorMeta,
    floorWord,
  }),
  loadPlans: () => import('./mn.plans'),
})
