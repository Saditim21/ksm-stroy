#!/usr/bin/env node
// The smoke run (spec §12, real browser): the production build in system
// Chrome, served as Vercel serves it (static-server.mjs, port 4190). Run
// `npm run build` first; `npm run verify` runs both.
//
// Every prerendered path (react-router.config.js) and a few deep links,
// redirects and an unknown URL, each at 1440×900 (DPR 1) and at 390×844 (DPR
// 2, touch, a phone's user agent), each in a fresh browser profile. A visit
// fails on:
//   - a console error or warning, a page error, or a React hydration message
//     in any console line (HYDRATION);
//   - a same-origin request that fails or answers 400 or more. Of the
//     requests Chrome drops (net::ERR_ABORTED), only the two duplicates it
//     makes for nobody pass, and only when another request of the visit
//     loaded their URL: its own background revalidation (initiator
//     "other"), and a preload of the document the page fetched for itself
//     (excusedAbort()). Any other, the availability store's own fetch above
//     all, fails;
//   - the stale-data notice (src/explorer/StaleNotice.jsx) on the page: the
//     availability store ended on the data built into the site, though the
//     local API answers (checked once, before the visits: the static server
//     runs api/availability.js over saved sheets);
//   - the wrong status, redirect or final URL;
//   - two copies of the site: more than one main#main, or a tree at the top
//     of <body> (or a main#main) that React does not own. That is what a
//     page shows when the host answers with HTML the client router does not
//     match to the same route: React skips the prerendered tree and renders
//     the live one beside it, with no error in the console;
//   - no „За проекта“ link to /eu-proekt in the page: every page carries
//     the EU line, in its footer, for the header carries no EU row (the
//     owner's call, 2026-11-19; until then the link had to be visible in the
//     first viewport, spec §1.9, §14.1). On / the poster PDF links, scrolled
//     to, must be visible: a box of its own inside the viewport, opacity 1
//     up its ancestors, visibility visible, and nothing over it. jsdom cannot see CSS hide anything; this can.
//     A deep link that opens a dialog (its visit's `dialog`: a floor's plan
//     stage or a unit's panel, spec §7.10) first jumps to the explorer, and
//     the dialog lies over the page. Its visit must show that dialog, open
//     and named. The jump lands the explorer's top
//     at the foot of the whole header the landing holds (ruling T4b); on
//     Многофамилна, whose explorer opens the page, that takes no scroll. A
//     link that shows a list of its own section (its visit's `lands`:
//     Многофамилна's ?view=list, M3 §6.2 #3) jumps there instead, as an
//     address that names the explorer does (Golden Residence's #explorer,
//     Home's teaser's links, the list's tab shown where it asks for it:
//     `tab`), with no dialog: the section must be at the top of the screen,
//     its heading clear of the whole header the landing holds (ruling T4b).
//     So do the links that land on
//     Контакти's form (`lands`: ?apartment=,
//     ?project= or #zapitvane, M3/M4 §7.3, §8). No scroll the page makes
//     itself may end such a landing (src/shell/landingHold.js): after its
//     shot, the visit takes the page to the top and back, as every
//     ScrollTrigger.refresh() does; then a key, the visitor's first move,
//     must let the hold go (data-eu-hold off <html>).
// And a path fails when its HTML, loaded with JavaScript off, has anything
// but exactly one H1 (spec §11).
//
// One more check, the scroll lock: on a phone with reduced motion (so without
// Lenis), the page scrolled to y=1500, the menu opens and Esc closes it; the
// page must stay at y=1500 throughout.
//
// Then the focus ring (spec §11), in its ground's text colour: at 1440×900,
// Tab from the top of each page in FOCUS_RING reaches each of its stops in
// turn, and each shows a solid 2 px ring of its colour. On /, the header's
// „Запитване“ and the Golden Residence half, whose ring rides on an overlay
// over its photograph (its ::after), both ivory, the theme's text colour;
// on /contact, „Изпратете запитване“ twice: the answer's link to the form, on
// umber, then the form's own action, both ivory. jsdom cannot compute a
// ring's colour; Chrome can.
//
// And the phone opening (spec §6.7; client feedback 2026-12): on / at real
// phone screens (PHONE_HERO), once its entrance has settled and the live
// count is in, two halves as tall as each other, PHONE_HALF_PX at least,
// fill the screen under the header; each has its words at its foot, its name
// on one line, „Вижте“, PHONE_ACTION_PX tall at least, at the right beside
// the count and the place, and no line of its place that starts or ends
// with „·“. Then the same page with a reader's text spacing (WCAG 1.4.12,
// spec §11: it holds at 320–360 px, TEXT_SPACING): each half's words whole
// within it, its place whole in its box, none over another or under its
// action;
// each half whole on its side of the seam; the page no wider than the screen
// (anything wider, anywhere on the page, would widen the layout viewport,
// and the fixed header with it, past the screen's edge); the header's „Меню“
// within the screen; and the live count's digits whole in their one-digit
// window. jsdom lays out no text; Chrome does.
//
// And Продажби's opening holding still (client feedback 2026-12, B3's
// review): on /projects, with reduced motion and the availability API held
// back, every box of the opening at each layout width from 320 to 1920 px,
// 1 px apart (STILL_OPENING): each building's picture, name, place and
// count, its bar, its rest and types lines and each of their parts, its two
// actions, and the top of the floors' section below. Then the API answers,
// and once the counts are in, every box must stand where it stood, within
// half a pixel. Twice: in the light theme with the local API's answer
// (Golden Residence's rows; Многофамилна stays on its dated snapshot), and
// in the dark with Многофамилна's rows in that answer too, as its live
// sheets will give them, so its date goes.
//
// And the explorer (spec §7.2–7.6, §7.10; client feedback 2026-12, §5.3),
// each step failing with its name:
//   - desktop mouse, /projects/golden-residence at 1440×900: #explorer
//     scrolled into view, a real mouse over floor А-7's row lights the row
//     and its band on the building within 600 ms, and one over floor А-5's
//     band that band and its row; a click there opens the dialog „Блок А ·
//     Етаж 5“, and Escape closes it, the focus on that floor's row;
//   - keyboard, the same page at 1440×900: Tab from the top reaches a floor's
//     row, which lights with its band and carries its solid 2 px ring;
//   - double clicks, the same page at 1440×900: one on „Вижте етажа“, and one
//     on a floor of the building, opens that floor's dialog alone, the focus
//     on its „Към сградата“ and no word selected; one on „Към сградата“
//     closes it, the focus on the floor's row, on the same page; and one on
//     the apartment's „next“ steps twice (src/utils/doubleClick.js);
//   - phone, the same page at 390×844 with touch: one tap on floor А-3's band
//     opens the dialog „Блок А · Етаж 3“;
//   - first row on a phone, #explorer at 390×664, an iPhone under Safari's
//     bars: the first floor's name is on the screen;
//   - laptops, the same page LAPTOP_WIDTHS wide: the floors' rows all equally
//     tall, each with its statuses on one line, and the numbers beside the
//     building at least NUMBERS_APART_PX apart;
//   - deep link, /projects/golden-residence/block-a?floor=3 at 1440×900:
//     the dialog „Блок А · Етаж 3“ once the page has hydrated (spec §7.10);
//   - text spacing, the Golden Residence page at 320×568 with TEXT_SPACING:
//     no visible text in #explorer runs past the screen's edge, where the
//     section's clip would cut it (the page's width cannot tell: the clip
//     keeps it at the screen's), outside a box that scrolls sideways;
//   - floor rows, the same page 320 to 390 px wide (ROW_WIDTHS), as it is and
//     then with TEXT_SPACING: no text of a floor's row reaches the row's
//     „Вижте етажа“;
//   - list, „Всички апартаменти“ on the same page (?view=list), LIST_WIDTHS
//     wide, as it is and then with TEXT_SPACING: no text past the screen's
//     edge, the table no wider than its box, its three sort buttons in one
//     row;
//   - list, wheel, at 1440×900: a real wheel over the table scrolls it, and
//     at the table's two ends the page;
//   - deep link at 320×568 and at 390×844, as it lands and then with
//     TEXT_SPACING: the floor view, its „Към сградата“, its block switch, its
//     zoom and all its text within the screen's width, but for the floors'
//     buttons, which scroll sideways (spec §11, WCAG 1.4.10 and 1.4.12: the
//     view is fixed and the page locked, so nothing past the edge can be
//     reached).
// Then Многофамилна's (M3 §12), on its building with its rails and panels
// (/projects/mnogofamilna-sgrada, MN_EXPLORER): the mouse over Б-9's polygon
// shows aside.fxp--b, titled „Блок Б · Етаж 9“, within 600 ms, a click opens
// the dialog of that name, and Escape closes it; Tab to the first rail, А-10,
// its solid 2 px ring on it, then ↓ to А-9 and → to Б-9, each rail's panel
// showing and the keyboard's dashed lens on its floor; on the phone, a tap on
// А-9's rail once it has risen into view shows the sheet, titled „Блок А ·
// Етаж 9“, and only that, and a second opens the dialog; the deep link
// ?floor=А-9 at 1440×900, its dialog open; text spacing at 320×568
// (its #explorer holds the H1, the address, the facts, the actions and the
// facade's caption); that deep link at 320×568 and at 390×844, with and
// without text spacing; its list, as Golden Residence's; and, at 320×568
// and ROOM_WIDTHS wide, its list landing in the room the page keeps for it
// (src/pages/mnogofamilna/mn.css): the section under the list stays where it
// was as the list comes in, and the list is no taller than its room.
// Then text spacing at 320×568 on its block page
// (/projects/mnogofamilna-sgrada/block-a), whose #explorer holds the block's
// facade and its rows of floors (spec §4.5, WCAG 1.4.12).
// Then Продажби's floors (client feedback 2026-12; LEDGER) at 1440×900: a
// real mouse follows Golden Residence's row of floor А-5 to its block's page,
// /projects/golden-residence/block-a?floor=5, where the floor view opens by
// itself; a click on its first apartment opens the apartment's panel, named
// by its label. An apartment two clicks from /projects. And the same from
// Home's floor picker (B4; HOME_FLOORS), whose row of floor А-5 opens it on
// Golden Residence's page, /projects/golden-residence?floor=А-5: an
// apartment two clicks from /.
// Then Обекти's book (M3/M4 §7.2, §12; BOOK) at 1440×900, by the keyboard:
// Tab from the top reaches the first work's cover, Enter opens the work's
// book, a dialog named after the work, at the cover's photo, → turns a page,
// and Escape closes it, the focus back on the cover. And by a double click on
// that cover, which opens it at the same photo.
// Then the header on / (client feedback 2026-12), HEADER_WIDTHS wide, beside
// the 15 px a desktop page keeps for its scrollbar, as it is and then with
// TEXT_SPACING: its parts on one line, none over the next, all within the
// bar's padding.
// Then the two openings (client feedback 2026-12; OPENINGS), with the live
// counts in: side by side, all of the Golden Residence page's on the first
// screen; on a phone, all of Home's opening, and the Golden Residence page's
// words down to „Вижте свободните апартаменти“; and at 320×568 with
// TEXT_SPACING no text past the screen's edge, where an opening would cut
// it. Home's opening side by side is one screen tall whatever it holds, so
// its words must fit it (OPENING_WORDS): at rest and with each half pointed
// at, as the site sets its text and with TEXT_SPACING, each half's words and
// action within the opening and on its side of the seam, none over another,
// its place whole and, as the site sets its text, no line of it starting or
// ending with „·“, and the action on one line.
// No step may log a console error or warning, or a page error.
//
// Visits wait for hydration and then until 4.5 s after the load event, so
// Chrome's warning about a preload that went unused is heard: it came about
// 3.5 s after the load event in Chrome 157 (for an as="fetch" preload, such
// as the availability API's on the data routes).
//
// Screenshots of each first viewport go to $SMOKE_SHOTS (default:
// <os tmpdir>/ksmstroy-smoke). Chrome is $CHROME_PATH, else its usual place
// on Windows and macOS, else `google-chrome` on the PATH.
//
// usage: node scripts/smoke/smoke.mjs [path …] [--scroll-lock] [--focus-ring] [--phone-hero] [--still-opening] [--explorer]
//   with arguments, only the paths given (a path not listed below is
//   expected to answer 200), the scroll lock only with --scroll-lock, the
//   focus ring only with --focus-ring, the phone opening only with
//   --phone-hero, Продажби's opening holding still only with
//   --still-opening and the explorer only with --explorer.

import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import config from '../../react-router.config.js'
import { MN_SNAPSHOT_DATA } from '../../src/data/mnogofamilna/snapshot.js'
import { THEME_KEY } from '../../src/utils/theme.js'
import { BUILD_DIR, DEFAULT_PORT, createStaticServer } from './static-server.mjs'

// The functions handed to page.evaluate() run in the page, with its globals.
/* global document, getComputedStyle, innerHeight, innerWidth, NodeFilter, scrollY, window */

const ORIGIN = `http://127.0.0.1:${DEFAULT_PORT}`
const SHOTS = path.resolve(process.env.SMOKE_SHOTS || path.join(os.tmpdir(), 'ksmstroy-smoke'))
const NOT_FOUND_TEXT = 'Тази страница я няма в чертежа.'
const POSTER_PDF = '/eu/plakat-ksm-stroy-a3.pdf'
// React's hydration errors: the words in a development build, the codes of
// the minified ones in production (418 mismatch, 423 recovered by a client
// render, 425 text mismatch).
const HYDRATION = /hydrat|#418|#423|#425/i
const UNUSED_PRELOAD_WINDOW_MS = 4500
const HYDRATION_TIMEOUT_MS = 20000
// How long the availability store waits for the API before it drops to the
// data built into the site and shows the stale notice
// (src/data/availability/store.js, FETCH_TIMEOUT_MS).
const STORE_TIMEOUT_MS = 10000

const VIEWPORTS = [
  { label: '1440×900', slug: 'desktop', viewport: { width: 1440, height: 900, deviceScaleFactor: 1 } },
  {
    label: '390×844',
    slug: 'mobile',
    viewport: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  },
]
// The narrowest phone the layout holds at (spec §11), for the explorer's
// narrow steps.
const NARROW = { label: '320×568', slug: 'narrow', viewport: { width: 320, height: 568, deviceScaleFactor: 2, isMobile: true, hasTouch: true } }
// What Safari's bars leave of a 390 × 844 iPhone.
const IPHONE = { label: '390×664', slug: 'iphone', viewport: { width: 390, height: 664, deviceScaleFactor: 3, isMobile: true, hasTouch: true } }

// What a visit expects: by default a 200 at the path it asked for.
const VISITS = [
  ...config.prerender.map((pathname) => ({ path: pathname })),
  { path: '/projects/golden-residence/block-a?floor=3', dialog: 'Блок А · Етаж 3' },
  { path: '/projects/golden-residence/block-b?floor=2&unit=%D0%91%20201', dialog: 'Б 201' },
  // Home's teaser's own links (infra minor 1; client feedback 2026-12, B4): a
  // floor of its floor picker, Продажби's „Разгледайте апартаментите“, and
  // the teaser's „Всички 192 апартамента в списък“, the explorer's list tab.
  // Each lands on the explorer, the EU row in view.
  { path: '/projects/golden-residence?floor=%D0%90-5', dialog: 'Блок А · Етаж 5' },
  { path: '/projects/golden-residence#explorer', lands: 'explorer' },
  { path: '/projects/golden-residence?view=list#explorer', lands: 'explorer', tab: 'Всички апартаменти' },
  // Многофамилна's deep links (spec M3 §12): a floor's plan stage, and a
  // unit's panel, each landing with its dialog open; and its list, whose
  // section the page lands on (M3 §6.4, §8).
  { path: '/projects/mnogofamilna-sgrada?floor=%D0%91-5', dialog: 'Блок Б · Етаж 5' },
  { path: '/projects/mnogofamilna-sgrada?unit=%D0%90-802', dialog: 'А-802' },
  { path: '/projects/mnogofamilna-sgrada?view=list', lands: 'spisak' },
  // A block page's floor, written bare (spec M3 §6.5): floor 7 of block А.
  { path: '/projects/mnogofamilna-sgrada/block-a?floor=7', dialog: 'Блок А · Етаж 7' },
  // Links that land on Контакти's form (M3/M4 §7.3, §8): an apartment, a
  // subject with the form's hash, and the hash alone. Each lands on
  // #zapitvane with no dialog.
  { path: '/contact?apartment=%D0%90%20301', lands: 'zapitvane' },
  { path: '/contact?project=stroitelstvo#zapitvane', lands: 'zapitvane' },
  { path: '/contact#zapitvane', lands: 'zapitvane' },
  { path: '/about/', redirect: { status: 308, to: '/about' } },
  { path: '/projects/1', redirect: { to: '/projects' } },
  { path: '/nope', status: 404, text: NOT_FOUND_TEXT },
  // URLs a client route could match although the host answers them with the
  // 404 page or with another page's HTML: a block that does not exist, a
  // file's own name, a name in the wrong case (the host's lookup is
  // case-sensitive).
  { path: '/projects/golden-residence/block-c', status: 404, text: NOT_FOUND_TEXT },
  { path: '/projects/mnogofamilna-sgrada/x', status: 404, text: NOT_FOUND_TEXT },
  { path: '/index.html', redirect: { status: 308, to: '/' } },
  { path: '/About', status: 404, text: NOT_FOUND_TEXT },
]
const CHECKS = ['--scroll-lock', '--focus-ring', '--phone-hero', '--still-opening', '--explorer']
const ARGS = process.argv.slice(2)
const FULL_RUN = ARGS.length === 0
const ONLY = ARGS.filter((arg) => !CHECKS.includes(arg))
const RUN = FULL_RUN ? VISITS : ONLY.map((only) => VISITS.find((v) => v.path === only) ?? { path: only })
const RUN_SCROLL_LOCK = FULL_RUN || ARGS.includes('--scroll-lock')
const RUN_FOCUS_RING = FULL_RUN || ARGS.includes('--focus-ring')
const RUN_PHONE_HERO = FULL_RUN || ARGS.includes('--phone-hero')
const RUN_STILL_OPENING = FULL_RUN || ARGS.includes('--still-opening')
const RUN_EXPLORER = FULL_RUN || ARGS.includes('--explorer')

