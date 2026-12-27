# Final bug register

Purpose: defects and review findings found in this release, and what happened to each.
Status: Findings below fixed or accepted as listed. Items marked Open are not fixed.

## Failures and defects found by the test runs

| ID | Finding | Cause | Action | Status |
|---|---|---|---|---|
| B-1 | `journeys/stress.spec.js` step 12 failed | Real test defect. It tapped a cataract radio in More settings. V4 removed that radio | Test updated in f028c90 | Fixed. Rerun of the file alone passed |
| B-2 | `cataract-camera.spec.js:48` desktop camera settle timeout | Long camera test out of time with 6 workers sharing one GPU. Same kind of failure recorded for the previous release at 6 workers (2026-12-13). This release does not touch the cataract simulator | `test:gpu` uses 2 workers by default (ddf959a) | Passed in the runs on a3d3042 and 611019a |
| B-3 | `content-sections.spec.js`: a late chunk fetch crashed a worker; 1 test did not run | Route cleanup defect in the test | Fixed | Fixed. content-sections plus gallery-v4 ran twice: 140 passed / 0 failed |
| B-4 | A lens chosen while the 3D view was loading reached the address and storage only after loading, and never if loading ended in the static view | The page started listening for changes only after the simulator was built | The page listens from the start (09bc5bc). Two tests, both fail on the old code | Fixed |
| B-5 | Lens, then Reset, then another lens during loading: the last choice was wiped from the address and storage when loading ended. Older than this release | The replay after loading sent Reset last | A Reset now cancels only what came before it (a3d3042). One test, fails on the old code. The replay itself was removed later (B-6) | Fixed |
| B-6 | A stored lens could be deleted when loading ended | The replay after loading ran again on choices already saved | Replay removed; the page hears every change live (ebb6136). Tests added for a stored lens and for a language switch during loading | Fixed |
| B-7 | Opening More settings during loading wrote the stored lens into the address. Introduced in ebb6136, found by review, never on the live site | Any change event counted as a choice | Only lens, distance, lighting, scenario and reset count (b8bc43f). One test, fails on ebb6136 | Fixed |
| B-8 | English header 10 px too long on Linux; the site name was cut off. On `main` since 2026-12-07 | Whole-pixel letter widths on Linux and almost no spare room | Smaller menu gaps at 1180-1279 and 1366-1439 px (b8bc43f), Linux fallback fonts named (ebb6136) | Fixed |
| B-9 | Gallery on phones, first visit: the row with view switch, Filter and count could wrap | Same cause | Tighter spacing on phones (b8bc43f, not enough at 375 px; 611019a). Tests at 375 and 390 px, Arabic and English | Fixed from 375 px up (L-8) |
| B-10 | The wording of V01's consent record was part of the public site code | The record is shipped data | The data now points to [doc 32](../phase-2-final-closure/32_YOUTUBE_VIDEO_AND_CHANNEL_VERIFICATION.md) (611019a) | Fixed |

## Found after the release (branch `fix/whole-scene-button`, 2026-12-26 and 27, not live yet)

All were on the live site (d9c4cbf). Each fix has a test that fails on the code before it.

| ID | Finding | Cause | Action |
|---|---|---|---|
| B-11 | Lens Lab, closer view: the "Whole scene" button lay over the Motion button | Both were placed in the same top corner | It moves beside the Motion button (4e8b8ea). [Before](evidence/fixes-2026-12-27/whole-scene-before.png), [after](evidence/fixes-2026-12-27/whole-scene-after.png) |
| B-12 | After a dropped connection, "Try again" brought a 3D viewer back without its styles (every browser), or never (Safari) | The build tool adds one `<link>` per file, once per page. A stylesheet that failed is never asked for again. Safari's engine answers from the failed link, even after a page reload | `loadChunk()` in `src/chunk-recovery.js` asks for the failed files again first (98dcb2f, 40ede22, 4d2339e, 28303fb) |
| B-13 | Enlarged Lens Lab view: the keyboard focus could leave the view on a Mac, and Tab and Escape did nothing after a click on the picture | Safari leaves buttons out of its Tab order; the code guarded only the first and last control. The key handler heard keys only while a control had focus | `src/keep-focus.js` moves focus on every Tab, also in the photo viewer and the instrument inspector (ac37e9a, 28303fb) |
| B-14 | Footer with large text (150% and more), 640 px and wider: the map link, and at 200% the booking buttons, stuck out of the page | Fixed columns | Rows and buttons wrap (ac37e9a). Nothing moves at normal text size: positions measured before and after at 12 widths, Arabic and English, 0 differences |
| B-15 | A procedure page whose text arrived late replaced the page the visitor had chosen after it. Also with Back, then Forward | The late page was drawn without checking | It is dropped (28303fb, 32062c3) |

