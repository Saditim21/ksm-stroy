# Client feedback (2026-12-06): code map

Four read-only surveys of `redesign-v2` at 072b7c1, made on 2026-12-06 to plan
`docs/superpowers/plans/2026-12-06-ksmstroy-client-feedback.md`. Line numbers are as of that commit; they drift as the tasks
land, so treat them as the first place to look, then grep. Paths are under
`C:\ksm-stroy\ksm-stroy-v2` unless given in full.

## Map 1: theme, tokens, header

### 1.1 `src/index.css` (all in `@layer base`, 11–225)
- Dark `:root {` 17–59: the `PALETTE` values, `--hi: #FFFFFF` (35), `--gut`, easings, `--serif`/`--sans`, `--fs-*`, `color-scheme: dark` (58).
- Light `:root[data-theme="light"] {` 65–84: `--onyx #ECE6DA`, `--umber #E2DACC`, `--umber-2 #D8CEBE`, `--ivory #17140F`, `--ivory-2 rgba(23, 20, 15, 0.8)`, `--ivory-3 rgba(23, 20, 15, 0.66)`, `--stone #5E574B`, `--hair rgba(23, 20, 15, 0.2)`, `--hair-2 rgba(23, 20, 15, 0.1)`, `--hair-ctl rgba(23, 20, 15, 0.5)`, `--brass #8E6D2C`, `--brass-l #735619`, `--status-free #237F4E`, `--status-reserved #B0621A`, `--status-sold #BA4136`, `--status-blocked #7A756B`, `--hi #000000`, `color-scheme: light`.
- Islands 90–111: `:root[data-theme="light"] .hdr[data-look="overlay"],` (90) and `:root[data-theme="light"] .dark {` (91), repeating the dark values, `--hi: #FFFFFF`, `color-scheme: dark`, `color: var(--ivory)`. The comment at 86–89 calls the explorer's facade a dark island, but `.explorer` and Facade carry no `.dark`.
- A second light copy: `src/pages/contact/contact.css:683–705`, `@media (max-width: 900px)` on `:root[data-theme="light"] .ask__media .subj`, every light literal; pinned by `contact.css.test.js:153`, which loops `LIGHT_PALETTE`.
- Body `var(--onyx)`/`var(--ivory)` 129–141; focus rings 153–167; `--eu-h: 0px`, `--bar-h: 76px`, `--header-h` 290–299; `--bar-h: 64px` at ≤900 px (300–304).
- `--status-*` users (all `var()`): `src/components/ui/status.css` 29, 45, 51 (`.sw--reserved` stripes), 60; `src/components/inquiry/inquiry.css` 99, 101, 162; `src/explorer/blockGrid.css` 77–90; `src/explorer/explorer.css` 179, 182–184, 236, 247–249, 413, 452; `src/pages/golden-residence/gr.css` 411–424; `src/pages/projects/projects.css` 171–174, 288–294.
- `src/explorer/PlanSvg.jsx` ignores the theme: raw dark hexes from `PALETTE` for `RESERVED`/`SOLD` (54–55), lines 59 and 63, patterns 142–147.

### 1.2 Palette and Tailwind
- `src/styles/palette.js`: `PALETTE` (11–28, dark) and `LIGHT_PALETTE` (35–52), the same 16 keys, no `hi`.
- `tailwind.config.js:2` imports `PALETTE` only; `colors` (:45) maps each key to `var(--key)`; screens 34–41 (`split` 901, `lg` 1024, `xl` 1280).
- Colour importers: `tokens.test.js:5–6`, `contact.css.test.js:2` (`LIGHT_PALETTE`), `PlanSvg.jsx:3`.

### 1.3 `src/root.jsx`
- Head: `SCREEN_HEIGHT_SCRIPT` :70, `MOTION_GATE_SCRIPT` :71, `THEME_SCRIPT` :73, `<Links />` :74, `<style>{CRITICAL_CSS}</style>` :75.
- `CRITICAL_CSS` (:47) = `'body{margin:0;background-color:#0E0D0B;color:#EFE9DD}[data-theme=light] body{background-color:#ECE6DA;color:#17140F}'`.
- `<html lang="bg" suppressHydrationWarning>` (:54), no server-side `data-theme`; `<meta name="theme-color" content="#0E0D0B" />` (:65).
- `App`: `const { header } = useRouteHandle()` (:228); `<main>` gets `pt-[var(--header-h)]` unless `header === 'overlay'` (:238); grain div :243, styled `shell.css:543–551` (z 70, opacity .045, white noise).
- `src/shell/handle.js` `useRouteHandle` (28–35), deepest match, `DEFAULT_HANDLE {header:'solid'}` (26) → `SiteHeader.jsx:53, :71` `overlay = handle.header === 'overlay' && !scrolled`.
- Overlay pages: `src/pages/Home.jsx:26`, `src/routes/about.jsx:25`, `projects.jsx:35`, `golden-residence.jsx:30`.
- `src/utils/headScripts.js` 14–16 re-exports the three scripts; `headScripts.test.js` does not test `THEME_SCRIPT`.

### 1.4 `public/site.webmanifest`
`background_color` `#0E0D0B` (7), `theme_color` `#0E0D0B` (8).

### 1.5 Theme switch and `src/utils/theme.js`
- `ThemeSwitch({ variant = 'bar' })` (:46); class `'theme'` / `'theme theme--menu'` (:60); header `<ThemeSwitch />` (`SiteHeader.jsx:85`), menu `variant="menu"` (`SiteMenu.jsx:199`).
- `LABEL = { dark: 'Светла тема', light: 'Тъмна тема' }` (:21), the theme it switches to: aria-label plus an aria-hidden `.theme__label`; `.theme__disc`.
- `serverTheme = () => 'dark'` (:22) for `useSyncExternalStore(onTheme, readTheme, serverTheme)` (:47); :62 `switchTheme(theme === 'light' ? 'dark' : 'light', button.current)`; `syncBar()` on mount (51–53).
- `switchTheme` (24–44): without `startViewTransition`, with reduced motion or no button it calls `applyTheme(next)`; otherwise `theme-vt` on `<html>`, `document.startViewTransition`, a `clipPath` circle from the button (700 ms, `cubic-bezier(.65, 0, .35, 1)`).
- CSS `shell.css` 188–221 (`:root[data-theme="light"] .theme__disc::after{translateX(-100%)}` 216; bar label hidden below 1280 px 217–220); `motion.css` 133–140 `:root.theme-vt`.
- `theme.js`: `THEME_KEY` (14); `BAR_COLOUR {dark:'#0E0D0B', light:'#ECE6DA'}` (18); `THEME_SCRIPT` (20) sets `data-theme="light"` only for a stored `'light'`; `readTheme` (23–25); `syncBar` (28–30); `applyTheme` (33–44: light sets the attribute, dark removes it, stores, dispatches `'ksm-theme'`); `onTheme` (47–50).

