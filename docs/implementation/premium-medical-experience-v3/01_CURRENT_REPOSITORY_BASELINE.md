# 01 — Current repository baseline (2026-12-06)

**Git**
- `origin/main` = `bdfb9ec` (merge of PR #8). Live on GitHub Pages: deploy run 47656756373, checked after deploy (routes 200, photos 16/17 absent, no console errors).
- v3 branch `feat/premium-medical-experience-v3` starts at `4fc2bef`. That is `bdfb9ec` plus one commit recording the release in `release-status.json`.
- Claude Code 2.1.332. Project agents in `.claude/agents/` (17 after this pass). Project settings: model `sonnet`, effort `medium`.

**What is already live (from PR #8, do not redo)**
- Gallery: 18 of 20 numbered photos published (16 and 17 private). The 39 unnumbered photos were not reviewed one by one.
  - _Note 2026-12-17:_ this line records the baseline of 2026-12-06. The current code publishes **30** photos (`publishedPhotos()` in `src/professional/gallery.js`: 23 conferences, 7 meetings). See 08.
- Research: 19 records, 13 with verified links; R01, R02, R10, R11, R14 and R16 have none.
- Videos: 5 verified videos and the official channel; V03 uses a text card because its thumbnail shows a patient.
- Lens Lab: physically based procedural street, three depth layers, guided near-to-far camera tour. The scene itself does not move.
- Surgical simulators: camera framing v3 for 64 non-cataract stages in 11 technique tabs. Models and instruments were not changed.
- GPU layer on the release candidate: 437 passed, 0 failed, 4 skipped.

**Code map** (AST graph of `src/`: 1,147 nodes, 3,107 edges, 33 communities; most connected: `Simulator`, `VisionSimulator`, `buildEye()`, `mountEngine()`, `LensLab`)

| Area | Folder |
|---|---|
| Gallery, research, videos | `src/professional`, `src/gallery`, `src/research` |
| Lens Lab | `src/vision-sim` (`scene/`, `optics/`, `pipeline.js`), `src/lens-lab` |
| Cataract (benchmark) | `src/cataract-sim` |
| Other procedures | `src/surgical-sim` (`anatomy/`, `core/`, `procedures/`, `ui/`) |
| Light Journey | `src/light-journey` |

**Owner feedback that v3 answers:** the gallery stops at 18 photos; the homepage previews and the three library pages look basic; six papers have no link; Lens Lab still looks stylised and static; the non-cataract simulators and their instruments look simpler than cataract; the portrait is weak.

Before screenshots for each area are taken by the team that owns it, in `evidence/*/before/`.
