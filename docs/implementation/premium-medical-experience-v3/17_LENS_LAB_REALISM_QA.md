# 17 — Lens Lab V3: realism and motion QA

Evidence (production build, internal harness and public pages, Chromium on a Windows GPU through ANGLE):

- Before: `evidence/lens-lab-v3/before/_sheet-{d,m}-{en,ar}.jpg` (base `dd20f5d`).
- After: `evidence/lens-lab-v3/after-final/_sheet-{d,m}-{en,ar}.jpg` — same matrix: desktop 1366×900 and phone 390×844,
  English and Arabic, monofocal and trifocal, near / intermediate / far, day and night (48 frames each).
- Motion: `evidence/lens-lab-v3/after-final/motion/_sheet-motion-{d,m}.jpg` — the picture at scene times 0, 4, 8 and 12 s
  (day, night), comparison at 4 and 8 s, the near view at 4 and 9 s.

- Final re-capture after the walker/lamp review fix `56b0c79`: `evidence/lens-lab-v3/after-final/` (sheets and motion sheets; sheets cover monofocal and trifocal x near/intermediate/far x day/night, 12 frames each) and the interaction video `evidence/lens-lab-v3/after-final/video/` (`node scripts/lens-lab-video.mjs <dir> 4711 motion=1`). The earlier `after/` sheets and `video/` clips predate `56b0c79` and are kept as history.
- Seen in the final night frames (t = 0, 4, 8, 12 s, desktop): no lamp halo appears through the corner building on either side; the pedestrians stay on the pavements and none overlaps a car at those times. Judged by eye at 696x436 stills; not a pixel measurement.

Commands: `LENSES=monofocal,trifocal DISTS=near,intermediate,far node scripts/lens-lab-shots.mjs --matrix <dir> 4711`;
`VIEWS=d,m node scripts/lens-lab-motion-shots.mjs <dir> 4711 0,4,8,12 "lighting=day"` (and the other queries listed);
`node scripts/contact-sheet.mjs <dir> <sheet.jpg> 6 <tileWidth> <tag>`. Individual frames are not committed (size);
the sheets are.

## 1. What changed in the picture

| Area | Before (PR #8 verdict) | After |
|---|---|---|
| Motion | Only the camera moved | Traffic, pedestrians, palm fronds and the phone chat move on one scene clock |
| Traffic | Parked and static cars | Eight moving cars on two lanes turning through a side street; contact shadows and lamps move with them; light pools ahead of oncoming cars at night |
| Pedestrians | Capsule figures | Articulated figures (head, torso or robe, limbs, feet) with 1.55–1.88 m heights and a walking gait; some stand |
| Street layout | Continuous building rows | A side street beyond the zebra crossing, with split pavements and kerbs |
| Palms | Static | Fronds sway slowly (two frequencies, ≤ 0.046 rad) |
| Phone | Static chat | A typing indicator, then a new message, on a 24 s cycle |

Checked in the motion sheet: cars are in different places at 0, 4, 8 and 12 s; night frames show moving head and tail
lamps through the existing halo model (a lamp fades out where its car is hidden behind the corner buildings and over
the last 30 m at the far end of a route, so no halo shows through a building or pops in the haze); the chat shows the new message at 12 s; both comparison halves show the same
moment. Paused, two frames 0.3–0.6 s apart are pixel-identical (test).

## 2. Determinism and control

- Same scene time → same picture (test: 5 s → 9.5 s → back to 5 s is pixel-identical; a lighting round trip at the same
  time is identical too).
- Comparison: each half equals that lens shown alone at the same scene time, pixel for pixel.
- Play/Pause on the picture (its label says what a press does). Reset returns the clock to 0 and keeps the
  visitor's choice: a paused scene stays paused (WCAG 2.2.2), a playing one goes on playing.
- Reduced motion: the scene starts still even if motion is requested; Play remains available. Turning "reduce
  motion" on while the page is open pauses the scene.
- A device that cannot keep up: the motion frame rate steps down (30, 20, 12 fps) and then pauses, with a spoken
  note ("Scene motion paused to keep this device responsive"). Single long hitches (over 250 ms) are ignored and the
  median frame interval decides.
- Hidden tab and offscreen: no scene time passes; on return the clock continues without a jump (< 1 s after the
  1.2 s hidden test).
- Automated browsers start paused so tests and evidence stay deterministic; `?motion=1` opts in.

## 3. Verdict (honest)

Materially more alive than the baseline: the street now moves the way a street does, the people read as people at
the distances they are seen, and the phone is live. **It is still a stylised real-time scene, not a photograph.** The
remaining gaps:

- Clean procedural materials: facades, road and cars lack grime, wear and fine geometry.
- Pedestrians are simple shapes with no faces or cloth simulation; acceptable at 20 m and beyond, plain up close.
- Walkers wait at the kerb of the side street until the cars leave a gap (review 2026-12-08: they used to cross
  through the cars). Checked every 0.1 s over 300 s: no walker within 1.2 m of a car centre or inside a car's
  outline (closest 2.2 m over 30 min). Waiting is short (at most about 3 s) and only at the two kerbs.
- The laptop (intermediate layer) has no live content.
- Lighting is the existing model (no global illumination); night shadows are static.

Owner acceptance of the realism level remains open.
