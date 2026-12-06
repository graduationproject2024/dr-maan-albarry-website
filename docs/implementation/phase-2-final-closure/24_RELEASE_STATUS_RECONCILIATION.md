# Release status reconciliation

Updated 2026-12-06. Source of truth for releases: `release-status.json` (edited by a person; CI only reads it).

| State | Value |
|---|---|
| Live (main) | `e87ca05` (PR #7, deploy run 46173704851, 2026-11-28). Before it: PR #6 `edb9882`, run 46168320729. Both on the owner's chat instructions recorded in `release-status.json` |
| Pre-Phase-3 branch | `feat/pre-phase-3-closure`, 47+ commits on top of `e87ca05` |
| Pushed | **yes**, 2026-12-06, on the owner's chat instruction "Yes, push it" |
| PR | #8 (`feat/pre-phase-3-closure` → `main`): CI `verify` and `security.yml` scanners run on it |
| Merged / deployed | **no**: needs the owner's written instruction |
| Locally tested | GPU and CPU layers on the release candidate: doc 19, run 3 |
| Android | emulator, both AVDs, this branch (18). Physical phones and iPhone Safari: not for this branch |
| Owner-approved design | yes (2026-11-09); owner visual acceptance of this pass: pending (`visualQa`) |
| Clinically reviewed | no: `medicalReview` pending. The owner's 2026-11-17 statement covers the information live then, not the later changes (14, 33 W-1…W-6) |

Superseded: the 2026-11-25 version of this doc described PR #6 before its merge (live `4e55b40`).
