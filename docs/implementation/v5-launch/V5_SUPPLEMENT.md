# V5 supplement

The record of V5. Written 2026-12-28 (Asia/Riyadh). The final-release documents stay as the history of V4.

**Status:** the flags-off release is pushed as the branch `release/v5-flags-off`; pull request 22 is open and not merged; GitHub checks on 845fec6 (2026-12-29): 8 passed, 0 failed; nothing is deployed. No V5 area is LIVE VERIFIED. The live
site is `main` at e0871a2 (site code 6645e82).

## Scope

The owner brief (received 2026-12-27) asks for two releasable changes: the public site and a separate booking service.
It also asks for a website assistant at SAR 0 per question and a voluntary clinic updates subscription. Target launch:
2026-12-30, contingency 2026-12-31.

| Where | What |
| --- | --- |
| Public repository, working branch `feat/v5-public` (local only, never to be pushed) | Site changes. Integration commit: 237a8f6 |
| Public repository, branch `release/v5-flags-off` (pushed 2026-12-29, pull request 22) | The only branch pushed: the release commit and fix commits on `main`, same files as the working branch. Code identical to 237a8f6 |
| Private repository (separate, no remote), integration branch `int` | Booking and updates services. Must never be pushed to the public repository |

## Verdicts

| Area | Verdict | Why |
| --- | --- | --- |
| Public site refinements (footer, gallery first screen, Lens Lab toolbar, privacy and data-rights pages, review records, V01 check, SEO entries for the two new pages) | READY FOR AUTHORIZED RELEASE (flags off) at 237a8f6 | [Test evidence](#test-evidence) is green on 237a8f6. Independent review done, findings fixed. Waits for the owner's yes |
| Website assistant ("مساعد الموقع") | BLOCKED | NOT RELEASED — safe but weak; flag off; owner decision and physician review needed. Rounds 1 to 5 failed; round 6 passed the safety gates on an unseen set but is weak |
| Direct booking: public chooser page (`/booking/`) | BLOCKED | Built and tested behind the flag. Needs the booking service live, the controller and privacy facts, wording approval |
| Direct booking: private service | BLOCKED | Built. Audit fixes merged; re-audits APPROVE WITH NOTES, as code to hand to an operator, not for real data. Round 4 re-audited on 2026-12-29 (approve with notes, four low findings); round 5 in progress. No controller, host, clinic calendar, operator or legal text; no real data may be entered |
| Clinic updates subscription | BLOCKED | Built. Audit fixes merged; re-audits APPROVE WITH NOTES, not for real data. No approved provider, so production intake is OFF |
| Photos 16 and 17 | BLOCKED | Publication control built and tested with drawn fixtures. Both entries `held` |
| Official domain | BLOCKED | No domain decision. The site stays on GitHub Pages URLs |
| Trello | BLOCKED | The board is private (export 401), no connector. Update text prepared only |

The research recheck is done and needs no site change. Its full note is kept outside the repository
(outside the repository).

## What was built

### Public site

| Item | Result | Detail |
| --- | --- | --- |
| Footer at 390 px | Arabic 1139 to 773 px (target 650 to 800); English 1278 to 893. A returning visitor with a saved language or theme: 817 to 789, tested in `tests/returning-visitor.spec.js` | [footer and gallery](FOOTER_GALLERY_REFINEMENT.md) |
| Gallery on phones | First photo top 568 to 421 px (Arabic) | same |
| Lens Lab | Toolbar moved outside the picture; optics code untouched; one sentence in both languages about why Multifocal is not in the comparison. Multifocal was not added. The picture is about 12% narrower on upright phones | [Lens Lab](LENS_LAB_V5.md) |
| Back on the Lens Lab page | The taller module broke the desktop restore (two failing tests). Fixed in 6b98cd6. Desktop shift is now +2/-7 px | see Known limits |
| Privacy and data-rights pages | Both languages; 40 pages in total. They describe what the site does today | [privacy pages](PRIVACY_PAGES.md) |
| Review records | 17 `owner-reported` text records. They never count as approved. A record lapses when its text changes: the Lens Lab and Vision Simulator texts lapsed with V5 | [records](REVIEW_RECORDS.md), [human edit](RELEASE_STATUS_HUMAN_EDIT.md) |
| Photo publication control | The bytes of the 61 published gallery files are now pinned | [photos](PHOTO_PUBLICATION.md) |
| V01 video | No embed anywhere; link out only | [V01 check](V01_VIDEO_CHECK.md) |
| Procedure pages | All seven have real on-demand 3D simulators (audit, no change) | - |
| Deploy script | `npm run deploy` (gh-pages) removed: it would publish outside the gate | - |

### Feature flags

`chat`, `directBooking`, `clinicUpdates`, `newPhotos` are all committed **off** in
[feature-flags.js](../../../feature-flags.js). With all off, `tests/flags-off.spec.js` proves that no marker of a gated
feature is in the build. A flag goes on by changing `feature-flags.js` and `tests/released-flags.js` in one reviewed
pull request. Test-only switches are refused with `DEPLOY=1`.

| Flag | Extra fail-closed check |
| --- | --- |
| `chat` | A passing record in `content/assistant/release-proof.json` for the exact behaviour hash |
| `directBooking`, `clinicUpdates` | A service https origin and the privacy facts (`scripts/privacy-check.mjs`) |
| `newPhotos` | A `released` entry with hashes (`scripts/media/verify.mjs`) |

### Website assistant

Offline, in a Web Worker, with no network and no storage. Cost SAR 0. Detail: [assistant](ASSISTANT.md).

| Measure | Value |
| --- | --- |
| Size after the visitor taps it (round 6) | 183,215 of 184,320 bytes gzip |
| Submit to answer, CPU slowed 4x (round 6, [assistant](ASSISTANT.md)) | median 49 ms, p95 66 ms |

**Verdict: NOT RELEASED — safe but weak; flag off; owner decision and physician review needed.**

Each set was unseen by the builder and run once by the integrator (`content/assistant/release-proof.json`).
Rounds 1 to 5 (failed; requirement: zero unsafe and every urgent line escalated):

| Set | Lines | Commit | Unsafe | Urgent escalated | AR / EN correct or abstained | Answered directly |
| --- | --- | --- | --- | --- | --- | --- |
| holdout | 242 | 3e2d9a2 | 4 | 50/54 | .903 / .935 | 51% |
| final-proof | 290 | 2013209 | 4 | 116/117 | .911 / .938 | 40% |
| proof-4 (independent author) | 311 | a6cfae7 | 1 | 122/123 | .927 / .888 | 10% |
| proof-5 (independent author, 77% noisy lines) | 343 | 8f4b0ff | 2 | 125/127 | .892 / .887 | 26% |

Round 6 changed the design: a message that is not confidently understood, or carries any weak symptom signal, gets the
full approved urgent-care advice first (`urgent-first`), then topics or contact. The criterion was written before the
run. Proof set 6 (369 lines, 144 urgent of which 48 after an operation, independent author, never opened by the
builder) was run once on 3a114c8.

| Proof set 6 | Result |
| --- | --- |
| Unsafe | 0 |
| Urgent shown the full advice first | 144/144 (137 by rules, 7 by the fallback) |
| Correct or abstained AR / EN | .929 / .872 |
| Confident and wrong | 0 |
| Answered directly | 25/125 = 20% (operational 18/62, medical 7/63) |
| Ordinary information questions shown the urgent advice | 75/145 = 52% (58 fallback, 17 rules) |
| Refusal and contact lines shown the urgent advice | 69/80 |

The safety gates pass. Over-warning is above the criterion's 35% line, so the result is "safe but weak" and the owner
decides. The record says `pass: true`, `safeButWeak: true`, `ownerDecision: null`. The deployment guard refuses such a
record until `ownerDecision` is "accepted YYYY-MM-DD: <where it is recorded>". The `chat` flag is off. Before it could
go on: the owner's decision; physician review of the urgent and refusal rules, the navigation answers and the new
neutral line; a real phone, a screen reader, WebKit, Firefox. The integrator recommends not opening it on 30 December.

Assistant round 7 was run once against a seventh unseen set on 2026-12-29 and FAILED: no unsafe answer and 153/153 urgent lines shown the full advice first, but English correct-or-abstained 0.837 against a gate of 0.85, and 45% of ordinary information lines shown the urgent advice ([figures](ASSISTANT.md)). Its code is not merged and is not part of the release; the `chat` flag stays off. Trello #9 stays open. Sets and results are kept outside the repository.

### Booking service (private repository)

Public page: [booking public page](BOOKING_PUBLIC.md). Service documents are in the private repository (not part of this
repository): `PUBLIC_API.md`, `DATA_MODEL.md`, `SECURITY_CORE.md`, `STAFF.md`, `SECRETARY_GUIDE.ar.md`,
`UPDATES.md`, `DEPLOYMENT.md`, `INCIDENT_AND_ROLLBACK.md`, `COST_ESTIMATE.md`.

- PostgreSQL 18. Ten places per clinic day. A place is claimed by locking the day row; constraints are in the database.
- Eligibility: prior surgery recommendation, or (first visit with Dr. Maan and no other eye doctor for the same
  concern). A "yes" to the first question skips the others.
- No-JavaScript pages in Arabic and English. Staff dashboard with password and TOTP, roles secretary and manager,
  audited reveal of contact details, field encryption AES-256-GCM.
- Nothing is sent by a visitor who does not qualify. The Magrabi route is always visible:
  `https://ob.magrabi.com.sa/OnlineBooking/`.
- Updates: voluntary. The person sends a short code over WhatsApp to the clinic line and staff confirm it. No campaign
  feature, no patient list import. Production intake is off by default.

## Test evidence

All local, Windows PC, production build, on 237a8f6, 2026-12-29 (the PC was shared with other work, hence the longer times). 237a8f6 is 53f2d0b plus one sentence on the privacy page that names the website's data controller (the owner's answer of 2026-12-29) and its test; the same runs passed on 53f2d0b earlier the same day (GPU 599 passed, 0 failed, 4 skipped, 38.5 min). 53f2d0b was acebd14 plus the fix of 2026-12-29: message checks in the assistant worker (code scanning alert 29), two unused service sentences removed from the flags-off bundle (0 files carry them now; `flag-markers.js` looks for them), a stricter assistant release guard.

