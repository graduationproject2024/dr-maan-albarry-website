# 34 — Per-stage camera acceptance matrix (procedure simulators, camera re-authoring v2, 2026-11-30)

Scope: every stage of every non-cataract procedure simulator (`src/surgical-sim/`): IOL, ICL, laser vision correction
(Femto-LASIK, PRK, SMILE), keratoconus + CXL, corneal transplant (PK, DALK, EK), intravitreal injections — 64 stages
in 11 technique tabs. `src/cataract-sim/**` was not modified; it is the reference.

**Revision v3 (2026-12-03).** The v2 side / section framing was rejected on review of the contact sheets: the inside
of the globe filled the frame and the subject sat against the left edge. The v3 framing pass
(`08_SURGICAL_SIMULATOR_CAMERA_QA.md` › "Camera framing pass v3") centres every stage's educational focus and adds an
independent anatomical-anchor check. The tables below are updated to v3; "New shot" describes the v3 camera.

Why: owner feedback (supersedes the earlier "DONE" in `08_SURGICAL_SIMULATOR_CAMERA_QA.md`): the procedure cameras
were too close and hid essential anatomy. The cataract simulator is the benchmark for clarity, scale, staging and
presentation. Its level of context is: the whole globe in section for the establishing stages, and the whole front of
the eye (iris, limbus and a ring of sclera, about 60 % of the frame height) for the surgical stages.

## Judging rule

A stage **passes** when all of these hold at 1366x900, 390x844 and 844x390, at the stage's start, middle and end:

- the main subject is whole: not cut by the frame and not under a control;
- its surrounding anatomy is visible, so a visitor can tell where in the eye it is. Examples: the cornea with the iris
  and lens behind it, or the posterior pole with the curve of the globe;
- it is read at the cataract reference's scale or closer;
- nothing pops in or jumps during the move to it.

A stage **fails** when the subject is cropped, too macro, hidden, clipped, or lacks orientation.

The automated part of the rule is in `tests/surgical-sim.spec.js` › `camera <lang> <size>: every stage keeps its target
and its whole subject box clear of the controls`. Every 3D subject point must project inside the free area, at every
phase, at 390x844, 844x390, 1366x900 and 1440x900 (en, and ar where the rail is mirrored). The subject must also fill
at least 55 % of the free width or height. The visual part was judged by eye on the contact sheets below.

v3 adds an independent check in the same test (`tests/surgical-camera-anchors.mjs`). Anatomical anchors taken from the
reference geometry — not from the camera's subject list — are chosen per stage camera by the test (`FOCUS`) and
projected through the model's world matrix: all must be inside the free area, the middle of their box within 12 % of
the free width / height of its middle, the box at least a third of the free width or height, and the posterior pole
(exam / after) and the injection entry site within the central 60 %. A pure variant checks every stage camera at
three free areas.

## Evidence

- Before: `evidence/cameras-v2/before/` (production build at d8fd3bf).
- After: `evidence/cameras-v2/after/`.
- Folder layout in both sets: `<slug>/<desktop|portrait|landscape>/<variant->NN-<stage>-<start|mid|end>.jpg`, plus
  `00-initial.jpg` and `ba-before.jpg` / `ba-after.jpg`.
- Contact sheets: `_sheet-<slug>-<viewport>.jpg`. Each row is a stage; the columns are start, middle and end.
- `cataract/` holds the reference at the same three sizes.
- Camera log: `cameras*.json`.
- Capture command: `node scripts/camera-shots.mjs <base-url> <out-dir>` against `npm run build` +
  `npx vite preview --port 4701 --strictPort`. The capture uses the GPU via ANGLE, light theme, labels off and reduced
  motion.
- Desktop is 1366x900; "portrait" is 390x844 and "landscape" is 844x390. Phones are captured at device pixel ratio 2.

## Stage-camera registry (how a camera is defined now)

`procedures/common.js` holds the `shot()` / `SUBJECT` registry. Each stage camera is a shot with these fields:

