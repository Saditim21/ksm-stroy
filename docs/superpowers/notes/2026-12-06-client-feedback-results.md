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
