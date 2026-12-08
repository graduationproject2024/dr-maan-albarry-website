# Release handover

**Live:** `bdfb9ec` (PR #8), deployed 2026-12-06, run 47656756373. Record: `release-status.json`.

**Before the next release**
1. A green GPU run on the release candidate (`npm run test:gpu`), recorded in the release docs and the PR.
2. CPU layer and gate suite green; GitHub security checks green.
3. The owner's instruction to merge and deploy, quoted in `release-status.json`.
4. A live check after deploy: routes return 200, private photos absent, no console errors.

**v3 (not released):** branch `feat/premium-medical-experience-v3`, not pushed. Verdict NO-GO now, CONDITIONAL GO after B1–B6: `docs/implementation/premium-medical-experience-v3/39_PHASE_3_READINESS.md`. Final report: `40_FINAL_REPORT.md` in the same folder.