Independent review of this branch (cross-model reviewer, Sonnet, read-only), three rounds: rejected at 40ede22 (a repair without a time limit could hold up other content), rejected at ac37e9a (the procedure's own file was not covered), approved with one low note at 28303fb. The note (Back, then Forward) was fixed in 32062c3, which the reviewer has not read.

## Independent review (cross-model reviewer, Sonnet, on the Opus-built diff)

Result: no blockers.

| ID | Should-fix | Action | Status |
|---|---|---|---|
| R-1 | V01 consent existed only in code | Records added to [doc 32](../phase-2-final-closure/32_YOUTUBE_VIDEO_AND_CHANNEL_VERIFICATION.md) and [doc 14](../phase-2-final-closure/14_CLINICAL_REVIEW_PACKAGE.md) | Fixed |
| R-2 | Multifocal in the primary lens row is a clinical-scope choice | Recorded as V4-5 for the physician | Open (physician) |
| R-3 | Deploy gate lacked gallery and content tests | `test:gate` extended with `gallery-v4.spec.js` and `content-sections.spec.js` | Fixed |
| R-4 | Viewer history under-tested | Test title fixed. X/Escape-then-Back/Forward test added | Fixed |

A second review (same reviewer type, read-only) covered f028c90, 09bc5bc and ddf959a. No blockers. It found B-5. Its notes on the new tests were applied in a3d3042.

Later reviews (same type, read-only) covered a3d3042, ebb6136, b8bc43f, 611019a and fc64163. No blockers. 6b9ec49 and f75727f only move tests; the final acceptance audit checked them. The review of ebb6136 found B-7. The review of b8bc43f confirmed that fix and left small notes: L-6; the 390 px gallery row test assumed a 6 px gap instead of reading it (fixed in 611019a); and a language switch after loading writes a stored lens into the address (older behaviour, not changed). The review of 611019a approved it with small notes: at 360 px the gallery row still takes two lines on Linux; the comment beside V01 in the repository still says where the consent came from (the site itself no longer does).

## Accepted nits (not fixed)

| ID | Nit |
|---|---|
| N-1 | At 640-1023 px both footer call buttons and the sticky bar show |
| N-2 | Footer title uses `.split(' (')[0]` |
| N-3 | Footer no longer links each procedure page (SEO note) |
| N-4 | Each gallery chapter is a region landmark (noisy for screen readers) |
| N-5 | Phone Filter toggle is inert before JS mounts |
| N-6 | Toric memory is not visible under multifocal and not carried in the URL |

## Known limits (not defects fixed)

| ID | Limit | Status |
|---|---|---|
| L-1 | New in this release: on short landscape phones (568x320, 667x331, 844x340) lighting and the action buttons need one scroll. The live site shows all five parts at once there. Reason: five designs and the Toric switch in the lens row. The test was changed to match (`lens-lab-distance.spec.js`): it now asks for picture, distances and lenses at rest, and the rest within one scroll | Open (owner, question 11) |
| L-2 | At 320x640 the Lens Lab picture is about 173-191 px tall | Open |
| L-3 | Halo, camera and tour motion in the Lens Lab: audited on 2026-12-26, see [regression](FINAL_REGRESSION_REPORT.md). Small notes: while the picture glides, the round buttons cross each other for about 0.08 s at 390 px and up to 0.7 s at 320x640, and the white frame trails its object a little | Done |
| L-4 | Firefox checked by script only, not by the test suite. WebKit engine: a wider set of tests on Windows and macOS, see [regression](FINAL_REGRESSION_REPORT.md). Real Safari on an iPhone not tested | Partly done |
| L-5 | Android has no size-matched fallback font. On a slow first visit the text may show wider until the site font arrives on a later page | Open |
| L-6 | On Linux, the English site name may lose a few pixels on screens wider than about 2100 px. Calculated, not seen. On Windows it is whole up to 2560 px (measured on the live site, which has the same rule) | Open |
| L-7 | On a very slow machine a tap on a questionnaire answer was lost once (`phase1-mobile.spec.js:244`). Cause not found. First seen on b8bc43f; the questionnaire code is not changed by this release | Open |
| L-8 | On 360 px wide phones the gallery control row (English) takes two lines on Linux. Nothing is cut off | Open |
| L-9 | One gate test (`phase0-content.spec.js:88`) waits up to 20 s for the 3D view and now and then needs its one retry on GitHub, which has no graphics card | Open |
| L-10 | The first tap on Night in the Lens Lab takes about 0.8 s on a slowed-down phone setting (later taps 0.26 to 0.3 s). Cause: the night pictures are painted during that tap. They could be painted earlier in quiet time, but that holds more picture memory, which can only be judged on real phones | Open |
