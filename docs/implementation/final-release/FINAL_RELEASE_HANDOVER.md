# Final release handover

Purpose: one page for the owner on what this release is, its verdict, how to deploy and roll back, and what is open.
Status: LIVE since 2026-12-26 (98f4cf0). Verdict CONDITIONAL GO. The final test runs are green. Owner, physician and device items are open. This is NOT a 100% completion.

Date: 2026-12-26. Branch: `release/v4-final`. Base: `main` at a73d6fc (live site after PR #16). PR 17 opened on the owner's instruction (2026-12-26). The owner also gave the instruction to merge it once all checks were green. Merged 2026-12-26 16:10 UTC as 98f4cf0. See [Live record](#live-record).

## What changed

| Area | Change | Detail |
|---|---|---|
| Gallery V4 | Editorial chapters, All photos register, filters, viewer with pinch and swipe. 30 photos | [evidence](evidence/gallery/) |
| Footer | Shorter three-tier footer. Phone height AR 1162 to 1139 px, EN 1371 to 1278 px | [evidence](evidence/footer/) |
| V01 thumbnail | Shown on home and library through a consent record | [register](ASSET_AND_CONSENT_REGISTER.md) |
| Lens Lab V4 | Five designs in one row, Toric switch, Before surgery button. Optics unchanged | [evidence](evidence/lens-lab-v4/) |
| Lens Lab saving | A lens chosen while the 3D view loads is kept in the address and storage | [bugs](FINAL_BUG_REGISTER.md) B-4 to B-7 |
| Header and gallery row | A little more spare room so English text fits on Linux and on a first visit | [bugs](FINAL_BUG_REGISTER.md) B-8, B-9 |
| Gate | Now includes gallery and content tests | [regression](FINAL_REGRESSION_REPORT.md) |

Not changed: research data, dependencies, optics files.

## Verdict

CONDITIONAL GO. Conditions:

1. Final test runs green. Now: met on f75727f, 2026-12-26. See [FINAL_REGRESSION_REPORT.md](FINAL_REGRESSION_REPORT.md).
2. Owner answers: [OWNER_APPROVAL_PACKAGE.md](OWNER_APPROVAL_PACKAGE.md). Now: Open.
3. Physician answers: [PHYSICIAN_REVIEW_PACKAGE.md](PHYSICIAN_REVIEW_PACKAGE.md). Now: Open. V4 items ship pending review.
4. Real-device tests: [REAL_DEVICE_TEST_RESULTS.md](REAL_DEVICE_TEST_RESULTS.md). Now: Not done.
5. Motion and scene audit of Lens Lab. Now: Done, see [regression](FINAL_REGRESSION_REPORT.md).

## Live record

| Check | Result (2026-12-26) |
|---|---|
| Merge | PR 17 merged as 98f4cf0, 16:10 UTC |
| Deploy | Run 51973237033 passed. Gate inside it: 479 passed, 0 failed, 0 flaky, 0 skipped |
| Routes | 36 sitemap routes at 390 and 1440 px wide, 72 page loads. All status 200, main heading present, no console errors, no side scroll |
| photo-16 and photo-17 | No page refers to them. The expected gallery file names return 404 |
| Lens Lab, gallery, V01 picture, footer | Opened on the live site and shown as expected |

This check ran in desktop Chromium with set window sizes. It was not run on a real phone or in Safari. The 3D views were not compared picture by picture on the live site.

### Later merges

| Date | Merge | Content | Live check |
|---|---|---|---|
| 2026-12-27 06:12 UTC | PR 19, f337fa7 | B-11 to B-15 in the [bug register](FINAL_BUG_REGISTER.md) | Deploy run 52067245083 passed. 36 routes at two widths, 72 page loads, 0 bad. All five fixes tried on the live site: pass in Chromium, and the dropped-connection fix also in WebKit. The private photos are not there |
| 2026-12-27 12:50 UTC | PR 20, 6645e82 | L-1, L-3, L-5, L-6, L-8 to L-10 and B-16 to B-21 in the [bug register](FINAL_BUG_REGISTER.md). The owner said yes to the pull request and to the merge (2026-12-27) | Deploy run 52111070852 passed; gate inside it: 483 passed, 0 failed, 0 flaky. A new build is live. 36 routes at two widths, 72 page loads, 0 bad. B-21 tried on the live site in Chromium: with "far" and "near" handed over in one call the Lens Lab is asked for and starts. The other fixes were not tried one by one on the live site; their tests passed in that gate and in the CPU and GPU layers before the merge. No page mentions photo-16 or photo-17, and their file names return 404 |

## How to deploy

Only on the owner's explicit merge instruction. Given on 2026-12-26 for PR 17, on condition that all checks are green.

1. Push `release/v4-final` and open a PR to `main`.
2. CI runs verify (type check, build, gate tests) and the security scans.
3. Record the GPU run (commit, date, passed/failed) in the PR.
4. Merge. `deploy.yml` re-runs the gate through `verify.yml` and publishes to GitHub Pages only if it passes.
5. After deploy: routes return 200, private photos absent, no console errors.

## How to roll back

Revert the merge commit on `main`. The deploy workflow publishes the reverted build. Or redeploy a73d6fc. Tried locally on 2026-12-26: the revert is clean, gives exactly a73d6fc, builds, and passes its gate (401 passed). The publishing step itself was not tried.

Each Lens Lab V4 choice can also be reverted on its own.

## Open items

| Item | Owner of the item |
|---|---|
| photo-16 and photo-17 captions and written consent | Owner |
| V01 written consent | Owner |
| Research: R10, R11, R14, R16, name variants, candidate DOI | Owner |
| Privacy page, domain, deferred scope | Owner |
| V4-1 to V4-5, V01-C, earlier doc 14 items | Physician |
| Real-device tests (O7), Safari | Owner or tester |
| Closing Trello cards | Owner decides. Evidence comments added to 7 cards, none closed. See [Trello](TRELLO_CLOSURE_EVIDENCE.md) |
| Speed on real phones | Not measured. Lab numbers: [performance](FINAL_PERFORMANCE_REPORT.md) |

## Accepted nits

See [FINAL_BUG_REGISTER.md](FINAL_BUG_REGISTER.md).

## All documents

[Plan](FINAL_EXECUTION_PLAN.md) | [Traceability](MASTER_REQUIREMENTS_TRACEABILITY.md) | [Bugs](FINAL_BUG_REGISTER.md) | [Assets](ASSET_AND_CONSENT_REGISTER.md) | [Research](RESEARCH_CITATION_REGISTER.md) | [Owner](OWNER_APPROVAL_PACKAGE.md) | [Physician](PHYSICIAN_REVIEW_PACKAGE.md) | [Devices](REAL_DEVICE_TEST_RESULTS.md) | [Security](FINAL_SECURITY_REPORT.md) | [Performance](FINAL_PERFORMANCE_REPORT.md) | [Regression](FINAL_REGRESSION_REPORT.md) | [Trello](TRELLO_CLOSURE_EVIDENCE.md)

Project README: [README.md](../../../README.md).
