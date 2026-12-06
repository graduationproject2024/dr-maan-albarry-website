# Trello closure evidence (2026-11-25)

Owner authorization: brief of 2026-11-24 §2 (close a card only after its work is genuinely done and verified).
Each closed card got a "STATUS: DONE — VERIFIED" comment first, then `mark_done`, then a read-back (`complete: true` confirmed).

| Card | Closed as | Basis |
|---|---|---|
| #31 Bug register — Phase 2 devices | DONE — VERIFIED | 8 fixes live since PR #3; 0 open; full GPU suite 914/914 at `90dcb94` |
| #19 Clinical & visual reconstruction | DONE — VERIFIED (engineering) | live; full suite green; clinical review stays on #22 (comment says so) |
| #21 Premium experience reconstruction | DONE — VERIFIED (engineering) | live; owner approved design; clinical review stays on #22 |
| #18 Premium original redesign (reopened) | DONE — VERIFIED | owner approved the current design 2026-11-09, restated 2026-11-24 |
| #1 update UI/UX | DONE — SUPERSEDED | replaced by #18 / #25 |

Other updates (not closed):
- Titles corrected (stale "NOT live"): #30, #31, #32.
- #30 checklist: only "Push, PR, merge and deploy" ticked (PR #3 merged, deployed). Real-device QA and Dr. Maan's review of the 9 models stay unticked.
- Correction comments 2026-11-24: #19, #21, #28, #30, #31, #32.

Kept open, with reason (snapshot of 2026-11-25; #28 was closed on 2026-12-03 below, and the current state of every card is in the 2026-12-06 read-back in 22):
| Card | Why open |
|---|---|
| #2 security | scanners run and findings fixed (15_SECURITY_RESULTS.md); response headers need a host that can set them (#3) |
| #3 domain/server | purchase — owner |
| #4 update pics, #5 real data | device and gallery photos, claim evidence — owner / Dr. Maan |
| #7 automation, #8 reservation system, #9 bot | scope undefined (empty cards) — owner to define or cancel |
| #10 procedure animations | camera/Light Journey/Lens Lab/ICL work merged on the closure branch, not yet live |
| #13 D-1…D-14, #22 physician review | external (clinic / Dr. Maan) |
| #28 CI gate | GitHub full regression still fails on GPU-less runners (19_FULL_REGRESSION_RESULTS.md) |
| #29 real devices, #30 | physical-phone / real-device check of the new build not done |
| #32 clinical profile | photos, claim evidence, physician review |

## Pre-Phase-3 closure (2026-12-03)

| Card | Closed as | Basis |
|---|---|---|
| #28 CI quality gate | DONE — VERIFIED | Gated deploy run 46173704851 (e87ca05): the verify job passed before publish. Full regression run 46421581992 (main e87ca05): success, 562 passed, 0 failed. The GPU layer is local by owner decision of 2026-11-25. |

Sequence: comment `STATUS: DONE — VERIFIED` (id 6b116d823c67ed4436fe8400), then `mark_done`, then read-back.

## Pre-Phase-3 closure (2026-12-06)

No card closed. Each card below got a dated evidence comment saying what was done on the branch, the evidence document and what is still open. No photos, captions, patient details or local paths were posted.

| Card | Comment says | Why it stays open (for #27: why it stays complete) |
|---|---|---|
| #26 Lens Lab (REOPENED) | scene rebuilt, PF-01, CL-15; 33, 18, 19 | owner realism acceptance, W-1…W-6, real phone, deploy |
| #10 procedure animations (REOPENED) | cameras v3 64/64; 34, 18, 19 | CAM-1…CAM-4, owner composition acceptance, deploy |
| #29 real-device check | emulator both profiles 26/26 + 37/37; CL-15 | physical phone; iPhone after deploy |
| #30 Phase 2 | emulator re-run on this build | physical phone, physician review |
| #4 update pics | 20 accounted for, 18 published, 2 private | photo wording, unnumbered photos, device photos |
| #5 real data | research 13 / 2 / 4; videos 5 / 5 | R-items, V02 / V04 claims, About-page papers |
| #2 security | npm audit 0, CSP, CL-16, Opus audit | GitHub scanners after push; headers (#3) |
| #32 clinical profile | new sections; About vs Research finding | photos, claims, physician review, deploy |
| #22 physician review | W-1…W-6, CAM-1…CAM-4 added | Dr. Maan |
| #27 stability (FS-10) | subpath test result of 19 run 3 | not reopened: #27 keeps its complete flag (its fixes are live); FS-10 is a test-only P3 tracked in 05 |

Complete-flag history (card activity, read 2026-12-06): #10 was marked complete on 2026-11-28 with a "STATUS: DONE — VERIFIED" comment (PR #6 live); #26 on 2026-11-21 with a "CLOSING AS DONE (VERIFIED, engineering)" comment. The owner reopened both on 2026-11-30. They still carry the flag; the Trello tool in this session has no action to clear it, so the titles say "REOPENED 2026-11-30 … NOT live". Read-back: 22.
