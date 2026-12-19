# Final regression report

Purpose: test results for this release, as reported from local runs, and what is still pending.
Status: Merge commit 81ea560 tested. The final commit is PENDING.

Machine: Windows, real GPU through ANGLE, production build. Commands are defined in `package.json` and [tests/layers.mjs](../../../tests/layers.mjs). I did not run any test while writing this report. Numbers below come from the run results given for this release.

## Final commit (required before merge)

| Commit | Date | Suite | Result |
|---|---|---|---|
| PENDING - to be filled from the run log | PENDING | `npm run test:gate` | PENDING - to be filled from the run log |
| PENDING - to be filled from the run log | PENDING | `npm run test:gpu` | PENDING - to be filled from the run log |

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
| `cataract-camera.spec.js:48` | Desktop camera settle timeout under full-suite load. Cataract simulator not touched | Not fixed. Passed on rerun |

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
| WebKit/Safari automated run | Not run this release |
| Firefox | Not run this release |
| Real devices | Not done, see [REAL_DEVICE_TEST_RESULTS.md](REAL_DEVICE_TEST_RESULTS.md) |
| Motion and scene frame-by-frame audit | Not done |
| CPU layer on GitHub (`full-regression.yml`) | Not run for this branch |

Screenshot evidence: [footer](evidence/footer/), [gallery](evidence/gallery/), [lens-lab-v4](evidence/lens-lab-v4/).
