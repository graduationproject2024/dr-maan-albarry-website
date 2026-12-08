# Release status reconciliation

Updated 2026-12-06. Source of truth for releases: `release-status.json` (edited by a person; CI only reads it).

| State | Value |
|---|---|
| Live (main) | `bdfb9ec` (PR #8 merged and deployed 2026-12-06, deploy run 47656756373, on the owner's chat instruction "MERGE IT AND DEPLOY IT TO SHOW IT TO CUSTOMER"). Before it: PR #7 `e87ca05`, run 46173704851 |
| Pre-Phase-3 branch | `feat/pre-phase-3-closure`, 47+ commits on top of `e87ca05` |
| Pushed | **yes**, 2026-12-06, on the owner's chat instruction "Yes, push it" |
| PR | #8 (`feat/pre-phase-3-closure` → `main`): CI `verify` and `security.yml` scanners run on it |
| Merged / deployed | **yes**, 2026-12-06. Live check: all new pages answer 200, gallery shows the 18 approved photos, photos #16 / #17 answer 404, no console errors on the gallery and Lens Lab |
| Locally tested | GPU and CPU layers on the release candidate: doc 19, run 3 |
| Android | emulator, both AVDs, this branch (18). Physical phones and iPhone Safari: not for this branch |
| Owner-approved design | yes (2026-11-09); owner visual acceptance of this pass: pending (`visualQa`) |
| Clinically reviewed | no: `medicalReview` pending. The owner's 2026-11-17 statement covers the information live then, not the later changes (14, 33 W-1…W-6) |

Superseded: the 2026-11-25 version of this doc described PR #6 before its merge (live `4e55b40`).
