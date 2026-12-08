# 33 — iPhone results (v3)

**Evidence class: browser engine, not device.** Playwright's WebKit build runs on Windows with the iPhone 13 user agent and pixel ratio. It is **not iOS Safari** and not an iPhone. A real-iPhone check needs a URL the device can reach: either the deployed site, or a BrowserStack Local tunnel, which needs a download and the owner's approval. So that check waits for the release decision (Trello #29, #30).

Viewport set-up, as in `tests/journeys/webkit.spec.js`: the host runs at 125 % display scaling, so a 488 px viewport is requested to get a 390 CSS px layout, with mouse input.

## Release GPU layer (WebKit parts)

Run at `d3ca092`, all passed (doc 31):
- `journeys/webkit.spec.js`: the English iPhone journey with both simulators.
- `surgical-sim-webkit.spec.js`: six procedures (start, play, pause, next, language, close).

## v3 features in WebKit (added check, 2026-12-08)

The script is `evidence/webkit/webkit-v3-smoke.spec.js.txt`. It was a throwaway spec and is kept with the evidence rather than added to the suite. Result: **5 passed, 0 failed**, with no page errors and no horizontal overflow on any page.

| Check | AR | EN |
|---|---|---|
| Home band: gallery, research and video previews (band asserted visible: `.fade-in` elements have `visible`, first photo inside the viewport, computed opacity 1; screenshots re-taken) | pass | pass |
| Gallery: viewer opens; zoom button on and off; arrow key; close | pass | pass |
| Research: one h1, at least 15 PubMed/DOI links | pass | pass |
| Videos: at least 5 YouTube watch links | pass | pass |
| Lens Lab: Play/Pause label changes; Compare on and off | — | pass |
| ICL instrument panel: opens right-to-left (AR) or left-to-right (EN); preview draws; close leaves one canvas | pass | pass |

Screenshots: `evidence/webkit/{ar,en}-*.jpg`.

## Observation for the real-iPhone check

In WebKit on Windows, the Arabic word «مطويةً» is drawn raised above the line in the ICL panel: in the stage line and in the injector's purpose. The tanween is the double-vowel mark on its last letter.
- **Chromium** draws the same text on the line (checked at 390 px, same build).
- The stage line with this word is **already on the live site**, so this is not new in v3.
- This is most likely a font-shaping quirk of Playwright's WebKit on Windows. iOS Safari uses a different text engine.
- **To check on a real iPhone:** `/procedures/icl/` → Start → stage 4 → Instruments.

## Not done

- No real iPhone and no iOS Safari.
- No touch gestures in WebKit (host scaling makes touch input drift). Touch behaviour is covered by the Chromium runs and the Android Emulator (doc 32).