// The scroll lock check: where the page is scrolled to when the menu opens.
const SCROLL_LOCK = { path: '/about', y: 1500 }

// The focus ring check: on each page, the controls Tab reaches, in order, and
// the ring each must show, solid, 2 px, in its ground's text colour. A stop
// is the focused element whose text is `text`, or, with `prefix`, starts with
// it (the Golden Residence half's text carries a live count). With `pseudo`,
// the ring is read from that pseudo-element: the hero halves draw theirs on an
// overlay, over the photograph (spec §11). `ring: 'ivory'` is the --ivory the element sees
// (the theme's, or a dark island's), read in the page.
const FOCUS_RING = [
  {
    path: '/',
    stops: [
      { text: 'Запитване', ring: 'ivory', ground: 'the header: ivory' },
      { text: 'Golden Residence', prefix: true, pseudo: '::after', ring: 'ivory', ground: 'the Golden Residence half, on a band of the ground: ivory' },
    ],
  },
  {
    path: '/contact',
    stops: [
      { text: 'Изпратете запитване', ring: 'ivory', ground: 'the answer’s link to the form, on umber: ivory' },
      { text: 'Изпратете запитване', ring: 'ivory', ground: 'the form’s action, on onyx: ivory' },
    ],
  },
]
const MAX_TABS = 60

// The phone opening check (spec §6.7; client feedback 2026-12): real phone
// screens, one under Safari's bars and a 375 × 667 iPhone SE, where two
// equal halves fill the screen under the header. The least a half is tall;
// the least „Вижте“ is (spec §11's 44 px target); and the most a half's
// words may end above its foot.
const PHONE_HERO = {
  path: '/',
  sizes: [
    { width: 390, height: 844 },
    { width: 390, height: 664 },
    { width: 375, height: 667 },
    { width: 360, height: 640 },
    { width: 320, height: 568 },
  ],
}
const PHONE_HALF_PX = 248
const PHONE_ACTION_PX = 44
const PHONE_FOOT_PX = 16
// Продажби's opening holding still when the data comes (client feedback
// 2026-12, B3's review): its layout widths, every px from the narrowest
// phone to a wide desktop, in a window as low as the opening is designed for
// (it is one screen tall from 620 px, so the pictures give way first); and
// its two runs. Многофамилна's live answer is its snapshot's rows with every
// sold apartment free, so its counts change too, its free count to three
// digits.
const STILL_OPENING = {
  path: '/projects',
  widths: [320, 1920],
  height: 620,
  runs: [
    { theme: 'light', mn: 'dated', label: 'light theme, Многофамилна dated' },
    { theme: 'dark', mn: 'live', label: 'dark theme, Многофамилна live' },
  ],
}
// How far a box may stand from where it stood before the data, for rounding.
const STILL_PX = 0.5
// WCAG 1.4.12's text spacing as a reader's stylesheet sets it: line height
// 1.5, letter spacing 0.12 em, word spacing 0.16 em, paragraphs 2 em apart.
const TEXT_SPACING = '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }'
// How far a part may reach over the seam's half pixel.
const SEAM_TOLERANCE_PX = 1
// Home's opening side by side (client feedback 2026-12): its words against
// the opening and the seam, at 901 px, where the words' column is
// narrowest, in the band above it, and on a low laptop's and a wide screen;
// at rest and with each half pointed at, which moves the seam to .62 or .38.
const OPENING_WORDS = {
  path: '/',
  sizes: [[901, 700], [960, 700], [1366, 641], [1440, 900]],
  // What the pointer does, where (a share of the opening's width, or null
  // for the header, off the opening), and the seam that brings.
  pointer: [['at rest', null, 0.5], ['Golden Residence pointed at', 0.25, 0.62], ['Многофамилна pointed at', 0.75, 0.38]],
}

// The explorer's steps (spec §7): the Golden Residence page's, and a deep
// link to a floor of block А. A floor's title, in its panel, its sheet and
// its plan stage's name, is „Блок А · Етаж 5“ (titleOf).
const titleOf = (key) => {
  const [block, floor] = key.split('-')
  return `Блок ${block} · Етаж ${floor}`
}
// How soon a floor must show once the mouse or the keyboard is on it: lit, or
// its edge panel open.
const SHOWN_WITHIN_MS = 600
// A floor's row's focus ring, and a rail's (spec §11): its style and width.
const FLOOR_RING = 'solid 2px'
const EXPLORER = {
  path: '/projects/golden-residence',
  // The floor whose row the mouse points at, the one whose band on the
  // building it points at and clicks, and the one whose band a finger taps.
  mouseRow: 'А-7',
  mouseFloor: 'А-5',
  tapFloor: 'А-3',
  deepLink: { path: '/projects/golden-residence/block-a?floor=3', floor: 'А-3' },
}
// The phones whose floor rows are measured: 320 px is also a 390 px phone
// zoomed to 120 %.
const ROW_WIDTHS = [320, 360, 375, 390]
// Phones, the last width of the list's two-line rows, the first of its table
// (src/explorer/explorer.css), and two wider windows.
const LIST_WIDTHS = [320, 360, 375, 390, 809, 810, 1024, 1280]
// Многофамилна's room for its list takes steps with the width (mn.css), each
// as tall as the list at the step's narrowest width: LIST_WIDTHS and widths
// inside the steps, where the rows wrap less and the list is shorter.
const ROOM_WIDTHS = [...LIST_WIDTHS, 339, 369, 402, 414, 425].sort((a, b) => a - b)
// From the first width the list is 660 px wide, from the second the building
// shows whole; the third is a common laptop's.
const LAPTOP_WIDTHS = [1100, 1250, 1280]
// So the lit number's ground, 16 px tall, clears the next one's digit, 10.
const NUMBERS_APART_PX = 13.5
// Between a double click's two clicks: the first one's dialog is open, or
// gone, by the second.
const DOUBLE_CLICK_MS = 200
// Многофамилна's explorer (spec M3 §6.3, §6.4, §12), its own building with
// its rails and panels: the mouse over Б-9; the keyboard's first rail (А-10,
// the attic), then the arrow keys from rail to rail, the dashed lens
// following (`arrows`: each key and the floor whose rail it focuses); a
// finger on a rail, block А's on a phone; a deep link to А-9, landing with
// its dialog open, as every deep link does; and block А's page
// (`blockPath`), for text spacing.
const MN_EXPLORER = {
  path: '/projects/mnogofamilna-sgrada',
  blockPath: '/projects/mnogofamilna-sgrada/block-a',
  mouseFloor: 'Б-9',
  arrows: [['ArrowDown', 'А-9'], ['ArrowRight', 'Б-9']],
  tapRail: 'А-9',
  deepLink: { path: '/projects/mnogofamilna-sgrada?floor=%D0%90-9', floor: 'А-9' },
}
// The header's widths: phones; and each side of where the phone number, the
// links and the theme's words come in (src/styles/shell.css).
const HEADER_WIDTHS = [320, 390, 900, 901, 1149, 1150, 1279, 1280, 1440]
// The tallest of the header's parts, but the logo, is 46 px; two lines of
// text make 60 or more.
const HEADER_PART_PX = 50
// The two openings: the whole of each, and what a phone's first screen holds,
// down to this part's foot. And the sizes: side by side, with a low laptop's
// and the narrowest, for the Golden Residence page's (Home's opening is one
// screen tall there, whatever its words: OPENING_WORDS); phones, one under
// Safari's bars.
const OPENINGS = {
  home: { path: '/', whole: '.hero', onPhone: '.hero' },
  gr: { path: EXPLORER.path, whole: '.grhero', onPhone: '.grhero__actions .btn--solid' },
}
const OPENING_SIZES = {
  sideBySide: [[1440, 900], [1366, 641], [901, 700]],
  phones: [[390, 844], [390, 664]],
}
// Продажби's floors (client feedback 2026-12): the floor whose row the mouse
// follows (its floorKey), and the address the row opens, its block's page,
// where that address opens the floor view.
const LEDGER = {
  path: '/projects',
  floor: 'А-5',
  opens: '/projects/golden-residence/block-a?floor=5',
}
// Home's floor picker (client feedback 2026-12, B4), Golden Residence's
// floors: its row opens the floor on Golden Residence's page by its floor
// alone (ruling F11), where the address opens the floor view.
const HOME_FLOORS = {
  path: '/',
  floor: 'А-5',
  opens: '/projects/golden-residence?floor=%D0%90-5',
}
// Обекти's book (M3/M4 §7.2): the plate Tab reaches first, the first work's
// cover, the dialog it opens, named after the work, and its counter as it
// opens at the cover's photo and once → has turned a page.
const BOOK = {
  path: '/blog',
  plate: 'Green Life – Paradise Gardens and Town House: снимка 3 от 6',
  name: 'Green Life – Paradise Gardens and Town House',
  counters: ['02–03 / 06', '04–05 / 06'],
}

// The availability API, which the static server runs over the saved sheets:
// Golden Residence's four sources must read, so every store ends on live rows.
const AVAILABILITY = '/api/availability'
const GOLDEN_RESIDENCE_SOURCES = ['BLOCK_A', 'BLOCK_B', 'GARAGES', 'PARKING']

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  if (process.platform === 'win32') return 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  if (process.platform === 'darwin') return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  return 'google-chrome'
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const sameOrigin = (url) => {
  try {
    return new URL(url).origin === ORIGIN
  } catch {
    return false
  }
}
const relative = (url) => {
  const { pathname, search } = new URL(url)
  return `${pathname}${search}`
}
const slugOf = (pathname) =>
  decodeURIComponent(pathname).replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'home'

// A request Chrome dropped (net::ERR_ABORTED) that is no failure: a
// duplicate it made for nobody and drops at its next garbage collection, of
// a URL another request of the visit loaded (Task 6's analysis). Either its
// own background revalidation of a response stale on arrival, initiator
// "other" (the availability API's Cache-Control is the CDN's,
// s-maxage=30, stale-while-revalidate=300, pinned by api/availability.js and
// its contract), or a preload of the document (`preloads`, the hrefs of its
// <link rel="preload">) that the page's own fetch did not take. Anything else
// is a failure: above all the store's own fetch (initiator "script"), whose
// 10 s timeout would drop the page to the built-in data.
function excusedAbort(request, { loaded, preloads }) {
  const url = request.url()
  if (!loaded.has(url)) return false
  const initiator = request.initiator()?.type
  return initiator === 'other' || ((initiator === 'parser' || initiator === 'preload') && preloads.includes(url))
}

// Whether the local availability API answers with Golden Residence's live
// rows: null if it does, else what it answered. Not fetch(), which refuses
// port 4190 (a bad port in the Fetch standard).
function availabilityProblem() {
  return new Promise((resolve) => {
    const request = http.get(`${ORIGIN}${AVAILABILITY}`, { timeout: 15000 }, (response) => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => {
        body += chunk
      })
      response.on('end', () => {
        if (response.statusCode !== 200) {
          resolve(`it answered ${response.statusCode}`)
          return
        }
        try {
          const { sources = {} } = JSON.parse(body)
          const missing = GOLDEN_RESIDENCE_SOURCES.filter((source) => sources[source] !== 'ok')
          resolve(missing.length === 0 ? null : missing.map((source) => `${source} ${sources[source] ?? 'absent'}`).join(', '))
        } catch (error) {
          resolve(`its answer is not JSON: ${error.message}`)
        }
      })
    })
    request.on('timeout', () => request.destroy(new Error('no answer in 15 s')))
    request.on('error', (error) => resolve(error.message))
  })
}

// In the page: the links to `pathname` (with `text`, when given), each as
// whether a visitor sees it now: nothing over it either, so a dialog over the
// page hides it. With `scroll`, each is first scrolled to, one after the
// other; without it, the page must not have scrolled, unless it `jumped`, as
// a deep link jumps to the explorer (spec §7.10).
async function inspectLinks({ pathname, text, scroll, jumped = false }) {
  const describe = (node) => (node
    ? `<${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ''}${[...node.classList].map((name) => `.${name}`).join('')}>`
    : 'nothing')
  const pathOf = (a) => {
    try {
      return new URL(a.href).pathname
    } catch {
      return null
    }
  }
  const links = [...document.querySelectorAll('a[href]')].filter(
    (a) => pathOf(a) === pathname && (text === undefined || a.textContent.trim() === text),
  )
  const states = []
  for (const link of links) {
    if (scroll) {
      link.scrollIntoView({ block: 'center' })
      await new Promise((resolve) => setTimeout(resolve, 400))
    }
    const box = link.getBoundingClientRect()
    let opacity = 1
    for (let node = link; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity)
    const { visibility } = getComputedStyle(link)
    const inViewport = box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight && box.right <= innerWidth
    const issues = []
    if (box.width === 0 || box.height === 0) issues.push(`box ${box.width}×${box.height}`)
    if (opacity !== 1) issues.push(`opacity ${opacity}`)
    if (visibility !== 'visible') issues.push(`visibility ${visibility}`)
    if (!inViewport) issues.push(`outside the viewport (${Math.round(box.left)},${Math.round(box.top)} ${Math.round(box.width)}×${Math.round(box.height)})`)
    else if (box.width > 0 && box.height > 0) {
      const over = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      if (!over || !link.contains(over)) issues.push(`covered by ${describe(over)}`)
    }
    if (!scroll && !jumped && scrollY !== 0) issues.push(`the page scrolled to ${scrollY}`)
    states.push({ index: states.length, issues })
  }
  return states
}

