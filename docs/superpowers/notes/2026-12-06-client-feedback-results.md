# Client feedback 2026-12: results

## Task 1 baselines

Measured on `feat/client-feedback` before any theme change (code at 30485a3; only docs commits came after).

### Build and budgets

`npm run build && npm run check:dist`: OK. First-load JS per route, gzip (cap 163,840 B; `/` capped at 158,566 B, `/projects/golden-residence` at 162,528 B):

| Route | Scripts | Bytes | Room |
| --- | --- | --- | --- |
| `/` | 8 | 153,702 | 10,138 (4,864 under its cap) |
| `/404` | 7 | 136,598 | 27,242 |
| `/about` | 7 | 152,674 | 11,166 |
| `/blog` | 8 | 151,124 | 12,716 |
| `/contact` | 9 | 155,835 | 8,005 |
| `/eu-proekt` | 5 | 136,631 | 27,209 |
| `/projects` | 10 | 153,354 | 10,486 |
| `/projects/golden-residence` | 11 | 158,060 | 5,780 (4,468 under its cap) |
| `/projects/golden-residence/block-a` | 11 | 151,904 | 11,936 |
| `/projects/golden-residence/block-b` | 11 | 151,904 | 11,936 |
| `/projects/mnogofamilna-sgrada` | 13 | 158,059 | 5,781 |
| `/projects/mnogofamilna-sgrada/block-a` | 13 | 158,007 | 5,833 |
| `/projects/mnogofamilna-sgrada/block-b` | 13 | 158,007 | 5,833 |

Motion chunk 52.5 KiB gzip (budget 60.0), Flip chunk 9.2 KiB (budget 10.0).

### LCP (`npm run perf`, Lighthouse 13.6.0, mobile, median of 3 runs)

| Route | LCP | CLS | TBT | Performance |
| --- | --- | --- | --- | --- |
| `/` | 2.27 s | 0.000 | 0 ms | 98 |
| `/projects` | 2.27 s | 0.000 | 0 ms | 99 |
| `/about` | 2.31 s | 0.000 | 0 ms | 98 |
| `/contact` | 0.92 s | 0.000 | 0 ms | 100 |
| `/projects/golden-residence` | 0.92 s | 0.000 | 0 ms | 100 |
| `/projects/golden-residence/block-a` | 0.91 s | 0.000 | 0 ms | 100 |
| `/projects/mnogofamilna-sgrada` | 2.42 s | 0.000 | 0 ms | 98 |
| `/projects/mnogofamilna-sgrada/block-a` | 2.42 s | 0.000 | 0 ms | 98 |

A first perf pass overlapped a vitest run and read slower on a few routes; these are the clean second pass.

### Tests

`npx vitest run --maxWorkers=2` at 30485a3: 206 files, 2175 tests passed.

## Task 2: dark sections in light mode

