// A project's plans, by floor (spec §7.4; M3 §6.4; client feedback §5.6.2):
// what the edge panels, the sheet, the plan stage and the unit panel draw.
// Each floor has its own, composed from the project's data (planOf,
// planGeometry.js): Golden Residence's floors each their own architect's sheet,
// Многофамилна's block А's floors 2–9 the typical floor's drawing, block Б's
// the line art, its attic none. A plan has
// - `drawing`, the address of the drawing under it in the stage and the
//   unit panel (its widest WebP), or null where the floor has none;
// - `imageWidth` and `imageHeight`, the drawing's size on the plan's grid,
//   and `pxPerUnit`, its pixels to a grid unit (1 on Golden Residence's
//   sheets, whose grid is their pixels);
// - `shapes`, its apartments' outlines and number badges;
// - `areas`, whether the rooms' areas are known (false on Многофамилна's
//   block Б and attic), `note`, the line it carries, or null, and `digitPx`,
//   the height of the numbers printed on the drawing, or null;
// - `unitNumber(unit)`, the number an apartment shows on it (Golden
//   Residence's „501“, Многофамилна's „101“, PlanSvg.jsx);
// - `floorMeta(floor)`, the project's word on a floor, or null (the кота its
//   drawings give, the attic; FloorMeta, FloorFacts.jsx);
// - `floorWord(floor)`, the word after the floor's number in the floor view
//   and where one apartment is named, or null, or undefined where the project
//   has none (Многофамилна's attic, „етаж 10, тавански“; PlanStage.jsx,
//   UnitPanel.jsx);
// - `own`, the plans of the apartments production has a plan of their own
//   for, by the unit's label (Многофамилна's; what the unit panel opens on,
//   UnitPanel.jsx), or undefined. Each is a plan too, of a drawing alone: no
//   `shapes`;
// - `className`, the class the plan's own look hangs on (Многофамилна's line
//   art, plan--line, explorer.css), or undefined.
//
// The project hands them over as data (project.plans), there at once, as a
// chunk of its own (project.loadPlans()), or both: its data at once, whole
// once its chunk is in. So a project's plans load only on its pages, and
// Golden Residence's, its sheets' outlines and pictures with them, in none of
// its routes' first-load JS (ruling PF3, M3 §10): Многофамилна's floors,
// numbers, outlines and attic are data (its block pages prerender mini plans,
// which draw no drawing), its drawings and its apartments' own plans a chunk
// of their own, as lazy as the dialogs that show them. Only modules of the
// surfaces' chunk import this one (surfaces.js), and loadSurfaces.js loads a
// project's plans before it hands the surfaces over (hasPlans), so plansOf()
// has them whole by the time a dialog draws.
import { floorKey } from './model'
import { planOf } from './planGeometry'

// Each project's plans, whole; and those of its data alone, while its chunk
// is still to load.
const whole = new WeakMap()
const early = new WeakMap()
const pending = new WeakMap()

const BLOCKS = ['А', 'Б']

// Every floor's plan, composed as a block page's rows compose theirs (planOf).
const plansFrom = (data, { floors: { min, max } }) => Object.freeze(Object.fromEntries(BLOCKS.flatMap((block) => (
  Array.from({ length: max - min + 1 }, (_, i) => min + i).map((floor) => [floorKey(block, floor), Object.freeze(planOf(data, block, floor))])
))))

/** `project`'s plans: { 'А-5': plan, … }, one for every floor of the project
 * (its block, a hyphen, its floor: floorKey), each with its `drawing`,
 * `imageWidth`, `imageHeight`, `pxPerUnit`, `shapes`, `areas`, `note`,
 * `digitPx`, `unitNumber`, `floorMeta`, `floorWord`, `own` and `className`;
 * whole once loaded (loadPlans), those of its data alone before (no
 * drawing, no own plans), else undefined. */
export function plansOf(project) {
  if (whole.has(project) || !project?.plans) return whole.get(project)
  if (!project.loadPlans) {
    whole.set(project, plansFrom(project.plans, project))
    return whole.get(project)
  }
  if (!early.has(project)) early.set(project, plansFrom(project.plans, project))
  return early.get(project)
}

/** Whether `project`'s plans are whole: its data alone, or its chunk in. */
export function hasPlans(project) {
  plansOf(project)
  return whole.has(project)
}

/** Loads `project`'s plans, once, whole; a failed load may be tried again. */
export function loadPlans(project) {
  if (!project.loadPlans) return Promise.resolve(plansOf(project))
  if (!pending.has(project)) {
    pending.set(project, project.loadPlans().then(
      (data) => {
        const plans = plansFrom({ ...project.plans, ...data }, project)
        whole.set(project, plans)
        return plans
      },
      (error) => {
        pending.delete(project)
        throw error
      },
    ))
  }
  return pending.get(project)
}
