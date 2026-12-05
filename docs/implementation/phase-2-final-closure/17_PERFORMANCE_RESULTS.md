# Performance results (2026-11-25)

Same machine, same scripts, back to back: live `main` (`4e55b40`, worktree `C:\w\main`) vs the closure branch (`90dcb94`).
Lab measurements: Chromium on Windows with the local GPU (ANGLE/D3D11), phones emulated, `vite preview` on localhost. Not field data.

## Page loads — `tests/journeys/premium-perf.spec.js` (`JOURNEY_PERF=1`, 1 worker, median of 3)
| Page | LCP ms main → branch | CLS | INP ms | JS KiB | Total KiB |
|---|---|---|---|---|---|
| home AR 390, Fast 3G + CPU 4× | 2804 → **2372** | 0.0029 → 0.0029 | 56 → 56 | 84 → 86 | 908 → 869 |
| cataract AR 390, Fast 3G + CPU 4× | 2472 → 2580 | 0.0022 → 0.0022 | 64 → 64 | 151 → 153 | 670 → 656 |
| home EN 390, Fast 3G + CPU 4× | 2252 → 2208 | 0 → 0 | 48 → 48 | 84 → 86 | 806 → 768 |
| home AR 1440, unthrottled | 200 → 232 | 0.0026 → 0.003 | 16 → 24 | 118 → 120 | 701 → 688 |
| procedure EN 1440, unthrottled | 152 → 184 | 0.0001 → 0.0001 | 16 → 16 | 355 → 356 | 844 → 830 |

Differences are within run-to-run noise (home AR runs on the branch: 2288 / 2372 / 2936 ms). Initial JS +2 KiB (the new `chunk-recovery` module). Total transfer is lower on every page (smaller ICL images). three.js never loads on the home page (checked after a full scroll).

## Lazy chunks (gzip KiB, main → branch)
- `light-journey`: 13.3 → 16.6 (new drawing and motion)
- `surgical-sim`: 16.8 → 17.8 (camera framing)
- `vision-sim`: 14.4 → 14.8; Lens Lab scenes chunk ~16 → ~38 KiB source (new street scene)
- `three.module`: 167.1 → 167.1 (unchanged); main bundle 74.1 → 75.0
- Images on disk: 15,427 → 14,826 KiB

## Simulators
- Vision simulator, scroll → canvas on `/lens-lab/` at 390 px, 5 runs each (`scratchpad vsimready.mjs`): main median 63 ms (CPU 1×) / 146 ms (CPU 4× + Fast 3G); branch 51 / 147 ms. No regression. (A single-sample reading in the perf spec suggested 1181 → 2411 ms; it did not reproduce.)
- Cataract 3D tap → ready, single samples: localhost 2977 → 1035 ms; Fast 3G + CPU 4× 4999 → 5281 ms (noise range; the cataract simulator code is unchanged).

## Not measured
- Real-phone field data (no analytics, by owner decision D-13).
- Frame pacing of the new Light Journey motion and Lens Lab cross-fade on a low-end phone (needs a device run).

---

# Pre-Phase-3 re-measurement (2026-12-03)

Baseline = live production `e87ca05`; HEAD = `01d96e2` (`feat/pre-phase-3-closure`). Same machine, back to back, sequential, `vite preview` on localhost, Chromium on the local GPU (ANGLE/D3D11). Lab data, not field data.
Method (same as `tests/perf-final.mjs`, "Fast 3G + CPU 4x"): phone 390x844 DPR 2, 1.44 Mbps down / 562 ms latency, CPU 4x, cold cache, **median of 5** (3 for the 320/360 px checks). Scripts: `tests/perf-closure.mjs` (pages, width via env) and `tests/perf-sims.mjs` (simulators, median of 3). TBT = long tasks over 50 ms starting before LCP + 5 s.
This doc sets no numeric budgets; verdicts use the recorded references (home AR LCP 2,460 ms / EN 2,000 ms after the stability fix, 2026-11-25 table above) and "within noise" = inside the baseline min-max range.

