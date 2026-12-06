# 00 — Master execution plan (Premium Medical Experience v3)

Brief: owner, 2026-12-06. Branch: `feat/premium-medical-experience-v3`. Standing rules: `docs/project/OWNER_REQUIREMENTS.md`.

| Wave | Work | Team (model) | Where | Depends on | Done when |
|---|---|---|---|---|---|
| 0 | Baseline, Trello matrix, agents, project memory | orchestrator | `01`, `03`, `docs/project/` | — | written (this pass) |
| 1 | Three concepts, choice, homepage band + gallery/research/video pages, global UX pass | frontend (Opus) | `wt/ui3` | 0 | rendered before/after, tests green, independent review |
| 2 | Photo inventory of all 59 files, 39 unnumbered reviewed, portrait shortlist, branding audit | asset (Sonnet) | private folder | 0 | every file has a status and a reason |
| 2b | New photos and portrait into the gallery pipeline | orchestrator / implementer (Sonnet) | v3 branch | 1, 2 | derivatives built, privacy guard green |
| 3 | Six missing papers, journal metadata, video check | research (Sonnet); new matches checked by Opus | private folder → registry | 0 | each record CONFIRMED / PROBABLE / NOT FOUND with evidence |
| 4 | Lens Lab v3 | 3D (Opus) | `wt/lens3` | 0 | realism, motion, UX, optics unchanged, tests green, independent review |
| 5 | Surgical models, instruments, inspector, animation | 3D (Opus) | `wt/surg3` | 0 | every technique uplifted, inspector works, tests green, review |
| 6 | Merge the team branches; global consistency | orchestrator, creative review (Opus) | v3 branch | 1–5 | one branch builds |
| 7 | Security scans, performance | security (Opus), implementer (Sonnet) | v3 branch | 6 | findings fixed or recorded |
| 8 | Full regression (GPU + CPU), Android Emulator, iPhone where possible | test (Sonnet) | v3 branch | 7 | counts recorded |
| 9 | Trello evidence and states | orchestrator | Trello | 8 | read back |
| 10 | Independent acceptance and Phase 3 verdict | acceptance (Opus); cross-check (Sonnet) | `37`–`40` | 9 | verdict issued |

Waves 1–5 run in parallel because they touch separate folders. Shared files (`src/style.css`, prerender routes) belong to the frontend team only; the 3D teams keep their CSS inside their own modules.

Merge, push and deploy wait for the owner's instruction.