First run of `node scripts/sweep/lightness.mjs` (light theme, 390 and 1440, the 13 routes plus the two block-a floor/unit views): 154 boxes measured, 24 under L* 55 and not exempt. Each box is shot only once its images (HTML and SVG, the floor plans' drawings included) have loaded and two consecutive readings agree within 0.3 L*. This is the work list for Tasks 9 to 18. `header.hdr` is measured over whatever sits under it (the fixed header is transparent over the hero). On the two dialog routes only the topmost open dialog is measured (`.ps` for `?floor=5`, `.up` for `&unit=`), as the screen shows it; their sections are measured on the plain route.

```
/ 390 header.hdr L* 12.3
/ 390 section#proekti.hero L* 20.6
/ 390 section#uslugi.sec L* 42.9
/ 1440 header.hdr L* 9.9
/ 1440 section#proekti.hero L* 8.9
/ 1440 section#uslugi.sec L* 47.6
/about 390 header.hdr L* 22.1
/about 390 section#top.wl L* 9.2
/about 1440 header.hdr L* 19.4
/about 1440 section#top.wl L* 4.3
/projects 390 header.hdr L* 12.2
/projects 390 section#top.gw L* 16.4
/projects 1440 header.hdr L* 10.3
/projects 1440 section#top.gw L* 13.9
/projects/golden-residence 390 header.hdr L* 12.2
/projects/golden-residence 390 section#top.grhero L* 27.9
/projects/golden-residence 1440 header.hdr L* 10.1
/projects/golden-residence 1440 section#top.grhero L* 23.0
/projects/mnogofamilna-sgrada 390 section#explorer.mnx L* 14.9
/projects/mnogofamilna-sgrada 1440 section#explorer.mnx L* 12.2
/projects/golden-residence/block-a?floor=5 390 div.ps L* 20.6
/projects/golden-residence/block-a?floor=5 1440 div.ps L* 19.5
/projects/golden-residence/block-a?floor=5&unit=А%20502 390 div.up L* 14.4
/projects/golden-residence/block-a?floor=5&unit=А%20502 1440 div.up L* 12.4
```

## Task 5: the sixteen sheets

`public/img/gr-sheet-a1` … `gr-sheet-b8`, each served at its crop's own size, WebP and AVIF at quality 90.

**`digitPx`: block А 9, block Б 11** (А5's and Б5's pixels). These are the pixel rows a room-area digit fills completely, read on enlarged 1:1 crops of eight labels per sheet. Edge to edge, with the half-covered outer rows, the digits measure 10.0 and 11.8 px (medians), so 12 px by `digitPx` is never less than 12 on screen.

| Sheet | Source | Crop at | Width × height | WebP | AVIF |
| --- | --- | --- | --- | --- | --- |
| А1 | 2458 × 1738 | 225, 65 | 1757 × 1653 | 244 KB | 209 KB |
| А2 | 2028 × 1428 | 184, 51 | 1452 × 1365 | 142 KB | 169 KB |
| А3 | 2026 × 1432 | 182, 50 | 1453 × 1367 | 139 KB | 168 KB |
| А4 | 2026 × 1432 | 184, 52 | 1452 × 1366 | 139 KB | 168 KB |
| А5 | 2026 × 1428 | 182, 51 | 1452 × 1366 | 143 KB | 170 KB |
| А6 | 2026 × 1432 | 184, 52 | 1452 × 1366 | 140 KB | 170 KB |
| А7 | 2028 × 1430 | 184, 51 | 1452 × 1365 | 142 KB | 170 KB |
| А8 | 2028 × 1430 | 184, 51 | 1452 × 1365 | 142 KB | 170 KB |
| Б1 | 2446 × 1730 | 206, 59 | 1757 × 1653 | 250 KB | 207 KB |
| Б2 | 2456 × 1734 | 212, 62 | 1758 × 1654 | 174 KB | 160 KB |
| Б3 | 2452 × 1732 | 210, 63 | 1758 × 1653 | 175 KB | 159 KB |
| Б4 | 2452 × 1734 | 210, 63 | 1758 × 1653 | 175 KB | 159 KB |
| Б5 | 2452 × 1732 | 210, 61 | 1758 × 1653 | 178 KB | 160 KB |
| Б6 | 2452 × 1736 | 210, 63 | 1758 × 1653 | 178 KB | 161 KB |
| Б7 | 2452 × 1734 | 210, 63 | 1758 × 1653 | 176 KB | 160 KB |
| Б8 | 2450 × 1734 | 208, 62 | 1758 × 1654 | 175 KB | 161 KB |

- **The rectangles**, on the 1200-wide grid of the 5th floor's sheet: А 108–968 × 30–839, Б 103–963 × 30–839. The foot is set by floor 1, whose lower dimension lines end at 829, below its terraces; the 5th floor's end at 774. The sheets have no axis bubbles. The podium's thin contour runs on into the neighbouring block, so each crop cuts it on that side.
- **Block А's print on floors 2–8 is soft in the drawing itself.** Those seven PNGs hold less detail than А1 and block Б: at the apartment view's zoom „30.4“, „13.8“ and „14.2“ can be misread, where block Б's read at once (`scripts/.preview/plans/print-a502-b502-a510.png`: А502, Б502, А510). No encoding fixes it, and no size check can catch it: `digitPx` measures how tall the digits are, not how clear. The fix is a new export of А2–А8 like А1's, or the architect's PDFs (spec Q3).
- **Lossless WebP** would be smaller than quality 90, and exact, for the nine crisp sheets: А1 and Б1 177 KB, Б2–Б8 147–152 KB. For А2–А8 it is about three times larger (422–438 KB). The pipeline has no lossless option.

## Task 6: outlines and badges

`node scripts/plans/outlines.mjs` puts the 192 apartments on their floors' sheets (`src/data/maps/golden-residence.sheets.json`; А-5 also alone, in `golden-residence.a5.json`) and Многофамилна's eight on its drawing (`mnogofamilna.floors.json`). A block is traced once, on its 5th floor. How far each edge was from the middle of its wall, in the whole sheet's pixels, before it was moved there (every edge is in `scripts/.preview/plans/snap-report.txt`):

```
А-1: 54 edges, median 0.0 px, max applied 0.5 px, 0 no wall, 0 flagged; by hand, at most 0.0 px off
А-2: 90 edges, median 0.1 px, max applied 1.0 px, 27 no wall, 0 flagged
А-3: 90 edges, median 0.1 px, max applied 0.9 px, 27 no wall, 0 flagged
А-4: 90 edges, median 0.3 px, max applied 1.3 px, 27 no wall, 0 flagged
А-5: 90 edges, median 0.0 px, max applied 1.0 px, 27 no wall, 0 flagged
А-6: 90 edges, median 0.3 px, max applied 1.3 px, 27 no wall, 0 flagged
А-7: 90 edges, median 0.1 px, max applied 1.0 px, 27 no wall, 0 flagged
А-8: 90 edges, median 0.1 px, max applied 1.0 px, 27 no wall, 0 flagged
Б-1: 54 edges, median 0.0 px, max applied 0.5 px, 0 no wall, 0 flagged; by hand, at most 0.0 px off
Б-2: 90 edges, median 0.8 px, max applied 2.3 px, 27 no wall, 0 flagged
Б-3: 90 edges, median 0.0 px, max applied 1.5 px, 27 no wall, 0 flagged
Б-4: 90 edges, median 0.0 px, max applied 1.5 px, 27 no wall, 0 flagged
Б-5: 90 edges, median 0.0 px, max applied 0.5 px, 27 no wall, 0 flagged
Б-6: 90 edges, median 0.0 px, max applied 0.5 px, 27 no wall, 0 flagged
Б-7: 90 edges, median 0.0 px, max applied 0.5 px, 27 no wall, 0 flagged
Б-8: 90 edges, median 0.7 px, max applied 1.3 px, 27 no wall, 0 flagged
mn: 52 edges, median 0.3 px, max applied 0.6 px, 1 no wall, 0 flagged
```

- **Terraces.** On floors 2–8 an outline takes in the terraces that share its apartment's tint and have an area printed: one of 3.9 m² for 03–05 and 07–10, two for 06, one of 2.6 m² for 01, 02 and 11, and none for 12. A parapet is no wall, so these are the edges with „no wall“: they are carried over, not moved. Each is within 0.4 px of its parapet on А2–А8 and 0.9 px on Б2–Б8, its lines compared with the 5th floor's. Многофамилна's one such edge is a 17 px stub of wall by А5's terrace.
- **Floor 1 has its own outlines** (`overrides.json`, traced on А1 and Б1), and they have no terraces: the user said at Gate A (2026-12-07) that its apartments have none. Each ends at the middle of its façade wall, and a test keeps it there. Both sheets still print terraces on the paving outside: 5.1 m² each for 03–10 (two for 06), 5 m² for 01 and 9.8 m² for 02.
- **KSM's list seems to count floor 1's terraces:** a question for KSM. In the saved copy of the list (`scripts/smoke/fixtures/sheets/`), floor 1's built areas differ from floor 5's only for 101 (3.08 m² more), 102 (8.99 more) and 111 (3.66 less). Those are the three whose printed terraces differ: 5 m², 9.8 m² and none, against 2.6 m² each on floor 5. 103–110 are listed like the apartments above them, which do have terraces. Measured on А1 and Б1, walls included, 101–110 come out 2.6–13.2 m² under their listed areas. The measure is rough: 111 and 112, with no terrace printed, come out 0.4 m² under and 1.2 m² over.
- **Against the architect's tints,** on all sixteen sheets: every outline holds one tint, its apartment's own, and the only tint left outside is that of floor 1's printed terraces.
- **Badges.** Each of the 192 covers the whole of its own printed number, and no other's, measured on every sheet at the floor's opening size. 02's and 03's numbers are printed one under the other, so their badges are the closest two, 1.7 px apart on screen or more; a test keeps all of them clear. They are at [629, 489.5] and [625, 438] on А5, and [1424, 592.5] and [1434, 531] on Б5. At the mockup's anchors ([625, 522] and [625, 462]) 03's hid both numbers and most of 02's door.
- **Print.** At a floor's opening size no badge, and no outline, covers a room's area or another badge. With an apartment opened as Task 8 frames it, its digits are at least 14.4 px, for all 192.

Corrections to the spec (§5.6.2):

- **А510's badge is at [1372, 902], not [1352, 878].** The sheet shows the spec's spot on А511's kitchen counter: the corridor starts at y 895, and „А 510“ is printed at about (1361, 918). Centred on the label, the badge would lie over А509's; here it clears А509's and still covers the whole label. Б510's is at [528, 1092].
- **The landing's А1 fit is not 1% short.** Against the walls it is a median 0.4 px off and at most 2.0 (Б1's 0.5 and 1.5). The fits found (`fits.json`) bring the medians to 0.3 and 0.0.
- **Многофамилна's outlines are traced again,** not only given badges. The old ones cut through bedrooms, left out every terrace and took in some of the common corridor. Today's Многофамилна pages draw the new ones too.

