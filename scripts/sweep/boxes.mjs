// Which boxes the lightness sweep measures on a route (lightness.mjs).

// main > * is the route's page-frame alone (src/root.jsx), so its children are the sections.
export const PAGE_BOXES = 'header.hdr, main > *:not(.page-frame), main > .page-frame > *, footer, .ps, .up'

/**
 * The selector of the boxes to measure on `route`. A route whose query opens a
 * dialog covers the page, so only the topmost open dialog is measured: the
 * apartment view (`.up`, `unit=`) when it is open, else the floor view (`.ps`,
 * `floor=`). The page's own sections are measured on its plain route.
 */
export function boxesFor(route) {
  const query = new URLSearchParams(route.split('?')[1] ?? '')
  if (query.has('unit')) return '.up'
  if (query.has('floor')) return '.ps'
  return PAGE_BOXES
}
