# Final release handover

Purpose: one page for the owner on what this release is, its verdict, how to deploy and roll back, and what is open.
Status: CONDITIONAL GO. The final test runs are green. Owner, physician and device items are open. This is NOT a 100% completion.

Date: 2026-12-26. Branch: `release/v4-final`. Base: `main` at a73d6fc (live site after PR #16). Not deployed. PR opened on the owner's instruction (2026-12-26); merging needs a separate one.

## What changed

| Area | Change | Detail |
|---|---|---|
| Gallery V4 | Editorial chapters, All photos register, filters, viewer with pinch and swipe. 30 photos | [evidence](evidence/gallery/) |
| Footer | Shorter three-tier footer. Phone height AR 1162 to 1139 px, EN 1371 to 1278 px | [evidence](evidence/footer/) |
| V01 thumbnail | Shown on home and library through a consent record | [register](ASSET_AND_CONSENT_REGISTER.md) |
| Lens Lab V4 | Five designs in one row, Toric switch, Before surgery button. Optics unchanged | [evidence](evidence/lens-lab-v4/) |
| Lens Lab saving | A lens chosen while the 3D view loads is kept in the address and storage | [bugs](FINAL_BUG_REGISTER.md) B-4, B-5 |
| Gate | Now includes gallery and content tests | [regression](FINAL_REGRESSION_REPORT.md) |

Not changed: research data, dependencies, optics files.

## Verdict

CONDITIONAL GO. Conditions:

1. Final test runs green. Now: met on a3d3042, 2026-12-26 (gate 475/0, CPU 672/0, GPU 520/0). See [FINAL_REGRESSION_REPORT.md](FINAL_REGRESSION_REPORT.md).
2. Owner answers: [OWNER_APPROVAL_PACKAGE.md](OWNER_APPROVAL_PACKAGE.md). Now: Open.
3. Physician answers: [PHYSICIAN_REVIEW_PACKAGE.md](PHYSICIAN_REVIEW_PACKAGE.md). Now: Open. V4 items ship pending review.
4. Real-device tests: [REAL_DEVICE_TEST_RESULTS.md](REAL_DEVICE_TEST_RESULTS.md). Now: Not done.
5. Motion and scene audit of Lens Lab. Now: Not done.

## How to deploy

Only on the owner's explicit merge instruction.

1. Push `release/v4-final` and open a PR to `main`.
2. CI runs verify (type check, build, gate tests) and the security scans.
3. Record the GPU run (commit, date, passed/failed) in the PR.
4. Merge. `deploy.yml` re-runs the gate through `verify.yml` and publishes to GitHub Pages only if it passes.
5. After deploy: routes return 200, private photos absent, no console errors.

## How to roll back

Revert the merge commit on `main`. The deploy workflow publishes the reverted build. Or redeploy a73d6fc. Rollback was not rehearsed in this release.

Each Lens Lab V4 choice can also be reverted on its own.

## Open items

| Item | Owner of the item |
|---|---|
| photo-16 and photo-17 captions and written consent | Owner |
| V01 written consent | Owner |
| Research: R10, R11, R14, R16, name variants, candidate DOI | Owner |
| Privacy page, domain, deferred scope | Owner |
| V4-1 to V4-5, V01-C, earlier doc 14 items | Physician |
| Real-device tests (O7), Safari and Firefox | Owner or tester |
| Short-phone Lens Lab limits | Owner decision |
| Trello updates | After deploy |
| Performance measurements | Not measured |

## Accepted nits

See [FINAL_BUG_REGISTER.md](FINAL_BUG_REGISTER.md).

## All documents

[Plan](FINAL_EXECUTION_PLAN.md) | [Traceability](MASTER_REQUIREMENTS_TRACEABILITY.md) | [Bugs](FINAL_BUG_REGISTER.md) | [Assets](ASSET_AND_CONSENT_REGISTER.md) | [Research](RESEARCH_CITATION_REGISTER.md) | [Owner](OWNER_APPROVAL_PACKAGE.md) | [Physician](PHYSICIAN_REVIEW_PACKAGE.md) | [Devices](REAL_DEVICE_TEST_RESULTS.md) | [Security](FINAL_SECURITY_REPORT.md) | [Performance](FINAL_PERFORMANCE_REPORT.md) | [Regression](FINAL_REGRESSION_REPORT.md) | [Trello](TRELLO_CLOSURE_EVIDENCE.md)

Project README: [README.md](../../../README.md).
