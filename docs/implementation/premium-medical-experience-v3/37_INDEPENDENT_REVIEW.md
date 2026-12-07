# 37 — Independent reviews (v3)

Each build was reviewed by a model other than the one that wrote it (doc 02). The reviewers were read-only.

## UI v3 (Opus build → Sonnet review → Sonnet fixes → Opus review)

- Sonnet review (2026-12-07): no blockers.
- The should-fix items were fixed in `ce8d9b5`:
  - phone gallery plates now use the full width;
  - double-tap zoom works on touch, and a swipe or pan never triggers it;
  - the `homeSafe` wording says it is an engineering assessment, not an approval;
  - the DOI button label and video still details.
- Opus (orchestrator) reviewed `ce8d9b5`:
  - `dblclick` is ignored unless the last pointer was a mouse;
  - a tap counts only if it is short (under 300 ms) and still (at most 10 px), on pointerup;
  - the wording is accurate.
- One follow-up: `alt=""` on video stills broke the existing rule "every image carries alternative text" (`phase1-pages`). Restored a short real alternative ("Still from the video") in `566dba8`; the test was not changed.

## Lens Lab V3 (`wt/lens3`, Opus → Sonnet review, 2026-12-07)

Verdict: **MERGE AFTER FIXES**.

**Confirmed:**
- The optics are byte-identical to the base: `optics/`, `VISION_MODEL_VERSION`, the shader and blur math, the layer distances and the targets.
- No dependency, network, eval or CSP change.
- Reduced motion and automated browsers start still. A hidden tab never makes the clock jump.
- Shadow maps are not redrawn for motion.
- The two changed test expectations are honest.

**Should-fix (sent back to the builder):**
1. A walker and a car share the side-street junction. In model sampling, 42 car–person pairs came within 1.4 m, the closest at 0.06 m, one within the first second.
2. Hundreds of small objects are created per frame on the 30 fps motion path.
3. Car-lamp glare is drawn without a depth test, so it shows through the corner building and pops near the far end of the road.
4. Some tests cannot fail on what they claim to protect. Missing:
   - a disposal count;
   - the offscreen pause;
   - focus return;
   - a person–car distance check.

**Nits also sent:**
- Reset restarts motion the visitor paused (WCAG 2.2.2).
- There is no runtime reduced-motion listener.
- The slow-device auto-pause is silent.
- `aria-pressed` is combined with a changing label.
- The still phone shows 4 of 5 chat messages.

## Surgical simulators (`wt/surg3`, Opus → Sonnet review, 2026-12-07)

Verdict: **MERGE AFTER FIXES**.

**Confirmed:**
- `src/cataract-sim` is unchanged.
- No user-facing setting, gauge, duration or power; illustrative sizes stay in code comments.
- Nothing is marked approved; every changed simulator says it needs re-review.
- The inspector is a modal dialog with a focus trap, Escape, focus restore and a list that works without WebGL.
- No second WebGL context.
- Geometry and materials are freed by the scene teardown.
- The `getState().render` fix is correct.
- The tests only add coverage.

**Should-fix (sent back):**
1. A click in the dialog's own padding closes the inspector. On a phone that is a 14 px edge strip; a drag can also end there.
2. There is no `close` listener, so a native close can leave the preview running.

**Nits also sent:**
- Per-frame allocations in the preview.
- A test that resources return after closing.
- `mainInfo` is not reset.
- The preview canvas description.
- A try/catch in the preview loop.
- The "no pop-in" test name should say it checks the instrument tip.

## Fix rounds

The fixes were checked by the orchestrator (Opus) before each merge.

| Branch | Fix commits | Builder's run | Merged |
|---|---|---|---|
| `wt/surg3` | `ad394da`, `96f5317` | instruments 22/22, surgical-sim + WebKit 63/63 | `799ecf5` |
| `wt/lens3` | `56b0c79`, `d6e7749` | 8 Lens Lab specs, 210/210 | `dd91b10` |

**Surgery fixes:**
- The inspector closes only when both press and release land outside the dialog box, with a test for padding, drag and backdrop.
- `closeInspector()` is idempotent and also runs on the dialog's `close` event and on destroy.
- The preview reuses its vectors and survives a render failure.
- Render stats are reset on teardown and context restore.
- New tests:
  - geometries return to their count before opening;
  - preview frames stop after close;
  - the canvas is described by the hint.

**Lens Lab fixes:**
- Walkers wait at the kerb, timed as a pure function of scene time. Model check: closest walker to car centre 2.22 m over 30 min; CPU test asserts more than 1.2 m over 300 s.
- Pose and route functions write into reused objects.
- Lamp halos fade out of sight behind the corner buildings and over the last 30 m of a route.
- Reset keeps a visitor's pause.
- There is a runtime reduced-motion listener.
- The slow-device pause uses the median, ignores single hitches and is announced.
- `aria-pressed` is removed from Play/Pause.
- New GPU tests:
  - blur keys do not change between scene times;
  - a second identical rebuild round does not grow memory, and `destroy()` returns to 0;
  - focus returns after Escape and Shift+Tab wraps;
  - the clock pauses offscreen.
- The new debug hooks (`blurKeys`, `lastBlurred`) exist only in debug mode (`o.debug`), like the existing ones.
- After the merge, `git diff origin/main HEAD -- src/vision-sim/optics` is empty.

**Open:** the doc 17 contact sheets were not re-captured after the walker change. The stills at t = 0 differ slightly from those sheets.
