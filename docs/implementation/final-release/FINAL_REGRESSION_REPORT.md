# Final regression report

Purpose: test results for this release and what is still pending.
Status: Final code commit f75727f tested on 2026-12-26: all layers green. The site code is the same as in 611019a; the three commits after it change tests only. Commits after f75727f change documents only.

Machine: Windows, real GPU through ANGLE, production build. Commands are defined in `package.json` and [tests/layers.mjs](../../../tests/layers.mjs). Numbers below come from the run logs.

## Follow-up branch `fix/open-notes` (PR 20, merged 2026-12-27 as 6645e82, live)

| Commit | Date | Suite | Passed | Failed | Skipped | Setting |
|---|---|---|---|---|---|---|
| 87bc13c | 2026-12-27 | `npm run test:gate` | 483 | 0 | 0 | GitHub run 52078293267 |
| 87bc13c | 2026-12-27 | `npm run test:cpu` | 668 | 1 flaky | 20 | GitHub run 52078326605, 4 parts. The run is marked failed: see the note |
| 87bc13c | 2026-12-27 | `npm run test:gpu` | 567 | 0 | 4 | Windows, real GPU, 2 workers, 28.7 min, run alone |
| 87bc13c | 2026-12-27 | CPU layer in Firefox | 637 | 32 | 20 | GitHub run 52078329940, temporary branch |
| afb1320 | 2026-12-27 | `npm run test:gate` | 483 | 0 | 0 | GitHub run 52091345304, 0 flaky |
| afb1320 | 2026-12-27 | `npm run test:cpu` | 671 | 0 | 20 | GitHub run 52091347659, 4 parts, 0 flaky |
| afb1320 | 2026-12-27 | `npm run test:gpu` | 566 | 1 | 4 | Windows, real GPU, 2 workers, 48.4 min, run alone. See the note |
| 6645e82 | 2026-12-27 | `npm run test:gate` | 483 | 0 | 0 | Deploy run 52111070852, 0 flaky. The merge commit |
| 5b14628 | 2026-12-27 | `npm run test:gpu` | 567 | 0 | 4 | Windows, real GPU, 2 workers, 43.1 min, run alone. Same site code as afb1320: the commit between them changes documents only |

- Flaky test on 87bc13c: `technical-fixes.spec.js:213` failed once and passed on its retry. It stopped at line 223, before what it measures: the Lens Lab was not requested within 5 s. Cause, measured on 2026-12-27: a wait in the test, not a fault of the site. The page hears that the Lens Lab is near when the browser draws its next frame. Without a graphics card (GitHub) the simulator above builds its scene in software and the browser draws nothing for seconds. With software graphics on the PC, the time from the scroll to the request was up to 5.1 s in 24 runs and 3.9 s in 40 runs (in that run no frame for 2.0 s); the request always came. With a graphics card: at most 126 ms in 60 runs. The wait is now 20 s (afb1320); what the tests check, the reader's place, is unchanged. With software graphics the Lens Lab tests of the file then passed 8 of 8 each.
- GPU layer on afb1320: `cataract-camera.spec.js:48` ran out of its 90 s (B-2 is the same test). The layer took 48.4 min, not 28.7 as on 87bc13c: the PC was slower. The file alone right after: 20 passed, 0 failed, that test in 84 s. afb1320 does not touch the cataract simulator. The owner asked for the layer again: on 5b14628 it passed whole, 567 passed, 0 failed, 4 skipped, that test in 84 s. The test has 6 s to spare of its 90 s on this PC, so it can fail again when the PC is busy.
- B-21 was found on the way and fixed in afb1320: see the [bug register](FINAL_BUG_REGISTER.md).
- Firefox failures: the GitHub machine's Firefox has no WebGL, or the test uses a Chrome-only tool (personas A and B). The tests of `closure`, `first-render`, `journey-regressions`, `motion` and `technical-fixes` among them passed in Firefox on a PC with 3D (3126f96: 37 of 38; the last one was a wait in the test, fixed, and passed after that). Personas A, B, E and H did not run there.
- Fixes: L-1, L-3, L-5, L-6, L-8 to L-10 and B-16 to B-20 in the [bug register](FINAL_BUG_REGISTER.md).

## Follow-up branch `fix/whole-scene-button` (PR 19, merged 2026-12-27)