### 1.6 `src/shell/SiteHeader.jsx`
- 74–108: `a.skip`; `header.hdr[data-look=overlay|solid][data-scrolled]` → `div.hdr__bar` → `Link.hdr__logo` („КСМ Строй, начална страница“), `div.hdr__right`: `ThemeSwitch`, `button.hdr__menu` (aria-expanded/controls, `<i>` + „Меню“), `a.hdr__tel.tab.hit>span`, `Button size="sm" className="hdr__cta"` (Запитване); `SiteMenu` mounted while open (:107).
- `SOLID_AFTER = 40` (:36); `useScrolledPast` (41–50) false until hydration.
- `shell.css`: `.hdr` 64–72; `.hdr::before` scrim 73–81; `.hdr[data-look="solid"]` 82–89 (onyx 86 % plus blur); `[data-scrolled]` 90–92; `.hdr__bar` 117–129; `.hdr__logo` 142 px (131–141); `.hdr__right` (142–146); `.hdr__menu` 147–174; `.hdr__tel` 175–182; theme label ≥1280 (218–220); ≤900 (565–568) logo 120 px, `.hdr__tel, .hdr__cta {display:none}`; hover gate 554–562; `:root:has(.hdr:not([data-scrolled]))` at 423, 603, 609; `motion.css` 104–106; `ContactInquiry.jsx:135` reads `.hdr` offsetHeight.
- `SiteMenu.jsx`: imports `NAV, currentFor` (:16); `PAGES = [NAV[0], {Golden Residence, live}, ...NAV.slice(1)]` (:45); `<nav aria-label="Страници"><ol className="menu__pages">` (158–169) with `<Link prefetch="intent" aria-current={currentFor(href, pathname)}>` (:162).
- `src/shell/nav.js`: `NAV` (3–9), `currentFor` (16–20) → `'page'`, `'true'` or `undefined`; the footer maps `NAV` too (`SiteFooter.jsx:73–84`, `ftr__link hit>span`).

### 1.7 Tests that pin the theme and header
- `src/utils/theme.test.js`: 18, 24, 33 (no attribute = dark), 45 (`#ECE6DA`), 55.
- `src/styles/tokens.test.js`: 37 (Diptych palette), 55 (light palette key for key), 69 (selectors; the exact string at 83), 86 (contrast floors in light), 118 (file-wide `toContain`), 166 (`--hi` per block, block order).
- `src/styles/lightIslands.test.jsx` (checks the `dark` class only).
- `src/shell/ThemeSwitch.test.jsx`: all four tests assume the dark default.
- `src/shell/shell.test.jsx`: 42 (no page links; Продажби null in the banner), 53 and 381 („Светла тема“), overlay 162, 188, 200, 335; handles 233–249 (`HANDLES`), plus `home.test.jsx:128`, `gr.test.jsx:359`, `about.prerender.test.jsx:37`, `projects.prerender.test.jsx:40`; 565 (each `.hit` holds exactly one `span`).
- `src/root.test.jsx`: 35 (theme colour), 69 (`CRITICAL_CSS` substrings), 46 (`<html>` with no class).
- `src/styles/focus-ring.test.js` (forced-colours list 30–33), `src/styles/diptych.test.js` (59, 178–179).
- `src/shell/prerender.test.jsx`: 59 (overlay), 51 (nothing in the shell starts hidden).
- `src/shell/shell.test.js` 60, 98, 261, 271; `about.hydration.test.jsx:81` and `projects.hydration.test.jsx:80` (vacuous once light is the default).
- Contrast helpers are local to `tokens.test.js`: `channel` 14, `rgbOf` 18, `luminance` 22, `contrast(a, b)` 26 (hex), `blend(rgba, under)` 31.
- Other theme readers: `scripts/sweep/sweep.mjs:26` (`THEMES`), :88 (`localStorage.setItem('ksm-theme', t)`); tests setting `data-theme="light"`: `about.hydration.test.jsx:41, 82`, `projects.hydration.test.jsx:41, 82`.

## Map 2: page sections and pictures

### 2.0 Corrections to the spec's premises
- No route preloads a hero image. `PRELOADS` hold `availabilityPreload` and display fonts; the first picture is early only through `ResponsivePicture priority`. Three tests require exactly 3 preloads ('preloads only what the page uses at load'): `mn.prerender.test.jsx:333`, `mn-block.prerender.test.jsx:208`, `contact.prerender.test.jsx:204`.
- `buildings.js` has only `unitHref`; no `floorHref`. Block ids are `block-a`/`block-b` (`src/config/blocks.js:6-15`). A bare `?floor=N` already works on a block route (`parseFloorParam`, `src/explorer/floorParam.js:19-28`).
- MnHero has no picture of its own: it is `MN_PROJECT.facade`.
- Manifests have no `formats` key: files are `${path}-${w}.avif|.webp` (`ResponsivePicture.jsx:28`), plus `og` jpg on some.
- VideoBand is on no real page (only `src/pages/dev/UiGallery.jsx:126-127`).