// A landing's hold against the page's own scrolls (M3 §8; M4 Task 4, fix
// round 2), once its visit's checks and its shot are done, long after the
// hold's first 400 ms: the page to the top and back in one task, as every
// ScrollTrigger.refresh() takes it (the motion's idle queue makes one as it
// drains, src/motion/runtime.js), and the browser's `scroll` heard; then the
// header's slide (0.5 s) waited out. Then a key, the visitor's first move,
// must let the hold go. The problems.
async function landingHold(page) {
  const problems = []
  await page.evaluate(() => new Promise((resolve) => {
    const y = scrollY
    window.addEventListener('scroll', () => setTimeout(resolve, 700), { once: true, passive: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
    window.scrollTo({ top: y, behavior: 'instant' })
    // Chrome fires `scroll` at its next frame, for a round trip too; the
    // check goes on all the same if it does not.
    setTimeout(resolve, 2000)
  }))
  await page.keyboard.press('Shift')
  const released = await page.waitForFunction(() => !document.documentElement.hasAttribute('data-eu-hold'), { timeout: 2000 }).then(() => true, () => false)
  if (!released) problems.push('the visitor’s first key did not let the landing’s hold go (data-eu-hold still on <html> 2 s on)')
  return problems
}

// In the page: the names of the dialogs open on top (none hidden under
// another), by the text their aria-labelledby names, else their aria-label.
function openDialogs() {
  return [...document.querySelectorAll('[role="dialog"]')]
    .filter((dialog) => dialog.getAttribute('aria-hidden') !== 'true')
    .map((dialog) => (document.getElementById(dialog.getAttribute('aria-labelledby'))?.textContent ?? dialog.getAttribute('aria-label') ?? '').replace(/\s+/g, ' ').trim())
}

// In the page: the problems with its trees. One main#main, owned by React (a
// fiber on the node), and no element at the top of <body> that React does not
// own, as the prerendered tree is when React has skipped it.
function appTrees() {
  const owned = (node) => Object.keys(node).some((key) => key.startsWith('__reactFiber$'))
  const name = (node) => `<${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ''}>`
  const mains = [...document.querySelectorAll('main#main')]
  const problems = []
  if (mains.length > 1) problems.push(`the DOM holds ${mains.length} main#main: two copies of the site`)
  for (const [index, main] of mains.entries()) {
    if (!owned(main)) problems.push(`main#main ${index + 1} of ${mains.length} has no React fiber`)
  }
  const skip = ['SCRIPT', 'LINK', 'STYLE', 'TEMPLATE', 'NOSCRIPT']
  for (const node of document.body.children) {
    if (!skip.includes(node.tagName) && !owned(node)) {
      problems.push(`a tree without a React fiber at the top of <body>: ${name(node)}, ${node.querySelectorAll('main#main').length} main#main inside`)
    }
  }
  return problems
}

// One visit at one size: every problem found, and the first viewport's shot.
async function visit(browser, userAgents, { path: pathname, redirect, status = 200, text, dialog, lands, tab }, size, shot, { liveData }) {
  const problems = []
  // Closing the profile aborts what is still loading; that is not the page's doing.
  let closing = false
  const report = (problem) => {
    if (!closing) problems.push(problem)
  }
  // A request Chrome drops (net::ERR_ABORTED) is judged at the end, against
  // what the visit loaded (excusedAbort()). On any build a forced garbage
  // collection after the load drops the duplicates it excuses (Task 6, base
  // d3c4d6b included), and a page whose motion runs during the visit, as
  // Home's facade intro on the way to the poster, collects garbage within it.
  const loaded = new Set()
  const aborted = []
  // The availability API's requests on their way that carry the store's data
  // (the document's preload, which the store's fetch takes, or the fetch
  // itself), with when each went out. Not Chrome's own background
  // revalidation (initiator "other", excusedAbort()), whose end Puppeteer
  // never reports: waiting on it held every visit to the store's timeout.
  const availability = new Map()
  const context = await browser.createBrowserContext()
  try {
    const page = await context.newPage()
    await page.setViewport(size.viewport)
    await page.setUserAgent(size.viewport.isMobile ? userAgents.mobile : userAgents.desktop)
    const documentUrl = `${ORIGIN}${pathname}`
    // An unknown URL's own 404 is the answer the visit expects.
    const expected404 = (url) => status === 404 && url === documentUrl
    page.on('console', (message) => {
      const type = message.type()
      const line = message.text()
      if (expected404(message.location()?.url) && /^Failed to load resource/.test(line)) return
      if (['error', 'warn', 'warning', 'assert'].includes(type) || HYDRATION.test(line)) {
        report(`console.${type}: ${line.slice(0, 500)}`)
      }
    })
    page.on('pageerror', (error) => report(`page error: ${String(error?.message ?? error).slice(0, 500)}`))
    page.on('request', (request) => {
      if (sameOrigin(request.url()) && new URL(request.url()).pathname === '/api/availability' && request.initiator()?.type !== 'other') availability.set(request, Date.now())
    })
    page.on('requestfinished', (request) => {
      availability.delete(request)
      const answer = request.response()
      if (sameOrigin(request.url()) && answer && answer.status() < 400) loaded.add(request.url())
    })
    page.on('requestfailed', (request) => {
      availability.delete(request)
      if (!sameOrigin(request.url())) return
      if (request.failure()?.errorText === 'net::ERR_ABORTED') aborted.push(request)
      else report(`request failed: ${relative(request.url())} (${request.failure()?.errorText})`)
    })
    page.on('response', (response) => {
      const url = response.url()
      if (sameOrigin(url) && response.status() >= 400 && !expected404(url)) {
        report(`request answered ${response.status()}: ${relative(url)}`)
      }
    })

    let response
    try {
      response = await page.goto(documentUrl, { waitUntil: 'load', timeout: 30000 })
    } catch (error) {
      problems.push(`navigation: ${error.message}`)
      return { problems, statuses: '—' }
    }
    const loadedAt = Date.now()
    const hops = [...response.request().redirectChain().map((request) => request.response()), response]
    const statuses = hops.map((hop) => hop?.status() ?? '?').join(' → ')

    if (redirect) {
      const [first] = hops
      // Vercel may send an absolute Location.
      const location = first?.headers().location && relative(new URL(first.headers().location, documentUrl).href)
      if (hops.length < 2 || (redirect.status && first.status() !== redirect.status)) {
        problems.push(`expected a ${redirect.status ?? '3xx'} redirect to ${redirect.to}, got ${statuses}`)
      } else if (location !== redirect.to) {
        problems.push(`expected a redirect to ${redirect.to}, got one to ${location}`)
      } else if (response.status() !== 200) {
        problems.push(`the redirect's target answered ${response.status()}`)
      }
    } else if (hops.length > 1 || response.status() !== status) {
      problems.push(`expected ${status}, got ${statuses}`)
    }

    try {
      try {
        await page.waitForFunction(() => {
          const main = document.getElementById('main')
          return Boolean(main) && Object.keys(main).some((key) => key.startsWith('__reactFiber$'))
        }, { timeout: HYDRATION_TIMEOUT_MS })
      } catch {
        problems.push(`not hydrated ${HYDRATION_TIMEOUT_MS / 1000} s after load (no React fiber on #main)`)
      }
      await page.waitForNetworkIdle({ idleTime: 500, timeout: 10000 }).catch(() => {})
      await delay(Math.max(0, loadedAt + UNUSED_PRELOAD_WINDOW_MS - Date.now()))

      problems.push(...await page.evaluate(appTrees))
      // The address the page ends at, against the one the visit asked for,
      // each without its hash (a landing's #zapitvane).
      const finalPath = relative(page.url())
      const expectedPath = redirect?.to ?? relative(documentUrl)
      if (finalPath !== expectedPath) problems.push(`ended at ${finalPath}, expected ${expectedPath}`)
      if (text) {
        const shown = await page.evaluate(() => document.getElementById('main')?.textContent.replace(/\s+/g, ' ') ?? '')
        if (!shown.includes(text)) problems.push(`the page does not say „${text}“`)
      }

      // The EU line every page carries, in its footer (the header carries no
      // EU row: the owner's call, 2026-11-19).
      const euLinks = await page.evaluate(inspectLinks, { pathname: '/eu-proekt', text: 'За проекта', scroll: false, jumped: Boolean(dialog || lands) })
      if (euLinks.length === 0) problems.push('no „За проекта“ link to /eu-proekt')
      if (dialog) {
        const shown = await page.evaluate(openDialogs)
        if (!shown.includes(dialog)) problems.push(`the deep link shows no dialog „${dialog}“ (open: ${shown.map((name) => `„${name}“`).join(', ') || 'none'})`)
        const at = await page.evaluate(() => ({
          top: document.getElementById('explorer')?.getBoundingClientRect().top ?? null,
          header: document.querySelector('.hdr')?.getBoundingClientRect().bottom ?? 0,
        }))
        if (at.top === null || Math.abs(at.top - at.header) > 1) {
          problems.push(`the deep link did not land on the explorer (its top at ${at.top === null ? 'none' : `${Math.round(at.top)} px`}, the header's foot at ${Math.round(at.header)} px)`)
        }
      }
      if (lands) {
        const at = await page.evaluate((id) => {
          const section = document.getElementById(id)
          return {
            top: section?.getBoundingClientRect().top ?? null,
            heading: section?.querySelector('h1, h2')?.getBoundingClientRect().top ?? null,
            header: document.querySelector('.hdr')?.getBoundingClientRect().bottom ?? 0,
            screen: innerHeight,
            y: scrollY,
          }
        }, lands)
        if (at.y === 0) problems.push(`the link did not jump to #${lands}`)
        if (at.top === null || at.top < 0 || at.top > at.screen / 4) {
          problems.push(`#${lands} is not at the top of the screen (its top at ${at.top === null ? 'none' : `${Math.round(at.top)} px`})`)
        }
        // Ruling T4b: the landing holds the whole header, and its heading
        // lands below it, never under it.
        if (at.heading === null || at.heading < at.header - 1) {
          problems.push(`#${lands}'s heading is under the header (its top at ${at.heading === null ? 'none' : `${Math.round(at.heading)} px`}, the header's foot at ${Math.round(at.header)} px)`)
        }
        const shown = await page.evaluate(openDialogs)
        if (shown.length > 0) problems.push(`the landing on #${lands} shows a dialog (${shown.map((name) => `„${name}“`).join(', ')})`)
      }
      // The explorer's view the address asks for (?view=list: its list tab).
      if (tab) {
        const selected = await page.evaluate(() => [...document.querySelectorAll('#explorer [role="tab"][aria-selected="true"]')]
          .map((element) => element.textContent.replace(/\s+/g, ' ').trim()))
        if (!selected.some((name) => name.startsWith(tab))) {
          problems.push(`the explorer shows ${selected.map((name) => `„${name}“`).join(', ') || 'no tab'}, not „${tab}“`)
        }
      }

      await page.screenshot({ path: shot })

      // After the shot, which shows the landing as it lands.
      if (lands) problems.push(...await landingHold(page))

      if (pathname === '/') {
        const posterLinks = await page.evaluate(inspectLinks, { pathname: POSTER_PDF, scroll: true })
        if (posterLinks.length === 0) problems.push(`no link to ${POSTER_PDF}`)
        for (const { index, issues } of posterLinks) {
          if (issues.length > 0) problems.push(`poster PDF link ${index + 1} is not visible when scrolled to: ${issues.join(', ')}`)
        }
      }

      // The store's data, once it has settled (src/data/availability): the
      // visit is 4.5 s past `load` by now, and the store waits 10 s for the
      // API before it drops to the built-in data. A request still on its way
      // is waited for, to its answer or past the store's timeout, so a
      // notice it would bring is seen.
      if (liveData) {
        if (availability.size > 0) {
          const until = Math.max(...availability.values()) + STORE_TIMEOUT_MS + 1000
          while (availability.size > 0 && Date.now() < until) await delay(100)
          await delay(300)
        }
        const notice = await page.evaluate(() => document.querySelector('.stale')?.textContent.replace(/\s+/g, ' ').trim() ?? null)
        if (notice) problems.push(`the availability ended on the data built into the site, though the local API answers: the page shows „${notice.slice(0, 48)}…“`)
      }

      const preloads = await page.evaluate(() => [...document.querySelectorAll('link[rel="preload"]')].map((link) => link.href))
      for (const request of aborted) {
        if (!excusedAbort(request, { loaded, preloads })) {
          report(`request failed: ${relative(request.url())} (${request.failure()?.errorText}, initiator ${request.initiator()?.type ?? 'unknown'})`)
        }
      }
    } catch (error) {
      // A navigation nobody expected, for one, takes the page's context away.
      problems.push(`the checks stopped: ${error.message.split('\n')[0]}`)
    }
    return { problems, statuses }
  } finally {
    closing = true
    await context.close()
  }
}

// The H1s of a path's HTML, loaded with JavaScript off: the table's cell, and
// the problem unless there is exactly one.
async function headingWithoutJs(browser, pathname) {
  const context = await browser.createBrowserContext()
  try {
    const page = await context.newPage()
    await page.setJavaScriptEnabled(false)
    await page.setViewport(VIEWPORTS[0].viewport)
    await page.goto(`${ORIGIN}${pathname}`, { waitUntil: 'load', timeout: 30000 })
    // innerText reads a <br> as the space it shows.
    const headings = await page.evaluate(() =>
      [...document.querySelectorAll('h1')].map((h1) => (h1.innerText || h1.textContent).replace(/\s+/g, ' ').trim()))
    if (headings.length === 0) return { cell: 'FAIL: none', problems: ['its HTML has no H1 with JavaScript off'] }
    if (headings.length > 1) {
      return {
        cell: `FAIL: ${headings.length}`,
        problems: [`its HTML has ${headings.length} H1s with JavaScript off, not one: ${headings.map((text) => `„${text}“`).join(', ')}`],
      }
    }
    if (!headings[0]) return { cell: 'FAIL: empty', problems: ['its H1 is empty with JavaScript off'] }
    return { cell: clip(headings[0], COLUMNS[2]), problems: [] }
  } catch (error) {
    return { cell: 'FAIL', problems: [`with JavaScript off: ${error.message}`] }
  } finally {
    await context.close()
  }
}

// The scroll lock (useScrollLock) on a phone with reduced motion, where Lenis
// does not run: the page scrolled to SCROLL_LOCK.y, the menu opened from its
// button and closed with Esc. The page must not move. The button is clicked
// in the page (the header has slid away by then), as a tap on it would.
async function scrollLock(browser, userAgents) {
  const { y } = SCROLL_LOCK
  const problems = []
  const context = await browser.createBrowserContext()
  try {
    const page = await context.newPage()
    page.on('pageerror', (error) => problems.push(`page error: ${String(error?.message ?? error).slice(0, 500)}`))
    await page.setViewport(VIEWPORTS[1].viewport)
    await page.setUserAgent(userAgents.mobile)
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.goto(`${ORIGIN}${SCROLL_LOCK.path}`, { waitUntil: 'load', timeout: 30000 })
    await page.waitForFunction(() => {
      const main = document.getElementById('main')
      return Boolean(main) && Object.keys(main).some((key) => key.startsWith('__reactFiber$'))
    }, { timeout: HYDRATION_TIMEOUT_MS })
    // Scrolled there once the page has loaded what it shows near that point,
    // so nothing loading above moves it afterwards.
    const scrollTo = (to) => page.evaluate((top) => window.scrollTo(0, top), to)
    await scrollTo(y)
    await page.waitForNetworkIdle({ idleTime: 500, timeout: 10000 }).catch(() => {})
    await scrollTo(y)
    await delay(300)
    const at = () => page.evaluate(() => Math.round(scrollY))
    const before = await at()
    if (before !== y) return [`the page scrolled to ${before}, not ${y}: is it shorter than that?`]

    await page.evaluate(() => document.querySelector('button[aria-label="Меню"]').click())
    await page.waitForSelector('[role="dialog"][aria-label="Меню"]', { timeout: 5000 })
    await delay(300)
    const open = await at()
    if (open !== y) problems.push(`scrollY ${open} while the menu is open, not ${y}`)

    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 5000 })
    await delay(300)
    const closed = await at()
    if (closed !== y) problems.push(`scrollY ${closed} after Esc closed the menu, not ${y}`)
  } catch (error) {
    problems.push(`the check stopped: ${error.message.split('\n')[0]}`)
  } finally {
    await context.close()
  }
  return problems
}

// In the page: the focused element's text.
function focusedText() {
  return document.activeElement.textContent.replace(/\s+/g, ' ').trim()
}

// In the page: the focused element's text and ring, read from `pseudo` when
// given (the element's own box otherwise), once the ring has settled. A legacy
// control's transition-all eases the ring in over 300 ms, from its text colour
// and the initial 3 px; until then it is neither colour.
async function focusedRing(pseudo) {
  const element = document.activeElement
  await Promise.all(element.getAnimations().map((animation) => animation.finished.catch(() => {})))
  const style = getComputedStyle(element, pseudo ?? null)
  return {
    text: element.textContent.replace(/\s+/g, ' ').trim(),
    visible: element.matches(':focus-visible'),
    ring: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
    // The ground's text colour, --ivory as the element sees it (light on the
    // light site, dark ivory on a dark island), resolved to an rgb().
    ivory: (() => {
      const probe = document.createElement('i')
      probe.style.color = 'var(--ivory)'
      element.parentElement.appendChild(probe)
      const colour = getComputedStyle(probe).color
      probe.remove()
      return colour
    })(),
  }
}

// Whether the focused element's text is the stop's: the whole text, or its
// start for a `prefix` stop.
const isStop = ({ text, prefix }, reached) => (prefix ? reached?.startsWith(text) : reached === text)

