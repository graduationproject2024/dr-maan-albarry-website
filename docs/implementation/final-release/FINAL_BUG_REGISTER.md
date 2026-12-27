# Final bug register

Purpose: defects and review findings found in this release, and what happened to each.
Status: Findings below fixed or accepted as listed. Items not marked Fixed are explained in their row.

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

## Found after the release (branch `fix/whole-scene-button`, live since 2026-12-27 with PR 19)

All were on the live site (d9c4cbf). Each fix has a test that fails on the code before it.

| ID | Finding | Cause | Action |
|---|---|---|---|
| B-11 | Lens Lab, closer view: the "Whole scene" button lay over the Motion button | Both were placed in the same top corner | It moves beside the Motion button (4e8b8ea). [Before](evidence/fixes-2026-12-27/whole-scene-before.png), [after](evidence/fixes-2026-12-27/whole-scene-after.png) |
| B-12 | After a dropped connection, "Try again" brought a 3D viewer back without its styles (every browser), or never (Safari) | The build tool adds one `<link>` per file, once per page. A stylesheet that failed is never asked for again. Safari's engine answers from the failed link, even after a page reload | `loadChunk()` in `src/chunk-recovery.js` asks for the failed files again first (98dcb2f, 40ede22, 4d2339e, 28303fb) |
| B-13 | Enlarged Lens Lab view: the keyboard focus could leave the view on a Mac, and Tab and Escape did nothing after a click on the picture | Safari leaves buttons out of its Tab order; the code guarded only the first and last control. The key handler heard keys only while a control had focus | `src/keep-focus.js` moves focus on every Tab, also in the photo viewer and the instrument inspector (ac37e9a, 28303fb) |
| B-14 | Footer with large text (150% and more), 640 px and wider: the map link, and at 200% the booking buttons, stuck out of the page | Fixed columns | Rows and buttons wrap (ac37e9a). Nothing moves at normal text size: positions measured before and after at 12 widths, Arabic and English, 0 differences |
| B-15 | A procedure page whose text arrived late replaced the page the visitor had chosen after it. Also with Back, then Forward | The late page was drawn without checking | It is dropped (28303fb, 32062c3) |

