# 32 — Android results (v3)

**Evidence class: OS simulator.** This is the official Android Emulator with Chrome for Android, driven through adb (OS-level touch, hardware Back, rotation). It is not a physical phone.

The run was done by a Sonnet test-runner on 2026-12-08, following `docs/implementation/phase-2-advanced-clinical-visualization/ANDROID_EMULATOR_SETUP.md`. The build was this branch (code `6a8becf`), served by `vite preview` on port 4174.

## Device

- **AVD:** `phase2_midrange` (Android 14, 720×1600 at 320 dpi, 2.5 GB RAM, viewport 360×652).
- **WebGL2:** through the host GPU.
- **Chrome:** 113.0.5672.136, the system image's own copy, as in the setup document.
- **Not run:** the high-end AVD.

## Harness results

| Harness | Result |
|---|---|
| `tests/devices/android-emulator-journeys.mjs` | **26/26**, 0 console errors (Lens Lab LCP 697 ms, CLS 0) |
| `tests/devices/android-procedure-sims.mjs` (6 procedures × 6 steps + hardware Back) | **37/37**, 0 errors |

The simulator harness passed on its third attempt. The first two attempts failed for environment reasons, and their logs are kept in `aborted-sim-runs/`:
- The Play Store updated Chrome to 158 during attempt 1, and the Chrome process died.
- Attempt 2 then ran without a live tab.

After that, Chrome was rolled back to 113 and the Play Store was disabled; the emulator ran without a saved snapshot. One procedure change: `vite preview` needed `--host 127.0.0.1`, because without it the server listened on IPv6 only and `adb reverse` failed.

## v3 features, checked by hand

The harnesses predate v3, so the new features were checked by hand with adb taps and CDP reads. The check scripts were throwaway and kept outside the repo.

| Check (360×652 portrait unless noted) | Result |
|---|---|
| Home `/en/` band: gallery, research and video previews | present, no horizontal overflow |
| Gallery viewer: single tap / swipe / double tap / zoom button / close | no zoom / next photo / zoom in and out / toggles / closes |
| `/gallery/`, `/research/`, `/videos/` (AR and EN) load | h1 present, no overflow, 0 console errors |
| Lens Lab Play/Pause (`.vsim-motion`) | label toggles "Pause scene motion" ↔ "Play scene motion" |
| Lens Lab Compare | `aria-pressed` false → true → false, no overflow |
| Instruments inspector: ICL, intravitreal, laser | opens after Start with one preview canvas and the list; a swipe turns the preview; Close leaves one canvas on the page |
| Inspector backdrop close, landscape 732×256 | a tap outside closes it |
| Inspector backdrop close, portrait | not applicable: on a phone the dialog fills the screen, so there is no backdrop (doc 23) |

**Not covered:** the Arabic right-to-left gallery viewer, inspector and home band were checked only for page load.

## Gallery viewer: Back needs two presses (Chrome 113, not a site bug)

**Seen:** with the gallery viewer open, the first hardware Back did nothing; the second Back closed it.

**Diagnosis** (event logs in `back-diagnosis/`):

