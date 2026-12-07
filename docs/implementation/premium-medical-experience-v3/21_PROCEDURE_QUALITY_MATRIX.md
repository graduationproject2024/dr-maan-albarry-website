# 21 — Procedure simulator quality matrix (surgery-v3)

Six procedure simulators, 11 technique tabs and 64 stages. The cataract simulator is the reference (see 20) and was not
changed.

Evidence comes from production builds (`npm run build`, served by `vite preview`), captured with
`node scripts/camera-shots.mjs <base-url> <out-dir> --sizes desktop,portrait`:
- `evidence/surgery-v3/before/` was captured at `dd20f5d`, before this work.
- `evidence/surgery-v3/after/` was captured from this branch.

Each folder holds one contact sheet per procedure and viewport (`_sheet-<slug>-desktop.jpg`,
`_sheet-<slug>-portrait.jpg`; rows are stages, columns are the start, middle and end of the stage), the desktop single
frames, and `cameras.json`. `after/inspector/` adds the instrument inspector at desktop and phone size, in Arabic and
English.

## Scorecard (1 = poor, 5 = matches the cataract benchmark)

Axes:
- A: anatomical clarity
- B: model craftsmanship
- C: instrument recognition
- D: materials and lighting
- E: camera
- F: animation continuity
- G: patient comprehension
- H: interaction
- I: mobile
- J: performance

Scores are the author's judgement from the before and after sheets, not a measurement. Each cell is before → after.

| Tab | A | B | C | D | E | F | G | H | I | J |
|---|---|---|---|---|---|---|---|---|---|---|
| Cataract (reference, unchanged) | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 4 | 4 |
| IOL (lens implants) | 4→4 | 3→4 | 2→4 | 3→4 | 4→4 | 2→4 | 3→4 | 4→5 | 4→4 | 4→4 |
| ICL | 4→4 | 3→4 | 2→4 | 3→4 | 4→4 | 3→4 | 3→4 | 4→5 | 4→4 | 4→4 |
| LASIK | 4→4 | 3→4 | 1→4 | 2→4 | 4→4 | 3→4 | 3→4 | 4→5 | 4→4 | 4→4 |
| PRK | 4→4 | 3→3 | 1→3 | 2→4 | 4→4 | 3→4 | 3→4 | 4→5 | 4→4 | 4→4 |
| SMILE | 4→4 | 3→4 | 1→4 | 2→4 | 4→4 | 3→4 | 3→4 | 4→5 | 4→4 | 4→4 |
| Keratoconus (explanation) | 4→4 | 4→4 | n/a | 4→4 | 4→4 | 4→4 | 4→4 | 4→4 | 4→4 | 4→4 |
| CXL | 3→4 | 3→4 | 1→4 | 3→4 | 4→4 | 3→4 | 3→4 | 4→5 | 4→4 | 4→4 |
| PK | 3→4 | 3→4 | 1→4 | 3→4 | 4→4 | 3→4 | 3→4 | 4→5 | 4→4 | 4→4 |
| DALK | 3→4 | 3→4 | 1→4 | 3→4 | 4→4 | 3→4 | 3→4 | 4→5 | 4→4 | 4→4 |
| EK (DSAEK / DMEK) | 3→4 | 3→4 | 1→3 | 3→4 | 4→4 | 2→4 | 3→4 | 4→5 | 4→4 | 4→4 |
| Intravitreal injection | 4→4 | 3→4 | 2→4 | 3→4 | 4→4 | 3→4 | 3→4 | 4→5 | 4→4 | 4→4 |

Reasons for the main moves:
- **Instrument recognition (C).** Before this work, only IOL and ICL (a plain tube injector) and intravitreal (a bare
  needle) had any instrument. Laser and light were large translucent cones. Now each stage whose text implies an
  instrument shows a multi-part, eye-scaled model of it (see 22).
- **Anatomy (A), CXL and transplant.** Before this work, these models had no crystalline lens and no ciliary body
  behind the iris, so the section showed an empty eye. Both are now drawn.
- **Continuity (F).** The IOL injector used to float outside the eye and the IOL appeared in front of it. It now enters
  at the incision, and the lens travels through the anterior chamber and the pupil into the bag. In EK, the donor layer
  now arrives rolled in an injector, then unrolls. Every instrument enters and leaves along its own axis from outside
  the frame, so nothing pops in.
- **Interaction (H).** All tabs except the keratoconus explanation gain the instrument inspector (see 23).
- **Why some scores stay at 3–4.** PRK draws no tool for epithelium removal (see 22). The EK donor scroll is schematic.
  No tab has the cataract simulator's per-instrument path constraint through the incision. Mobile and performance were
  kept, not improved.

## Performance

These figures were measured on the production build at 1366 × 900, near the end of each stage, using
`getState().render`.

