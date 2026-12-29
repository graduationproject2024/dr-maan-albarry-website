# Project state

Updated: 2026-12-29. Site code live: 6645e82 (PR 20). `main` is at e0871a2. V5 flags-off release: pushed as the branch `release/v5-flags-off`; pull request 22 is open and not merged; GitHub checks on 845fec6 (2026-12-29): 8 passed, 0 failed; nothing is deployed

**Next action:** wait for the owner's yes to merge pull request 22 (branch `release/v5-flags-off`: the release commit and later commits; its code is the tested 237a8f6). Push ONLY that branch. The working branches (`feat/v5-public`, `feat/v5-a`, `docs/v5` and the others) stay local: their history holds text that must not be public. The merge needs a separate yes: it deploys. Assistant round 7 and booking round 4 are in progress (2026-12-29).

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

Full record: [V5 supplement](implementation/v5-launch/V5_SUPPLEMENT.md). Owner: [summary](implementation/v5-launch/OWNER_SUMMARY.ar.md) and [decisions](implementation/v5-launch/OWNER_DECISIONS_V5.md). Working branch `feat/v5-public` (local only), integration commit 237a8f6. Pushed: only `release/v5-flags-off` (pull request 22, open, not merged). Nothing is deployed. The table above records the live V4 state.

| Area | Verdict |
| --- | --- |
| Public site, all flags off | READY FOR AUTHORIZED RELEASE at 237a8f6 |
| Website assistant | BLOCKED. NOT RELEASED — round 6 safe but weak, round 7 failed its unseen set (2026-12-29); flag off |
| Direct booking, page and private service | BLOCKED |
| Clinic updates | BLOCKED |
| Photos 16 and 17 | BLOCKED |
| Official domain, Trello | BLOCKED |

Test record on 237a8f6 (2026-12-29, local Windows PC, production build; the PC was shared with other work, hence the longer times). 237a8f6 is 53f2d0b plus one sentence on the privacy page that names the website's data controller (the owner's answer of 2026-12-29), its test, and documents. The same runs passed on 53f2d0b earlier on 2026-12-29 (GPU 599 passed, 0 failed, 4 skipped, 38.5 min) and on acebd14 on 2026-12-28:

| Check | Result |
| --- | --- |
| Gate | 537 passed, 0 failed (12.8 min) |
| Flags-on suite | 104 passed, 0 failed (5.9 min) |
| CPU layer | 725 passed, 0 failed, 20 skipped (10.7 min) |
| GPU layer (real GPU via ANGLE, run by itself after the other layers, 11:08 to 11:56) | 599 passed, 0 failed, 4 skipped (47.8 min). GREEN |

Not verified: real phones, Safari on iPhone, Firefox GPU layer, screen readers. GitHub CI on Node 20 passed on pull request 22 (gate only; the CPU and GPU layers do not run there). Assistant round 7 was run once against a seventh unseen set on 2026-12-29 and FAILED: no unsafe answer and 153/153 urgent lines shown the full advice first, but English correct-or-abstained 0.837 against a gate of 0.85, and 45% of ordinary information lines shown the urgent advice ([figures](implementation/v5-launch/ASSISTANT.md)). Its code is not merged and is not part of the release; the `chat` flag stays off. Booking round 4 (fixes for the three findings of the final re-audit; details in the private repository) : builder at 7412d44: 373 passed, 0 failed, 0 skipped; e2e 30 states, 0 axe. Independent re-audit of round 4 on 2026-12-29: booking and updates APPROVE WITH NOTES, the three findings fixed on retest, no critical, high or medium finding, four low findings open (details in the private repository). Round 5 for those is in progress; no result yet.
