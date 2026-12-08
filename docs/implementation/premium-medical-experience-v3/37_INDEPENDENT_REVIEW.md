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

## Content: gallery 18 → 30 and research 13 → 15 (`1443104`, `6a3c322`; Opus → Sonnet review, 2026-12-08)

Verdict: **CHANGES NEEDED (content only)**. Read-only review; it also checked R01, R02 and R17 against the public PubMed and Crossref APIs.

**Confirmed:**
- R01, R02 and R17 identifiers, and the page ranges of R03, R04, R08, R12, R13, R15, R18 and R19, match doc 12.
- Held records R10, R11, R14 and R16 have no link, DOI or PMID.
- The lead-author badge shows on R02, R03, R05, R08 and R17; not on R01, whose first author is someone else.
- The 26 new gallery files (480 and 960 px) carry no EXIF or XMP.
- No local path, username or private-folder name in the lines these commits add; photos 16, 17 and U30 are nowhere in Git history.
- No test was weakened.

**Should-fix, done in `504ca16`:**
- Photo-30's "2024" had no stated basis in doc 08. The photo's overlay prints "Saudi 2024 Ophthalmology – The Red Sea", so the year stays. The event is now named as printed, in place of the Red Sea International conference, and the caption says "From …".
- Photo-21: the alt text and the event disagreed. It is now named as printed, like photo-30.
- Photos 24 and 32: the captions claimed participation and "fellow experts", but the people are not confirmed. Both now say "From …". Photo-24's backdrop prints 14–15 January 2023, so it gets that year.
- A new data test guards both rules: photos with unconfirmed people never claim someone spoke or took part, and 25, 31 and 32 stay undated.

**Nits, recorded rather than changed:**
- The R02 and R05 lead-author badges rest on name forms the owner has not confirmed (doc 14; owner item O3).
- Coverage gaps: there is no exact-count test for the gallery (counts come from the data), and no test of the R01/R02 identifiers or the lead-author set.

**Pre-existing, outside v3:**
- `public/images/doctor-portrait.jpg` carries Exif and XMP segments (Photoshop strings, no GPS).
- Twelve older tracked files contain a local user path. They are Playwright `results.json` files, `MOBILE_TEST_ENVIRONMENT.md`, and docs and generator scripts in `premium-experience-reconstruction`. All are already on `main`; recorded in doc 29 for the owner.
