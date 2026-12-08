# 20 — Cataract simulator quality benchmark

The cataract simulator (`src/cataract-sim/`) is the quality bar for every other procedure simulator
(`src/surgical-sim/`). It was not changed in surgery-v3: `git diff ab9f41d -- src/cataract-sim` is empty, so its output
is unchanged by construction. The cataract specs were re-run to confirm it (see 25).

## Why the cataract simulator reads as stronger

1. **The instruments are real objects, not markers.** The keratome, forceps, phaco handpiece and lens injector are lathe
   profiles (`lathe.js`) with ridged handles, metal shafts and a working tip. Each has its tip at the local origin and
   its body along +Z, so posing an instrument is one call (`poseInstrument`). Before surgery-v3, the other simulators had
   two primitive tools (a plain injector tube and a plain needle) and translucent cones for laser and light beams.
2. **The instruments obey the anatomy.** `constraints.js` is a pure, deterministic validator. The shaft passes through
   the incision whenever the tip is inside the eye, nothing comes closer than a set clearance to the posterior capsule,
   and the iris never cuts the lens or IOL. Tests run it in Node.
3. **One instrument per action, and only while it acts.** Each stage brings in the tool its text describes, uses it,
   and takes it away along its own axis. Nothing appears or vanishes in mid-air.
4. **The camera frames the act, not the eye.** Each stage has a shot chosen for its subject: incision, rhexis, nucleus
   or bag.
5. **Materials separate tissue from metal.** Satin steel, dark handles and clear plastics sit against warm tissue, so
   the eye picks out the tool at once.
6. **The timeline is a pure function.** Seek, pause, reset and stage jumps give the same picture every time.

## Principles reused in surgery-v3

| Principle | How it was applied to the other simulators |
|---|---|
| Lathe-built, multi-part instruments with the tip at the origin and the body along +Z | `src/surgical-sim/anatomy/instruments.js`: 14 instruments built the same way (ridged handles, steel, titanium, clear plastics, rubber) |
| Bring a tool in along its own axis from outside the frame, then take it out the same way | `travel()` in `procedures/common.js`: the distance along the tool's axis is a pure function of stage progress |
| Only the instrument the stage text implies | each technique declares `tools[variant][stage]`; a test checks every named tool is shown and no unnamed one is |
| Metal reads as metal against tissue | separate instrument material sets: unclipped (`inst`) and clipped by the section plane (`instCut`), both double-sided so the cut shows a solid wall |
| Deterministic state | all instrument poses come from `apply(stage, p, variant)`; nothing depends on frame time |
| Validate geometry where it matters | the existing ICL clearance test still runs; new pure tests check every instrument's size and tip origin |

## Where the benchmark is still ahead

- The cataract simulator validates every instrument path against the anatomy (fulcrum through the incision, capsule
  clearance). The other simulators check presence, size and timing, but not a full path-through-incision constraint for
  every tool.
- The cataract simulator has its own lighting rig and per-stage cameras tuned over several rounds. The other simulators
  share one rig and one camera registry.
