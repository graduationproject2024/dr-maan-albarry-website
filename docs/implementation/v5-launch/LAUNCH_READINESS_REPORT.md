# V5 launch readiness report

Date: 2026-12-28 (Asia/Riyadh). Target: 2026-12-30. Contingency: 2026-12-31. Details and test counts:
[V5 supplement](V5_SUPPLEMENT.md).

## Summary

- One area can be released on the date: the public site with all flags off. It is READY FOR AUTHORIZED RELEASE at
  commit 237a8f6. It waits for the owner's explicit yes.
- The website assistant is BLOCKED: NOT RELEASED — safe but weak; flag off; owner decision and physician review needed. Booking, clinic updates,
  photos 16/17, the domain and Trello are BLOCKED.
- The flags-off release is pushed as the branch `release/v5-flags-off`; pull request 22 is open and not merged; GitHub checks on 845fec6 (2026-12-29): 8 passed, 0 failed; nothing is deployed. No V5 area is LIVE VERIFIED.
- Not verified: real phones, Safari on iPhone, Firefox GPU layer, screen readers. GitHub CI on Node 20 passed on pull request 22 (gate only).

## Test record on 237a8f6

237a8f6 is 53f2d0b (fully tested green earlier on 2026-12-29: GPU 599 passed, 0 failed, 4 skipped, 38.5 min) plus one
sentence on the privacy page that names the website's data controller (the owner's answer of 2026-12-29) and its test.
53f2d0b was acebd14 (fully tested green on 2026-12-28) plus the fix of 2026-12-29: message checks in the assistant
worker (code scanning alert 29), two unused service sentences removed from the flags-off bundle, a stricter assistant
release guard. Every run below was repeated on 237a8f6 on 2026-12-29; the PC was shared with other work.

Local Windows PC, production build, 2026-12-29.

| Check | Result |
| --- | --- |
| Gate (`npm run test:gate`) | 537 passed, 0 failed (12.8 min) |
| Flags-on suite (`npm run test:v5`) | 104 passed, 0 failed (5.9 min) |
| CPU layer (`npm run test:cpu`) | 725 passed, 0 failed, 20 skipped (10.7 min) |

| GPU layer record | Value |
| --- | --- |
| Commit | 237a8f6 |
| Date | 2026-12-29 (run by itself after the other layers, 11:08 to 11:56) |
| Result | 599 passed, 0 failed, 4 skipped. GREEN |
| Duration | 47.8 min |
| Machine | Local Windows PC, real GPU (ANGLE), production build |

A later commit that changes only files under `docs/` does not change the built site. A commit that changes code needs
the runs again.

## Per area

