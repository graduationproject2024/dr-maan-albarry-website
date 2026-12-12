# 23 — Instrument inspector

An optional panel in every procedure simulator that names the instruments the simulator draws, says in one line what
each is for, and shows a small model of it that the viewer can turn. The panel is hidden by default and never opens
by itself.

## Where it is

- Button **"الأدوات المستخدمة" / "Instruments"** in the stage bar (`.ssim-insp-open`) shows the number of instruments
  in the current stage. Its accessible name is "Instruments (n)" and it has `aria-haspopup="dialog"`.
- The button is hidden when the whole technique draws no instrument (the keratoconus explanation tab).
- Code: `src/surgical-sim/ui/shell.js` (dialog and keyboard), `src/surgical-sim/core/preview.js` (preview rendering),
  `src/surgical-sim/core/engine.js` (`act('inspector', …)` and `getState().instruments`),
  `src/surgical-sim/ui/styles.css`.

## Content

- **This stage** group first: the instruments named for the current stage. If there are none, a line says so.
- **In other stages of this procedure** group after it: every other instrument used in the current technique.
- Each item shows the name in the page language, the name in the other language beside it (marked with its own `lang`),
  and a one-line purpose. Names and purposes come from the catalogue (22). They contain no settings or sizes.
- A footnote says the instruments are generic and simplified for education, are not any surgeon's own instruments, and are awaiting medical review.

## Preview without a second WebGL context

The preview uses the viewer's own renderer. It draws the chosen instrument into a scissored corner of the main canvas,
copies that corner into a plain 2D `<canvas>` in the dialog, and re-renders the main scene in the same task, so the
viewer never shows the preview. The preview's lights mirror the main light rig, so it reuses the main shader programs.
It holds no geometry of its own beyond the instrument it is showing, and it is disposed when the dialog closes.

- The preview canvas is in the page only while the dialog is open with 3D available. It has `role="img"`, a name
  for the chosen instrument, and is described by the hint text.
- Turns slowly by itself unless the user prefers reduced motion. Drag, or use the arrow keys on the focused preview,
  to turn it. Use `+`/`-` or the zoom buttons to move closer to the working tip.
- Without WebGL (written fallback), the dialog still opens with the full list. The preview is hidden.

## Accessibility and mobile

- Native `<dialog>` opened with `showModal()`: the background is inert, and Tab and Shift+Tab are kept inside the
  dialog.
- Esc, the close button or a click on the backdrop closes it. A click in the dialog's own padding, or a drag that
  only ends outside it, does not. However the dialog is closed (including `dialog.close()` from script), the same
  clean-up runs once: the preview stops, its canvas leaves the page, and focus returns to the Instruments button.
- The browser Back button closes it and the page stays (owner decision, 2026-12-12), as in the gallery viewer: the
  open dialog owns one history entry. Closed any other way, that entry is removed again, so the next Back leaves the
  page as usual. It is removed only while it is still the current entry: after a jump several pages back (the Back
  button's history list), the site's router has already left the page, and stepping back again would go one page too
  far.
- Opening pauses playback; the timeline position is unchanged, so the simulator state is the same after closing.
- Arabic pages are right-to-left, with the Arabic names first.
- At 640 px wide or less, and on short landscape screens, the dialog fills the screen. The close button and list items
  are at least 44 px tall.

## Tests (`tests/surgical-instruments.spec.js`)

- Hidden by default; opens as a modal; lists the stage instrument first, with names in both languages.
- Focus goes to the first item, stays trapped over 12 Tab presses and Shift+Tab, and returns to the button after Esc
  and after the close button.
- The preview draws a real object (pixel variance), changes instrument and turns with the keys, and zooms.
- No new WebGL context is created by opening, using and closing it; the viewer keeps exactly one canvas.
- Closing releases the preview's GPU geometry (`render.geometries` returns to its value before opening) and no
  preview frame is drawn afterwards (`instruments.previewFrames` stops growing).
- A click in the padding and a drag ending outside keep it open; a backdrop click closes it; `dialog.close()` from
  script cleans up and restores focus.
- Back closes it, cleans up, restores focus and keeps the page and its URL; after Esc, the close button or the backdrop
  its history entry is gone; re-opened, Back closes it again.
- Inside the site (client-side pages): after Esc, Back goes to the previous page; with the dialog open, a jump two
  entries back lands on the page chosen and `history.back()` is not called (without the guard the test fails: the
  visitor ends on `about:blank`).
- Every technique of every procedure lists exactly its own instruments; a stage without instruments says so.
- Arabic: right-to-left with the expected Arabic and English names.
- 390 × 844 and 844 × 390: the dialog fits the screen, has no sideways overflow, and its controls are at least 44 px tall.
- Without WebGL: the list opens from the written fallback, and the preview is hidden.