| Field | Meaning |
|---|---|
| `dir` | Viewing direction. |
| `subject` | 3D points (mm, model coordinates) on the anatomy, implant or instrument the stage is about. They come from the anatomical reference values in `anatomy/geometry.js`. They are never invisible or decorative meshes, and tissue is never moved to fit. |
| `target` | Look-at point. It defaults to the subject's middle, on the section plane x = 0. |
| `pad` | Safe margin (`PAD`): 8 % of each free half extent for establishing shots, 12 % for detail shots, 18 % for the treated corneal zone, 25 % for a whole corneal dome (and the transplant lift) in section. |
| `kind` | `establishing` (default: the whole eye in section, centred with margins) or `detail` (anterior segment / cornea / treated zone centred, the globe running off one side). |
| `zoom` | Zoom range relative to the fitted distance. The default is 0.45–2.6×. The laser shots use 0.3–2.4×, so the thin layers can be inspected. |
| `label` | When present, the shot can be chosen in the View menu. |

**Fit (`core/orbit.js` `fitSubject`).** The fit finds the exact distance at which every subject point projects inside the
free area. It uses the view direction, the canvas aspect, the 32° vertical field of view and the pad. The free area
is the canvas minus the view-tool rail (inline end; two columns on a phone held sideways), the stage chip and
"Show details" (always a top band) and the hint (bottom). The projection centre is shifted into the free area, so
the layout is RTL-aware.

**Composition.** The target projects to the middle of the free area, so the subject is centred. (v2's
`composeTarget`, which slid the look-at point towards the globe centre, was removed in v3: it pinned corneal subjects
to the left edge.) Detail shots look along `DIR.detail` (the cut side, about 50° off the visual axis, from in front and
a little above), so the white of the eye frames the cornea and iris and the inside of the globe recedes behind them.

**Near/far.** These follow the distance: near = 4 % of the distance, far = distance + 90 mm.

**Mobile.** No separate presets are needed, because the fit is computed per canvas. On a phone held sideways, the view
tools now form two columns. Before, Reset view was cut off below the 250 px viewer.

Shared subjects (`SUBJECT`):

| Subject | What it contains |
|---|---|
| `globe` | The sclera sphere and the corneal apex. |
| `anteriorSegment` | Cornea, iris, ciliary body, the whole crystalline lens and a band of sclera (±7 mm). |
| `frontOfEye` | Limbus plus a ring of sclera (r 8.4 mm). This is the scale of cataract stage 2. |
| `cornea` | Apex, limbus (r 6.1) and the iris plane behind it. |
| `cornealZone` | The treated zone, 4.7 mm from the centre on every side, front to back, and the apex. It covers the flap, the PRK zone, the lenticule and a graft. |
| `posterior` | The back of the globe. |
| `posteriorHalf` | The posterior half of the globe and the pole (v3; not used by a stage camera now). |

Section shots use `halfOf()`: the cut removes x > 0.

## Matrix

Legend:

- **Old**: the camera before this pass. `fit` is the half width × half height (mm) of the old flat view-plane box.
- **Before problem**: from `before/`.
- **New**: the shot used now.
- **Result**: the verdict on `after/` at all three sizes and phases.

### Lens implants (IOL) — 6 stages

| # | Stage | Old | Before problem | New shot (subject) | Result |
|---|---|---|---|---|---|
| 1 | natural | section, side, fit 13×12.6 | flat side-on; acceptable size | `section`: whole globe in section, oblique like cataract stage 1 | PASS |
| 2 | cataract | front, fit 9.2 | none | `front`: front of eye (limbus + sclera ring) | PASS |
| 3 | removed | anteriorSection, fit 4.6×6 | too macro: capsular bag cut at the bottom, cornea at the edge, no globe | `anteriorSection` (detail): whole anterior segment (cornea, iris, ciliary body, capsule) centred, `DIR.detail` | PASS |
| 4 | insert | anteriorSection | as 3; the injector was cut | `insert` (detail): anterior segment centred + the injector tip at the corneal edge | PASS |
| 5 | position | lens, fit 3.8×6 | too macro: haptic ends and capsule cut, no cornea | `lens` (detail): anterior segment centred | PASS |
| 6 | designs | optics, fit 14×10.5 | none | `optics`: whole globe in section + incoming light | PASS |
| B/A | before / after | stage 1 camera | none | stage 1 camera, same cut state | PASS |