## 1. Bundle (`npm run build`, gzip KiB)
| Chunk | Baseline | HEAD | Note |
|---|---|---|---|
| `index.js` (initial) | 82.8 | **98.8** (+16.0) | new content sections (gallery/research/videos, registries) |
| `index.css` (initial) | 18.6 | **21.0** (+2.4) | |
| `scenes.js` (Lens Lab, lazy) | 8.4 | 18.5 (+10.1) | realistic everyday scene |
| `vision-sim.js` / `.css` (lazy) | 20.5 / 5.4 | 22.3 / 5.7 | |
| `gallery.js` (lazy) | 2.4 | 3.4 | |
| `research.js` (lazy, new) | - | 1.1 | |
| `surgical-sim.js` | 17.8 | 17.9 | |
| procedure chunks (icl/laser/corneal/intravitreal/orbit/pipeline) | - | +0.1 to +0.4 each | camera re-authoring |
| `cataract-sim.js` | 40 | 39 | |
| `three.module.js` | 167.1 | 167.1 | unchanged |
| `BufferGeometryUtils.js` (new, lazy) | - | 1.1 | |
Verdict: initial JS +16 KiB gzip (+19%) and CSS +2.4 KiB. This is real growth of the home payload but it is content/section code, not 3D. three.js, scenes, vision-sim and surgical-sim stay lazy: the home and `/en/` JS lists contain only the `index` chunk in all 5 HEAD runs. Home total transfer 846 -> 865 KB.

## 2. Throttled page loads (phone 390, Fast 3G + CPU 4x, median of 5)
| Page | LCP ms base -> HEAD | CLS | TBT ms base -> HEAD | Verdict |
|---|---|---|---|---|
| `/` AR | 2340 -> 2364 | 0 -> 0 | 468 -> 550 | PASS, LCP in noise (base range 2116-2648); TBT +82 |
| `/en/` | 2100 -> 1988 | 0 -> 0 | 396 -> 350 | PASS |
| `/procedures/cataract-surgery/` AR | 2620 -> 2388 | 0 -> 0 | 520 -> 386 | PASS |
| `/lens-lab/` AR | 2084 -> 1972 | 0 -> 0 | **2694 -> 7626** | LCP PASS; **TBT REGRESSION 2.8x** |
| `/gallery/` AR (new) | 3796 (3608-4092) | 0 | 66 | LCP highest on the site; LCP element is an image |
| `/research/` AR (new) | 2408 | 0 | 54 | PASS |
| `/videos/` AR (new) | 2876 (2708-2888) | 0 | 13 | LCP element is an image; above the home figure |
Lens Lab TBT: all 5 HEAD runs 7.6-7.9 s vs 2.5-3.4 s baseline (the page mounts the vision simulator and the heavier scene chunk while the main thread is 4x slower). LCP is unaffected because it is the lede paragraph. Needs a decision: defer scene build to idle/after first paint, or accept on desktop-GPU phones.

## 3. Lens Lab (scroll to first canvas; median of 3; 3 s of rAF frames)
| Profile | Baseline | HEAD | Verdict |
|---|---|---|---|
| desktop 1440, unthrottled: scroll -> canvas | 758 ms | 1608 ms | slower (+850 ms) but under 2 s |
| phone 390, Fast 3G + CPU 4x: scroll -> canvas | 2114 ms | **7471 ms** (7455-9372) | **REGRESSION 3.5x**; earlier record was 147 ms (preload group) |
| steady frame time (both profiles) | 16.7 ms (p95 16.7-16.8) | 16.7 ms (p95 16.7-16.8) | PASS, vsync-capped |
| JS heap after ready | 10 MB | 26-40 MB | higher, explained by the new scene |
GPU object counts were not exposed (`window.__visionSim` exists only in debug mode); not measured.

## 4. Surgical simulator (ICL, tap Start -> `__procedureSim` state `ready`, median of 3)
| Profile | Baseline | HEAD | Verdict |
|---|---|---|---|
| desktop 1366/1440, unthrottled | 674 ms | 761 ms | PASS (first run 1527 / 1332 ms cold, both builds) |
| phone, Fast 3G + CPU 4x | 5078 ms | 5110 ms | PASS, identical |

