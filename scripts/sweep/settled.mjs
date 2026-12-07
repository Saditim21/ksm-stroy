// When a box's lightness readings have settled (lightness.mjs shoots a box
// again until they have).

export const SETTLE_TOLERANCE = 0.3
export const MAX_SHOTS = 8

/** True when the last two readings differ by less than `tolerance` L*. */
export function isSettled(readings, tolerance = SETTLE_TOLERANCE) {
  if (readings.length < 2) return false
  return Math.abs(readings[readings.length - 1] - readings[readings.length - 2]) < tolerance
}
