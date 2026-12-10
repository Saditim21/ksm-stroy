# KSM Stroy v2: the client's review: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put KSM's review into the site:
- light by default;
- the floors one step from every page;
- floor lists instead of squares;
- in the floor and apartment views, each floor's own architect sheet, readable.

**Architecture:**
- **Theme.** The tokens flip, so `:root` is light and `[data-theme="dark"]` is dark. Both themes show day pictures.
- **Floor plans.** Plans become per floor: 16 cropped Golden Residence sheets.
  - Outlines and badges are traced once per block, then carried to each floor and snapped to its walls by Node scripts.
  - The result is committed as data in Golden Residence's lazy plans chunk.
- **Shared components.** One `FloorList` and one `FloorPicker` (tabs, the facade on paper, the list) serve every project page, every block page and Продажби.
- **Dialogs.** The floor view and the apartment view are rebuilt light, around a zoomable sheet.

**Tech Stack:** React 19, React Router 8 (framework mode, prerendered), Vite 7, Tailwind 3, GSAP + Lenis, vitest 4 + jsdom, sharp 0.34, puppeteer-core 25 with the system's Chrome.

**Spec:** `docs/superpowers/specs/2026-12-06-ksmstroy-client-feedback-design.md`, approved 2026-12-06.

**Code map:** `docs/superpowers/notes/2026-12-06-client-feedback-code-map.md`. It gives file:line for everything this plan touches; "map 4.3" means its section 4.3.

**Results note:** `docs/superpowers/notes/2026-12-06-client-feedback-results.md`. Task 1 creates it, and every measured number goes there.

## Spec corrections (where the plan and the spec differ, the plan wins)

1. **Room.** Measured on the 2026-11-19 build (map 3.2):
   - Golden Residence has 5,780 B of room and is 4,468 B under its cap.
   - Многофамилна's block pages have 5,833 B.
   - `/` is 4,864 B under its cap.

   These replace "about 90 B / 45 B" in spec §3, §5.9 and §5.11.
2. **Preloads.** No route preloads a hero image, and none is added. `preloadWithDocument` can't carry a srcset, and three tests pin exactly three preloads. "One hero request per visit" (§4.4, §5.9) means one `priority` picture per page, the same in both themes.
3. **Многофамилна's page.** Its hero *is* the facade today (`section.mnx.dark#explorer`). Per §5.2 and §5.8:
   - the hero becomes a picture (`mn-day`, `#top`);
   - the facade moves into MnBlocks, which becomes „Изберете етаж“ (`#explorer`) on `mn-front`;
   - `mn.js`'s facade loses `priority`;
   - `buildings.js` gives Многофамилна `explorer: '#explorer'`.
4. **Islands.**
   - VideoBand is on no page (map 2.0), so no `.dark` island stays on a real page; `.dark` stays defined for VideoBand.
   - The inverse is new: `.paper` gives the light tokens, status colours included, to the sheet's panel in the dark theme.
5. **Free badge.** White on #1F8A52 is 4.36:1, under §5.7's 4.5:1. The free badge's ground is the free text colour, #17673D.
6. **No list on Многофамилна's block pages.** The reason given (45 B) was wrong. The call stands as scope, since the client didn't ask for that UI, and the user is told.
7. **The facade's hover panel and phone sheet retire** (FacadePanels, FacadeSheet, FloorPanel, FloorSheet), along with the mini plans.
   - The approved screen 1 has neither, and the floor list does their job. This is my call (§8, "component boundaries").
   - PlanSvg's patterns go in Task 8, in every mode. Its `mini` mode, the panels and the floor view's opening morph go in Task 15, when Многофамилна's block pages stop using them (pre-flight ruling).
8. **Line art.** `plan-a`, `plan-b` and `mn-plan-line` are ivory lines that vanish on paper.
   - `plan-a` and `plan-b` retire, and the 404 takes the А5 sheet.
   - `mn-plan-line` gets an ink treatment for block Б.
9. **Б1's source** is `project 2/architectures-b/architecture-b-floor-1.png`. The file of that name directly in `project 2/` is a 118-byte stub.
10. **Floor 1 has no terraces** (the user at Gate A, 2026-12-07: "just remove the terrace outlines, because they dont have terrace").
    - In both blocks, floor 1's outlines end at the façade wall. This replaces §5.6.2's terrace rule for floor 1.
    - Floors 2–8 and Многофамилна keep their terraces, which the drawings and the renders show.
    - The А1 and Б1 sheets still print the terrace boxes and their m². The drawings are never edited.

## Global Constraints

- **Branch and commits.**
  - Work on `feat/client-feedback` in `C:\ksm-stroy\ksm-stroy-v2`.
  - Commit with named paths only: `.claude/settings.local.json` is modified and never committed.
  - Never push.
- **Forms.** Never submit a form or POST a lead while testing: the previews and the local build send real leads to KSM.
- **Green at every commit.**
  - `npx vitest run --maxWorkers=2` (in the foreground) and `npm run lint` pass.
  - `tests/contracts/*` pass unmodified.
  - A test that pins a ruling this work replaces (§5.10) is rewritten to pin the new rule.
  - A test file is deleted only together with the module it tests.
- **First-load JS.**
  - Per route: ≤ 163,840 B gzip, with ≥ 512 B (`MIN_ROOM`) left.
  - `/` ≤ 158,566 B; `/projects/golden-residence` ≤ 162,528 B.
  - The caps and `MIN_ROOM` change only with the user's OK.
  - The sheets, outlines, badge anchors, floor view and apartment view stay lazy.
- **LCP.** For each route whose first picture changes:
  - the median of 3 `npm run perf` runs is ≤ that route's Task 1 baseline + 0.10 s;
  - where the baseline is under 2.40 s, it is also ≤ 2.50 s.
  - **Ruling (2026-12-07):** a baseline under 1 s means the LCP was text, not a picture (/contact, Golden Residence and its block pages). When a picture becomes such a route's LCP, only ≤ 2.50 s applies. Record the LCP element with the number.

  Runs spread by up to 0.3 s, so a miss is measured once more (3 more runs, the median of all 6) before it counts.
- **Line numbers.** They are as of 072b7c1, the code map's commit, and earlier tasks move them. Find code by its selector, symbol or test name; never edit by line number alone.
- **Accessibility.**
  - Status is never shown by colour alone: chips, tables, rows and legends carry a glyph or a word, and a plan unit's accessible name says its status.
  - Text pairs ≥ 4.5:1. Marks ≥ 3:1 on paper, except reserved yellow (Task 3).
  - Dialogs keep their focus trap and focus return.
  - `prefers-reduced-motion` behaves as today.
- **Motion.**
  - Keep the floor view's and apartment view's open/close motion and the view-switch motion.
  - New elements use the existing reveal patterns, nothing heavier.
- **Light tokens (§5.1).** They go on today's keys:

  | Key | Light | Note |
  | --- | --- | --- |
  | `onyx` | #F6F2EA | |
  | `umber` | #EFE9DE | |
  | `umber-2` | #E6DED0 | |
  | `card` | #FCFAF6 | new key; dark value #1A1714 |
  | `ivory` | #17140F | |
  | `stone` | #5B5448 | |
  | `brass` | #8E6D2C | |

  Every other light key, and every dark key, keeps today's value, except reserved.
- **Status colours (§5.7).**

  | Status | Light: mark | Light: text | Light: chip ground | Dark |
  | --- | --- | --- | --- | --- |
  | Free | #1F8A52 | #17673D | #DDF0E3 | #4FBF85 |
  | Reserved | #D9A40B | #6E5100 | #FBEFC4 | #E8B931 |
  | Sold | #BE3B31 | #9A2D25 | #F7DCD8 | #D4574E |
  | Blocked | #7A756B | | | #8A867D |
- **Theme key.** `ksm-theme-2`; `ksm-theme` is never read.
- **Images.**
  - They go through `scripts/images/sources.json` → `npm run images`.
  - Ids are Latin, and pictures are never upscaled.
  - A retired entry's `public/img` files, its share image included, go in the same commit.
- **Copy.** The Bulgarian copy in this plan is exact.
- **Scripts.**
  - New scripts are `.mjs` and read nothing outside the repo.
  - Their tests are `.test.mjs`, start with `// @vitest-environment node`, and import from `'vitest'`.

## Review Focus

1. **A `ksm-theme=dark` stored by the old preview, or blocked storage.**
   - The page is light, the switch says „Тъмна тема“, and nothing throws.
   - Task 1.
2. **One block's sheet failing or late** (the preview's state today).
   - Tabs, rows and the floor view show the fallback's counts with the stale notice.
   - Before any data, they read `—`, never 0, and rows stay links.
   - Tasks 11 and 12.
3. **A unit with no outline, or an outline with no unit** (a sheet row added or removed).
   - The table lists every unit.
   - An outline with no unit is grey, with no badge, and is not a button.
   - Nothing is drawn free without data.
   - Task 8.
4. **Deep links to places with no plan.**
   - Cases: Многофамилна `?floor=А-10`, an attic `?unit=`, a block Б floor.
   - The views open with the right line and without the typical drawing.
   - Tasks 9 and 10.
5. **Zoom input.**
   - A drag or pinch that ends over an apartment opens nothing.
   - The zoom keeps its level and centre across floors whose sheets differ in size (А5 → А1).
   - Task 8.

---

### Task 1: Baselines, then light by default

**Files:**
- Create: `docs/superpowers/notes/2026-12-06-client-feedback-results.md`
- Modify:
  - `src/utils/theme.js`
  - `src/shell/ThemeSwitch.jsx:21-22,62`
  - `src/styles/shell.css:216`
  - `src/root.jsx:47,65`
  - `public/site.webmanifest:7-8`
  - `src/index.css:17-111`
  - `src/styles/palette.js`
  - `src/pages/contact/contact.css:683-705` (delete the block)
  - `scripts/sweep/sweep.mjs:88`
  - `scripts/smoke/smoke.mjs:238-252`
- Test:
  - `src/utils/theme.test.js`
  - `src/shell/ThemeSwitch.test.jsx`
  - `src/shell/shell.test.jsx:53,381`
  - `src/root.test.jsx:35,69`
  - `src/styles/tokens.test.js`
  - `src/pages/contact/contact.css.test.js:153`
  - `src/pages/about/about.hydration.test.jsx`
  - `src/pages/projects/projects.hydration.test.jsx`

**Interfaces, produced:**
- `THEME_KEY = 'ksm-theme-2'`.
- `readTheme(): 'light' | 'dark'`: no attribute means light.
- `applyTheme(theme)`: dark sets `data-theme="dark"`; light removes the attribute.
- `BAR_COLOUR = { light: '#F6F2EA', dark: '#0E0D0B' }`.
- CSS:
  - `:root` is light.
  - `:root[data-theme="dark"], .dark, .hdr[data-look="overlay"]` is dark; the overlay entry goes in Task 4.
  - `.paper` is light.
- Both palettes gain the key `card`.

- [ ] **Step 1: Baselines.** Before any change, run:
  1. `npm run build && npm run check:dist`
  2. `MSYS_NO_PATHCONV=1 npm run perf -- / /projects /about /contact /projects/golden-residence /projects/golden-residence/block-a /projects/mnogofamilna-sgrada /projects/mnogofamilna-sgrada/block-a`
  3. `npx vitest run --maxWorkers=2`

  Write the route table, the 8 LCP medians and the test count into the results note, and commit it: `docs: client-feedback baselines`.
- [ ] **Step 2: Rewrite the tests to the light default**

```js
// theme.test.js
it('leaves <html> light for nothing stored, a light choice, an old „ksm-theme“ dark, blocked storage and a dark OS setting', () => {
  mockMatchMedia({ '(prefers-color-scheme: dark)': true })
  for (const store of [{}, { 'ksm-theme-2': 'light' }, { 'ksm-theme': 'dark' }, null /* throws */]) {
    runThemeScript(store); expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
  }
})
it('sets data-theme="dark" for a dark choice under ksm-theme-2')
it('applies dark: the attribute, „dark“ under ksm-theme-2, #0E0D0B in the bar')
it('applies light: no attribute, „light“ stored, #F6F2EA in the bar')
// ThemeSwitch.test.jsx
//   'offers the dark theme on the light site, and switches to it'
//     (name „Тъмна тема“ → data-theme="dark" → name „Светла тема“)
//   'switches back to light'
//   'hydrates over a dark page with no mismatch, then names the light theme'
// shell.test.jsx:53,381: the switch is named „Тъмна тема“
// root.test.jsx
//   the theme-color meta, and the manifest's theme_color and background_color, are #F6F2EA
//   CRITICAL_CSS contains
//     'body{margin:0;background-color:#F6F2EA;color:#17140F}'
//     '[data-theme=dark] body{background-color:#0E0D0B;color:#EFE9DD}'
// tokens.test.js
//   the light values are on '  :root {' and the dark ones on ':root[data-theme="dark"],'
//   '.paper' carries the light values
//   LIGHT_PALETTE has the Global Constraints' values and the key 'card'
//   --hi is #000000 on :root and .paper, and #FFFFFF in the dark block
//   the light contrast floors hold on the new grounds (same pairs as today)
// contact.css.test.js:153 → 'leaves the subjects to the theme' (no data-theme selector in contact.css)
// about/projects hydration → 'hydrates over the dark theme with no error' (data-theme="dark")
```

- [ ] **Step 3:** Run `npx vitest run --maxWorkers=2 src/utils src/shell src/root.test.jsx src/styles src/pages/contact src/pages/about src/pages/projects`. Expected: FAIL on the rewritten cases.
- [ ] **Step 4: Implement**
  - **`theme.js`:** the values above. `THEME_SCRIPT` reads only `ksm-theme-2`, inside a try/catch.
  - **`ThemeSwitch`:**
    - `LABEL = { light: 'Тъмна тема', dark: 'Светла тема' }`
    - `serverTheme = () => 'light'`
    - the next theme is `theme === 'dark' ? 'light' : 'dark'`
  - **`shell.css:216`:** the disc keys on `[data-theme="dark"]`.
  - **`root.jsx`:** `CRITICAL_CSS` and the meta, as tested; then the manifest.
  - **`index.css`:** reorder the blocks and add `.paper`.
  - **Clean-up:**
    - delete `contact.css`'s light copy;
    - `sweep.mjs` imports `THEME_KEY`;
    - smoke's focus-ring check reads the computed `--ivory` instead of the ivory literal.
