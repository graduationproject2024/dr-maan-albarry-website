# Project state

Updated: 2026-12-27, `main` at 6645e82 (PR 20 merged and live). This file is on branch `docs/open-notes-live-record` (pushed, no pull request)

**Next action:** ask the owner: open and merge a pull request from `docs/open-notes-live-record` to `main`? It changes documents only, but a merge runs the deploy again. After that nothing is left that Claude can do alone: the rest waits for the owner, the physician and a person with real phones (row "Blocked").

| | |
| --- | --- |
| Goal | The open notes after the v4 release are live. Keep the record true and wait for the owner's, the physician's and the device answers |
| Profile and size | A Maximum quality, large |
| Live now | `main` at 6645e82 (PR 20, 2026-12-27 12:50 UTC). Verdict CONDITIONAL GO, not 100% |
| Done, with evidence | Live with PR 20: L-1, L-3, L-5, L-6, L-8 to L-10 and B-16 to B-21. See the [bug register](implementation/final-release/FINAL_BUG_REGISTER.md) and the live record in the [handover](implementation/final-release/FINAL_RELEASE_HANDOVER.md). Independent review: approved at 87bc13c; afb1320 approved with notes, all applied |
| In progress | Nothing |
| Blocked, and by whom | Owner: the [approval package](implementation/final-release/OWNER_APPROVAL_PACKAGE.md). Physician: the [review package](implementation/final-release/PHYSICIAN_REVIEW_PACKAGE.md). A person with an iPhone and an Android phone: [device tests](implementation/final-release/REAL_DEVICE_TEST_RESULTS.md) |
| Last test run | Gate 483 passed, 0 failed, 0 flaky (6645e82, deploy run 52111070852). CPU 671 passed, 0 failed, 0 flaky, 20 skipped (afb1320, GitHub). GPU 567 passed, 0 failed, 4 skipped (5b14628, same site code as afb1320). Live check: 72 page loads, 0 bad. Details: [regression report](implementation/final-release/FINAL_REGRESSION_REPORT.md) |
| Not verified | Real phones and Safari on an iPhone. GPU layer in Firefox. L-6 on Linux. L-7 was never reproduced. B-21 was never seen to happen by itself, only with held notices; the simulator's loader has no test of its own for it. On the live site only B-21 was tried; the other fixes of PR 20 were checked by tests, not one by one on the live site |
| Decisions not to reopen | Design is approved: refine, do not redesign. No React or Next.js. No reservation platform or chatbot without a written scope. Photos 16 and 17 stay private until captions and written consent exist. L-2 stays as it is |
| Traps | Needs the owner's yes: opening a pull request, merging (a merge deploys), force pushes. The yes for PR 16 to PR 20 is used up. `release-status.json` is edited by a person only. Trello: never bulk-close. Tests rewrite tracked files under `docs/implementation/**/evidence/`: restore them, never `git add -A`. The harness pages need `CSIM_HARNESS=1 npm run build`. Several 3D pages at once can crash the browser for lack of memory. `cataract-camera.spec.js:48` needs 84 s of its 90 s on this PC even alone: it fails when the PC is busy |
| How to run | `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run test:gate`. GPU layer: `PW_PORT=4671 PRERENDER_PORT=4676 npm run test:gpu`, alone, about 30 min, on a PC with a real graphics card |

Clean-up left: the remote branches `tmp/firefox-check` (never merge it) and `fix/open-notes` (merged) can be deleted.
