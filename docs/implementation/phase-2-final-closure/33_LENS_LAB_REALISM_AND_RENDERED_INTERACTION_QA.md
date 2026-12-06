# 33 — Lens Lab realism rebuild and rendered-interaction QA

Branch `wt/lens`. Scope: the picture of the vision simulator used by `/lens-lab/` and `/en/lens-lab/`
(`src/vision-sim/**`, embedded by the Lens Lab comparison module on wide screens). The owner rejected the earlier picture
as "extremely unrealistic and visually poor". This is a reconstruction of the visual scene, not a CSS pass.

**Unchanged on purpose:** the optics model is the single source of truth. `src/vision-sim/optics/model.js` and
`optics/params.js` are untouched, `VISION_MODEL_VERSION` stays `vsim-optics-2026.11-r1`, the blur, composite and halo
shaders in `pipeline.js` are untouched, the three depth layers keep their distances (40 cm, 65 cm, 6 m + the subject
distance) and the objects that each distance looks at (phone, laptop lid, road sign) keep their size and place.
`tests/vision-optics.spec.js` (the model contract) passes unchanged.

## 1. Baseline

`evidence/lens-lab-v2/before/` — 160 screenshots of the production build before any change: five lens categories
(standard monofocal, enhanced monofocal, EDOF, trifocal, toric) × near 40 cm / screen 50 cm / intermediate 65 cm / far
× day / night, on a desktop (1366 × 900) and a phone (390 × 844), Arabic and English, all through the shareable URL
(`node scripts/lens-lab-shots.mjs --matrix <dir> <port>`).

What made the old picture look poor: unlit-looking box buildings with one tiled texture, no shadows (nothing sat on the
ground), stair-stepped edges (no anti-aliasing), flat fronds, a phone floating in front of capsule "fingers", albedos
repainted per lighting condition (so dusk and night looked like tinted day), and a clinical instruction text on the
laptop that read as a slide rather than a screen.

## 2. Treatments considered

`evidence/lens-lab-v2/treatments/treatments-A-B-C.png` (same camera, same daylight, no optics applied):

| | Treatment | Realism | Optical interpretability | Mobile cost | Fit with "Premium Medical Editorial" |
|---|---|---|---|---|---|
| A | Painted 2.5D plates (one canvas painting per depth layer, perspective by hand) | Low: no light, no shadows, no reflections; every lighting condition would have to be repainted by hand | Good (layers stay separate) | Lowest | Reads as an illustration, not a view |
| **B** | **3D scene rebuilt with physically based materials, one procedural sky as dome and image-based light, soft sun shadows, multisampled layers** | **High: light, shadow and reflection are consistent across the three layers and the three lighting conditions** | **Best: same camera, same layers, same pipeline; blur stays angle-exact** | Moderate, paid once per change (the scene is static) | A calm, believable everyday view |
| C | Hybrid: 3D phone and laptop over a painted far plate | Inconsistent: the lit near objects do not belong to the flat backdrop | Good | Low | Collage look |

**Chosen: B.** It is the only option where day, dim light and night come from the same scene lit differently (albedos
never change, only light does), which is what makes the lens differences readable as differences in vision rather than
in drawing. It reuses the existing camera and three-layer pipeline, so the optics model and every pixel probe keep
working. Its cost is paid only when the view changes; an unchanged view still costs one composite pass.

## 3. What was built

### Scene (procedural, original; no downloaded images, models or fonts)

- `src/vision-sim/scenes.js` — composition and light only: palettes (light per condition; surface colours constant),
  localised scene text, `buildScenes()` returning `{ scenes, targets, lights, dispose }`. `targets` are invisible planes
  around the phone, laptop lid and road sign (same sizes as before); the closer view and the tour frame them.
- `scene/sky.js` — one procedural equirectangular sky per lighting (gradient, sun or moon, clouds, stars), used as the
  sky dome and prefiltered (PMREM) into the environment light of all three layers.
- `scene/street.js` — distance layer: a city street seen from a café terrace. Mixed-use buildings with framed windows,
  sills, balconies, split air-conditioning units and roof water tanks; shopfronts with lettered fascias (Arabic /
  English), glazing with interiors and striped awnings; interlocking pavers, kerbs, road markings, a zebra crossing with
  a signal; date palms; street lamps; parked sedans (nothing in the scene moves; only the camera moves, in the guided tour) with bevelled bodies, glasshouses and wheels; the overhead
  direction sign on a box truss (the far reading target, same size and place); a hazy skyline. Night and dim light: lit
  windows (each lamp a different warm tint), lit shopfronts, lamp light on the street, car lamps. The static layout is
  seeded, independent of lighting and language, merged into a few geometries per material and cached.
