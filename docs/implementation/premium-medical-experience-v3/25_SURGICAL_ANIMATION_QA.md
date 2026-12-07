# 25 — Surgical animation QA (surgery-v3)

## Rules applied to every instrument

1. **Deterministic.** Every instrument pose is a pure function of the stage, the stage progress and the technique,
   computed in each simulator's `apply()`. Nothing depends on frame time or on the previous frame. Seek, pause, reset
   and stage jumps give the same picture.
2. **No pop-ins.** Each instrument comes in along its own axis from outside the frame and leaves the same way
   (`travel()` in `procedures/common.js`). It is hidden only while it is out of view (`travel` distance at its far
   value), and it never appears or vanishes on screen.
3. **No floating tools.** An instrument that acts on the eye ends at the tissue it acts on:
   - IOL and ICL injectors: at their incision.
   - ICL positioning instrument: on the plate end.
   - Flap spatula: following the flap edge.
   - Micro-forceps: at the lenticule edge.
   - Trephine: on the corneal surface, at the cut depth.
   - Needle holder: at the current stitch.
   - EK donor-layer injector: at its opening.
   - Syringe: through the pars-plana entry point.
   - Devices that work from a distance (femtosecond interface, excimer head, UV source, drop bottles) sit above the
     eye at an illustrative distance, as each simplification says.
4. **No intersections that read as wrong.** Where a tool enters the eye (the injectors, the ICL instrument, the
   syringe), it passes through its opening. The section-plane cut applies to instruments marked `cut`, so they are
   cut together with the eye rather than poking through the cut face. The existing ICL plate, iris and lens clearance
   tests (200 samples per stage, pure and rendered) still pass.
5. **Controls kept.** Play, pause, seek, stage list, technique tabs, section, labels, explore, toggles, camera tools,
   Before/After, expand, language and theme all work as before. The inspector only adds a button.
6. **Before/After with no instant cure.**
   - CXL: Before/After is unchanged. The existing test checks that the cone is still there after cross-linking (equal
     bulge), with one camera.
   - Intravitreal: has no Before/After view, before or after this work. Its last stage shows a short check and going
     home. It does not show a healed retina.

## Tests that guard these rules

`tests/surgical-instruments.spec.js` (new):
- **Presence.** For each technique of each procedure, each stage is sampled at 39 moments. Every instrument the stage
  names must be drawn at some moment, and no instrument the stage does not name is ever drawn.
- **Deterministic end state.** Re-entering a stage gives the same probe state.
- **In frame, and no pop-in.** With the stage camera, each stage is sampled at 79 moments. Each named instrument's
  working tip projects inside the frame at some moment (see 24). Whenever an instrument appears or disappears between
  two samples, its tip must be outside the frame at that moment. Instruments travel tip first, so the tip is the
  first part to enter the frame and the last part to leave it.
- **Pure geometry.** Every instrument has at least 3 parts and more than 900 triangles, is 10 to 90 mm long and under
  25 mm wide, and has its tip at the origin.
- **Inspector.** Modal, focus trap, Esc, focus restore, content per procedure, Arabic, phone sizes, no WebGL.

`tests/surgical-sim.spec.js` (unchanged, still green):
- seek determinism
- stage visits
- camera anchors
- ICL clearance
- intravitreal entry behind the limbus and tip inside the globe
- medicine shown only after the injection
- one canvas after close and reopen
- context loss and restore

## Results

The test counts are recorded in the hand-off report for this branch and in the release PR. The GPU layer runs on a
machine with a real GPU, as the test-layer policy requires.

## Known limits

- Instrument paths are not checked against a full "shaft through the incision" constraint, as the cataract simulator
  checks them. Presence, timing, tip position and size are checked.
- The ICL positioning instrument is thin and small in the default view. It is easiest to see with the zoom.
- The EK donor-layer scroll is schematic. It is a thin rolled sheet, not a modelled tissue fold.
