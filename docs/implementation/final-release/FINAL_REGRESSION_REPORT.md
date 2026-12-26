# Final regression report

Purpose: test results for this release, as reported from local runs, and what is still pending.
Status: Final code commit a3d3042 tested on 2026-12-26: all layers green. Commits after it change documents only.

Machine: Windows, real GPU through ANGLE, production build. Commands are defined in `package.json` and [tests/layers.mjs](../../../tests/layers.mjs). Numbers below come from the run logs.

## Final commit (required before merge)

| Commit | Date | Suite | Passed | Failed | Skipped | Setting |
|---|---|---|---|---|---|---|
| a3d3042 | 2026-12-26 | `npm run typecheck` | OK | - | - | |
| a3d3042 | 2026-12-26 | `npm run test:gate` | 475 | 0 | 0 | 4 workers, 6.3 min |
| a3d3042 | 2026-12-26 | `npm run test:cpu` | 672 | 0 | 20 | 4 workers, 8.0 min |
| a3d3042 | 2026-12-26 | `npm run test:gpu` | 520 | 0 | 4 | 2 workers, 24.0 min, run alone |

The gate and CPU layers ran at the same time, in two worktrees at the same commit. The skipped tests are opt-in: 20 performance measurements (`JOURNEY_PERF=1`) and 4 cataract evidence or performance captures (`CSIM_EVIDENCE=1`, `CSIM_PERF=1`).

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
| WebKit engine | Partly covered: 8 tests in the final run (iPhone journey with both simulators, six surgical simulators, Back position). Gallery V4, footer and Lens Lab V4 have no WebKit tests of their own |
| Firefox | Not run this release |
| Real devices | Not done, see [REAL_DEVICE_TEST_RESULTS.md](REAL_DEVICE_TEST_RESULTS.md) |
| Motion and scene frame-by-frame audit | Not done |
| CPU layer on GitHub (`full-regression.yml`) | Not run for this branch. The same layer passed locally |

Screenshot evidence: [footer](evidence/footer/), [gallery](evidence/gallery/), [lens-lab-v4](evidence/lens-lab-v4/).
