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

First run of `node scripts/sweep/lightness.mjs` (light theme, 390 and 1440, the 13 routes plus the two block-a floor/unit views): 176 boxes measured, 39 under L* 55 and not exempt. This is the work list for Tasks 9 to 18. `header.hdr` is measured over whatever sits under it (the fixed header is transparent over the hero). On the floor/unit views, fixed overlays (the floor and apartment views) land in the footer, `.bp`, `.ps` and `.up` shots.

```
/ 390 header.hdr L* 12.3
/ 390 section#proekti.hero L* 20.6
/ 390 section#uslugi.sec L* 42.9
/ 1440 header.hdr L* 9.6
/ 1440 section#proekti.hero L* 8.9
/ 1440 section#uslugi.sec L* 47.6
/about 390 header.hdr L* 22.1
/about 390 section#top.wl L* 9.2
/about 1440 header.hdr L* 9.6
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
/projects/golden-residence/block-a?floor=5 390 div.bp L* 19.8
/projects/golden-residence/block-a?floor=5 390 section#explorer.explorer L* 32.0
/projects/golden-residence/block-a?floor=5 390 section#kontakti.sec L* 43.3
/projects/golden-residence/block-a?floor=5 390 footer.ftr L* 45.3
/projects/golden-residence/block-a?floor=5 390 div.ps L* 19.0
/projects/golden-residence/block-a?floor=5 1440 header.hdr L* 22.1
/projects/golden-residence/block-a?floor=5 1440 div.bp L* 21.2
/projects/golden-residence/block-a?floor=5 1440 section#explorer.explorer L* 43.1
/projects/golden-residence/block-a?floor=5 1440 div.ps L* 21.2
/projects/golden-residence/block-a?floor=5&unit=А%20502 390 header.hdr L* 15.2
/projects/golden-residence/block-a?floor=5&unit=А%20502 390 div.bp L* 18.2
/projects/golden-residence/block-a?floor=5&unit=А%20502 390 section#explorer.explorer L* 42.4
/projects/golden-residence/block-a?floor=5&unit=А%20502 390 div.ps L* 16.8
/projects/golden-residence/block-a?floor=5&unit=А%20502 390 div.up L* 16.8
/projects/golden-residence/block-a?floor=5&unit=А%20502 1440 header.hdr L* 14.2
/projects/golden-residence/block-a?floor=5&unit=А%20502 1440 div.bp L* 11.1
/projects/golden-residence/block-a?floor=5&unit=А%20502 1440 section#explorer.explorer L* 37.1
/projects/golden-residence/block-a?floor=5&unit=А%20502 1440 div.ps L* 12.4
/projects/golden-residence/block-a?floor=5&unit=А%20502 1440 div.up L* 12.4
```