## Task 7: plans per floor

- **Plans.** Every floor has its own plan (`plansOf(project)['А-5']`). Golden Residence's floors each draw their own architect's sheet; Многофамилна's А-2…А-9 draw the typical drawing (1748 px WebP), Б-2…Б-9 the line art, and the attic (А-10, Б-10) has no drawing and no outlines.
- **First-load room** (`npm run check:dist`, B): `/` 10,141 (4,867 under its cap); `/projects/golden-residence` 5,780 (4,468 under its cap); Многофамилна's main page 5,134 and its block pages 5,066; `/404` 27,217. The sheets' data is in the `gr.plans` chunk alone.
- **/404's LCP.** With the 1452 px sheet itself as the 404's first picture (174 KB), the LCP was 2.71 s in three runs: over the 2.50 s limit. The 404 draws it as a decoration at .4, so it now has a picture of its own, `lost-plan` (group `lost`, the same crop as `gr-sheet-a5`, default quality), at 760 and 1452 px, with `sizes` for its real width.
  - After: `MSYS_NO_PATHCONV=1 npm run perf -- /404`: LCP 1.97 s, 1.97 s, 1.96 s, median **1.97 s** (before LCP 251.5 KiB, performance 99).
  - LCP element: `img.lost__drawing` (`figure.lost__plan > div.lost__draw > picture > img`).
  - Files: a phone (Lighthouse's mobile run) loads `lost-plan-760.avif`, 35,121 B; a desktop at 1440 px too (the drawing is 605 px wide), 35,121 B AVIF (43,832 B WebP). The 1452 px rung (64,655 B AVIF, 87,360 B WebP) is for a screen that needs twice the pixels, a 390 px phone at 3x included.
  - Checked in 1440 px and 390 px screenshots: the outlines sit on the walls.

## Task 9: the floor view

- **The yellow outline (§5.7) needs no halo.** Checked on А-5 (506 and 512 reserved) at 1440 × 900, fitted, one press of „+“ in and at the closest, and on a 390 px phone, pinched: the 3 px amber line reads against the pastel rooms, the grey walls and the paper.
- **Digits.** On the fitted А-5 at 1440 × 900 a room's digits are 5.2 px tall; one press of „+“ makes them 7.9, two 11.8, three 17.7. The line under the table says to press „+“.
- **Lightness** (`lightness.mjs`, light theme, 390 and 1440): Golden Residence А-5 84.7 and 89.2 (20.6 and 19.5 before), Многофамилна Б-5 84.9 and 92.3, its attic 87.2 and 93.9.
- **Многофамилна Б-5's line art zooms as smoothly as the rest** with Chrome's CPU throttled 4×: a press of „+“ shows within 8–28 ms. Its SVG filter costs one GPU task of 7.9 ms, against 0.8–1.5 ms on the plans without one. CPU throttling does not slow the GPU, so a weak one is untested.
- **Room for the table.** The side is 500 px wide: the four columns at 16.5 px need 439 px, its padding 40 px and a Windows scrollbar 15–17 px. Puppeteer hides scrollbars unless `ignoreDefaultArgs: ['--hide-scrollbars']` is set, and with them hidden a side of 480 px looked right.
- **The badges' digits are never under 14 px, and in the corridor the badges cover the printed numbers at every zoom.** (Under .78 of the opening scale they are in the apartments, and the printed numbers show, under 4.5 px tall.) They have two places in the corridor: `badge` as a floor opens and `zoomed`, over the printed number, from 1.5 times that scale, where they start to grow with the plan. Why they move, and why 1.5:
  - The numbers are not printed in the middle of where the badges open: 510's is up to 25 sheet px off. With fixed badges, 502, 503 and 510 show from 1.1 times the opening scale on all 16 sheets. At the closest zoom all 12 do, even if the badges grow from 2.7.
  - 502's and 503's are printed one under the other, 14 to 17 sheet px apart. From 1.9, two full-size badges that cover them touch.
  - Spare at 1.5: 8.8 px or more at the sides. To the nearest edge it is 6.9 px or more, but 0.4 px for 502 and 503, whose badges are 1.2 px apart.
- **A plain wheel scrolls where the view scrolls.** In windows up to 900 px wide the floor view scrolls as one, so there a plain wheel over the sheet scrolls it, and Ctrl + wheel zooms. `usePlanZoom` looks for a scrolling ancestor of the plan, so the apartment view gets the same. Chrome sends a trackpad's pinch as Ctrl + wheel: a pinch to twice the size now zooms the plan 2.00 times, against 1.17 before.
- **In windows over 900 px wide and at most 700 px high the zoom is a column beside the sheet,** 68 px wide. The row covers parts of apartments in windows up to 690 px high.
- **The attic's table keeps its four columns over 900 px** by a container query on `.ps__side`, nested in the media query for the two-line rows. A container query alone (480 px) gave windows of 511 to 560 px four columns too. With a reader's text spacing those ran 33 px past a 520 px window.
- **First-load room** (`npm run check:dist`, B): `/` 10,103 (4,829 under its cap); `/projects/golden-residence` 5,616 (4,304 under its cap); Многофамилна's main page 4,909 and its block pages 5,085.

## Task 10: the apartment view

- **Digits.** How tall the areas printed in the rooms are, in CSS px, as the view opens and after one press of „+“:

  | Window | А 502 | А 510 |
  |---|---|---|
  | 1440 × 900 | 18.0, the closest (no „+“) | 14.5, then 18.0 |
  | 1366 × 641 | 12.8, then 18.0 | 9.7, then 14.6 |
  | 390 × 844 | 12.3, then 18.0 | 10.8, then 16.2 |
  | 390 × 664 (an iPhone with Safari's bars) | 9.9, then 14.9 | 7.5, then 12.0 |

- **The plan has 812 × 812 px at 1440 × 900** (776 × 812 needed), from a click and from a link. The EU row has no height today (`--eu-h: 0px`). If it came back with 36 px, a link would give the plan 812 × 776, and А 510's digits 13.8 px.
- **Lightness** (`lightness.mjs`, light theme, А 502 at 390 and 1440): 84.3 and 87.4 (14.4 and 12.4 before).
- **Многофамилна's apartments with a plan of their own (17) open on it,** in both blocks; „План на етажа“ is one press away. It zooms as the sheets do. Its digits (`digitPx` in `mn.plans.js`) are the pixel rows a digit fills completely in the 1000 px WebP, as on Golden Residence's sheets: 11 or 12 on nine drawings, А-106, Б-106, Б-107, Б-207, Б-307, Б-407, Б-607, Б-707 and Б-807 (all three-room), and 14 to 18 on the other six. Edge to edge they are 1 to 2.5 px taller. In CSS px, as the view opens and after one „+“:

  | Window | А-808 | Б-407 |
  |---|---|---|
  | 1440 × 900 | 10.8, then 16.3 | 9.5, then 14.2 |
  | 390 × 844 | 6.2, then 12.0 | 4.4, then 12.0 |

  At 390 × 844 that „+“ zooms in 1.8 to 3 times at once, around the plan's middle. On those nine drawings no whole area is in view then, and the visitor has to drag to one. Б-206 has Б-106's drawing, so that is ten apartments.
- **On its floor's drawing Многофамилна's block А opens closer than 2 px to a unit.** The drawing has 1.46 px to a unit and prints the areas small, so its apartments open as close as the zoom goes, 1.46 times as large as at 2. Block Б's line art has no areas that read, and opens at 2.
- **A plan that opens within a tenth of its closest has no zoom at all,** buttons, wheel or pinch: 16 of Golden Residence's 192 at 1440 × 900, 28 at 1280 × 800, 36 at 1366 × 641 and 37 at 768 × 1024, beside those that open at the closest. Whether there is a zoom depends on the plan's size, so the bar under it is as tall with the zoom as without: 106 px from 901 to 1279 px wide, where the zoom lies over the caption, and 56 from 1280 px. Beside the zoom, Golden Residence's caption takes three lines while the view, without the scrollbar, is up to 1260 px wide.
- **`.up__sheet` has `transition: none` on phones.** Without motion `index.css` gives every change a 1 ms transition, `aspect-ratio` too. A step then measured the last apartment's shape, and for three to five frames the next one's plan was the wrong size.
- **On a phone a tall apartment's plan takes the screen less 230 px.** The zoom and one and a half lines of the caption then show over the inquiry at every height, which says there is more below. At .62 of the screen the caption ended exactly at the inquiry on a 390 × 664 phone, and the view looked complete.
- **The phone's plan is sized by `aspect-ratio: auto …`,** which takes the ratio to what is within the padding. As a content-box with a `calc()` width it was too short in WebKit 26.4, which took the padding off the width twice: А 502's plan was 498 px tall at 390 × 844, against 531 in Chrome. Both now give the same in 11 cases.
- **`--up-strip`** colours the scrollbar's strip: the scrim over the page's ground, or the view's own ground where it fills the screen. In the dark theme the strip is 4 or 5 levels darker than what is beside it, as under the floor view: the page's grain does not reach it. One case does not match: the light theme over Многофамилна's dark facade, `#A8A39B` beside `#1D1B16`. The apartments listed on Продажби link there, with no floor view under the apartment's.
- **First-load room** (`npm run check:dist`, B): `/` 10,061 (4,787 under its cap); `/projects/golden-residence` 5,573 (4,261 under its cap); Многофамилна's main page 4,828 and its block pages 4,714.

## Task 12: the floor picker on Golden Residence

- **First-load room** (`npm run check:dist`, B): `/` 9,294 (4,020 under its cap); `/projects/golden-residence` 3,929 (2,617 under its cap) and its block pages 8,469; Многофамилна's main page 3,809 and its block pages 3,954. `Facade.jsx` is in the chunk that `/` loads too, so the picker mode costs `/` about 575 B. The guard against double clicks (`src/utils/doubleClick.js`) costs every page about 190.
- **LCP** (`npm run perf`, Lighthouse 13.6.0, mobile, median of 3 runs): Golden Residence 2.27 s, CLS 0. The element is the hero's picture (`gr-dusk-800.avif`). The commit before this task, b194d9d, measures 2.28 s the same way, so the change from Task 1's 0.92 s (a text) came earlier. The likely cause, not verified, is the solid header (6864643): the hero no longer covers the whole screen, and Chrome leaves out pictures that do. Block А's page: 0.91 s.
- **On a phone the building's picture loads with the page, beside the hero's.** With its real width in `sizes` (176vw), Lighthouse's phone took the 2400 px file (106 KB), and the LCP was 2.41 s. With 144vw, screens up to 2x take the 1200 px file (43 KB), enlarged by 22 % at most.
- **After a jump to `#explorer`:** at 1440 × 900 five whole rows are on the screen. At 390 px wide the block tabs start at 304 px, the building is at 409 to 588, and the first row's name ends at 648. So it shows on a 390 × 844 iPhone under Safari's bars (664 px), and on a 393 px one (650 of 659). With the stale-data notice, three lines more, it ends at 744.
- **Laptops:** from 1100 px the list is at least 660 px wide, so three statuses fit on a line and the rows are even. The whole building shows from 1250 px, its numbers 14 px apart there. Smoke measures both.
- **A double click does what one click does.** Its second click used to land on whatever the first had put under the pointer: an apartment in the floor view, or the header's logo behind a dialog just closed. `src/utils/doubleClick.js`, installed in the root, drops it, with its press, where the dialog or the page is another than the first one's. Quick clicks inside one dialog all count, as long as the dialog keeps its element: a `key` that remounts one would break that.
- **The lit floor has the mockup's fill,** `rgba(255, 214, 120, .42)`, inside the brief's 2 px brass edge. The brief's brass at .22 hardly shows on the dark balconies, in either theme.
- **The floor rows on narrow phones.** „12 апартамента“ ran into „Вижте етажа“ up to about 331 px wide (a 390 px phone zoomed to 120 % is 325), and with a reader's text spacing from 365 to 382. Now the button takes two lines where the two do not fit, below about 344 px or with that spacing. Smoke measures the rows at 320, 360, 375 and 390 px.
- **For Tasks 14 and 15:** the picker's crop and mask are Golden Residence's. A project's facade class has to set its own `--vbx`, `--vby`, `--vbw` and `--vbh`, for `[data-block="Б"]` and in the media queries too, and its own `mask-image` on `.fx__pic` (5.9 % and 94.1 % are Golden Residence's outer walls).

## Task 12b: the apartments' list and the header

- **The list's rows take two lines in windows up to 809 px wide, not 560.** Its six columns need up to 630 px in 16.5 px type, and 717 with a reader's text spacing. Beside two classic scrollbars that fits from about 805 px, so an 810 px iPad gets the table.
- **After a jump to the list at 1440 × 900** three whole apartments and most of a fourth are on the screen on Golden Residence, and five on Многофамилна. From about 1050 px wide the filters take two rows (194 px).
- **Многофамилна keeps room for the filters as they wrap,** in steps in `mn.css`: 194 px from 1050 px wide, 240 from 910, 331 from 637, 468 from 375, 518 from 360 and 655 from 320. A longer word in a filter, or one more pill, changes them. Smoke fails where the list is taller than its room.
- **The wheel at the table's ends.** `index.css` sets `overscroll-behavior: contain` on everything that has `data-lenis-prevent`, so the table's box has neither. Lenis (`allowNestedScroll`) leaves the box the wheel while it can scroll, and at its ends scrolls the page. Checked with a real wheel, with and without motion, and with touch events at 390 px.
- **The header on one line.** At 1150 px, beside a 15 px scrollbar and with a reader's text spacing, 8 px are left before the spaces between the links are at their least, 10 px: a longer link, or one more, needs a higher breakpoint. The theme's words fit from about 1250 px with that spacing, and show from 1280, as before. Smoke measures the bar at both sides of each breakpoint.
- **First-load room** (`npm run check:dist`, B): `/` 9,303 (4,029 under its cap); `/projects/golden-residence` 3,941 (2,629 under its cap) and its block pages 8,479; Многофамилна's main page 3,817 and its block pages 3,964.

## Task 13: the day openings

- **LCP** (`npm run perf`, Lighthouse 13.6.0, mobile, median of 3 runs): `/` 2.27 s (limit 2.37) and Golden Residence 2.27 s (limit 2.50; 2.41 in the run before), CLS 0 on both. The element is Golden Residence's picture on both, `gr-day-800.avif` (43 KB): `.half--gr .half__media img` and `.grhero__media img`.
- **The openings have a picture of their own, `gr-day`.** It is the gallery's `gr-cornerView`, encoded again, its AVIF at quality 42, as the wall's. With `gr-cornerView` the LCP was 2.57 s on `/` and 2.56 s on Golden Residence, and with `gr-day` at quality 50 it was 2.42 s and 2.44 s. At 1:1 the two qualities look the same.
- **First-load room** (`npm run check:dist`, B): `/` 9,144 (3,870 under its cap); `/projects/golden-residence` 3,573 (2,261 under its cap) and its block pages 8,479; Многофамилна's main page 3,824 and its block pages 3,960.
- **Lightness** (`lightness.mjs`, light theme, 390 and 1440): Home's opening 68.6 and 71.0, Golden Residence's 72.0 and 70.2. Home's services are still under 55 (43.4 and 47.6), until Task 17.
- **The picture is framed 62 % 10 %**, not 62 % 38 %, which cuts the roof. At 17 % a very wide, low window still cut it (under 937 px tall at 2560 wide); at 10 % none does. On Home it is the same picture in the same box at .62 of its size.
- **How far text may run over the wash.** Against the picture's worst pixel, 4.5:1 holds up to 34 % of the width for the small text and the free status's ink, and up to 48 % for ivory. Brass-l falls to 4.40:1 there in light, and „Residence“'s halo brings it to 4.85 or more. So the text's width comes from the opening's (`--w`), the title is under 104 px below about 1180 px wide, and „Запитване“ goes under the first button below about 1225. Measured at 153 window sizes, 901 to 3440 px wide and 640 to 1440 tall, the worst is 4.84:1 in light and 4.62:1 in dark.
- **The move lands on the page's own frame.** Its last frame and the landed page differ by at most 2 of 255 at 1440 × 900, 1920 × 1080 and 1366 × 641. An ended animation that still fills (`both`, `forwards`) makes Chrome resample the picture, and it was a hair softer than the landed one (up to 89 of 255 at an edge). So the move's animations fill only backwards, and its end is the layout itself. A filled end also holds the properties it animated: the halves' words, which came in with `both`, vanished at the click instead of fading. Smoke reads that fade.
- **The header's ground is at 94 %, as in the mockup, not 86.** With a day photograph scrolling under it, the paper went down to `#DEDAD2` at 86 %, and looked grey. At 94 % its darkest is `#EBE7E0`, beside `#F6F2EA`.
- **Without JavaScript `--screen-h` is now 100vh** (`:where(:root)` in `index.css`). It had no value, so Home's photographs had no height. The head script's `:root` beats it wherever scripts run.
- **For Tasks 14, 16 and 18:** `mnDay['mn-day']` is framed `75% 0` on Home, so the tall towers' roofs are whole. The wash is `.grhero::after`'s; `gr.css.test.js` holds Home's copy to it.

## The second machine, 2026-12-12

The rest of the plan is done on a MacBook (macOS 26.2, Node 22.23.4, Chrome 159). Its numbers and the PC's are close, but not the same, so each is held against its own baseline.

- **a9a2b3b, untouched, on this Mac:** `npm ci`, lint, build and `check:dist` OK; 225 test files and 2,476 tests passed.
- **LCP baseline** (a9a2b3b, `npm run perf`, Lighthouse 13.6.0, mobile, median of 3 runs): `/projects/mnogofamilna-sgrada` 2.44 s, its block А 2.42 s, `/about` 1.99 s, `/contact` 0.91 s; CLS 0. The PC read 2.42, 2.42, 2.31 and 0.92 s.
- **„Reduce motion“ is on in this Mac's settings, and it reaches a headless Chrome.** Smoke, perf and the two sweeps then measured the site without its motion, and smoke failed on Home's opening. They now start Chrome with `--force-prefers-no-reduced-motion` (0d71922).
- **`npm run images` does not run whole here:** 32 of its sources are only on the PC. Two groups have some of them, `mn-night` and `buildings`. Nothing in them was encoded again.

## Task 14a: block Б's plan

- **KSM's drawings decide it.** Б2 and Б6 mirror А2 and А6 room by room, so block Б is block А's mirror image.
- **The line art is block А's, turned left to right** (`src/assets/mnogofamilna/mn-plan-line-b.webp`), without its labels („А7“) and its half-legible areas. No area is typed or drawn anew: a line under the plan still says that block Б's areas are to come.
- **The eight outlines and both places of their badges** are block А's, with x turned to 1200 − x (`scripts/plans/outlines.mjs`). Apartments 01, 02, 03, 06 and 07 of block Б lie as in their own drawings.

## Task 14: Многофамилна's page

- **LCP** (`npm run perf`, as above): 2.42 s, 2.44 in this Mac's baseline (limit 2.54); CLS 0; 392.8 KiB before it, 389.6 in the baseline. The element is the hero's picture, `mn-day-1024.avif` (59 KB). The floor picker's building, `mn-front-1352.avif` (69 KB), loads beside it at low priority. Block А's page: 2.42 s, its element the facade's picture.
- **First-load room** (`npm run check:dist`, B): `/` 9,321 (4,047 under its cap); `/projects/golden-residence` 5,376 (4,064 under its cap) and its block pages 10,508; Многофамилна's main page 4,440 and its block pages 4,665. The PC reads 300 to 370 B less room.
- **Lightness** (`lightness.mjs`, light theme, 390 and 1440): the hero 76.0 and 78.9, the floors 87.4 and 91.9 (14.9 and 12.2 in Task 2's list).
- **The hero is Golden Residence's,** with this building's pictures: `mn-day` in the light theme, the night render `mn-dusk` in the dark one, on a phone its crop of the nearer tower, `mn-dusk-m`. The title is under 104 px below about 2,100 px wide, for „жилищна сграда“ is 6.3 em and has to end at 34 % of the width.
- **How far text may run over the wash.** Against each picture's worst pixel, at twelve sizes from 901 to 2560 px wide in both themes, the least is 4.63:1 (the title's brass word, light, 1100 × 800). The counts' small words end at 31 %, not 34: at 32 to 34 % a lit window of the night picture took them to 3.93.
- **On a 390 × 664 phone** (an iPhone under Safari's bars) the picture, the title, the counts and both buttons are on the first screen.
- **The building beside the floors is the front by day, `mn-front`,** stretched to the night render's box, where the map was drawn: one camera, 0.4 % apart in aspect.
  - **Its sky is cut away** by a mask in the page's own CSS (an outline in the picture's pixels, `--cut` in `mn-facade.css`), so in both themes the towers stand on the box's sky, as Golden Residence's cut-out does. The grey house behind the courtyard goes with the sky. The picture file is untouched. This is an addition of mine, for the user to see at Gate C.
  - **It shows whole from 1360 px, Golden Residence's from 1250.** Its floors are closer (Б-9 and Б-10 are 31 of the map's 1200 apart). At 1360 px the closest numbers are 13.8 px apart. Below that the chosen block's half shows alone, and the caption that names the halves goes with the other one.
  - **The list beside it is at least 680 px wide, Golden Residence's 660.** „няма свободни · 1 резервиран · 7 продадени“ is 345 px, and a row of 660 px leaves 338. Smoke's „laptops“ step now reads both blocks, and fails where a row's statuses break.