// The focus ring on one page of FOCUS_RING: the keyboard tabs from the top of
// the page to each stop in turn, and each must show its ring. The stops are a
// few dozen Tabs from the top at most.
async function focusRingOn(browser, userAgents, { path: pathname, stops }) {
  const problems = []
  const context = await browser.createBrowserContext()
  try {
    const page = await context.newPage()
    page.on('pageerror', (error) => problems.push(`page error: ${String(error?.message ?? error).slice(0, 500)}`))
    await page.setViewport(VIEWPORTS[0].viewport)
    await page.setUserAgent(userAgents.desktop)
    await page.goto(`${ORIGIN}${pathname}`, { waitUntil: 'load', timeout: 30000 })
    await page.waitForFunction(() => {
      const main = document.getElementById('main')
      return Boolean(main) && Object.keys(main).some((key) => key.startsWith('__reactFiber$'))
    }, { timeout: HYDRATION_TIMEOUT_MS })

    for (const stop of stops) {
      const { text, pseudo, ring, ground } = stop
      let reached
      for (let tabs = 0; tabs < MAX_TABS && !isStop(stop, reached); tabs += 1) {
        await page.keyboard.press('Tab')
        reached = await page.evaluate(focusedText)
      }
      if (!isStop(stop, reached)) {
        problems.push(`${MAX_TABS} Tabs never reached „${text}“ (focus on „${reached}“)`)
        break
      }
      const focused = await page.evaluate(focusedRing, pseudo)
      const expected = `solid 2px ${ring === 'ivory' ? focused.ivory : ring}`
      const where = pseudo ? `its ${pseudo}` : 'it'
      if (!isStop(stop, focused.text) || !focused.visible) {
        problems.push(`„${text}“ lost its focus or :focus-visible (now „${focused.text}“)`)
      } else if (focused.ring !== expected) {
        problems.push(`„${text}“ shows a ${focused.ring} ring on ${where}, not ${expected} (${ground})`)
      }
    }
  } catch (error) {
    problems.push(`the check stopped: ${error.message.split('\n')[0]}`)
  } finally {
    await context.close()
  }
  return problems
}

// In the page: Home's opening, on a phone or side by side, once the fonts
// have loaded, its entrance has settled and the live count is in: the
// opening, the seam and each half, with its words (a box per line of its name
// and of its count with the place, the count's own box, and the action's),
// how many lines its action's label takes, and its place (its box, whether
// that clips, a box per line of each of its parts and its „·“); the header
// and its „Меню“; the screen's width and the layout viewport's, which grows
// past the screen when anything on the page is wider; the screen's height
// and --screen-h; and the live count's digits, each column's strip of ten
// and the one-digit window it shows them through.
async function homeOpening() {
  await document.fonts.ready
  await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})))
  const box = (element) => {
    if (!element) return null
    const { top, right, bottom, left } = element.getBoundingClientRect()
    return { top, right, bottom, left }
  }
  // A box per line of each piece of text, but the count's, whose digits
  // roll in a window of their own: its box. Not the place's „·“, which is
  // the place's own check (placeProblems).
  const words = (element) => {
    if (!element) return []
    const found = []
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const text = walker.currentNode
      if (!text.data.trim() || text.parentElement.closest('.num, .half__dot')) continue
      const range = document.createRange()
      range.selectNodeContents(text)
      for (const { top, right, bottom, left, width } of range.getClientRects()) if (width > 0) found.push({ top, right, bottom, left })
    }
    for (const count of element.querySelectorAll('.num')) found.push(box(count))
    return found
  }
  // How many lines these boxes stand on. A text's box can reach a pixel or
  // two into the next line's: two boxes share a line where they share more
  // than half the shorter one's height.
  const lines = (parts) => {
    const found = []
    for (const part of parts) {
      const shares = (other) => Math.min(part.bottom, other.bottom) - Math.max(part.top, other.top) > Math.min(part.bottom - part.top, other.bottom - other.top) / 2
      if (!found.some(shares)) found.push(part)
    }
    return found.length
  }
  const half = (side) => {
    const element = document.querySelector(`.half--${side}`)
    if (!element) return null
    const name = element.querySelector('.half__name')
    const action = element.querySelector('.half__cta')
    const label = [...(action?.querySelectorAll('.half__long, .half__short') ?? [])].find((shown) => getComputedStyle(shown).display !== 'none')
    const place = element.querySelector('.half__place')
    return {
      box: box(element),
      name: words(name),
      nameSize: name ? parseFloat(getComputedStyle(name).fontSize) : 0,
      count: words(element.querySelector('.half__count')),
      action: box(action),
      actionLines: lines(words(label)),
      place: place && {
        box: box(place),
        clips: ['clip', 'hidden'].includes(getComputedStyle(place).overflowX),
        parts: [...place.children].map(words),
        dot: box(place.querySelector('.half__dot')),
      },
    }
  }
  const digits = [...document.querySelectorAll('.hero .roll-strip')].map((strip) => ({
    line: strip.getBoundingClientRect().height / 10,
    window: strip.closest('[aria-hidden="true"]')?.getBoundingClientRect().height ?? 0,
  }))
  return {
    hero: box(document.querySelector('.hero')),
    seam: box(document.querySelector('.hero__seam')),
    gr: half('gr'),
    mn: half('mn'),
    header: box(document.querySelector('.hdr')),
    menu: box(document.querySelector('.hdr__menu')),
    screen: document.documentElement.clientWidth,
    screenH: innerHeight,
    screenVar: getComputedStyle(document.documentElement).getPropertyValue('--screen-h'),
    layout: innerWidth,
    digits,
  }
}

// What a half's place (homeOpening) gets wrong, `at` a screen: a part of it
// out of the place's box, which clips it; and, as the site sets its text
// (not `spaced`), a „·“ in sight that starts or ends a line. The dot of a
// date that starts a line lies outside the box, where the box clips it
// (home.css).
function placeProblems(at, name, place, spaced) {
  if (!place) return [`${at}: the ${name} half has no place`]
  const problems = []
  const { box, clips, parts, dot } = place
  const cut = parts.flat().filter((part) => part.left < box.left - 0.5 || part.right > box.right + 0.5 || part.top < box.top - 0.5 || part.bottom > box.bottom + 0.5)
  if (cut.length > 0) problems.push(`${at}: ${cut.length} of the ${name} half's place's lines run out of its box, which clips them`)
  if (spaced || !dot) return problems
  if (clips && (dot.right <= box.left + 0.5 || dot.left >= box.right - 0.5)) return problems
  // The parts on the dot's line: more than half of the shorter's height shared.
  const line = parts.flat().filter((part) => Math.min(part.bottom, dot.bottom) - Math.max(part.top, dot.top) > Math.min(part.bottom - part.top, dot.bottom - dot.top) / 2)
  if (!line.some((part) => part.right <= dot.left + 0.5)) problems.push(`${at}: a line of the ${name} half's place starts with „·“`)
  if (!line.some((part) => part.left >= dot.right - 0.5)) problems.push(`${at}: a line of the ${name} half's place ends with „·“`)
  return problems
}

// What the phone opening (homeOpening) gets wrong, `at` a screen. Always: a
// half across the seam or past the opening's foot; a half's words out of it
// or over each other, or over its action; its place (placeProblems); a page
// wider than the screen; the header's „Меню“ past the screen's edge; a live
// count's digits taller than their window. As the site sets its text (not
// `spaced`) also: an opening
// that does not fill the screen under the header; halves of two heights, or
// under PHONE_HALF_PX; a name on more than one line; words that do not stand
// at the foot of their half; an action under PHONE_ACTION_PX, or not at the
// right, beside the count and the place.
function phoneOpeningProblems(at, { hero, seam, gr, mn, header, menu, screen, screenH, layout, digits }, spaced) {
  const missing = Object.entries({ opening: hero, seam, 'Golden Residence half': gr, 'Многофамилна half': mn, header, '„Меню“': menu })
    .filter(([, found]) => !found)
    .map(([name]) => name)
  if (missing.length > 0) return [`${at}: no ${missing.join(', ')} in the page`]
  const span = ({ top, bottom }) => `${Math.round(top)}–${Math.round(bottom)}`
  const tall = ({ top, bottom }) => bottom - top
  const meet = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
  const within = (part, { top, right, bottom, left }) => part.left >= left - 0.5 && part.right <= right + 0.5 && part.top >= top - 0.5 && part.bottom <= bottom + 0.5
  const line = (seam.top + seam.bottom) / 2
  const problems = []
  if (gr.box.bottom > line + SEAM_TOLERANCE_PX) problems.push(`${at}: the Golden Residence half (${span(gr.box)}) runs below the seam at ${Math.round(line)}, into the other one`)
  if (mn.box.top < line - SEAM_TOLERANCE_PX) problems.push(`${at}: the Многофамилна half (${span(mn.box)}) starts above the seam at ${Math.round(line)}, in the other one`)
  if (mn.box.bottom > hero.bottom + SEAM_TOLERANCE_PX) problems.push(`${at}: the Многофамилна half (${span(mn.box)}) runs past the opening's foot at ${Math.round(hero.bottom)}`)
  for (const [name, half] of [['Golden Residence', gr], ['Многофамилна', mn]]) {
    const text = [...half.name, ...half.count]
    if (!half.action || half.name.length === 0 || half.count.length === 0) {
      problems.push(`${at}: the ${name} half has no ${half.action ? 'words' : 'action'}`)
      continue
    }
    const out = [...text, half.action].filter((part) => !within(part, half.box))
    if (out.length > 0) problems.push(`${at}: ${out.length} of the ${name} half's words run out of it (${span(half.box)})`)
    if (half.count.some((count) => half.name.some((part) => meet(part, count)))) problems.push(`${at}: the ${name} half's name and count lie over each other`)
    if (text.some((part) => meet(part, half.action))) problems.push(`${at}: the ${name} half's words lie under its action`)
    problems.push(...placeProblems(at, name, half.place, spaced))
    if (spaced) continue
    const middles = new Set(half.name.map(({ top, bottom }) => Math.round((top + bottom) / half.nameSize)))
    if (middles.size > 1) problems.push(`${at}: the ${name} half's name takes ${middles.size} lines`)
    const foot = Math.max(half.action.bottom, ...half.count.map(({ bottom }) => bottom))
    if (half.box.bottom - foot > PHONE_FOOT_PX) problems.push(`${at}: the ${name} half's words end ${Math.round(half.box.bottom - foot)} px above its foot`)
    if (tall(half.action) < PHONE_ACTION_PX - 0.5) problems.push(`${at}: the ${name} half's „Вижте“ is ${tall(half.action).toFixed(1)} px tall`)
    const count = { top: Math.min(...half.count.map(({ top }) => top)), right: Math.max(...half.count.map(({ right }) => right)), bottom: foot }
    if (half.action.left < count.right - 0.5 || half.action.top >= count.bottom || half.action.bottom <= count.top) {
      problems.push(`${at}: the ${name} half's „Вижте“ is not at the right, beside its count and place`)
    }
  }
  if (!spaced) {
    if (Math.abs(hero.top - header.bottom) > 1 || Math.abs(hero.bottom - screenH) > 1) {
      problems.push(`${at}: the opening (${span(hero)}) does not fill the screen under the header (${Math.round(header.bottom)}–${screenH})`)
    }
    if (Math.abs(tall(gr.box) - tall(mn.box)) > 1) problems.push(`${at}: the halves are ${Math.round(tall(gr.box))} and ${Math.round(tall(mn.box))} px tall`)
    if (Math.min(tall(gr.box), tall(mn.box)) < PHONE_HALF_PX - 0.5) problems.push(`${at}: a half is under ${PHONE_HALF_PX} px tall (${Math.round(tall(gr.box))}, ${Math.round(tall(mn.box))})`)
  }
  if (layout > screen) {
    problems.push(`${at}: the page is ${layout} px wide on a ${screen} px screen; something on it is wider than the screen, and the fixed header widens with it`)
  }
  if (menu.right > screen + 0.5) problems.push(`${at}: the header's „Меню“ ends at ${Math.round(menu.right)}, past the screen's ${screen} px`)
  const cut = digits.find(({ line: digit, window }) => Math.abs(digit - window) > 0.5)
  if (cut) {
    problems.push(`${at}: the Golden Residence count's digits take ${cut.line.toFixed(1)} px each in a ${cut.window.toFixed(1)} px window, which cuts them`)
  }
  return problems
}

// The phone opening (PHONE_HERO): at each real phone screen, in a fresh
// profile, as the site sets its text, then with TEXT_SPACING
// (phoneOpeningProblems).
async function phoneHero(browser, userAgents) {
  const problems = []
  for (const { width, height } of PHONE_HERO.sizes) {
    const context = await browser.createBrowserContext()
    try {
      const page = await context.newPage()
      await page.setViewport({ width, height, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
      await page.setUserAgent(userAgents.mobile)
      await page.goto(`${ORIGIN}${PHONE_HERO.path}`, { waitUntil: 'load', timeout: 30000 })
      await page.waitForFunction(() => {
        const main = document.getElementById('main')
        return Boolean(main) && Object.keys(main).some((key) => key.startsWith('__reactFiber$'))
      }, { timeout: HYDRATION_TIMEOUT_MS })
      await page.waitForFunction(() => /\d/.test(document.querySelector('.half--gr .num .sr-only')?.textContent ?? ''), { timeout: 10000 })
      const size = `${width}×${height}`
      problems.push(...phoneOpeningProblems(size, await page.evaluate(homeOpening), false))
      await page.addStyleTag({ content: TEXT_SPACING })
      problems.push(...phoneOpeningProblems(`${size} with text spacing`, await page.evaluate(homeOpening), true))
    } catch (error) {
      problems.push(`${width}×${height}: the check stopped: ${error.message.split('\n')[0]}`)
    } finally {
      await context.close()
    }
  }
  return problems
}

// Продажби's opening holding still (STILL_OPENING): each box it holds, by
// name, as [left, top, width, height] in the page, to a tenth of a px.
function openingBoxes() {
  const box = (element) => {
    if (!element) return null
    const { left, top, width, height } = element.getBoundingClientRect()
    return [left, top + scrollY, width, height].map((value) => Math.round(value * 10) / 10)
  }
  const boxes = {}
  for (const half of document.querySelectorAll('.gw__half')) {
    const name = half.querySelector('.gw__name')?.textContent.trim() ?? half.className
    const parts = [
      ['picture', '.gw__ph'], ['name', '.gw__name'], ['place', '.gw__place'], ['count', '.gw__count'], ['bar', '.sbar'],
      ['rest line', '.gw__rest'], ['types line', '.gw__types'], ['„Изберете етаж“', '.gw__act .btn'], ['„Само свободните“', '.gw__only'],
    ]
    for (const [what, selector] of parts) boxes[`${name}'s ${what}`] = box(half.querySelector(selector))
    for (const line of ['rest', 'types']) {
      half.querySelectorAll(`.gw__${line} > *`).forEach((part, i) => {
        boxes[`${name}'s ${line}, part ${i + 1}`] = box(part)
      })
    }
  }
  // The section below only by its top: its own numbers come with the data.
  const below = box(document.getElementById('etazhi'))
  boxes['the floors below'] = below && [below[0], below[1], 0, 0]
  return boxes
}

// What the opening says that the data changes: Golden Residence's types, and
// Многофамилна's rest as it shows (its date goes when its sheets are live).
const openingSays = () => ({
  grTypes: document.querySelector('.gw__half--gr .gw__types')?.textContent.replace(/\s+/g, ' ').trim() ?? '',
  mnRest: document.querySelector('.gw__half--mn .gw__rest')?.innerText.replace(/\s+/g, ' ').trim() ?? '',
})

// How a box moved, in words, or '' if it stands within STILL_PX.
function movedWords([left, top, width, height], [left2, top2, width2, height2]) {
  const said = []
  const far = (a, b) => Math.abs(a - b) > STILL_PX
  if (far(top2, top)) said.push(`${Math.round(Math.abs(top2 - top) * 10) / 10} px ${top2 > top ? 'down' : 'up'}`)
  if (far(left2, left)) said.push(`${Math.round(Math.abs(left2 - left) * 10) / 10} px ${left2 > left ? 'right' : 'left'}`)
  if (far(height2, height)) said.push(`${Math.round(height)} → ${Math.round(height2)} px tall`)
  if (far(width2, width)) said.push(`${Math.round(width)} → ${Math.round(width2)} px wide`)
  return said.join(', ')
}

// Each box that moved from `before` to `after`, in words.
function openingMoves(before, after) {
  const moves = []
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const [was, is] = [before[key], after[key]]
    if (!was || !is) {
      if (was !== is) moves.push(`${key} ${was ? 'gone' : 'new'}`)
      continue
    }
    const said = movedWords(was, is)
    if (said) moves.push(`${key} ${said}`)
  }
  return moves
}

// The local API's answer with Многофамилна's rows in it, as its live sheets
// will give them: its snapshot's, every sold apartment free. Not fetch(),
// which refuses port 4190 (availabilityProblem()).
function liveAnswer() {
  return new Promise((resolve, reject) => {
    const request = http.get(`${ORIGIN}${AVAILABILITY}`, { timeout: 15000 }, (response) => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', (chunk) => {
        body += chunk
      })
      response.on('end', () => {
        try {
          const answer = JSON.parse(body)
          answer.projects['mnogofamilna-sgrada'] = Object.fromEntries(Object.entries(MN_SNAPSHOT_DATA['mnogofamilna-sgrada'])
            .map(([slot, rows]) => [slot, rows.map((row) => (row.status === 'Продадени' ? { ...row, status: 'Свободен' } : row))]))
          resolve(JSON.stringify(answer))
        } catch (error) {
          reject(error)
        }
      })
    })
    request.on('timeout', () => request.destroy(new Error('no answer in 15 s')))
    request.on('error', reject)
  })
}

