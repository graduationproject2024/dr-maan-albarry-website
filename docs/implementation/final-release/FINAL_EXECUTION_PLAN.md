# Final execution plan

Purpose: the steps from the release branch to a live site, and who does each one.
Status: Plan written 2026-12-19. Steps 1-5, 9 and 10 done (2026-12-26). Steps 6-8 Open.

Branch: `release/v4-final`, built on `main` at a73d6fc (the live site at that time). PR 17, merged as 98f4cf0.

## What the branch holds

| Part | Commits |
|---|---|
| Gallery V4 | a9c161a, c86470a, 49baefc (merge a70ef75) |
| Footer and V01 thumbnail | 46ca959, c80d8ae, 1c26621 (merge 6d826af) |
| Lens Lab V4 | 440a14b, 3bbaab8 (merge 81ea560) |
| Fix commits | f028c90, 09bc5bc, ddf959a, a3d3042, ebb6136, b8bc43f, 611019a. Tests only: fc64163, 6b9ec49, f75727f |

## Steps

| # | Step | Who | Status |
|---|---|---|---|
| 1 | Build three feature branches | Engineering | Done |
| 2 | Merge them into `release/v4-final` | Engineering | Done (81ea560) |
| 3 | Run gate and GPU suite on the merge commit | Engineering | Done, see [FINAL_REGRESSION_REPORT.md](FINAL_REGRESSION_REPORT.md) |
| 4 | Independent review, fix findings | Reviewer, Engineering | Done, see [FINAL_BUG_REGISTER.md](FINAL_BUG_REGISTER.md) |
| 5 | Gate, CPU and GPU runs on the final code commit | Engineering | Done on f75727f, all green |
| 6 | Owner answers | Owner | Open, see [OWNER_APPROVAL_PACKAGE.md](OWNER_APPROVAL_PACKAGE.md) |
| 7 | Physician answers | Physician | Open, see [PHYSICIAN_REVIEW_PACKAGE.md](PHYSICIAN_REVIEW_PACKAGE.md) |
| 8 | Real-device tests | Owner or tester | Not done, see [REAL_DEVICE_TEST_RESULTS.md](REAL_DEVICE_TEST_RESULTS.md) |
| 9 | Push, open PR, CI checks, merge on owner instruction | Owner decides | Done. Owner instruction to merge when all checks are green: given 2026-12-26. Merged the same day as 98f4cf0 |
| 10 | After deploy: route check, private photo check, console check, Trello comments | Engineering | Done, see the live record in [FINAL_RELEASE_HANDOVER.md](FINAL_RELEASE_HANDOVER.md#live-record) |

## Rules for this plan

- Do not deploy without the owner's explicit merge instruction.
- Do not mark physician approval, owner approval or device tests as done until a record exists.
- Record the final GPU run (commit, date, passed/failed) in the PR and in [FINAL_REGRESSION_REPORT.md](FINAL_REGRESSION_REPORT.md).

Handover summary: [FINAL_RELEASE_HANDOVER.md](FINAL_RELEASE_HANDOVER.md).
