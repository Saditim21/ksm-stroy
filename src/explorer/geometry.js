// The facade's geometry (spec §7.2; M3 §6.3; the concept's explorer.js:15-79,
// :232-233), on a building map's own grid (src/data/maps/*.building.json, a
// project's facade.map): polygons in image pixels, the facade 1200 wide. The
// crops are the stylesheets' (floorPicker.css, and mn-facade.css for
// Многофамилна), the line between the blocks their project's
// (projects/*.js). The plans' geometry, which only an opened floor's surfaces
// draw, is planGeometry.js's, so it stays out of the first load.

/** The box of a list of [x, y] points: { x, y, w, h }. */
export function bbox(points) {
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}

/** An SVG path through the points, closed: 'M145 430L605 430…Z'. */
export const pathD = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join('L')}Z`

/** The facade's floors, one per block and floor: { block, floor, key: 'А-5', d, bbox }. */
export function floorShapes(buildingMap) {
  return buildingMap.shapes
    .filter((shape) => shape.type === 'floor')
    .map(({ block, floor, polygons: [points] }) => ({ block, floor, key: `${block}-${floor}`, d: pathD(points), bbox: bbox(points) }))
}

const facades = new WeakMap()

/** A building map's facade, worked out once a map: { shape: Map<key, shape>,
 * floors: { 'А': shapes, 'Б': shapes } }, each block's floors from its top one
 * down. */
export function facadeOf(buildingMap) {
  if (!facades.has(buildingMap)) {
    const shapes = floorShapes(buildingMap).sort((a, b) => b.floor - a.floor)
    const floorsOf = (letter) => shapes.filter(({ block }) => block === letter)
    facades.set(buildingMap, {
      shape: new Map(shapes.map((shape) => [shape.key, shape])),
      floors: { 'А': floorsOf('А'), 'Б': floorsOf('Б') },
    })
  }
  return facades.get(buildingMap)
}
