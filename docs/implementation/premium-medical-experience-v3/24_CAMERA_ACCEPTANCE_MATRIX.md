# 24 — Camera acceptance matrix (surgery-v3)

The stage cameras are a registry of `shot()` presets per procedure, fitted to a subject box by `orbit.js`
(`fitSubject`). Acceptance is checked against anatomical anchors taken from the eye reference values
(`tests/surgical-camera-anchors.mjs`), not against each camera's own subject list.

## What was kept unchanged

- `FOCUS` and `ANCHORS` in `tests/surgical-camera-anchors.mjs` are unchanged: every stage camera maps to an anatomical
  focus (globe, anterior, cornea, central cornea, graft lift, posterior pole, front, injection).
- The camera tests in `tests/surgical-sim.spec.js` are unchanged. Their thresholds were not loosened. They cover:
  - the stage camera after a seek, and Reset view;
  - zoom and orbit limits;
  - subject boxes clear of the controls in English and Arabic at three sizes;
  - re-fitting after a resize and after turning a phone;
  - Before and After from one fitted camera;
  - labels hidden while the camera flies;
  - the pure anchor test with three free areas (focus centre offset no more than 12 %, fill at least 0.33).

## What changed

| Procedure | Camera | Change | Why |
|---|---|---|---|
| Intravitreal | `entry` | The subject list now reaches 11 mm back along the needle line (it was 9 mm). The direction and target are unchanged. | It keeps more of the needle and the syringe hub in frame during the injection. The anchor test (focus `injection`: whole globe, with the pars-plana entry in the central 60 %) still passes. |

No new camera presets were added. Each instrument is used within its stage's existing view, so a new view was not
needed. The instruments were posed and their approach directions chosen so that they read in the existing shots,
rather than moving the cameras to suit the tools.

## New acceptance check: instrument tips in frame

`tests/surgical-instruments.spec.js` adds `camera <slug>: in each stage, the working tip of every instrument it names
is inside the frame at some moment, and an instrument is only shown or hidden while its working tip is outside the
frame`. With reduced motion, so each stage
camera is reached at once, the stage is sampled at 79 moments.
- For each named instrument, its working tip must project inside the camera frame at one or more of them. This
  catches a tool that is "shown" but never actually seen.
- An instrument may switch between shown and hidden only while its tip is outside the frame.

| Technique | Stage: instrument |
|---|---|
| IOL | insert: lens injector |
| ICL | insert: ICL injector; position: positioning instrument |
| LASIK | flap: femto interface; lift and replace: flap spatula; reshape: excimer head |
| PRK | reshape: excimer head |
| SMILE | lenticule: femto interface; remove: micro-forceps |
| CXL | numbing: drop bottle; riboflavin: riboflavin dropper; uv: UV source |
| PK and DALK | remove: trephine; stitches: needle holder |
| EK | donor: donor-layer injector |
| Intravitreal | numbing: drop bottle; injection and spread: syringe |

## Limits

- The check is on the working tip, not on the whole instrument. Long instruments are cut by the frame edge by design.
  For example, the intravitreal syringe barrel and the injector handles leave the frame, because the camera frames the
  eye and the act, not the tool.
- In the CXL numbing stage, the front camera is close, so the drop bottle takes the upper-left of the frame while the
  drop falls. It was tilted further to the side to keep the cornea clear.
