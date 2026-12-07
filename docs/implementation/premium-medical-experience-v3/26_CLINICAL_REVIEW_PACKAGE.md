# 26 — Clinical review package (surgery-v3)

For Dr. Maan Albarry. **None of the items below has been reviewed or approved.** Each changed simulator's version
string carries "needs re-review" until the physician-review record says otherwise.

Evidence:
- `evidence/surgery-v3/before/<slug>/desktop/` (at `dd20f5d`) and `evidence/surgery-v3/after/<slug>/desktop/`
- Frames are named `<technique->NN-<stage>-start|mid|end.jpg`.
- The contact sheets `_sheet-<slug>-desktop.jpg` show every stage side by side.

Nothing in this package adds a clinical fact, a protocol step or an operative setting. Each item is a drawing choice
that a surgeon should confirm, or correct, before it is published as approved.

## Changes that affect every procedure simulator

**R1. Common simplification text.**
- The instrument line now reads: "The instruments drawn are generic and simplified, and appear only where the stage
  text implies them; no settings are shown, and the actual instruments differ between surgeons and cases." (Arabic
  equivalent alongside.)
- Q: Is this wording accurate and enough?

**R2. Instrument inspector names and purposes** (14 instruments; the full English and Arabic text is in 22 and in
`src/surgical-sim/anatomy/instruments.js`).
- Evidence: `after/inspector/`.
- Q: Is each name the one you would use with patients, in Arabic and in English?
- Q: Is each one-line purpose correct?
- Q: Should any instrument be removed from patient-facing pages?

## Lens implants (IOL)

**R3. The lens injector at the incision, and the lens path.** Evidence: `04-insert-start|mid|end`.
- The injector tip now sits in a small opening at the upper edge of the cornea, drawn in the section plane so it shows.
  A simplification says the real position varies between surgeons.
- The folded lens now crosses the front chamber, passes down through the pupil and unfolds in the capsular bag.
- Q: Is the injector's angle and depth at the opening acceptable for education?
- Q: Is the lens path acceptable?

## ICL

**R4. The injector and the positioning instrument.** Evidence: `04-insert-*`, `05-position-*`.
- The ICL injector enters at a side opening.
- In "Positioned behind the iris", a fine instrument with a smooth tip comes through the same opening and touches
  the far end of the lens as it is tucked behind the iris. A simplification says it is drawn on one end only.
- Q: Is showing a positioning instrument in this stage appropriate?
- Q: Is its path through the same opening acceptable?

## Laser vision correction

**R5. Femtosecond interface (LASIK flap, SMILE lenticule).** Evidence: `lasik-02-flap-*`, `smile-02-lenticule-*`.
- A generic clear contact interface rests on the cornea in place of the earlier large cone. It is cut away with the eye.
- Q: Is the docked interface a fair generic depiction?

**R6. Excimer head, thin beam and moving spot (LASIK and PRK reshape).** Evidence: `lasik-04-reshape-*`,
`prk-03-reshape-*`.
- The spot is symbolic and says so: it is not a scan pattern.
- The head-to-eye distance is illustrative, and a simplification says so.
- Q: Acceptable?

**R7. Flap spatula (LASIK lift and replace).** Evidence: `lasik-03-lift-*`, `lasik-05-replace-*`.
- Q: Is a blunt spatula the right generic instrument to show lifting and laying back the flap?

**R8. Micro-forceps (SMILE remove).** Evidence: `smile-03-remove-*`.
- The forceps grasp the lenticule edge and draw it out through the small opening.
- Q: Acceptable as a generic depiction?

**R9. PRK epithelium: no instrument drawn.**
- New simplification: "How the surface layer is removed in PRK varies (an instrument, a solution or the laser), so no
  instrument is drawn for it."
- Q: Is the list of methods in this sentence correct?
- Q: Do you prefer no instrument here?

## Keratoconus cross-linking (CXL)

**R10. Lens and ciliary body now drawn.** Evidence: every `cxl-*` frame.
- Before this change, the section showed no crystalline lens.
- Q: Confirm this is an improvement.

**R11. Drop bottle, riboflavin dropper and UV source.** Evidence: `cxl-02-numbing-*`, `cxl-03-riboflavin-*`,
`cxl-04-uv-*`.
- Their heights above the eye are illustrative, and a simplification says so.
- The UV source and its light column are generic, with no setting, duration or distance given.
- Q: Are these depictions acceptable?
- Q: Should the UV source look different, for example further away?

## Corneal transplant

**R12. Lens and ciliary body now drawn** in PK, DALK and EK. Q: Confirm.

**R13. Trephine (PK and DALK remove).** Evidence: `pk-03-remove-*`, `dalk-03-remove-*`.
- A round blade turns as it cuts, lifts away, and the tissue is lifted out after it.
- Its size uses the simulator's existing illustrative graft radius. The depth and turning are illustrative, and a
  simplification says so.
- Q: Is showing the trephine turning acceptable?
- The blade goes in further in PK than in DALK; both depths are illustrative.
- Q: Is that difference appropriate to show?

**R14. Needle holder with a curved needle (PK and DALK stitches).** Evidence: `pk-05-stitches-*`, `dalk-05-stitches-*`.
- The needle sits at the current stitch. The number and pattern of stitches were already illustrative.
- Q: Acceptable?

**R15. EK donor-layer injector, and the changed simplification.** Evidence: `ek-04-donor-*`.
- The donor layer now arrives rolled in a generic injector through a peripheral opening, then unrolls under the
  cornea.
- The simplification changed from "how it is inserted and unfolded is not shown" to "drawn going in rolled up in an
  injector and then opening out, in a simplified, generic way; the instruments and the way it is done differ between
  DSAEK and DMEK".
- Q: Is one generic rolled-graft depiction acceptable for both DSAEK and DMEK?
- Q: Would you rather keep the earlier wording and not draw the insertion?

## Intravitreal injection

**R16. Syringe with a fine needle.** Evidence: `04-injection-*`, `05-spread-*`.
- The needle is drawn about 0.3 mm across and about 12.7 mm long, the class commonly used for this injection; these
  sizes are not shown on screen.
- The syringe comes in along the needle's line, enters at the existing illustrative pars-plana site, the plunger
  empties, and the syringe is withdrawn the same way.
- Q: Is the drawn needle class appropriate?
- Q: Is the entry angle acceptable?

**R17. No lid speculum.**
- New simplification: "The instrument that holds the eyelids open is not drawn, because the eyelids themselves are not
  modelled."
- Q: Acceptable, or should a note in the stage text mention it instead?

**R18. Drop bottle (numbing).** Evidence: `03-numbing-*`. Q: Acceptable?

## How to record the review

For each item, record accepted, accepted with change (say what) or rejected in the physician-review record. Removing
a rejected instrument means taking it out of that technique's model and its `tools` list. The instrument tests then
check that it is gone from that stage.
