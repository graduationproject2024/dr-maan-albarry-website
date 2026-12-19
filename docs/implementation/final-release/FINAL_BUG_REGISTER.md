# Final bug register

Purpose: defects and review findings found in this release, and what happened to each.
Status: Findings below fixed or accepted as listed. Items marked Open are not fixed.

## Test failures on merge commit 81ea560

| ID | Finding | Cause | Action | Status |
|---|---|---|---|---|
| B-1 | `journeys/stress.spec.js` step 12 failed | Real test defect. It tapped a cataract radio in More settings. V4 removed that radio | Test updated in f028c90 | Fixed. Rerun of the file alone passed |
| B-2 | `cataract-camera.spec.js:48` desktop camera settle timeout | Timing under full-suite load. This release does not touch the cataract simulator | None | Not a defect in this release. Rerun passed (both files together: 21 passed / 0 failed). Final-commit run PENDING |
| B-3 | `content-sections.spec.js`: a late chunk fetch crashed a worker; 1 test did not run | Route cleanup defect in the test | Fixed | Fixed. content-sections plus gallery-v4 ran twice: 140 passed / 0 failed |

## Independent review (cross-model reviewer, Sonnet, on the Opus-built diff)

Result: no blockers.

| ID | Should-fix | Action | Status |
|---|---|---|---|
| R-1 | V01 consent existed only in code | Records added to [doc 32](../phase-2-final-closure/32_YOUTUBE_VIDEO_AND_CHANNEL_VERIFICATION.md) and [doc 14](../phase-2-final-closure/14_CLINICAL_REVIEW_PACKAGE.md) | Fixed |
| R-2 | Multifocal in the primary lens row is a clinical-scope choice | Recorded as V4-5 for the physician | Open (physician) |
| R-3 | Deploy gate lacked gallery and content tests | `test:gate` extended with `gallery-v4.spec.js` and `content-sections.spec.js` | Fixed |
| R-4 | Viewer history under-tested | Test title fixed. X/Escape-then-Back/Forward test added | Fixed |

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
| L-1 | Short landscape phones (568x320, 667x331, 844x340) need one scroll to reach lighting and action buttons | Open |
| L-2 | At 320x640 the Lens Lab picture is about 173-191 px tall | Open |
| L-3 | Frame-by-frame motion and scene audit (vehicles, pedestrians, headlights, halo, camera, tour) not done this release | Open |
| L-4 | WebKit/Safari and Firefox not run this release | Not done |