## 5. Legacy re-checks
- BUG-05 font CLS: home AR and EN at 320 and 360 px, Fast 3G + CPU 4x, 3 runs each, both builds: CLS 0 in every run (max 0). Not recurred.
- Card #24 LCP: home AR 2364 ms (ref 2,460), EN 1988 ms (ref 2,000) at 390; 2184 / 2320 ms AR at 320 / 360. Within the recorded values. Not recurred.
- FS-10: see `05_BUG_REGISTER.md` (470 passes, 0 failures).

## 6. PF-02 / content LCP follow-up (2026-12-03, commit-tagged: code in the commit before 16da6cd)
Cause: on `/gallery/` and `/videos/` the first card image was `loading="lazy"` with no priority hint and no preload, so the browser deferred it until layout and fonts settled and the LCP image started late.
Fix: first gallery photo and first video thumbnail have no `loading="lazy"` and carry `fetchpriority="high"` (all others stay lazy); `scripts/prerender.mjs` adds `<link rel="preload" as="image">` with the same `imagesrcset`/`imagesizes` to the head of those two page types only. Width/height were already set; the app already adopts the prerendered grid (no re-creation). CSP unchanged (no scripts added).
Measured on this machine, 390 px, Fast 3G + CPU 4x, cold, median of 5 (`tests/perf-closure.mjs`). The machine was slower than at the 2026-12-03 baseline run, so compare same-session values:
| Page | Before (same session, median of 3) | After | Note |
|---|---|---|---|
| /gallery/ | 4736 ms | 2588 / 2580 ms | CLS 0; ref earlier 3,796 ms |
| /videos/ | 3724 ms | 2192 / 2212 ms | CLS 0; ref earlier 2,876 ms |
| / (AR) | - | 2568 ms | same session; earlier 2,364 ms |
| /en/ | - | 1972 ms | |
| /research/ | - | 2552 ms | LCP is the h1 |
/gallery/ is level with home and research in the same session (about 2.5-2.6 s); it is not strictly under 2.5 s on this loaded machine.
Home payload: not changed. The page renderers are synchronous (prerender, first-load adoption and language/navigation re-render all call them directly) and the home teasers need the same data (counts, highlights), so moving them to lazy chunks means making routing asynchronous. That was judged too risky for a P3 item. `index` gzip: 101.5 KiB before and after (the viewer and research tools are already lazy chunks). Split of the data modules remains a possible later step.
Tests: content-sections, seo, section-registry, phase1-pages, routing 117 passed, 0 failed; `npm run build` OK. The one assertion changed in `content-sections.spec.js`: the first gallery photo must not be lazy and must have fetchpriority high; every other photo must still be lazy.

---

# PF-01 fix: Lens Lab first build (2026-12-03)

Code: `1b3ebdb` on `wt/perf3d` (from `4b624bd`), plus `87b3efb`.
- `87b3efb` fixes a race that the fix widened: a choice made during loading is announced again after `ready`, so `main.js` still saves it. It does not change performance.
- Measurements: before = `4b624bd`, after = `1b3ebdb`. Both builds used `npm run build` and `vite preview`, on the same machine, back to back, in Chromium on the local GPU (ANGLE/D3D11). Lab data, not field data.

## Cause (profile evidence)
CDP `Profiler` (200 µs sampling) and `performance.now()` marks on an unminified build, phone 390x844, Fast 3G + CPU 4x, scroll to the simulator:
- `startPipeline` was one task of 12.5 s under the profiler (about 6-10 s without it); `buildScenes` was 11-12 s of it.
- Per-pixel canvas textures 7.7 s (road 2.5-3.0 s, oak table 1.4 s, sky 0.75 s, stucco, paver and sign grain): most of it in the `fbm`/`valueNoise` closures, which wrapped lattice indices with floating-point `%`.
- Street layout 1.6-2.4 s: about 3,900 `BufferGeometry.clone()` + `applyMatrix4` calls (window frames, car bodies) before `mergeGeometries`.
- First frame 1.0-1.45 s (first use of each shader, texture uploads, shadow maps); `compileAsync` 0.6-1.3 s; PMREM 0.25-0.6 s.
- Scene font wait 0.65-0.7 s, which started only after the 3D chunks had arrived.