| Commit | Date | Suite | Passed | Failed | Skipped | Setting |
|---|---|---|---|---|---|---|
| 32062c3 | 2026-12-27 | `npm run test:gate` | 480 | 0 | 0 | GitHub run 52062940216, 6.5 min |
| 32062c3 | 2026-12-27 | `npm run test:cpu` | 661 | 0 | 20 | GitHub run 52062940780, 4 parts |
| 32062c3 | 2026-12-27 | `npm run test:gpu` | 558 | 0 | 4 | Windows, real GPU, 2 workers, 29.1 min, run alone |
| ac37e9a | 2026-12-27 | `npm run test:cpu` | 661 | 0 | 20 | Windows, 5.1 min |

32062c3 is the last code commit. Fixes: B-11 to B-15 in the [bug register](FINAL_BUG_REGISTER.md).

## Final commit (required before merge)

| Commit | Date | Suite | Passed | Failed | Skipped | Setting |
|---|---|---|---|---|---|---|
| f75727f | 2026-12-26 | `npm run typecheck` | OK | - | - | |
| f75727f | 2026-12-26 | `npm run test:gate` | 479 | 0 | 0 | GitHub run 51968901684, 9.5 min |
| f75727f | 2026-12-26 | `npm run test:cpu` | 660 | 0 | 20 | GitHub run 51968901989, 4 parts |
| f75727f | 2026-12-26 | `npm run test:gpu` | 539 | 0 | 4 | 2 workers, 26.9 min, run alone |
| 611019a | 2026-12-26 | `npm run test:gpu` | 523 | 0 | 4 | 2 workers, 25.9 min, run alone |

The gate and CPU layers ran on GitHub (Linux). The GPU layer ran on the local Windows machine, alone.

Two test groups moved from the CPU layer to the GPU layer, not a word changed inside the tests: `journey-regressions-3d.spec.js` (one test, before in `journey-regressions.spec.js`) and `lens-lab-jump.spec.js` (15 tests). Both drive a live 3D view. The owner's rule of 2026-11-25 puts such tests on a real GPU. GitHub therefore no longer runs them; they run before every release instead. The two layers together still hold 1,223 tests.

## GitHub runs that were not green

| Commit | Run | Failed tests | Cause | Fix |
|---|---|---|---|---|
| 5f1e8f9 | CI | English site name cut off at 1180 and 1366 px. Gallery at 390 px, English: first photo too low | Chromium on Linux gives letters whole-pixel widths. Two rows had almost no spare room. The English fallback fonts also named no Linux font | ebb6136 and b8bc43f (B-8, B-9) |
| ebb6136 | CI | The same two | The font names alone were not enough | b8bc43f |
| ebb6136 | Full regression | `motion.spec.js:45`, section lands under the header | The test measured the bottom edge of a header that had slid away. The section stops 89 px from the top on both systems | Test measures the height of the header. Its 24 px limit is unchanged |
| b8bc43f | CI | Gallery at 375 px, English: the control row took two lines (a new test) | Linux text up to 9 px wider than on Windows | 611019a (B-9) |
| b8bc43f | Full regression | `motion.spec.js:45`, failed once, passed on retry | The GitHub machine has no graphics card. The 3D start-up blocks the page twice for about 5 s, in the middle of the move, so the 8 s limit ran out. Four measured jumps all ended in the right place (run 51960521197) | Test measures once the page is at rest. Same 24 px limit |
| b8bc43f | Full regression | `phase1-mobile.spec.js:244`, failed once, passed on retry | A tap on a questionnaire answer had no effect. Cause not found. The questionnaire code is not changed by this release | Open (L-7) |
| b8bc43f | Full regression | `journey-regressions.spec.js:30` (opens the 3D viewer five times) and `lens-lab-jump.spec.js` (two sizes), each failed twice on the 60 s limit | Too slow without a graphics card. When they pass on GitHub, the first needs 36.5 s (run 45620955723) to 56.0 s (run 46424732423), the second up to 59.3 s. Both also failed on `main` on 2026-12-21 (run 50777662238) | Moved to the GPU layer, tests unchanged (6b9ec49, f75727f) |
| fc64163 | Full regression 51966978027 | `journey-regressions.spec.js:30`, failed once, passed on retry in 51.8 s | The same | The same |
| 611019a | Full regression, shard 4 | `returning-visitor.spec.js:221`, `/en/lens-lab/#simulator`, failed twice | The section was in the right place (65 px from the top). The page was held longer than the 5 s the test waits for one answer, most likely by the 3D start-up without a graphics card (only the page with the 3D view failed). Recorded: 35 failures in 120 tries, all at 65 px (run 51965318357). One answer took up to 8.7 s, over 5 s in 30 of 120 tries (run 51966180509) | Test reads the place once the page is at rest, same limits (-4 to 160 px). 120 of 120 passed. A page moved 186 px still fails (fc64163) |