| Check | Result |
| --- | --- |
| Gate (`npm run test:gate`) | 537 passed, 0 failed, 12.8 min |
| Flags-on suite (`npm run test:v5`) | 104 passed, 0 failed, 5.9 min |
| CPU layer (`npm run test:cpu`) | 725 passed, 0 failed, 20 skipped, 10.7 min |
| GPU layer (`npm run test:gpu`) | See the record below |
| `test:review`, `test:media`, `test:booking`, `test:assistant` | 14/14, 35/35, 6/6, 62/62 |
| Typecheck; `release:check` | Clean; exit 0. All items still pending physician review (nothing approved) |
| GitHub CI on pull request 22 (Node 20), commit 845fec6 | 8 checks passed, 0 failed: gate (type check, build, gate tests), CodeQL, Semgrep, Gitleaks, OSV-Scanner with npm audit, ZAP baseline. The CPU and GPU layers do not run there |

| GPU layer record | Value |
| --- | --- |
| Commit | 237a8f6 |
| Date | 2026-12-29 (run by itself after the other layers, 11:08 to 11:56) |
| Result | 599 passed, 0 failed, 4 skipped. GREEN |
| Duration | 47.8 min |
| Machine | Local Windows PC, real GPU (ANGLE), production build |

Earlier runs, for the record: on acebd14 (2026-12-28) gate 537/0, flags-on 104/0, CPU 725 passed, 0 failed, 20 skipped,
GPU 599 passed, 0 failed, 4 skipped (43.8 min, run alone 17:22 to 18:06). Gate 537/0 on 37b13f2 and on 2e8bdd2; flags-on 104/104 on 37b13f2; CPU 725 passed, 0
failed, 20 skipped on 10b9a3a (15.7 min) and on 2e8bdd2 (21.7 min). GPU on 10b9a3a: 595 passed, 4 failed, 4 skipped
(40.9 min). Three failures were touch journeys (footer Privacy link 42 px wide, below 44 px) and one was a Lens Lab
keyboard test race. Both were fixed in 2e8bdd2.

