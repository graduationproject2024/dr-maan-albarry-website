# Release handover

**Live:** `d324f4c` (PR #9, Premium Medical Experience v3), deployed 2026-12-08, run 48101685281. Record: `release-status.json`. Previous: `bdfb9ec` (PR #8).

**Before the next release**
1. A green GPU run on the release candidate (`npm run test:gpu`), recorded in the release docs and the PR.
2. CPU layer and gate suite green; GitHub security checks green.
3. The owner's instruction to merge and deploy, quoted in `release-status.json`.
4. A live check after deploy: routes return 200, private photos absent, no console errors.

**v3:** released. Verdict and open owner items: `docs/implementation/premium-medical-experience-v3/39_PHASE_3_READINESS.md`; final report: `40_FINAL_REPORT.md`.
