# 19 — Lens Lab V3: mobile, performance and test results

Machine: Windows 11 laptop, Chromium (Playwright) with WebGL on the real GPU through ANGLE/Direct3D 11. Production
build (`CSIM_HARNESS=1 npm run build`) served by `vite preview`. Branch `wt/lens3`.

Visual evidence: the contact sheets, motion stills and interaction video were re-captured on the final build into `evidence/lens-lab-v3/after-final/` (sheets and `video/`; the two clips were re-encoded with VP9 CRF 40 to 1.7 MB and 0.7 MB, same size and length, to keep the public repository small). The earlier `after/` and `video/` sets predate the walker/lamp review fix `56b0c79`.

## 1. Mobile layout

| Check | Result | Test |
|---|---|---|
| 360×640 and 320×640: picture (≥ 150 px tall), lens, distance, lighting, Compare, Reset and the motion button all on screen together between the header and the booking bar; no sideways scroll; every primary control ≥ 44 px | pass | `lens-lab-motion.spec.js` "public page 360x640 / 320x640" |
| 320, 360, 375, 390, 430 portrait and 667/844 landscape: the 15-step patient flow needs no scrolling; "Whole scene" never covers the object (≤ 8 %) | pass | `lens-lab-distance.spec.js` "patient flow" |
| Short landscape (568×320, 667×331, 844×340, 732×256), text at 100/125/150 %: every essential control (now 14: four distances, four lenses, three lighting levels, Compare, More settings, Reset) can be brought between the bars and tapped | pass | `lens-lab-distance.spec.js` |
| Keyboard order: distance, lens, lighting, Compare, More settings, Reset; focus visible | pass | `lens-lab-mobile.spec.js` |
| Enlarged view: focus trapped inside, Escape closes, page returns to its scroll position | pass | `lens-lab-motion.spec.js`, `vision-sim.spec.js` |

Known limit: at 320×568 (first-generation iPhone SE) the picture and the distance, lens and lighting rows fit, but
Compare and Reset sit just below the booking bar and need a short scroll.

On portrait phones the motion button sits in the left-hand stack between Tour and Enlarge; the "Whole scene" placement
was corrected so the taller stack no longer pushes it onto the road sign (`ui.js` `placeWhole`).

## 2. Performance (measured)

Command: `node tests/perf-lens-lab.mjs <label> http://localhost:4711/ 5 [motion=1]`. Desktop: 1440 px, no throttling.
Phone: 390 px, Fast 3G and 4× CPU slowdown. "Ready" = scroll to the simulator → first picture drawn (ms), five runs.
Frame = requestAnimationFrame interval over 4 s (median / 95th percentile, ms). Raw files: `evidence/lens-lab-v3/perf/`.

| Run | Desktop ready (runs) | median | Phone ready (runs) | median | Frames desktop | Frames phone |
|---|---|---|---|---|---|---|
| Before (`dd20f5d`) | 5596, 3029, 2198, 2197, 2393 | 2393 | 5036, 6787, 5345, 5975, 6073 | 5975 | 16.7 / 16.8 | 16.7 / 16.8 |
| After, motion paused | 3181, 1407, 1378, 1459, 1446 | 1446 | 3468, 3783, 4763, 5330, 3708 | 3783 | 16.7 / 16.8 | 16.7 / 16.8 |
| After, motion playing (`motion=1`) | 3033, 1553, 1637, 1336, 1384 | 1553 | 3734, 3358, 5511, 5547, 3800 | 3800 | 16.7 / 16.7 | 16.7 / 33.3 |

Reading: no regression in time to first picture. The after runs are faster than the before runs; V3 adds no work
before the first picture that would explain a gain, so this is mostly run-to-run and machine-load variance (the before
and after runs were taken hours apart on the same machine) — treat it as "not slower", not as an improvement. With
motion playing on the throttled phone, 211–226 of 240 animation frames were delivered in 4 s (95th percentile 33 ms):
motion is drawn at 30 fps and the governor kept it playing; it never lowers picture quality. Automated browsers start
paused, so the default public-page measurement is the paused case.

## 3. Tests

GPU layer files and the Lens Lab CPU files, run on this machine against the final build:

| Command | Result |
|---|---|
| `PW_REUSE=1 PW_PORT=4711 npx playwright test tests/vision-sim.spec.js tests/lens-lab-distance.spec.js tests/lens-lab-motion.spec.js --workers 2` | 86 passed, 0 failed, 0 skipped |
| `PW_REUSE=1 PW_PORT=4711 npx playwright test tests/lens-lab.spec.js tests/lens-lab-mobile.spec.js tests/lens-lab-loading.spec.js tests/lens-lab-recovery.spec.js tests/vision-review.spec.js tests/module-reserve.spec.js tests/vision-optics.spec.js tests/lens-lab-jump.spec.js tests/lens-lab-pixels.spec.js tests/lens-lab-motion-model.spec.js --workers 2` | 172 passed, 0 failed, 0 skipped |

(`PW_REUSE=1` runs against a preview of the same production build; without it Playwright builds first. Equivalent:
`PW_PORT=4711 PRERENDER_PORT=4716 npx playwright test <files> --workers 2`.)

New tests: `tests/lens-lab-motion-model.spec.js` (5, CPU layer) and `tests/lens-lab-motion.spec.js` (16, GPU layer,
added to `tests/layers.mjs`).

After the independent review fixes (2026-12-08, commit 56b0c79), fresh production build:

| Command | Result |
|---|---|
| `PW_PORT=4711 PRERENDER_PORT=4716 npx playwright test tests/lens-lab-motion-model.spec.js tests/lens-lab-motion.spec.js tests/vision-sim.spec.js tests/lens-lab-distance.spec.js tests/lens-lab-mobile.spec.js tests/lens-lab.spec.js tests/vision-optics.spec.js tests/vision-review.spec.js --workers 2` | 210 passed, 0 failed, 0 skipped |

Deliberate expectation updates in existing tests (no test removed or loosened):

- `lens-lab-distance.spec.js`: reachable essential controls 13 → 14 (Compare added as a primary action).
- `lens-lab-mobile.spec.js`: keyboard order now checks Compare before More settings and Reset.

`tests/vision-optics.spec.js` is unchanged and passes.

CPU layer, whole suite: `PW_REUSE=1 PW_PORT=4711 TEST_LAYER=cpu npx playwright test --workers 2` — 625 passed,
1 failed, 20 skipped (646). The failure was `plates-clarity.spec.js` "enlarge dialog (en) › keyboard, focus and
Escape" (a figure dialog outside the Lens Lab; the dialog still held its figure when checked). Run again on its own
(`npx playwright test tests/plates-clarity.spec.js`): 46 passed. It does not load the vision simulator; recorded as a
timing flake under load, not caused by V3.

GPU-layer suites for the other simulators (cataract, surgical, journeys) were not run in this task: V3 did not touch
them. A full `npm run test:gpu` before release remains required (CLAUDE.md).
