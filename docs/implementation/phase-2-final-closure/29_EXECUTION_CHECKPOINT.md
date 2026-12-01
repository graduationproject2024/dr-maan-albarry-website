# Execution checkpoint — Phase 2 final closure

Updated: 2026-11-24. Branch `feat/phase-2-final-closure` (from main `4e55b40`), draft PR #6.

## Done
- Baseline: main `4e55b40` deployed by run 45242684926 (success). Last full regression 45169661762 (on PR-#3 code): 52 failed, 3 flaky, 788 passed, 24 skipped — mostly 3D timeouts on Linux SwiftShader, job near its 2 h cap (BUG-C01).
- `full-regression.yml` → 4 shards × (ubuntu, windows). Run 45402597982 dispatched on the branch.
- `security.yml` (CodeQL, Semgrep, Gitleaks redacted, OSV-Scanner, npm audit, ZAP baseline) — runs on PR #6.
- AI Kitchen: 12 agents in `.claude/agents/`, routing in `CLAUDE.md`, `.claude/settings.json` (sonnet/medium). Project agents load on the next session start; in this session the same roles ran as `general-purpose` with `model: opus`.
- Trello read: `03_TRELLO_FULL_INVENTORY.md`. Nothing closed yet.
- graphify graph refreshed (3,950 nodes; screenshots skipped).

## In progress (Opus agents, own worktrees, no shared files)
| Workstream | Worktree / branch | Doc |
|---|---|---|
| Light Journey visuals | `C:\w\lj` / `wt/lj` | 07 |
| Surgical cameras | `C:\w\cam` / `wt/cam` | 08 |
| Lens Lab recovery + visuals | `C:\w\ll` / `wt/ll` | 06 |
| ICL illustration | `C:\w\icl` / `wt/icl` | 09 |

## Next
1. Review each agent branch (Sonnet cross-model review), merge into `feat/phase-2-final-closure`, rerun gate + touched suites.
2. Read sharded full-regression + security results; fix real failures/findings.
3. Recheck BUG-05 (font CLS), FS-10, P3 items; performance re-measure.
4. Before/After + labels-hidden check on cataract sim; doctor-content verification.
5. Trello: evidence comments, close verified cards, fix stale text, read back.
6. Device QA (BrowserStack needs owner OK for minutes), final acceptance audit.

## External (cannot be done by engineering)
Device photos, gallery photos, "first" claim evidence, EDOF year, dropless paper, 25,000+ attribution, association name, D-1…D-14, physician review, domain purchase, scope of cards #7/#8/#9.

## Update 2026-11-25
- All four rebuilds reviewed (Sonnet cross-model) and merged: ICL `5d249c0`, Light Journey `82e51f3`, Lens Lab `ad66ec0`, cameras `412c1a4`.
- Fixes found by full runs: Lens Lab section order + restore loads pending modules (`90dcb94`), focus in fade-in blocks, journey test drift (`ffed997`), CodeQL (`c65c548`, clinical-queue).
- Full GPU suite at `90dcb94`: 914 passed, 0 failed (19).
- Security: all scanners run, findings fixed (15).
- Trello: 5 cards closed with evidence (21); titles corrected.
- Next: GitHub full regression 45635244805 (Linux `lj-label` width); decide CI GPU layer (owner); performance re-measure (17); device QA (18, needs owner OK for BrowserStack); physician review package (14); final acceptance audit; owner OK to merge PR #6 / deploy.

## Update 2026-11-28 — gate B "every simulator": cataract cameras + Before / After
- Branch `wt/cat` (worktree `C:\w\cat`, from `7322bde`; not yet merged).
- The cataract simulator now uses the fitted-camera approach (08, "Cataract simulator"): free-area framing, RTL-aware,
  deterministic camera on seek, relative zoom limits, re-fit on resize.
- Fixed in the same pass:
  - view tools cut off on 844x390;
  - tool row 2 px past the edge on 390;
  - stale frame after a paused seek;
  - camera could enter the globe in stage 7.
- Before / After added (10). Wording pending physician review (14: N-10, N-11).
- Tests: the required cataract + clinical set plus the new `cataract-camera.spec.js` → 126 passed (e31fad6). After the independent-review fixes: 132 passed, 0 failed, 4 skipped.
- Evidence: `evidence/cataract/before/`, `evidence/cataract/after/`.

## Update 2026-11-30 — pre-Phase-3 closure brief (gallery, research, videos, Lens Lab realism, cameras)
Branch `feat/pre-phase-3-closure` from main `e87ca05` (PR #6 and #7 live, deploy run 46173704851).
- Photos: 20 numbered + 39 unnumbered in the owner's folder. 18 public derivatives committed (`d8fd3bf`, EXIF removed). #16/#17 show patients: private, never in repo/build. 0 operating-room photos among numbered ones. Unnumbered extras: no captions → not published. Private intake: `C:\Users\sam20\dr-maan-albarry-private\` (outside Git).
- Videos: 5/5 IDs verified via YouTube oEmbed; all on channel @drmaanalbarry3195 ("Dr Maan AlBarry الدكتور معن البري"). V03 thumbnail shows a patient → text fallback.
- Trello: 32 cards read; #26 (Lens Lab) and #10 (procedure animations) reopened by comment (API cannot clear "complete").
- Full regression (CPU layer) dispatched on main: run 46421581992.
- Running (own worktrees, no shared files): Lens Lab realism `C:\w\lens`/`wt/lens` (Opus); non-cataract cameras `C:\w\cam3`/`wt/cam3` (Opus); content sections `C:\w\content`/`wt/content` (Opus frontend); research verification R01–R19 (Sonnet, read-only, private output).
- Next: review + merge each branch (cross-model review), fill research metadata, full GPU run, security/perf/a11y, acceptance audit, Trello.
- 2026-11-30: research verified 13/19 (docs 31), videos 5/5 (32), photo mapping (30). GitHub full regression CPU layer on main e87ca05: run 46421581992 success, 562 passed, 0 failed, 20 skipped.
- All three Opus agents hit the 5-hour usage limit mid-work; resumed after reset (work in their worktrees kept).
- Content sections merged (`530e19e`): Gallery 18 photos, Research 19 topics / 13 linked, Videos 5. Sonnet cross-model review: no blockers, 190/190 on its run; focus nit fixed. Owner decision pending: 390-px home height budget raised (AR 10,200→10,900, EN 10,960→11,690) for the new teaser band.

## PAUSED by owner — 2026-12-01
State at pause:
- Merged on `feat/pre-phase-3-closure`: content sections (`530e19e`) + docs 30/31/32 + release-status fix.
- `wt/cam3` (C:\w\cam3): camera re-authoring finished, 64/64 stages PASS (doc 34), 115/116 tests (WebKit ICL flake, 18/18 on repeat). Cross-model review was STOPPED at pause — rerun it. Before merging: keep only `_sheet-*` contact sheets + json (≈11 MB) in the repo; archive single frames outside Git; use `git merge --squash` so the 57 MB of frames stay out of history.
- `wt/lens` (C:\w\lens): Lens Lab café-street 3D scene finished, 214/214 Lens Lab/vision tests. Cross-model review was STOPPED at pause; its last note said it was waiting on a test run to get "failure detail" — rerun tests and review. Main-session visual verdict: clearly better (light, shadows, night) but still a stylised 3D render with the same layout; owner may want more realism. Evidence ≈37 MB — trim like cameras.
- Remaining: merge cam3 + lens after review; full GPU run; security/perf/a11y reruns; mobile; acceptance audit; Trello closure with evidence; owner decisions (390-px home height budget; photo 13 and 18 wording; R02; held video claims; stray folder C:\c to delete by hand).
