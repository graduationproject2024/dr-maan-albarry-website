# 33 — iPhone results (v3)

**Evidence class (sections up to "Observation"): browser engine, not device.** The real-iPhone check on the live site is in its own section below. Playwright's WebKit build runs on Windows with the iPhone 13 user agent and pixel ratio. It is **not iOS Safari** and not an iPhone. A real-iPhone check needs a URL the device can reach: either the deployed site, or a BrowserStack Local tunnel, which needs a download and the owner's approval. So that check waits for the release decision (Trello #29, #30).

Viewport set-up, as in `tests/journeys/webkit.spec.js`: the host runs at 125 % display scaling, so a 488 px viewport is requested to get a 390 CSS px layout, with mouse input.

## Release GPU layer (WebKit parts)

Run at `e0d2410`, all passed (doc 31):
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

## Real iPhone on the live site (2026-12-09)

**Evidence class: real device.** BrowserStack Automate (free plan), **iPhone 17 Pro, iOS 26.6, Safari**, driven through WebDriver. Live site at `d324f4c`. Two sessions; both marked passed on the BrowserStack dashboard (build "live d324f4c").

| Check | Result |
|---|---|
| Home `/` (AR): first screen | renders; portrait, name, booking bar |
| Home band: gallery preview (featured photo and two tiles), "Explore the gallery (30)" | visible; photos load |
| Home band: video preview, "Watch on YouTube" | visible; still loads |
| `/gallery/` | 30 thumbnails |
| Gallery viewer: tap photo 2 | opens at "2 / 30"; focus on Close (focus ring shown) |
| Gallery viewer: Next | "3 / 30" |
| Gallery viewer: browser Back while open | **viewer closes; the page stays on `/gallery/`**; focus back on the photo that opened it |
| `/procedures/icl/` (AR): Start | WebGL eye scene draws (cross-section, iris, lens) |
| ICL stage 4 «العدسة تدخل مطويةً ثم تنفتح» | **the tanween of «مطويةً» sits on the word**, in the stage card and in the stage list (zoomed crops `11-tanween-*.jpg`). The raised mark seen in Playwright WebKit on Windows does not occur in iOS Safari. |
| Instruments (stage 4) | dialog opens; 3D preview of the injector draws; tanween correct in the dialog title and the purpose text |
| Browser Back while the Instruments dialog is open | leaves the ICL page (goes to the previous page). See note below. |
| `/lens-lab/` (AR) | scene draws in full: road sign, laptop page, phone chat, building fronts; scene motion playing |

**Note: Back with the Instruments dialog open.** The gallery viewer adds a history entry so Back closes it (doc 10). The Instruments dialog, like the older figure dialog, does not; Back leaves the page. This was never specified for the inspector, so it is recorded as a behaviour difference, not a defect. On a phone the dialog fills the screen, so a user may expect Back to close it. Owner decision.

**Decided 2026-12-12:** the owner chose that Back closes the Instruments dialog, as in the gallery viewer. Changed in `src/surgical-sim/ui/shell.js` with a test in `tests/surgical-instruments.spec.js`; doc 23. The iPhone row above is the result before the change and has not been re-run on an iPhone.

**Observation (not iPhone-specific):** in the home video preview, the Arabic description that contains "(Ahmed CTS)" and "(Double-Flanged Fixation)" wraps with the brackets split across lines. This is ordinary bidirectional text wrapping and looks the same in any browser.

Evidence: `evidence/real-devices/2026-12-09/iphone17pro-ios26/` (JPEG, from the device screenshots).

**Not done on iPhone:** English pages, touch gestures (swipe, pinch), VoiceOver.

## Not done

- Before 2026-12-09: no real iPhone and no iOS Safari. Since then: the real-iPhone check above.
- No touch gestures in WebKit (host scaling makes touch input drift). Touch behaviour is covered by the Chromium runs and the Android Emulator (doc 32).