### 2.1 Golden Residence
- `src/routes/golden-residence.jsx`: handle `{ header: 'overlay', project: 'golden-residence', inquiry: true }` (:30); `PRELOADS` (:36) → `preloadWithDocument` (:48); og `gr-dusk` (:44). Order (:50-58) inside `<ExplorerProvider project={GR_PROJECT} routeBlock={null}>`: GrHero #top, StorySection #sgradata, ExplorerSection #explorer, BlocksSection #blokove, GallerySection #galeriya, ParkingSection #garazhi, InquirySection #kontakti.
- `GrHero.jsx`: `section.grhero.dark#top` (:43); `ResponsivePicture image={grImages['gr-dusk']} sizes="100vw" priority` (:45); facts (:40, :58-65); CTAs `Button href="#explorer" variant="solid"` „Изберете апартамент“ and `Button href="#zapitvane"` „Запитване“ (:69-72).
- `BlocksSection.jsx`: `section.sec.blocks#blokove` (:84); hinge „Два блока, по 96 апартамента“ (:86-93); per block `.blk.blk--a|b#blk-a|b` (:98): `.blk__name`, `.blk__sub` (:31), `BlockGrid` (:103), `BlockStats` (:39-76: `ul.legend`, `p.blk__types` via `typeWord`, placeholders from `TYPE_WORDS` in `src/utils/roomTypes.js:8-12`), then `p.blk__note` (:64) or `ul.blk__expo`.
- `gr.css`: `.grhero` (37-46), framing 50% 62% (:68) and 68% 62% on phones (:482), gradient `.grhero::after` (72-78), entrance (558-609); blocks 317-350, 554-555; `.gal__photo--dusk` (:360).
- GR block page: `golden-residence-block.jsx` handle solid (:18), og `facade-cut` (:31), `BlockRoute` → `<BlockPage block={letter}>` (:36); `src/explorer/BlockPage.jsx`: `PRELOADS` (:29, :41), `.bp.hinge` head (44-58), `ExplorerSection initialBlock` (:59), inquiry (:60).
- Tests: `BlocksSection.test.jsx:35, 46, 68`; `gr.test.jsx` 166, 175, 184, 190, 195, 203, 210, order 349, handle 358, og 364; `gr.prerender.test.jsx` 50, 106, 120, 136, 149; `gr.css.test.js` 64, 81, 136, 142, 153; `home.css.test.js:172` (`home.css:1118` equals `gr.css:77`).
- `BlockGrid` is imported only by `BlocksSection.jsx:7` and `MnBlocks.jsx:8`; `blockGrid.css` loads only through `BlockGrid.jsx:7`; `ParkingSection.jsx:62` uses `.blk__name`, styled at `blockGrid.css:28-34`.

