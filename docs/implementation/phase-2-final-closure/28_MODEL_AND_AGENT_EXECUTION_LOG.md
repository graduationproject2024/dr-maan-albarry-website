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

## Pre-Phase-3 closure brief (2026-11-30 → 2026-12-06)

Every row is a real agent run in this session (tool log), with the agent definition's model unless stated.

| Work | Model / agent | Independent review |
|---|---|---|
| Research verification R01–R19 (PubMed, Crossref, OpenAlex; read-only, output kept private) | Sonnet `general-purpose` | main session checked every DOI/PMID link (31) |
| Photo Gallery, Research and Video Library sections + home teasers | Opus `frontend-specialist` | Sonnet `cross-model-reviewer`: no blockers, 190/190 |
| Non-cataract camera re-authoring (64 stages) | Opus `medical-3d-specialist` | Sonnet `cross-model-reviewer` ×2 (second pass after a pause), then main-session visual rejection of three rows → Opus rework → Sonnet review of the delta: OK (34) |
| Lens Lab street scene rebuild | Opus `medical-3d-specialist` | Sonnet `cross-model-reviewer` ×2: one blocker (rapid-tap nondeterminism) → Opus fix (font loading) → Sonnet review of the delta: OK (33) |
| Security and privacy audit of the branch | Opus `security-auditor` | findings fixed by the main session; CSP hash test added (audit recorded in 35; fixes not independently re-reviewed) |
| Performance and legacy-bug recheck (BUG-05, #24, FS-10) | Sonnet `test-runner` | main session reread the traces (17) |
| Lens Lab phone performance (PF-01: worker textures, sliced build, phone tier) | Opus `medical-3d-specialist` | Sonnet `cross-model-reviewer` (interrupted by a usage limit, resumed): 3 test gaps → added, 232/232 (17, 33) |
| Gallery / Videos LCP (PF-02 part 1) | Sonnet `implementer` | main session (Opus) at merge only (the merge message `48e4e18` says "Opus-reviewed": that was the orchestrator, not an independent reviewer); independent Opus `reviewer` on 2026-12-05: PASS WITH NOTES → preload taken from the card grid only, lead video = first with a preview, `content-preload.spec.js` (`d9b75e0`) |
| Lenis jump fix + reveal-helper settle (2026-12-05, `49fde33`) | main session (Opus) | Sonnet `cross-model-reviewer`: PASS WITH NOTES (no blocker; a detached doc comment, fixed in `4a8e735`) |
| Lens Lab screenshot test made GPU-noise tolerant + exact GPU-free worker test (`462c927`, `7e84dc8`) | main session (Opus) | Sonnet `cross-model-reviewer`: asked for the exact test and a tighter limit; both done (19) |
| Lens Lab screen capture, desktop EN + phone AR (`f9c716c`) | main session (Opus), `scripts/lens-lab-video.mjs` | Sonnet `cross-model-reviewer`: comparison with the baseline (33) |
| Android Emulator runs, both AVDs (2026-12-05/06), harness fixes `eeaf6d9`, `a2d7109`, `d9d42cc` | main session (Opus) | none for the runs (contact sheets checked by the orchestrator, 18/20) |
| CL-15 fix: a tapped Lens Lab control never scrolls (`a2d7109`) | main session (Opus) | Sonnet `cross-model-reviewer`: PASS WITH NOTES → header precondition asserted in the test (`d9d42cc`); the harness diagnosis it gave was confirmed for the More/Reset steps |
| Final acceptance audit (Gates A–H), read-only, on `d9d42cc` | Opus `acceptance-auditor` | verdict NO-GO until the listed doc, Trello and final-run items are done; findings and what was done about each in 36 |
| Re-check of the closure documents after the fixes (read-only, on `6506253`) | Opus `acceptance-auditor` | FIX LISTED ITEMS: 13 document defects, all corrected (36 §6); no local paths or patient details found |

Escalations: the camera rows the Sonnet reviewer accepted were rejected by the orchestrator from the contact sheets and re-authored by Opus (one substantive failed approach → stronger brief, same model, higher effort). Interruptions: usage limits stopped all three Opus agents on 2026-11-30 and two reviewers later; each was resumed with its context or relaunched on the same worktree. Network failures (API ENOTFOUND) twice; relaunched. Fable was never configured, required or invoked. Haiku agents (`code-searcher`, `mechanical-editor`) are configured but were not used in this pass: the searches and edits were small enough to do directly.
