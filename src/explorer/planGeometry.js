// The plans' geometry (spec §7.4, §7.7; the concept's explorer.js:15-79,
// :702-712), on each floor plan's own grid (Golden Residence's sheets,
// src/data/maps/golden-residence.sheets.json: each floor's cropped sheet, in
// its pixels; Многофамилна's floors map, mnogofamilna.floors.json: its typical
// floor, on its 1200 × 618 grid): polygons in grid units, each plan at its
// drawing's size. What the edge panels, the sheet, the plan stage and the
// unit panel draw: only modules of the surfaces' lazy chunk (surfaces.js)
// import it, and a Многофамилна block page, whose rows prerender mini plans
// (MnBlockPage.jsx), so it travels in a chunk those two share and in no other
// route's first-load JS, as surfaceModel.js does (rulings C7.7, FR5). The
// facade's geometry is geometry.js's.
import { bbox, pathD } from './geometry'

/** The floors map's entry that applies to a floor of a block, or undefined
 * (Многофамилна's: one typical floor serves floors 2–9, spec §9; its attic
 * has none). */
export function planFor(floorsMap, block, floor) {
  return floorsMap.find((entry) => entry.appliesTo.blocks.includes(block) && entry.appliesTo.floors.includes(floor))
}

/** The address of a drawing: its widest WebP, or null where a floor has none. */
export const drawingOf = (image) => (image ? `${image.path}-${image.widths[image.widths.length - 1]}.webp` : null)

/** A floor's plan from a project's plans data (its project's `plans`, with
 * its chunk's once loaded). The data's `floorPlan(block, floor, data)` gives
 * what is the floor's own, `image` (the entry of its drawing, or null),
 * `imageWidth`, `imageHeight` (the drawing's size on its grid),
 * `pxPerUnit` (the drawing's pixels to a grid unit), `shapes`, `areas`
 * (whether the rooms' areas are known), `note` (the line the plan carries,
 * or null) and `digitPx` (the height of the numbers printed on the drawing,
 * or null); with the number an apartment shows on it, the project's words on
 * a floor, its apartments' own plans and its plans' look (plans.js names
 * each), and the drawing's address. The one composition of a plan: plans.js
 * has them whole for the dialogs, and a Многофамилна block page's rows draw
 * their mini plans from the data as it is (MnBlockPage.jsx), so a field the
 * plans come to carry reaches both. */
export function planOf(data, block, floor) {
  const { unitNumber, floorMeta, floorWord, own } = data
  const { image, ...plan } = data.floorPlan(block, floor, data)
  return { ...plan, drawing: drawingOf(image), unitNumber, floorMeta, floorWord, own }
}

const pointsOf = (plan) => plan.shapes.filter((shape) => shape.type === 'apartment').flatMap((shape) => shape.polygons[0])

/** The box around a plan's apartments, `pad` wider on every side: a plan's
 * viewBox (spec §7.4: 14, or 4 in mini). A plan with no apartments (the
 * attic's) is boxed as its whole drawing. */
export function planBox(plan, pad) {
  const points = pointsOf(plan)
  if (points.length === 0) return { x: 0, y: 0, w: plan.imageWidth, h: plan.imageHeight }
  const box = bbox(points)
  return { x: box.x - pad, y: box.y - pad, w: box.w + pad * 2, h: box.h + pad * 2 }
}

// Whether [x, y] lies inside the polygon (even-odd).
function inside(x, y, polygon) {
  let hit = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i]
    const [xj, yj] = polygon[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

// The distance from [px, py] to the segment from [ax, ay] to [bx, by].
function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax
  const dy = by - ay
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

/** Where a unit's number goes inside it: the point of a grid over the
 * polygon (step max(2, min(w, h) / 26)) that lies inside it, farthest from
 * its edges, an approximation of its pole of inaccessibility. Of points as
 * deep as each other, all along the middle of a rectangle, it is the one
 * nearest the middle of the polygon's box. */
export function labelPoint(polygon) {
  const box = bbox(polygon)
  const step = Math.max(2, Math.min(box.w, box.h) / 26)
  const middle = [box.x + box.w / 2, box.y + box.h / 2]
  let best = middle
  let bestDistance = -1
  let bestOff = Infinity
  for (let y = box.y + step / 2; y < box.y + box.h; y += step) {
    for (let x = box.x + step / 2; x < box.x + box.w; x += step) {
      if (!inside(x, y, polygon)) continue
      let distance = Infinity
      for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
        distance = Math.min(distance, segmentDistance(x, y, polygon[j][0], polygon[j][1], polygon[i][0], polygon[i][1]))
      }
      const off = Math.hypot(x - middle[0], y - middle[1])
      // As deep as each other, but for the rounding.
      const tie = Math.abs(distance - bestDistance) < 1e-6
      if (tie ? off < bestOff : distance > bestDistance) {
        bestDistance = distance
        bestOff = off
        best = [x, y]
      }
    }
  }
  return best
}