| Area | Verdict | Evidence | Blocker |
| --- | --- | --- | --- |
| Public site, all flags off | READY FOR AUTHORIZED RELEASE at 237a8f6 | [Test record](#test-record-on-237a8f6); independent review, findings fixed in 61c12f4 | Owner's explicit yes |
| Website assistant | BLOCKED | NOT RELEASED — flag off. Rounds 1 to 5 failed; round 6 passed the safety gates on an unseen set ([figures](V5_SUPPLEMENT.md#website-assistant)). Round 7 (usefulness, same safety rules) FAILED on a seventh unseen set on 2026-12-29: safety held, English understanding fell below the gate ([figures](ASSISTANT.md)); its code is not merged | Owner's written decision, physician review, real phone, screen reader, WebKit, Firefox |
| Booking: public chooser page | BLOCKED | Built and tested behind the flag ([page](BOOKING_PUBLIC.md)) | Service live, controller and privacy facts, wording approval |
| Booking: private service | BLOCKED | Audit fixes merged; re-audits at acfcae4 and, for round 4, at 7412d44 (2026-12-29): APPROVE WITH NOTES; four low findings open, round 5 in progress, with conditions ([steps](V5_SUPPLEMENT.md#booking-audits-and-re-audits)). As code to hand to an operator, not for real data. Round 4 and its re-audit are in progress on 2026-12-29 | No controller, host, clinic calendar, operator or legal text; no real data may be entered |
| Clinic updates subscription | BLOCKED | Audit fixes merged; re-audits at acfcae4 and, for round 4, at 7412d44 (2026-12-29): APPROVE WITH NOTES; four low findings open, round 5 in progress, same condition; not for real data | No approved provider or controller; intake OFF |
| Photos 16 and 17 | BLOCKED | Control tested with drawn fixtures ([how](PHOTO_PUBLICATION.md)) | Both `held`. Sources are not on this PC; the staged derivatives show identifiable people; no consent or clearance seen |
| Official domain | BLOCKED | - | No domain decision |
| Trello | BLOCKED | Export returns 401, no connector | Access. Only [update text](TRELLO_UPDATE_TEXT.md) is prepared |

About consent for photos: the owner reported on 2026-12-27 that written paper permission was received from the
patients whose images are involved. No consent or facility clearance was seen for these two files.

## Schedule and slippage

| Date | Brief plan | State |
| --- | --- | --- |
| 27 Dec | Baseline, photos, register, first chat and booking flows | Work started. Photo sources are not on this PC |
| 28 Dec (today) | Finish UI, classifier, booking, service package, review | Public UI built and reviewed. Full runs on 237a8f6 passed. Assistant: round 6 safe but weak; round 7 failed on its unseen set on 29 Dec. Booking and updates re-audited; round 4 re-audited on 29 Dec (approve with notes); round 5 for four low findings in progress. Privacy page names the website's controller (owner's answer of 29 Dec) |
| 29 Dec | Freeze, full runs, rehearsal, real devices | At the time of writing: full runs done early (28 Dec). No rehearsal recorded. Real devices not tested |
| 30 Dec | Release after authorization, live checks | Only the flags-off public site is a candidate |
| 31 Dec | Contingency | Booking stays off if a fact is still missing |

Time lost, stated as it happened:

- An overnight sleep of the build PC cost about 13 hours on 27 to 28 December.
- A usage limit stopped five builders for a period on 28 December.
- The assistant failed five rounds. The sixth is safe but weak.

No rehearsal of a full clinic day with staff is recorded.

## What can be released on the date, flags off

Footer, gallery first screen, Lens Lab toolbar, privacy and data-rights pages, review records, V01 check, and SEO
entries for the two new pages. With all flags off, `tests/flags-off.spec.js` proves that no marker of a gated feature
is in the build. Booking stays on Magrabi and the clinic line.

Conditions: the owner's explicit yes. The CPU and GPU runs on 237a8f6 passed; the pull request must quote the GPU record
above.
Also open for the owner to accept: the phone Back shift on the Lens Lab page, and the lapsed review records for the
Lens Lab and Vision Simulator texts (a lapse does not stop a release; it counts as not reviewed).

## What cannot be released, and why

| Item | Why |
| --- | --- |
| Assistant | Safe but weak: over-warns and answers few questions directly. No owner decision, no physician review. The deployment guard refuses it |
| Direct booking | No live service, no controller, no privacy facts, wording not approved |
| Clinic updates | No approved provider or controller |
| Photos 16 and 17 | No source files here, faces identifiable in the staged derivatives, no consent or clearance seen |
| Official domain | Not decided |

## Release steps that need the owner's explicit yes

The runs on the release commit are recorded in [Test record on 237a8f6](#test-record-on-237a8f6). If the code changes,
run them again and record the result (commit, date, passed/failed/skipped, duration). Push and pull request wait for
the owner's explicit yes; the merge waits for a separate explicit yes.

| # | Step | Note |
| --- | --- | --- |
| 1 | DONE 2026-12-29 on the owner's yes: the branch `release/v5-flags-off` is on GitHub (its code is the tested 237a8f6) | Only this branch. The working branches stay local (their history holds text that must not be public). The private booking repository is never pushed here |
| 2 | DONE 2026-12-29: pull request 22 is open | GitHub checks on 845fec6: 8 passed, 0 failed (gate on Node 20, CodeQL, Semgrep, Gitleaks, OSV, ZAP) |
| 3 | Merge (NOT done; needs a separate explicit yes) | A merge is a deploy: `deploy.yml` runs the gate and publishes only if it passes |

Approval of content is not approval of a deployment. A person may also make the
[release-status.json edit](RELEASE_STATUS_HUMAN_EDIT.md).

## Checks to repeat on the live site after a release

- Every sitemap route (40 pages) at phone and desktop sizes: status 200, main heading, no console errors, no new
  side scroll.
- Metadata, canonical, hreflang and sitemap entries for `/privacy/` and `/data-rights/` in both languages.
- Gallery image count and first screen. No `photo-16` or `photo-17` file or reference; no originals or secrets.
- V01 at home and in the videos page, both languages; warning before the link; no embed.
- Footer height and the page-links disclosure; contact and Magrabi links; no identifiers in URLs.
- Lens Lab toolbar, and Back from the Lens Lab page.
- No page, button or text of chat, direct booking or clinic updates.
- The [real device checklist](REAL_DEVICE_CHECKLIST.ar.md).

Rollback: [ROLLBACK_V5.md](ROLLBACK_V5.md).