| Simulator, stage | Instrument drawn | Draw calls | Triangles |
|---|---|---|---|
| IOL, insert | none at the stage end | 57 | 206k |
| Intravitreal, exam → injection | syringe | 55 → 69 | 173k → 182k |
| LASIK, anatomy → flap → reshape | interface, then excimer head | 28 → 40 → 38 | 135k → 173k → 172k |
| CXL, tomography → uv | UV source | 12 → 38 | 106k → 121k |
| PK, exam → stitches | none at the stage end | 20 → 34 | 128k → 115k |

- Every instrument is under 6.5k triangles.
- The highest count is the IOL stages, at 206k triangles. That is the eye model itself, unchanged by this work.
- The stage-to-stage differences above include other stage content, such as the section caps, beams and drops, so they are an upper bound on what the instruments add.
- Instrument shaders are compiled in the background after the viewer is ready, so the first use of a tool does not
  stall a frame.
- The inspector preview reuses the viewer's renderer and adds no WebGL context.

## Per-stage register

Format: stage id, then the instrument after → before, then other changes. "—" means no instrument, in both versions.

**IOL**
1. natural: —
2. cataract: —
3. removed: —
4. insert: lens injector at the superior incision (before: a plain tube floating outside the eye). The IOL now travels
   across the anterior chamber and down through the pupil before it unfolds in the bag.
5. position: —
6. designs: —

**ICL**
1. space: —
2. assessment: —
3. anaesthetic: —
4. insert: ICL injector at the side incision (before: a plain tube).
5. position: lens positioning instrument at the nasal footplate, entering through the same incision (before: none).
6. result: —
7. after: —

**LASIK**
1. anatomy: —
2. flap: femtosecond interface docked on the cornea (before: a large translucent cone). The beam is now a narrow cone.
3. lift: flap spatula following the flap edge (before: none).
4. reshape: excimer head with a thin beam and a moving spot (before: a wide translucent beam).
5. replace: flap spatula (before: none).
6. result: —

**PRK**
1. anatomy: —
2. epithelium: — (on purpose; see 22)
3. reshape: excimer head, thin beam and spot (before: a wide beam).
4. bandage: —
5. regrow: —
6. result: —

**SMILE**
1. anatomy: —
2. lenticule: femtosecond interface (before: a large cone).
3. remove: micro-forceps grasping the lenticule edge and drawing it out of the small opening (before: none).
4. result: —

**Keratoconus (explanation)**
1. normal: —
2. cone: —
3. thin: —
4. distortion: —
5. compare: —

**CXL**
1. tomography: —
2. numbing: eye-drop bottle (before: a drop with no bottle).
3. riboflavin: riboflavin dropper (before: a drop with no dropper).
4. uv: UV light source with a clipped light column (before: a plain beam).
5. bandage: —
6. goal: —

In every CXL stage, the crystalline lens and ciliary body are now drawn.

**PK and DALK**
1. exam: —
2. anaesthetic: —
3. remove: trephine, turning as it cuts, then lifted away (before: none). The tissue is lifted out after the cut.
4. donor: —
5. stitches: needle holder with a curved needle at the current stitch (before: none).
6. followup: —

In every PK and DALK stage, the crystalline lens and ciliary body are now drawn.

**EK**
1. exam: —
2. anaesthetic: —
3. remove: —
4. donor: donor-layer injector at a peripheral opening. The rolled layer leaves it, travels into place and unrolls
   (before: none; the layer appeared in place).
5. bubble: —
6. clear: —

**Intravitreal injection**
1. back: —
2. exam: —
3. numbing: eye-drop bottle (before: a drop with no bottle).
4. injection: syringe with a fine needle, hub, barrel and plunger. It comes in along the needle's line, enters at the
   pars plana, and the plunger empties (before: a bare needle).
5. spread: the syringe is withdrawn along the same line.
6. after: —

## Known simplifications added

Recorded in each simulator's own simplification list and shown on the page:
- Instruments are generic and simplified, appear only where the stage text implies them, show no settings, and differ
  between surgeons and cases (common to all).
- IOL: the opening is drawn at the upper edge of the cornea so it shows in the section. Its real position varies
  between surgeons.
- ICL: the positioning instrument is drawn on one end of the lens only, and is cut away with the eye in the section.
- Laser: devices are cut away and their distance is illustrative. The PRK epithelium removal method varies, so no
  tool is drawn.
- CXL: the dropper and the light source are drawn generically, and their height above the eye is illustrative.
- Transplant: the trephine's cutting depth and turning are illustrative, with no size or setting shown. The EK line
  changed from "how it is inserted and unfolded is not shown" to "drawn going in rolled up in an injector and then
  opening out, in a simplified, generic way; the instruments and the way it is done differ between DSAEK and DMEK".
- Intravitreal: the lid-holding instrument is not drawn, because the eyelids are not modelled.