const shapeCache = new WeakMap()

/** A plan's units, in its order: { suffix, points, d, bbox, label, badge,
 * zoomed }, with the places its number can have (badgeFit): `label` inside it
 * (labelPoint), and the sheet's own two, out in the corridor, `badge` (or
 * null) and `zoomed`. Worked out once for a set of outlines, which
 * Многофамилна's floors 2–9 share. */
export function planShapes(plan) {
  if (!shapeCache.has(plan.shapes)) {
    shapeCache.set(plan.shapes, plan.shapes
      .filter((shape) => shape.type === 'apartment')
      .map(({ unitSuffix, polygons: [points], badge, zoomed }) => ({ suffix: unitSuffix, points, d: pathD(points), bbox: bbox(points), label: labelPoint(points), badge, zoomed })))
  }
  return shapeCache.get(plan.shapes)
}

// How many times its opening scale a plan has when its badges start to grow.
const GROWS_FROM = 1.5

/** The stage's number badges (client feedback §5.4) on a plan drawn at `k`
 * units to a CSS px: their `size`, in times 46 × 28 px, and placeOf(shape),
 * where one stands. They never touch, and in the corridor each covers the
 * number printed there (golden-residence.sheets.test.js). With r the plan's
 * scale, in times the one it opens at at 1440 × 900, in about 960 × 800 px:
 * - under .78, on a phone, each is in the middle of its apartment, full size:
 *   the areas printed there are under 4.5 px tall, so it hides nothing that
 *   reads. Under .37, on a phone on its side, they would touch: they shrink
 *   with the plan;
 * - up to 1 they are in the corridor, at `badge`, and as large on the sheet as
 *   at 1, where they just clear each other. At .78 that is 36 × 22 px, which
 *   still holds three 14 px digits;
 * - up to 1.5 they are full size, and take up less and less of the sheet. The
 *   printed numbers would come out from under them, so each moves over its
 *   own as there is room, to `zoomed`;
 * - from there on they grow with the plan. Not much later: 02's and 03's
 *   numbers are printed one under the other, and from 1.9 two full-size badges
 *   that cover them touch. */
export function badgeFit(k, plan) {
  const r = 1 / k / Math.min(960 / plan.imageWidth, 800 / plan.imageHeight)
  if (r < 0.78) return { size: Math.min(1, r / 0.37), placeOf: ({ label }) => label }
  const size = r < 1 ? r : Math.max(1, r / GROWS_FROM)
  // 0 while they are as large on the sheet as at 1, and 1 from 1.5 on.
  const moved = (1 - size / r) / (1 - 1 / GROWS_FROM)
  return { size, placeOf: ({ badge, zoomed }) => badge.map((from, axis) => from + (zoomed[axis] - from) * moved) }
}

/** The apartment view's plan column at 1440 × 900, in CSS px: at least this
 * (client feedback §5.5). */
export const PANEL_PLAN_1440 = Object.freeze({ w: 800, h: 836 })

/** What frames a unit's box in a view of `view` CSS px (client feedback
 * §5.5): { box, scale }, as large as fits with `margin` px clear on every
 * side, and no larger than `max` px to a unit. The box is the view's shape,
 * centred on the unit's. */
export function frameUnit({ x, y, w, h }, view, { margin = 24, max = 2 } = {}) {
  const scale = Math.min((view.w - margin * 2) / w, (view.h - margin * 2) / h, max)
  const width = view.w / scale
  const height = view.h / scale
  return { box: { x: x + (w - width) / 2, y: y + (h - height) / 2, w: width, h: height }, scale }
}

/** The crop that frames a unit's box (spec §7.7): a margin of
 * max(w, h) × 0.42 + 30 around it, widened or heightened to `aspect`
 * (width / height), centred on the box. */
export function cropFor(box, aspect) {
  const margin = Math.max(box.w, box.h) * 0.42 + 30
  let w = box.w + margin * 2
  let h = box.h + margin * 2
  if (w / h < aspect) w = h * aspect
  else h = w / aspect
  return { x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w, h }
}
