# Model and agent execution log

| Work | Model / agent | Reviewer |
|---|---|---|
| Graph refresh (14 extraction chunks) | general-purpose | — |
| Light Journey rebuild + fixes | Opus (general-purpose → frontend role) | Sonnet cross-model-reviewer |
| Surgical cameras + BUG-SIM-14 + fixes | Opus | Sonnet cross-model-reviewer |
| Lens Lab recovery/visuals, 50 cm + fixes | Opus | Sonnet cross-model-reviewer (×2) |
| ICL illustration | Opus | Sonnet cross-model-reviewer (136 tests rerun) |
| Cataract cameras + Before/After + fixes | Opus `medical-3d-specialist` | Sonnet cross-model-reviewer |
| Final acceptance audit | Opus `acceptance-auditor` | — |
| Orchestration, CI, security, CLS, CSP, Trello, docs | main session (Opus) | Opus audit + CI |
Escalations: none beyond Opus; four interruptions by usage limits, each resumed. No Fable.

## Pre-Phase-3 closure brief (2026-11-30 → 2026-12-05)

Every row is a real agent run in this session (tool log), with the agent definition's model unless stated.

| Work | Model / agent | Independent review |
|---|---|---|
| Research verification R01–R19 (PubMed, Crossref, OpenAlex; read-only, output kept private) | Sonnet `general-purpose` | main session checked every DOI/PMID link (31) |
| Photo Gallery, Research and Video Library sections + home teasers | Opus `frontend-specialist` | Sonnet `cross-model-reviewer`: no blockers, 190/190 |
| Non-cataract camera re-authoring (64 stages) | Opus `medical-3d-specialist` | Sonnet `cross-model-reviewer` ×2 (second pass after a pause), then main-session visual rejection of three rows → Opus rework → Sonnet review of the delta: OK (34) |
| Lens Lab street scene rebuild | Opus `medical-3d-specialist` | Sonnet `cross-model-reviewer` ×2: one blocker (rapid-tap nondeterminism) → Opus fix (font loading) → Sonnet review of the delta: OK (33) |
| Security and privacy audit of the branch | Opus `security-auditor` | findings fixed by the main session; CSP hash test added (15) |
| Performance and legacy-bug recheck (BUG-05, #24, FS-10) | Sonnet `test-runner` | main session reread the traces (17) |
| Lens Lab phone performance (PF-01: worker textures, sliced build, phone tier) | Opus `medical-3d-specialist` | Sonnet `cross-model-reviewer` (interrupted by a usage limit, resumed): 3 test gaps → added, 232/232 (17, 33) |
| Gallery / Videos LCP (PF-02 part 1) | Sonnet `implementer` | main session (Opus) at merge; independent Opus `reviewer` run on 2026-12-05 (result below) |
| Lenis jump fix + reveal-helper settle (2026-12-05, `49fde33`) | main session (Opus) | Sonnet `cross-model-reviewer` (result below) |
| Final acceptance audit (Gates A–H) | Opus `acceptance-auditor` | — |

Escalations: the camera rows the Sonnet reviewer accepted were rejected by the orchestrator from the contact sheets and re-authored by Opus (one substantive failed approach → stronger brief, same model, higher effort). Interruptions: usage limits stopped all three Opus agents on 2026-11-30 and two reviewers later; each was resumed with its context or relaunched on the same worktree. Network failures (API ENOTFOUND) twice; relaunched. Fable was never configured, required or invoked.
