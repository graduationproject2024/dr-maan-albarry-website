# 03 — Trello requirements matrix

Board: https://trello.com/b/8CkEGIqW/dr-maan-website. Read on 2026-12-06 with `list_by_board`, filter `all`: 32 cards, all in the list "software", none archived, no checklists. Card text was read in full. Comments and activity were read in the previous pass (`docs/implementation/phase-2-final-closure/21`, `22`).

The Trello flag "complete" does not mean accepted. Four reopened cards (#1, #10, #18, #26) still carry the flag from before they were reopened. The Trello tool in this session has no action to clear it.

Classes: **ENG** = engineering work remains (target zero) · **EXT** = blocked on someone outside engineering · **DONE** = done and verified · **FUT** = confirmed future scope.

| # | Card (short) | Flag | v3 work that addresses it | Class now |
|---|---|---|---|---|
| 1 | update UI/UX | complete | homepage and library redesign, global UX pass (`wt/ui3`); owner visual acceptance | ENG |
| 2 | security | open | v3 security scans and fixes (Wave 7) | ENG |
| 3 | buying domain and server | open | owner purchase decision (D-14) | EXT |
| 4 | update pics | open | full photo inventory, 39 unnumbered photos, portrait, logo cleanup | ENG |
| 5 | feeding website with real data | open | research metadata and missing links, video metadata | ENG + EXT (owner citations) |
| 6 | link with real links | complete | research and video links rechecked | DONE (recheck) |
| 7 | Make Automation | open | not specified by the owner | FUT (needs scope) |
| 8 | MAKE RESERVATION SYSTEM | open | Phase 3 scope | FUT |
| 9 | make bot in website | open | Phase 3 scope | FUT |
| 10 | procedure animations (reopened) | complete | surgical models, instruments, inspector, animation (`wt/surg3`) | ENG |
| 11 | Phase 0 data integrity | complete | none | DONE |
| 12 | Phase 1 booking and mobile | complete | booking journeys rechecked in full regression | DONE |
| 13 | doctor / clinic decisions D-1…D-14 | open | none (owner and clinic) | EXT |
| 14 | booking fixes | complete | none | DONE |
| 15 | mobile regression tests | complete | none | DONE |
| 16 | independent review (phase 0+1) | complete | none | DONE |
| 17 | phase 0+1 verification | complete | none | DONE |
| 18 | premium redesign (reopened) | complete | same as #1 | ENG |
| 19 | clinical and visual reconstruction | complete | physician review on #22 | EXT |
| 20 | bug register (17 defects) | complete | BUG-05 resolved earlier (05 of the closure docs) | DONE |
| 21 | premium experience tracker | complete | none | DONE |
| 22 | physician review | open | v3 clinical review package (doc 26) | EXT |
| 23 | bug register BUG-19…28 | complete | none | DONE |
| 24 | throttled LCP | complete | performance measured again (doc 30) | DONE (recheck) |
| 25 | premium UX refinement | complete | none beyond #1 | DONE |
| 26 | Lens Lab (reopened) | complete | Lens Lab v3 (`wt/lens3`) | ENG |
| 27 | stability fixes | complete | FS-10 test-only P3 tracked in the bug register | DONE |
| 28 | CI quality gate | complete | none | DONE |
| 29 | real-device check | open | Android Emulator and iPhone on the v3 build; physical phone | ENG + EXT |
| 30 | Phase 2 | open | physical-phone check | EXT |
| 31 | Phase 2 device bugs | complete | none | DONE |
| 32 | clinical profile expansion | open | photos, claim evidence, physician review | EXT |

**Engineering work open at the start of v3:** #1/#18, #2, #4, #5, #10, #26, #29 (7 requirements; #1 and #18 are one requirement).

The final state of every card, with evidence comments, will be in `34_TRELLO_CLOSURE_EVIDENCE.md` and `35_TRELLO_FINAL_READBACK.md`.