- **Gone with the opening:** the squares of the blocks (`BlockGrid`), the lights in the windows (`FacadeLights`) with their lights-off twin `mn-dusk-off` and its script, the captions, and `cellTitle.js`, which only the squares used. The night render itself stays, for the dark theme.
- **The rail facade stays until Task 15,** which takes it from the block pages with everything it needs.

## Task 15: Многофамилна's block pages

- **The block pages show the floor picker,** as Golden Residence's do: the block tabs, the room types with their date, the rows of floors, and the building by day. The other block's tab is a link to its own page.
  - **The building shows its block's half at every width** (`fx--block` in `mn-facade.css`). Block Б's half now stands left of the list, like every other picker; before, its page was mirrored. This is a choice of mine, for the user to see at Gate C.
  - **The date stands twice on the page,** in the head with the counts and over the rows with the room types. The head had it before, and the picker brings its own; it is one to raise at Gate C.
- **LCP of block А's page** (`npm run perf`, as above): median 2.12 s (2.13, 2.12, 2.12), 2.42 in this Mac's baseline (limit 2.52); CLS 0; 327.5 KiB before it. The element is the building's picture, `mn-front-1352.avif`. Before any touch the page loads no other picture, and neither the dialogs nor the plans. Многофамилна's own page: 2.42 s (2.44 before).
- **First-load room** (`npm run check:dist`, B): Многофамилна's block pages 9,590 (4,665 after Task 14) and its main page 4,916; `/` 10,172 (4,898 under its cap); `/projects/golden-residence` 5,767 (4,455 under its cap) and its block pages 10,897.
- **Gone:** the old facade with its rails, its hover panel and the phone's sheet (`Facade`, `FacadeRails`, `FacadeSurfaces`, `FloorPanel`, `FloorSheet`, `FloorFacts`, `blockFacade`, `FloorRows`), the mini plans, the floor view's growing out of one, and the pause before an apartment that a mini plan opened. The floor view now fades in, whatever opens it.
- **The stylesheets are lighter** (gzip): Многофамилна's page by 1.8 KB, Home, Продажби and Golden Residence's pages by 0.9 to 1.0 KB, Многофамилна's block pages by 0.5 KB.
- **Nothing else changed.** 126 pictures of Home's, Golden Residence's and Многофамилна's pickers, lists and dialogs, light and dark, 320 to 1440 px wide, before and after: the same but for antialiasing. The hovered floors were shot again as plain screenshots, because capturing one element does not hold a hover reliably; those 12 match too.
- **Smoke:** both block pages, and `--explorer` with five new steps: the mouse and the phone on each block page, the other block's tab, and block А's page at 320 px with a reader's text spacing. All pass.
- **Tests:** 216 files, 2,365 tests. There are fewer than after Task 14 (221 and 2,458) because the old facade's went with it.