The a3d3042 numbers below come from the local Windows machine only. The same code was red on GitHub (5f1e8f9).

On 611019a, five suites (gallery-v4, content-sections, motion, phase1-mobile, font-shift) ran twice each on Linux without retries: 316 passed, 0 failed (run 51961003001).

The site-name and motion failures are older than this release: the weekly full regression on `main` was already red with them from 2026-12-07. The motion and deep-link tests keep their position limits. They no longer have a time limit of their own (8 s and 5 s); the 60 s limit of the whole test applies.

One gate test failed once and passed on retry in two GitHub runs (`phase0-content.spec.js:88`, English): run 51956187643 and, on f75727f, run 51968909325 (478 passed, 1 flaky). In the second case the 20 s wait for the 3D view in the Lens Lab ran out; no text check failed. The other gate run on f75727f had no retry. The retry may happen again in the deploy gate. Open (L-9).

## Earlier green commit

| Commit | Date | Suite | Passed | Failed | Skipped | Setting |
|---|---|---|---|---|---|---|
| a3d3042 | 2026-12-26 | `npm run typecheck` | OK | - | - | |
| a3d3042 | 2026-12-26 | `npm run test:gate` | 475 | 0 | 0 | 4 workers, 6.3 min |
| a3d3042 | 2026-12-26 | `npm run test:cpu` | 672 | 0 | 20 | 4 workers, 8.0 min |
| a3d3042 | 2026-12-26 | `npm run test:gpu` | 520 | 0 | 4 | 2 workers, 24.0 min, run alone |

For a3d3042 the gate and CPU layers ran at the same time, in two worktrees at the same commit. The skipped tests are opt-in: 20 performance measurements (`JOURNEY_PERF=1`) and 4 cataract evidence or performance captures (`CSIM_EVIDENCE=1`, `CSIM_PERF=1`).

## Earlier full GPU run, not green

383c481 (2026-12-19, 6 workers): 515 passed, 2 failed, 4 skipped.

| Test | Cause | Outcome |
|---|---|---|
| `clinical-profile-expansion.spec.js:154` | Product defect: a lens chosen while the 3D view was loading reached the address only after loading | Fixed in 09bc5bc (B-4) |
| `cataract-camera.spec.js:48` | 6 workers on one GPU. The same kind of failure is recorded for the previous release at 6 workers ([doc 40](../premium-medical-experience-v3/40_FINAL_REPORT.md)) | `test:gpu` now uses 2 workers by default (ddf959a). Passed in the final run |

## Merge commit 81ea560

| Suite | Passed | Failed | Skipped | Notes |
|---|---|---|---|---|
| Build | OK | - | - | |
| `npm run test:gate` | 405 | 0 | - | |
| `npm run test:gpu` | 515 | 2 | 4 | 13.7 minutes |

Failures:

| Test | Cause | Outcome |
|---|---|---|
| `journeys/stress.spec.js` step 12 | Test tapped a cataract radio that V4 removed (test defect) | Fixed in f028c90 |
| `cataract-camera.spec.js:48` | Desktop camera settle timeout with 6 workers. Cataract simulator not touched | GPU layer now runs with 2 workers. Passed in the final run |

Rerun of both files alone: 21 passed / 0 failed.

## Branch-level runs before the merge

| Area | Passed | Failed | Note |
|---|---|---|---|
| Lens Lab suites | 264 | 0 | Baseline was 227 |
| Gallery suites | 105 | 0 | |
| Footer suites | 118 | 0 | |
| content-sections plus gallery-v4 (twice) | 140 | 0 | After the route-cleanup fix |

## Gate change

`test:gate` now also runs `tests/gallery-v4.spec.js` and `tests/content-sections.spec.js`. Deploy and PR checks therefore cover them.

## Not run

| Item | Status |
|---|---|
| WebKit engine | 8 tests in the final run, and a wider set on macOS: see below. Not part of the regular test runs |
| Firefox | Checked by script, not by the test suite: see below |
| Real devices | Not done, see [REAL_DEVICE_TEST_RESULTS.md](REAL_DEVICE_TEST_RESULTS.md) |
| Motion and scene frame-by-frame audit | Done for the Lens Lab, see below |

