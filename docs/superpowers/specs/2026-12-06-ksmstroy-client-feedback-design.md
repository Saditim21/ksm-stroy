# KSM Stroy v2: the client's review (light, floors, readable plans): design

- **Date:** 2026-12-06.
- **Branch:** `feat/client-feedback`, off `redesign-v2` at 072b7c1. Local only: nothing is pushed until the user has reviewed the result.
- **Mockups (approved):** `C:\ksm-stroy\design\2026-12-06-client-feedback\`. Its `serve.mjs` serves them at
  http://127.0.0.1:4411/design/2026-12-06-client-feedback/, and screenshots are in `shots/`.
- **Mockup tools:**
  - `build.mjs`: the sheets and data;
  - `snap.mjs`: wall snapping;
  - `fitall.mjs` and `fitcheck.mjs`: carry an outline to every floor and measure the fit.

## 1. Intent

KSM reviewed the client preview (https://ksm-stroy-preview.vercel.app, built from `redesign-v2`). On 2026-12-06 the user passed on four asks:

1. **A lighter site.** Buyers of these apartments are older, and light is easier for them. The site already has a light theme, but its photographs stay dark in it: night renders under dark veils.
2. **An easier way to the availability, the floor plans and the apartments.**
3. **The squares grids.** „Два блока, по 96 апартамента“ shows every apartment as a square, and it confused the client until the user explained it. Improve or replace it; otherwise leave it.
4. **Readable room areas.** With a floor or an apartment open, the m² printed in each room (bathroom, kitchen…) hide behind the green fill.
   - The client: "it should be very precise with the numbers based on the architectures of the floors and apartments, so we dont show fake data".
   - Production's block page (https://www.ksmstroy.com/projects/golden-residence/block-a) shows them better.

The user agreed to every proposal in Claude's reply ("yes, I agree with all listed") and added: "We still need to keep the green, red and yellow colors for the availability". Shown the three mockup screens (Golden Residence, desktop, light), the user said "thats good".

**Why this matters.** The site is for buyers who should find a free apartment and read its rooms without anyone explaining. KSM reviews this round before anything reaches production, and production happens only once KSM approves and the user says go.

## 2. Goals, non-goals, anti-goals

**Goals**

- **G1.** Light by default on every page, with the dark theme one click away.
- **G2.** From any page, the floors and their free apartments are one obvious step away, and from a floor, any apartment is one click away.
- **G3.** A plain floor list (per block, top floor first, counts in words and a status bar) replaces every squares grid:
  - Golden Residence's and Многофамилна's „Два блока“;
  - Продажби's „Етаж по етаж“;
  - the mini plans in Многофамилна's block-page floor rows (§5.3).
- **G4.** On an open floor or apartment, the room names and areas printed on the architect's drawing **of that floor** are readable and uncovered.
- **G5.** Availability shows as green (free), yellow (reserved), red (sold) and grey (blocked), everywhere, in both themes.

**Non-goals**

- No typed room list or room-area table. One may come later, only if KSM confirms the room names; the drawings are the source.
- No new routes or URLs. The explorer's address parameters (`?floor=`, `?unit=`, `?view=`) keep working.
- No change to:
  - the data sources (the sheets via `/api/availability`);
  - the inquiry flow;
  - the GR landing (goldenresidence.dianahomes.bg).
- No production deploy, no push.
- The preview's broken Block А variable (`VITE_GOOGLE_SHEET_BLOCK_A` on the ksm-stroy-preview Vercel project) is the user's to fix, outside this work.

**Anti-goals: failures even if everything else works**

- Any number on screen that neither the sheets nor the drawings give, or a drawing presented as a floor it is not. That is the "fake data" the client ruled out.
- An outline, tint or badge that covers a printed room name or m².
- A badge or outline on the wrong apartment.
- A dark section in the light theme, outside the exceptions in §5.8.
- A reviewer who toggled the old preview's switch landing on dark and concluding nothing changed.
- A slower first paint: LCP or first-load JS over budget.

## 3. Constraints

- **Process.** Commits go on `feat/client-feedback` only, with no push until the user has reviewed locally. To review: `npm run build`, then `node scripts/smoke/static-server.mjs build/client 4400`. Forms on previews send real leads to KSM, so never submit one while testing.
- **First-load JS budget** (spec §10, `check:dist`):
  - each route stays at or under 160 KiB gzip and keeps `MIN_ROOM`;
  - at the last measure, Golden Residence's page had about 90 B of room and Многофамилна's block pages about 45 B;
  - any new UI in first-load JS must be paid for by what this work removes (§5.9);
  - the sheets, the stage and the panel stay lazy.
- **LCP.** On the slow profile (`npm run perf`) it is 2.43–2.49 s against 2.5 s, and it must not get worse.
- **Tests.** Run vitest here with `npx vitest run --maxWorkers=2`, in the foreground. Many CSS tests pin the dark islands and the old status colours; rewrite them to pin the new rules, never delete them.
- **Accessibility** (Diptych §11):
  - status is never shown by colour alone: chips and tables carry glyph and word, and badges' accessible names say the status;
  - dialogs keep their focus handling;
  - reduced motion is respected;
  - text contrast is at least 4.5:1.
- **Images.** They go through the pipeline: `scripts/images/sources.json` → `npm run images` → `src/data/images/*.json`.
- **Motion.** The user's taste for rich motion still holds.
  - Keep the existing motion for opening and closing the stage and panel and for switching views.
  - New elements use the existing reveal patterns, nothing heavier.

## 4. Approaches

### 4.1 Readable room areas (ask 4)

- **A. Each floor's own architect sheet, uncovered (chosen).**
  - **What it shows.** The floor view and the apartment view show the drawing of the open floor: 16 sheets for Golden Residence. Each apartment is outlined in its status colour with a light tint. Its number sits on a badge where the architect prints it, in the corridor. The printed rooms and m² stay visible.
  - **Why it is exact.** It is exact by construction, and rooms do differ by floor, so one typical sheet would be wrong for most floors:

    | | Floor 1 | Floor 5 |
    | --- | --- | --- |
    | Living room | А101: 22 m² | А501: 21,8 m² |
    | Bedroom | А103: 13,7 m² | А503: 11,7 m² |
    | Terrace | А102: 9,8 m² | А502: 2,6 m² |
    | Built area | А111: 51,88 m² | А511: 55,54 m² |

  - **Cost.** Precise outlines per floor (§5.6), and 16 sheets loaded lazily.
- **B. Today's one typical sheet with a lighter fill.** Cheaper, but it shows floor 2's rooms on every floor: the fake data the client ruled out.
- **C. A typed list of rooms and areas per apartment.** Most legible, but about 1,000 values typed by hand, with room names KSM hasn't confirmed. The user deferred it until KSM confirms them.

### 4.2 The squares (ask 3)

- **A. A floor list (chosen).** A row per floor:
  - „Етаж 5“ and „12 апартамента“;
  - a bar split in status colours;
  - „4 свободни · 2 резервирани · 6 продадени“, or „няма свободни“;
  - „Вижте етажа →“.

  It is production's own pattern and reads without explanation.
- **B. Keep the squares, with a legend and a sentence.** The concept itself is what confused the client.
- **C. Drop the section with nothing in its place.** That loses the per-floor overview the client wants to reach quickly.

### 4.3 Theme (ask 1)

- **A. Light by default, with the switch kept.** Chosen by the user.
- **B. Light only.** Rejected by the user.

### 4.4 Photographs in the dark theme (decided: A)

> **Changed on 2026-12-09 (the user's answer at Gate B).** The buildings' pictures follow the theme: Home's opening and Продажби show both buildings on a light sky in light and at night in dark, and Golden Residence's page shows its day picture in light and the night one in dark. A hovered floor takes its own status colour. The plan's „After Gate B“ has the details and wins where this section differs.

- **A. Day photographs in both themes (chosen by the user on 2026-12-06: "Daytime in both").**
  - One image per section, and preloads that don't depend on the theme: one hero request per visit, with no JS on the light path.
  - The night renders and FacadeLights' lit-floor effect (Многофамилна's facade) retire, which frees first-load bytes on its pages.
  - The dark theme keeps its dark grounds and type.
- **B. Night renders in the dark theme.**
  - Keeps v2's night look for dark visitors.
  - The prerendered head can't know the theme, so the hero preload would have to come from the head script.
  - It needs two image sets and two facade code paths, and dark visitors' LCP gets worse.

## 5. The design

### 5.1 Theme

- **Default.** `:root` carries the light tokens and `:root[data-theme="dark"]` the dark ones, the reverse of today. The head script (`THEME_SCRIPT`, `src/utils/theme.js`) writes `data-theme="dark"` only when the stored choice is dark. The prerendered HTML is light, so a first visit is light without JS.
- **A new storage key** (for example `ksm-theme-2`; `ksm-theme` is no longer read). Every choice stored while dark was the default is dropped, so every reviewer starts on light.
- **The OS setting.** Light holds whatever `prefers-color-scheme` says, because the client asked for light (my call).
- **Browser bar and manifest.** Light paper by default for:
  - the `theme-color` meta;
  - `BAR_COLOUR`;
  - `public/site.webmanifest` (`theme_color`, `background_color`).

  ThemeSwitch corrects the meta for dark after hydration, as it does today.
- **Light tokens** (the approved mockups' `css/mock.css`). They replace polish §5's „травертин“ values:

  | Token | Value |
  | --- | --- |
  | paper | #F6F2EA |
  | paper-2 | #EFE9DE |
  | paper-3 | #E6DED0 |
  | white | #FCFAF6 |
  | ink | #17140F |
  | stone | #5B5448 |
  | brass | #8E6D2C (accents, rules, the current nav item) |

  The dark tokens stay as they are, except reserved (§5.7).
- **The `.dark` islands go,** except §5.8's exceptions. A photograph with text on it gets either a light wash and ink type (the GR hero in the mockup) or the text off the photograph.
- **The header** is ink on paper from the first paint. The rule that it stays dark over dark openings until the page scrolls goes.
- **The switch** keeps its label („Тъмна тема“ in light) and its growing-circle transition.

### 5.2 Navigation

- **Header.** On desktop, the five links from `src/shell/nav.js` sit in the bar between the logo and the right group: Начало, Продажби, Обекти, За нас, Контакти.
  - The current page is underlined in brass (`currentFor`).
  - Below the width where they fit beside the switch, the phone number and „Запитване“ (about 1100 px; the builder's call), the menu button stays and holds the links.
  - Mockup: `1-golden-residence.html`.
- **Project pages: availability right after the hero.**
  - **Golden Residence:** GrHero → the explorer („Изберете етаж“, §5.3) → StorySection → GallerySection → ParkingSection → inquiry.
  - **BlocksSection is removed** (my call):
    - Its squares were the confusing part.
    - Its room-type line per block („56 двустайни · 32 тристайни · 8 ателиета“) moves under the explorer's block tabs, for the selected block.
    - Exposures show in the apartment view, where the sheet gives one (block Б).
  - **The hero's actions:** „Вижте свободните апартаменти ↓“ to the explorer, and „Запитване“.
  - **Многофамилна:** MnHero → MnBlocks (now „Изберете етаж“: block tabs, the day facade, the floor list 10 → 2 with the attic named) → MnList → MnBuilding → MnGallery → inquiry. MnBlocks already follows the hero.
- **Продажби** (`/projects`, the page the client was sent):
  - **Gateway** (the two buildings) goes light, on day photographs, each with its free count and „Вижте етажите“.
  - **„Етаж по етаж“** (FloorLedger) becomes the floor list. The building toggle stays.
    - Each row links to its floor on its block page (`/projects/golden-residence/block-a?floor=5`), which opens the floor view.
    - On a phone the two blocks become tabs.
  - **FreeList** stays, in light.
- **Home.**
  - SplitHero's two halves show day photographs, and each links to its project.
  - The teaser „Golden Residence, етаж по етаж“ (`pages/home/TeaserSection.jsx`) stays (my call). Its compact facade (`facade-cut`) moves onto paper; its per-floor free counts, live caption and two ways in („Визуално“, „По критерии“) are kept. Changed at Gate B (Task B4): the teaser is now Golden Residence's floor picker, as on its page, with one link to the list („Всички 192 апартамента в списък →“) in place of the two ways in.
  - A floor clicked in the teaser opens that floor on the Golden Residence page (`?floor=А-5`, as today).
  - The header's Продажби is one click from every floor list.
- **Clicks:**
  - from Home: a floor in the teaser (1) → apartment (2); or project (1) → a row's „Вижте етажа“ (2; the hero's button only scrolls) → apartment (3);
  - from `/projects`: row (1) → apartment (2).

### 5.3 „Изберете етаж“: screen 1 (ExplorerSection, MnBlocks, the block pages)

Mockup: `1-golden-residence.html#nalichnost`, `shots/1-floors.png`.

- **Head:**
  - „Изберете *етаж*“;
  - one line of help: „Изберете блок, после етаж: ще видите плана на етажа с всеки апартамент и площите на стаите. Наличността е от таблиците на КСМ Строй.“;
  - the legend: Свободен, Резервиран, Продаден, Блокиран.
- **Block tabs** with each block's free count („Блок А · 42 свободни“), and the selected block's room-type line under them.
- **Left: the block's facade, in day light, on paper.**
  - GR uses `facade-cut`; MN uses the day front (§5.8).
  - The other block is veiled.
  - Floor numbers sit beside the bands. The hot floor's band fills with a warm light and gets a brass edge.
- **Right: the floor list, top floor first.**
  - A row is a real link to its block page's `?floor=` address, so it works from the keyboard and without JS.
  - On a page with the explorer, with JS, it opens the floor view in place (openFloor), as the facade's floors do today.
  - Hovering or focusing a row lights its band, and the reverse (useHotFloor).
- **Counts** read `—` until the data arrives, never a zero (the existing rule).
- **The explorer's two ways in stay:** „По етажи“ (this screen) and „Всички апартаменти“ (UnitList, restyled light); named „Визуално“ and „По критерии“ until Gate B (Task B5).
- **Многофамилна's block pages.** FloorRows takes the same row design, and its mini plans go, so rows look the same everywhere (my call).
- **Phones (not yet seen):**
  - the tabs;
  - then the facade as a short strip of the selected block;
  - then the rows, each a full-width link: „Етаж 5“, the bar, „4 свободни · 2 резервирани“, a chevron.

### 5.4 The floor view: screen 2 (PlanStage)

Mockup: `2-floor.html?b=А&f=5`, `shots/2-floor.png`, `shots/2-floor-zoomed.png`.

- **A light full-screen dialog:** today's stage, with the same opening and closing motion.
- **Top bar:**
  - „Към сградата“, which closes the stage;
  - „Блок А · *Етаж 5*“ with „12 апартамента: 4 свободни, 2 резервирани, 6 продадени“;
  - the block switch: the same floor of the other block; on a block page it moves to the other block's page with `?floor=`;
  - the floor buttons, 1–8 for GR and 2–10 for MN, with the attic named.
- **Plan (left, most of the width):** the open floor's own sheet, cropped to the building (§5.6). Each apartment gets:
  - an outline in its status colour, 3 px and constant on screen;
  - a light tint (about 13% free, 16% reserved, 9% sold, grey for blocked), a little stronger on hover or focus;
  - its number on a pill badge in its status colour, where the sheet prints the number in the corridor, at a constant size on screen.

  There are no patterns on the plan, because they would cover the printed numbers. The status word is in the table, the chip and the accessible names. A click (or Enter) on an apartment opens it; hover or focus syncs with its table row.
- **Zoom:** „+“, „−“ and „целият план“, plus wheel, pinch and drag. The plan opens fitted to the building.
- **Side (right):**
  - the three counts;
  - the table: АПАРТАМЕНТ, ВИД, ОБЩА ПЛОЩ, СТАТУС (a chip with glyph and word); a row opens its apartment;
  - a line under the table: „Цифрите в стаите на плана са площите им в м² по архитектурния проект; увеличете с +, за да ги прочетете отблизо.“
- **Многофамилна:** §5.6.4.
- **Phones (not yet seen):** the plan full width under the bar, with the zoom buttons; the table below it; the floor buttons scroll sideways.

### 5.5 The apartment view: screen 3 (UnitPanel)

Mockup: `3-apartment.html?b=А&f=5&a=02`, `shots/3-apartment.png`.

- **A light dialog** over the floor view, or over the page when opened from the list or a `?unit=` link. Same motion as today.
- **Plan:**
  - the apartment's crop of its floor's sheet, with the rest of the sheet under a paper veil (about 72%);
  - the apartment outlined in its status colour, with no tint, so every room name and m² reads;
  - framed tightly enough that the printed digits are at least 12 CSS px tall at 1440 × 900 (the mockup's framing gives about 11 px: tighten its margin);
  - zoom: „+“, „−“, fit;
  - caption: „Разпределение по архитектурния проект, блок А, етаж 5. Цифрите в стаите са площите им в м².“
- **Facts, all from the sheet:**
  - „А *502*“ and the status chip;
  - „Блок А · Етаж 5 · Тристаен“, plus the exposure where the sheet gives one;
  - Обща площ (large), Застроена площ, Идеални части.
- **Actions:**
  - „Изпратете запитване за А 502“: the existing inquiry, prefilled as today;
  - „Обадете се: +359 887 886 166“;
  - the previous and next apartment on the floor.
- **Phones (not yet seen):** a full-screen sheet.
  - The plan comes first, full width, fitted to the apartment's width; one „+“ brings the digits to at least 12 px.
  - Then the facts, then a sticky „Запитване“.

### 5.6 Drawings and outlines

#### 5.6.1 Golden Residence's sheets

- **Sources:**

  | Floors | File | Width |
  | --- | --- | --- |
  | А1 | `src/assets/продажби/project 2/architecture-a-floor-1.png` | 2458 × 1738 |
  | А2–А8 | `…/architectures-a/architecture-a-floor-N.png` | 2026–2028 |
  | Б1–Б8 | `…/architectures-b/architecture-b-floor-N.png` | about 2452 |

  The underground and ground-level sheets (`подземен-b`, `приземен-b`) are out of scope.
- **Cropping.** Each sheet is cropped to the building and its dimension lines. The title block, the apartment table and the key plan on the right are cut: the stage's table already says what they say, and a sliver of them showed at the plan's edge in the mockup.
- **Serving:**
  - at the source's own resolution, never upscaled;
  - as WebP, or AVIF if it keeps the small print as sharp;
  - at a quality chosen by comparing 1:1 crops of the printed digits against the PNG;
  - widths and file sizes recorded in the plan.
- **Loading.** A sheet loads only when its floor opens. The neighbouring floor may be prefetched (the builder's call).

#### 5.6.2 Outlines

- **Coordinates.** Each sheet's own pixels, or the plans' 1200-wide grid (the builder's call). The conversion is the sheet's width ÷ 1200.
- **One template per block, traced on the wall centre lines.**
  - Block А's is traced on А5: the mockups' `js/data.js` → `outlines['А5']`, made with `snap.mjs`.
  - Block Б's is traced on Б5 the same way. Б mirrors А in plan, but it is traced on its own sheet.
- **Carried to every floor in three steps:**
  1. A per-floor fit (scale and offset), like the GR landing's `src/data/explorer/floors.json` → `transforms`. А2, А7, А8 and Б2 need none.
  2. Snapping to that floor's wall centres. An edge moves at most 8 px; a bigger move is flagged, never applied.
  3. Per-floor overrides where that floor's drawing differs: at least floor 1's terraces and its А111/Б111 corner.
- **Measured on 2026-12-06 with the А5 template** (`fitcheck.mjs`, `shots/fit-А-all.jpg`):
  - **А2–А8:** the median edge sits 0–0.3 px from its wall, and 90% of edges are within 2.6 px. One edge, the top of А_03, is 9 px off on every floor: a tracing error, to fix by hand.
  - **А1:** the median is 2.1 px, but only 90% of edges are within 8.1 px and the worst is 12 px off. At full resolution the landing's А1 fit is about 1% short, so А1 needs its own fit.
- **Terraces.** An apartment's outline includes the terraces and loggias reachable only from it; the sheet prints their m² beside them (А502's 2,6 m², А102's 9,8 m²). It never includes common areas.

  The sheet doesn't say whether its built areas include terraces. А102's built area is 8,99 m² larger than А502's, and its terrace 7,2 m² larger, which suggests they do. The outline rule doesn't depend on the answer.
- **Badges.**
  - Each sits where the sheet prints the apartment's number (the corridor labels, such as „А 502“), never inside a room.
  - There is one anchor table per block in template space, carried to the floors like the outlines.
  - Collisions are fixed by hand: А510's badge sits at [1352, 878] on А5.
- **Acceptance:**
  - a generated check sheet per floor (16), with the outlines and badges over the sheet;
  - a snap report giving each edge's offset;
  - no applied edge more than 3 px from a wall centre, except along railings;
  - every flagged edge resolved by hand;
  - the user sees the 16 check sheets.

  Tests pin that each floor has exactly the units the sheets list for it (12 per floor), each with one outline and one badge, and that neighbouring outlines don't overlap by more than a wall's width.

#### 5.6.3 Readability

- On Golden Residence's sheets the printed area digits are about 8–9 px tall in the source.
- In the floor view's fitted plan they are too small to read, and „+“ gets there in 2–3 steps.
- In the apartment view they reach at least 12 CSS px at 1440 × 900, and at 390 px wide one „+“ away.
- Beyond about 1.5× on a 2× screen the raster goes soft. Sharper sheets need the architect's PDFs (Q3).

#### 5.6.4 Многофамилна

- **Its drawings:**
  - **One typical floor:** `building-all-floors-architecture.png` (1748 × 900; image id `mn-plan-drawing`). It is the architect's colour drawing of block А, with every room's area as Б (gross) and Н (net). Its apartments are labelled А1–А8, and its кота is +3.52: етаж 2, the first floor of apartments.
  - **17 apartments' own plans:** `own` in `mn.plans.js`.
  - No per-floor sheets, and no drawing of block Б, which mirrors А.
- **Which floors the typical drawing describes.** The areas the site already shows (`src/data/mnogofamilna/snapshot.js`) answer this:
  - **Floors 2–9:** every apartment has the same built area, in both blocks: 58,32 · 63,14 · 79,63 · 57,42 · 93,12 · 92,00 · 92,00 · 58,32 m². The typical drawing holds for these floors.
  - **Floor 10, the attic:** every apartment is smaller: 55,00 · 60,03 · 76,52 · 54,34 · 88,42 · 68,89 · 68,89 · 55,00 m². Its 06 and 07 apartments are about 23 m² smaller. No drawing we have shows the attic.
- **Block А, floors 2–9.** The floor view and the apartment view show `mn-plan-drawing`, with outlines and badges as in §5.4–5.5, captioned „Разпределение на типов етаж (етажи 2–9) по архитектурния проект“. An apartment with its own plan shows that plan in the apartment view.
- **Block Б, floors 2–9**, until KSM answers Q2:
  - an apartment with its own plan shows that plan;
  - otherwise the floor and apartment views use today's line art (`mn-plan-line`), placed as v2 places it for block Б, restyled light, without areas, with a line saying the plan with room areas is on its way.
- **Floor 10, both blocks: no plan in either view.** The typical drawing there would be exactly the fake data the client ruled out.
  - The floor view puts the counts and the table where the plan would be, with the line „Планът на таванския етаж с площите на стаите предстои.“
  - The apartment view shows its facts and actions, with the same line.
  - `mnogofamilna.floors.json` applies the typical floor to floors 2–10 today; it now applies to 2–9 only.
- This replaces rulings PF4 and PF5 for block А.

### 5.7 Status colours

| Status | Light: colour | Light: text | Light: chip ground | Dark |
| --- | --- | --- | --- | --- |
| Free | #1F8A52 | #17673D | #DDF0E3 | #4FBF85 |
| Reserved | #D9A40B (yellow) | #6E5100 | #FBEFC4 | about #E8B931, the same yellow tuned for the dark ground |
| Sold | #BE3B31 | #9A2D25 | #F7DCD8 | #D4574E |
| Blocked | #7A756B | — | — | #8A867D |

- Reserved stops being orange in both themes and in `.dark`.
- Badge text is white on green, red and grey, and ink on yellow.
- Text pairs reach at least 4.5:1.
- Outlines must read on the sheets' pastel rooms, checked on the check sheets (yellow first). The fallback is a thin dark halo.

### 5.8 Sections and pictures

> **Changed on 2026-12-09 (the user's answer at Gate B).** The buildings' pictures follow the theme: Home's opening and Продажби show both buildings on a light sky in light and at night in dark, and Golden Residence's page shows its day picture in light and the night one in dark. A hovered floor takes its own status colour. The plan's „After Gate B“ has the details and wins where this section differs.

The last column applies to both themes under §4.4 A.

| Section | File | Today | New |
| --- | --- | --- | --- |
| Home, opening | `pages/home/SplitHero.jsx` | `gr-dusk`, `mn-dusk` (night), dark island | GR `gr-cornerView`; MN the day render below |
| Home, services | `pages/home/ServicesSection.jsx` | photographs under dark | a light section, photographs framed, ink text |
| Home, works | `pages/home/WorksSection.jsx` | covers under dark | a light section, covers with their captions off the photograph |
| GR hero | `pages/golden-residence/GrHero.jsx` | `gr-dusk` | `gr-cornerView` (2222 px), with a light wash under the text (mockup) |
| GR facade (explorer, block pages, Home's teaser) | `explorer/Facade.jsx` | `facade-cut` (day, cut out) on a dark island | the same picture on paper |
| MN facade (page, block pages) | `explorer/FacadeLights.jsx`, Facade | `mn-dusk-off` night render with lit floors (`mn-dusk`) | `mn-front` (day, 1352 px) fitted to its facade map; FacadeLights retires |
| MN hero | `pages/mnogofamilna/MnHero.jsx` | night | the day render `project 1/2_page-0001.jpg` (2481 × 1755, its caption strip cropped off), as a new image entry |
| Продажби, gateway | `pages/projects/Gateway.jsx` | `gr-dusk`, `mn-dusk` | the two day renders |
| За нас, the wall | `pages/about/Wall.jsx` | darkened photographs | the same photographs under a light veil, the motto in ink |
| Контакти | `pages/contact/ContactInquiry.jsx` | photographs under dark | light, with day photographs |
| Floor view, apartment view | `PlanStage.jsx`, `UnitPanel.jsx`, `PlanSvg.jsx` | dark drawings | the sheets on paper; in the dark theme the sheet sits on a paper panel |
| 404 | `pages/notfound/LostPlan.jsx` | `plan-a`, the dark drawing | the А sheet's light look (the builder's call) |
| Film band | `components/ui/VideoBand.jsx` | dark | **Exception:** a film keeps a dark scrim for its white type |
| EU line, EU page plates | `shell/EuLine.jsx`, `routes/eu-proekt.jsx` | as the EU rules set them | **Exception:** unchanged |
| Grain | `root.jsx`, `shell.css` | over every page | the builder's call in light: subtle or none |

Многофамилна's day photographs are smaller than its night renders (the front is 1352 px). Ask KSM for the masters (Q3).

### 5.9 Budgets

- **Removed from first-load JS:**
  - the squares (BlockGrid in BlocksSection and MnBlocks, and FloorLedger's squares);
  - FacadeLights and the night pictures' code paths on Многофамилна's pages (§4.4 A);
  - the mini plans in Многофамилна's FloorRows.
- **Added:** the header's links (on every route), the floor list and the light facade's markup.
- **First task.** Measure every route's room with the links in place (`npm run build && npm run check:dist`). If a route lacks room, the bytes come from the removals (on project pages) or from dead shell code. `MIN_ROOM` and the caps are not lowered without the user's OK.
- **Kept out of first-load JS:** the sheets, the outlines for 16 floors and the badge anchors. They ship in GR's plans chunk (`gr.plans.js`) and as images that load when a floor opens.
- **LCP.** One hero request per visit, through preloads that don't depend on the theme. Measure before and after with `npm run perf`; it must be no worse than today.

### 5.10 Rulings this replaces

| Ruling | What it said | Replaced by |
| --- | --- | --- |
| Polish §5 | dark by default; what sits on photographs stays dark; the header stays dark over dark openings | §5.1, §5.8 |
| Diptych §9, §14 | one typical plan per block for all floors | each floor's own sheet (§5.6) |
| Diptych §1(5), §7 | status as colour plus pattern on plans and grids; pattern fills | on plans: outline, tint and badge; glyph and word in chips, tables and accessible names; no squares |
| M3 rulings PF4, PF5 | Многофамилна's line art and the quieter `plan--mn` | for block А, `mn-plan-drawing` (§5.6.4) |
| M3: Многофамилна's typical floor serves floors 2–10 | `mnogofamilna.floors.json` | floors 2–9 only; the attic shows no plan (§5.6.4) |
| Reserved in orange (#E9953F, #B0621A, polish §5's #C06E1C) | reserved shown in orange | yellow (§5.7) |

The pinned CSS tests follow these changes: they are rewritten to the new rules.

### 5.11 Acceptance, per ask

1. **Light.** With empty storage, every route renders light at 390 and 1440 px.
   - An automated sweep finds no section, photographs included, whose rendered area averages below L* 55, outside §5.8's exceptions.
   - The switch turns every page dark and back, and the choice is remembered under the new key.
2. **Navigation.**
   - An apartment is 2 clicks from Home (through the teaser) and 2 from `/projects`.
   - Every floor row is a link.
   - `?floor=` and `?unit=` work on every block page. `?view=` keeps working wherever it works today: Golden Residence's explorer. Многофамилна's block pages get no list view (my call; it would be new first-load UI where about 45 B are left).
3. **Squares.** There are none on Home, `/projects`, the project pages or the block pages.
4. **Readable areas.**
   - Every Golden Residence apartment opens on its own floor's sheet.
   - In the apartment view at 1440 × 900, the printed digits are at least 12 CSS px tall at the opening zoom; at 390 px they are one „+“ away.
   - No outline, tint or badge covers printed text, checked on the 16 check sheets.
5. **Colours.** Green, yellow, red and grey wherever a status shows, in both themes.

## 6. What the user has seen

- **Seen and approved** ("thats good"): Golden Residence on desktop at 1440 px, in light:
  - the opening;
  - „Изберете етаж“;
  - the floor view of Блок А, етаж 5;
  - the apartment view of А 502.
- **Not yet seen:**
  - phones;
  - Многофамилна;
  - Продажби;
  - Home (its opening and its Golden Residence teaser), За нас and Контакти;
  - the dark theme.

  These are sketched above. The builder makes them in the same look, and the user reviews them in the build.

## 7. Open questions

- **Q1 (answered).** The dark theme shows the same day photographs as the light one (§4.4 A).
- **Q2 (KSM, through the user).**
  - Floors 2–9 are settled: the sheets give every floor identical areas.
  - Is there a drawing of Многофамилна's attic (floor 10), whose apartments are smaller?
  - Is there a drawing of block Б?
- **Q3 (KSM, through the user).**
  - The architect's PDFs of the 16 Golden Residence floors, for sharper print.
  - The masters of Многофамилна's day renders: the front is 1352 px today.

Q2 and Q3 are for KSM and block nothing: the defaults above stand until KSM answers.

## 8. Left to the builder

- Component boundaries and names.
- Where the per-floor data lives: an extended `golden-residence.floors.json` or a new file.
- The breakpoints.
- The exact veil, wash and tint values, within the mockups' look.
- Motion details, within the existing system.
- Prefetching.
- Test names.
- The order of the work.

The plan notes each of these calls.