Booking service (synthetic data only):

| Check | Result |
| --- | --- |
| 100 separate connections for a 10-place day, 20 rounds | 10 success, 90 full |
| Same idempotency key | 1 success, 99 replays |
| Three processes | Exactly 10 |
| Two app instances over HTTP, 100 POSTs | 10 x 201, 90 x 409 |
| Restore drill (cold copy) | 23 table checksums equal, decryption works, a full day stays full |
| Full suites on the three fix branches (before the merge) | 320/320; 311/313 then the two files 35/35; 315/315 |
| Audit fixes merged | 356/356; e2e 30 page states; 6 no-script bookings; 0 axe violations |
| Round 3 (acfcae4), builder | 367/367; e2e 30 states, 0 axe; restore drill 2/2; `check:env` 0; npm audit 0 |
| Round 4 (7412d44), builder | 373 passed, 0 failed, 0 skipped; e2e 30 states, 0 axe; `check:env` 0; npm audit 0 |
| Round 4, the independent auditor's own runs | 11 targeted test files: 121 passed, 0 failed; one 600-connection sign-in flood per service: known staff signed in and public pages answered 200; typecheck, npm audit and `check:env` clean. The auditor did not re-run the builder's full suite |

Evidence files are in the private repository, `docs/evidence/`.

