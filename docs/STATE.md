# Project state

Updated: 2026-12-29. Site code live: 6645e82 (PR 20). `main` is at e0871a2. V5 is built locally: nothing pushed, no pull request, nothing deployed

**Next action:** wait for the owner's yes to push and open a pull request for the flags-off release: push ONLY the branch `release/v5-flags-off` (one commit on `main`; its code is the tested acebd14). The working branches (`feat/v5-public`, `feat/v5-a`, `docs/v5` and the others) stay local: their history holds text that must not be public. The merge needs a separate yes: it deploys. Assistant round 7 and booking round 4 are in progress (2026-12-28).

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
| Decisions not to reopen | Design is approved: refine, do not redesign. No React or Next.js. The V5 brief (2026-12-27) is the written scope for a booking system and an assistant; both are built behind flags that are off. Photos 16 and 17 stay private (`held`): the publication control is built, but no consent or clearance for these files was seen. L-2 stays as it is |
| Traps | Needs the owner's yes: opening a pull request, merging (a merge deploys), force pushes. The yes for PR 16 to PR 21 is used up. `release-status.json` is edited by a person only. Trello: never bulk-close. Tests rewrite tracked files under `docs/implementation/**/evidence/`: restore them, never `git add -A`. Every V5 flag (`chat`, `directBooking`, `clinicUpdates`, `newPhotos`) is off; turning one on needs the owner's yes and its build checks. The harness pages need `CSIM_HARNESS=1 npm run build`. Several 3D pages at once can crash the browser for lack of memory. `cataract-camera.spec.js:48` needs 84 s of its 90 s on this PC even alone: it fails when the PC is busy |
| How to run | `npm ci`, `npx playwright install chromium`, `npm run build`, `npm run test:gate`. GPU layer: `PW_PORT=4671 PRERENDER_PORT=4676 npm run test:gpu`, alone, about 30 min, on a PC with a real graphics card |

Clean-up left: the remote branches `tmp/firefox-check` (never merge it) and `fix/open-notes` (merged) can be deleted.

## V5 (2026-12-28, not deployed)

Full record: [V5 supplement](implementation/v5-launch/V5_SUPPLEMENT.md). Owner: [summary](implementation/v5-launch/OWNER_SUMMARY.ar.md) and [decisions](implementation/v5-launch/OWNER_DECISIONS_V5.md). Branch `feat/v5-public` (local only), integration commit acebd14. Nothing is pushed, no pull request exists, nothing is deployed. The table above records the live V4 state.

| Area | Verdict |
| --- | --- |
| Public site, all flags off | READY FOR AUTHORIZED RELEASE at acebd14 |
| Website assistant | BLOCKED. NOT RELEASED — safe but weak; flag off; owner decision and physician review needed |
| Direct booking, page and private service | BLOCKED |
| Clinic updates | BLOCKED |
| Photos 16 and 17 | BLOCKED |
| Official domain, Trello | BLOCKED |

Test record on acebd14 (2026-12-28, local Windows PC, production build):

| Check | Result |
| --- | --- |
| Gate | 537 passed, 0 failed (8.9 min) |
| Flags-on suite | 104 passed, 0 failed (4.5 min) |
| CPU layer | 725 passed, 0 failed, 20 skipped (7.2 min) |
| GPU layer (real GPU via ANGLE, run alone 17:22 to 18:06) | 599 passed, 0 failed, 4 skipped (43.8 min). GREEN |

Not verified: real phones, Safari on iPhone, Firefox GPU layer, screen readers, GitHub CI on Node 20. Assistant round 7 is in progress on 2026-12-29. It has no result yet and is not part of commit acebd14. Booking round 4 (fixes for the three findings of the final re-audit; details in the private repository) is in progress on 2026-12-29: full suite, e2e and independent re-audit have no result yet.
