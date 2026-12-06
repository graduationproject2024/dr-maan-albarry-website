# Visual QA

Before/after screenshots inspected by the implementing agent, an independent reviewer, and spot-checked by the orchestrator:
- Lens Lab 34+34 views (evidence/lens-lab), Light Journey 48+48 (evidence/light-journey), surgical cameras 192+192 + contact sheets (evidence/cameras), cataract 42+54 (evidence/cataract), ICL plate pages (evidence/icl).
- Owner visual acceptance (release-status.json `visualQa`) is still **pending**: a person signs this off.

## Pre-Phase-3 pass (2026-11-30 → 2026-12-06): who looked at which screenshots
| Evidence | Implementer | Independent review of the pictures | Orchestrator |
|---|---|---|---|
| Lens Lab realistic scene, before/after sheets and screen capture (`evidence/lens-lab-v2/`) | Opus | Sonnet `cross-model-reviewer`, two passes + baseline comparison (33) | yes |
| Non-cataract cameras, 64 stages, contact sheets (`evidence/cameras/`, 34) | Opus | Sonnet `cross-model-reviewer`, two passes (34) | yes; rejected rows the reviewer had accepted, re-authored |
| Gallery / Research / Videos pages (35) | Opus frontend | code review only (Sonnet); the screenshots were not reviewed independently | yes |
| Android emulator contact sheets, both AVDs (18) | — | none | yes |

Owner visual acceptance (release-status.json `visualQa`) remains **pending**; the owner also decides whether the Lens Lab realism level is enough (33).
