# Master requirements traceability

Purpose: each requirement, where it is built, how it is tested, the evidence, and its status.
Status: Built and tested items are marked Done. Items needing owner, physician or devices are Open. This is not a 100% completion.

"Done" means built and covered by the test runs in [FINAL_REGRESSION_REPORT.md](FINAL_REGRESSION_REPORT.md) on commit f75727f (2026-12-26). It does not mean approved.

| Area | Requirement | Where implemented | Test | Evidence | Status |
|---|---|---|---|---|---|
| Lens Lab V4 | Five designs in one radio row | `src/vision-sim/ui.js`, `src/vision-sim/index.js` | `lens-lab-v4.spec.js` (GPU layer) | [lens-lab-v4](evidence/lens-lab-v4/) | Done. Physician V4-1 Open |
| Lens Lab V4 | Toric switch beside the designs. Disabled with spoken reason under multifocal. Choice remembered | same | same | same | Done. V4-2 Open |
| Lens Lab V4 | "Before surgery (cataract)" is a pressed button, not a lens | same | same | same | Done. V4-3, V4-4 Open |
| Lens Lab V4 | More settings holds only advanced settings and lens B. `getState().controls`. Reset to monofocal, toric off, lens B trifocal. 44 px targets | same | same, `stress.spec.js` | same | Done |
| Lens Lab V4 | Optics unchanged | `src/vision-sim/optics/**` | Diff check: 0 changed lines | git diff | Done |
| Lens Lab V4 | Motion and scene audit | - | Frames 0.2 s apart, day and night | [motion](evidence/motion/) | Done 2026-12-26: scenes, halo, camera and tour |
| Photos 16 and 17 | Stay private until captions and consent | Not in repo or build | - | [ASSET_AND_CONSENT_REGISTER.md](ASSET_AND_CONSENT_REGISTER.md) | Open (owner) |
| V01 thumbnail | Shown on home (second) and library through a consent record | `src/professional/videos.js` | `content-sections.spec.js` | [doc 32](../phase-2-final-closure/32_YOUTUBE_VIDEO_AND_CHANNEL_VERIFICATION.md) | Done in code. Written consent Open |
| Gallery | Chapters, All photos register, chips, year ruler, side rail, justified rows, viewer from tile, pinch, swipe, keyboard, Back closes viewer, reduced motion, no-JS fallback. 30 photos | `src/professional/gallery.js`, `src/gallery/markup.js`, `src/gallery/index.js` | `gallery-v4.spec.js` | [gallery](evidence/gallery/) | Done. Real-device check Open |
| Footer | Three tiers, shorter phone footer, duplicates removed | `renderFooter` in `main.js` | `phase1-pages.spec.js` | [footer](evidence/footer/) | Done. Privacy link Open (no page) |
| Research | Show only verified records. Check citations | `src/professional/research.js` | `content-sections.spec.js` | [RESEARCH_CITATION_REGISTER.md](RESEARCH_CITATION_REGISTER.md) | 15 of 19 verified. 4 pending. Owner Open |
| Trello | Close only verified, deployed work, one by one | - | - | [TRELLO_CLOSURE_EVIDENCE.md](TRELLO_CLOSURE_EVIDENCE.md) | Evidence comments on 7 cards (2026-12-26). None closed, owner decides |
| O1-O6 | Portrait, photo identities, research, thumbnails, Lens Lab acceptance, medical review | See README | - | [README](../../../README.md) | Open |
| O7 | VoiceOver or TalkBack on a phone. Android Back on a device | - | - | [REAL_DEVICE_TEST_RESULTS.md](REAL_DEVICE_TEST_RESULTS.md) | Not done |
| Real devices | iPhone and Android tests | - | - | same | Not done |
| Quality gate | Gate covers gallery and content | `package.json` `test:gate` | CI | [FINAL_REGRESSION_REPORT.md](FINAL_REGRESSION_REPORT.md) | Done. Final run green |
| Security | No new dependency, endpoint or telemetry | Diff check | Scanners on PR | [FINAL_SECURITY_REPORT.md](FINAL_SECURITY_REPORT.md) | Diff checked. Scanners passed |
| Performance | Measure | - | 5 cold loads per page, live against release | [FINAL_PERFORMANCE_REPORT.md](FINAL_PERFORMANCE_REPORT.md) | Page loading, tap delay and frame rate measured in the lab. Real phones Open |
| Independent audit | Cross-model review of the diff | - | - | [FINAL_BUG_REGISTER.md](FINAL_BUG_REGISTER.md) | Done: no blockers. Final acceptance audit: NO-GO on b8bc43f (red gate), CONDITIONAL GO on fc64163, GO to merge on f75727f once all runs are green and its document corrections are made. That covers merging only: owner, physician and device items stay Open |
| Release | Deploy and rollback steps | `deploy.yml`, `verify.yml` | - | [FINAL_RELEASE_HANDOVER.md](FINAL_RELEASE_HANDOVER.md) | Deployed 2026-12-26 (98f4cf0). Rollback tried locally. Follow-up fixes B-11 to B-15 wait for the owner's yes |
| Handover | Document set | this folder | Links checked | [FINAL_RELEASE_HANDOVER.md](FINAL_RELEASE_HANDOVER.md) | Done |
| Domain | drmaanalbarry.com resolves | - | - | - | Open (owner, no purchase) |