- `scene/table.js` — intermediate layer: oak café table, glazed cup and saucer, a laptop with aluminium shell, individual
  keys, trackpad and glass bezel, showing an ordinary web page.
- `scene/phone.js` — near layer: a phone (graphite frame, glass front reflecting the sky) held in the right hand,
  showing a message conversation with legible text. 2026-12-03: the hand holds the phone low, just below the picture
  (the picture shows 17° below the line of sight); up close its simple shapes read as rubber, not skin.
- `scene/kit.js` — resource tracking, seeded noise, canvas textures (drawn once per page; lettered pictures keyed by
  the fonts they were drawn with), a per-simulator texture / environment / layout cache. The page-wide picture cache is
  bounded (96 pictures) and freed when the last simulator on the page is destroyed.

### Realism pass 2 (2026-12-03, after the independent review)

All seeded and deterministic; no new asset, no network; `scenes` chunk 42.5 KB → 47 KB.

- Skyline: towers have real-size facade UVs (48 m × 96 m per texture tile, 4 m floors) and a different part of the
  facade each. After dark rooms are lit in runs along a floor, many floors stay dark, and each run has its own colour
  temperature and brightness (the earlier texture stretched one dot grid over every tower: a "starfield" look). The
  night sky keeps only the brighter stars of a light-polluted city sky (≈ 420 candidates, thinning towards the horizon).
- Shopfronts: the shop interior is shown at its real size (one picture per ≈ 4.5 m, a different part for each shop),
  glazing is split into bays by mullions and a transom with a doorway; about one shop in five is shut behind a roller
  shutter (so the ground floor is no longer one continuous glowing strip at night).
- Palms: each trunk leans its own way; crown size, frond count and height vary; spacing jitters and the odd tree is
  missing. Cars: hatchback, sedan and SUV proportions.
- Street life: 16 simple pedestrians on the pavements (trousers and shirt, or a long robe), each with its own height,
  heading and colours, with contact shadows. Silhouettes only (no faces, no animation).
- Near field: the café terrace ends ≈ 4 m away in a planter with a clipped hedge (distance layer; 4 m vs 6 m is a
  0.08 D difference, negligible for the far blur). It separates the table from the street at the picture's edges.
- Phone layout (portrait phones ≤ 480 px): the tour and enlarge buttons stack on the left edge over the facades instead
  of covering the phone in the lower right; "Whole scene" and the stack avoid each other and the road sign.

### Rendering and resource management (`pipeline.js`, `index.js`)

- Source layers are multisampled (4×, clamped to the device) — no stair-stepping. Blur, composite and halo passes untouched.
- Soft shadow maps, drawn once per scene (`shadowMap.autoUpdate = false`), not on framing or optics changes.
- One light rig per layer for every lighting condition, so all conditions share the same shaders; shaders are compiled
  in parallel (`compileAsync`) while the loading note shows; replaced scenes are freed only after the new ones are drawn,
  so their shaders are reused instead of recompiled. Measured on the dev machine: a lighting change went from ≈ 3.1 s
  (first version of this rebuild) to ≈ 45 ms (build 20 ms + draw 25 ms); first visit to a new lighting ≈ 200 ms.
- Leak found by the new tests and fixed: each rebuild left two shadow-map render targets behind; lights are now
  disposed with their scene (texture count steady over repeated lighting / language cycles).
- Adaptive quality ignores frames that redrew the scene layers. (Correction 2026-12-03: this change alone did **not**
  make the exact-pixel reload test stable — see §7 for the real cause and fix.)
- Context loss: on restore the cache (environment maps lived on the lost context) is dropped and the scenes rebuilt.

### Controls and interaction (`ui.js`, `index.js`, `i18n.js`, `styles.css`)

- Simple Mode (default) shows the picture, the distance row (40 / 50 / 65 cm / far), **four focusing designs**
  (standard monofocal, enhanced monofocal, EDOF, trifocal) and lighting (day / dim / night). Enhanced monofocal moved up
  from More settings: it is a category of its own, distinct from both monofocal and EDOF.
- **Toric** stays a switch on the chosen design (More settings), never a fifth focus profile. New: a link opened on a
  toric lens without eye settings assumes the same illustrative 1.5 D astigmatism as the switch, so it shows what the
  correction removes; without astigmatism a toric version renders identically to its design (tested).