### ICL — 7 stages

| # | Stage | Old | Before problem | New shot | Result |
|---|---|---|---|---|---|
| 1 | space | closeSection, fit 3.4×6.2 | too macro: the lens fills the frame, the iris is at the edge, the cornea is cut | `closeSection` (detail): whole anterior segment in section, centred, `DIR.detail` (the space behind the iris is what this stage teaches, so a detail shot rather than an establishing one) | PASS |
| 2 | assessment | anteriorSection, fit 4.6×6 | cornea and chamber cut at the left | `anteriorSection` | PASS |
| 3 | anaesthetic | front, fit 9.2 | none | `front` | PASS |
| 4 | insert | anterior, fit 6.6 | eye cut on the right, under the rail; injector cut | `anterior`: three-quarter front of the eye + injector tip | PASS |
| 5 | position | closeSection | as 1: the ICL ends tucked under the iris could not be placed in the eye | `closeSection` | PASS |
| 6 | result (vault) | vault, fit 2.6×4 | too macro: no cornea or angle; the ICL ends were cut | `vault` (detail): cornea apex, iris, ICL and the whole natural lens, with the 0.5 mm clearance between them, centred, `DIR.detail` | PASS |
| 7 | after | full, fit 13.5 | none | `full` | PASS |
| B/A | before / after | stage 1 camera | **after shown without the cut**: the side camera looked at a white sclera | stage 1 camera (anterior-segment detail: on a whole-eye shot the thin ICL would barely show); both moments in section, so the ICL shows behind the iris | PASS |

### Laser vision correction — Femto-LASIK 6, PRK 6, SMILE 4 stages

| Tab | Stages (camera) | Old | Before problem | New shot | Result |
|---|---|---|---|---|---|
| all | anatomy (closeup) | target (0, 2.3, 2.85), fit 1.6×3 | too macro: apex at the left edge, lens filling the frame, only the upper part of the cornea, no orientation | `closeup`: whole corneal dome (limbus to limbus, iris plane behind) centred, `DIR.detail`, `PAD.dome` | PASS |
| LASIK | flap (layers) | as above | the flap cut was only partly in view | `layers` (detail): the treated zone (4.7 mm from the centre on every side) edge to edge, iris and lens behind, centred, `PAD.zone`; the laser cone is in frame where it acts | PASS |
| LASIK | result (closeup) | as above | the dashed original curve was cut | `closeup` | PASS |
| LASIK | lift, reshape, replace (lifted) | lift / replace fit 5.8×4.4; reshape used the close-up | flap tip past the edge; in reshape the lifted flap left the frame | `lifted`: dome + the lifted flap's edge (computed from the hinge maths); one camera for all three stages | PASS |
| PRK | epithelium, reshape, regrow (layers) | as anatomy | too macro; the removed zone was only partly in view | `layers` (detail) | PASS |
| PRK | result (closeup) | as anatomy | as anatomy | `closeup` | PASS |
| PRK | bandage | closeup | bandage lens arriving from in front was cut | `bandage`: dome + the lens's starting position | PASS |
| SMILE | lenticule (layers), remove (wide) | wide fit 2.6×3.4 | lenticule and opening at the edge; the path out was cut | `layers` / `wide` (detail, treated zone; the whole path out lies in it) | PASS |
| SMILE | result (closeup) | as anatomy | as anatomy | `closeup` | PASS |
| all | B/A | stage 1 camera | too macro | stage 1 camera | PASS |

**Note: layer scale.** A first version framed the whole dome in every stage. At that scale (≈ 25–30 px/mm on
desktop) the flap, the lenticule and the removed surface layer were only lines. The thin-layer stages therefore use
a detail shot of the treated zone (≈ 1.4× closer in v3). It keeps the apex, the iris and the lens in view; only the limbal
rim of the dome is left to the frame. Even so, the epithelium (50 µm, to scale) stays a thin line. The visitor can
zoom to ~3× on these shots, and "Show details" names the layers. Drawing the epithelium thicker would be a model
change, not a camera change; it is listed for the owner and physician below.