## Fix
All changes keep the pictures the same. Optics, blur math, depth distances, MSAA and shadow settings are unchanged.
- `fbm` uses a power-of-two fast path with bit-mask wrapping. It is bit-identical to `valueNoise` and 2-7x faster.
- The pure per-pixel pictures moved to `scene/pixels.js`: sky, road, stucco, oak, and the paver/sign grain. During the first build an inline worker makes them. Otherwise the page makes them. Checked against `4b624bd` in Node: 0 differing bytes.
- Sky: row and column terms are hoisted. Street layout: `mergePlaced` writes the placed copies straight into the merged arrays, with no clones. Checked: 1,274,480 values, 0 differences.
- `prepareScenes()` makes the keyed pictures, the layout and the environment map in slices of about 24 ms (`scheduler.yield`). The synchronous build that follows then takes about 0.15-0.2 s at 4x. Shaders are handed over one layer per task. `pipe.prime()` draws each layer once in its own task.
- Scene fonts now start loading together with the 3D chunks.
- The canvas is attached together with its first picture. "First canvas" therefore now means "first picture".
- Lighter texture tier `lite` for phones and tablets with a coarse pointer, and for windows under 520 px wide: road, paver and oak textures at half size. This is an intended small difference in the picture. The tier is fixed for the session, so a given device always draws the same picture. Desktop keeps full detail.
- Worker watchdog (`2b52b09`, after review): if the picture worker sends nothing for 3 s while a picture is awaited, it is terminated and the page makes the remaining pictures itself, byte-identical. Without a worker at all, the page makes every picture. `tests/lens-lab-loading.spec.js` covers both cases and checks that taps made during loading are saved.

## Results (median of 5)
| Measure | Before | After |
|---|---|---|
| Phone 390, Fast 3G + 4x: scroll -> first picture (`perf-sims.mjs`) | 7,243 ms (6,468-7,889) | **2,615 ms** (1,320-2,836) |
| Desktop 1440: scroll -> first picture | 1,853 ms | **1,013 ms** |
| `/lens-lab/` AR TBT (`perf-closure.mjs`, 390) | 6,555 ms | **1,094 ms** (967-1,145) |
| `/en/lens-lab/` TBT | 6,188 ms | **1,089 ms** |
| LCP AR / EN | 2,100 / 1,752 ms | 2,060 / 1,724 ms |
| CLS | 0 | 0 |
| JS heap after ready: phone / desktop | 26-40 / 30-38 MB | 23-26 / 33-38 MB |
| Steady frame time | 16.7 ms | 16.7 ms |
| ICL simulator ready: phone / desktop | 5,197 / 676 ms | 5,060 / 678 ms (unchanged) |
| `scenes` chunk (gzip) | 19.2 KiB | 23.4 KiB (inline worker) |

The pre-realism references were 2,114 ms for the phone first canvas and 2,694 ms for TBT. TBT is now below that reference. The phone first picture is 0.1 s above the 2.5 s goal.

Caveat: CDP CPU throttling does not slow web workers. Measured on this machine, a busy loop ran 4x+ slower on the main thread and unchanged in a worker. The worker's share (about 0.75 s at 4x) is therefore free on this harness. On a real phone it runs on another core, alongside about 1.2 s of page-side work, so it stays off the critical path but is not free.

Visual check (`scripts/lens-lab-shots.mjs`, scratch folder):
- Desktop shots are byte-identical to before. A cold first shot once differed by a few JPEG bytes; the repeat shots matched exactly.
- Phone (390x844, `lite`): there is no visible difference in the far, intermediate or near views.

Tests on `87b3efb`: the Lens Lab / vision set (8 files) 229 passed / 0 failed (`--workers 2`); "rapid repeated" `--repeat-each=5 --workers 1` 5/5 passed (fresh-load picture byte-equal to the settled one, so the worker-made and page-made pictures agree).

Tests on `506c527` (after review): the same 8 files plus `lens-lab-loading.spec.js`, 232 passed / 0 failed (`--workers 2`); "rapid repeated" `--repeat-each=5 --workers 1` 5/5 passed.