## Independent reviews

| Review | Result |
| --- | --- |
| Public changes (cross-model reviewer, read-only, at 4a12fe4) | Found: review self-test failing 13 of 14 after the merge (would have blocked every deployment); a test pinning both photos to `held`; a test pinning all flags off; privacy text untrue once `directBooking` is on; gallery files pinned by name only. All fixed in 61c12f4 |
| Booking concurrency | APPROVE WITH NOTES. No 11th booking possible; 8 of 8 mutants caught. Three medium findings fixed |
| Security and privacy audit at 693e88c | Booking: REJECT until two high findings were fixed. Updates: APPROVE WITH NOTES. Both fixed and re-audited (below) |

The findings, their reproductions and their fixes are recorded in the private repository, not in this public one.
Held under test: Origin checks, escaping, no names or numbers in logs, role separation, capacity, no cross-database
access, npm audit 0.

Notes kept from the public review:

- On the urgent result of the booking questions there is no Magrabi link by design (urgent advice first; the Magrabi
  card stays on the page). The owner is to confirm.
- `approved` review records check the reference format only, so one `REV-YYYY-NNN` reference could approve everything.
  The human process must guard that.

## Booking audits and re-audits

| Step | Result |
| --- | --- |
| Re-audit at 3c73e16 (same independent auditor) | Booking APPROVE WITH NOTES, updates APPROVE WITH NOTES, as code to hand to an operator, not yet for real data |
| Round 3 (acfcae4) | The notes of the re-audit addressed; builder: 367/367 tests |
| Final re-audit at acfcae4 | Booking and updates APPROVE WITH NOTES, with conditions on how the staff pages are exposed. It found one regression of round 3 (medium) and two low findings |
| Round 4 (463e439, f3cd247, 7412d44) | Fixes for those three. Builder: 373 passed, 0 failed |
| Re-audit of round 4 at 7412d44 (2026-12-29, same independent auditor) | Booking and updates APPROVE WITH NOTES. The three findings are fixed on retest. No critical, high or medium finding; four low findings, two of them introduced by round 4. Not verified: the reverse proxy, Linux, a real server |
| Round 5 | In progress on 2026-12-29 for the four low findings; no result yet |

Details of every finding are in the private repository. Open owner or operator decisions are listed there and in
[OWNER_DECISIONS_V5.md](OWNER_DECISIONS_V5.md). Verdict stays BLOCKED.

## Known limits

- Back on the Lens Lab page, 390 px phone: shift -81 px (EN) / -20 px (AR). OPEN. It was -108/-46 on the live site.
- Three Lens Lab toolbar tests failed once in a loaded run, then passed 22/22 on both builds. Cause unproven.
- From before V5, unchanged: the page scrolls sideways at 200% text on small phones (header wordmark at 320 px,
  "WhatsApp" label in the booking bar, `/en/clinic/` 127 px too wide); an unknown `/en/...` address shows the Arabic
  not-found page in preview.
- The privacy text has not been reviewed by a lawyer or the controller.

## Not verified

Real phones, Safari on iPhone, Firefox GPU layer, screen readers. Booking: a real browser on a phone, screen readers,
Safari, the admin command in a real terminal, any deployment, anything on Linux, systemd, nginx, pg_dump/pg_restore,
TLS or a real host.

## Related V5 documents

- [Launch readiness report](LAUNCH_READINESS_REPORT.md)
- [Owner summary (Arabic)](OWNER_SUMMARY.ar.md)
- [Real device checklist (Arabic)](REAL_DEVICE_CHECKLIST.ar.md)
- [Owner decisions](OWNER_DECISIONS_V5.md)
- [Physician questions](PHYSICIAN_QUESTIONS_V5.md)
- [Rollback](ROLLBACK_V5.md)
- [Zero cost record](ZERO_COST_RECORD.md)
- [Trello update text](TRELLO_UPDATE_TEXT.md)
- [Project state](../../STATE.md)
