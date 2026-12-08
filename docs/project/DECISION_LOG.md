# Decision log

| Date | Decision | By | Why |
|---|---|---|---|
| 2026-11-07 | Design "A — Premium Medical Editorial" + anatomical plates | Owner | chosen from three rendered directions |
| 2026-11-25 | Test layers: CPU on GitHub, GPU locally before each release | Owner | GitHub runners have no GPU |
| 2026-11-30 | Photos 16 and 17 kept private | Engineering (privacy) | their captions disclose a patient's treatment; specific consent needed |
| 2026-12-06 | PR #8 merged and deployed (`bdfb9ec`) | Owner ("MERGE IT AND DEPLOY IT") | release after a green GPU run |
| 2026-12-06 | v3 work on branch `feat/premium-medical-experience-v3`; parallel teams on `wt/lens3`, `wt/surg3`, `wt/ui3` | Orchestrator | separate file areas, no conflicts |
| 2026-12-06 | `core.longpaths` turned on for this repository | Orchestrator | agent worktrees failed on long evidence file names |
| 2026-12-07 | Home height budget raised for the v3 home band (gallery, research, videos) | Owner ("Raise the limit") | the band gives each library a real presence; new limits = measured heights + about 100 px |
| 2026-12-07 | Gallery 18 → 30 photos; photo-15 replaced by its clean original; R01, R02 linked | Orchestrator (owner brief) | docs 08 and 12 |
| 2026-12-08 | Photo-31 year removed; captions 25 and 31 neutral | Orchestrator (acceptance audit) | the owner's "2024" covers both the 10th and 11th EPOMEC; identity not yet confirmed (doc 38) |
| 2026-12-08 | Phase 3 verdict: NO-GO now, CONDITIONAL GO after B1–B6 | Independent acceptance auditor (Opus) | doc 39 |
| 2026-12-08 | Rewrite the v3 branch history to drop a local path, then push and open the PR | Owner ("Rewrite, then push") | the path never reaches GitHub; the tested tree is unchanged (doc 31) |