## Safari's engine on a Mac

2026-12-27, Playwright WebKit on a GitHub macOS machine, a temporary branch that is never merged. This is Safari's engine, not Safari on an iPhone.

| Run | Commit | Result |
|---|---|---|
| 52059647021 | 40ede22 | Phone pages 52 passed. Dropped connection 13 passed, plus 4 of 4 against a real server. Lens Lab motion 15 passed, 1 failed (B-13). Lens Lab layout 20 passed, 1 failed (B-14). Light journey 28 passed, 3 failed |
| 52060943058 | ac37e9a | Footer, focus and layout fixes passed. 2 tests failed only on the notice below |
| 52062081928 | 28303fb | Dropped connection 16 passed, plus 4 of 4 against a real server. Focus 6 passed. Light journey 1 passed |

Failures that are not site defects:

- Safari's engine reports `ResizeObserver loop completed with undelivered notifications`. It is a notice without effect. The tests count every console line as a failure.
- Light journey, "no drawing writes": with several tests at once the Mac drew about one frame in 0.7 s, the time the test watches. Alone it passed, and the drawing was measured moving on the real page.
- Light journey, phone layout, Arabic: the test taps 0.04 px from the edge between two parts, and rounding decides which one is hit. The tap areas are correct.

32062c3 changed only page navigation after 28303fb and was not run on the Mac.

## Rollback try-out

2026-12-26, local only, nothing published. `git revert -m 1 98f4cf0` gave no conflict. The files are identical to a73d6fc, the site before this release. It builds, and its gate passed: 401 passed, 0 failed.

## Firefox check

Firefox 155 (Playwright build), 2026-12-26, build ebb6136. 36 page loads at 390 and 1440 px wide: status 200, no sideways scroll. The gallery viewer and filters, language and theme switch, video pages, Lens Lab and the cataract 3D view worked.

One gallery load logged `Could not load "util"`. The text is not in this site's code, and ten more gallery loads did not repeat it. It most likely comes from the Google map on the clinic page opened just before.

## Lens Lab motion check

2026-12-26, build ebb6136, trifocal: 60 frames 0.2 s apart for day and for night. EDOF: 6 frames 2 s apart for day and night at three distances. No jump, no frozen frame, no console error. Signs and the laptop text stay still. People and cars move evenly. Samples: [day](evidence/motion/lens-lab-day-2.0-6.4s.jpg), [night](evidence/motion/lens-lab-night-2.0-6.4s.jpg).

Tour, camera and halo, 2026-12-26, live build d9c4cbf:

- Tour: 4 glides of about 1.4 s with about 2.6 s of rest. No step backwards. Frames 16.7 ms (median), 33 ms at most. With reduced motion there is no glide. No console error. Samples: [tour](evidence/motion/lens-lab-tour-glides.jpg).
- Halo at night: none for monofocal, little for enhanced, more for EDOF, most for multifocal and trifocal. It fades in one direction when the lens changes, without a jump. This describes the drawing; it is not a clinical measurement. Samples: [six eyes at night](evidence/motion/lens-lab-night-six-eyes.jpg).
- The audit found B-11.

## Android fallback fonts

2026-12-27, Android 14 emulator (Chrome 113), not a real phone. Each page was measured twice: site fonts blocked, then loaded. The number is how many text blocks wrap to another height. "Live" is f337fa7, before the change.

| Page | Text blocks | Live | Branch `fix/open-notes` |
|---|---|---|---|
| Home, Arabic | 74 | 1 | 0 |
| Home, English | 74 | 3 | 1 |
| About, Arabic | 127 | 15 | 6 |
| About, English | 127 | 12 | 10 |
| Procedures, Arabic | 33 | 2 | 1 |
| Procedures, English | 33 | 4 | 1 |
| All | 468 | 37 | 19 |

The difference in whole-page height is smaller on three pages and larger on three (About by about 130 px, before 10 px): before, wider and narrower blocks cancelled each other. The page does not jump in either case, because a font that arrives late is used from the next page on. The Lens Lab and Light Journey headings got the same faces after this measurement and were not measured.

Screenshot evidence: [footer](evidence/footer/), [gallery](evidence/gallery/), [lens-lab-v4](evidence/lens-lab-v4/).