// One run of the check: the opening at every width with the API held back,
// then with its answer in; a problem for each band of widths where a box
// moved.
async function stillOpeningRun(browser, userAgents, { theme, mn }) {
  const problems = []
  const context = await browser.createBrowserContext()
  try {
    const page = await context.newPage()
    page.on('console', (message) => {
      if (['error', 'warn', 'warning', 'assert'].includes(message.type())) problems.push(`console.${message.type()}: ${message.text().slice(0, 300)}`)
    })
    page.on('pageerror', (error) => problems.push(`page error: ${String(error?.message ?? error).slice(0, 300)}`))
    const [from, to] = STILL_OPENING.widths
    await page.setViewport({ width: from, height: STILL_OPENING.height, deviceScaleFactor: 1 })
    await page.setUserAgent(userAgents.desktop)
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    // The API's requests (its preload and the store's fetch) wait until the
    // opening has been measured without the data; nothing but GET and HEAD
    // leaves the page.
    let holding = true
    const held = []
    await page.setRequestInterception(true)
    page.on('request', (request) => {
      if (!['GET', 'HEAD'].includes(request.method())) request.abort()
      else if (holding && sameOrigin(request.url()) && new URL(request.url()).pathname === AVAILABILITY) held.push(request)
      else request.continue()
    })
    await page.evaluateOnNewDocument((key, value) => {
      window.localStorage.setItem(key, value)
      // A held answer never times out into the data built into the site.
      delete window.AbortSignal.timeout
    }, THEME_KEY, theme)
    await page.goto(`${ORIGIN}${STILL_OPENING.path}`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForFunction(() => {
      const main = document.getElementById('main')
      return Boolean(main) && Object.keys(main).some((key) => key.startsWith('__reactFiber$'))
    }, { timeout: HYDRATION_TIMEOUT_MS })
    await page.evaluate(() => document.fonts.ready)
    // The window is the layout's width and its scrollbar's.
    const bar = await page.evaluate(() => innerWidth - document.documentElement.clientWidth)
    const sweep = async () => {
      const all = new Map()
      for (let width = from; width <= to; width += 1) {
        await page.setViewport({ width: width + bar, height: STILL_OPENING.height, deviceScaleFactor: 1 })
        await page.evaluate(() => new Promise((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve))))
        all.set(width, await page.evaluate(openingBoxes))
      }
      return all
    }
    const before = await sweep()
    const said = await page.evaluate(openingSays)
    if (held.length === 0 || /\d/.test(said.grTypes)) {
      problems.push(`the data was not held back: ${held.length} requests held, Golden Residence's types said „${said.grTypes}“`)
      return problems
    }
    const body = mn === 'live' ? await liveAnswer() : null
    holding = false
    for (const request of held.splice(0)) {
      if (body) await request.respond({ status: 200, contentType: 'application/json', body })
      else await request.continue()
    }
    await page.waitForFunction(() => /\d/.test(document.querySelector('.gw__half--gr .gw__types b')?.textContent ?? ''), { timeout: 15000 })
    if (mn === 'live') {
      await page.waitForFunction(() => !/по данни/.test(document.querySelector('.gw__half--mn .gw__rest')?.innerText ?? ''), { timeout: 15000 })
    }
    await delay(300)
    const after = await sweep()
    // The bands of widths where something moved: first the opening's lines
    // and blocks (a line grown, the actions or the pictures moved), then the
    // parts within its lines.
    const now = await page.evaluate(openingSays)
    const moved = [false, true].flatMap((parts) => {
      const bands = []
      for (const [width, boxes] of before) {
        const moves = openingMoves(boxes, after.get(width)).filter((move) => move.includes(', part ') === parts)
        const last = bands.at(-1)
        if (moves.length > 0 && last?.to === width - 1) last.to = width
        else if (moves.length > 0) bands.push({ from: width, to: width, moves })
      }
      const told = bands.slice(0, 6).map(({ from: first, to: last, moves }) => {
        const widths = first === last ? `${first} px` : `${first}–${last} px`
        return `at ${widths} wide, ${moves.slice(0, 4).join('; ')}${moves.length > 4 ? `; and ${moves.length - 4} more` : ''} (at ${first} px)`
      })
      return bands.length > 6 ? [...told, `and ${bands.length - 6} more bands of widths where ${parts ? 'parts' : 'lines'} moved`] : told
    })
    if (moved.length > 0) {
      problems.push(`as Golden Residence's types „${said.grTypes}“ became „${now.grTypes}“ and Многофамилна's rest „${said.mnRest}“ became „${now.mnRest}“, the opening moved:`, ...moved)
    }
  } catch (error) {
    problems.push(`the check stopped: ${error.message.split('\n')[0]}`)
  } finally {
    await context.close()
  }
  return problems
}

// Продажби's opening holding still: each run's problems, named by its run.
async function stillOpening(browser, userAgents) {
  const problems = []
  for (const run of STILL_OPENING.runs) {
    for (const problem of await stillOpeningRun(browser, userAgents, run)) problems.push(`${run.label}: ${problem}`)
  }
  return problems
}

// The explorer (spec §7.2–7.6, §7.10; M3 §12): its steps, each in a fresh
// profile, each failing with its name, each on a project's page and its
// configuration (EXPLORER, MN_EXPLORER).

// Whether the page shows the surface `selector` (an edge panel, the sheet)
// open with the title `title` (its `titleSelector`): a box of its own on the
// screen, visible, and that title.
function surfaceShows(selector, titleSelector, title) {
  const surface = document.querySelector(selector)
  if (!surface) return { shows: false, state: 'not in the page' }
  const style = getComputedStyle(surface)
  const box = surface.getBoundingClientRect()
  const said = surface.querySelector(titleSelector)?.textContent.replace(/\s+/g, ' ').trim() ?? ''
  const onScreen = box.width > 0 && box.height > 0 && box.right > 0 && box.bottom > 0 && box.left < innerWidth && box.top < innerHeight
  const state = `${surface.hasAttribute('data-open') ? 'open' : 'closed'}, visibility ${style.visibility}, ${onScreen ? 'on screen' : `off screen (${Math.round(box.left)},${Math.round(box.top)} ${Math.round(box.width)}×${Math.round(box.height)})`}, titled „${said}“`
  const shows = surface.hasAttribute('data-open') && style.visibility === 'visible' && style.display !== 'none' && onScreen && said === title
  return { shows, state }
}

// A floor's targets: its row and its band in Golden Residence's floor
// picker; its polygon and its rail on Многофамилна's facade.
const rowOf = (key) => `#explorer .flr[data-k="${key}"]`
const bandOf = (key) => `.fx--picker [data-k="${key}"] .fx__floor`
const polygonOf = (key) => `.fx__floor[data-k="${key}"]`
const railOf = (key) => `.fx__cnt[data-k="${key}"]`

// In the page: whether floor `key` is lit in the floor picker, its row and
// its band, and no other floor.
function floorLit(key) {
  const lit = (selector) => [...document.querySelectorAll(selector)].map((element) => element.dataset.k).join(', ') || 'none'
  const rows = lit('#explorer .flr.is-hot')
  const bands = lit('.fx--picker .is-hot[data-k]')
  return { shows: rows === key && bands === key, state: `rows lit: ${rows}; bands lit: ${bands}` }
}

// In the page: the centre of a floor's target (above), and what the pointer
// would land on there: the target, or a part of it.
function targetCentre(selector) {
  const target = document.querySelector(selector)
  if (!target) return null
  const { left, top, width, height } = target.getBoundingClientRect()
  const x = left + width / 2
  const y = top + height / 2
  const there = document.elementFromPoint(x, y)
  const onScreen = x > 0 && y > 0 && x < innerWidth && y < innerHeight
  return { x, y, onScreen, hits: Boolean(there && target.contains(there)), there: there ? `<${there.tagName.toLowerCase()}${[...there.classList].map((name) => `.${name}`).join('')}>` : 'nothing' }
}

// In the page: whether the facade's lens lies on floor `key`, dashed, as the
// keyboard draws it, and showing (its box within a pixel of the floor's).
function lensOn(key) {
  const floor = document.querySelector(`.fx__floor[data-k="${key}"]`)
  const lens = document.querySelector('.fx__hl')
  if (!floor || !lens) return { shows: false, state: `no ${floor ? 'lens' : `floor ${key}`} in the page` }
  const [want, got] = [floor.getBoundingClientRect(), lens.getBoundingClientRect()]
  const off = Math.max(...['left', 'top', 'right', 'bottom'].map((side) => Math.abs(want[side] - got[side])))
  const { strokeDasharray, opacity } = getComputedStyle(lens)
  const dashed = strokeDasharray !== 'none'
  return {
    shows: off <= 1 && dashed && Number(opacity) === 1,
    state: `${Math.round(off)} px off the floor, ${dashed ? 'dashed' : 'solid'}, opacity ${opacity}`,
  }
}

// Waits until the page's scroll has held still for 300 ms (Lenis glides):
// two samples in a row, 150 ms apart, that find it where it was. At most 4 s.
async function settled(page) {
  let last = await page.evaluate(() => scrollY)
  let still = 0
  for (let at = 0; at < 4000; at += 150) {
    await delay(150)
    const now = await page.evaluate(() => scrollY)
    still = now === last ? still + 150 : 0
    if (still >= 300) return
    last = now
  }
}

// Polls the page until `fn` (in the page) answers { shows: true }, for at
// most `ms`: its last answer.
async function within(page, ms, fn, ...args) {
  const until = Date.now() + ms
  let answer = await page.evaluate(fn, ...args)
  while (!answer.shows && Date.now() < until) {
    await delay(25)
    answer = await page.evaluate(fn, ...args)
  }
  return answer
}

// Whether the dialog `name` is open on top, within `ms`, by openDialogs()'s
// reading, its own source sent to the page.
async function dialogOpens(page, name, ms) {
  try {
    await page.waitForFunction(`(${openDialogs})().includes(${JSON.stringify(name)})`, { timeout: ms })
    return true
  } catch {
    return false
  }
}

// A page in a fresh profile at `size`, its console errors and warnings, page
// errors and hydration messages reported as the step's problems, at the
// Golden Residence page (or `path`), hydrated.
async function explorerPage(context, userAgents, size, problems, path = EXPLORER.path) {
  const page = await context.newPage()
  page.on('console', (message) => {
    const type = message.type()
    const line = message.text()
    if (['error', 'warn', 'warning', 'assert'].includes(type) || HYDRATION.test(line)) problems.push(`console.${type}: ${line.slice(0, 300)}`)
  })
  page.on('pageerror', (error) => problems.push(`page error: ${String(error?.message ?? error).slice(0, 300)}`))
  await page.setViewport(size.viewport)
  await page.setUserAgent(size.viewport.isMobile ? userAgents.mobile : userAgents.desktop)
  await page.goto(`${ORIGIN}${path}`, { waitUntil: 'load', timeout: 30000 })
  await page.waitForFunction(() => {
    const main = document.getElementById('main')
    return Boolean(main) && Object.keys(main).some((key) => key.startsWith('__reactFiber$'))
  }, { timeout: HYDRATION_TIMEOUT_MS })
  return page
}

const openNames = async (page) => (await page.evaluate(openDialogs)).map((name) => `„${name}“`).join(', ') || 'none'
// Escape, and whether it left no dialog open.
async function escapeCloses(page, problems) {
  await page.keyboard.press('Escape')
  try {
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 3000 })
    return true
  } catch {
    problems.push(`Escape leaves a dialog open: ${await openNames(page)}`)
    return false
  }
}
// The floor whose row in the floor picker has the focus, or null.
const focusedRow = () => (document.activeElement?.matches('#explorer .flr') ? document.activeElement.dataset.k : null)

// Golden Residence's floor picker, desktop mouse: #explorer in view, a real
// mouse over a floor's row lights the row and its band within 600 ms, and one
// over another floor's band that band and its row; a click there opens the
// floor's plan stage, and Escape closes it, the focus on the floor's row.
async function pickerMouse(page, problems, { mouseRow, mouseFloor }) {
  await page.evaluate(() => document.getElementById('explorer').scrollIntoView({ block: 'start' }))
  await settled(page)
  let at = null
  for (const [key, what, target] of [[mouseRow, 'row', rowOf(mouseRow)], [mouseFloor, 'band', bandOf(mouseFloor)]]) {
    at = await page.evaluate(targetCentre, target)
    if (!at?.onScreen || !at.hits) {
      problems.push(`floor ${key}'s ${what} cannot be pointed at: ${at ? `its centre lands on ${at.there}` : 'not in the page'}`)
      return
    }
    await page.mouse.move(at.x, at.y, { steps: 4 })
    const lit = await within(page, SHOWN_WITHIN_MS, floorLit, key)
    if (!lit.shows) problems.push(`the mouse over floor ${key}'s ${what} does not light the floor within ${SHOWN_WITHIN_MS} ms (${lit.state})`)
  }
  await page.mouse.click(at.x, at.y)
  if (!(await dialogOpens(page, titleOf(mouseFloor), 5000))) {
    problems.push(`a click on floor ${mouseFloor}'s band opens no dialog „${titleOf(mouseFloor)}“ (open: ${await openNames(page)})`)
    return
  }
  await delay(300)
  if (!(await escapeCloses(page, problems))) return
  const back = await page.evaluate(focusedRow)
  if (back !== mouseFloor) problems.push(`after Escape the focus is on ${back ? `floor ${back}'s row` : `„${await page.evaluate(focusedText)}“`}, not on floor ${mouseFloor}'s row`)
}

// Golden Residence's floor picker, keyboard: Tab from the top reaches a
// floor's row, which lights with its band and carries the solid 2 px ring
// (spec §11).
async function pickerKeyboard(page, problems) {
  let row = null
  for (let tabs = 0; tabs < MAX_TABS && !row; tabs += 1) {
    await page.keyboard.press('Tab')
    row = await page.evaluate(focusedRow)
  }
  if (!row) {
    problems.push(`${MAX_TABS} Tabs never reached a floor's row (focus on „${await page.evaluate(focusedText)}“)`)
    return
  }
  const lit = await within(page, SHOWN_WITHIN_MS, floorLit, row)
  if (!lit.shows) problems.push(`floor ${row}'s row has the focus, but the floor is not lit (${lit.state})`)
  const focused = await page.evaluate(focusedRing)
  if (!focused.visible) problems.push(`floor ${row}'s row has the focus without :focus-visible`)
  if (!focused.ring.startsWith(`${FLOOR_RING} `)) problems.push(`floor ${row}'s row shows a ${focused.ring} ring, not ${FLOOR_RING}`)
}

// A double click of a real mouse on `selector`, the system's count on each
// press: what is open, and where the focus is, once it has all settled.
async function doubleClick(page, selector) {
  const at = await page.evaluate(targetCentre, selector)
  if (!at?.onScreen || !at.hits) throw new Error(`${selector} cannot be clicked: ${at ? `its centre lands on ${at.there}` : 'not in the page'}`)
  await page.mouse.move(at.x, at.y, { steps: 4 })
  for (const clickCount of [1, 2]) {
    await page.mouse.down({ clickCount })
    await page.mouse.up({ clickCount })
    await delay(clickCount === 1 ? DOUBLE_CLICK_MS : 1500)
  }
  return {
    open: await openNames(page),
    focus: await page.evaluate(focusedText),
    selected: await page.evaluate(() => String(window.getSelection()).trim()),
    path: await page.evaluate(() => window.location.pathname),
  }
}

