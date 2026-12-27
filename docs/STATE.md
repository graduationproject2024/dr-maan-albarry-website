# Project state

Updated: 2026-12-27, code commit `87bc13c`, branch `fix/open-notes` (pushed, no pull request)

**Next action:** find out why `tests/technical-fixes.spec.js:213` was flaky in GitHub run 52078326605. It stopped at line 223: the Lens Lab file was not requested within 5 s of scrolling to it. Try it with a slowed CPU. If the page had scrolled away while starting, scroll again inside the poll; if the Lens Lab really does not start, that is a site fault. Then run `gh workflow run full-regression.yml --ref fix/open-notes`.

| | |
| --- | --- |
| Goal | Finish the open notes after the v4 release, then ask the owner whether to open a pull request |
| Profile and size | A Maximum quality, large |
| Live now | `main` at f337fa7 (PR 19, 2026-12-27). Verdict CONDITIONAL GO, not 100% |
| Done, with evidence | On the branch: L-1, L-3, L-5, L-6, L-8 to L-10 and B-16 to B-20. See the [bug register](implementation/final-release/FINAL_BUG_REGISTER.md). Independent review: approved at 87bc13c |
| In progress | The flaky test above |
| Blocked, and by whom | Owner: the [approval package](implementation/final-release/OWNER_APPROVAL_PACKAGE.md). Physician: the [review package](implementation/final-release/PHYSICIAN_REVIEW_PACKAGE.md). A person with an iPhone and an Android phone: [device tests](implementation/final-release/REAL_DEVICE_TEST_RESULTS.md) |
| Last test run | 87bc13c. Gate 483 passed, 0 failed. CPU 668 passed, 1 flaky, 20 skipped. GPU 567 passed, 0 failed, 4 skipped. Details: [regression report](implementation/final-release/FINAL_REGRESSION_REPORT.md) |
| Not verified | Real phones and Safari on an iPhone. GPU layer in Firefox. L-6 on Linux. L-7 was never reproduced |
| Decisions not to reopen | Design is approved: refine, do not redesign. No React or Next.js. No reservation platform or chatbot without a written scope. Photos 16 and 17 stay private until captions and written consent exist. L-2 stays as it is |
| Traps | Needs the owner's yes: opening the pull request, merging (a merge deploys), force pushes. `release-status.json` is edited by a person only. Trello: never bulk-close. Tests rewrite tracked files under `docs/implementation/**/evidence/`: restore them, never `git add -A`. The harness pages need `CSIM_HARNESS=1 npm run build`. Several 3D pages at once can crash the browser for lack of memory |
| How to run | `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run test:gate`. GPU layer: `PW_PORT=4671 PRERENDER_PORT=4676 npm run test:gpu`, alone, about 30 min, on a PC with a real graphics card |

Clean-up left: the remote branch `tmp/firefox-check` (never merge it) can be deleted.
