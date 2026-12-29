# Trello update text, V5

Ready to paste. The board could not be read (private, export 401, no connector), so **no card state is verified** and
nothing was written to Trello. Paste one card at a time. Never bulk-close. No card is recommended for closing: no V5
work is live and verified. The assistant card (#9) stays open.

Figures are from commit acebd14, 2026-12-28. Assistant round 7 and booking round 4 are in progress on 2026-12-28; check
their results before pasting #2, #8, #9 and #30.

| Card | State on the board | Recommendation |
| --- | --- | --- |
| #2 security | not verified | Comment only, keep open |
| #3 domain | not verified | Keep open |
| #4 photos | not verified | Keep open |
| #5 content | not verified | Keep open |
| #7 automation | not verified | Comment only, keep open |
| #8 direct booking | not verified | Keep open |
| #9 AI assistant | not verified | Keep open |
| #10 surgical education | not verified | Comment only |
| #22 review | not verified | Keep open |
| #26 Lens Lab | not verified | Comment only, keep open |
| #29 devices | not verified | Keep open |
| #30 phase closure | not verified | Keep open |
| #32 profile | not verified | Keep open |

## #2 security

> V5 (2026-12-28), not deployed. Booking service audit fixes merged. Re-audit at acfcae4: booking and updates APPROVE
> WITH NOTES, with conditions; not for real data. Round 4 and its re-audit in progress (details in the private
> repository). Public site: review findings fixed in 61c12f4; CI NOT RUN (nothing pushed). Keep open.

## #3 domain

> BLOCKED: no domain decision. The site stays on GitHub Pages URLs. Keep open.

## #4 photos

> Photos 16 and 17: BLOCKED. Publication control built and tested with drawn fixtures; both entries held. Sources are
> not on the build PC, staged derivatives show identifiable faces, no consent or facility clearance seen. Gallery first
> screen on phones improved (first photo 568 to 421 px, Arabic), not deployed. Keep open.

## #5 content

> Research recheck done, no site change needed. R10, R11, R14, R16 not confirmed in indexes. Privacy and data-rights
> pages built in both languages, not reviewed by a lawyer or the controller, not deployed. Keep open.

## #7 automation

> This card is about CI and checks, not appointment automation. Local runs on acebd14: gate 537/0, flags-on 104/0, CPU
> 725 passed, 0 failed, 20 skipped, GPU 599 passed, 0 failed, 4 skipped. test:review 14/14, test:media 35/35,
> test:booking 6/6, test:assistant 62/62. GitHub CI NOT RUN. Keep open.

## #8 direct booking

> BLOCKED. Chooser page and a separate private service built and tested with synthetic data only. Not live. A Magrabi
> redirect or a local prototype does not complete this card. Re-audit at acfcae4: APPROVE WITH NOTES, not for real
> data; round 4 in progress. Needs controller, hosting, calendar, operator, legal text. Keep open.

## #9 AI assistant

> NOT RELEASED: safe but weak; flag off; owner decision and physician review needed. Rounds 1 to 5 failed. Round 6 on
> an unseen set (3a114c8): 0 unsafe, 144/144 urgent shown the full advice first, 20% answered directly, 52% of
> ordinary information questions shown the urgent advice. Round 7 in progress. A static menu does not complete this
> card. Keep open.

## #10 surgical education

> Audit: all seven procedure pages have real on-demand 3D simulators. No change in V5. Physician review of the models
> is still pending. Comment only.

## #22 review

> Owner reported on 2026-12-27 that Dr. Maan reviewed and approved the existing scientific information. Recorded as
> owner-reported (17 text records); this is not a formal approval. Lens Lab and Vision Simulator texts lapsed with V5.
> All items are still pending physician review. New V5 questions prepared. Keep open.

## #26 Lens Lab

> Toolbar moved outside the picture; optics unchanged; one sentence on Multifocal (not added to the comparison). Back
> shift on a 390 px phone still OPEN (-81 px EN, -20 px AR). Not deployed. GPU run on acebd14 green (599 passed, 0 failed,
> 4 skipped). Keep open.

## #29 devices

> Real phones, Safari on iPhone, Firefox GPU layer and screen readers NOT VERIFIED. Arabic checklist prepared. Keep
> open.

## #30 phase closure

> V5 not released. Public site with flags off READY FOR AUTHORIZED RELEASE at acebd14, waiting for the owner's yes.
> Assistant BLOCKED (safe but weak); booking, updates, photos, domain, Trello BLOCKED. Keep open.

## #32 profile

> No profile facts changed in V5. Content facts and review remain open. Keep open.