// Golden Residence's floor picker, double clicks: each does what one click
// does, and its second click nothing where the first has brought something
// else. Inside one dialog both count.
async function pickerDoubleClicks(page, problems, { path: pathname, mouseFloor }) {
  const stage = `„${titleOf(mouseFloor)}“`
  await page.evaluate(() => document.getElementById('explorer').scrollIntoView({ block: 'start' }))
  await settled(page)
  for (const [what, target] of [['„Вижте етажа“', `${rowOf(mouseFloor)} .flr__go`], ['its band on the building', bandOf(mouseFloor)]]) {
    const opened = await doubleClick(page, target)
    if (opened.open !== stage) {
      problems.push(`a double click on floor ${mouseFloor}'s ${what} opens ${opened.open}, not ${stage} alone`)
      return
    }
    if (opened.focus !== 'Към сградата' || opened.selected) problems.push(`a double click on floor ${mouseFloor}'s ${what} leaves the focus on „${opened.focus}“ and „${opened.selected}“ selected`)
    const closed = await doubleClick(page, '.ps__close')
    const back = await page.evaluate(focusedRow)
    if (closed.open !== 'none' || closed.path !== pathname || back !== mouseFloor) {
      problems.push(`a double click on „Към сградата“ leaves ${closed.open} open on ${closed.path}, the focus on „${closed.focus}“, not on floor ${mouseFloor}'s row`)
      return
    }
  }

  await page.keyboard.press('Enter')
  await dialogOpens(page, titleOf(mouseFloor), 5000)
  await delay(1500)
  const units = await page.evaluate(() => [...document.querySelectorAll('.ps tr.row .uid')].map((cell) => cell.textContent.replace(/\s+/g, ' ').trim()))
  await page.click('.ps tr.row')
  await dialogOpens(page, units[0], 5000)
  await delay(1500)
  const stepped = await doubleClick(page, '.up__nav button:last-child')
  if (stepped.open !== `„${units[2]}“`) problems.push(`a double click on the apartment's „next“ goes from ${units[0]} to ${stepped.open}, not two on, to „${units[2]}“`)
}

// Golden Residence's floor picker on an iPhone under Safari's bars: the jump
// to #explorer shows the first floor's name.
async function pickerFirstRow(page, problems) {
  await delay(1500)
  await settled(page)
  const { top, bottom, screen } = await page.evaluate(() => {
    const name = document.querySelector('#explorer .flr__n').getBoundingClientRect()
    return { top: Math.round(name.top), bottom: Math.round(name.bottom), screen: innerHeight }
  })
  if (top < 0 || bottom > screen) problems.push(`the first floor's name lies at ${top} to ${bottom} px of a ${screen} px screen`)
}

// Golden Residence's floor picker on laptops: no row breaks its statuses into
// two lines, and the building's numbers have room.
async function pickerLaptops(page, problems) {
  await page.waitForFunction(() => /\d/.test(document.querySelector('#explorer .flr__words')?.textContent ?? ''), { timeout: 10000 })
  for (const width of LAPTOP_WIDTHS) {
    await page.setViewport({ ...page.viewport(), width })
    await delay(200)
    const { heights, apart } = await page.evaluate(() => {
      const boxes = (selector) => [...document.querySelectorAll(selector)].map((element) => element.getBoundingClientRect())
      const numbers = boxes('.fx--picker .fx__no')
      return {
        heights: boxes('#explorer .flr').map(({ height }) => Math.round(height)),
        apart: numbers.slice(1).map(({ top }, i) => top - numbers[i].top),
      }
    })
    if (Math.max(...heights) - Math.min(...heights) > 1) problems.push(`at ${width} px the floors' rows are uneven: ${heights.join(', ')} px tall`)
    if (Math.min(...apart) < NUMBERS_APART_PX) problems.push(`at ${width} px two floor numbers are ${Math.min(...apart).toFixed(1)} px apart`)
  }
}

// Golden Residence's floor picker, phone: one tap on a floor's band opens its
// plan stage.
async function pickerPhone(page, problems, { tapFloor }) {
  const target = bandOf(tapFloor)
  await page.evaluate((selector) => document.querySelector(selector).scrollIntoView({ block: 'center' }), target)
  await settled(page)
  const point = await page.evaluate(targetCentre, target)
  if (!point?.onScreen || !point.hits) {
    problems.push(`floor ${tapFloor}'s band cannot be tapped: ${point ? `its centre lands on ${point.there}` : 'not in the page'}`)
    return
  }
  await page.touchscreen.tap(point.x, point.y)
  if (!(await dialogOpens(page, titleOf(tapFloor), 5000))) {
    problems.push(`a tap on floor ${tapFloor}'s band opens no dialog „${titleOf(tapFloor)}“ (open: ${await openNames(page)})`)
  }
}

// The edge panel of a floor's block (Многофамилна's facade).
const panelOf = (key) => `aside.fxp--${key.startsWith('А') ? 'a' : 'b'}`

// Desktop mouse: #explorer in view, a real mouse over the centre of the
// floor's polygon (Б-9) shows its block's edge panel within 600 ms; a click
// opens the floor's plan stage, and Escape closes it.
async function explorerMouse(page, problems, explorer) {
  const key = explorer.mouseFloor
  const panelSelector = panelOf(key)
  await page.evaluate(() => document.getElementById('explorer').scrollIntoView({ block: 'start' }))
  await settled(page)
  // The facade loads its panels as it nears the screen.
  await page.waitForSelector(panelSelector, { timeout: 10000 })
  let floor = await page.evaluate(targetCentre, polygonOf(key))
  if (floor && !floor.onScreen) {
    await page.evaluate((y) => window.scrollBy(0, y - innerHeight / 2), floor.y)
    await settled(page)
    floor = await page.evaluate(targetCentre, polygonOf(key))
  }
  if (!floor?.onScreen || !floor.hits) {
    problems.push(`floor ${key}'s polygon cannot be pointed at: ${floor ? `its centre lands on ${floor.there}` : 'no polygon'}`)
    return
  }
  await page.mouse.move(floor.x - 40, floor.y, { steps: 2 })
  await page.mouse.move(floor.x, floor.y, { steps: 4 })
  const panel = await within(page, SHOWN_WITHIN_MS, surfaceShows, panelSelector, '.fxp__title', titleOf(key))
  if (!panel.shows) problems.push(`${panelSelector} does not show „${titleOf(key)}“ within ${SHOWN_WITHIN_MS} ms of the hover (${panel.state})`)

  await page.mouse.click(floor.x, floor.y)
  if (!(await dialogOpens(page, titleOf(key), 5000))) {
    problems.push(`a click on floor ${key} opens no dialog „${titleOf(key)}“ (open: ${await openNames(page)})`)
    return
  }
  await delay(300)
  await escapeCloses(page, problems)
}

// The focused rail's floor, or null when the focus is not on a rail.
const focusedRail = () => (document.activeElement?.matches('.fx__cnt') ? document.activeElement.dataset.k : null)

// Keyboard: Tab from the top reaches a rail; its floor's edge panel shows,
// the dashed lens lies on its floor, and the rail carries the solid 2 px
// ring (spec §11; ruling T6a: the panel lies over its own rail while it is
// open, and the dashed lens shows the focus). Then each of the project's
// `arrows`: its key takes the focus to its floor's rail, whose panel shows,
// and the lens follows onto that floor.
async function explorerKeyboard(page, problems, explorer) {
  let rail = null
  for (let tabs = 0; tabs < MAX_TABS && !rail; tabs += 1) {
    await page.keyboard.press('Tab')
    rail = await page.evaluate(focusedRail)
  }
  if (!rail) {
    problems.push(`${MAX_TABS} Tabs never reached a rail (focus on „${await page.evaluate(focusedText)}“)`)
    return
  }
  const panel = await within(page, SHOWN_WITHIN_MS, surfaceShows, panelOf(rail), '.fxp__title', titleOf(rail))
  if (!panel.shows) problems.push(`the first rail, ${rail}, has the focus, but ${panelOf(rail)} does not show „${titleOf(rail)}“ (${panel.state})`)
  const lens = await within(page, 1000, lensOn, rail)
  if (!lens.shows) problems.push(`the first rail, ${rail}, has the focus, but the keyboard's dashed lens is not on its floor (${lens.state})`)
  const focused = await page.evaluate(focusedRing)
  if (!focused.visible) problems.push(`the rail ${rail} has the focus without :focus-visible`)
  if (!focused.ring.startsWith(`${FLOOR_RING} `)) problems.push(`the rail ${rail} shows a ${focused.ring} ring, not ${FLOOR_RING}`)

  for (const [key, floor] of explorer.arrows) {
    await page.keyboard.press(key)
    const now = await page.evaluate(focusedRail)
    if (now !== floor) {
      problems.push(`${key} on the rail ${rail} takes the focus to ${now ? `the rail ${now}` : `„${await page.evaluate(focusedText)}“`}, not to the rail ${floor}`)
      return
    }
    const shown = await within(page, SHOWN_WITHIN_MS, surfaceShows, panelOf(floor), '.fxp__title', titleOf(floor))
    if (!shown.shows) problems.push(`${key} to the rail ${floor}: ${panelOf(floor)} does not show „${titleOf(floor)}“ (${shown.state})`)
    // The lens glides there over 0.25 s.
    const moved = await within(page, 1000, lensOn, floor)
    if (!moved.shows) problems.push(`${key} to the rail ${floor}: the keyboard's dashed lens is not on its floor (${moved.state})`)
    rail = floor
  }
}

// Phone: a tap on the floor's rail (А-9) shows the sheet, titled with the
// floor („Блок А · Етаж 9“), and opens nothing; a second tap on it opens its
// plan stage.
async function explorerPhone(page, problems, explorer) {
  const key = explorer.tapRail
  const target = railOf(key)
  const what = `the rail ${key}`
  await page.evaluate((selector) => document.querySelector(selector).scrollIntoView({ block: 'center' }), target)
  await settled(page)
  await page.waitForNetworkIdle({ idleTime: 300, timeout: 5000 }).catch(() => {})
  // A finger taps what it sees: Многофамилна's rails rise into view after
  // the opening's name (CSS, mn-facade.css), unseen until then, and Chrome
  // gives a tap on an unseen rail to its column.
  await page.evaluate((selector) => Promise.all(document.querySelector(selector).getAnimations().map((animation) => animation.finished.catch(() => {}))), target)
  let point = await page.evaluate(targetCentre, target)
  if (!point?.onScreen || !point.hits) {
    problems.push(`${what} cannot be tapped: ${point ? `its centre lands on ${point.there}` : 'not in the page'}`)
    return
  }
  await page.touchscreen.tap(point.x, point.y)
  const sheet = await within(page, 1500, surfaceShows, '.sheet', '.sheet__title', titleOf(key))
  if (!sheet.shows) problems.push(`the first tap on ${what} shows no sheet with „${titleOf(key)}“ (${sheet.state})`)
  if ((await page.evaluate(openDialogs)).length > 0) {
    problems.push(`the first tap on ${what} opened ${await openNames(page)} instead of previewing it`)
    return
  }

  // The page makes room for the sheet under the facade.
  await settled(page)
  point = await page.evaluate(targetCentre, target)
  if (!point?.onScreen || !point.hits) {
    problems.push(`with the sheet up, ${what} cannot be tapped again: ${point ? `its centre lands on ${point.there}` : 'not in the page'}`)
    return
  }
  await page.touchscreen.tap(point.x, point.y)
  if (!(await dialogOpens(page, titleOf(key), 5000))) {
    problems.push(`a second tap on ${what} opens no dialog „${titleOf(key)}“ (open: ${await openNames(page)})`)
  }
}

// Deep link: the floor's plan stage, once the page has hydrated (spec §7.10;
// ruling T7a).
async function explorerDeepLink(page, problems, explorer) {
  const dialog = titleOf(explorer.deepLink.floor)
  if (!(await dialogOpens(page, dialog, 10000))) {
    problems.push(`no dialog „${dialog}“ after hydration (open: ${await openNames(page)})`)
    return
  }
  // Time for a late error to show.
  await delay(1000)
}

// In the page: the visible text inside `selector` that runs past the
// screen's left or right edge, outside a box that scrolls sideways (a
// table's) and a visually hidden one.
function textPastScreen(selector) {
  const root = document.querySelector(selector)
  if (!root) return [`no ${selector} in the page`]
  const screen = document.documentElement.clientWidth
  const past = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement
    if (!node.textContent.trim() || !element?.checkVisibility({ visibilityProperty: true })) continue
    let exempt = false
    for (let box = element; box && box !== root.parentElement && !exempt; box = box.parentElement) {
      const style = getComputedStyle(box)
      const scrolls = ['auto', 'scroll'].includes(style.overflowX) && box.scrollWidth > box.clientWidth + 1
      exempt = scrolls || (box.clientWidth <= 1 && box.clientHeight <= 1 && style.overflow === 'hidden')
    }
    if (exempt) continue
    const range = document.createRange()
    range.selectNodeContents(node)
    for (const { left, right, width } of range.getClientRects()) {
      if (width > 0 && (right > screen + 0.5 || left < -0.5)) past.push(`„${node.textContent.trim().slice(0, 40)}“ at ${Math.round(left)}–${Math.round(right)}`)
    }
  }
  return past
}

// In the page: what of the floor view lies past the screen's edges: the view
// itself, its „Към сградата“, its block switch, its zoom.
function stagePastScreen() {
  const stage = document.querySelector('.ps')
  if (!stage) return ['no floor view in the page']
  const screen = document.documentElement.clientWidth
  const past = []
  for (const [name, selector, count] of [['„Към сградата“', '.ps__close', 1], ['the block switch', '.ps__blocks > *', 2], ['the zoom', '.ps__zoom button', 3]]) {
    const found = stage.querySelectorAll(selector).length
    if (found !== count) past.push(`${name} has ${found} controls (${selector}), not ${count}`)
  }
  for (const element of [stage, ...stage.querySelectorAll('.ps__close, .ps__blocks > *, .ps__zoom button')]) {
    const { left, right } = element.getBoundingClientRect()
    const name = element === stage ? 'the floor view' : `„${element.getAttribute('aria-label') ?? element.textContent.trim()}“`
    if (left < -0.5 || right > screen + 0.5) past.push(`${name} spans ${Math.round(left)}–${Math.round(right)} on a ${screen} px screen`)
  }
  return past
}

// Text spacing at 320 px: #explorer in view, none of its text past the
// screen's edge.
async function explorerSpaced(page, problems) {
  await page.addStyleTag({ content: TEXT_SPACING })
  await page.evaluate(() => document.getElementById('explorer').scrollIntoView({ block: 'start' }))
  await settled(page)
  for (const text of await page.evaluate(textPastScreen, '#explorer')) problems.push(`with text spacing, ${text} runs past the screen's edge`)
}

// In the page: the floors whose row has text under its „Вижте етажа“.
function rowsUnderButton() {
  return [...document.querySelectorAll('#explorer .flr')].filter((row) => {
    const button = row.querySelector('.flr__go').getBoundingClientRect()
    return ['.flr__n', '.flr__units', '.flr__words'].some((part) => {
      const range = document.createRange()
      range.selectNodeContents(row.querySelector(part))
      return [...range.getClientRects()].some(({ left, right, top, bottom }) => left < button.right && right > button.left && top < button.bottom && bottom > button.top)
    })
  }).map((row) => row.dataset.k)
}

// The floors' rows on phones, as they are and then with text spacing.
async function pickerRows(page, problems) {
  if (!(await page.$('#explorer .flr'))) problems.push('no floor row in #explorer')
  for (const spacing of ['', ', with text spacing']) {
    if (spacing) await page.addStyleTag({ content: TEXT_SPACING })
    for (const width of ROW_WIDTHS) {
      await page.setViewport({ ...page.viewport(), width })
      await delay(200)
      const rows = await page.evaluate(rowsUnderButton)
      if (rows.length > 0) problems.push(`at ${width} px${spacing}, text runs under „Вижте етажа“ in ${rows.join(', ')}`)
    }
  }
}

// In the page: what of the list's table does not fit.
function listOverflows() {
  const table = document.querySelector('.lv__table')
  const rows = new Set([...table.querySelectorAll('th button')].map((button) => Math.round(button.getBoundingClientRect().top)))
  return {
    table: table.scrollWidth - table.clientWidth,
    sortRows: rows.size,
  }
}

// The list at phones' and wider widths, as it is and then with text spacing.
async function listFits(page, problems) {
  await page.waitForSelector('.lv tr.row', { timeout: 10000 })
  for (const spacing of ['', ', with text spacing']) {
    if (spacing) await page.addStyleTag({ content: TEXT_SPACING })
    for (const width of LIST_WIDTHS) {
      await page.setViewport({ ...page.viewport(), width })
      await delay(200)
      const { table, sortRows } = await page.evaluate(listOverflows)
      if (table > 0) problems.push(`at ${width} px${spacing}, the list's table is ${table} px wider than its box`)
      if (sortRows !== 1) problems.push(`at ${width} px${spacing}, the sort buttons take ${sortRows} rows`)
      for (const text of await page.evaluate(textPastScreen, '.lv')) problems.push(`at ${width} px${spacing}, ${text} runs past the screen's edge`)
    }
  }
}