### Keratoconus and CXL — keratoconus 5, CXL 6 stages

| Tab | # | Stage | Old | Before problem | New shot | Result |
|---|---|---|---|---|---|---|
| keratoconus | 1, 2, 5 | normal, cone, compare (side) | fit 2.8×6.2 | dome touching the top and bottom; no globe | `side`: whole dome, the cone's forward bulge included, centred, `DIR.detail`, `PAD.dome` | PASS |
| keratoconus | 3 | thin (closeSection) | target (0, −2, 2.6), fit 1.8×3.4 | too macro: only the lower cornea; no apex or limbus | `closeSection`: whole dome centred, `DIR.detail`, `PAD.dome` | PASS |
| keratoconus | 4 | distortion (optics) | fit 11×8 | none | `optics`: whole globe in section + light | PASS |
| cxl | 1, 2 | tomography, numbing (front) | fit 6.6 | none | `front` | PASS |
| cxl | 3, 4 | riboflavin, uv (closeSection) | as thin | too macro: cornea cut top and bottom; UV source unclear | `closeSection` | PASS |
| cxl | 5 | bandage (oblique) | fit 6.6 | none | `oblique`: three-quarter front | PASS |
| cxl | 6 | goal (side) | as 1 | as 1 | `side` | PASS |
| cxl | B/A | (front) | stage 1 camera | **after shown cut in half from the front** (stage 6 is in section); the cone was not visible | `compare.camera = 'side'` with the cut on for both moments. The cone stays in the after view next to the dashed normal-dome outline, so the comparison never suggests an instantly normal cornea (tested: same cone amplitude before and after). | PASS |

### Corneal transplant — PK 6, DALK 6, EK 6 stages

| Tab | Stages (camera) | Old | Before problem | New shot | Result |
|---|---|---|---|---|---|
| all | exam (front) | fit 6.6 | none | `front` | PASS |
| PK, DALK | stitches, followup (front) | fit 6.6 | none | `front` | PASS |
| all | anaesthetic (section) | target (0, −1.9, 2.6), fit 1.9×3.6 | too macro: the cornea ran off the top and bottom; no orientation | `section`: whole cornea, limbus to limbus, iris behind, centred, `DIR.detail`, `PAD.dome` | PASS |
| PK, DALK | remove, donor (sectionLift) | as anaesthetic | the tissue lifted out (and the donor arriving) 4.5 mm in front was cut | `sectionLift` (detail): the graft zone + the lifted tissue's position, centred, `PAD.dome` | PASS |
| EK | remove, donor, bubble, clear (layers) | as anaesthetic | as anaesthetic; the air bubble was cut | `layers` (detail): the graft zone edge to edge, iris behind, centred, `PAD.zone` | PASS |
| PK, DALK | B/A (front) | stage 1 camera | none | unchanged | PASS |
| EK | B/A (front) | stage 1 camera | **after shown cut in half from the front** | the cut follows stage 1 (off) for both moments | PASS |

### Intravitreal injections — 6 stages

| # | Stage | Old | Before problem | New shot | Result |
|---|---|---|---|---|---|
| 1 | back | posterior, fit 11×11.6 | flat side-on; acceptable | `posterior`: whole globe in section, oblique (vitreous, retina, macula, lens in front) | PASS |
| 2 | exam | macula, fit 4.6 | too macro: a patch of retina with no orientation | `macula` (v3): the whole eye in section, centred, seen from (0.6, 0.2, 0.77) so the inner back wall faces the camera: macula at the pole (in the central 60 % of the frame, tested), disc and vessels beside it, vitreous in front, lens intact. v2's back-half crop had the lens cut at the frame edge. | PASS |
| 3 | numbing | drops, fit 7 | eye off to one side, cut | `drops`: whole eye + the drops' path | PASS |
| 4 | injection | entry, fit 7.2×6.4 | cornea cut at the top, eye cut | `entry` (v3): the whole eye in section seen a little from below, with the entry site (central 60 %, tested) and the needle with its hub | PASS |
| 5 | spread | posterior | none | `posterior` | PASS |
| 6 | after | macula | as 2 | `macula` | PASS |
| B/A | before / after | stage 1 camera | none | unchanged | PASS |

