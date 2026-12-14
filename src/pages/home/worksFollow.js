// „Нашите обекти“ on a phone held upright, with motion: the cover stands over
// the list under the header and stays as the rows pass under it (home.css),
// so it follows them (the user, 2026-12-14: "while scrolling down on mobile
// to switch automatically through the projects where your screen is").
// WorksSection.jsx reads the rows' places once a frame as the page scrolls.

// How long a row must hold its place at the cover's foot before the cover
// follows it, so a fling through the list ends in one wipe, not one for each
// row it passed.
export const FOLLOW_HOLD_MS = 120

// How far a row may have gone under the cover's foot and still count as
// whole: its name starts lower in it (home.css: 22 px of padding).
const UNDER_PX = 12

/** The row the cover follows: the first still whole under the cover's foot
 * (its caption's), the first the eye reads under the cover, so a row hands
 * the cover on as it starts to go under; past the list, the last. `rows`
 * are the rows' boxes, top to bottom, and `foot` the cover's foot, both from
 * the top of the screen. */
export function rowAt(rows, foot) {
  const at = rows.findIndex(({ top }) => top > foot - UNDER_PX)
  return at === -1 ? rows.length - 1 : at
}