## Task 17: Home's services and works

- **Both sections are light.** Lightness (L*, at 390 and 1440 px, limit 55): `#uslugi` 83.6 and 87.3 (42.9 and 47.6 in Task 2), `#obekti` 74.8 and 76.4. No box of Home's is under 55 any more.
- **The services show everything at rest:** each column is its numeral, its photograph in a frame, its title and its sentence. Pointing at a column still widens it, less than before (1.28 to .86; it was 1.7 to .78), so its frame shows more of the photograph. Nothing waits behind the pointer now, so the columns are no longer stops for the keyboard.
  - **No word moves as a column widens.** Measured at eight widths from 901 to 2560 px, at rest and with each column widened: the same line breaks, the same row height, no text past a column's edge.
- **The three photographs are the day originals.** The ones in use had their skies darkened for the dark site. The same pictures, undarkened, were already in the repo: `photo-4.png`, the читалище's `viber…12-36-13-125.jpg` and the hotel's `45222690…(1).webp`. Контакти uses the same three. With this, all of Home's picture sources are in the repo.
- **The works' captions stand under the covers,** in a row with room for two lines, so choosing a work with a longer name moves neither the cover nor, on a phone, the list.
- **First-load room** (B): `/` 10,150 (4,876 under its cap); the others as after Task 15, within 22 B.