| Case | Back 1 | Back 2 |
|---|---|---|
| v3 gallery (adb tap, CDP click, script click; the push always had user activation) | no event at all | `popstate`, then the viewer closes (the site's own path) |
| Control: a bare modal `<dialog>`, no site code | no event | leaves the page |
| Control: `pushState` only, no dialog | `popstate` | — |
| Control: `pushState` and a modal dialog | no event | `popstate` |
| **Live release `bdfb9ec`**, gallery and the bare-dialog control | no event | same as v3 |

**Conclusion:**
- Chrome 113 on Android swallows the first Back while a modal dialog is open, before the page sees any event. This is inferred from the controls; there is no log from inside Chrome.
- It predates v3.
- The instrument inspector also uses a modal dialog, so it is expected to behave the same way; this was not tested separately.
- Whether current Chrome does the same is unknown. Updating Chrome on the emulator would need a Google sign-in, which was not done. This goes to the real-phone check (Trello #29, #30).

## Physical Android phones on the live site (2026-12-09)

**Evidence class: real device.** BrowserStack Automate (free plan), Chrome for Android driven through WebDriver, live site at `d324f4c`. Dashboard build "live d324f4c".

| Device | GPU (from WebGL) | Chrome | Gallery viewer | Lens Lab scene | ICL main 3D view | Instruments preview |
|---|---|---|---|---|---|---|
| **Google Pixel 10, Android 16** (two different units) | PowerVR D-Series DXT-48-1536 (ANGLE, OpenGL ES 3.2) | 152.0.7977.54 | opens "2 / 30"; Back closes it, page stays | **FAULT**: road sign blank, laptop and phone screens black, building fronts dark | **FAULT**: stays plain white; the controls work | draws |
| Samsung Galaxy S25 (SM-S931B), Android 15 | not read | current | — | draws in full | draws | — |
| Google Pixel 9, Android 16 | not read | current | — | draws in full | draws | — |

### Pixel 10: rendering fault (diagnosed; fixed and confirmed on the device, live `a37d882`)

**Seen on two Pixel 10 units:**
- **Lens Lab:** every surface that carries a drawn picture shows black or blank: the road sign, the laptop page, the phone chat and the building fronts. Untextured parts (trees, cars, sky, poles) draw normally. The frame did not change after waiting.
- **ICL simulator:** after Start, the main view stays plain white; it does not even show the grey background. Stage text, buttons, stages and the Instruments list all work.
- **Instruments preview:** draws correctly. It uses its own small canvas and plain materials.

**Not seen** on the Samsung Galaxy S25, the Pixel 9, the iPhone 17 Pro (doc 33) or the Android Emulator.

**First checks (live page, no script access):**
- Console (warnings and errors): only "THREE.WebGLRenderer: KHR_parallel_shader_compile extension not supported". No errors.
- three.js's own textured-cube example draws correctly on the Pixel 10, so WebGL2 and image textures work.
- A raw WebGL2 probe (`pixel10-android16/webgl2-canvas-texture-probe.html`, run from a data: URL) uploads one 2D canvas into RGBA8 and SRGB8_ALPHA8 textures, with and without mipmaps and anisotropy, and reads the right colours back. So a single canvas-texture upload works on this GPU.

#### Diagnosis (same day, same device type)

**Method.** The WebDriver surface cannot run scripts in the live page, so test pages were loaded on the Pixel 10 as data: URLs. Each one imports the simulator source at the live commit (`d324f4c`, through jsDelivr) and three.js r170, mounts the simulator, measures it, and writes the numbers into the page title, which WebDriver can read. One of them is kept as `pixel10-android16/diag-lens-then-icl.html`.

**Root cause: GPU-backed 2D canvases come out blank.** Our texture pictures (road sign, shop names, laptop page, phone chat, the ICL corneal layers) are drawn on off-screen 2D canvases and uploaded once. Chrome puts such canvases on the GPU by default. On the Pixel 10, once a page holds a number of them, new ones are silently empty: no `contextlost` event, no error, and the WebGL upload copies the empty picture faithfully.
- **Lens Lab, 29 picture textures, measured one by one:** the source canvases of the fascias (6), awnings (4), road sign, laptop page, phone chat and phone strip were empty on the Pixel 10 and full on a desktop GPU. The texture on the GPU matched its source each time, so the upload is not at fault. Fonts, mipmaps, anisotropy and the picture worker were ruled out one at a time.
- **ICL after Lens Lab on one page:** the ICL's two corneal-layer textures (lamellae, cross-links) measured mean 0 (blank) instead of 250, and the Lens Lab view turned plain white, the same picture as the live ICL fault (`07-diag-lens-then-icl-gpu-canvases.jpg`). The white view is a WebGL canvas the phone does not show; its own read-back was correct.
- **The same page with CPU-backed canvases forced** (`willReadFrequently: true` on every 2D context): Lens Lab draws everything (sign, laptop page, phone chat, shop names), the ICL draws, and the corneal-layer textures measure 250 (`08-diag-lens-then-icl-cpu-canvases.jpg`).
- No WebGL context was lost in any run (`webglcontextlost` counted: 0).
- **Limit:** the ICL alone in a test page drew correctly, also after 40 extra GPU-backed canvases were made first. So the live ICL white is put down to this cause by its look (the same white) and by the cure (CPU-backed canvases), not by a reproduction of the live page itself. It is confirmed only when the fixed site is checked on the device.

**Fix (in code, after `d324f4c`).** Every off-screen 2D canvas that a simulator draws a texture on now asks for a CPU-backed canvas (`willReadFrequently: true`):
- `src/vision-sim/scene/kit.js` (`PICTURE_2D`, both drawing paths) and `src/vision-sim/scene/sky.js` (the half-size sky);
- `src/cataract-sim/materials.js` (iris, sclera, lens: shared with the procedure simulators);
- `src/surgical-sim/anatomy/materials.js` (lamellae, cross-links).

The on-screen instrument preview canvas is unchanged; it drew correctly on the Pixel 10. It is a visible 2D canvas that copies the WebGL view each frame; if the fault ever reached visible canvases, the Instruments preview would be the place it shows, so it is on the device re-check list. No drawing, optics or scene content changed. These canvases are drawn once and read once by the texture upload, so the CPU path costs nothing visible.

**Test.** `tests/canvas-textures.spec.js` (GPU layer) records every 2D context the page makes and checks that each off-screen one (a texture source) is CPU-backed, in Lens Lab, the ICL simulator and the cataract simulator. It fails on `d324f4c` (3 of 3: Lens Lab's picture canvases, the ICL's tissue canvases and the cataract simulator's 2048×512 iris, 2048×1024 sclera, 512×256 and 1024×256 canvases are GPU-backed) and passes with the fix. A desktop GPU cannot reproduce the driver fault itself, so the test guards the cure, not the symptom.

**Release GPU run (CLAUDE.md rule), 2026-12-10:** `npm run test:gpu -- --workers 2` at `49326c2` (fix `a22c79d` + this record): **478 passed, 0 failed, 4 skipped** (27.5 min). Same set-up as doc 31: owner's Windows 11 PC, real GPU through ANGLE, production build, ports 4671/4676, 2 workers.

**Earlier runs without `--workers 2`** (more 3D tests at once than the documented set-up; kept for the record):
- `49326c2`: 474 passed, 4 failed, 4 skipped. All four were time-outs in 3D steps (cataract camera ×2, a Lens Lab settings poll, journey J12 opening the library).

**First local runs with the fix (2026-12-09/10, working tree on `a033913`, before the commit; same machine):**
- GPU layer: 477 passed, 1 failed, 4 skipped (482). The failure was a 90 s timeout in `cataract-camera.spec.js` (camera settle, every-stage test).
- CPU layer: 639 passed, 1 failed, 20 skipped (660). The failure was a 60 s timeout in `routing.spec.js` (served from a subpath).
- Both failing files were then run again on their own, twice each: 80 of 80 passed. Neither touches the texture canvases beyond building them once.
- A cross-model review (Sonnet) of the change approved it: no off-screen texture canvas missed, no import cycle, no change beyond the canvas backing.

**Merged and deployed, 2026-12-10:** on the owner's instruction ("Merge and deploy"), PR #10 was merged into `main` as `a37d882`. Deploy run `48566543736` passed the gate (type check, build, gate tests) and published at 14:28 UTC; GitHub Pages reports `a37d882`. Checked on the live site: the Lens Lab scenes chunk, the shared orbit chunk and the surgical-sim chunk contain `willReadFrequently`, the same chunks as the local build.

**Device re-check after the deploy, 2026-12-10: passed.** Google Pixel 10, Android 16, Chrome, BrowserStack real device, live site `a37d882`, the ordinary pages (no harness):
- `/en/lens-lab/`: the street scene draws in full: the laptop's news page, the phone's chat, the street and shop fronts. Before the fix these were black ([01](evidence/real-devices/2026-12-10/pixel10-android16-live-a37d882/01-lens-lab-far-day.jpg)).
- `/en/procedures/icl/`, simulator started: the main view draws the eye in full (iris fibres, cornea, retina); no white view and no black band in the cornea ([02](evidence/real-devices/2026-12-10/pixel10-android16-live-a37d882/02-icl-stage1-full-view.jpg)).
- Instruments dialog: the 3D preview draws the ICL injector ([03](evidence/real-devices/2026-12-10/pixel10-android16-live-a37d882/03-icl-instruments-preview.jpg)).
- Session marked passed and ended (build `pixel10-recheck-live-a37d882`).

**Limit:** one Pixel 10 unit, English pages, first stage of the ICL; checked by eye from screenshots. The other procedure simulators share the fixed materials but were not opened on the device.

**Not known:** whether the fault predates v3 (the canvases were GPU-backed before v3 too; v3 added more pictures to Lens Lab), and how many phones share this GPU.

**Impact before the deploy (`d324f4c` to `a37d882`):** on a Pixel 10, the ICL (and probably the other procedure simulators that share the engine) can show a white view, and Lens Lab shows blank signs and screens without saying anything is wrong. Everything else on the site works on the Pixel 10.

### Back with a dialog open

- **Pixel 10, gallery viewer:** WebDriver's Back closed the viewer and kept the page. That is a history step, not the phone's system Back gesture. The Chrome 113 question above (first Back swallowed) could not be tested: this BrowserStack surface has no system Back key for web sessions. It stays open for a hand check.
- **iPhone:** see doc 33. Back closes the gallery viewer; Back with Instruments open leaves the page.

Evidence: `evidence/real-devices/2026-12-09/{pixel10-android16,galaxys25-android15,pixel9-android16}/`.

### Hardware Back on the live site, emulator, 2026-12-12

**Evidence class: OS simulator** (`phase2_midrange`, Android 14, Chrome 113.0.5672.136). The live site at `dac6991`. Back is the OS key (`adb shell input keyevent 4`); the dialogs were opened by a DevTools click; page state was read over DevTools after each press.

| Dialog | Back 1 | Back 2 |
|---|---|---|
| Gallery viewer (`/en/gallery/`) | nothing: no `popstate`, the viewer stays open | `popstate`; the viewer closes, the page stays |
| ICL Instruments (`/en/procedures/icl/`, after Start) | nothing: the dialog stays open | leaves the ICL page (to the previous page) |

- The gallery result repeats the 2026-12-08 finding on the live release.
- **New:** Instruments behaves the same way on Chrome 113: the first Back is swallowed while the modal dialog is open, and the second Back leaves the page, because the dialog has no history entry of its own (see doc 33 for the owner decision on that). **Since changed (owner decision, 2026-12-12):** the open Instruments dialog now owns a history entry, as the gallery viewer does, so Back closes it (doc 23). Not re-run on the emulator yet.

**Current Chrome: still not tested.**
- BrowserStack Live would not connect (Pixel 10, Pixel 9 and Galaxy S25; "Connection to the remote device failed").
- The Play Store would not update Chrome without a Google sign-in. Play was enabled for 10 minutes, then disabled again.
- Chromium 161 from Google's official snapshot store (`Android_Arm64/1770879`) installed but crashed at start, twice (SIGSEGV under the emulator's ARM translation). The 32-bit build would not install on this x86_64 image. Chromium was uninstalled afterwards; the emulator is back to Chrome 113.

So it is still unknown whether current Chrome swallows the first Back. That needs a physical Android phone, or a signed-in Play Store on the emulator.

Evidence: `evidence/android/back-key-2026-12-12/` (`chrome113.json`, six screenshots, `back-test.cjs`).

## Evidence

`evidence/android/midrange-2026-12-08/`:
- `journeys/`
- `simulators/`
- `v3-manual/` (with `instruments-3-sims/`)
- `back-diagnosis/`
- `aborted-sim-runs/`

PNG screenshots were converted to JPEG (quality 80) to keep the public repository small (21 MB → 8.7 MB), and the logs were updated to the new names. No local paths or user names appear in any file.