// In the page: where the section under Многофамилна's list starts, in the
// page, and whether the list is still out.
function underList() {
  const next = document.getElementById('spisak')?.nextElementSibling
  return {
    top: next ? next.getBoundingClientRect().top + scrollY : null,
    out: document.querySelector('.mnl__list')?.childElementCount === 0,
  }
}

// In the page: how much taller Многофамилна's list is than the room kept for
// it, an empty holder's min-height, the room let go only while it is measured
// (no frame is drawn meanwhile).
function listOverRoom() {
  const room = document.querySelector('.mnl__list')
  const empty = document.createElement('div')
  empty.className = 'mnl__list'
  room.after(empty)
  const kept = Number.parseFloat(getComputedStyle(empty).minHeight)
  empty.remove()
  room.style.minHeight = '0px'
  const height = room.offsetHeight
  room.style.removeProperty('min-height')
  return Math.round(height - kept)
}

// The list's lazy chunk (src/explorer/loadUnitList.js), by its file's name.
const LIST_CHUNK = /\/listChunk-[\w-]+\.js$/

// Многофамилна's list lands without moving the page (client feedback
// 2026-12, B5): at each of ROOM_WIDTHS a fresh load, its data and fonts in,
// holds the list's chunk back, brings the list's section to the top of the
// screen and measures where the section under it starts; then lets the
// chunk through and, the rows in, measures again. A move of more than 1 px
// either way fails, and so does a list taller than its room. Each load
// comes from a blank page, so that the browser does not take it for a
// reload and bring back the last load's scroll, and with the cache off, as
// the chunk would otherwise come from it without asking.
async function listLands(page, problems, explorer) {
  let gate = Promise.resolve()
  await page.setRequestInterception(true)
  await page.setCacheEnabled(false)
  // A request a later load has dropped can no longer go on: nothing to do.
  const go = (request) => request.continue().catch(() => {})
  page.on('request', (request) => {
    if (LIST_CHUNK.test(new URL(request.url()).pathname)) gate.then(() => go(request))
    else go(request)
  })
  for (const width of ROOM_WIDTHS) {
    let open
    gate = new Promise((resolve) => {
      open = resolve
    })
    try {
      await page.setViewport({ ...page.viewport(), width })
      await page.goto('about:blank')
      await page.goto(`${ORIGIN}${explorer.path}`, { waitUntil: 'load', timeout: 30000 })
      await page.waitForFunction(() => Object.keys(document.getElementById('main') ?? {}).some((key) => key.startsWith('__reactFiber$')), { timeout: HYDRATION_TIMEOUT_MS })
      // The data in (the blocks' squares take their statuses), the fonts,
      // and the motion engine, which splits the headings it reveals.
      await page.waitForFunction(() => Boolean(document.querySelector('.mnb .blk__grid button:not(.s-none)')), { timeout: 15000 })
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      await page.waitForFunction(() => document.documentElement.dataset.motion === 'on', { timeout: 10000 }).catch(() => {})
      await page.evaluate(() => document.getElementById('spisak').scrollIntoView({ block: 'start', behavior: 'instant' }))
      await delay(600)
      const before = await page.evaluate(underList)
      if (before.top === null) {
        problems.push(`at ${width} px there is no section under the list`)
        continue
      }
      if (!before.out) {
        problems.push(`at ${width} px the list was in before it could be measured`)
        continue
      }
      open()
      await page.waitForSelector('.mnl__list .lv tr.row', { timeout: 10000 })
      await delay(400)
      const after = await page.evaluate(underList)
      const moved = Math.round(after.top - before.top)
      if (Math.abs(after.top - before.top) > 1) problems.push(`at ${width} px the section under the list moves ${moved > 0 ? 'down' : 'up'} ${Math.abs(moved)} px as the list lands`)
      const over = await page.evaluate(listOverRoom)
      if (over > 1) problems.push(`at ${width} px the list is ${over} px taller than the room kept for it`)
    } finally {
      open()
    }
  }
}

// The wheel over the list's table: inside it, then at its end and its start.
async function listWheel(page, problems) {
  await page.waitForSelector('.lv tr.row', { timeout: 10000 })
  const turn = async (edge, deltaY) => {
    const { x, y } = await page.evaluate((to) => {
      const table = document.querySelector('.lv__table')
      table.scrollTop = to === 'end' ? table.scrollHeight : 0
      table.scrollIntoView({ block: 'center', behavior: 'instant' })
      const { left, top, width, height } = table.getBoundingClientRect()
      return { x: left + width / 2, y: top + height / 2 }
    }, edge)
    await settled(page)
    await page.mouse.move(x, y)
    const at = () => page.evaluate(() => ({ table: document.querySelector('.lv__table').scrollTop, page: scrollY }))
    const before = await at()
    await page.mouse.wheel({ deltaY })
    await delay(300)
    await settled(page)
    const after = await at()
    return { table: Math.round(after.table - before.table), page: Math.round(after.page - before.page) }
  }
  const inside = await turn('start', 240)
  if (inside.table <= 0 || inside.page !== 0) problems.push(`a wheel over the table scrolls it by ${inside.table} px and the page by ${inside.page}`)
  const down = await turn('end', 240)
  if (down.page <= 0) problems.push(`at the table's end the wheel scrolls the page by ${down.page} px`)
  const up = await turn('start', -240)
  if (up.page >= 0) problems.push(`at the table's start the wheel scrolls the page by ${up.page} px`)
}

// A deep link on a phone: the floor view as it lands, then with text spacing,
// its controls and its text within the screen.
async function explorerStageNarrow(page, problems, explorer) {
  const dialog = titleOf(explorer.deepLink.floor)
  if (!(await dialogOpens(page, dialog, 10000))) {
    problems.push(`no dialog „${dialog}“ after hydration (open: ${await openNames(page)})`)
    return
  }
  // The stage's opening.
  await delay(1200)
  for (const problem of await page.evaluate(stagePastScreen)) problems.push(problem)
  for (const text of await page.evaluate(textPastScreen, '.ps')) problems.push(`in the floor view, ${text} runs past the screen's edge`)
  await page.addStyleTag({ content: TEXT_SPACING })
  await delay(300)
  for (const problem of await page.evaluate(stagePastScreen)) problems.push(`with text spacing, ${problem}`)
  for (const text of await page.evaluate(textPastScreen, '.ps')) problems.push(`in the floor view, with text spacing, ${text} runs past the screen's edge`)
}

// In the page: the row of Golden Residence's floor `floor` (its floorKey,
// „А-5“) in #etazhi, Продажби's floors or Home's, brought to the middle of
// the screen, and whether the pointer would land on it (`shows`, for
// within()).
function ledgerRow(floor) {
  const row = document.querySelector(`#etazhi a.flr[data-k="${floor}"]`)
  if (!row) return { shows: false, none: true }
  row.scrollIntoView({ block: 'center' })
  const { left, top, width, height } = row.getBoundingClientRect()
  const [x, y] = [left + width / 2, top + height / 2]
  const there = document.elementFromPoint(x, y)
  const shows = Boolean(there && row.contains(there))
  return { shows, x, y, there: there ? `<${there.tagName.toLowerCase()}${[...there.classList].map((name) => `.${name}`).join('')}>` : 'nothing' }
}

// In the page: the floor view's first apartment, its label, which names its
// unit panel, and its centre, once the pointer would land on it (`shows`, for
// within()): the view is there as the page arrives, and takes a click once
// it has (about 1.3 s after the row's click at 1440×900).
function floorViewUnit() {
  const row = document.querySelector('.ps tr.row')
  const label = row?.querySelector('.uid')?.textContent.replace(/\s+/g, ' ').trim()
  if (!label) return { shows: false }
  const { left, top, width, height } = row.getBoundingClientRect()
  const [x, y] = [left + width / 2, top + height / 2]
  const there = document.elementFromPoint(x, y)
  return { shows: Boolean(there && row.contains(there)), label, x, y }
}

// Продажби's floors and Home's (client feedback 2026-12): an apartment two
// clicks away. A real mouse follows Golden Residence's floor row (`ledger`'s
// floor: LEDGER's or HOME_FLOORS') to the floor's address, Продажби's on its
// block's page, Home's on Golden Residence's, which opens the floor view
// there; a click on the floor view's first apartment opens its unit panel,
// named by its label.
async function ledgerMouse(page, problems, ledger) {
  const { floor, opens } = ledger
  // The rows take their words with the data.
  await page.waitForFunction((key) => /^(\d+|няма) /.test(document.querySelector(`#etazhi a.flr[data-k="${key}"] .flr__words`)?.textContent ?? ''), { timeout: 15000 }, floor)
  await page.evaluate(ledgerRow, floor)
  await delay(800)
  // Home's intro, on the session's first load of Home, lies over the page
  // until its doors have parted (1.8 s): the row is pointed at once nothing
  // lies over it.
  const at = await within(page, 5000, ledgerRow, floor)
  if (!at.shows) {
    problems.push(`floor ${floor}'s row cannot be pointed at: ${at.none ? 'no row' : `its centre lands on ${at.there}`}`)
    return
  }
  await page.mouse.move(at.x, at.y, { steps: 4 })
  await page.mouse.click(at.x, at.y)
  try {
    await page.waitForFunction((address) => window.location.pathname + window.location.search === address, { timeout: 10000 }, opens)
  } catch {
    problems.push(`a click on floor ${floor}'s row does not land on ${opens} (at ${await page.evaluate(() => window.location.pathname + window.location.search)})`)
    return
  }
  if (!(await dialogOpens(page, titleOf(floor), 10000))) {
    problems.push(`a click on floor ${floor}'s row opens no floor view „${titleOf(floor)}“ on ${opens} (open: ${await openNames(page)})`)
    return
  }
  const unit = await within(page, 10000, floorViewUnit)
  if (!unit.shows) {
    problems.push(unit.label ? `the floor view „${titleOf(floor)}“ takes no click on ${unit.label} within 10 s` : `the floor view „${titleOf(floor)}“ lists no apartment`)
    return
  }
  await page.mouse.move(unit.x, unit.y, { steps: 4 })
  await page.mouse.click(unit.x, unit.y)
  if (!(await dialogOpens(page, unit.label, 10000))) problems.push(`a click on ${unit.label} in the floor view opens no dialog „${unit.label}“ (open: ${await openNames(page)})`)
}

// In the page: the name of the register's plate that has the focus, or null.
function focusedPlate() {
  const active = document.activeElement
  return active?.matches('.wk__ph') ? active.getAttribute('aria-label') : null
}

// In the page: the open book's counter, or null.
const bookCounter = () => document.querySelector('.bk .bk__n')?.textContent.replace(/\s+/g, ' ').trim() ?? null

// Обекти's book (M3/M4 §7.2): Tab from the top reaches the first work's
// cover; Enter opens its book, the dialog named after the work, at the
// cover's photo; once it has landed, → turns a page; Escape closes it, and
// the focus is back on the cover.
async function bookKeyboard(page, problems) {
  let plate = null
  for (let tab = 0; tab < MAX_TABS && !plate; tab += 1) {
    await page.keyboard.press('Tab')
    plate = await page.evaluate(focusedPlate)
  }
  if (plate !== BOOK.plate) {
    problems.push(`Tab from the top reaches ${plate ? `„${plate}“` : 'no plate'}, not „${BOOK.plate}“`)
    return
  }
  await page.keyboard.press('Enter')
  if (!(await dialogOpens(page, BOOK.name, 5000))) {
    problems.push(`Enter on the plate opens no dialog „${BOOK.name}“ (open: ${await openNames(page)})`)
    return
  }
  const opened = await page.evaluate(bookCounter)
  if (opened !== BOOK.counters[0]) problems.push(`the book opens at ${opened}, not at the plate's photo, ${BOOK.counters[0]}`)
  await delay(1200)
  await page.keyboard.press('ArrowRight')
  try {
    await page.waitForFunction((wanted) => document.querySelector('.bk .bk__n')?.textContent.replace(/\s+/g, ' ').trim() === wanted, { timeout: 3000 }, BOOK.counters[1])
  } catch {
    problems.push(`ArrowRight does not turn the book to ${BOOK.counters[1]} (it shows ${await page.evaluate(bookCounter)})`)
  }
  await page.keyboard.press('Escape')
  try {
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'), { timeout: 3000 })
  } catch {
    problems.push(`Escape leaves a dialog open: ${await openNames(page)}`)
    return
  }
  const back = await page.evaluate(focusedPlate)
  if (back !== BOOK.plate) problems.push(`after Escape the focus is on ${back ? `„${back}“` : await page.evaluate(() => document.activeElement?.tagName ?? 'nothing')}, not back on the plate`)
}

// A double click on the first work's cover opens its book at the cover's
// photo, and turns no page.
async function bookDoubleClick(page, problems) {
  const cover = `.wk__ph[aria-label="${BOOK.plate}"]`
  await page.evaluate((selector) => document.querySelector(selector).scrollIntoView({ block: 'center' }), cover)
  await settled(page)
  const { open } = await doubleClick(page, cover)
  const counter = await page.evaluate(bookCounter)
  if (open !== `„${BOOK.name}“` || counter !== BOOK.counters[0]) problems.push(`a double click on the cover opens ${open} at ${counter}, not „${BOOK.name}“ at ${BOOK.counters[0]}`)
}

// In the page: what of the header's bar is not on its one line.
function headerOffLine(tallest) {
  const bar = document.querySelector('.hdr__bar')
  const { left, right } = bar.getBoundingClientRect()
  const { paddingLeft, paddingRight } = getComputedStyle(bar)
  const off = []
  let end = left + Number.parseFloat(paddingLeft)
  for (const part of bar.querySelectorAll('.hdr__logo, .hdr__nav a, .hdr__right > *')) {
    if (!part.checkVisibility()) continue
    const box = part.getBoundingClientRect()
    const name = part.matches('.hdr__logo') ? 'the logo' : `„${part.textContent.trim()}“`
    if (box.left < end - 0.5) off.push(`${name} starts ${Math.round(end - box.left)} px before the end of what precedes it`)
    if (!part.matches('.hdr__logo') && box.height > tallest) off.push(`${name} is ${Math.round(box.height)} px tall`)
    end = box.right
  }
  const past = end - (right - Number.parseFloat(paddingRight))
  if (past > 0.5) off.push(`the last part ends ${Math.round(past)} px past the bar's padding`)
  return off
}

// The header, as it is and then with text spacing.
async function headerLine(page, problems) {
  for (const spacing of ['', ', with text spacing']) {
    if (spacing) await page.addStyleTag({ content: TEXT_SPACING })
    for (const width of HEADER_WIDTHS) {
      await page.setViewport({ ...page.viewport(), width })
      await delay(200)
      for (const problem of await page.evaluate(headerOffLine, HEADER_PART_PX)) problems.push(`at ${width} px${spacing}, ${problem}`)
    }
  }
}

// An opening on the first screen (OPENINGS, OPENING_SIZES), its live counts in
// and its entrance over; then, on a phone, with text spacing at 320 px. Each
// size loads the page anew: a phone's --screen-h does not follow a change of
// height alone (src/utils/screenHeight.js).
async function openingFits(page, problems, { whole, onPhone }) {
  const phone = page.viewport().isMobile
  const part = phone ? onPhone : whole
  for (const [width, height] of phone ? OPENING_SIZES.phones : OPENING_SIZES.sideBySide) {
    await page.setViewport({ ...page.viewport(), width, height })
    await page.reload({ waitUntil: 'load', timeout: 30000 })
    await page.waitForFunction(() => /\d/.test(document.querySelector('.half--gr .num .sr-only, .grhero__words')?.textContent ?? ''), { timeout: 10000 })
    await page.evaluate((selector) => Promise.all(document.querySelector(selector).getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => {}))), whole)
    const { bottom, screenH } = await page.evaluate((selector) => ({
      bottom: document.querySelector(selector).getBoundingClientRect().bottom,
      screenH: getComputedStyle(document.documentElement).getPropertyValue('--screen-h'),
    }), part)
    if (screenH !== `${height}px`) problems.push(`at ${width}×${height}, --screen-h is ${screenH}, so this is not the layout of that screen`)
    if (bottom > height + 0.5) problems.push(`at ${width}×${height}, ${part} ends at ${Math.round(bottom)} px, below the first screen`)
  }
  if (!phone) return
  await page.setViewport(NARROW.viewport)
  await page.addStyleTag({ content: TEXT_SPACING })
  await delay(300)
  for (const text of await page.evaluate(textPastScreen, whole)) problems.push(`with text spacing, ${text} runs past the screen's edge`)
}

