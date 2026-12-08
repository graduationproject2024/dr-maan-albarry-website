# 30 — Performance results (v3)

## Method

- **Script:** the project's own `tests/journeys/premium-perf.spec.js` (`JOURNEY_PERF=1`, serial, one worker, idle machine).
- **Builds:** the same script ran on the same Windows PC against two production builds:
  - **main:** the live release `bdfb9ec`, built in a temporary worktree.
  - **v3:** this branch at `77d42fc` (same code as `9bc4020`).
- **Runs:** two full runs per build. Each page-load scenario is itself the median of 3 loads.
- **Limits:** phones are emulated in Chromium (viewport, touch, CDP Fast 3G and 4× CPU slowdown). They are not real devices.
- **Raw results:** `evidence/perf/premium-perf-{main-bdfb9ec,v3}{,-run2}.json`.

## Page loads (LCP in ms, run 1 / run 2; CLS; transfer)

| Scenario | main LCP | v3 LCP | CLS main → v3 | JS KiB | Images KiB | Total KiB |
|---|---|---|---|---|---|---|
| Home AR 390, Fast 3G + CPU 4× | 2600 / 2476 | 2976 / 3004 | 0 → 0 | 104 → 110 | 500 → 503 | 891 → 903 |
| Procedure AR 390, Fast 3G + CPU 4× | 2596 / 2908 | 2272 / 2492 | 0 → 0 | 177 → 183 | 215 → 215 | 684 → 691 |
| Home EN 390, Fast 3G + CPU 4× | 2096 / 1988 | 1988 / 2036 | 0 → 0 | 104 → 110 | 500 → 500 | 789 → 798 |
| Home AR 1440, unthrottled | 224 / 224 | 224 / 232 | 0 → 0 | 138 → 143 | 345 → 392 | 770 → 826 |
| Procedure EN 1440, unthrottled | 156 / 148 | 140 / 188 | 0 → 0 | 379 → 384 | 287 → 287 | 855 → 863 |

INP stayed at 16–72 ms in every scenario for both builds.

### Home AR 390

The suite's first scenario measured v3 about 450 ms slower in both runs, so it was checked separately:
- **Probe:** a targeted test with the same throttling and three fresh loads per build.
- **LCP element:** identical in both builds: the hero title, then the hero portrait (`dr-maan-portrait-hero.webp`, 17 KiB).
- **Critical requests:** the same, starting at the same times.
- **Result:** the difference did not reproduce:

  | Build | Load 1 | Load 2 | Load 3 |
  |---|---|---|---|
  | v3 | 2180 | 2056 | 2172 |
  | main | 2624 | 2284 | 2084 |

The only change on the critical path is the main entry chunk, +2.4 kB gzip (82.1 → 84.5) for the home band. A 16-load ABBA follow-up settled it: no regression (see Verdict).

## Bundles (gzip)

| Chunk | main | v3 | Why |
|---|---|---|---|
| main entry `index-*.js` | 82.1 kB | 84.5 kB | home band (gallery, research and video previews) |
| main CSS | 21.0 kB | 23.1 kB | band, gallery, research and video styles |
| `surgical-sim` | 16.4 kB | 25.0 kB | instrument library and inspector; loaded only when a simulator starts |
| `vision-sim` + `scenes` | 39.7 kB | 42.1 kB | Lens Lab scene motion; plus a new 4.2 kB `motion` chunk; loaded only on the Lens Lab |
| `gallery` | 3.4 kB | 4.5 kB | collections, years, zoom; loaded only on the gallery page |
| three.js | 167.1 kB | 167.1 kB | unchanged |

Images: 317 files (16.5 MB → 17.4 MB on disk). The difference is the 12 new gallery photos at 480 and 960 px. A page downloads only the sizes it shows, and gallery photos are lazy except the first.

## Simulators (time to first picture, ms; run 1 / run 2)

| Simulator | Network | main | v3 |
|---|---|---|---|
| Cataract 3D | localhost | 2882 / 2403 | 2495 / 2613 |
| Cataract 3D | Fast 3G + CPU 4× | 4801 / 4570 | 4556 / 4695 |
| Lens Lab | localhost | 1814 / 1670 | 1800 / 1947 |
| Lens Lab | Fast 3G + CPU 4× | 1420 / 1357 | 2755 / 1539 |

The Lens Lab throttled number moved from 2755 to 1539 between two v3 runs, so a single run is noise. The second runs are within about 180 ms of each other. The Lens Lab builder's own 5-run medians showed no regression (doc 19), and motion pauses on slow devices.

## Verdict

- No layout shift anywhere (CLS 0).
- No interaction slowdown.
- Unthrottled desktop LCP is unchanged.

The costs, as the table shows them:
- About 4.5 kB gzip of JS and CSS on first load for the home band. Phone pages measure 104 → 110 KiB of JS transferred.
- On the desktop home page, about +47 KiB of images: the band's photo previews. Total transfer goes from 770 to 826 KiB.
- **Home AR 390, Fast 3G + 4× CPU:** the suite showed v3 slower in both runs, by 376 and 528 ms (it is the suite's first scenario).
  - A 3-load probe did not reproduce it.
  - A follow-up of 16 fresh loads (2026-12-08) alternated the two builds in ABBA order. The medians were **main 2394 ms and v3 2174 ms**; ranges 2124–2540 and 2092–2440 (`evidence/perf/lcp-home-ar-390-abba.json`).
  - **No regression.** The suite reading came from run order, not from the build.

The heavier code (instruments, scene motion) loads only on the pages that use it.