- [ ] **Step 5:**
  1. Run the full suite → PASS.
  2. Run `npm run lint` → clean.
  3. Run `npm run build && npm run smoke` → `smoke: PASS`.
- [ ] **Step 6:** Commit `feat(theme): light by default, dark on the switch under a new key`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- `sweep.mjs` imports `THEME_KEY` and passes it into `page.evaluateOnNewDocument` as an argument: the in-page function can't see the module's imports.

### Task 2: A lightness sweep per section

**Files:**
- Create: `scripts/sweep/lstar.mjs`, `scripts/sweep/lstar.test.mjs`, `scripts/sweep/lightness.mjs`
- Modify: the roots of `src/shell/EuLine.jsx`, the EU poster section (`src/pages/home/`) and `src/components/ui/VideoBand.jsx` get `data-lightness="exempt"`

**Interfaces, produced:**
- `lstarOf(r, g, b): number`: sRGB to CIE L* (D65).
- `meanLstar(rgba: Uint8Array): number`: the mean L* of the pixels.
- `node scripts/sweep/lightness.mjs [--route <path>]… [--width 390|1440]… [--theme light|dark]`:
  - It serves `build/client` itself: it spawns `scripts/smoke/static-server.mjs` on a free port.
  - For each route, it opens Chrome with empty storage and `sessionStorage ksm-intro=1`.
  - It scrolls each `header.hdr`, `main > *`, `footer`, `.ps` and `.up` into view, waits for their images, and screenshots the element.
  - It prints `lightness: <route> <width> <selector> L* <n>`.
  - In the light theme, it exits 1 when a box averages under L* 55, unless the box is inside `[data-lightness="exempt"]`.
  - **Routes:**
    - the 13 routes of `MUST_BE_V2`;
    - `/projects/golden-residence/block-a?floor=5`;
    - `/projects/golden-residence/block-a?floor=5&unit=А%20502`.

- [ ] **Step 1: Test.**
  - `lstarOf(255, 255, 255)` is 100 ± 0.1.
  - `lstarOf(0, 0, 0)` is 0.
  - `lstarOf(0xF6, 0xF2, 0xEA)` is 95.6 ± 0.3.
  - `lstarOf(0x0E, 0x0D, 0x0B)` is 3.7 ± 0.2.
  - `meanLstar` of one white pixel and one black pixel is 50.
- [ ] **Step 2:** Run `npx vitest run scripts/sweep/lstar.test.mjs`. Expected: FAIL.
- [ ] **Step 3:** Implement `lstar.mjs` and `lightness.mjs` (in-page code carries `/* global document, getComputedStyle, window */`).
- [ ] **Step 4:** Tests PASS. Then run `npm run build && node scripts/sweep/lightness.mjs`. Expected: FAIL, listing today's dark boxes.
  - Paste that list into the results note: it is the work list for Tasks 9–18.
- [ ] **Step 5:** Commit `test(sweep): measure every section's lightness`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- `MUST_BE_V2` isn't exported from `scripts/check-dist.mjs`, which runs its checks on import. Move the list into a module with no side effects, `scripts/routes.mjs` (`export const MUST_BE_V2`), and import it in both `check-dist.mjs` and `lightness.mjs`.
- The exemptions follow spec §5.8's exception rows: `data-lightness="exempt"` goes on `src/shell/EuLine.jsx`, the EU plates of `src/routes/eu-proekt.jsx` and `src/components/ui/VideoBand.jsx`. Home's EU poster (`src/pages/home/EuPosterSection.jsx`) is measured like any other section.

### Task 3: Status colours, by role

**Files:**
- Modify:
  - `src/styles/palette.js`
  - `src/index.css`
  - `src/components/ui/status.css`
  - `src/components/inquiry/inquiry.css:99,101,162`
  - `src/explorer/explorer.css` (the status lines in map 1.1)
  - `src/pages/projects/projects.css:171-174,288-294`
- Test: `src/styles/tokens.test.js`, and the CSS tests that pin those lines (`grep -l "status-" src/**/*.css.test.js`)

**Interfaces, produced:**
- **Tokens by role:**
  - `--status-{free,reserved,sold,blocked}`: marks (bars, swatches, outlines, dots).
  - `--status-{free,reserved,sold}-ink`: status text.
  - `--status-{free,reserved,sold}-bg`: chip grounds.
- **In the dark theme:**
  - `-ink` is the dark mark.
  - `-bg` is the dark mark blended 18 % over `#1A1714`, written as hex.
- **Badges (used in Task 8):**
  - Grounds: free `--status-free-ink`, reserved `--status-reserved`, sold `--status-sold`, blocked `--status-blocked`.
  - Text: white, except `var(--ivory)` on reserved.
- **Both palettes** gain the six `-ink` and `-bg` keys, key for key.

- [ ] **Step 1: Tests**

```js
it('shows reserved in yellow in both themes, never orange')
// LIGHT 'status-reserved' #D9A40B, PALETTE #E8B931; no #E9953F, #B0621A or #C06E1C in any src/**/*.css
it('gives status text 4.5:1 on paper, card and its own chip ground')
it('gives free, sold and blocked marks 3:1 on paper; reserved stays yellow')
// reserved > 1.9 on paper, with the comment: yellow is the client's (§5.7); its marks always sit by a word or a glyph
it('gives every badge 4.5:1') // white on #17673D, #BE3B31, #7A756B; #17140F on #D9A40B
it('derives the dark -ink and -bg from the dark marks') // -bg === blend(mark at .18 over '#1A1714')
// the CSS tests: chips use -ink on -bg; swatches and bars use the mark
```

- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement**
  - Set the values.
  - Give each `var(--status-*)` site in map 1.1 its role: chip and row text → `-ink`; chip ground → `-bg`; everything else → the mark.
  - Leave `gr.css:411-424` and `blockGrid.css:77-90` alone: they go in Tasks 12 and 14.
- [ ] **Step 4:** Tests PASS; `npm run lint` is clean.
- [ ] **Step 5:** Commit `feat(status): green, yellow, red and grey by role, in both themes`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- `gr.css:405-428` (`.park__cells`) styles the parking cells, which stay: give those rules their roles here (marks use the mark tokens). Only `blockGrid.css:77-90` is left alone, for Task 14.
- **Dark text.** `-ink` is the dark mark where the mark reaches 4.5:1 on its own `-bg`, on `umber` and on `onyx`. Sold's mark (#D4574E) reaches only 3.65:1 on its chip ground, so the dark sold `-ink` is #E8776F (5.05:1).
  - Replace the test 'derives the dark -ink and -bg from the dark marks' with one that checks that each dark `-bg` is its mark blended at .18 over #1A1714, and that every dark `-ink` is ≥ 4.5:1 on its `-bg`, on `umber` and on `onyx`. Compute the contrast from the hex values; don't pin it.
- `.paper` carries the six light `-ink` and `-bg` keys too (correction 4: status colours included). Extend the `.paper` test.

### Task 4: The header, ink on paper on every page, with page links on desktop

**Files:**
- Modify:
  - `src/shell/SiteHeader.jsx`
  - `src/styles/shell.css:64-182,554-568`
  - `src/index.css` (drop `.hdr[data-look="overlay"]`)
  - `src/root.jsx:228-238`
  - the handles: `src/pages/Home.jsx:26`, `src/routes/about.jsx:25`, `src/routes/projects.jsx:35`, `src/routes/golden-residence.jsx:30`
  - the four openings' heights: `home.css:119-128`, `gr.css:37-46`, `about.css` `.wl`, `projects.css:18`
- Test:
  - `src/shell/shell.test.jsx:42,162,188,200,233-249,335`
  - `src/styles/shell.test.js:60`
  - `src/shell/prerender.test.jsx:59`
  - `home.test.jsx:128`
  - `gr.test.jsx:358-359`
  - `about.prerender.test.jsx:37`
  - `projects.prerender.test.jsx:40`
  - `tokens.test.js`

**Interfaces, produced:**
- Route handles have no `header` key.
- `<main>` always has `pt-[var(--header-h)]`.
- `header.hdr` has no `data-look`.
- `nav.hdr__nav[aria-label="Основна навигация"]` holds `NAV`'s five links, and `aria-current` comes from `currentFor`.

- [ ] **Step 1: Tests**

```js
it('holds the logo, the five page links, the theme switch, the phone and „Запитване“')
// in the banner: Начало, Продажби, Обекти, За нас, Контакти, in order; each a.hit holds one span
it('marks the current page') // Продажби carries aria-current on /projects/golden-residence
it('is solid ink on paper on every page from the first paint') // no data-look, no overlay at 0 px, on /, /about, /projects, GR
it('starts every page under the header') // #main has pt-[var(--header-h)] on the 13 routes
// shell.test.js: at (min-width: 1100px), .hdr__nav is flex and .hdr__menu is none; below 1100px, the reverse
// the handle tests: no handle has `header`
```

- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: Implement**
  - Remove the overlay. `SOLID_AFTER`/`useScrolledPast` stay only if `shell.css` still reads `data-scrolled` (lines 423, 603, 609).
  - Style the links like the mockup: 16.5 px, weight 500; the current page has a 1.5 px brass underline.
  - Each opening's height becomes `calc(<today's height> - var(--header-h))`.
- [ ] **Step 4: Verify**
  1. Tests PASS.
  2. Run `npm run build && npm run check:dist`: every route is OK. Write each route's room and the links' cost into the results note.
  3. With `node scripts/smoke/static-server.mjs build/client 4400` running, run `node scripts/sweep/sweep.mjs --base http://127.0.0.1:4400 --theme light`. Expected: no "crowded header".
- [ ] **Step 5:** Commit `feat(header): page links on desktop, solid on every page`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- Remove `header` from every route handle and from `DEFAULT_HANDLE` (11 handles and the default), not only the four overlay ones. Rewrite the four tests that pin `header: 'solid'`: `src/pages/mnogofamilna/mn.test.jsx:439`, `src/routes/not-found.test.jsx:120`, `src/pages/contact/contact.test.jsx:95`, `src/routes/eu-proekt.test.jsx:94`.
- Pin each opening's new height (`calc(… - var(--header-h))`) in its page's CSS test (`home.css.test.js`, `gr.css.test.js`, `about.css.test.js`, `projects.css.test.js`), so the later tasks that rewrite those rules can't lose it.

### Task 5: The sixteen sheets, as images

**Files:**
- Create:
  - `scripts/plans/transforms.json`: a copy of `transforms` from `C:/ksm-stroy/golden-residence/src/data/explorer/floors.json`
  - `scripts/plans/lib.mjs`, `scripts/plans/lib.test.mjs`
  - `scripts/plans/crops.mjs`
  - `src/data/images/gr-sheets.test.js`
- Modify:
  - `scripts/images/sources.json` (16 entries)
  - generated: `public/img/gr-sheet-*`, `src/data/images/gr-sheets.json`

**Interfaces, produced:**
- **`lib.mjs`:**
  - `toNorm([x, y], sheetW)`: × 1200 / sheetW.
  - `fromNorm([X, Y], sheetW)`.
  - `applyFit([X, Y], { s, tx, ty })` and `invertFit`: a missing fit is the identity.
  - `loadInk(file) → { width, height, dark(x, y) }`: flattened on white; dark means an RGB mean < 125.
  - `SHEETS`: the 16 source paths keyed `'А-1'`…`'Б-8'`. Б1 comes from `architectures-b/`.
- **`gr-sheets.json`:** the keys `gr-sheet-a1` … `gr-sheet-b8`. Each is served at its crop's own width (`widths: []`).
- **The crop rule:**
  - There is one rectangle per block in normalized space (`CROP.А`, `CROP.Б` in `crops.mjs`), read by hand off А5 and Б5.
  - It covers the building, its dimension lines and its axis bubbles, and none of the title block, the apartment table or the key plan.
  - To reach a floor, it goes through `invertFit` with the block's 5th-floor fit, then that floor's `applyFit` (from `transforms.json`); it is clamped and rounded.
  - **The crops are frozen** in `sources.json` once this task commits. `crops.mjs` is not rerun after that: a new crop would change the image, and every outline sits on the image.

- [ ] **Step 1: Tests**
  - `lib.mjs`:
    - `fromNorm(toNorm(p))` and `invertFit(applyFit(p))` return p within 0.01 px.
    - The А5 crop maps onto itself.
  - `gr-sheets.test.js`: 16 ids; each `widths` equals `[w]`; `w` ≤ its source's width.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3: `crops.mjs`**
  - It writes the 16 entries into `sources.json`: `{ id, group: 'gr-sheets', src, crop, widths: [], quality }`.
  - It writes `scripts/.preview/plans/crops.jpg`: the 16 crops as tiles.
- [ ] **Step 4: Quality.**
  1. Write `scripts/.preview/plans/quality-a5.png` and `quality-b5.png`. Each shows 1:1 crops of А502's / Б502's printed areas: from the PNG, and from WebP at q 74, 82 and 90.
  2. Pick the lowest q whose digits match the PNG by eye.
  3. Set `quality: { webp: Q, avif: Q }`.
- [ ] **Step 5:**
  1. Run `npm run images`: 32 files are written.
  2. Tests PASS.
  3. In `crops.jpg`, none of the 16 shows a sliver of the table or a cut dimension line.
- [ ] **Step 6: Measure.** Read the printed digits' height in sheet pixels on А5 and Б5 (1:1 crops). Write it to the results note as `digitPx` per block, with each sheet's width and WebP size.
- [ ] **Step 7:** Commit `feat(plans): the sixteen floor sheets, cropped to the building`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- `SHEETS` names both irregular sources explicitly:
  - А1 is `src/assets/продажби/project 2/architecture-a-floor-1.png`, at the folder's root (А2–А8 are in `architectures-a/`).
  - Б1 is `src/assets/продажби/project 2/architectures-b/architecture-b-floor-1.png`. The root's file of that name is a 118-byte stub.

### Task 6: Outlines and badges (Gate A)

**Files:**
- Create:
  - `scripts/plans/template-a.json`: the mockups' `js/data.js` → `outlines['А5']`, and `js/mock.js` → `BADGE_AT['А']`, in А5's pixels
  - `scripts/plans/template-b.json`
  - `scripts/plans/overrides.json`
  - `scripts/plans/outlines.mjs`
  - `scripts/plans/fits.json`: the А1 and Б1 fits. `outlines.mjs` prefers it to `transforms.json`, which stays as Task 5 left it.
  - `src/data/maps/golden-residence.sheets.json` (generated)
  - `src/data/maps/golden-residence.sheets.test.js`