## Task 18: За нас, Контакти, the 404, the grain

- **No section of the light site is dark any more.** Lightness (L*, at 390 and 1440 px, limit 55): За нас's wall 88.9 and 95.6 (8.9 and 4.4 in the same check before), Контакти's inquiry 83.6 and 80.8 (61.4 and 58.4), Обекти's list 76.6 and 82.8 (71.7 and 79.6), За нас's call to action 72.3 and 73.2 (65.0 and 64.0). `lightIslands.test.jsx` now checks that no section of any route keeps the dark palette by day; only a film's own band does.
- **За нас's wall stands by day:** its photographs in full colour under a veil of the page's own paper, the motto in ink. Contrast of each word against the worst pixel under its letters, at eight sizes from 320 × 568 to 2560 × 1440: by day 6.0 or better; at night 4.9 or better (the small „Превъртете“ was under 4 at some sizes before).
  - **The words after the zoom stand on a plate** in the photograph's corner. Straight on the hotel's roofs they were hard to read, by day and at night.
  - **The motto's italic line lost the feet of its letters** („р“, „з“) to the mask it rises from. This was so before too; the mask has room for them now.
  - The wall's tile of the first service is the day photograph. Its darkened copy had a black sky.
- **Контакти's subjects stand under the picture,** at every width, not on it: Golden Residence and Многофамилна by day in the light theme and by night in the dark one, the three services side by side with their names under them.
- **Photographs on Обекти and За нас show in true colour by day.** The muted grade stays in the dark theme, and so does the grain.
- **The 404's sheet is at full strength** in both themes.
- **Two pictures fewer:** Home's second and third services used the same source files as two works' covers, so they now share the covers' files (8 files gone from `public/img`).
- **A CSS trap worth knowing:** Chrome drops a whole `radial-gradient()` when its radius mixes a percentage into `max()` or `calc()`, and with a `var()` inside it does so without a warning. The wall's veil vanished that way in one build; `about.css.test.js` guards it now.
- **The night renders stay.** The plan had them retire here; after Gate B the dark theme shows them on every page with a building.
- **First-load room** (B): `/contact` 11,024, `/about` 14,613, `/blog` 16,147, `/404` 26,616; `/` 10,013 (4,739 under its cap); `/projects/golden-residence` 5,630 (4,318 under its cap).
- **Smoke:** `/about`, `/contact`, `/blog`, `/404` and `/` pass. **Tests:** 216 files, 2,380 tests.

