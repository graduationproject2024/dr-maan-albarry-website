# Full regression results

## Layer 1 — real rendering (local, GPU) — the release evidence
Windows 11, Chromium via ANGLE/Direct3D 11 on an RTX 2060, production build, `npx playwright test --workers 2` (every spec file).

| Run | Code | Result |
|---|---|---|
| 1 | `c359a71` (all four rebuilds merged) | 910 passed, **4 failed**, 24 skipped (20.0 min) |
| 2 | `90dcb94` (fixes below) | **914 passed, 0 failed, 0 flaky**, 24 skipped (19.2 min) |

Run 1 failures and what was done:
| Test | Cause | Fix |
|---|---|---|
| returning-visitor › Lens Lab closing → home → Back (0 ms, 1500 ms) | Real regression (BUG-FS-01 again): with the eye-surface section between the comparison and the closing band, the comparison never neared the clamped viewport, so the short page never grew and Back landed ~5,000 px high | `holdScrollTarget` loads pending modules when a restored position is out of reach (`mountNow()` in `src/feature-loaders.js`) |
| technical-fixes › focus never hidden, 390×844 `/en/` ("03 Laser vision correction") | Real (intermittent): focus inside a still-rising `.fade-in` block was scrolled to its +16 px position and finished under the booking bar | `.fade-in:focus-within` shows at once (WCAG 2.4.11) |
| core-journeys › J06 | Environment: Windows refused the write of the journey log file (`UNKNOWN: unknown error, open …j06-360-full-scroll.json`) | none needed; passed in run 2 |

The 24 skipped tests are performance and evidence captures that run only with `JOURNEY_PERF=1`, `CSIM_PERF=1` or `CSIM_EVIDENCE=1` (serial, idle machine). They are measurement scripts, not checks.

Earlier in this pass (before the merges), the journey suites exposed test drift from PR #4 (home gallery markup) and one real bug (a `#lab` bookmark never loaded the Lens Lab simulator); both fixed in `ffed997`.

## Layer 2 — GitHub-hosted runners (no GPU)
| Run | Setup | Result |
|---|---|---|
| 45169661762 (main, before this pass) | 1 job, 2 workers | 52 failed, 3 flaky, 788 passed — near the 2 h cap |
| 45402597982 | 4 shards × Linux/Windows, 2 workers | all 8 jobs failed; 3D suites time out on both OSes |
| 45434609356, 45620955723 | 6 Linux shards, 1 worker | non-3D suites green after `ffed997`; remaining failures are WebGL suites (cataract, surgical, vision, Lens Lab distance) plus Light Journey `lj-label` width at 320/390 px on Linux fonts |
| 45635244805 | same, on `90dcb94` | running |

Root cause (BUG-C01): hosted runners have no GPU on any OS; WebGL falls back to a software renderer, so 3D interactions take seconds and the tests' 5 s frame predicates time out. Not a product defect; the same tests pass on real GPUs (layer 1) and on real devices.

Options for making layer 2 cover rendering (owner decision):
1. A self-hosted GitHub runner on a machine with a GPU (free; needs someone to register it).
2. GitHub GPU-hosted runners (paid).
3. Keep layer 1 as the rendering gate before each release (current practice) and run the non-GPU suites on GitHub.

## Owner decision 2026-11-25: local GPU run per release
Suites are split in `tests/layers.mjs`: GPU layer (18 files, 335 tests: cataract, surgical, vision, Lens Lab, core, stress and WebKit journeys) and CPU layer (35 files, 603 tests). `full-regression.yml` now runs the CPU layer on GitHub (4 shards); the GPU layer runs with `npm run test:gpu` on a machine with a real GPU before every release, recorded here and in the PR. Rule written into `CLAUDE.md`.

| GPU layer run | Code | Result |
|---|---|---|
| 1 | `90dcb94` + layer split | **330 passed, 0 failed**, 4 skipped (evidence captures) — 10.4 min, RTX 2060 / ANGLE D3D11 |
| — | `webkit.spec.js` moved to the GPU layer (CPU run 45640303933 timed out on the vision simulator); passes locally 1/1 | |

## Full local run on the combined branch (2026-11-28)
Code: `b0e9980` + Lens Lab merge (all of: four rebuilds, 50 cm preset, cataract cameras + Before/After, load-shift fixes, CSP without 'unsafe-inline').
**950 passed, 1 failed, 24 skipped** (22.8 min, GPU). The failure: touch-gestures step 2 read the scroll position while the page was still moving under load (81 px of a 220 px swipe, far from the page end); passes 3/3 alone and 3/3 with 3 parallel workers after the step waits for the scroll to settle (assertion unchanged).

## GPU layer run on the pre-Phase-3 combined branch (2026-12-03)

Code: `845f7b5`. This is `feat/pre-phase-3-closure` with the content sections, the security fixes, the camera re-authoring (`35c3ad3`) and the Lens Lab rebuild (`845f7b5`).
Command: `PW_PORT=4811 PRERENDER_PORT=4816 npm run test:gpu -- --workers 2`. Windows, real GPU through ANGLE, production build.

**Result: 432 passed, 2 failed, 4 skipped (31.1 min).**

1. `clinical-profile-expansion.spec.js:154` expected 3 lenses in the simple row and "Enhanced" under "other lens types".
   - Cause: the test was out of date. Since 2026-11-30 the enhanced monofocal has been its own category in the simple row (brief requirement, doc 33).
   - Fix: the test now asserts the exact row `monofocal, enhanced, EDOF, trifocal`, and that enhanced and toric are not repeated under "other lens types". This is a stricter check, not a looser one.
   - Rerun: 1/1 passed.
2. `journeys/touch-gestures.spec.js` step 2: the page scrolled 117 px against a threshold of 120 px. The same load-timing failure happened on 2026-11-28 (81 px).
   - Cause: the scroll position was read while the compositor was still moving the page. Waiting two frames was not enough under full-suite load.
   - Fix: the step now waits until the scroll position has stayed still for 300 ms (at most 4 s). The threshold is unchanged.
   - Reruns: 3/3 alone and 4/4 with 4 parallel workers.

Both fixes are test-only and commit together. The full GPU run must be repeated on the final release commit before any deploy (CLAUDE.md).

## CPU layer run on the pre-Phase-3 combined branch (2026-12-03)

Code: `d7de98a`. Command: `PW_PORT=4821 PRERENDER_PORT=4826 npm run test:cpu -- --workers 3`, run locally because the GitHub `full-regression.yml` needs the branch pushed, which waits for owner authorization.
**Result: 609 passed, 0 failed, 20 skipped (6.3 min).**

Together with the GPU layer above (432 passed, plus 2 failures fixed and rerun green), every suite has run on the combined branch.