// What Home's opening side by side (homeOpening) gets wrong, `at` a screen:
// a half's words or action out of the opening, or past the seam into the
// other half, where the opening and the half's clip cut them; its words over
// each other or under its action; its place (placeProblems). As the site
// sets its text (not `spaced`), also: an opening that does not end at the
// first screen's foot, and an action on more than one line.
function openingWordsProblems(at, { hero, seam, gr, mn, screenH, screenVar }, spaced) {
  const missing = Object.entries({ opening: hero, seam, 'Golden Residence half': gr, 'Многофамилна half': mn })
    .filter(([, found]) => !found)
    .map(([name]) => name)
  if (missing.length > 0) return [`${at}: no ${missing.join(', ')} in the page`]
  const meet = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5
  const line = (seam.left + seam.right) / 2
  const problems = []
  for (const [name, half, left, right, edges] of [
    ['Golden Residence', gr, hero.left, line, ['the opening’s left edge', 'the seam']],
    ['Многофамилна', mn, line, hero.right, ['the seam', 'the opening’s right edge']],
  ]) {
    const text = [...half.name, ...half.count]
    if (!half.action || half.name.length === 0 || half.count.length === 0) {
      problems.push(`${at}: the ${name} half has no ${half.action ? 'words' : 'action'}`)
      continue
    }
    const parts = [...text, half.action]
    const before = left - Math.min(...parts.map((part) => part.left))
    const past = Math.max(...parts.map((part) => part.right)) - right
    if (before > 0.5) problems.push(`${at}: the ${name} half's words run ${before.toFixed(1)} px past ${edges[0]}`)
    if (past > 0.5) problems.push(`${at}: the ${name} half's words run ${past.toFixed(1)} px past ${edges[1]}`)
    if (parts.some((part) => part.top < hero.top - 0.5 || part.bottom > hero.bottom + 0.5)) problems.push(`${at}: the ${name} half's words run out of the opening's height`)
    if (half.count.some((count) => half.name.some((part) => meet(part, count)))) problems.push(`${at}: the ${name} half's name and count lie over each other`)
    if (text.some((part) => meet(part, half.action))) problems.push(`${at}: the ${name} half's words lie under its action`)
    problems.push(...placeProblems(at, name, half.place, spaced))
    if (!spaced && half.actionLines !== 1) problems.push(`${at}: the ${name} half's action takes ${half.actionLines} lines`)
  }
  if (!spaced && (Math.abs(hero.bottom - screenH) > 1 || screenVar !== `${screenH}px`)) {
    problems.push(`${at}: the opening ends at ${Math.round(hero.bottom)}, not at the first screen's foot (${screenH}, --screen-h ${screenVar})`)
  }
  return problems
}

// Home's opening side by side (OPENING_WORDS): at each size, the page loaded
// anew, its live count in; as the site sets its text, then with
// TEXT_SPACING; at rest, then with each half pointed at, once the seam has
// moved (openingWordsProblems). The opening is one screen tall, whatever its
// words, so it is they that must fit it.
async function openingWords(page, problems) {
  for (const [width, height] of OPENING_WORDS.sizes) {
    await page.setViewport({ ...page.viewport(), width, height })
    await page.reload({ waitUntil: 'load', timeout: 30000 })
    await page.waitForFunction(() => /\d/.test(document.querySelector('.half--gr .num .sr-only')?.textContent ?? ''), { timeout: 10000 })
    for (const spaced of [false, true]) {
      if (spaced) await page.addStyleTag({ content: TEXT_SPACING })
      for (const [pointer, share, seam] of OPENING_WORDS.pointer) {
        const at = `${width}×${height}${spaced ? ' with text spacing' : ''}, ${pointer}`
        const opening = await page.evaluate(() => {
          const { left, top, width: wide, height: tall } = document.querySelector('.hero').getBoundingClientRect()
          return { left, top, wide, tall }
        })
        if (share === null) await page.mouse.move(1, 1, { steps: 4 })
        else await page.mouse.move(opening.left + opening.wide * share, opening.top + opening.tall * 0.4, { steps: 4 })
        try {
          await page.waitForFunction((s) => Math.abs(parseFloat(getComputedStyle(document.querySelector('.hero')).getPropertyValue('--s')) - s) < 0.001, { timeout: 3000 }, seam)
        } catch {
          const now = await page.evaluate(() => getComputedStyle(document.querySelector('.hero')).getPropertyValue('--s'))
          problems.push(`${at}: the seam stands at ${now}, not ${seam}`)
          continue
        }
        problems.push(...openingWordsProblems(at, await page.evaluate(homeOpening), spaced))
      }
    }
  }
}

const EXPLORER_STEPS = [
  { name: 'desktop mouse', size: VIEWPORTS[0], explorer: EXPLORER, path: EXPLORER.path, run: pickerMouse },
  { name: 'keyboard', size: VIEWPORTS[0], explorer: EXPLORER, path: EXPLORER.path, run: pickerKeyboard },
  { name: 'double clicks', size: VIEWPORTS[0], explorer: EXPLORER, path: EXPLORER.path, run: pickerDoubleClicks },
  { name: 'phone', size: VIEWPORTS[1], explorer: EXPLORER, path: EXPLORER.path, run: pickerPhone },
  { name: 'first row on a phone', size: IPHONE, explorer: EXPLORER, path: `${EXPLORER.path}#explorer`, run: pickerFirstRow },
  { name: 'laptops', size: VIEWPORTS[0], explorer: EXPLORER, path: EXPLORER.path, run: pickerLaptops },
  { name: 'deep link', size: VIEWPORTS[0], explorer: EXPLORER, path: EXPLORER.deepLink.path, run: explorerDeepLink },
  { name: 'text spacing', size: NARROW, explorer: EXPLORER, path: EXPLORER.path, run: explorerSpaced },
  { name: 'floor rows, with and without text spacing', size: NARROW, explorer: EXPLORER, path: EXPLORER.path, run: pickerRows },
  { name: 'list, with and without text spacing', size: NARROW, explorer: EXPLORER, path: `${EXPLORER.path}?view=list`, run: listFits },
  { name: 'list, wheel', size: VIEWPORTS[0], explorer: EXPLORER, path: `${EXPLORER.path}?view=list`, run: listWheel },
  { name: 'deep link on a phone, with and without text spacing', size: NARROW, explorer: EXPLORER, path: EXPLORER.deepLink.path, run: explorerStageNarrow },
  { name: 'deep link on a phone, with and without text spacing', size: VIEWPORTS[1], explorer: EXPLORER, path: EXPLORER.deepLink.path, run: explorerStageNarrow },
  { name: 'desktop mouse', size: VIEWPORTS[0], explorer: MN_EXPLORER, path: MN_EXPLORER.path, run: explorerMouse },
  { name: 'keyboard', size: VIEWPORTS[0], explorer: MN_EXPLORER, path: MN_EXPLORER.path, run: explorerKeyboard },
  { name: 'phone', size: VIEWPORTS[1], explorer: MN_EXPLORER, path: MN_EXPLORER.path, run: explorerPhone },
  { name: 'deep link', size: VIEWPORTS[0], explorer: MN_EXPLORER, path: MN_EXPLORER.deepLink.path, run: explorerDeepLink },
  { name: 'text spacing', size: NARROW, explorer: MN_EXPLORER, path: MN_EXPLORER.path, run: explorerSpaced },
  { name: 'deep link on a phone, with and without text spacing', size: NARROW, explorer: MN_EXPLORER, path: MN_EXPLORER.deepLink.path, run: explorerStageNarrow },
  { name: 'deep link on a phone, with and without text spacing', size: VIEWPORTS[1], explorer: MN_EXPLORER, path: MN_EXPLORER.deepLink.path, run: explorerStageNarrow },
  { name: 'list, with and without text spacing', size: NARROW, explorer: MN_EXPLORER, path: `${MN_EXPLORER.path}?view=list`, run: listFits },
  { name: 'list landing in its room', size: NARROW, explorer: MN_EXPLORER, path: MN_EXPLORER.path, run: listLands },
  { name: 'text spacing', size: NARROW, explorer: MN_EXPLORER, path: MN_EXPLORER.blockPath, run: explorerSpaced },
  { name: 'floors of Продажби, mouse', size: VIEWPORTS[0], explorer: LEDGER, path: LEDGER.path, run: ledgerMouse },
  { name: 'Home’s floors of Golden Residence, mouse', size: VIEWPORTS[0], explorer: HOME_FLOORS, path: HOME_FLOORS.path, run: ledgerMouse },
  { name: 'works book, keyboard', size: VIEWPORTS[0], explorer: null, path: BOOK.path, run: bookKeyboard },
  { name: 'works book, double click', size: VIEWPORTS[0], explorer: null, path: BOOK.path, run: bookDoubleClick },
  { name: 'header, with and without text spacing', size: VIEWPORTS[0], explorer: null, path: '/', run: headerLine },
  { name: 'opening on the first screen', size: VIEWPORTS[0], explorer: OPENINGS.gr, path: OPENINGS.gr.path, run: openingFits },
  ...Object.values(OPENINGS).map((opening) => (
    { name: 'opening on the first screen, with text spacing too', size: IPHONE, explorer: opening, path: opening.path, run: openingFits }
  )),
  { name: 'opening’s words within it and their side of the seam, at rest and pointed at, with and without text spacing', size: VIEWPORTS[0], explorer: null, path: OPENING_WORDS.path, run: openingWords },
]

// One step of the explorer's, in a fresh profile: its problems.
async function explorerStep(browser, userAgents, { size, explorer, path: pathname, run }) {
  const problems = []
  const context = await browser.createBrowserContext()
  try {
    const page = await explorerPage(context, userAgents, size, problems, pathname)
    await run(page, problems, explorer)
  } catch (error) {
    problems.push(`the step stopped: ${error.message.split('\n')[0]}`)
  } finally {
    await context.close()
  }
  return problems
}

const COLUMNS = [44, 11, 42, 10, 10]
const row = (cells) => `  ${cells.map((cell, i) => String(cell).padEnd(COLUMNS[i])).join(' ').trimEnd()}`
const clip = (value, width) => (value.length > width ? `${value.slice(0, width - 1)}…` : value)

async function main() {
  const malformed = ONLY.filter((only) => !only.startsWith('/'))
  if (malformed.length > 0) {
    console.error(`smoke: paths must start with /, got ${malformed.join(', ')} (Git Bash rewrites /paths unless MSYS_NO_PATHCONV=1)`)
    return 1
  }
  if (!fs.existsSync(path.join(BUILD_DIR, 'index.html'))) {
    console.error('smoke: build/client/ not found. Run `npm run build` first.')
    return 1
  }
  fs.mkdirSync(SHOTS, { recursive: true })

  const server = createStaticServer()
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject)
      server.listen(DEFAULT_PORT, '127.0.0.1', resolve)
    })
  } catch (error) {
    console.error(`smoke: cannot serve on port ${DEFAULT_PORT}: ${error.code === 'EADDRINUSE' ? 'it is in use (a static server left running?)' : error.message}`)
    return 1
  }

  let browser
  const started = Date.now()
  const failures = []
  // Every visit's availability must end on live rows, which the local API
  // serves; without them the visits cannot be held to that.
  const apiProblem = await availabilityProblem()
  if (apiProblem) failures.push(`${AVAILABILITY} on the local server does not answer with Golden Residence's live rows: ${apiProblem}`)
  try {
    browser = await puppeteer.launch({
      executablePath: chromePath(),
      headless: true,
      // With motion, whatever the machine's own setting (a Mac's „Reduce
      // motion“ reaches a headless Chrome); a step without it says so.
      args: ['--no-first-run', '--no-default-browser-check', '--force-prefers-no-reduced-motion'],
    })
    const version = (await browser.version()).split('/')[1]
    const userAgents = {
      desktop: (await browser.userAgent()).replace('HeadlessChrome', 'Chrome'),
      mobile: `Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version.split('.')[0]}.0.0.0 Mobile Safari/537.36`,
    }
    console.log(`smoke: build/client on ${ORIGIN}, Chrome ${version}, ${RUN.length} URLs at ${VIEWPORTS.map(({ label }) => label).join(' and ')}`)
    console.log(`smoke: screenshots in ${SHOTS}`)
    console.log(row(['path', 'status', 'H1 with JS off', ...VIEWPORTS.map(({ label }) => label)]))

    // A path's visits at both sizes and its load without JS run side by side:
    // each spends most of its time waiting.
    for (const entry of RUN) {
      // Numbered as in VISITS, so a run of a few paths names them as a full run does.
      const number = String(VISITS.indexOf(entry) + 1).padStart(2, '0')
      const [results, heading] = await Promise.all([
        Promise.all(VIEWPORTS.map((size) =>
          visit(browser, userAgents, entry, size, path.join(SHOTS, `${number}-${slugOf(entry.path)}-${size.slug}.png`), { liveData: !apiProblem }))),
        headingWithoutJs(browser, entry.path),
      ])
      results.forEach(({ problems }, i) => {
        for (const problem of problems) failures.push(`${entry.path} at ${VIEWPORTS[i].label}: ${problem}`)
      })
      for (const problem of heading.problems) failures.push(`${entry.path}: ${problem}`)
      const cells = results.map(({ problems }) => (problems.length === 0 ? 'ok' : `FAIL (${problems.length})`))
      console.log(row([clip(entry.path, COLUMNS[0]), results[0].statuses, heading.cell, ...cells]))
    }

    if (RUN_SCROLL_LOCK) {
      const label = `scroll lock: ${SCROLL_LOCK.path} at ${VIEWPORTS[1].label}, reduced motion, menu at y=${SCROLL_LOCK.y}`
      const problems = await scrollLock(browser, userAgents)
      for (const problem of problems) failures.push(`${label}: ${problem}`)
      console.log(`  ${label}: ${problems.length === 0 ? 'ok' : `FAIL (${problems.length})`}`)
    }

    if (RUN_FOCUS_RING) {
      for (const page of FOCUS_RING) {
        const label = `focus ring: ${page.path} at ${VIEWPORTS[0].label}, Tab to ${page.stops.map(({ text }) => `„${text}“`).join(', then ')}`
        const problems = await focusRingOn(browser, userAgents, page)
        for (const problem of problems) failures.push(`${label}: ${problem}`)
        console.log(`  ${label}: ${problems.length === 0 ? 'ok' : `FAIL (${problems.length})`}`)
      }
    }

    if (RUN_PHONE_HERO) {
      const label = `phone opening: ${PHONE_HERO.path} at ${PHONE_HERO.sizes.map(({ width, height }) => `${width}×${height}`).join(', ')}, two equal halves filling the screen under the header, their words at their foot, „Вижте“ at the right; with text spacing, every part clear and whole, the page and the header within the screen`
      const problems = await phoneHero(browser, userAgents)
      for (const problem of problems) failures.push(`${label}: ${problem}`)
      console.log(`  ${label}: ${problems.length === 0 ? 'ok' : `FAIL (${problems.length})`}`)
    }

    if (RUN_STILL_OPENING) {
      const [from, to] = STILL_OPENING.widths
      const label = `still opening: ${STILL_OPENING.path} from ${from} to ${to} px wide, ${STILL_OPENING.height} px tall, reduced motion, before and after the availability API answers, nothing in the opening moved`
      const problems = await stillOpening(browser, userAgents)
      for (const problem of problems) failures.push(`${label}: ${problem}`)
      console.log(`  ${label}: ${problems.length === 0 ? 'ok' : `FAIL (${problems.length})`}`)
    }

    if (RUN_EXPLORER) {
      for (const step of EXPLORER_STEPS) {
        const label = `explorer, ${step.name}: ${step.path} at ${step.size.label}`
        const problems = await explorerStep(browser, userAgents, step)
        for (const problem of problems) failures.push(`${label}: ${problem}`)
        console.log(`  ${label}: ${problems.length === 0 ? 'ok' : `FAIL (${problems.length})`}`)
      }
    }
  } finally {
    await browser?.close()
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
  }

  const seconds = Math.round((Date.now() - started) / 1000)
  if (failures.length > 0) {
    console.error(`smoke: FAILED, ${failures.length} problems (${seconds} s):`)
    for (const failure of failures) console.error(`  ${failure}`)
    return 1
  }
  const checks = [RUN_SCROLL_LOCK && 'the scroll lock', RUN_FOCUS_RING && 'the focus ring', RUN_PHONE_HERO && 'the phone opening', RUN_STILL_OPENING && 'the still opening', RUN_EXPLORER && 'the explorer'].filter(Boolean)
  console.log(`smoke: PASS, ${RUN.length} URLs at ${VIEWPORTS.length} sizes${checks.map((check) => ` and ${check}`).join('')} (${seconds} s)`)
  return 0
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error('smoke: crashed:', error)
    process.exit(1)
  },
)
