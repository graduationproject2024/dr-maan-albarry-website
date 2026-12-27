# Project state

Updated: 2026-12-27, code commit `afb1320`, branch `fix/open-notes` (pushed, no pull request)

**Next action:** ask the owner two things. 1. Is the GPU result enough (566 passed, 1 failed on time, the same file alone 20 of 20), or run `PW_PORT=4671 PRERENDER_PORT=4676 npm run test:gpu` again, alone, with nothing else open? 2. Open a pull request from `fix/open-notes` to `main`? Do neither without a yes. A merge deploys.

| | |
| --- | --- |
| Goal | Finish the open notes after the v4 release, then ask the owner whether to open a pull request |
| Profile and size | A Maximum quality, large |
| Live now | `main` at f337fa7 (PR 19, 2026-12-27). Verdict CONDITIONAL GO, not 100% |
| Done, with evidence | On the branch: L-1, L-3, L-5, L-6, L-8 to L-10 and B-16 to B-21. See the [bug register](implementation/final-release/FINAL_BUG_REGISTER.md). The flaky test is explained and fixed (a wait in the test, not the site): see the [regression report](implementation/final-release/FINAL_REGRESSION_REPORT.md). Independent review: approved at 87bc13c; afb1320 approved with notes, all applied |
| In progress | Nothing |
| Blocked, and by whom | Owner: the [approval package](implementation/final-release/OWNER_APPROVAL_PACKAGE.md). Physician: the [review package](implementation/final-release/PHYSICIAN_REVIEW_PACKAGE.md). A person with an iPhone and an Android phone: [device tests](implementation/final-release/REAL_DEVICE_TEST_RESULTS.md) |
| Last test run | afb1320. Gate 483 passed, 0 failed, 0 flaky (GitHub). CPU 671 passed, 0 failed, 0 flaky, 20 skipped (GitHub). GPU 566 passed, 1 failed, 4 skipped: `cataract-camera.spec.js:48` ran out of its 90 s; the file alone then passed 20 of 20. Details: [regression report](implementation/final-release/FINAL_REGRESSION_REPORT.md) |
| Not verified | Real phones and Safari on an iPhone. GPU layer in Firefox. L-6 on Linux. L-7 was never reproduced. No single green GPU run on afb1320. B-21 was never seen to happen by itself, only with held notices in a test; the simulator's loader has no test of its own for it |
| Decisions not to reopen | Design is approved: refine, do not redesign. No React or Next.js. No reservation platform or chatbot without a written scope. Photos 16 and 17 stay private until captions and written consent exist. L-2 stays as it is |
| Traps | Needs the owner's yes: opening the pull request, merging (a merge deploys), force pushes. `release-status.json` is edited by a person only. Trello: never bulk-close. Tests rewrite tracked files under `docs/implementation/**/evidence/`: restore them, never `git add -A`. The harness pages need `CSIM_HARNESS=1 npm run build`. Several 3D pages at once can crash the browser for lack of memory. `cataract-camera.spec.js:48` needs 84 s of its 90 s on this PC even alone: it fails when the PC is busy |
| How to run | `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run test:gate`. GPU layer: `PW_PORT=4671 PRERENDER_PORT=4676 npm run test:gpu`, alone, about 30 min, on a PC with a real graphics card |

Clean-up left: the remote branch `tmp/firefox-check` (never merge it) can be deleted.
