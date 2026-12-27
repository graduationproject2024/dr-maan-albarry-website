# Project state

Updated: 2026-12-27, code commit `afb1320` (documents after it), branch `fix/open-notes`, pull request 20 open (the owner said yes to opening it)

**Next action:** check that the checks of pull request 20 are green (`gh pr checks 20`), then ask the owner: merge it? A merge deploys the site. Do not merge without a new yes.

| | |
| --- | --- |
| Goal | Get the owner's decision on pull request 20 (the open notes after the v4 release) |
| Profile and size | A Maximum quality, large |
| Live now | `main` at f337fa7 (PR 19, 2026-12-27). Verdict CONDITIONAL GO, not 100% |
| Done, with evidence | On the branch: L-1, L-3, L-5, L-6, L-8 to L-10 and B-16 to B-21. See the [bug register](implementation/final-release/FINAL_BUG_REGISTER.md). The flaky test is explained and fixed (a wait in the test, not the site): see the [regression report](implementation/final-release/FINAL_REGRESSION_REPORT.md). Independent review: approved at 87bc13c; afb1320 approved with notes, all applied |
| In progress | Nothing |
| Blocked, and by whom | Owner: the [approval package](implementation/final-release/OWNER_APPROVAL_PACKAGE.md). Physician: the [review package](implementation/final-release/PHYSICIAN_REVIEW_PACKAGE.md). A person with an iPhone and an Android phone: [device tests](implementation/final-release/REAL_DEVICE_TEST_RESULTS.md) |
| Last test run | Gate 483 passed, 0 failed, 0 flaky (afb1320, GitHub). CPU 671 passed, 0 failed, 0 flaky, 20 skipped (afb1320, GitHub). GPU 567 passed, 0 failed, 4 skipped (5b14628, same site code; Windows, real GPU, 43.1 min). A GPU run before it on afb1320 had 1 failure on time, `cataract-camera.spec.js:48`. Details: [regression report](implementation/final-release/FINAL_REGRESSION_REPORT.md) |
| Not verified | Real phones and Safari on an iPhone. GPU layer in Firefox. L-6 on Linux. L-7 was never reproduced. B-21 was never seen to happen by itself, only with held notices in a test; the simulator's loader has no test of its own for it |
| Decisions not to reopen | Design is approved: refine, do not redesign. No React or Next.js. No reservation platform or chatbot without a written scope. Photos 16 and 17 stay private until captions and written consent exist. L-2 stays as it is |
| Traps | Needs the owner's yes: opening the pull request, merging (a merge deploys), force pushes. `release-status.json` is edited by a person only. Trello: never bulk-close. Tests rewrite tracked files under `docs/implementation/**/evidence/`: restore them, never `git add -A`. The harness pages need `CSIM_HARNESS=1 npm run build`. Several 3D pages at once can crash the browser for lack of memory. `cataract-camera.spec.js:48` needs 84 s of its 90 s on this PC even alone: it fails when the PC is busy |
| How to run | `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run test:gate`. GPU layer: `PW_PORT=4671 PRERENDER_PORT=4676 npm run test:gpu`, alone, about 30 min, on a PC with a real graphics card |

Clean-up left: the remote branch `tmp/firefox-check` (never merge it) can be deleted.
