# Mobile device results

- Emulated (Playwright Chromium + WebKit, 320–430 px, landscape, touch, 125–150 % text): part of every full run; the current result is in 19 (run 3 on the release candidate).
- Earlier real/cloud evidence (live build 9e1773f, 2026-11-17): BrowserStack iPhone 15 iOS 26.6 Safari, Pixel 8 Android 14 Chrome; Android Emulator 24/24 and 37/37 — not valid for this build.
- **Not done for this build:** real iPhone / Android. Cloud devices reach only the public site (needs a deploy) or a tunnel; BrowserStack minutes need the owner's OK.

## Android Emulator on the pre-Phase-3 branch (2026-12-05 / 06) — OS SIMULATOR evidence class
Real Chrome for Android inside an official Android Virtual Device, driven with OS-level touch, hardware Back, rotation and Home (adb), read through Chrome's DevTools socket. **Not a physical phone.** Production build served locally (`vite preview`, `adb reverse`). App code per row below: `d9b75e0`, or `a2d7109` for the mid-range journeys (`a2d7109` changed only `src/vision-sim/styles.css`, the CL-15 pointer-focus margin; the high-end AVD was not rerun after it, its Lens Lab taps already moved the page 0 px).

| AVD | Android / Chrome | GPU | Journeys (Lens Lab, cataract 3D, navigation) | All procedure simulators (6 + hardware Back) |
|---|---|---|---|---|
| `phase2_highend` (Pixel 7 profile, 1080×2400 @ 420 dpi, 4 GB; 412×783 CSS px) | 14 / 113.0.5672.136 | Emulator GLES translator on RTX 2060 | **26/26** (code `d9b75e0`), 0 console errors | **37/37**, 0 errors |
| `phase2_midrange` (Pixel 4a profile, 720×1600 @ 320 dpi, 2 GB; 360×652 CSS px) | 14 / 113.0.5672.136 | same | **26/26** (code `a2d7109`, after CL-15), 0 console errors | **37/37** (code `d9b75e0`), 0 errors |

Covered: Lens Lab taps on lens, distance and lighting choices, More settings, Reset, rotation both ways; cataract 3D start (8.8 s tap-to-active incl. adb latency), walkthrough, pause, stage 5, scrubber drag, one-finger swipe scrolls the page, Explore + drag rotates, Home and back (WebGL context kept), landscape with the viewer open; in-site link, Android Back and full navigation away + Back restore the reading position (y=1530 → 1530, BUG-P2-01 path). Each simulator: Start, Play/Pause, sideways swipe rotates without scrolling, Next, rotation keeps the stage, full screen and close releases the canvas.

Evidence (contact sheets + logs): `../phase-2-advanced-clinical-visualization/evidence/android-emulator/{highend,midrange}-2026-12-05/`, `../phase-2-all-procedure-simulators/evidence/android/{highend,midrange}-2026-12-05/` (the mid-range folders were recorded on 2026-12-06; the label kept the run date of the first attempt). Contact sheets reviewed by the orchestrator only (no independent reviewer). Full-size screenshots kept in the private evidence archive (size), not in Git.

First attempt the same day was **invalid**, not a site failure: 6 leftover Chrome tabs; the script read a hidden tab while OS taps hit the tab on screen (the home page), then the emulator went offline. Harness fix `eeaf6d9` (bring the driven tab to the front). The rerun above is the result.

Mid-range AVD found one real defect, **CL-15** (05): with the header slid away, a tap on a Lens Lab chip in the top 64 px moved the page 20 px (root scroll-padding + focus scroll). Fixed in `a2d7109` (pointer focus no longer scrolls; keyboard focus unchanged), new AR/EN test, Sonnet cross-model review PASS WITH NOTES (header precondition asserted in the test, applied). The harness became stricter (`a2d7109` and the next commit): a control counts as free to tap only if its centre and both edges are in plain view (before, the centre only); when it is not, the harness blurs the last tapped control and scrolls the new one into view (browser "nearest", then the middle of the screen), as a reader would. Other mid-range notes: an Android "Allow Chrome to send notifications?" system dialog covered the page in the first attempt (answered "Don’t allow"; not the site); the high-end AVD was still running in the background during part of the mid-range work (its stop command had failed); it was powered off once noticed.

Still not done for this build: physical iPhone / Android (needs a deploy or tunnel plus the owner's phone or BrowserStack minutes with the owner's OK).