### Totals

| Procedure | Stages | Before: poorly framed | After: PASS | After: FAIL |
|---|---|---|---|---|
| IOL | 6 | 3 | 6 | 0 |
| ICL | 7 (+ B/A) | 5 + B/A | 7 + B/A | 0 |
| Laser (LASIK / PRK / SMILE) | 16 | 16 | 16 | 0 |
| Keratoconus / CXL | 11 (+ B/A) | 7 + B/A | 11 + B/A | 0 |
| Corneal transplant | 18 (+ EK B/A) | 12 + EK B/A | 18 + B/A | 0 |
| Intravitreal | 6 | 3 | 6 | 0 |
| **All** | **64** | **46 + 3 Before / After** | **64** | **0** |

## Interaction ownership (verified)

- **Stage entry and Reset view:** both frame automatically.
  - A paused seek or a stage choice always ends on the stage camera, whatever the previous view (deterministic).
  - Reset view returns to it and clears the moved-view flag.
  - Start again returns to stage 1's camera.
- **Visitor's view:** an orbit or zoom by the visitor is kept while playing inside a stage and across resizes; the
  zoom limits follow the new fit.
- **Transitions:** the camera move is eased over 0.85 s and can be interrupted. The projection-centre shift into the
  free area is set at once (the free area depends only on the controls and is re-measured before every stage camera
  move; v2's `offTween` slide could no longer start and was removed in v3). With reduced motion, the move is a cut.
- **Labels:** hidden by default. "Show details" / "Hide details" work. Labels are not placed while the camera moves,
  so nothing rides along or pops in mid-flight.
- **Before / After:** one camera and one cut state for both moments. `compare()` in `core/engine.js` forces the cut
  state: the comparison's own `section` when it defines one (CXL: side profile, in section), otherwise the first
  stage's. The CXL after view keeps the cone; the injection after view shows the medicine in the vitreous, not a cured
  retina.

## Physician-review items (presentation only; no anatomy, stage, timing or text changed)

- CXL Before / After is now shown from the side profile, in section, for both moments. Please confirm this framing.
  The cone stays visible beside the dashed normal-dome outline.
- Intravitreal "exam" / "after" (v3): the whole eye in section, seen from in front and the side so the inner back
  wall with the macula, disc and vessels faces the viewer. This replaces a close-up of the retinal surface (v1) and a
  crop of the back half (v2). The view button is now named "Retina and macula" / "الشبكية والبقعة". Please confirm.
- v3 detail view direction: the section stages are now seen from about 50° off the visual axis on the cut side (white
  of the eye around the cornea and iris) instead of square to the cut face. Thin layers in the cut face (flap,
  epithelium, endothelial graft) are therefore seen a little obliquely; a visitor can still turn and zoom to ~3×.
  Please confirm this is acceptable for teaching the layers.
- Laser: the whole cornea is now in view in every stage. The epithelium (to scale) is a thin line at this scale.
  Should the model draw it thicker, as it already does for Descemet's membrane and the endothelium? That would be a
  model change, not a camera change.
- ICL: the shared `iclZ` / `lib.buildICL` plate in `anatomy/geometry.js` is not rendered by any procedure. If it were
  placed under an iris resting on the lens, its top would reach up to 0.83 mm into the iris. The rendered ICL
  (`procedures/icl.js`) is tested clear at every time sample.
  - Recommendation: re-base the shared plate on the rendered one before reuse.
  - No geometry was changed.

## Tests run (2026-11-30, Windows, GPU via ANGLE, production build, 2 workers)

`PW_PORT=4691 PRERENDER_PORT=4696 npx playwright test <files> --workers 2`

| Run | Files | Result | Notes |
|---|---|---|---|
| 1 (before the treated-zone shots) | `surgical-sim.spec.js`, `procedures.spec.js`, `surgical-sim-webkit.spec.js`, `clinical-profile-expansion.spec.js` | 116 passed | |
| 2 (final code) | same four files | 115 passed, 1 failed | The failure was `surgical-sim-webkit` › ICL: the Play button was not "stable" within the 120 s timeout, in the last minute of an 11.9-minute run. |
| 3 (WebKit re-run) | `surgical-sim-webkit.spec.js`, `--repeat-each 3` | 18 passed | |
| 4 (cataract suites, framing reference unchanged) | `cataract-camera.spec.js`, `cataract-sim.spec.js`, `cataract-constraints.spec.js`, `cataract-stress.spec.js` | 69 passed, 4 skipped | The skips are the suites' own conditional skips. |

The WebKit failure in run 2 is treated as a flake (1 of 19 runs) and is not attributed to the camera change. It
should be watched in the release GPU run.

The cataract renders before vs after (`evidence/cameras-v2/{before,after}/cataract/`) match: 66 frames, mean
absolute pixel difference 0.17 / 255, worst 0.61. `src/cataract-sim/**` has no diff.

## Tests run — v3 framing pass (2026-12-03, Windows, GPU via ANGLE, production build, 2 workers)

`PW_PORT=4791 PRERENDER_PORT=4796 npx playwright test <files> --workers 2`

| Run | Files | Result | Notes |
|---|---|---|---|
| 1 | `surgical-sim.spec.js` | 54 passed, 3 failed | Two failures were the new framing code being right: the existing "subject fills ≥ 55 %" assertion caught the LASIK lifted-flap shot at 390x844 (en, ar) filling 49 % with the dome margin; fixed by giving that shot the detail margin (commit 44bffda). The third was "close and reopen leave one canvas" (lens implants): the viewer did not close within 5 s on one iteration; it passed in run 2 unchanged. |
| 2 (final code) | `surgical-sim.spec.js` | **57 passed** | Includes the new independent anchor check at 390x844, 844x390, 1366x900, 1440x900 (en, ar) and the new pure anchor test. |
| 3 (final code) | `cataract-camera.spec.js`, `cataract-constraints.spec.js` | **33 passed** | `src/cataract-sim/**` unchanged. |

The cataract reference frames were recaptured with the rest (`evidence/cameras-v2/after/cataract/`): 66 frames, mean
absolute pixel difference 0.17 / 255 against the previous capture, worst 0.62 (render noise).

## Evidence kept in Git

Only the contact sheets (`_sheet-*-{desktop,portrait,landscape}.jpg`, recompressed) and `cameras.json` are kept under
`evidence/cameras-v2/{before,after}/`. The single frames referred to above (including `cataract/`) are archived outside
Git in the private review folder; they can be regenerated with `scripts/camera-shots.mjs`.

## Independent reviews

- Sonnet `cross-model-reviewer`, first pass (d8fd3bf..4e73188): fit math correct, no tissue/timing/text change, OK.
- Orchestrator visual check of all desktop sheets: **rejected** the first pass. In the side/section stages the posterior
  globe filled most of the frame and pinned the cornea to the left edge. This led to the v3 framing pass.
- Sonnet `cross-model-reviewer`, second pass (4e73188..d096700): **OK to merge**. 57/57 passed, anchor test independent
  of the engine's subject list, `offTween` fully removed, cataract untouched.

## Known composition limits (for owner review)

The subject is centred in every stage. The reviewer still rates these rows as less balanced than the cataract
benchmark, because the red inside of the globe takes a large share of the frame:
- Laser: LASIK 01–06 and PRK 02–05 on desktop (cornea slightly left of centre).
- ICL: 02 assessment and 05/06 position/result (anterior segment about 30 % from the left).
- Corneal transplant: PK 02–04 and EK 02–06 (cornea about 45 % across).
- Keratoconus/CXL portrait: keratoconus 01–03 and CXL 03/04/06 (cornea in the left quarter).

The anchor test checks that the focus is centred. It does not measure the visual mass of the globe. Also, the
projection centre now changes in one step when the stage chip's height changes; the camera still glides, so the
jump is a few pixels.