## Task 19: acceptance (Gate C)

On the MacBook, 2026-12-12 and 13, at 94b1f88 (the code is f1b85e7's).

- **Tests and lint:** 218 files, 2,434 tests; `tests/contracts` 8 files, 118 tests; lint clean.
- **Smoke:** PASS in 537 s: 32 addresses at 2 sizes, the scroll lock, the focus ring, the phone's opening, the still opening and the explorer.
- **Lightness:** light theme PASS: 152 areas at 390 and 1440 px, none under L* 55; the darkest is Golden Residence's gallery, 65.1. The dark theme runs without errors (not gated).
- **Layout** (`sweep.mjs`, both themes): 330 page views, 0 problems.
- **Digits:** at 1440 × 900 the printed areas open at 14.5 px or more (А 502 18.0, А 510 14.5, А 111 21.8, Б 502 19.3, Б 510 14.6). At 390 × 844 they open at 10.8 to 14.6 px, and one „+“ brings all to 16.2 or more. The limit is 12.
- **No squares:** none of the 15 built pages has `bgrid`, „Два блока“ or `fr__c`.

### Budgets

First-load JS, gzip, in bytes, against Task 1's table. All 13 routes are OK. The motion chunk is 52.2 KiB (budget 60.0) and Flip's is 9.2 KiB (budget 10.0).

| Route | Task 1 | Now | Change | Room |
| --- | --- | --- | --- | --- |
| `/` | 153,702 | 154,014 | +312 | 9,826 (4,552 under its cap) |
| `/404` | 136,598 | 137,385 | +787 | 26,455 |
| `/about` | 152,674 | 149,559 | −3,115 | 14,281 |
| `/blog` | 151,124 | 147,858 | −3,266 | 15,982 |
| `/contact` | 155,835 | 153,067 | −2,768 | 10,773 |
| `/eu-proekt` | 136,631 | 137,322 | +691 | 26,518 |
| `/projects` | 153,354 | 152,141 | −1,213 | 11,699 |
| `/projects/golden-residence` | 158,060 | 158,519 | +459 | 5,321 (4,009 under its cap) |
| `/projects/golden-residence/block-a` | 151,904 | 153,303 | +1,399 | 10,537 |
| `/projects/golden-residence/block-b` | 151,904 | 153,303 | +1,399 | 10,537 |
| `/projects/mnogofamilna-sgrada` | 158,059 | 159,559 | +1,500 | 4,281 |
| `/projects/mnogofamilna-sgrada/block-a` | 158,007 | 154,809 | −3,198 | 9,031 |
| `/projects/mnogofamilna-sgrada/block-b` | 158,007 | 154,809 | −3,198 | 9,031 |

### LCP

`npm run perf`, Lighthouse 13.6.0, mobile, median of 3 runs. CLS is 0 and TBT is 0 ms on all eight.

| Route | Task 1, on the PC | Before, on this Mac | Now | Largest element |
| --- | --- | --- | --- | --- |
| `/` | 2.27 s | | 2.28 s | Golden Residence by day, `gr-light-m-880.avif` |
| `/projects` | 2.27 s | | 2.27 s | the same picture |
| `/about` | 2.31 s | 1.99 s; 2.36 s in turns with now | 2.35 s | a tile of the wall, `wall-work-aivazovski-5-320.avif` |
| `/contact` | 0.92 s | 0.91 s | 0.91 s | a line of the heading |
| `/projects/golden-residence` | 0.92 s | | 2.27 s | the hero's picture, `gr-day-800.avif` |
| `/projects/golden-residence/block-a` | 0.91 s | | 2.12 s | the floor picker's building, `facade-cut-1200.avif` |
| `/projects/mnogofamilna-sgrada` | 2.42 s | 2.44 s | 2.42 s | the hero's picture, `mn-day-1024.avif` |
| `/projects/mnogofamilna-sgrada/block-a` | 2.42 s | 2.42 s | 2.12 s | the floor picker's building, `mn-front-1352.avif` |

- **Seven routes keep the rule outright.** Golden Residence's two pages were at 0.9 s because their largest element was text; now it is the building, and for those the rule is 2.50 s.
- **`/about` is over its recorded baseline** (1.99 s on this Mac, so 2.09 s at most), **but no slower than the old build.** The page has two results. The browser counts either the wall's centre tile, painted at once (1.99 s), or a tile near the wall's edge, painted again when the motion library arrives (about 2.36 s), and the baseline was the rarer one. Measured in turns, six runs each: before Task 18 2.36 s, at 91c24a4 2.38 s, now 2.38 s. Counting that as kept is the controller's reading, to show at Gate C.
- **The dark theme** (not gated): `/` 2.58 s and `/projects` 2.58 s, over 2.50 s; Golden Residence 2.27 s. Its night pictures are the user's answer at Gate B, but what they cost in speed was not settled then: the light picture is in the page for everyone, and the night one loads after it. For the user to decide at Gate C.

### Where the plan's other figures are

- The sixteen sheets' sizes: Task 5's table. The check sheets: `scripts/.preview/plans/` on the PC (git-ignored; `check-all.jpg` shows all of them).
- Still open, for KSM: a drawing of Многофамилна's attic and of its block Б (Q2); the architect's PDFs of Golden Residence's 16 floors (Q3); which facade Многофамилна has now, because the brochure's render shows a white one and the front render a grey one.

### The project's folder and iCloud

This Mac keeps Desktop and Documents in iCloud, and the project is in Documents. While the checks ran, iCloud made copies of the build's files (`about 2`, `favicon 2.svg`) and held others back, so for a while the local server answered 404 for pages that were there, and the first light run of `lightness.mjs` failed. Git holds the whole branch (`git fsck --full` in a clone is clean), and the source has no such copies. The brightness and layout checks above ran in a clone of the same commit outside iCloud.
