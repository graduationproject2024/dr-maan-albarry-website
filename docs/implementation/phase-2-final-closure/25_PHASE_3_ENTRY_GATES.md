# Phase 3 entry gates (brief §47)

Updated 2026-12-06 for the release candidate `d9d42cc` (branch `feat/pre-phase-3-closure`, local, not pushed). Supersedes the 2026-11-28 version, which described PR #6.
Each line: the gate's own checklist, what is met, what is not, and where the evidence is.

## Gate A — Historical completion: PASS (engineering)
- Every Trello card inspected (03; read-back 22, 2026-12-06: 32 cards, 0 archived).
- Every actionable historical engineering requirement implemented (04). Remaining items are external: physician review, owner decisions, photos, domain (23).
- Historical defects checked for recurrence: FS-10 (subpath test under load), touch-gesture swipe, BUG-FS-01 Back position (19, 05).
- No misleading completion claims: the acceptance audit's findings were corrected (36 §"Audit findings"). Cards #10 and #26 carry a Trello complete flag that the API cannot clear; their titles say REOPENED.

## Gate B — Interactive experiences: PASS on the branch, with owner acceptance open
- Lens Lab functional and visually reconstructed; rendered optical changes shown in pixels (33). The scene itself is static: only the camera moves (guided tour), and realism is better than baseline but stylised, so "credible moving scene" is PARTIAL pending the owner. Five lens categories verified (33, tests).
- Cataract reference preserved (not modified); every non-cataract stage reframed and checked on contact sheets: 64/64 PASS (34).
- Light Journey improved and continuous playback verified (07, GPU layer).
- Every simulator functional; anatomy details hidden by default; Before/After verified (08, 10, 34; GPU layer; Android 37/37 per AVD).
- Mobile interactions: Android emulator 26/26 journeys per AVD on this build (18). Physical phones: not done.
- Open for the owner: Lens Lab realism level (better than baseline, still stylised) and camera composition limits (23).

## Gate C — Engineering: PASS, with the type-check claim withdrawn
- Production build: succeeds (36 pages).
- Type checking: `npm run typecheck` passes, but `tsconfig.json` includes only `src/main.ts` and `src/counter.ts` (unused template files). The application JavaScript is **not** type-checked. The earlier "type check PASS" claim is withdrawn; enabling `checkJs` is an owner priority decision (23).
- Full regression on `d9d42cc` (19, run 3): GPU layer 437 passed, 0 failed; CPU layer 622 passed, 0 failed on the rerun. The first CPU pass had one test-only failure (FS-10, open P3, not reproduced since).
- Critical rendering coverage retained: the GPU layer (WebGL suites) ran on a real GPU (19).
- P0: 0. P1: 0 (05). Actionable legacy engineering defects: 0; open P2/P3 performance items PF-01, PF-02 are documented with owner decisions (05, 17).

## Gate D — Quality: PARTIAL
- Security: `npm audit` 0, CSP hash test, independent Opus security audit (2026-12-03, recorded in 35); GitHub scanners (CodeQL, Semgrep, Gitleaks, OSV, ZAP) last ran on PR #6 and must re-run after the push (15, 23).
- Accessibility: axe 0 violations on 36 pages × 2 themes and the simulators (16). No real screen-reader session.
- Performance measured (17).
- Android: emulator only (18). iPhone Safari: not for this branch (needs a deploy).
- Screenshots independently reviewed: Lens Lab and cameras by independent reviewers; Android contact sheets by the orchestrator only (20).

## Gate E — Content: PASS with external items
- Doctor information reconciled (11); About vs Research paper lists to be confirmed by the owner (23).
- Photos: 20 records accounted for; 18 published; 2 private (consent) (30).
- Research: 19 reconciled; 13 verified and linked; 2 held; 4 not found; no invented citations (31).
- Videos: 5/5 links verified; channel verified; two claims held (32).
- Three bilingual routes and the home teaser tested (35). Private content absent from the build and tracked files (35, privacy guard test).
- Equipment images: none supplied (12). External dependencies listed (23).

## Gate F — Trello: PASS for this pass
- Verified completed cards closed earlier (21). No card became closable in this pass: each remaining card waits on a deploy, the owner or the physician.
- Evidence comments added 2026-12-06 and full read-back done (21, 22). External dependencies transparent (23).

## Gate G — Model orchestration: PASS
- Haiku, Sonnet and Opus agents configured (02). No Fable dependency.
- Actual usage, independent reviews and the acceptance audit recorded (28). Haiku agents were configured but not used in this pass (28 says why).

## Gate H — Release: NOT MET (owner action)
- Release state accurate (24): live `e87ca05`; branch pushed 2026-12-06 on the owner's instruction, PR #8 open, not merged.
- Clinical review: pending (`release-status.json`), stated truthfully.
- Owner authorization: push given 2026-12-06 ("Yes, push it"); none yet for merge or deploy; none claimed.
- Release candidate verified locally (19, 18). No deployment claimed.

## Verdict
**CONDITIONAL.** Phase 3 feature development must not start until the PR's CI and security scanners are green, the owner authorizes merge and deploy, and a GPU run is recorded on the merge commit. Physician review, real-device QA and the owner decisions in 23 can run in parallel with Phase 3 only if the owner accepts that.
