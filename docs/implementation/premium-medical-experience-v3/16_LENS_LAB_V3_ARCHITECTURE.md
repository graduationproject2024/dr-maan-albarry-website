# 16 — Lens Lab V3: architecture and the realism decision

Branch `wt/lens3` (from `feat/premium-medical-experience-v3`). Owner request: the Lens Lab street looked stylised and
static (only the camera moved). V3 adds controlled, deterministic scene motion and a simpler patient control set, without
touching the optical model.

## 1. Approaches weighed

| | A. Real-time 3D (extend the current scene) | B. Photographic multi-depth plates | C. Hybrid (photo backdrop + 3D near objects) |
|---|---|---|---|
| Realism ceiling | Limited by procedural geometry and materials | Highest for a still frame | High far away, 3D up close |
| Motion | Native: any object can move on a clock | Needs video plates or cut-outs; parallax breaks when the camera reframes | Backdrop is frozen or needs video |
| Optics integrity | Each depth layer is rendered at its true distance; blur per layer is exact | Photos must be cut into the same three layers with matching scale and perspective for every framing (near, screen, intermediate, far) | Backdrop and 3D layers must match angular sizes exactly |
| Assets / licence | None (procedural) | Needs a licensed or commissioned photo set of a matching street, plus depth masks; Poly Haven/ambientCG have no such street sets | Same licence problem for the backdrop |
| Download / mobile | Current budget unchanged | Large images per lighting state (day, dusk, night) and per framing | Mixed |
| Arabic / English, light/dark | No change | Signs and phone text burnt into photos would need per-language plates | Same |

**Decision: A.** It is the only option that gives real motion (cars, people, trees, live phone content) without new
downloads or licences, keeps the three source layers at their documented distances (so the angular blur stays exact),
and keeps one renderer for both comparison sides. B and C would need a photo set we do not have and cannot license
inside the constraints (no paid assets, CC0 only, no new runtime origins), and frozen photos cannot move. The honest cost:
A stays a rendered scene, not a photograph (doc 17).

Asset-licence register for V3: **no new assets.** Everything added (cars, people, side street, phone chat strip) is
procedural geometry, canvas-drawn textures or existing textures reused (`stucco`). Nothing was vendored into `public/`.

## 2. What changed

Scene art and motion (display only; no optics):

- `src/vision-sim/scene/motion.js` (new, pure, no Three.js): the scene clock's pose functions. Same `t` gives the same
  pose on every device. Traffic: eight cars on two one-way lanes that turn through a side street beyond the zebra
  crossing (`JUNCTION`, z −31.5 to −40 m), so no car ever drives towards the viewer's terrace; one speed per lane, so cars
  in a lane never close up (≥ 40 m apart). Pedestrians: 22 people (seeded), heights 1.55–1.88 m, walking or standing on
  the pavements. Palm fronds: two-frequency sway (≤ 0.046 rad). Phone: a 24 s chat cycle (typing dots, then a new
  message).
- `src/vision-sim/scene/street.js`: the side street (gap in both building rows, pavements and kerbs split, a junction
  road surface), moving cars as instanced meshes per part with per-instance paint, contact shadows that move with each
  car (the shadow maps stay static and are drawn once per scene, so moving objects never re-render shadows), head/tail
  lamps that move with the cars and light-pool beams at dusk/night. Articulated pedestrians (head, torso or robe, upper
  and lower limbs, feet) built on 1.75 m reference proportions with a walking gait (hip and knee swing, counter-swinging
  arms, planted stance foot). These replace the earlier static capsule figures.
- `src/vision-sim/scene/phone.js`: the chat history is static; a small strip texture atlas shows the typing bubble and
  the arriving message. Only the strip's UV window changes, so the screen texture is not redrawn.
- `src/vision-sim/scenes.js`: `animate(t)` poses the street and the phone and reports which source layer moved
  (`distance` and `near` move; `intermediate`, the laptop, has no live content).

Engine (`src/vision-sim/index.js`, `pipeline.js`):

- One scene clock per simulator: `{ t, playing }`. It advances only with drawn frames, capped at 0.1 s per step, so a
  slow frame or a hidden tab never jumps the scene. Motion frames run at 30 fps (20 fps on the lite path); if frames
  are slow the clock steps down to 20, then 12 fps, then pauses (reason `slow`). It never lowers picture quality.
- Per-layer source versions: a moved layer is drawn again and only its blur is redone; the other layers keep their
  results. Shadow maps are not re-rendered for motion.
- Comparison: both halves are produced from the same posed source layers in the same frame, so A and B always show the
  same moment.
- Defaults: motion plays, except with `prefers-reduced-motion` (always starts still, even if motion is requested) or in
  an automated browser (`navigator.webdriver`), where tests and evidence get a still, deterministic picture. Opt-in:
  mount option `motion: true`, harness `?motion=1`, public page `?motion=1`. `?t=<s>` / `sceneTime` start the clock at a
  given time; `controller.setSceneTime(t)` poses the scene at `t` (tests and evidence).
- No render loop when nothing moves: paused motion draws nothing new; the existing offscreen/hidden-tab pause covers
  motion too, and the clock does not advance while hidden.

Patient UX (`ui.js`, `styles.css`, `i18n.js`):

- Primary controls: distance, lens (four designs), lighting, **Compare** (new primary action, `aria-pressed`), More
  settings, Reset. Advanced choices (lens B, toric and astigmatism, slider, situations) stay behind More settings.
- Scene-motion Play/Pause button on the picture (44 px; announces "Scene motion on/paused"; WCAG 2.2.2). Top-right on
  wide pictures; on portrait phones it joins the left-hand stack between Tour and Enlarge.
- Guided tour: each step heads the caption with one short line ("Step 1 of 4 · Reading the phone in your hand" …).
- Enlarged viewer: keyboard focus is trapped inside; closing returns the page to its scroll position.
- All new strings in Arabic and English.

## 3. What did not change

`src/vision-sim/optics/model.js`, `optics/params.js`, `VISION_MODEL_VERSION`, the blur/composite/halo shader math in
`pipeline.js`, the layer distances (40 cm near, 50 cm screen, 65 cm intermediate, far) and the objects each distance
looks at (size and position). The five lens categories are unchanged. See doc 18.

## 4. Evidence tooling

- `scripts/lens-lab-shots.mjs` (`LENSES`, `DISTS` env) — before/after matrix.
- `scripts/lens-lab-motion-shots.mjs` — stills at fixed scene times.
- `scripts/contact-sheet.mjs` — contact sheets of a shot directory.
- `tests/perf-lens-lab.mjs` — scroll-to-first-picture and frame intervals, desktop and throttled phone.