- **Guided tour** (button on the picture, beside Enlarge): near 40 cm → 50 cm → 65 cm → far. The camera glides to each
  object in 1.4 s and rests 2.6 s; play / pause / resume / replay; any distance, situation, Reset or "Whole scene"
  choice hands control back. Reduced motion: no glide, a 3.6 s rest. While two lenses are compared the camera never
  moves (whole scene; turning the comparison on stops a running tour). The tour advances with drawn frames only, so it
  pauses by itself off screen or in a hidden tab. Presentation only: the optics of each step are exactly those of the
  same distance chosen by hand.
- Comparison keeps one camera for both halves (one WebGL context; no second context on phones).
- The ocular-surface (dry eye) education on `/lens-lab/#ocular-surface` is untouched (it lives in `main.js`).

## 4. Physician review items (no clinical claim added)

| # | Change | Before | After | Why |
|---|---|---|---|---|
| W-1 | Laptop screen text | Post-operative instructions ("Use your drops as your doctor advised", "Avoid rubbing the eye for a few weeks", "Wear the eye shield while sleeping") | A neutral weekend-in-town web page | Removes un-reviewed post-operative advice from a picture that is not about aftercare |
| W-2 | Phone screen text | Follow-up appointment reminder | A neutral conversation arranging coffee | Same; everyday reading material |
| W-3 | Guided tour labels | — | "Guided tour: near to far" / "Pause the tour" / "Resume the tour" / "Replay the tour" (Arabic equivalents) | New control; describes navigation only |
| W-4 | Toric link default | `?lens=toric` with no eye settings showed no astigmatism (toric = monofocal) | assumes the illustrative 1.5 D already used by the Toric switch and the Lens Lab comparison | Consistency; the existing toric note explains the assumption |
| W-5 | Enhanced monofocal in the simple row | in More settings | beside monofocal, EDOF, trifocal | Five categories made visible; lens names and level wording unchanged |
| W-6 | Tour progress spoken (2026-12-03) | the `tourStep` string existed but was never used | one polite live-region message per step, e.g. "Tour: Near, 40 cm" / "الجولة: قريب، ٤٠ سم" (existing distance labels) | Accessibility; navigation wording only, pending review with W-3 |

The disclaimer, the "qualitative / educational" labelling, the level wording and every number shown are unchanged.
No claim about spectacle independence, night vision or acuity was added.

## 5. Tests

New (in `tests/vision-sim.spec.js`, GPU layer): every lens × distance renders and each object's rendered sharpness
follows the model's sharpness order between lenses; unchanged optical state gives an identical frame (and a change and
back gives the same frame again); day / dim / night; toric identical to its design without astigmatism and sharper with
it; toric link assumption; comparison with one camera; guided tour (glide, pause, steps, replay, hand-over), tour with
comparison and with reduced motion (no camera motion), tour paused while hidden; Reset; shaders reused and resources
steady over lighting / language cycles; 6 × mount / destroy across lightings and languages; controls on screen with the
picture at 360 × 800, 390 × 844 and 844 × 390.

Existing assertions updated because the behaviour was intentionally replaced (no threshold weakened):
`lens-lab-distance.spec.js` reach count 12 → 13 (four designs); keyboard arrows (`lens-lab-mobile.spec.js`,
`vision-sim.spec.js`) now pass Enhanced before EDOF; the "other lens types" and "rapid switching" tests no longer look
for Enhanced in More settings. The phone-region pixel bounds of `lens-lab-recovery.spec.js` and the contrast check of
`lens-lab-distance.spec.js` are unchanged; the scene was adjusted to them (phone body the size of the earlier case, the
thumb low on the screen, a coloured app bar), never the other way round.

Command: `PW_PORT=4681 PRERENDER_PORT=4686 npx playwright test tests/lens-lab.spec.js tests/lens-lab-mobile.spec.js
tests/lens-lab-distance.spec.js tests/lens-lab-jump.spec.js tests/lens-lab-recovery.spec.js tests/vision-sim.spec.js
tests/vision-optics.spec.js tests/vision-review.spec.js --workers 2` (Windows, Chromium on the GPU via ANGLE/D3D11).
Result: see §7.

## 6. Evidence

- `evidence/lens-lab-v2/before/` and `after/` — the same 160-view matrix, same script, camera and light.
- `evidence/lens-lab-v2/treatments/treatments-A-B-C.png`.
- `evidence/lens-lab-v2/tour/` — frame sequence of the guided tour (desktop, English; phone, Arabic).

## 7. Results and open risks

### Correction (2026-12-03)

