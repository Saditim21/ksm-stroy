// The Diptych palette (spec §2.1), the dark values: the single source of the site's colours.
// tailwind.config.js makes each key a Tailwind colour (bg-onyx, text-ivory,
// border-hair-ctl), and src/index.css writes each as a :root variable
// (--onyx, --ivory, …) for hand-written CSS; src/styles/tokens.test.js holds
// the two to these values and to the contrast floors.
//
// Warm near-black grounds, ivory text, brass only as a line, the one italic
// word or an active state, never a fill. hair-ctl outlines a control and
// reaches 3:1 on both grounds (WCAG 1.4.11). The four statuses always come
// with a pattern, a glyph and a word (spec §7.9). Each has three roles: the
// mark (bars, swatches, outlines, dots), the text (-ink) and the chip ground (-bg).
export const PALETTE = Object.freeze({
  onyx: '#0E0D0B',
  umber: '#1A1714',
  'umber-2': '#211D19',
  card: '#1A1714',
  ivory: '#EFE9DD',
  'ivory-2': 'rgba(239, 233, 221, 0.82)',
  'ivory-3': 'rgba(239, 233, 221, 0.62)',
  stone: '#9B9488',
  hair: 'rgba(155, 148, 136, 0.3)',
  'hair-2': 'rgba(155, 148, 136, 0.16)',
  'hair-ctl': 'rgba(155, 148, 136, 0.62)',
  brass: '#B8954A',
  'brass-l': '#D8BD7A',
  'status-free': '#4FBF85',
  'status-reserved': '#E8B931',
  'status-sold': '#D4574E',
  'status-blocked': '#8A867D',
  'status-free-ink': '#4FBF85',
  'status-reserved-ink': '#E8B931',
  'status-sold-ink': '#E8776F',
  'status-free-bg': '#243528',
  'status-reserved-bg': '#3F3419',
  'status-sold-bg': '#3B231E',
})

// The light theme („травертин“, the site's default since client feedback
// 2026-12): the same keys, for :root and .paper in src/index.css. Warm stone grounds, ink text, a
// deeper brass; the statuses darkened to keep 3:1 on both light grounds
// (src/styles/tokens.test.js). What sits on photographs keeps the dark values
// (.dark, src/index.css), and the dark theme is
// :root[data-theme="dark"].
export const LIGHT_PALETTE = Object.freeze({
  onyx: '#F6F2EA',
  umber: '#EFE9DE',
  'umber-2': '#E6DED0',
  card: '#FCFAF6',
  ivory: '#17140F',
  'ivory-2': 'rgba(23, 20, 15, 0.8)',
  'ivory-3': 'rgba(23, 20, 15, 0.66)',
  stone: '#5B5448',
  hair: 'rgba(23, 20, 15, 0.2)',
  'hair-2': 'rgba(23, 20, 15, 0.1)',
  'hair-ctl': 'rgba(23, 20, 15, 0.5)',
  brass: '#8E6D2C',
  'brass-l': '#735619',
  'status-free': '#1F8A52',
  'status-reserved': '#D9A40B',
  'status-sold': '#BE3B31',
  'status-blocked': '#7A756B',
  'status-free-ink': '#17673D',
  'status-reserved-ink': '#6E5100',
  'status-sold-ink': '#9A2D25',
  'status-free-bg': '#DDF0E3',
  'status-reserved-bg': '#FBEFC4',
  'status-sold-bg': '#F7DCD8',
})
