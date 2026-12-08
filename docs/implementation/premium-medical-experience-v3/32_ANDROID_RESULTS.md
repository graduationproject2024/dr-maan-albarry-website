# 32 — Android results (v3)

**Evidence class: OS simulator.** This is the official Android Emulator with Chrome for Android, driven through adb (OS-level touch, hardware Back, rotation). It is not a physical phone.

The run was done by a Sonnet test-runner on 2026-12-08, following `docs/implementation/phase-2-advanced-clinical-visualization/ANDROID_EMULATOR_SETUP.md`. The build was this branch (code `9bc4020`), served by `vite preview` on port 4174.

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

## Evidence

`evidence/android/midrange-2026-12-08/`:
- `journeys/`
- `simulators/`
- `v3-manual/` (with `instruments-3-sims/`)
- `back-diagnosis/`
- `aborted-sim-runs/`

PNG screenshots were converted to JPEG (quality 80) to keep the public repository small (21 MB → 8.7 MB), and the logs were updated to the new names. No local paths or user names appear in any file.