The 2026-11-30 entry here recorded "214 passed, 0 failed" and said the exact-pixel reload problem was fixed by making
adaptive quality ignore scene-drawing frames. The independent review showed that was not true: on `5663b69`,
`npx playwright test tests/lens-lab-mobile.spec.js -g "rapid repeated" --repeat-each=3 --workers 1` failed 2 of 3
(baseline `d8fd3bf`: 3 of 3 passed). The rebuild had added nondeterminism; the earlier green run was luck.

**Root cause (measured, not guessed).** A diagnostic copy of the test saved both pictures and diffed them: in 3 of 4
runs the reload differed from the tapped state by exactly 30,961 pixels (max channel difference 89), and only in the
600 / 700-weight lettering (road sign, laptop headline, shop names, phone header); everything else was bit-identical,
and two grabs of the same state were always identical. The scene's canvas lettering used the page's IBM Plex faces,
which `style.css` declares with `font-display: optional`: a face that arrives after the short block period is never used
for that page view, so a canvas sometimes drew the bold lines with a synthesised bold, depending on download timing.
The texture cache key (`document.fonts.status`) could not tell the two apart. Awaiting `document.fonts.load()` on the
page faces did not help (still 3 of 6 failing), which confirms the `optional` mechanism.

**Fix** (`scenes.js`, `scene/kit.js`, `index.js`): the scene declares its own `FontFace`s on the same files (served
from the browser cache), loads them before the first build (bounded wait, 1.5 s), keys lettered textures by which of
those faces have loaded, and rebuilds once if they arrive later. The page's typography is unchanged.

### Results (2026-12-03, Windows 11, Chromium on the GPU via ANGLE / D3D11, production build, branch `wt/lens`)

| Command (`PW_PORT=4781 PRERENDER_PORT=4786`) | Result |
|---|---|
| `tests/lens-lab-mobile.spec.js -g "rapid repeated" --repeat-each=10 --workers 1` after the font fix | 10 passed |
| same, after the scene changes | 10 passed |
| same, on the final code | **10 passed** |
| `tests/vision-sim.spec.js tests/lens-lab-mobile.spec.js tests/lens-lab-distance.spec.js --workers 2`, first run | 129 passed, 1 failed |
| same, after the first fix below | 130 passed, 0 failed (5.3 min) |
| same, after keeping the caption's width limit (the failure came back: a taller caption left no room) | 129 passed, 1 failed |
| same, final code (the stack becomes a row on a short picture) | **130 passed, 0 failed** (6.5 min) |
| `tests/lens-lab.spec.js tests/lens-lab-recovery.spec.js tests/lens-lab-jump.spec.js tests/vision-optics.spec.js tests/vision-review.spec.js --workers 2` | 84 passed, 0 failed (2.5 min); final code: **84 passed, 0 failed** (2.5 min) |

The one failure of the first run was real: after the tour / enlarge buttons moved to the left edge on portrait phones,
"Whole scene" at 320 × 640 (Near) lost its left-hand spot and covered 11.8 % of the phone (limit 8 %). `placeWhole()`
now lets "Whole scene" take the top-left corner and moves the button stack under it (as a row when a column would reach
the caption); the assertion is unchanged.

New assertions (none removed or loosened): the picture and the lens, distance and lighting rows are inside the
viewport together at 360 × 800, 390 × 844 and 844 × 390; each tour step is announced in the polite live region.

After-evidence regenerated with `node scripts/lens-lab-shots.mjs --matrix`: 160 / 160 views, 0 console errors
(`evidence/lens-lab-v2/after/`; phone views re-shot after the caption fix), and the tour sequence
(`evidence/lens-lab-v2/tour/`). Bundle: `scenes` chunk 42.5 KB → 47 KB.

### Open risks

(1) GPU-to-GPU variation in the pixel probes (run only on this Windows / ANGLE machine); (2) first-load shader compile
time on low-end phones; (3) 4× MSAA source layers cost memory on phones; (4) real-device checks (iOS Safari, a
mid-range Android) still needed before release; (5) on portrait phones the left-hand button stack moves (0.2 s) when
the closer view changes, also during the tour; (6) realism: still a stylised real-time scene, not a photograph —
pedestrians are static silhouettes, the hedge and palms are alpha cards, materials are plain PBR without a photographic
grade; (7) the scene lettering now waits up to 1.5 s for its fonts on a cold, slow connection (the loading note shows).

