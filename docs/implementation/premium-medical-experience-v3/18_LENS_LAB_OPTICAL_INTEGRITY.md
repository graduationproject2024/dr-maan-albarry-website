# 18 — Lens Lab V3: optical integrity

The V3 work is scene art, motion and controls. The optical model is the single source of truth and was not changed.

## 1. Files that define the optics — unchanged

Checked with `git diff --stat ab9f41d -- src/vision-sim/optics tests/vision-optics.spec.js` (base of this branch):
no changes.

| Item | Status |
|---|---|
| `src/vision-sim/optics/model.js` (defocus curves, blur terms) | unchanged |
| `src/vision-sim/optics/params.js` (lens parameters, five categories) | unchanged |
| `VISION_MODEL_VERSION` | unchanged |
| Blur, composite and halo shader math in `pipeline.js` | unchanged |
| `tests/vision-optics.spec.js` | unchanged, passes (doc 19) |

`pipeline.js` gained only scheduling: a source layer whose content moved is drawn again on its own and its blur is
recomputed with the same shaders and the same per-lens terms. Nothing in how blur, halos or the composite are computed
changed.

## 2. Distances and the objects looked at — unchanged

The three source layers keep their distances (near 40 cm, screen 50 cm, intermediate 65 cm, far street) and every
reading target keeps its size and place, so the angular size of detail, and therefore the blur that the model applies
to it, is the same as before. The moving things are:

| What moves | Layer | Effect on the target |
|---|---|---|
| Cars, pedestrians, palm fronds | far (distance) | none: the road sign does not move; cars stay beyond the junction 31.5 m away, no closer than 30 m to the viewer |
| Chat typing bubble and arriving message | near (phone) | the reading text block is static; only a strip below it changes |

The phone's reading text is unchanged in content and place. The still screen shows the first four of the five chat
messages; the fifth arrives only in the moving strip below them (display only: the reading target and its size are
the same with motion paused or playing).
| Laptop | intermediate | nothing moves |

Tests that hold this: `tests/lens-lab-motion.spec.js` — "motion never changes the optics, the reading targets or the
camera" (optics summary, framing and target frame identical at scene times 3, 8.5 and 17 s for near, intermediate and
far, trifocal at night); "comparison: both halves show the same moment" (each comparison half equals the same lens shown
alone at the same scene time, pixel for pixel). `tests/lens-lab-motion-model.spec.js` checks the pose functions
(five minutes at 0.1 s steps): no car on the viewer's side of the junction, none within 30 m, people only on the
pavements.

## 3. What the motion does not claim

- Motion is ambience. It shows no lens effect of its own: halos and glare on moving head lamps come from the existing
  light-sprite model, identical to the static lamps before.
- No new defocus curves, performance figures, outcomes or halo shapes were added.
- The picture remains an educational approximation; the existing disclaimer and caption wording are unchanged.

## 4. Items for physician review (new wording only; no clinical claims added)

| ID | Item | Text (EN / AR) | Why review |
|---|---|---|---|
| V3-01 | Guided tour step lines | "Reading the phone in your hand" / "قراءة الهاتف في اليد"; "A phone or tablet a little further away" / "هاتف أو جهاز لوحي أبعد قليلاً"; "The laptop screen on the table" / "شاشة الحاسوب على الطاولة"; "The road sign far away" / "لوحة الطريق البعيدة" | Plain descriptions of the four distances; confirm they do not imply a lens result |
| V3-02 | Scene motion is on by default for visitors | Play/Pause on the picture; still with reduced motion | Confirm moving traffic and people do not distract from, or appear to be part of, the lens comparison |
| V3-03 | Compare as a primary action | "Compare" / "مقارنة"; default lens B stays trifocal as before | Confirm the default pairing (monofocal vs trifocal) is acceptable as the first comparison a patient sees |

Physician approval is **not** recorded for any of these; they are pending review.