- Modify:
  - `scripts/plans/lib.mjs` (adds `wallCentre`, ported from the mockups' `snap.mjs`, and `fitSearch`)
  - `src/data/maps/mnogofamilna.floors.json` (badges)

**Interfaces, produced:**
- **`golden-residence.sheets.json`.** Its coordinates are the **cropped** sheet's pixels, using the crop from `sources.json`, the one source:

```json
{ "А-5": { "image": "gr-sheet-a5", "width": 1700, "height": 1100, "digitPx": 8,
           "units": { "01": { "polygons": [[[x, y], …]], "badge": [x, y] }, … } }, … }
```

  A floor's `digitPx` is its block's measured value (Task 5) × that sheet's width ÷ the 5th floor's width.
- **Многофамилна's 8 shapes** gain `"badge": [x, y]` on their 1200 grid.
- **`outlines.mjs [--floor А-5] [--mn]`.** Per floor:
  - It carries the template through normalized space and the fit to sheet pixels.
  - It moves each axis-aligned edge to its wall's centre:
    - it searches ±12 px;
    - it applies moves ≤ 8 px and flags bigger ones;
    - it keeps "no wall" edges where they are.
  - It applies `overrides.json` last: per floor and suffix, a polygon or a badge, in sheet pixels.
  - It subtracts the crop and writes the data.
  - It draws `scripts/.preview/plans/check-<floor>.jpg` over the **encoded** WebP: outlines 3 px, badges as pills.
  - It writes `snap-report.txt`: every edge's offset, and one line per floor, such as `А-5: 96 edges, median 0.2 px, max applied 2.6 px, 3 no wall, 0 flagged`.
  - `--mn` does the same for Многофамилна's typical drawing.

- [ ] **Step 1: Tests**

```js
it('holds the sixteen floors, А-1 to Б-8')
it('gives each floor the units 01–12, each with one outline and one badge')
it('keeps every point and badge inside its sheet') // against gr-sheets.json's w × h
it('puts each badge in the corridor: never more than 10 px inside an apartment, and within 160 px of its own')
// snapping moves edges up to 8 px and some anchors clear their neighbours by 5–7 px; hence the 10 px tolerance
it('lets no two outlines overlap more than 6 px deep') // overlap area on a 2 px grid ÷ the longer side of the bbox intersection
it('draws simple polygons') // ≥ 4 points, no self-crossing, area > 0
it('gives each of Многофамилна's 8 shapes a badge')
```

- [ ] **Step 2:** Run the tests. Expected: FAIL (the file is missing).
- [ ] **Step 3:** Implement `outlines.mjs` and the `lib.mjs` additions.
- [ ] **Step 4: By hand, block А's template.**
  1. Re-read А_03's top edge on А5 at 1:1 (on every floor it is 9 px off, a tracing error) and fix it in `template-a.json`.
  2. Run `--floor` on А-2 … А-8. Expected for each: median ≤ 0.3 px, no applied edge over 3 px.
  3. **А510's badge.** The mockup's hand fix, [1352, 878], lies 14 px inside А511's traced outline (x 1156–1382, y 656–892), so the test fails on it. Read that spot on А5 at 1:1 and decide:
     - if the sheet prints „А 510“ there, that spot is corridor, and А511's outline goes back to its walls;
     - otherwise, move the badge to the nearest clear corridor spot.

     Gate A shows the result.
- [ ] **Step 5: The А1 and Б1 fits.**
  1. Run `fitSearch(template, sheet)` over s 0.985–1.015 (step 0.0005) and tx, ty −24…24 (step 0.5, normalized px), minimizing the median edge-to-wall offset.
  2. Write the results into `fits.json`.
- [ ] **Step 6: By hand, block Б's template.**
  1. Mirror А's template and fit it to Б5 with `fitSearch`.
  2. Move each vertex onto Б5's wall centres, reading 1:1 crops.
  3. Apply §5.6.2's terrace rule: a terrace or loggia reachable only from one apartment belongs to it.
  4. Place the badges on Б5's corridor labels.
  5. Save `template-b.json`.
- [ ] **Step 7: By hand, floor 1.** Write overrides for А1's and Б1's terraces and their `11` corner, from their own sheets.
- [ ] **Step 8: Run every floor and `--mn`.**
  1. Iterate on the overrides until no edge is flagged, and every applied edge is ≤ 3 px except along railings (each "no wall" edge is a railing on its check sheet).
  2. Add Многофамилна's badges at the drawing's printed labels А1–А8.
- [ ] **Step 9:** Tests PASS. Commit `feat(plans): outlines and badges for every Golden Residence floor`.
- [ ] **Step 10: STOP, Gate A.**
  - Show the user:
    - the 17 check sheets: the contact sheet `scripts/.preview/plans/check-all.jpg` and the per-floor files;
    - the report's summary lines.
  - Wait for their OK.
  - A correction regenerates only the data.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- **А510's badge.** Spec §5.6.2 fixes it at [1352, 878]. Prefer the branch of Step 4.3 that keeps it there, by bringing А511's outline back to its walls. Only if the sheet shows the spot is inside А511 does the badge move; then record it in the results note as a spec correction, and Gate A shows it.
- `outlines.mjs` also writes `src/data/maps/golden-residence.a5.json`: the А-5 entry alone (`{ image, width, height, digitPx, units }`), so the 404's drawing (Task 7) never imports all sixteen floors. The data test checks that it equals the А-5 entry.
- **Step 10 (Gate A) is the controller's.** Stop after Step 9's commit, with the check sheets, `check-all.jpg` and `snap-report.txt` in `scripts/.preview/plans/`, and report. The controller shows them to the user.

### Task 7: Plans per floor

**Files:**
- Modify:
  - `src/explorer/plans.js`
  - `src/explorer/projects/gr.plans.js`
  - `src/explorer/projects/mn.js:93-102`
  - `src/explorer/projects/mn.plans.js`
  - `src/data/maps/mnogofamilna.floors.json` (`appliesTo.floors` becomes 2–9)
  - `src/explorer/PlanStage.jsx:200,301,331,393`
  - `src/explorer/UnitPanel.jsx:137`
  - `src/explorer/FloorPanel.jsx`, `src/explorer/FloorSheet.jsx`
  - `src/pages/mnogofamilna/MnBlockPage.jsx:150`, `src/pages/mnogofamilna/FloorRows.jsx`
  - `src/pages/notfound/LostPlan.jsx:35` (takes `gr-sheet-a5`)
  - `scripts/validate-maps.mjs`
  - `scripts/images/sources.json` (drop `plan-a`, `plan-b`)
- Delete: `src/data/maps/golden-residence.floors.json`, `public/img/plan-a-1200.*`, `public/img/plan-b-1200.*`
- Test:
  - `src/explorer/plans.test.js`
  - `geometry.test.js:90`
  - `PlanStage.test.jsx:146`
  - `UnitPanel.test.jsx:151,396`
  - `mn.test.jsx:175-206`
  - `src/assets.test.js:13`
  - `not-found.prerender.test.jsx:122`

**Interfaces, produced:**

```ts
plansOf(project): Readonly<Record<FloorKey /* 'А-5' */, Plan>>   // an entry for every floor of the project
Plan = { drawing: string | null, imageWidth: number, imageHeight: number, pxPerUnit: number, shapes: Shape[], areas: boolean,
         note: string | null, digitPx: number | null, unitNumber, floorMeta, floorWord, own, className }
Shape = { type: 'apartment', unitSuffix: string, polygons: number[][][], badge: [number, number] | null }
```

`pxPerUnit` is the drawing's pixels per grid unit. Tasks 9 and 10 pass it to `usePlanZoom`.

- **Golden Residence:**
  - `drawing` is `drawingOf(gr-sheets[image])`.
  - `imageWidth` and `imageHeight` are the sheet's w and h.
  - `pxPerUnit` is 1.
  - `areas` is true; `note` is null.
- **Многофамилна, А-2…А-9:**
  - `mn-plan-drawing` (the 1748 WebP), on the 1200 × 618 grid; `pxPerUnit` is 1748 / 1200.
  - `digitPx` is null: the 12 px rule is Golden Residence's.
  - `areas` is true.
  - `note`: „Разпределение на типов етаж (етажи 2–9) по архитектурния проект“.
- **Многофамилна, Б-2…Б-9:**
  - `mn-plan-line`; `pxPerUnit` is 2; `areas` is false; `className` adds `plan--line`.
  - `note`: „Планът на блок Б с площите на стаите предстои.“
- **А-10 and Б-10:**
  - `drawing` is null; `shapes` is `[]`.
  - `note`: „Планът на таванския етаж с площите на стаите предстои.“
- **Every consumer** reads `plans[floorKey(block, floor)]`.

- [ ] **Step 1: Tests**

```js
it('gives each Golden Residence floor its own sheet')
// plans['А-5'].drawing === '/img/gr-sheet-a5-<w>.webp'; plans['А-1'] has another; 12 shapes on each
it('gives Многофамилна's block А floors 2–9 the typical drawing and its caption')
it('gives block Б floors 2–9 the line art without areas, and its line')
it('gives the attic no drawing, and its line')
// PlanStage and UnitPanel show gr-sheet-a5's drawing under floor 5; LostPlan shows gr-sheet-a5
```

- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Tests PASS. Run `npm run images` (plan-a/b are dropped); the assets test PASSes.
- [ ] **Step 5:** Commit `feat(plans): each floor on its own sheet; the attic has none`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- **The 404 is redrawn here**, not in Task 18, because this task deletes the data it is drawn from.
  - `LostPlan.jsx` takes `gr-sheet-a5` with `src/data/maps/golden-residence.a5.json` (Task 6): its view box is the sheet's w × h, and its outlines are А-5's polygons. `notfound.css`'s frame follows.
  - Rewrite `src/routes/not-found.prerender.test.jsx` (it imports `golden-residence.floors.json` at line 8) and `src/pages/notfound/notfound.css.test.js` to match.
  - `npm run check:dist` stays OK on `/404`. Task 18 only restyles.
- Also in this task:
  - `src/explorer/FacadeSurfaces.jsx:43,69` (`plans[block]` becomes `plans[floorKey(…)]`);
  - `src/explorer/geometry.test.js:3` and `:90-93`, which import the deleted `floors.json`;
  - `src/explorer/mn.engine.test.jsx` ≈118-139.

### Task 8: The plan: outline, tint, badge, zoom

**Files:**
- Create: `src/explorer/usePlanZoom.js`, `src/explorer/usePlanZoom.test.jsx`
- Modify:
  - `src/explorer/PlanSvg.jsx`
  - `src/explorer/planGeometry.js` (adds `frameUnit` and `PANEL_PLAN_1440`)
  - `src/explorer/explorer.css` (the plan rules)
- Test: `src/explorer/PlanSvg.test.jsx`, `geometry.test.js`, `explorer.css.test.js` (the plan rules)

**Interfaces, produced:**

```ts
usePlanZoom({ fit: Box, pxPerUnit = 1, readable = null, resetKey })
  → { box: Box, scale: number /* CSS px per drawing px */, zoomIn(), zoomOut(), fitAll(), svgRef, handlers }
frameUnit(bbox, view: { w, h }, { margin = 24, max = 2 } = {}) → { box: Box, scale: number }
PANEL_PLAN_1440 = { w: 800, h: 836 }   // the apartment view's plan column at 1440 × 900 (pinned in Task 10)
```

**The zoom:**
- The minimum is the fit, and the maximum is 2 CSS px per drawing px.
- `zoomIn` → `min(max, max(scale × 1.5, readable ?? 0))`; `zoomOut` ÷ 1.5, down to the fit.
- The wheel zooms × 1.25 per 100 px of deltaY, around the pointer.
- A drag over 4 px pans and swallows the click. Two pointers pinch.
- A new `fit` keeps the level relative to the fit, and the centre as a fraction of the fit box. A new `resetKey` fits.

**PlanSvg:**
- It has no `<pattern>` and doesn't import `PALETTE`.
- `g.u[data-status]` gets `--st` and `--tint` from CSS: free .13, reserved .16, sold .09, blocked .10, plus .08 under hover or focus.
- `path.u-shape` is stroked `var(--st)` at 3 px, with `vector-effect: non-scaling-stroke`.
- `text.u-label` goes.
- **The badge,** `g.u-badge`:
  - It sits at `shape.badge`, with `transform="translate(x y) scale(k)"`, where k is viewBox units per CSS px.
  - It is a 28 px pill holding `unitNumber(unit)` in 14 px bold, with Task 3's grounds and text.
- **Shapes and units that don't match:** a shape with no unit gets a 1 px `--stone` outline, no badge and no button; a unit with no shape adds nothing.
- `.plan--line image { filter: brightness(0); opacity: .55 }`.

- [ ] **Step 1: Tests**

```js
it('outlines each apartment in its status colour, 3 px on screen, with no pattern')
it('tints free .13, reserved .16, sold .09, a little more under hover or focus') // explorer.css.test
it('puts each number on a badge at the sheet's corridor label, and names the apartment with its status')
it('keeps the badge the same size on screen when the plan zooms') // the viewBox halves → scale(k) halves
it('draws an outline with no unit in grey, with no badge and no button; a unit with no outline adds nothing') // RF 3
it('opens fitted and steps ×1.5 up to 2 CSS px per drawing px')
it('reaches the readable scale in one „+“') // fit .8, readable 1.5 → 1.5
it('zooms on the wheel around the pointer without scrolling the page') // preventDefault is called
it('pans on a drag, and a drag that ends on an apartment opens nothing') // RF 5
it('pinches with two pointers')
it('keeps the level and the centre across sheets of different size, and fits again on a new block') // RF 5: А-5 → А-1
it('frames every Golden Residence apartment at 1440 × 900 so its digits reach 12 px')
// for all 192: frameUnit(bbox, PANEL_PLAN_1440).scale × digitPx ≥ 12; if a Б apartment misses, lower the margin to 12 px before touching the layout
```

- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Tests PASS.
- [ ] **Step 5:** Commit `feat(plans): outlined, badged, zoomable sheets`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- **The drag threshold** is `TAP_TOLERANCE` by pointer type, from `src/components/explorer/useZoomPan.js` (mouse 4, touch 8, pen 6), not a flat 4 px. Building `usePlanZoom` on `useZoomPan` itself is your call: it serves only a dev page and steps by 1.2. The values pinned in this task stand.
- **Patterns and badges.** The patterns go here, in every mode (correction 7 is amended). Badges draw only in `stage` mode: the approved apartment view has none (Task 10), and `mini` keeps its outlines without badges until Task 15 deletes it.
- **Badge size and place** (added after Task 6; it replaces "the same size on screen" above). When a floor opens at 1440 × 900, the corridor badges are as little as 1.7 px apart, so on a smaller plan they would overlap. `badgeFit(k, plan)` in `planGeometry.js` returns `{ size, at }`, where k is viewBox units per CSS px:
  - `full = Math.min(960 / plan.imageWidth, 800 / plan.imageHeight)`, in CSS px per unit: the opening size at which `golden-residence.sheets.test.js` keeps the badges clear of each other.
  - `size = Math.min(1, 1 / k / full)`. At .78 or more (digits of 11 px and up), `at` is `'label'`: the badge sits at `shape.badge`, `size` times its full size.
  - Smaller still (phones, small laptops), it is `{ size: 1, at: 'middle' }`: each badge sits at its shape's `label`, full size. The printed areas are under 4.5 px tall there, so it hides nothing readable. Zooming in takes the badges back to the corridor.
  - So `labelPoint` stays. Among equally deep points it takes the one nearest the middle of the polygon's box, so that apartment 12's number is centred.
  - Tests, in place of 'keeps the badge the same size on screen when the plan zooms':

```js
it('keeps the badge the same size on screen from the opening size up') // the viewBox halves → scale(k) halves
it('shrinks the badges with the plan below the opening size, down to 11 px digits')
it('puts each number in the middle of its apartment on a phone, and back at its label once zoomed in')
it('fits each number inside its apartment, clear of the others, on a sheet 366 px wide') // all 16 floors, and Многофамилна
```
- **Многофамилна and missing data.**
  - `plan--mn`'s .42 dim goes on paper.
  - A unit whose status is unknown (no data) draws in the blocked grey with no tint, stays a button and keeps today's accessible name.
  - A null badge draws nothing.
- **Tests and dead code.** Rewrite `src/explorer/mn.engine.test.jsx:123`, which reads `.u-label`. Remove `labelPoint` (planGeometry) and planMotion's `.u-label` handling if nothing else uses them.

### Task 9: The floor view

**Files:**
- Modify: `src/explorer/PlanStage.jsx`, `src/explorer/ExplorerDialogs.jsx`, `src/explorer/explorer.css` (`.ps`), `src/explorer/floorParam.js` (adds `floorHref`)
- Test:
  - `src/explorer/PlanStage.test.jsx`
  - `explorer.css.test.js:139-264`
  - `floorParam.test.js`
  - `mn.test.jsx:175-206`
  - `scripts/smoke/smoke.mjs:182-218,1259-1308`

**Interfaces:**
- Consumed:
  - `plans[floorKey]` from Task 7;
  - `PlanSvg` and `usePlanZoom` from Task 8.
- Produced:
  - `floorHref(projectId, letter, floor)` → `/projects/<projectId>/<block id>?floor=<floor>`, using `PROJECT_BLOCKS`.
  - `PlanStage({ …today's props, blockHref = null })`. On a block route, `ExplorerDialogs` passes `blockHref = (letter, floor) => floorHref(project.id, letter, floor)`.

**Layout** (mockup `2-floor.html`):
- **Root.** `div.ps`, without `.dark`.
- **The bar:**
  - `button.ps__close`: „Към сградата“.
  - `h2.ps__title`: „Блок А · <em>Етаж 5</em>“; the attic reads „Блок А · <em>Етаж 10</em> · тавански“.
  - `p.ps__meta`:
    1. `floorMeta` and „ · “, where there is one;
    2. „12 апартамента: 4 свободни, 2 резервирани, 6 продадени“: free always, `—` before the data; reserved, sold and „N блокиран(и)“ only when > 0;
    3. „ · по данни към …“ when the data is dated.
- **`.ps__ctl`:**
  - The block switch: buttons with `aria-pressed`. On a block route, a link to the other block's `?floor=`.
  - The floor buttons: `role="group"` „Етаж“, one per floor, `aria-pressed` on the open one. The attic's is named „Етаж 10, тавански“.
  - `output.sr-only[aria-live="polite"]`: „Блок А, етаж 5“.
  - PageUp and PageDown still step.
- **The plan, `.ps__plan.paper`:**
  - PlanSvg in stage mode, with `usePlanZoom({ fit: [0, 0, plan.imageWidth, plan.imageHeight], pxPerUnit: plan.pxPerUnit, resetKey: block })`, so it opens fitted to the whole sheet.
  - `.ps__zoom`: „+“ (named „Увеличете плана“), „−“ („Намалете плана“) and „Целият план“.
  - `plan.note` sits under the plan.
- **The side, `.ps__side`:**
  - StatusCounts: free, reserved and sold, plus blocked when > 0.
  - `table.utable`, with the headers „Апартамент“, „Вид“, „Обща площ“, „Статус“. Rows work as today.
  - `p.ps__foot`, only when `plan.areas`: „Цифрите в стаите на плана са площите им в м² по архитектурния проект; увеличете с +, за да ги прочетете отблизо.“
- **No drawing** (`drawing === null`): no PlanSvg. `.ps__plan` holds the note, and the side spans the width.
- **Removed:** the Inspector, the stepper and `.ps__hint`.
- **Motion and loading:**
  - `morph()` animates to the floor view's computed background.
  - Once the sheet loads, the floors above and below prefetch (`new Image().src`).
- **Phones (≤ 900 px):**
  - the plan full width under the bar;
  - the table below it;
  - the floor buttons scroll sideways.

- [ ] **Step 1: Tests**

```js
it('names the floor and counts it: „12 апартамента: 4 свободни, 2 резервирани, 6 продадени“')
it('counts a blocked apartment, „1 блокиран“')
it('offers floors 1–8 as buttons, the open one pressed; a click and PageUp/PageDown move')
it('names the attic „Етаж 10, тавански“') // Многофамилна
it('switches block in place on the project page, and links to /projects/golden-residence/block-b?floor=5 on block А's page')
it('shows the floor's own sheet with three zoom buttons')
it('lists „Апартамент“, „Вид“, „Обща площ“, „Статус“, and a row opens its apartment')
it('says what the digits are, only under a drawing that prints them')
it('shows the attic's counts and table with its line, and no drawing') // RF 4
it('shows block Б's line art with its line') // Многофамилна Б-5
it('is light, and sets the sheet on paper in the dark theme') // no .dark; .ps__plan.paper
// floorParam.test.js: floorHref('mnogofamilna-sgrada', 'Б', 10) === '/projects/mnogofamilna-sgrada/block-b?floor=10'
// kept: the focus timing, Escape and the trap, covered/inert, the afterimage, the crossfade
```

- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement, and update smoke's selectors.
- [ ] **Step 4: Verify**
  1. Tests PASS.
  2. `npm run build && npm run smoke` → PASS.
  3. `node scripts/sweep/lightness.mjs --route "/projects/golden-residence/block-a?floor=5"` → `.ps` passes.
  4. **The yellow outline (§5.7).** Open a floor with a reserved apartment, fitted and zoomed, and check that its outline reads on the sheet's pastel rooms. If it doesn't, add the fallback halo under every outline: a 1 px `rgba(23, 20, 15, .45)` stroke. Note the result in the results note.
- [ ] **Step 5:** Commit `feat(explorer): the floor view on its own sheet, light`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- **The floor view keeps `StatusLegend` for good**, in `.ps__side` above the counts. `tests/contracts/availability.test.jsx:84-102` reads the legend inside the open dialog.
- Also rewrite `src/explorer/useExplorerState.test.jsx:56`, `src/explorer/ExplorerContext.stage.test.jsx:83` and `src/explorer/explorer.css.test.js:270`.
- **`blockHref`.** ExplorerDialogs learns the route's block through the explorer context. Add `src/explorer/ExplorerContext.jsx` to this task: pass `routeBlock`, or use an existing route-matching helper if there is one.
- **`morph()`.** Only its end colour changes, to the floor view's computed background. The morph itself goes in Task 15.

### Task 10: The apartment view

**Files:**
- Modify: `src/explorer/UnitPanel.jsx`, `src/explorer/explorer.css` (`.up`)
- Test: `src/explorer/UnitPanel.test.jsx`, `explorer.css.test.js`, `mn.engine.test.jsx:142-185`

**Layout** (mockup `3-apartment.html`):
- **Root.** `div.up`, without `.dark`; scrim `rgba(40, 34, 26, .38)`.
- **The plan, `.up__l.paper`:**
  - PlanSvg in crop mode with `usePlanZoom({ fit: frameUnit(shape.bbox, measured).box, pxPerUnit: plan.pxPerUnit, readable: plan.digitPx ? 12 / plan.digitPx : null, resetKey: unit.id })`.
  - The sheet is veiled outside the apartment: `path.u-veil`, even-odd, `var(--onyx)` at .72.
  - Only the open apartment is outlined (no tint) and badged.
  - `.up__zoom`: „+“, „−“, „Целият апартамент“.
  - `.up__cap`:
    - Golden Residence: „Разпределение по архитектурния проект, блок А, етаж 5. Цифрите в стаите са площите им в м².“
    - Многофамилна: `plan.note`.
    - No drawing: the note alone.
  - Многофамилна's own plans keep their switch.
- **The facts, `.up__r`:**
  - `p.up__id`: „А <em>502</em>“ and the StatusChip.
  - `p.up__sub`: „Блок А · Етаж 5 · Тристаен“, plus „ · Изложение: …“ where given.
  - `dl.up__dl`: Обща площ (large), Застроена площ, then Идеални части and Цена where given.
  - `.up__date` and `.up__note`.
- **Actions,** where today's ACTIONS offers the inquiry:
  - the Button „Изпратете запитване за А 502“ (`onInquire`, unchanged);
  - `a.up__call[href="tel:…"]`: „Обадете се: +359 887 886 166“, from `PRIMARY_PHONE`.

  Previous and next work as today.
- **Sizes:**
  - At 1440 × 900 the plan column is at least `PANEL_PLAN_1440`.
  - On phones the view is full-screen: the plan first, fitted to the apartment's width, then the facts, then a sticky inquiry.

- [ ] **Step 1: Tests**

```js
it('shows the apartment on its floor's sheet, the rest veiled, outlined in its status colour without a tint')
it('opens framed so the digits reach 12 px at 1440 × 900') // ResizeObserver stub 800 × 836: scale × digitPx ≥ 12
it('reaches 12 px digits in one „+“ at 390 px') // stub 366 × 420
it('captions the plan „Разпределение по архитектурния проект, блок А, етаж 5. Цифрите в стаите са площите им в м².“')
it('gives „Блок А · Етаж 5 · Тристаен“, Обща площ, Застроена площ and Идеални части from the sheet')
it('offers „Изпратете запитване за А 502“ and „Обадете се: +359 887 886 166“ for a free apartment, and neither for a blocked one')
it('shows an attic apartment's facts and the line, with no plan') // RF 4
it('is light, and sets the sheet on paper in the dark theme')
// explorer.css.test: at 1440 × 900, the .up grid gives the plan column at least 800 × 836
```

- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4: Verify**
  1. Tests PASS.
  2. `node scripts/sweep/lightness.mjs --route "/projects/golden-residence/block-a?floor=5&unit=А%20502"` → `.up` passes.
- [ ] **Step 5:** Commit `feat(explorer): the apartment view, light and readable`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- `src/pages/mnogofamilna/mn.test.jsx:193-212` (the „План на апартамента“ switch and `.up__date`) stays green, unchanged.
- **No badge on the apartment view's plan** (added after Task 6). "And badged" above is wrong: spec §5.5 and the approved mockup have none, and the frame would cut it on 27 of the 192 apartments (61 on a phone). The sheet's own „А 502“ stays visible under the veil.
- **Copy.**
  - The type word is capitalised („Тристаен“).
  - Every status that offers an inquiry today gets „Изпратете запитване за <label>“.
  - On phones, the sticky inquiry is the same Button.

### Task 11: The floor list

**Files:**
- Create:
  - `src/explorer/FloorList.jsx`, `src/explorer/floorList.css`, `src/explorer/FloorList.test.jsx`
  - `src/explorer/TypeCounts.jsx`: moved from `MnBlocks.jsx:41`; `MnBlocks.jsx` and `MnBuilding.jsx:9` import it from here
- Modify:
  - `src/explorer/projects/gr.js`, `src/explorer/projects/mn.js` (add `perFloor`, 12 and 8, if absent)
  - `src/pages/mnogofamilna/MnBlocks.jsx`, `src/pages/mnogofamilna/MnBuilding.jsx:9` (import `TypeCounts` from its new place)

**Interfaces:**
- Consumed: `floorHref` (Task 9); `useHotFloor`'s return value.
- Produced:

```
FloorList({ project, model, block, onOpen = null, hotState = null })
// a.flr[href=floorHref(project.id, block, floor)][data-k="А-5"], top floor first (GR 8→1, MN 10→2), each holding:
//   span.flr__n „Етаж 5“ (its own text; the attic adds small „тавански“)
//   span.flr__units „12 апартамента“
//   span.flr__bar (one i per status present, flex = its count)
//   span.flr__words
//   span.flr__go „Вижте етажа“
// a plain click, with onOpen set: preventDefault, then onOpen(block, floor, { opener: row })
// pointerenter / focus → hotState.setHot(key, 'mouse' | 'kbd')
```

**The words,** through `statusWord`:
- „4 свободни · 2 резервирани · 6 продадени“;
- „няма свободни“ when none is free;
- „1 блокиран“ when > 0;
- before the data, „— свободни“ and an empty bar.

- [ ] **Step 1: Tests**

```js
it('lists block А's floors 8 to 1, each a link to /projects/golden-residence/block-a?floor=N')
it('says each floor in words, „няма свободни“ when none is free, and counts blocked')
it('splits the bar by status, in proportion')
it('reads „—“ before the data, never 0, and keeps every row a link') // RF 2
it('opens in place with onOpen, and leaves the link to the browser without it')
it('names the attic „Етаж 10“, with „тавански“')
it('keeps „Етаж 3“ as the label's own text') // getAllByText(/^етаж 3$/i)[0] is span.flr__n (the contract's finder)
it('lights its band through hotState, and shows the band's hot floor') // .is-hot
```

- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Tests PASS.
- [ ] **Step 5:** Commit `feat(explorer): a floor list`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- `onOpen` is the explorer's `openFloor(block, floor, unitLabel, meta)`: a row calls `onOpen(block, floor, null, { opener: row })`.
- Rows render React Router's `Link` (an `<a href>`, as `src/pages/projects/FloorLedger.jsx:67` does), so they navigate client-side and still work without JS.

### Task 12: Screen 1 on Golden Residence

**Files:**
- Create: `src/explorer/FloorPicker.jsx`, `src/explorer/floorPicker.css`, `src/explorer/FloorPicker.test.jsx`
- Modify:
  - `src/explorer/Facade.jsx`, `src/explorer/FacadeRails.jsx`
  - `src/explorer/explorer.css` (the facade on paper)
  - `src/explorer/ExplorerSection.jsx`
  - `src/explorer/ExplorerDialogs.jsx:63-66,137-164` (focus goes back to the row)
  - `src/explorer/ExplorerContext.jsx` (the rail's focus becomes the row's)
  - `src/explorer/surfaces.js`
  - `src/explorer/BlockPage.jsx`
  - `src/routes/golden-residence.jsx:50-58`
  - `src/pages/golden-residence/ParkingSection.jsx` and `gr.css` (`.blk__name` moves here from `blockGrid.css:28-34`)
- Delete:
  - `src/pages/golden-residence/BlocksSection.jsx`, with `BlocksSection.test.jsx`
  - `gr.css` 317-350 and 554-555 (411-424 style the parking cells, which stay)
- Test:
  - `ExplorerSection.test.jsx`
  - `Facade.test.jsx`, `Facade.motion.test.jsx`
  - `gr.test.jsx:166-210,349`
  - `gr.prerender.test.jsx:50,106,120`
  - `gr.css.test.js:136-153`
  - `BlockPage.test.jsx`
  - the surfaces and loadSurfaces tests
  - `teaser.test.jsx`
  - `scripts/smoke/smoke.mjs:281-309,1416-1434`

**Interfaces, produced:**

```
FloorPicker({ initialBlock = 'А', routeBlock = null, facadeProject = null })   // reads { project, model, openFloor } from useExplorer()
// facadeProject: the narrowed project the facade draws (Многофамилна's block pages, Task 15); without it, project
// div.fp
//   div.fp__tabs[role=group][aria-label="Блок"]: buttons „Блок А“ + „42 свободни“ with aria-pressed;
//     on a block route, the other block is a Link to its page
//   p.fp__types: TypeCounts, „56 двустайни · 32 тристайни · 8 ателиета“; „— …“ before the data
//   div.fp__grid: Facade + FloorList, sharing one useHotFloor
Facade({ project, model, mode, block, caption, hotState, onOpenFloor })
// 'full' and 'block': today's behaviour, panels included, for Многофамилна's pages until Tasks 14 and 15
// 'picker' (new; only FloorPicker passes it):
//   the other block sits under a paper veil (.7)
//   the selected block's bands: hover → hot; click → onOpenFloor(block, floor)
//   the hot band: brass at .22, with a 2 px brass edge
//   floor numbers beside the bands
//   the whole facade is aria-hidden, with no tab stops
// 'compact' (Home): rails with counts and the caption, as today, on paper
```

**ExplorerSection:**
- `h2` „Изберете <em>етаж</em>“.
- `p.lead`: „Изберете блок, после етаж: ще видите плана на етажа с всеки апартамент и площите на стаите. Наличността е от таблиците на КСМ Строй.“
- Then the legend, StaleNotice and ViewTabs.
- `#ex-visual` holds FloorPicker; `#ex-list` holds UnitList, light.

**The page:**
- Golden Residence's order: top, explorer, sgradata, galeriya, garazhi, kontakti.
- On phones: the tabs, then the selected block's half of the facade as a short strip, then the rows.

- [ ] **Step 1: Tests**

```js
it('heads the section „Изберете етаж“, with the help line and the legend')
it('offers the blocks with their free counts, „— свободни“ before the data, and the selected block's room types')
it('veils the other block and lists the selected block's floors')
it('opens a floor in place from its row, and gives focus back to that row on close')
it('lights a row's band and the band's row')
it('shows the fallback's counts and the stale notice when a block's sheet failed') // RF 2
it('keeps the facade out of the tab order') // aria-hidden, nothing tabbable
// gr.test.jsx: the order ['top','explorer','sgradata','galeriya','garazhi','kontakti']; nothing of the squares (.bgrid, „Два блока“)
// BlockPage.test.jsx: block А's page links „Блок Б“ to /projects/golden-residence/block-b
// teaser.test.jsx: unchanged, and green
```

- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4: Verify**
  1. Tests PASS.
  2. `npx vitest run tests/contracts` → PASS.
  3. `npm run build && npm run smoke` → PASS.
  4. `npm run check:dist` → OK. FloorPicker and FloorList are now first-load JS on Golden Residence, which started 4,468 B under its cap; write its new room into the results note.
- [ ] **Step 5:** Commit `feat(gr): pick a floor from a list beside the facade`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- **The new look is a new mode, `mode="picker"`**, which only FloorPicker passes. `full` (MnHero), `block` (MnBlockPage) and `compact` (Home) keep today's behaviour, panels included, so Многофамилна's tests stay green unmodified.
  - This task deletes no panel file. Task 14 deletes `full`'s old path. Task 15 deletes `block`'s old path, the panels (`FacadeSurfaces`, `FloorPanel`, `FloorSheet`), `mini` mode and the morph.
- **Focus.** Focus return on close tries the row (`a[data-k]`) first, and keeps the rail path that Многофамилна uses until Task 14.
- **`.blk__name`.** Copy it into `gr.css`; the original in `blockGrid.css` stays for MnBlocks until Task 14.
- **Also update:**
  - the rail cases in `src/explorer/useExplorerState.test.jsx`;
  - the panel opening in `src/explorer/ExplorerContext.stage.test.jsx`;
  - `src/pages/golden-residence/gr.prerender.test.jsx:61,78`;
  - smoke's explorer steps (`scripts/smoke/smoke.mjs` ≈999-1170).
- Remove `FloorRange`/`rangeLine` and `.fxp__soldout` if this task leaves them unused.
- **Budget.** The old modes sit beside the new one until Task 15, and Golden Residence started 4,468 B under its cap. If `check:dist` fails, stop and report the overage with a per-module breakdown. Don't trim code to fit.

### Task 12b: The apartments' list and the header in an older reader's sizes

Added on 2026-12-08, between Tasks 12 and 13. „По критерии“ (UnitList) is one of the two ways to an apartment, and its text is 12–14 px, its controls 36 px tall, and its table drops to 12 px on small phones. The audience is older (spec, goal 1).

**Files:**
- Modify: `src/explorer/UnitList.jsx`, `src/explorer/explorer.css` (`.lv`, `.pills`, `.utable` where the list uses it, and their phone rules), and `src/pages/mnogofamilna/mn.css` (the room kept for the list before it loads)
- Modify, for the header: `src/styles/shell.css`, `src/shell/SiteHeader.jsx`
- Test: `src/explorer/UnitList.test.jsx`, the shell's tests, and whatever pins either one's CSS

The list shows in two places: Golden Residence's „По критерии“ and Многофамилна's `#spisak`. Both change together. The floor view's table (`.ps .utable`) is finished: leave it as it is.

**Requirements:**

1. **Sizes.**
   - The filters' labels, the meta line and the footnote are 15 px or more.
   - The pills, the selects and the table's text are 16 px. (Under 16 px, an iPhone also zooms the page when a select takes the focus.)
   - The table's heads are 14 px or more, and so are the status chips.
   - Pills, selects and the sort buttons are at least 44 px tall and 44 px wide.
2. **Words.** Вид reads „Двустаен“, „Тристаен“ and „Ателие“, in the pills and in the table (`typeName`, `src/utils/roomTypes.js`). The filter's values stay the sheet's.
3. **Phones (560 px and below): two-line rows, with nothing hidden.**
   - Line 1: the apartment's number in 20 px, and its chip at the right end.
   - Line 2: its type, area and floor: „Тристаен · 101,48 м² · етаж 5“. Where the sheet gives an exposure, it follows: „· Изток/Юг“. The line may wrap between these parts, never inside one.
   - The three sort buttons stay, in one row above the rows, under „Подредете по“ as a small label or an accessible name.
   - The rows stay rows of a table for assistive technology. Where `display` takes the semantics away, give the roles back.
4. **The scroller.** The table keeps its own scrolling box, but the wheel and a finger go on to the page at its two ends (today `overscroll-behavior: contain` stops them there). On phones the box leaves at least a fifth of the screen's height free, so a thumb always finds the page.
5. **The head's rule** stays while the rows scroll under it: a shadow, as in the floor view, not a collapsed border.
6. **The sold rows** stay dimmed, with their text at 4.5:1 or more in both themes.
7. **Nothing overflows** from 320 px up, nor with a reader's text spacing (WCAG 1.4.12).

**The header** (on every page; the mockup's `css/mock.css:34-46`):

8. **The right group in the mockup's sizes.** „Тъмна тема“, the phone number and „Меню“ are 16 px (14 today). The number is semi-bold, in ink. „Запитване“ is 15.5 px (13 today) and 46 px tall, with a 1.5 px ink border. The bar keeps its height (76 px, and 64 px on phones).
9. **One line at every width.** From 1100 to about 1125 px „За нас“ and the phone number break into two lines today. The five links show only from the width where the whole bar fits on one line beside a 15 px scrollbar, about 1150 px with the new sizes. Below it „Меню“ opens them, as now. Keep the CSS and any JS that knows the width in step. Nothing in the bar wraps, overlaps or overflows from 320 px up, nor with a reader's text spacing.

**What must not change:** the filters, the sorting, the `—` before the data, the live meta („**192** от 192 · 69 свободни“), the rows' click, Enter and Space, the focus that comes back to a row, and the lazy chunk.

- [ ] **Step 1: Tests**

```js
it('names the types in words, in the pills and in the rows')          // „Двустаен“, „Тристаен“, „Ателие“; filtering by one still works
it('gives a phone each row’s floor and exposure too')                  // in the DOM for every row; CSS shows them
it('keeps the three sort buttons, named, on a phone')
it('lets the page scroll on at the table’s ends')                      // the box's CSS has no overscroll-behavior: contain
// CSS: the list's text is 14 px or more in every rule, its controls 44 px or more
// the shell's CSS: the right group's sizes; the links' width, the same in the CSS and the JS
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4: Verify:** the tests pass, then the full suite, lint, the build, `check:dist` and smoke.
- [ ] **Step 5:** Two commits: `feat(explorer): the apartments' list in larger type` and `feat(shell): the header in larger type, on one line`.

### Task 13: Day openings for Golden Residence and Home (Gate B)

**Files:**
- Modify:
  - `scripts/images/sources.json` (adds `mn-day`); generated: `public/img/mn-day-*`, its share image, `src/data/images/mn-day.json`
  - `src/pages/golden-residence/GrHero.jsx`; `gr.css:37-78,482,558-609`
  - `src/pages/home/SplitHero.jsx`; `home.css:119-173,917-920,1084-1118`
- Test:
  - `gr.css.test.js:64,81`
  - `gr.prerender.test.jsx:136`
  - `home.prerender.test.jsx:77`
  - `home.css.test.js:134,172,229`
  - `lightIslands.test.jsx` (`.grhero`, `.hero`)

**Interfaces:**
- Consumed: Task 1's tokens; `ResponsivePicture`'s `priority`, `eager` and `fetchPriority`.
- Produced, used again by Tasks 14, 16 and 18:
  - `mnDay['mn-day']`, from `src/data/images/mn-day.json`;
  - **the wash:** `linear-gradient(90deg, color-mix(in srgb, var(--onyx) 97%, transparent) 0%, color-mix(in srgb, var(--onyx) 93%, transparent) 30%, color-mix(in srgb, var(--onyx) 55%, transparent) 46%, transparent 60%)`.

**The `mn-day` entry:**

```json
{ "id": "mn-day", "group": "mn-day", "src": "src/assets/продажби/project 1/2_page-0001.jpg",
  "crop": { "left": 0, "top": 57, "width": 2481, "height": 1485 },
  "widths": [640, 1024, 1600, 2048, 2481],
  "og": { "left": 40, "top": 112, "width": 2400, "height": 1260 } }
```

**GrHero:**
- `section.grhero#top`.
- `gr-cornerView`, `priority`, `sizes="100vw"`, `object-position: 62% 38%`.
- The wash: `linear-gradient(90deg, onyx 97 % at 0 %, 93 % at 30 %, 55 % at 46 %, transparent at 60 %)`, each stop written `color-mix(in srgb, var(--onyx) N%, transparent)`, so the dark theme gets its own.
- On phones, the text sits below the picture.
- Buttons: „Вижте свободните апартаменти“ (↓, `#explorer`) and „Запитване“ (`#zapitvane`).

**SplitHero:**
- The Golden Residence half: `gr-cornerView`, `priority`, and the same wash. `home.css` and `gr.css` keep one shade, so the move from Home into the hero stays seamless.
- The Многофамилна half: `mn-day`, eager, low priority.
- No `.dark`.

- [ ] **Step 1: Tests**
  - `gr.css.test`:
    - 'washes the picture light under the text, with the theme's ground';
    - 'keeps Home's shade equal to the hero's' (the kept rule).
  - Prerender:
    - Golden Residence's first `<img>` is gr-cornerView, with fetchpriority high.
    - Home's is gr-cornerView, high; the Многофамилна half is mn-day, low.
  - lightIslands: neither section carries `dark`.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement. `npm run images` writes mn-day's 10 files and `mn-day-og.jpg`.
- [ ] **Step 4: Verify**
  1. Tests PASS.
  2. `npm run build && npm run check:dist` → OK.
  3. `MSYS_NO_PATHCONV=1 npm run perf -- / /projects/golden-residence` → within the LCP rule. If a route misses it:
     1. add an encoded entry `gr-day` from `C:/ksm-stroy/golden-residence/public/images/gallery/cornerView-2222.webp`, with widths [800, 1200, 1600, 2222];
     2. use it in both openings;
     3. measure again.
  4. `node scripts/sweep/lightness.mjs --route / --route /projects/golden-residence` → both openings pass.
- [ ] **Step 5:** Commit `feat(gr, home): day openings`.
- [ ] **Step 6: STOP, Gate B.** Golden Residence is complete.
  - Show the user screenshots at 1440 × 900 and 390 × 844, in light and dark:
    - Golden Residence's opening;
    - „Изберете етаж“;
    - the floor view of А5, fitted and zoomed;
    - the view of А 502.
  - Give them the local look: `npm run build`, then `node scripts/smoke/static-server.mjs build/client 4400`.
  - Wait for their OK before Task 14.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- Rewrite `src/pages/golden-residence/gr.test.jsx:72-76`, which pins the hero link „Изберете апартамент“.
- **Step 6 (Gate B) is the controller's.** Stop after Step 5's commit and report; the controller makes the screenshots and asks the user.
  - At Gate B the controller also raises two calls on that page:
    - the parking cells keep their squares (spec G3 names three grids, not parking);
    - `gr-dusk` stays a gallery plate and the share image (§5.8 names neither).

**Rulings of 2026-12-08** (they override everything above where they differ):
- **Golden Residence's opening follows the approved mockup in full:** `C:/ksm-stroy/design/2026-12-06-client-feedback/1-golden-residence.html`, `shots/1-hero.png`, `css/mock.css:49-70`.
  - The address, then the title on two lines at the left, 104 px.
  - The two counts, the free one in the free status's ink.
  - The status bar, with its words under it (a status with no apartments has neither a piece of the bar nor words).
  - The buttons, 58 px tall with 17 px text.
  - Until the data arrives the counts read `—`, and the bar and its words keep their room, so nothing moves.
  - The roof is whole under the header: move the picture's `object-position` a little if 62 % 38 % cuts it.
- **Home's opening has a sketch of its own:** `4-home.html` in the same folder, `shots/4-home.png`, `shots/4-home-phone.png`. It replaces "the same wash" for Home, which would cover all of Golden Residence's half.
  - On paper, across the seam: the slogan in one row, „Създаваме пространства | за *мечтания* живот“. On phones, two lines.
  - Under it, the two photographs, clear: no wash, no text on them.
  - Under each, on paper: the name, the free count in green and bold, the place, and „Изберете апартамент“ as a solid button. Each half stays one link.
  - The seam runs the opening's whole height. The whole opening fits the first screen from 901 px wide, at 1366 × 641 too.
- **Nothing moves under the pointer on Home.** The halves no longer widen. Pointing at a half, or focusing it, grows its photograph to 1.03 and pales the other one a little; the seam, the slogan and the words stay still.
- **The move from Home into Golden Residence stays, and lands seamlessly.** Golden Residence's photograph on Home is that page's opening picture, at its size and framing, scaled down into the half. A click scales it up over the whole opening as the words fade and the wash comes in, and the page lands on that very frame. Only where it plays today (a fine pointer, 901 px and up, motion on, at the top).

## After Gate B (2026-12-09)

The user's answer, verbatim: "Okay I see the changes. I see that you changed the images in the hero home section, but i really liked it how it was before and I hoped that you would be able to change the background of the images to light as it is on dark, just when switch between dark and light to have the background changed. The продажби page i see its not changed to light, so if we can somehow make the same there that would be really great, if not we can think of another approach. When I hover the floors its yellow collor, but it should be green if there are free apartments on that floor and red for sold out. This text should be removed from the hero section: Създаваме пространства за мечтания живот. For mobile they want to see the picture better of both buildings, so we need to bring the title and the number of free apartments a bit more down and maybe smaller. And chech on mobile if everything is easy to understand and well structured."

Tasks B1 to B5 answer it. They run before Task 14a, and the user sees them before the plan goes on.

**What it changes in this plan:**
- **The buildings' pictures follow the theme.** Home's opening and Продажби show the two buildings on a light sky in the light theme, and the night pictures in the dark one. Golden Residence's own page keeps its approved day picture in the light theme and shows the night one in the dark. This supersedes "Daytime in both" (spec §4.4, §5.8) for these screens, Task 13's Home opening, and Task 16's gateway.
- **Task 16 runs now,** as B3, which replaces it. B4 replaces Task 17's teaser: Home's „етаж по етаж“ becomes the floor picker itself.
- **Task 18 keeps the night pictures:** `mn-dusk`, `src/data/images/mn-night.json` and `public/img/mn-dusk-*` stay.
- The pictures, the trial and its screens: `C:/ksm-stroy/design/2026-12-09-light-pictures/` (README.md there).

### Task B1: Home's opening, with pictures that follow the theme

**Where the look comes from:**
- The composition is commit acecc2c's, which the user liked: `git show acecc2c:src/pages/home/SplitHero.jsx` and `acecc2c:src/pages/home/home.css` („the split hero“, its phone block and its motion). Start from that code, not from today's.
- The trial shows the result: `C:/ksm-stroy/design/2026-12-09-light-pictures/trial/` (`SplitHero.trial.jsx`, `opening.css`, `screens/h-*.png`, `screens/gr-dark*.png`). It is a look reference: it has no focus ring, no entrance, no reduced-motion handling and no room for a reader's text spacing.

**Files:**
- Create: `src/components/ui/ThemePicture.jsx` and `src/utils/themePictures.js`, each with its test; `src/assets/buildings/gr-light-2400.webp` and `mn-light-2400.webp` (copies of the design folder's); `src/data/images/buildings.json` and the files in `public/img` (by `npm run images`)
- Modify: `scripts/images/sources.json`; `src/shell/ThemeSwitch.jsx`; `src/pages/home/SplitHero.jsx`, `home.css`; `src/pages/golden-residence/GrHero.jsx`, `gr.css`; `src/root.jsx`, `src/shell/arrival.js`, `src/styles/motion.css` (the hero move goes); `scripts/smoke/smoke.mjs`
- Delete: `src/pages/home/heroMove.test.jsx`
- Test: `home.test.jsx`, `home.prerender.test.jsx`, `home.css.test.js`, `GrHero.test.jsx`, `gr.css.test.js`, `gr.prerender.test.jsx`, the theme switch's tests, `root.test.jsx`, `motion.test.js`

**The pictures** (`sources.json`, group `buildings`):

| Id | Source | Crop (left, top, width, height) | Widths |
| --- | --- | --- | --- |
| `gr-light` | `src/assets/buildings/gr-light-2400.webp` | | 800, 1400, 1600, 1920, 2400 |
| `mn-light` | `src/assets/buildings/mn-light-2400.webp` | | 800, 1400, 1600, 1920, 2400 |
| `gr-light-m` | as `gr-light` | 737, 51, 1560, 1200 | 720, 1000, 1280, 1560 |
| `gr-dusk-m` | as `gr-dusk` | 737, 51, 1560, 1200 | 720, 1000, 1280, 1560 |
| `mn-light-m` | as `mn-light` | 857, 206, 1491, 1149 | 720, 1000, 1280, 1491 |
| `mn-dusk-m` | as `mn-dusk` | 857, 206, 1491, 1149 | 720, 1000, 1280, 1491 |

The light and the dusk picture of a building lie over each other pixel for pixel: the same framing serves both. AVIF quality is yours between 42 and 50, as the LCP allows.

**Interfaces, produced** (B3 and Tasks 14 and 18 use them):

```jsx
// Two pictures in one place; the page's theme shows one of them. `light` and
// `dark` are { image, art?, sizes?, imgClassName? }; the other props are shared.
// The light one takes `priority`, `eager` and `fetchPriority`; the dark one is
// lazy and hidden, so a light visitor never downloads it.
<ThemePicture light={…} dark={…} alt sizes priority eager fetchPriority />

// src/utils/themePictures.js
// Loads the other theme's pictures within a screen of what shows now; resolves
// when they can be painted.
export function warmThemePictures(): Promise<void>
```

**Requirements:**

1. **The theme decides, in CSS alone.** `:root[data-theme="dark"]` shows the dark picture; nothing in React reads the theme, and the prerendered HTML serves both. Only the picture on show is exposed to assistive technology.
2. **The switch waits for the picture.** Today the circle grows over two empty halves on a slow connection (`screens/toggle-light-1440.png`).
   - Pointing at the switch, focusing it or pressing it starts `warmThemePictures()`. A hidden lazy picture doesn't load by itself: set `loading = 'eager'`.
   - A click changes the theme once those pictures can be painted, and after 900 ms at the latest. On a page without such pictures it changes at once, as today.
   - A second click while it waits starts nothing more.
   - The same holds without the View Transitions API and under reduced motion.
   - The incoming picture doesn't replay the entrance: put the entrance's animation on an element that isn't switched.
3. **Home, the composition** (acecc2c's):
   - Two halves and one seam, each half one link. `--s`, `--xg`, `--xm`, the clips, object positions 50 % 62 % and 70 % 58 %.
   - Pointing at a half or focusing it moves the seam to .62 or .38 over .9 s and shades the other half 40 % with the ground, under the same conditions as then (hover, a fine pointer, 901 px, motion allowed).
   - The entrance: the pictures settle from 1.12, the words come up.
   - The focus ring, also in forced colours.
   - The header is in the flow now. Offsets that add `--header-h`, `--bar-h` or `--eu-h` to leave room for it would count it twice: drop them (the ring's and the seam's `top`, the phone rows, `--sy`).
4. **Home, without the slogan.** „Създаваме пространства за мечтания живот“ leaves the opening. The page keeps one `h1`, for assistive technology and search: „КСМ Строй: апартаменти в две нови сгради в София“ (`sr-only`).
5. **Home, the words on a desktop.** Golden Residence at the left gutter, Многофамилна at the right one:
   - the name, `clamp(34px, 3.3vw, 56px)`;
   - the free count in the serif, green (`--status-free-ink`), `clamp(50px, 4.2vw, 68px)`, beside two lines: „свободни от 192“ (18 px, semi-bold) and „жк Левски Г, София“ (16 px); for Многофамилна „свободни от 144“ and „ж.к. Връбница-1 · към 01.12.2025“;
   - the solid button „Изберете апартамент →“, 52 px tall.
   - The count stays live, `—` until the data arrives, and nothing moves when it does.
6. **The wash** behind the words is mixed from `--onyx`, so it is paper in light and black in dark. The trial's stops are a good start. Tie its height to the words' block, so it still reaches over the name when a reader's text spacing makes the block taller. Every text pair is 4.5:1 or more (the large ones 3:1), at `--s` .38, .5 and .62, in both themes.
7. **Phones (up to 900 px): the buildings first.** The client wants to see both buildings better.
   - The opening fills the screen under the header, with two equal halves, each at least 248 px tall.
   - The phone crops, framed so that the whole roof and nearly every floor show above the words, with the words at the very bottom of each half.
   - The name in 27 px (smaller on narrow screens, on one line from 320 px), then „**69 свободни** от 192“ in 16.5 px, then the place in 14.5 px („жк Левски Г, София“; „ж.к. Връбница-1 · към 01.12.2025“). The button reads „Вижте →“, at least 44 px tall, at the right beside the last two lines.
   - With a reader's text spacing the halves grow; nothing is cut off and nothing overlaps.
8. **Low windows.** At 1366 × 650 today's framing cuts Golden Residence's roof (`screens/h-1366.png`). From 600 px of window height up, both roofs are whole, with 16 px of picture or more above them, at 1024 to 1920 px wide. One way is a length for the vertical object position, limited by where the roof stands in the picture.
9. **The accessible name** of each half contains the words it shows (WCAG 2.5.3), „Вижте“ on a phone included. Its own text does that without an `aria-label`.
10. **Golden Residence's opening** shows `gr-day` in light, as now, and `gr-dusk` in dark (on phones `gr-dusk-m`), through `ThemePicture`. Frame the night picture so that the tower stands clear of the text and its roof is whole (`screens/gr-dark.png`, `gr-dark-390.png`).
11. **The hero move goes.** Home's picture is no longer the page's, so both halves open their page through the doors. Remove `makesTheMove`, the moving state, `arrive: 'hero'`, `[data-arrive="hero"]` and their tests and smoke checks. The `cut` arrival stays.

**Checks:**
- The pictures: at 1920 × 1080, 1440 × 900, 1366 × 650, 1024 × 768, 820 × 1180, 768 × 1024, 390 × 844, 390 × 664, 360 × 640 and 320 × 568, in both themes; 844 × 390 (a phone on its side) shows the roofs.
- The switch on a slow connection: `C:/ksm-stroy/design/2026-12-09-light-pictures/scripts/toggle.mjs` films it. No frame shows a half without its building.
- `MSYS_NO_PATHCONV=1 npm run perf -- / /projects/golden-residence` ≤ 2.50 s each.

- [ ] **Step 1: Tests**

```js
// ThemePicture
it('shows the light picture, and the dark one only under data-theme="dark"')   // classes + the CSS rule
it('loads only the light one by itself')                                        // dark: loading="lazy", no priority
// themePictures
it('loads the hidden pictures near the screen and resolves when they decode')
it('resolves at once on a page without any')
// ThemeSwitch
it('waits for the other theme’s pictures before it switches, 900 ms at most')
it('starts nothing more on a second click while it waits')
it('warms the pictures when the pointer or the focus reaches it')
// Home
it('has no slogan, and one h1 for assistive technology')
it('serves each half a light and a dark picture')
it('opens both pages through the doors')                                        // no state, no delay
// Golden Residence
it('opens on the day picture in light and the night one in dark')
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4: Verify:** the tests, the full suite, lint, the build, `check:dist`, smoke, then the checks above.
- [ ] **Step 5:** Commits: `feat(images): the two buildings on a light sky`, `feat(theme): pictures that follow the theme`, `feat(home): the opening as it was, light by day and dark by night`.

### Task B2: A hovered floor in its own colour

The user: "When I hover the floors its yellow collor, but it should be green if there are free apartments on that floor and red for sold out."

**Files:**
- Modify: `src/explorer/FloorPicker.jsx`, `src/explorer/Facade.jsx` (`PickerFacade`), `src/explorer/floorPicker.css`, `src/explorer/FloorList.jsx`, `src/explorer/floorList.css`
- Test: theirs

**Requirements:**
1. The colour is the floor's own, from the model (`summarizeFloor`, `src/utils/availability.js`): green with at least one free apartment; red when every one is sold or blocked; yellow when none is free and at least one is reserved. Before the data arrives, and for `unknown`, the floor lights up neutral (ink on the ground), never in a status colour.
2. It shows in all three places that light up together: the band across the building (fill and outline), the floor's number beside it, and the row's mark at its left edge.
3. On the photograph the fill lets the windows show and is plainly green, red or yellow at a glance, in both themes. The outline is the status colour in full.
4. The number's chip has text at 4.5:1 or more on its colour.
5. The colour is never the only sign: the row next to it says „6 свободни“, „продадени“ in words, as now.
6. Pointing, keyboard focus and the row's hover light up the same floor, as now. A tap still opens it at once.

- [ ] **Step 1: Tests:** a fixture with one free, one reserved-only, one sold-out and one unknown floor: the band, the number and the row carry the floor's status class; without data none does. The CSS gives each class its token.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4: Verify:** the tests, the full suite, lint, the build, `check:dist`, smoke. Screenshots at 1440 × 900 of a hovered green floor (block А, floor 5) and a red one (block Б, floor 4), in both themes.
- [ ] **Step 5:** Commit `feat(explorer): a hovered floor in its own colour`.

### Task B3: Продажби, light, with the floor list

The user: "The продажби page i see its not changed to light, so if we can somehow make the same there that would be really great, if not we can think of another approach." Simply lightened, today's layout fails: the buildings turn into ghosts behind the text, and the title sits in a roof (`screens/sales-simply-lightened.png`). So the words move under the pictures.

This task replaces Task 16.

**Where the look comes from:** `C:/ksm-stroy/design/2026-12-09-light-pictures/trial/` (`Gateway.trial.jsx`, `gw2.css`, `screens/s-light.png`, `s-dark.png`, `s-390-walk.png`, `s-390-walk-dark.png`; `s-1366.png` shows what to avoid in a low window).

**Files:**
- Create: `src/pages/projects/projects.clicks.test.jsx` (through `tests/contracts/site.jsx`'s `renderSiteAt`)
- Modify: `src/pages/projects/Gateway.jsx`, `FloorLedger.jsx`, `FreeList.jsx`, `projects.css`, `src/explorer/projects/mn.units.js`, `mn.js`, `scripts/smoke/smoke.mjs`
- Test: `projects.test.jsx`, `FloorLedger.test.jsx`, `projects.prerender.test.jsx`, `projects.hydration.test.jsx`, `projects.motion.test.jsx`, `projects.css.test.js`, `lightIslands.test.jsx`

**Interfaces, consumed:**
- `ThemePicture` and `src/data/images/buildings.json` (B1);
- `FloorList({ project, model, block })`, with no `onOpen` (Task 11; B2 changed its colours);
- `floorHref(projectId, letter, floor)` (Task 9).

**The gateway** (its own commit):

1. Two halves on one seam, neither `.dark`. Golden Residence's `gr-light` and `gr-dusk`, Многофамилна's `mn-light` and `mn-dusk`, each building whole, roofs and ends. The light Golden Residence picture has `priority`.
2. „Продажби“ and „Апартаменти в две нови сгради в София“ stand over the seam in a strip of sky, clear of both roofs.
3. Under each picture, on the page's ground: the name and the place at the left; the free count at the right, in the green serif, with „свободни от 192“ under it; the status bar, 10 px; „8 резервирани, 115 продадени“ (with „· по данни към 01.12.2025“ for Многофамилна); „**3** ателиета · **26** двустайни · **40** тристайни · от 43,98 до 114,58 м²“.
4. Two actions: the solid button „Изберете етаж“ → `page + explorer`, and „Само свободните →“, which filters the list below, as now. Both at least 44 px tall.
5. The halves no longer widen under the pointer: their two actions would move.
6. In windows from 620 px tall, at 1024 px wide and up, the roofs stay whole and clear of the title, and the solid button is on the first screen.
7. **Phones (up to 900 px):** the title first, then for each building its picture, its name on a line of its own (one line from 320 px), the place and the count, the bar and the words, and the two actions at full width. A line never starts with „·“.
8. Every line is there from the first paint, „—“ or empty, so nothing moves when the data comes, as now.

**„Етаж по етаж“** (its own commit):

9. The squares go. `FloorList` shows the floors, its rows links to the floor on its block's page (`/projects/golden-residence/block-a?floor=5`), which opens the floor view.
10. The building toggle stays, each button with its free count: „Golden Residence · 69 свободни“, „Многофамилна сграда · 16 свободни“.
11. From 1250 px the two blocks' lists stand side by side, each under „Блок А“ / „Блок Б“ with its free count. Below that the blocks are tabs, in the look of `FloorPicker`'s, and one list shows.
12. The text: „Изберете сграда, блок и&nbsp;етаж. Ще видите плана на етажа с&nbsp;всеки апартамент.“
13. Многофамилна's attic row needs `floorWord`, which `MN_UNITS` lacks. Move `floorWord` and `floorMeta` into `mn.units.js`, and have `mn.js` use them from there.

**The free apartments** (with the second commit):

14. Sizes for older readers: the pills, the rows' text and „Вижте“ 16 px, the labels 15 px or more, 44 px targets. The types start with a capital, as in the explorer's list. „Покажи още 75“ becomes „Покажете още 75“.

- [ ] **Step 1: Tests**

```js
it('shows each building light by day and dark by night')                 // ThemePicture's two pictures; no .dark
it('says each building’s free count, the rest, the types and the areas')
it('links each floor to its block’s page')                               // /projects/golden-residence/block-a?floor=5
it('names the attic in Многофамилна’s list')                             // „Етаж 10 тавански“
it('opens an apartment in two clicks from /projects')                    // a row → the floor view → a unit → the apartment view
it('has no squares')                                                     // no .fr__c
// CSS: the blocks are tabs below 1250 px; the halves don't widen; text 14 px or more
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement, and update smoke's checks.
- [ ] **Step 4: Verify:** the tests, the full suite, lint, the build, `check:dist`, smoke; `MSYS_NO_PATHCONV=1 npm run perf -- /projects` ≤ 2.50 s; `MSYS_NO_PATHCONV=1 node scripts/sweep/lightness.mjs --route /projects` passes; screenshots in both themes at 1920 × 1080, 1440 × 900, 1366 × 650, 1024 × 768, 768 × 1024, 390 × 844 and 320 × 568.
- [ ] **Step 5:** Commits: `feat(projects): both buildings in light and dark, the words under them`, `feat(projects): the floors as a list, the free apartments in larger type`.

### Task B4: Home's floors and the garages, as everywhere

The phone check found two places that still count apartments in a way of their own:
- **Home's „Golden Residence, етаж по етаж“** sets large counts beside tiny floor numbers („8 ✓ 6“ is floor 8 with six free). On a phone the column „6 5 5 4 4 3 6 9“ reads like floors out of order, and the text speaks of a left and a right block and of clicking.
- **„Гаражи и паркоместа“** shows 113 and 68 small squares, the kind the client found confusing.

**Files:**
- Modify: `src/explorer/FloorPicker.jsx`, `src/pages/home/TeaserSection.jsx`, `home.css`, `src/explorer/Facade.jsx` and `explorer.css` (compact mode goes), `src/pages/golden-residence/ParkingSection.jsx`, `gr.css`, `scripts/smoke/smoke.mjs`
- Create: `src/explorer/FloorPickerView.jsx`, `src/pages/home/home.clicks.test.jsx`
- Delete: what only compact mode used (the rails, the counts, the live caption), with its tests
- Test: `teaser.test.jsx`, `home.css.test.js`, `Facade`'s and `FloorPicker`'s tests, the parking tests, `gr.css.test.js`

**Requirements:**

1. **One way to choose a floor.** Home's section is the floor picker: the block tabs with their free counts, the room types, the building with its floor numbers, and the floor rows. It looks and works as on Golden Residence's page.
2. **`FloorPickerView`** is the picker without the explorer's context: `{ project, model, block, tabs, facadeProject, onOpenFloor, onWarm }`. `FloorPicker` gives it the context's values; Home gives it its own. Adjust the props if the code asks for it, and say so in the report.
3. **On Home a floor opens on Golden Residence's page**, `?floor=А-5`, as now, with the dialogs' chunk loading from the click. A click with a modifier follows the row's link to the block page.
4. **The words:** the heading stays „Golden Residence, <em>етаж</em> по етаж“; under it „Изберете блок и&nbsp;етаж. Ще видите плана на етажа с&nbsp;всеки апартамент.“ Under the picker one link in place of the two ways: „Всички 192 апартамента в&nbsp;списък →“ → `/projects/golden-residence?view=list#explorer`.
5. **The garages and parking places:** the large free count with „свободни от 113“, then the site's status bar (`.flr__bar`'s look) with the counts in words, then the list of the free ones and the inquiry, as now. No squares. The numbers stay live, `—` until the data arrives, and nothing moves when it does.
6. The list's summary („Свободните гаражи (47)“) is at least 44 px tall, with text of 16 px.

- [ ] **Step 1: Tests**

```js
it('shows Golden Residence’s floors as rows, with their counts in words')   // Home
it('opens a floor on Golden Residence’s page')                              // ?floor=А-5
it('opens an apartment in two clicks from Home')                            // home.clicks.test.jsx
it('shows the garages as a bar and words, without squares')
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4: Verify:** the tests, the full suite, lint, the build, `check:dist` (`/` stays under its cap), smoke; screenshots in both themes at 1440 × 900, 1024 × 768 and 390 × 844.
- [ ] **Step 5:** Commits: `feat(home): Golden Residence's floors in the floor picker`, `feat(gr): the garages as a bar, not squares`.

### Task B5: Forms, the list on phones, plainer names

From the phone check.

**Files:**
- Modify: `src/components/inquiry/inquiry.css` (and `InquiryFields.jsx` if the markup needs it), `src/explorer/UnitList.jsx`, `explorer.css`, `src/explorer/ViewTabs.jsx`, `ExplorerSection.jsx`, `src/explorer/PlanStage.jsx`, `src/pages/mnogofamilna/mn.css` (the room kept for the list)
- Test: theirs

**Requirements:**

1. **The inquiry form, everywhere it stands** (Home, both projects, Контакти):
   - Each field is a box: a 1.5 px border in ink at 3:1 or more, on `--card`, at least 52 px tall. The text inside is 17 px.
   - The label stands above it, 16 px, semi-bold, in ink.
   - The tick box is 24 px, its text 16 px, and a tap on either ticks it. The whole line is a 44 px target.
   - The messages under the fields are 15 px or more.
   - On phones „Изпратете запитване“ takes the full width, 56 px tall.
   - What is checked, what is sent and when stays exactly as it is. `tests/contracts/*` pass unmodified.
2. **The apartments' list on phones** (up to 809 px, where its rows take two lines): the rows run on the page, with no box that scrolls inside it. The first 12 show, then a button „Покажете още 24“ (fewer when fewer are left), at least 48 px tall, adds the next ones and keeps the focus. A filter or another order starts at 12 again. Where focus has to come back to a row further down, that row is shown. From 810 px the box stays.
3. **The two views' names:** „Визуално“ becomes „По етажи“, „По критерии“ becomes „Всички апартаменти“, in the tabs and wherever the site names them. The addresses (`?view=list`) stay.
4. **The heading follows the view.** On „По етажи“ it stays „Изберете <em>етаж</em>“ with its text. On „Всички апартаменти“ it reads „Изберете <em>апартамент</em>“ with „Филтрирайте по блок, етаж, вид и&nbsp;площ. Изберете ред, за да отворите апартамента.“
5. **The floor view on phones:** right under the plan and its buttons, „Докоснете апартамент на плана или в&nbsp;списъка, за да го отворите.“ The note about the areas stays at the end, without saying it twice.

- [ ] **Step 1: Tests** for each requirement; the form's behaviour tests pass unchanged.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4: Verify:** the tests, the full suite, lint, the build, `check:dist`, smoke; screenshots in both themes at 390 × 844, 320 × 568 and 1440 × 900. Never submit the form.
- [ ] **Step 5:** Commits: `feat(inquiry): the form's fields as boxes, in larger type`, `feat(explorer): the list runs on the page on phones; plainer names for the two views`.

### Task 14a: Многофамилна's block Б, the right way round

Added on 2026-12-08; runs right after Gate B, before Task 14. KSM's own drawings show that block Б is the mirror image of block А: Б2 and Б6 mirror А2 and А6, with the same room areas (`C:/ksm-stroy/design/2026-12-06-client-feedback/shots/mn-block-b-mirrors-a.png`). The site shows block Б's floor plan unmirrored, with block А's labels („А7“) and half-legible areas. That is wrong data, which the client asked us never to show.

**Files:**
- Modify: `scripts/images/sources.json` (`mn-plan-line`) and the files generated from it; block Б's shapes in `src/data/maps/mnogofamilna.floors.json`
- Test: `plans.test.js`, `PlanStage.test.jsx`, `UnitPanel.test.jsx`, `mn.test.jsx`

**Requirements:**
1. Block Б's line art is block А's, without its labels and its small print, flipped left to right.
2. Block Б's 8 shapes, with their `badge` and `zoomed` points, are mirrored: x → 1200 − x.
3. Each apartment of block Б that has its own drawing (01, 02, 03, 06, 07) lies on the floor plan as in that drawing.
4. Block А is unchanged.

- [ ] Tests first, then the change, then the full suite, the build, `check:dist` and smoke.
- [ ] Commit `fix(mn): block Б's floor plan the right way round`.

### Task 14: Многофамилна's page

**Files:**
- Modify:
  - `src/pages/mnogofamilna/MnHero.jsx`, `MnBlocks.jsx`
  - `MnBuilding.jsx:70-75`, `MnGallery.jsx:23-40`
  - `mn.css:256-277` (the night grade goes)
  - `src/explorer/projects/mn.js:29-92` (the facade)
  - `src/explorer/blockFacade.jsx`
  - `src/explorer/mn-facade.css` (the lights go; `mn.js` imports it)
  - `src/routes/mnogofamilna.jsx:50,56-63`, `src/routes/mnogofamilna-block.jsx:32`
  - `src/pages/projects/buildings.js` (`explorer: '#explorer'`)
  - `scripts/images/sources.json` (drop `mn-dusk-off`)
  - `package.json` (drop the `mn-lights-off` script)
- Delete:
  - `src/explorer/FacadeLights.jsx` with its test
  - `src/explorer/BlockGrid.jsx` and `blockGrid.css`, with their tests
  - `scripts/images/mn-lights-off.mjs` and `.test.mjs`
  - `public/img/mn-dusk-off-*`
- Test:
  - `mn.prerender.test.jsx:86,97,123,142,155-198,209,243`
  - `mn.test.jsx:107,116,445`
  - `mn.motion.test.jsx:93`
  - `mn.css.test.js:43,71,106-139,155,187,201,227,240,249`
  - `mn.engine.test.jsx` (205+ goes with BlockGrid)
  - `src/routes.test.jsx:72-75`
  - `mn-block.prerender.test.jsx:143`
  - `lightIslands.test.jsx` (`.mnx`)

**Interfaces, consumed:**
- `FloorPicker({ initialBlock, routeBlock, facadeProject })` and Facade's `mode="picker"` (Task 12);
- the explorer head's copy (Task 12): `h2` „Изберете <em>етаж</em>“, the help line „Изберете блок, после етаж: ще видите плана на етажа с всеки апартамент и площите на стаите. Наличността е от таблиците на КСМ Строй.“, then `StatusLegend` and `StaleNotice`;
- `mn-day` and the wash (Task 13).

**MnHero:**
- `section.mnhero#top`.
- `mn-day`, `priority`, `sizes="100vw"`, with the Golden Residence wash.
- Today's title and facts.
- Buttons: „Вижте свободните апартаменти“ → `#explorer`, and „Запитване“ → `#zapitvane`.

**MnBlocks:**
- `section.explorer.mnb#explorer`.
- The head as in Task 12, without ViewTabs.
- „по данни към 01.12.2025“ under the tabs.
- `FloorPicker`, with rows 10 → 2.

**The facade:**
- `picture: mn-front`, laid in the dusk render's box (1200 × 732.5 at y 56.2) with `object-fit: fill`. They are one camera, 0.4 % apart in aspect.
- No `lit`, `litArt`, `art`, `Lights` or `priority`.

**Share image:** `mn-day` on the page and both block pages.

- [ ] **Step 1: Tests**
  - The order is `['top','explorer','spisak','sgradata','galeriya','kontakti']`.
  - The hero's `<img>` is mn-day, with fetchpriority high. The facade's is mn-front, not high.
  - No lit band; no `mn-night` class.
  - MnBlocks has floor rows 10 → 2 and no squares.
  - The share image is `mn-day-og.jpg` on the page and both block pages.
  - No `.dark`.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement, then run `npm run images` (mn-dusk-off's files go; the assets test PASSes).
- [ ] **Step 4: Verify**
  1. Tests PASS.
  2. `npm run build && npm run check:dist` → OK.
  3. `MSYS_NO_PATHCONV=1 npm run perf -- /projects/mnogofamilna-sgrada /projects/mnogofamilna-sgrada/block-a` → within the LCP rule.
  4. `node scripts/sweep/lightness.mjs --route /projects/mnogofamilna-sgrada` → passes.
  5. A 1440 px screenshot of `#explorer` shows each band on its floor of mn-front.
- [ ] **Step 5:** Commit `feat(mn): day hero; pick a floor beside the day facade`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- **The facade.** MnBlocks's FloorPicker draws Facade's `mode="picker"`. MnHero no longer draws the facade, so `full`'s old path has no user left: delete it here, with its tests. The panels stay for `block` mode until Task 15.
- **„Всички апартаменти“** (named „По критерии“ until Task B5). MnBlocks keeps a „Всички апартаменти“ link to `#spisak` (spec §5.3 keeps both ways in). Rewrite the tests in `src/pages/mnogofamilna/mn.test.jsx` that look up „Запитване“ and „Всички апартаменти“ inside `#explorer`.
- **`blockGrid.css`.** Delete it with BlockGrid, `.blk__name` included; `gr.css` has its own copy since Task 12.
- **The lights' leftovers.** The block pages' caption „Светят етажите…“ goes with the lights. Delete `src/assets/mnogofamilna/mn-dusk-off-2400.webp` along with its image entry.

### Task 15: Многофамилна's block pages

**Files:**
- Modify:
  - `src/pages/mnogofamilna/MnBlockPage.jsx:134-230`: `Floors` becomes `<FloorPicker routeBlock={block} facadeProject={blockFacade(project, block, sizes)} />`
  - `src/explorer/FloorPicker.jsx`, `src/explorer/Facade.jsx` (block pages move to the picker look)
  - `mn-block.css` (185-207 and 289-295 go)
  - `src/explorer/PlanSvg.jsx` and `planModes.js` (`mini` goes)
- Delete: `src/pages/mnogofamilna/FloorRows.jsx`, with its tests
- Test:
  - `mn-block.prerender.test.jsx:115,143`
  - `mn-block.test.jsx:150`
  - `mn-block.motion.test.jsx:192,204`
  - `PlanSvg.test.jsx` (the mini cases go)

**Interfaces, consumed:** `FloorPicker({ routeBlock, facadeProject })` and Facade's `mode="picker"` (Task 12); `blockFacade(project, block, sizes)`, as today.

- [ ] **Step 1: Tests**
  - 'runs floors 10 to 2 as rows, the attic named': 9 `a.flr`; the first reads „Етаж 10“ with „тавански“.
  - 'opens a row's floor with the floor view's plain fade': no `fromRect`.
  - 'links „Блок Б“ to its page'.
  - `?view=list` renders the floor picker, and no list (correction 6).
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Tests PASS; `npm run build && npm run smoke` → PASS.
- [ ] **Step 5:** Commit `feat(mn): block pages share the floor list`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- **This task owns block mode.**
  - FloorPicker draws the narrowed project in the picker look.
  - Then delete, each with its tests:
    - `block` mode's old path;
    - the panels: `FacadeSurfaces.jsx`, `FloorPanel.jsx`, `FloorSheet.jsx`, and the parts of `FloorFacts.jsx` and `surfaces.js` nothing else uses;
    - PlanSvg's `mini` mode;
    - the floor view's opening morph and its plumbing (`fromRect`, PlanStage.test's morph cases).
- **Tests.** List and rewrite the mn-block motion, row and CSS tests, `src/pages/mnogofamilna/mn-block.load.test.jsx:44,64` and `src/explorer/surfaceModel.test.js:95`.
  - Keep the warm-up that `mn-block.load.test.jsx` pins.
  - Retire the middle-row highlight and the pinned facade explicitly, with their tests.
- **Dead code.** Remove what nothing uses any more (`FloorRange`/`rangeLine`, planMotion's `.u-label`).

### Task 16: Продажби

**Files:**
- Create: `src/pages/projects/projects.clicks.test.jsx` (through `tests/contracts/site.jsx`'s `renderSiteAt`)
- Modify:
  - `src/pages/projects/Gateway.jsx`, `FloorLedger.jsx`, the FreeList styles
  - `projects.css:18-82,171-179,192-328,476-493`
- Test:
  - `projects.test.jsx:34,75-95`
  - `FloorLedger.test.jsx`
  - `projects.prerender.test.jsx:46,57,78`
  - `projects.hydration.test.jsx:64`
  - `projects.css.test.js`
  - `scripts/smoke/smoke.mjs:315-319,1318-1343`

**Interfaces, consumed:**
- `FloorList({ project, model, block })` (Task 11), with no `onOpen`;
- `floorHref(projectId, letter, floor)` (Task 9);
- `mn-day` (Task 13);
- `renderSiteAt(path)` from `tests/contracts/site.jsx`.

**Gateway:**
- `article.gw__half`, without `.dark`.
- The picture: gr-cornerView with `priority`; mn-day eager.
- Below the picture, on paper: the text, the free count, and „Вижте етажите“ → `page + explorer`.

**FloorLedger:**
- The building toggle stays as today.
- One `FloorList` per block, with no `onOpen`: rows are links to the block pages.
- On phones, the blocks become tabs: „Блок А“, „Блок Б“.

**FreeList:** light.

- [ ] **Step 1: Tests**
  - 'links each floor to its block page': `/projects/golden-residence/block-a?floor=5`.
  - 'an apartment is two clicks from /projects': a row → block А's page with floor 5 open → a unit → the apartment view.
  - The gateway's pictures are gr-cornerView and mn-day; no `.dark`.
  - The CSS test: phones show the blocks as tabs.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement, and update smoke's pins.
- [ ] **Step 4: Verify**
  1. Tests PASS.
  2. `npm run build && npm run smoke` → PASS.
  3. `node scripts/sweep/lightness.mjs --route /projects` → passes.
  4. `MSYS_NO_PATHCONV=1 npm run perf -- /projects` → within the LCP rule.
  5. `npm run check:dist` → OK: FloorList is now first-load JS on `/projects`.
- [ ] **Step 5:** Commit `feat(projects): light gateway; floor rows link to their floors`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- The attic row needs `floorWord`, which `MN_UNITS` lacks. Move `floorWord` (and `floorMeta`) into `mn.units.js`, and have `mn.js` use it from there.

### Task 17: Home's sections

**Files:**
- Create: `src/pages/home/home.clicks.test.jsx`
- Modify:
  - `src/pages/home/ServicesSection.jsx:81`, `WorksSection.jsx:195`, `TeaserSection.jsx`
  - `home.css:432-488,673,799`
- Test: `lightIslands.test.jsx` (`.svc__cols`, `.works__media`), `home.css.test.js`, `teaser.test.jsx`

**Interfaces, consumed:** Facade's compact mode on paper (Task 12); `renderSiteAt(path)` from `tests/contracts/site.jsx`.

**The sections:**
- **Services:** no `.dark`; the photographs framed, with no `brightness` and no darkening `::after`; ink text.
- **Works:** no `.dark`; the captions under the covers.
- **The teaser:** the compact facade on paper.

- [ ] **Step 1: Tests**
  - No dark section.
  - 'an apartment is two clicks from Home': a teaser floor → Golden Residence's page with `?floor=А-5` and the floor view open → a unit → the apartment view.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Tests PASS; `node scripts/sweep/lightness.mjs --route /` → passes.
- [ ] **Step 5:** Commit `feat(home): light services and works`.

### Task 18: За нас, Контакти, 404, the grain, the last night render

**Files:**
- Modify:
  - `src/pages/about/Wall.jsx:92`; `about.css:71-73,86-92,132-139`
  - `src/pages/contact/ContactInquiry.jsx:145-159,320`; `contact.css:148-197`
  - `src/pages/notfound/LostPlan.jsx`; `notfound.css:40,67,82`
  - `src/styles/shell.css:543-551` (the grain shows only under `[data-theme="dark"]`)
  - `scripts/images/sources.json` (drop `mn-dusk`)
- Delete: `public/img/mn-dusk-*` (its share image included), `src/data/images/mn-night.json`
- Test:
  - `about.prerender.test.jsx:49,65`
  - `contact.css.test.js`
  - `contact.prerender.test.jsx:130`
  - `notfound.css.test.js:84,109,124`
  - `not-found.prerender.test.jsx:122`
  - `lightIslands.test.jsx`, rewritten: 'no section of a real page is a dark island; VideoBand keeps its own'
  - the grain tests: `root.test.jsx:491`, `shell.test.jsx:300-323`

**Interfaces, consumed:**
- `gr-sheets.json['gr-sheet-a5']` (Task 5);
- `mn-day` (Task 13);
- `data-lightness="exempt"` (Task 2);
- `.dark`, still defined for VideoBand (Task 1).

**The pages:**
- **The wall:**
  - No `.dark`.
  - The photographs at full brightness, under a light veil: a radial `color-mix(in srgb, var(--onyx) 62%, transparent)`, tuned until the lightness check passes.
  - The motto in ink.
- **Контакти:**
  - No `.dark`.
  - The plates show gr-cornerView and mn-day.
  - The strips have no `brightness`.
- **404:**
  - The А5 sheet on paper, at full opacity (`.lost__drawing`).
  - Ink text.
- **The grain:** only in the dark theme.

- [ ] **Step 1: Tests**

```js
it('shows the wall light: no .dark, no brightness under 1, the motto in ink') // about.prerender + about.css.test
it('shows Golden Residence and Многофамилна by day on the contact plates') // contact.prerender:130 → gr-cornerView, mn-day
it('draws the 404's plan from the А5 sheet, at full opacity') // not-found.prerender:122, notfound.css.test
it('shows the grain only in the dark theme') // shell.css: .grain sits under [data-theme="dark"]
it('no section of a real page is a dark island; VideoBand keeps its own') // lightIslands.test.jsx
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement, then run `npm run images`.
- [ ] **Step 4:** Tests PASS; `node scripts/sweep/lightness.mjs --route /about --route /contact --route /404` → passes.
- [ ] **Step 5:** Commit `feat(about, contact, 404): light; the night renders retire`.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- The 404 was redrawn in Task 7; here it is only restyled.
- **The remaining dark boxes.** This task owns every dark box in Task 2's list that no other task removed, except the exempt ones (EuLine, the `/eu-proekt` plates, VideoBand).
  - Examples: the `/blog` and `/about` `.grade` plates, and Home's EU poster if it measured dark.
  - Golden Residence's gallery: `gr-dusk` stays one of its plates; if the gallery measured under 55, lead it with a day plate.
- Run `MSYS_NO_PATHCONV=1 npm run perf -- /contact /about`: both first pictures change. Expected: within the LCP rule.

### Task 19: Acceptance (Gate C)

- [ ] **Tests and lint:**
  - `npx vitest run --maxWorkers=2` and `npm run lint` → green.
  - `npx vitest run tests/contracts` → green.
- [ ] **Budgets:** `npm run build && npm run check:dist` → OK on all 13 routes. Put the table into the results note, beside Task 1's.
- [ ] **Smoke:** `npm run smoke` → PASS.
- [ ] **Lightness:**
  - `node scripts/sweep/lightness.mjs` → `lightness: PASS`: light; 390 and 1440 px; the 13 routes and the two dialog addresses.
  - `--theme dark` runs without errors; it is not gated.
- [ ] **Layout:** `node scripts/sweep/sweep.mjs --base http://127.0.0.1:4400 --theme both` → no problems.
- [ ] **Digits.**
  - In Chrome at 1440 × 900, open `?floor=5&unit=…` on their block pages for А 502, А 510, А 111, Б 502 and Б 510.
  - For each, the apartment view's scale × `digitPx` is ≥ 12; read the scale from `svg.getScreenCTM().a`.
  - At 390 × 844, the same holds after one „+“.
- [ ] **LCP:** `MSYS_NO_PATHCONV=1 npm run perf -- <Task 1's 8 routes>` → each within the LCP rule. Put the numbers into the results note.
- [ ] **No squares:** the built HTML has no `bgrid`, no „Два блока“ and no `fr__c`.
- [ ] **Results note:**
  - the budgets, and LCP before and after;
  - the sheets' sizes;
  - the check sheets' path;
  - the open items: Q2 and Q3, and that the brochure render shows a white facade while the front render shows a grey one, for KSM to confirm.
- [ ] **STOP, Gate C.**
  - Give the user the local review command and the screens to check: every route, in light and dark, at 390 and 1440 px.
  - Nothing is pushed.

**Pre-flight rulings** (2026-12-07; they override the text above where they differ):
- Start `node scripts/smoke/static-server.mjs build/client 4400` before `sweep.mjs` and the lightness run.
- **Gate C is the controller's.** Stop after the checks, with the results note committed, and report.