2026-12-03, PF-01 (`1b3ebdb`, `87b3efb`): the first build is now made in short slices, with a picture worker. The pictures are unchanged. Phones and tablets with a coarse pointer, and windows under 520 px wide, get a lighter texture tier: road, paver and oak textures at half size. This is an intended small difference in the picture, fixed per session. A 3 s watchdog falls back to the page if the picture worker stops answering (`2b52b09`).
- Throttled phone first picture: 7.2 s -> 2.6 s. `/lens-lab/` TBT: 6.6 s -> 1.1 s. Desktop first picture: 1.9 s -> 1.0 s.
- Scene fonts now load together with the 3D code, which eases risk (7).
- No optics, blur, distance or clinical content changed; nothing new for physician review.
- Details are in `17_PERFORMANCE_RESULTS.md` ("PF-01 fix").

## Evidence kept in Git (2026-12-03)

The 160-view before and after matrices are kept as labelled contact sheets. Each sheet has rows for the five lenses and columns for the four distances:
- `evidence/lens-lab-v2/{before,after}/_sheet-{d|m}-{en|ar}-{day|night}.jpg`, where `d` is 1366x900 and `m` is 390x844.

The tour frames and treatments are kept as they are. The single frames are archived outside Git in the private review folder; `scripts/lens-lab-shots.mjs` regenerates them.

## Independent reviews

- Sonnet `cross-model-reviewer`, first pass (d8fd3bf..5663b69): one blocker, a nondeterministic end state after rapid taps (2 of 3 failed). Fixed in b2682ec; see the root cause above.
- Sonnet `cross-model-reviewer`, second pass (5663b69..d2cc140): **OK to merge**.
  - Results: 130 passed, and "rapid repeated" 5 of 5.
  - The font fix is sound and CSP-safe. The scene code is deterministic, with no `Math.random` or `Date`.
  - The `pipeline.js` change (4x MSAA source layers, static soft shadows, `compileAsync`) is display quality only. Optics and blur math are unchanged.
- Visual verdict from both reviewers and the orchestrator: materially more realistic than before, but still a stylised real-time scene, not a photograph. Owner acceptance of the realism level is still open.

## Screen capture: motion, lens switching and distances (18.9, 2026-12-05)

`scripts/lens-lab-video.mjs` records the production build on a desktop (1366x900, English) and a phone (390x844, Arabic):
distances near 40 cm → screen 50 cm → intermediate 65 cm → far with the standard monofocal; then, at 50 cm, monofocal →
enhanced → EDOF → trifocal; then the guided tour near → far.
- `evidence/lens-lab-v2/video/lens-lab-desktop-en.webm` (39 s) and `lens-lab-phone-ar.webm` (35 s), re-encoded VP9 for Git (1.2 MB together); full-size recordings in the private evidence archive.
- `evidence/lens-lab-v2/video/_sheet-desktop-en.jpg`, `_sheet-phone-ar.jpg`: one frame every 2.5 s.

Orchestrator inspection: loading state, then every distance and lens change shows in the picture, the caption and the selected button; the tour glides between the four targets and ends on far with a Replay button. Frames caught mid-cross-fade (220 ms) show the previous button fading out; no flashes, clipping or RTL breakage.

Independent comparison against the original baseline (Sonnet `cross-model-reviewer`, frames at 1 fps from both recordings plus the before/after sheets):
- Environment more realistic and better composed than the baseline: **PASS** (awnings, shop lettering, palms, signal, cars, hedge, readable laptop and phone content, lit night shopfronts; baseline: boxy buildings, one tiled texture, floating phone).
- Controlled motion that updates scene state and does not mask the optics: **PASS** (continuous glide near → far; caption and distance button update per step; the on-picture note says the closer view does not change sharpness).
- Optical feedback on lens and distance changes: **PASS with a caveat**. On the desktop, at 50 cm, monofocal < enhanced < EDOF < trifocal is visible. On the phone at 390 px the monofocal / enhanced / EDOF pictures at 50 cm are hard to tell apart; only trifocal clearly differs. The optics model was not changed (it is the physician-review item, 14); the difference is small at that picture size.
- No camera motion while two lenses are compared: **not shown in the recording**. It is covered by tests (comparison stops a running tour; one camera for both halves), not by video.
- Main controls and picture fit together on the phone: **PASS**; the "What are you seeing?" paragraph sits below the booking bar (the in-picture caption carries the same information).
- Minor, recorded for the owner: on phones the caption covers the lower part of the phone / laptop at 50 and 65 cm, and the Tour / Enlarge buttons sit over the laptop; during a glide the white focus box trails the target; the 50 cm "Screen" view frames the phone ("50 cm · phone") while the laptop is the 65 cm target.
- Realism verdict: **better than the baseline, still stylised** (capsule pedestrians, card-like palms and hedge, same-colour cars, clean PBR surfaces, uniform blur). Owner acceptance of the realism level remains open.
