# 02 — AI Kitchen execution (v3)

Models used: Opus, Sonnet, Haiku only. Fable was never configured or invoked. Routing rules: `docs/project/AI_KITCHEN_ROUTING.md`.

Writers worked in separate worktrees under `C:\w\` (the Windows path limit breaks the agent's own worktree isolation) and never touched the same files. Every Opus build got an independent Sonnet review, and every Sonnet build got an Opus review.

## Agent log (from the session record)

| Started | Task | Agent | Model | Worktree / branch | Result |
|---|---|---|---|---|---|
| 2026-12-06 14:37 | Photo inventory and portrait shortlist | general-purpose | Sonnet | read-only, private folder | 59 files listed; private inventory and contact sheets (not in git) |
| 2026-12-06 14:37 | Research the six missing publications | general-purpose | Sonnet | read-only | R01, R02 found (second-checked by the orchestrator); R10, R11, R14, R16 left open (doc 13) |
| 2026-12-06 14:37 | Lens Lab V3 | medical-3d-specialist | Opus (high) | `C:\w\lens3`, `wt/lens3` | 7 commits; docs 16–19 |
| 2026-12-06 14:38 | Surgical simulators, instruments, inspector | medical-3d-specialist | Opus (high) | `C:\w\surg3`, `wt/surg3` | 8 commits; docs 20–26 |
| 2026-12-06 14:39 | Creative direction and library UI | frontend-specialist | Opus (high) | `C:\w\ui3`, `wt/ui3` | merged `4acb3d5`; docs 04–06, 10, 14, 15, 27, 28 |
| 2026-12-07 20:35 | Review of the UI v3 work | cross-model-reviewer | Sonnet | read-only | no blockers; should-fix items listed |
| 2026-12-07 20:44 | Fix the UI review findings | implementer | Sonnet | this branch | `ce8d9b5`; reviewed by Opus (orchestrator) |
| 2026-12-07 20:58 | Review of `wt/lens3` | cross-model-reviewer | Sonnet | read-only | see doc 37 |
| 2026-12-07 20:58 | Review of `wt/surg3` | cross-model-reviewer | Sonnet | read-only | see doc 37 |

The orchestrator (Opus) did the gallery and research data integration itself (`b13ced8`, `1443104`), the home height budget (`566dba8`), and the Opus review of `ce8d9b5`.

## Interruptions

- The five-hour usage limit stopped running agents twice. They were resumed with their context once the owner said "continue" / "Try again".
- The agent's own worktree isolation failed with "Filename too long". `core.longpaths` was turned on and manual worktrees under `C:\w\` were used instead (decision log, 2026-12-06).

## Decisions the agents were not allowed to take

- Raising the home height budget: refused by the UI agent as a weakened test; then decided by the owner ("Raise the limit", 2026-12-07).
- Publishing photos 16, 17 and the operating-room photo U30: held for consent (doc 08).
- Choosing the portrait: left to the owner (doc 11).