### 2.2 Многофамилна
- `mnogofamilna.jsx`: handle solid (:34); `PRELOADS` (:41, :54); og `mn-dusk` (:50); order (:56-63): MnHero #explorer, MnBlocks #blokove, MnList #spisak, MnBuilding #sgradata, MnGallery #galeriya, Inquiry #kontakti.
- `MnHero.jsx`: `section.mnx.dark#explorer` (:69); `<Facade project mode="full" caption>` (:101-109) → `facade.picture` (`Facade.jsx:96`, `:375` `className="fx__pic" priority={priority}`), then `<Lights>` (:376); CTAs „Запитване“ (#zapitvane), „По критерии“ (#spisak) (:93-98).
- `src/explorer/projects/mn.js` facade (:66-92): `picture: twin` (mn-dusk-off, :47), `art: onPhones(twin)` (:57-60), `priority: true`, `lit: litRender` (mn-dusk, :48), `litArt`, `sizes '(max-width: 900px) 170vw, (max-width: 1365px) 860px, 66vw'`, `className 'fx--mn'`, `seam`, `bands: BANDS` (:29), `Lights: FacadeLights`, `namesApart: true`; `plans` (:93-102), floors map (:22); `floorMeta`/`floorWord` name floor 10 „тавански етаж“/„тавански“ (:100-101); `loadPlans` → `./mn.plans` (:103).
- `mn-facade.css` (imported only by `FacadeLights.jsx:3`): geometry 23-34; render box at y 56.2 / 1200×732.5 (52-71), registered to the 2400×1465 dusk render; `.fx__pic { opacity: 1 !important }` (:76); `.fx__lit` bands (79-99); block names' dark text-shadow (:108); phone crops (131-151); lights entrance (162-193).
- `MnBlocks.jsx`: `.sec.mnb#blokove` (:58), hinge (59-68); per block `.blk#blk-a|b`: h3, `.blk__sub` (:33), `BlockGrid` (:79), `.blk__stats` (80-92, `<TypeCounts>` and „ · по данни към {dated}“), `Button to=/projects/${project.id}/${id} className="blk__go"` „Преглед на блока“ (93-95); exports `TypeCounts` (:41), imported by `MnBuilding.jsx:9`.
- `MnBlockPage.jsx` (route `mnogofamilna-block.jsx`: solid :19, og mn-dusk :32, `BlockRoute` :37): `.mbp`/`.mbp--b` (:236), `Head` (110-132), `Floors` (134-230): `blockFacade(project, block, SIZES)` (:136), `plan = planOf(project.plans, block)` (:150); `openRow` reads `row.querySelector('.mbr__plan svg').getBoundingClientRect()` (:188) and `openFromFacade` the same (:195): both throw once the mini plan goes; `.mbl.split#explorer` (:207) with `.mbl__pin` and `<FloorRows>` (:227).
- `FloorRows.jsx`: `.mbl__rows` (:64); `article.mbr[data-k]` (:70), `p.mbr__no` (71-74), `.mbr__body`: `h3.sr-only` „Етаж N“, `FloorMeta .mbr__meta` (:79), `FloorCounts .mbr__counts` (:80), `div.mbr__plan > PlanSvg mode="mini"` (81-83), `.mbr__foot` with `FloorRange` and `Button .mbr__go` „Отворете плана“ (84-89); CSS `mn-block.css` 185-207, 289-295.
- Other sections: MnList lazy `UnitList` in `.sec.mnl#spisak`; MnBuilding `mn-persp` with `mn-night mn-night--persp` (70-75); MnGallery spreads (23-40: mn-block-a/b, mn-front, mn-persp with `mn-night*`, mn-plan-drawing, mn-garages); night grade `mn.css:256-277`; onyx grounds `mn.css` 33, 130, 154, 182.
- Tests: squares `mn.prerender.test.jsx` 155 (160, 171, 186, 198), `mn.test.jsx` 107, 116, `mn.motion.test.jsx:93`, `mn.css.test.js` 187, 201, `mn.engine.test.jsx` 205+; order `mn.prerender.test.jsx:142`; mini plans `mn-block.prerender.test.jsx:115`, `mn-block.test.jsx:150`, `mn-block.motion.test.jsx` 192, 204; night facade `mn.prerender.test.jsx` 86, 97, 123, `mn-block.prerender.test.jsx:143`, `mn.css.test.js` 43, 71, 106-139, 155; `FacadeLights.test.jsx` 29-77; night grade `mn.css.test.js` 227, 240, 249, `mn.prerender.test.jsx` 209, 243; og `mn.test.jsx:445`, `src/routes.test.jsx:72-75`.

### 2.3 Продажби
- `projects.jsx`: handle overlay (:35); `PRELOADS = [availabilityPreload, DISPLAY_FONT_PRELOADS[0]]` (:42); og `gr-corner` (:51); `Gateway onOnly` (#top), `FloorLedger` (#etazhi), `FreeList` (#svobodni), `Closing` (100-103); `only()` (94-97).
- `Gateway.jsx`: `LOOK` (23-36: `grImages['gr-dusk']`, `mnNight['mn-dusk']`, sizes `'(max-width: 900px) 100vw, 62vw'`); `section.gw#top`; `article.gw__half.gw__half--{key}.dark` (:72) with `ResponsivePicture priority={gr} eager={mn} className="gw__ph"` (:73), `StatusBar` (:49), „Разгледайте сградата“ to `page+explorer`, `a.gw__only href="#svobodni"` (100-110).
- `FloorLedger.jsx`: `FloorLedger({ buildings })` (:84), building toggle `.ff__tabs[role=group][aria-label=Сграда]` (112-126), `.ff__stage[data-building]` → `.ff__blk[data-blk]` (130-153); `FloorRow` (:22) = `button.fr` with `aria-expanded`, `aria-controls`, aria-label „Блок X, етаж N: {words} от {all}“, squares `.fr__c`; panel `div.fr__open` with `Link to={building.unitHref(label)}`.
- `buildings.js`: `building()` adds `unitHref` (24-30); gr page `/projects/golden-residence`, explorer `#explorer`; mn page `/projects/mnogofamilna-sgrada`, explorer `''`; `useBuildings()` (:57).
- `projects.css`: `.gw` (:18), `.gw__title` #EFE9DD (31-50), `.gw__half::before` (75-82), hover `brightness(.42)` (:179), ledger `.ff`/`.fr` (192-328, phones 476-493).
- Tests: ledger `projects.test.jsx` 75, 85, 95, `FloorLedger.test.jsx:14`, `projects.prerender.test.jsx:78`, `projects.hydration.test.jsx:64` (16 `button.fr`), `projects.css.test.js` 41, 45, 59, 64, `scripts/smoke/smoke.mjs:1318-1343`; Gateway `projects.prerender.test.jsx:46`, `projects.test.jsx:34`, `projects.css.test.js:27`; `.dark` `projects.prerender.test.jsx:57`.

### 2.4 Home
- `Home.jsx` order (48-55): SeamIntro, SplitHero #proekti, Company #za-nas, Services #uslugi, Works #obekti, Teaser #etazhi, Inquiry #kontakti, EuPoster #es-proekt; handle overlay (:26); `PRELOADS` (:32); og gr-dusk (:41).
- `SplitHero.jsx`: `section.hero.dark#proekti` (:136); GR half Link with `state: { arrive: 'hero' }` (120-132), gr-dusk `priority` (:164); MN half mn-dusk `eager fetchPriority="low"` (:184).
- `ServicesSection.jsx` `.svc__cols.dark` (:81); `WorksSection.jsx` `.works__media.dark` (:195); `TeaserSection.jsx` `Facade project={GR_PROJECT} mode="compact"` (:89), `openFloor` → `navigate(`${GR}?floor=${block}-${floor}`)` (71-75).
- `home.css`: `.hero` (119-128), `.half::before` (166-173, phones 919-920), framing (161-162, 917-918), shade and move (1084-1118); `.svc__cols` (432-439), `.svc__img img { filter: brightness(.66) }` (:479), `::after` (483-488); `.works__media` (:673); `.teaser` (:799).
- Tests: `lightIslands.test.jsx` (`.hero`, `.works__media`, `.svc__cols`); `home.prerender.test.jsx:77`; `home.test.jsx` 106 (order), 121 (og); `home.css.test.js` 134, 172, 229; `teaser.test.jsx` 113, 125 (`?floor=А-5`).

### 2.5 Other pages
- About: `Wall.jsx:92` `section.wl.dark#top`; `about.css:71` `.wl__t img { filter: brightness(.5) saturate(.82) }`, :73 centre tile, `.wl__veil` (86-92), `.wl__after::before` (132-139); test `about.prerender.test.jsx:49` (:65 asserts `.dark`).
- Contact: `ContactInquiry.jsx:320` `div.ask__media.dark`; `PlateContent` (145-159): svc-* strips (117-121, :151), gr-dusk (:157), mn-dusk (:158), `<Mark/>`; `contact.css` `.ask__frame` (148-154), `::after` (156-162), `.strip img { brightness(.74) }` (:197), the light copy (683-705); tests `contact.css.test.js:153`, `contact.prerender.test.jsx:130` (gr-dusk src), `contact.test.jsx:102` (og).
- 404: `LostPlan.jsx:35` `PLAN = '/img/plan-a-1200'` in its own `<picture>` (74-77); `notfound.css` umber (:40), `.lost__drawing { opacity: .4 }` (:67), `.lost__cut` (:82); `plan-a`, `plan-b`, `mn-plan-line` are ivory lines (#EFEADE) on transparent: they vanish on paper. Tests `notfound.css.test.js` 84, 109, 124, `not-found.prerender.test.jsx:122`.
- EU: no `.dark`; logos on `.eu__plate` (#F7F4EE, `shell.css:235-241`).
- „Dark ground“ tests (`root.test.jsx:491`, `shell.test.jsx` 300, 314, 323, `blog.test.jsx:66`) assert only that `#main` lacks `on-light`/`legacy-ground` and that `.grain` exists.

### 2.6 `src/data/images`
Each entry `{path, w, h, widths, color, og?}`:

| key | file | w×h | widths | notes |
|---|---|---|---|---|
| gr-dusk | golden-residence | 2400×1380 | 800,1400,1600,1920,2400 | og |
| gr-cornerView | golden-residence | 2222×1728 | 640,1024,1600,2048,2222 | `kind: copy` (no og possible) |
| facade-cut | golden-residence | 2400×1198 | 1200,2400 | og, alpha |
| plan-a / plan-b | golden-residence | 1200×845 / 1200×847 | 1200 | ivory lines |
| mn-dusk | mn-night | 2400×1465 | 800…2400 | og |
| mn-dusk-off | mn-night | 2400×1465 | 800…2400 | |
| mn-front | mnogofamilna | 1352×829 | 480,800,1352 | same camera as mn-dusk |
| mn-persp | mnogofamilna | 1356×826 | 480,800,1356 | |
| mn-plan-drawing | mnogofamilna | 1748×900 | 900,1748 | |
| mn-plan-line | mn-plans | 2400×1236 | 1200,2400 | ivory lines |

Users: gr-dusk `GrHero.jsx:45`, `SplitHero.jsx:164`, `Gateway.jsx:25`, `ContactInquiry.jsx:157`, `GallerySection.jsx:24`; mn-dusk `SplitHero.jsx:184`, `Gateway.jsx:31`, `ContactInquiry.jsx:158`, `mn.js:48`; mn-dusk-off `mn.js:47`; gr-cornerView only a wall tile (`about/photos.js:30`).

### 2.7 `ResponsivePicture` and preloads
- `ResponsivePicture({ image, alt, sizes, priority=false, eager=false, fetchPriority, className='', imgClassName='', art })` (:37): colour background, `art` sources, AVIF and WebP `<source>`s; `<img>` = largest WebP; eager with `priority`/`eager`; `fetchPriority` high with `priority`.
- `preloadWithDocument(links)` (`src/utils/documentPreloads.js:25-28`) forwards no `imageSrcSet`/`imageSizes`.

## Map 3: image pipeline, budgets, scripts

### 3.1 Image pipeline (`scripts/images/build-images.mjs`, `sources.json`)
- Entry: `id`, `group`, `src`, `widths`, optional `kind:"copy"`, `crop:{left,top,width,height}`, `quality:{avif?,webp?}` (over `{avif:50,webp:74}`, :15, :93), `og:{left,top,width,height}` (a window after the crop, ≥1200×630, ratio 1200:630). Formats fixed `['avif','webp']` (:16). `src` repo-relative, absolute or `git:<ref>:<path>`.
- Encoded (74-106): `extract(crop)`, one PNG buffer, an all-opaque alpha dropped; widths deduplicated, sorted, kept if ≤ the crop's width; `"widths": []` gives one rung at the crop's own width (a mixed list never adds it); `public/img/${id}-${width}.{avif,webp}`.
- Copy entries (108-138) refuse `og` (:154).
- Manifest `src/data/images/${group}.json` (:160), keys sorted; `{path:"/img/<id>", w, h, widths, color, og?}`; `w`, `h` after the crop.
- A run skips existing outputs by filename (:97); to re-crop an id delete `public/img/<id>-*.{avif,webp}` then `npm run images` (recipe at `mn-lights-off.mjs:35-41`); `--force` re-encodes all 1,206 files. Output: `wrote <file>`, then `images: N entries in M groups`.
- Tests over the data: `src/pages/works/works.test.js:119-132` (each `src`, `.webp`/`.jpg` stripped and lowercased, once outside group `wall`); `src/assets.test.js:84-88, 103-112` (every named file exists; `public/{images,img,og}` holds no file nothing names); `scripts/images/mn-lights-off.test.mjs:19` reads `mn-dusk`'s `src` at load.
- Group cost (each manifest imported whole): `golden-residence.json` reaches `/`, GR, `/projects`, `/contact`; `mn-night.json` reaches `mn.js`, SplitHero, Gateway, ContactInquiry, MN routes; `mnogofamilna.json` MnBuilding, MnGallery; `mn-plans.json` only lazy `mn.plans.js`. A `?query` copy must be listed in `scripts/client-chunks.mjs` COPIES (123-141).
- One sheet file is a stub: `src/assets/продажби/project 2/architecture-b-floor-1.png` is a 118-byte text data URI; the real Б1 is in `project 2/architectures-b/`.
- Sources (all RGBA but opaque): А1 `project 2/architecture-a-floor-1.png` 2458×1738; А2–А8 `architectures-a/` 2026–2028 × 1428–1432; Б1–Б8 `architectures-b/` 2446–2456 × 1730–1736; day render `project 1/2_page-0001.jpg` 2481×1755 (3-channel), picture rows 57–1541, white above, caption below.

### 3.2 `scripts/check-dist.mjs` (`npm run check:dist` after `npm run build`)
- Budget 163,840 B (:86); `MIN_ROOM = 512` (:93); `CAPS` (100-103) `'/': 158_566`, `'/projects/golden-residence': 162_528`; `MUST_BE_V2` (111-125), 13 routes.
- First-load JS = gzip of every `modulepreload`, module script and inline-module import (208-226, 245-247).
- Measured 2026-12-06 on the 2026-11-19 build:
  ```
    /                                            8   150.1 KiB  153,702 B  OK, 10,138 B of room, 4,864 B under its cap of 158,566 B
    /projects/golden-residence                  11   154.4 KiB  158,060 B  OK, 5,780 B of room, 4,468 B under its cap of 162,528 B
    /projects/mnogofamilna-sgrada/block-a       13   154.3 KiB  158,007 B  OK, 5,833 B of room
  ```
  Room elsewhere: MN 5,781 B; /contact 8,005; /projects 10,486; /about 11,166; GR block pages 11,936; /blog 12,716; /eu-proekt 27,209; /404 27,242. Motion chunk 52.5 KiB, Flip 9.2 KiB.
- Pass: `check:dist: OK, no agency branding…` and `check:dist: OK, every route in MUST_BE_V2, …`; failure: `FAIL, <reason>`, `check:dist: FAILED, …`, exit 1.

### 3.3 `scripts/perf/lighthouse.mjs`
- `npm run perf -- <path|url>… [--h1] [--categories=…]`, no default routes; from Git Bash prefix `MSYS_NO_PATHCONV=1`; serves `build/client` over HTTP/2; `npx --yes lighthouse@13.6.0` mobile defaults (412×823, DPR 1.75, slow 4G, 4× CPU); 3 runs, medians; reports in `$PERF_REPORTS` or `%TEMP%\ksmstroy-lighthouse\`. No pass/fail gate: exit 0 whenever the runs finish.
- Last figures: `/` 2.28 s, `/projects` 2.43 s, `/about` 2.49 s (polish); M4 only: GR 0.94 s, GR block-a 0.91, MN 2.43, MN block-a 2.44, /blog 2.27, /contact 2.13.

### 3.4 Browser scripts
- `scripts/smoke/static-server.mjs [root=build/client] [port=4190] [--latency=ms] [--h2]` answers `/api/availability` from `scripts/smoke/fixtures/sheets/`.
- `scripts/smoke/smoke.mjs` (`npm run smoke [-- paths… --scroll-lock --focus-ring --phone-hero --explorer]`, port 4190): fresh profile on the default theme; focus-ring check expects ivory `rgb(239, 233, 221)` (238-252); pins deep-link dialog names (182-218), the Продажби row `Блок А, етаж 5:` (315-319), explorer floors (281-309), stage selectors (1259-1308), ledger (1318-1343), explorer steps (1416-1434). Pass: `smoke: PASS, 32 URLs at 2 sizes and … (N s)`.
- `scripts/sweep/sweep.mjs [--base] [--out] [--shots] [--theme dark|light|both] [--route]`: needs a running server; theme by hardcoded `localStorage 'ksm-theme'` (:88), `sessionStorage ksm-intro=1`; 11 routes (:29) × 15 sizes (:33); layout checks only (40-72); `report.json`; exits 1 on any problem; runs at import (no main guard).

### 3.5 Contracts, vitest, lint, git
- `tests/contracts/`: `site.jsx` (`renderSiteAt`, `goOffline`, `pageText`, `mainText`, `ROUTES`); `availability.test.jsx` on GR block-a: `findAllByText(/^(3 етаж|етаж 3)$/i)` (own text nodes) is clicked and opens floor 3; a unit's entry is `row` or `button` named `^А 301(?!\d)` carrying Блокиран/Свободен/Скоро/Продаден(и); legend `/Свободен\s*Резервиран\s*Продадени?\s*Блокиран/`; count `/(?<!\d)1\s*блокиран|блокирани:?\s*1(?!\d)/i`; a blocked unit offers no `/запитване|^контакт$/i` action, a free one does. `eu-visibility.test.jsx`, `routes.test.jsx`.
- Vitest in `vite.config.js:165-171` (jsdom, globals, `src/test/setup.js`, `css: false`; `src/**/*.test.{js,jsx}`, `tests/**/*.test.{js,jsx}`, `scripts/**/*.test.mjs`); script tests use `// @vitest-environment node`. Helpers in `src/test/`: `css.js` (rulesOf, atRulesOf, valueOf, rulesFor, specificity, outweighs, NO_PREFERENCE, firstViewportMotionProblems), `media.js`, `pointer.js` (mouseClick, tap), `arrivals.js`, `gsap.js`.
- sharp ^0.34.5, puppeteer-core ^25.17.0 (Chrome at `$CHROME_PATH` or `C:/Program Files/Google/Chrome/Application/chrome.exe`), vitest ^4.1.12, jsdom ^29.1.1; shell Node v22.23.4 (engines ask 24).
- ESLint: `**/*.mjs` node globals; vitest globals only for `**/*.test.{js,jsx}` and `src/test/**` (a `.test.mjs` imports from `'vitest'`); in-page functions need `/* global document, getComputedStyle, window */`.
- `public/img` and `src/data/images/*.json` are committed; `scripts/.preview/` is ignored (check sheets go there). Precedents: `src/data/maps/golden-residence.floors.json` (imported by `gr.plans.js:11`), `scripts/validate-maps.mjs`.

## Map 4: the explorer

### 4.1 Context and state
- `useExplorer.js:52` `ExplorerContext`, `:55` `useExplorer()`. `ExplorerContext.jsx:70` `ExplorerProvider({ project, routeBlock = null, children })`; value (194-197) `{ ...state, model, snapshot, project, dated, openFloor, openUnit, closeStage, setFloor, setBlock, railFocus, railFocused }`.
- `openFloor(block, floor, unitLabel?, meta?)` (:158), meta `{ fromRect, opener }`; with a label and motion the unit follows after `UNIT_AFTER_MS = 820` (:68). `openUnit(label, opener?)` (:170). `closeStage`, `setFloor(absFloor)`, `setBlock(letter)` (181-184). `railFocus`, `focusRail`, `railFocused()` (190-192). Surfaces state :139, load 141-156, `<surfaces.ExplorerDialogs …/>` 202-217.
- `useExplorerState({ routeBlock = null, floors })` (`useExplorerState.js:30`) → `{ stage, unitId, view, openFloor, closeStage, setFloor, setBlock, openUnit, closeUnit, setView }`; params after hydration (35-37); writes `navigate('?…', { replace: true, preventScrollReset: true })` (:51).
- `floorParam.js`: `parseFloorParam(value, routeBlock, floors)` (:19), `formatFloorParam({block, floor}, routeBlock)` (:32). Home's teaser navigates to `/projects/golden-residence?floor=${block}-${floor}`.

### 4.2 Lazy loading
- `ExplorerDialogs.jsx:125` renders PlanStage (175-188: `covered={showUnit}`, `onFloor=setFloor`, `onBlock=setBlock`, `onUnit=openUnit`) and UnitPanel (191-199: `onClose=state.closeUnit`, `onStep`); `plans = plansOf(project)` (:126); focus return 137-164 (`railOf` :63 = `#explorer .fx__cnt[data-k="А-5"]`, `rowOf` :66, `.ps__close` :156); the inquiry: `closeStage()` then `presetInquiry({ option: project.option, pick: { project: project.id, label } })` (166-170).
- `surfaces.js` re-exports FacadePanels, FacadeSheet (:27), ExplorerDialogs (:28), `hasPlans`, `loadPlans`, `plansOf` (:29), `loadList` (:33), idle preload (35-45). `loadSurfaces(project)` (`loadSurfaces.js:20`) starts `project.loadPlans()`; `loadedSurfaces(project)` (:12) gates on `hasPlans` (`ExplorerContext.jsx:139`, `Facade.jsx:148`).
- `plans.js`: `drawingOf` (:39) = `${path}-${widest}.webp`; `plansOf(project)` (:53) → `{ 'А': plan, 'Б': plan }`; `hasPlans` (:64); `loadPlans` (:70). GR `gr.js:40` `loadPlans: () => import('./gr.plans')`; `gr.plans.js` exports `floors`, `drawings` (:15), `unitNumber`, `floorMeta`. MN plans on the project (`mn.js:93-102`) plus `./mn.plans` (`drawings` = mn-plan-line, `className 'plan--mn'`, `own`, `mn.plans.css`).
- `explorer.css` loads with the page (`Facade.jsx:10`, `PlanSvg.jsx:7`).

### 4.3 PlanStage
- `PlanStage({ project, plans, dated = null, model, block, floor, fromRect = null, covered = false, onClose, onFloor, onBlock, onUnit })` (:160); data (:169); plan always `plans[block]` (:200, :301, :331, :393); `useScrollLock('var(--umber)')` (:168).
- Constants (46-51): MINI_PAD 4, STAGE_PAD 14, FOCUS_AFTER_MS 700, FOCUS_AT_ONCE_MS 30, CLOSE_FADE_S 0.3.
- Portal (:284); root `div.ps.dark` (:288) `role="dialog"`, `aria-modal`, `aria-labelledby`, covered → `aria-hidden` + `inert`, `data-lenis-prevent`; bar: `h2.ps__title` „Блок А · <em>Етаж 5</em>“ (:298), `FloorMeta … className="ps__meta"` (:301); `.seg.ps__blocks` (304-310); `.step.ps__step` (311-321); `button.ps__close` „Към сградата“ (:323); `.ps__plan` with `<PlanSvg mode="stage" hot …>` (330-338) and `Inspector` (136-158); `.ps__side > .ps__scroll`: `FloorCounts`, `StatusLegend`, `.ps__list > table.utable` (headers Имот, Вид, Обща площ, Статус 352-355; rows `tr.row` tabIndex 0, 359-378); `.ps__hint` (:383); `.ps__ghost` (:391).
- Motion: `morph()` (98-133, backgroundColor `rgba(26,23,20,…)` :124, `--drawing` fallback .6 :130); fade in (:206, the path without `fromRect`); afterimage (214-223); crossfade (228-244); focus timer (248-257); keys (260-275: Escape, trapTab, PageUp/PageDown except inside `.ps__list`).

### 4.4 PlanSvg, planGeometry, planModes
- `PlanSvg({ plan, units, mode='mini', viewBox, hot=null, focus=null, label, fit=true, onUnit, onHot })` (:66); only 'stage' interactive (`role=button`, `aria-label=unitButtonLabel`, :71, :168).
- `fillOf` (58-64): free `PALETTE['status-free']` .46, reserved/sold patterns, none 'none', else blocked .1; patterns (141-148), id `pl${useId()}` (:69).
- Per unit (163-188): `g.u[data-suffix][data-status][data-hot][data-focus]` → `path.u-fill`, `path.u-blocked`, `path.u-shape` (pathLength 1), `text.u-label` at `labelPoint`, `path.u-hit`. Drawing `image.drawing` (150-162). viewBox `viewBox ?? planBox(plan, pad)` (:72).
- `PLAN_MODES` (`planModes.js:4-8`): mini 4/16/10/1 no drawing; stage 14/8/12.5/1; crop 14/5/13/1.2; `sizePlan(svg, scale, mode)` (:15) writes `--fs`, `--hs`, `--lw`, `--dash`.
- `planGeometry.js`: `planFor` (:14), `planOf` (:25), `planBox` (:38), `labelPoint` (:65), `planShapes` (:90), `cropFor(box, aspect)` (:102). `geometry.js`: `bbox` (:10), `pathD` (:19), `floorShapes` (:22), `facadeOf` (:38).
- `golden-residence.floors.json`: 2 entries (А: `architecture-a-floor-2.webp`, 1200×845; Б 1200×847), `appliesTo` floors 1–8, 12 shapes `{ type: 'apartment', unitSuffix, polygons }`. MN map: one entry, `building-all-floors-architecture.webp`, 1200×618, blocks А and Б, floors 2–10, 8 shapes (the same picture as `mn-plan-drawing`, 1748×900, and as `mn-plan-line`, 2400×1236). The `image` field is not read; drawings come from the image manifests.
- Other PlanSvg users (mini): `FloorPanel.jsx:83`, `FloorSheet.jsx:100`, `pages/mnogofamilna/FloorRows.jsx:82`.

### 4.5 UnitPanel
- `UnitPanel({ model, unitId, ...handlers })` (:125) → `Panel({ plans, dated, model, unit, onClose, onStep, onInquire })` (:130); `useScrollLock(SCRIM='#0A0907')` (:61, :136); `plan = plans[unit.block]` (:137); `crop = cropFor(shape.bbox, aspect)` (:142, 150-163); `own = plan.own?.[unit.label]` (:145), `.seg.up__views` (281-288), `.up__own` (291-300).
- Root `div.up.dark` (:268); `.up__l` with `<PlanSvg mode="crop" viewBox={crop} focus={unit.suffix}>` (:290), `.up__cap` (:301); `.up__r`: `p.up__id`, `.up__sub` (312-318), `dl.up__dl` (319-327: Застроена площ, Идеални части, Обща площ, Вид, Изложение, Статус, Цена), `.up__date`, `.up__note` (NOTES :74), `.up__actions` (ACTIONS 68-72, 330-336), `nav.up__nav` (337-348); `button.up__close` „Затворете“ (:350).
- Motion: halves and seam (176-191), afterimage .25 s (205-215), focus after 500 ms (20 ms without motion, :218), Escape in capture (231-243).

### 4.6 Model and status
- `model.js`: `floorKey(block, floor)` → 'А-5' (:15); `buildModel(data, {id})` (:52) → `{ units, floors: Map<'А-5', {block, floor, units, counts {available, reserved, sold, blocked, total}, colour}>, blocks: {'А': {counts, types, exposure}, …}, totals }`; `findUnit(model, id)` (:78).
- Unit (`data/availability/select.js:37-43`): `{ id: 'А501', label: 'А 501' (MN 'А-101'), kind, block, floor, suffix, builtArea, idealParts, totalArea, type, exposure, price, status: 'available'|'reserved'|'sold'|'blocked'|'unknown', statusText }`.
- `components/ui/status.js`: `STATUS_ORDER` (:8), `statusKeyOf` (:24), `statusLook` (:27), `statusWord(status, count)` (:31). `StatusGlyph` (`StatusSwatch.jsx:29`), `StatusSwatch` (:38), `StatusCount` (`StatusCount.jsx:12`), `StatusChip` (`StatusChip.jsx:12`), `StatusLegend` (`StatusLegend.jsx:11`). `unitButtonLabel` (`utils/units.js:95`). The phone number: `PRIMARY_PHONE` (`src/config/site.js:42`).

### 4.7 Facade
- `Facade({ project, model, mode='full', caption, initialBlock='А', active=true, focusRail=null, hotState, onOpenFloor, onRailFocused })` (`Facade.jsx:91`); modes 'full' (panels and sheet), 'compact' (Home), 'block'. Users: `ExplorerSection.jsx:185` (full), `MnHero.jsx:101` (full), `MnBlockPage.jsx:213` (block), `TeaserSection.jsx:89` (compact).
- `open` (:224), `openFromFacade` (:232), clicks/keys 240-321, phone block switch `.fxm .seg` 346-355, focusRail 117-130, `fx` object :341, `<Lights>` :376.
- `FacadeRails({rails, model, hotKey, railRefs})` (`FacadeRails.jsx:24`): `button.fx__cnt(.is-zero)(.is-hot)` with `data-k`, `data-colour`, `--cy`; `.f`, `.d` > `StatusGlyph`, `.n` (free count or „—“), sr-only „етаж N“; `railName` (19-22).
- `useHotFloor({compact, isFloor})` (:23) → `{hot: {key, source, on}, lens, setHot, clearHot, scheduleClose (320 ms), cancelClose, giveWay}`; `isPhone` (:21); `useLastPress` (:75).
- `FacadePanels`, `FacadeSheet` (`FacadeSurfaces.jsx:33, :60`); `FacadeLights({model, project, block})` (:28), MN only (`mn.js:85`, `blockFacade.jsx:32`).
- Dark literals: `explorer.css` 440, 449, 486, 656, 754, 912; `PlanStage.jsx` 124, 168; `UnitPanel.jsx:61`; `mn.plans.css:36`; lens `.fx__dim`/`.fx__tint` (`explorer.css` 171-184).

### 4.8 ExplorerSection and BlockGrid
- `ExplorerSection({ headingLevel=2, initialBlock })` (:66): `section.explorer#explorer` (:151); `h2.h2#ex-h` „Изберете <em>апартамент</em>“ (:157); `ViewTabs` (:162); `p.lead` with RollingNumber; legend (173-181); `StaleNotice` (:182); `#ex-visual` Facade (184-196); `#ex-list` UnitList (197-199); `switchTo` (107-128). Users: `routes/golden-residence.jsx:53`, `BlockPage.jsx:59`.
- `BlockGrid({ model, block, onUnit, project })` (`BlockGrid.jsx:48`); importers `BlocksSection.jsx:7`, `MnBlocks.jsx:8`; tests BlockGrid.test, BlockGrid.motion.test, `mn.engine.test.jsx:5`.

### 4.9 Tests that pin the explorer
- `PlanStage.test.jsx`: dark (431, 199), drawing plan-a (146, 151), patterns (121), bar suite (44-105), table (109), children (132), inspector (173), covered (225), morph (256-375), focus timing (208, 405), afterimage (415).
- `UnitPanel.test.jsx`: dark (434, 232), crop and plan-a (151), own plan (334-401, mn-plan-line href 396), motion (291), facts (128), prev/next (166), offers by status (68-116).
- `PlanSvg.test.jsx`: patterns (129), statuses and the '501' label (76), blocked dashed (103), none (118), mini pad (92), sizes (34-73).
- `explorer.css.test.js` 139-259 (grounds 143, 145, 156; drawing .6/.78 176; outlines 181; `.up__box` 188; phones 192; `.ps__scroll` 264).
- `plans.test.js` (78-79, 42, 61), `geometry.test.js` (90, 125), `planMotion.test.js` (59), `ExplorerSection.test.jsx` (focus return 160-243, 335-462; open in place 144; head 79), `Facade.test.jsx:147`, `Facade.motion.test.jsx` (58, 117), `mn.engine.test.jsx` (120, 142-185), `BlockGrid.test.jsx:56`, `blockGrid.css.test.js:44`.
- Outside: `mn.test.jsx:175-206`, `mn.css.test.js:158-159`, `lightIslands.test.jsx:11-12`, `smoke.mjs:1259-1308`, `src/assets.test.js:13`.