Independent review of this branch (cross-model reviewer, Sonnet, read-only), three rounds: rejected at 40ede22 (a repair without a time limit could hold up other content), rejected at ac37e9a (the procedure's own file was not covered), approved with one low note at 28303fb. The note (Back, then Forward) was fixed in 32062c3, which the reviewer has not read.

## Found by the Firefox run (branch `fix/open-notes`, live since 2026-12-27 with PR 20)

The CPU test layer ran in Firefox on GitHub, and its 3D tests in Firefox on the PC. All five faults were on the live site until PR 20 (f337fa7).

| ID | Finding | Cause | Action (a7b8bd4; B-19 finished in 3126f96 and 6882159) |
|---|---|---|---|
| B-16 | Lens Lab without 3D, light theme, every browser: the names of the lenses were almost invisible (contrast 1.13:1) | They took the text colour of the dark band around the card. BUG-16 of phase 2 was the same fault in headings | They take the card's own colour. Contrast tests, light and dark, Arabic and English |
| B-17 | Firefox: events of the same year on `/about/` changed places after loading | The sorting rule gave two answers for the same pair, so each browser chose its own order | One clear rule. The order in Chrome is the same as before |
| B-18 | Firefox, mouse: dragging a photo in the viewer did not change the photo | Firefox started its own image drag | Image drag is off for the viewer photo |
| B-19 | Firefox, phone width, Tab key: the lower part of the focused control stayed behind the booking bar (7 of 60 stops on the English home page). Part of it always showed | Firefox does not scroll while any part of a control shows | After Tab the page moves just enough: 0 of 60, forwards and backwards. For a lens choice its visible label counts |
| B-20 | A reader who passed the Lens Lab while it still loaded and read on below it was moved when it arrived: up to 132 px in Chrome, once 1,845 px in Firefox | The block above the reader is replaced by one of another height, and the browser's own correction is not reliable | The place is measured before and after the change and held, also during a wheel scroll and when the Lens Lab cannot be loaded (6882159, 87bc13c). Tests at 360, 390 and 1280 px |

## Found while looking into the flaky test (branch `fix/open-notes`, live since 2026-12-27 with PR 20)

| ID | Finding | Cause | Action (afb1320) |
|---|---|---|---|
| B-21 | A browser may tell the page "the Lens Lab is far" and "the Lens Lab is near" in one call. The page then never asked for the Lens Lab, and the reader kept an empty reserved space until they scrolled away and back. The same for the Light Journey and the vision simulator. The Light Journey could also stop while on screen. Not seen to happen in 200 runs; shown by holding the notices in a test. On the live site until PR 20 (f337fa7) | Three places read only the first notice of a call. The other observers of the site already read all of them | The loaders start when any notice of the call says "near"; the Light Journey follows the newest one. Two tests fail without the change and pass with it. The simulator's loader has the same one-line change and no test of its own |

The flaky test itself (`technical-fixes.spec.js:213`, GitHub run 52078326605) was not a fault of the site: see the [regression report](FINAL_REGRESSION_REPORT.md). Independent review of afb1320 (Sonnet): approved with notes, all applied.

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

## Known limits

Worked through on 2026-12-27, branch `fix/open-notes`, live since 2026-12-27 with PR 20.

| ID | Limit | Status |
|---|---|---|
| L-1 | On short landscape phones (568x320, 667x331, 844x340) lighting and the action buttons needed one scroll. Now the header, the booking bar and the gaps are tighter on phones held sideways up to 360 px high. Picture, distances, lenses, lighting and actions are on screen together, Arabic and English; buttons stay 44 px; the picture grew by 24 px. The test asks for all five parts again | Fixed |
| L-2 | At 320x640 the Lens Lab picture is 179 px (English) or 191 px (Arabic) tall. It is 320 px wide, so this is about 16:9, and every control is on screen with it. A taller picture would push controls off the screen | Kept as it is |
| L-3 | While the picture glided in the guided tour, the round buttons crossed each other (0.08 s at 390 px, up to 0.7 s at 320x640) and the white frame trailed its object. Cause: some buttons eased to their place while another jumped, and the frame started a new ease in every step. Now they move in one frame and the frame follows directly. Test: every frame of the tour at 6 sizes, 0 ms of overlap | Fixed |
| L-4 | Firefox was checked by script only. On 2026-12-27 the CPU test layer ran in Firefox and found five faults, B-16 to B-20, all fixed on `fix/open-notes`. The GPU layer was not run in Firefox. Real Safari on an iPhone is still not tested | Mostly done |
| L-5 | Android had no size-matched fallback font. Now its own Noto fonts have faces with measured sizes. Android 14 emulator, 6 pages, site fonts blocked against loaded: 19 of 468 text blocks wrap differently, 37 before. The rest is mostly small text. A real phone was not used | Improved |
| L-6 | On Linux, the English site name might lose a few pixels above about 2100 px width. Calculated, not seen. The menu gap now stops growing at 26 px, which leaves the name about 12 px more. Not seen on a real Linux screen of that width | Changed, not verified on Linux |
| L-7 | On a very slow machine a tap on a questionnaire answer was lost once (`phase1-mobile.spec.js:244`, b8bc43f). On 2026-12-27: 204 taps on a CPU slowed 4, 8 and 14 times, none lost. No fault found in the code. Cause still not known | Not reproduced |
| L-8 | On 360 px wide phones the gallery control row (English) took two lines on Linux. It now has 14.8 px to spare on Windows; Linux needs up to 9 px. Tests at 360 px, Arabic and English | Fixed |
| L-9 | One gate test (`phase0-content.spec.js:88`) gave the 3D view 20 s to start and now and then needed its retry on GitHub, which has no graphics card. The inner limit is gone; the limit of the whole test (150 s) stays | Fixed |
| L-10 | The first tap on Night in the Lens Lab took 0.94 to 1.1 s on a slowed-down phone setting (live site, 2026-12-27). The night picture is now painted in short slices: the button answers at once and the picture follows. Same setting: 0.18 to 0.19 s. No extra picture memory. A tap while the 3D view is still loading works as before | Fixed |
