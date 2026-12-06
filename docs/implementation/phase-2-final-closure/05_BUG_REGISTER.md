# Bug register — this pass

| ID | Sev | Found by | Defect | Status |
|---|---|---|---|---|
| CL-01 | P1 | journey run | Lens Lab `#lab` bookmark never loaded the simulator (section between them) | FIXED `ffed997`, `90dcb94` |
| CL-02 | P1 | full run | Back to the bottom of Lens Lab landed ~5,000 px high (BUG-FS-01 regression) | FIXED `90dcb94`, `b34a668` |
| CL-03 | P2 | full run | Keyboard focus finished under the booking bar inside rising fade-in blocks | FIXED `90dcb94` |
| CL-04 | P1 | audit + measurement | Arabic Lens Lab page jumps on load, CLS 0.30–0.57 (also live) | FIXED `b34a668` (≤ 0.008) |
| CL-05 | P2 | audit | Module reserves far from real heights (Lens Lab CLS 0.141) | FIXED `b34a668` + test |
| CL-06 | P2 | measurement | Home at 800 px CLS 0.22 (Arabic semibold font not preloaded) | FIXED `b34a668` (0.003) |
| CL-07 | P2 | CI | Light Journey labels crossed the frame on Linux fonts | FIXED `b34a668` |
| CL-08 | P1 | review | Lens Lab 50 cm captions reused 40 cm promises (trifocal "often without glasses" while blurred) | FIXED `db22c4a` |
| CL-09 | P2 | cataract pass | Tools cut off on phones held sideways; 2 px overflow at 390; paused seek didn't redraw (IOL "missing"); camera could enter the globe | FIXED `e31fad6`, `8549040` |
| CL-10 | P2 | CodeQL | release-check regex accepted any "complete…"/"…approved" claim | FIXED `c65c548` |
| CL-11 | P3 | Semgrep | GitHub Actions pinned by tag | FIXED `a7c29bd` |
| CL-12 | P3 | review | Light Journey drifted on pause; push-in clipped step 7 | FIXED `82e51f3` |
| CL-13 | P3 | review | Lens Lab stale-build check could hang a stalled connection | FIXED `ad66ec0` |
| BUG-SIM-14 | P3 | register | ICL crossed the iris during the tuck | FIXED, model r2 |
| BUG-C01 | P2 | CI | WebGL suites time out on GPU-less runners | RESOLVED by layer split (owner decision) |
| FS-10 | P3 | register | Subpath test under full-suite load (test only) | **RECURRED once** 2026-12-06 (run 3 CPU layer: timeout in the final request-stub wait); not reproduced in 76 repeats + a full rerun (622/0); named step added for the next trace (19 run 3). Open |
| BUG-05 | P2 | register | Font layout shift | RESOLVED (+ CL-06) |
| CL-14 | P1 | full run 2026-12-05 | Desktop: Back from home to a long page landed ~4,500 px high (Lenis clamped to the previous page's height; BUG-FS-01 class) | FIXED `49fde33` (doc 19) |
| CL-16 | P2 | review 2026-12-03 | Prerender's CSP script-hash regex had a literal backspace, so every page also listed a hash for its external scripts (an empty-body hash); live since `69701dc` | FIXED `dcd671a` + `tests/csp-hashes.spec.js` |
| CL-15 | P3 | Android Emulator 360 px, 2026-12-05 | Lens Lab: with the header slid away, a tap on a chip in the top 64 px moved the page (20 px on Chrome for Android, ~300 px in desktop Chromium): the root's scroll-padding stays when the header hides, and focusing the tapped radio scrolled it clear | FIXED `a2d7109`, test `d9d42cc` (pointer focus no longer scrolls; keyboard focus margins unchanged) + `lens-lab-jump.spec.js` AR/EN |
Open engineering defects (updated 2026-12-06): **0 P0, 0 P1.** Open P2/P3 performance items, both measured and documented below: PF-01 (Lens Lab first picture on a throttled phone, fixed in code, real-phone timing open) and PF-02 (gallery LCP 2.6 s vs 2.5 s goal; +16 KiB home JS, split deferred).

## Recurrence check, 2026-12-03 (HEAD `01d96e2`, vs live `e87ca05`; details in `17_PERFORMANCE_RESULTS.md`)
| ID | Result |
|---|---|
| BUG-05 font CLS | NOT RECURRED: CLS 0 on home AR/EN at 320, 360, 390 px, Fast 3G + CPU 4x (all runs) |
| FS-10 breadcrumb under load | NOT RECURRED: `routing.spec.js` (breadcrumb + subpath tests) 10/10 at `--repeat-each=5 --workers 4`, then routing + phase1-pages + content-sections `--repeat-each=5 --workers 4`: 470 passed, 0 failed |
| Card #24 throttled LCP | NOT RECURRED: home AR 2364 ms, EN 1988 ms (refs 2460 / 2000) |
| CL-04/05 Lens Lab CLS | NOT RECURRED: CLS 0 at 390 px |
| PF-01 (P2, fixed `1b3ebdb` + `87b3efb`, owner check open) | **Regression:** Lens Lab throttled-phone first canvas went from 2.1 s to 7.5 s, and page TBT from 2.7 s to 7.6 s.<br>**Cause:** `buildScenes` ran as one main-thread task of 6-10 s at 4x CPU. The parts were per-pixel noise textures (`%`-wrapped `fbm`), about 3,900 geometry clones in the street layout, PMREM, the first use of each shader, and a font wait that started only after the 3D download.<br>**Fix:** bit-identical fast noise; a picture worker for the pure per-pixel textures; clone-free layout merge; the remaining build made in ~24 ms slices; one task per layer for compile and prime; fonts loaded together with the chunks; a lighter `lite` texture tier for coarse-pointer phones and tablets and for windows under 520 px (road, paver and oak textures at half size; an intended small difference, fixed per session); a 3 s worker watchdog that falls back to the page (`2b52b09`), covered by `tests/lens-lab-loading.spec.js` (`506c527`).<br>**After** (median of 5, 390 px Fast 3G + 4x): first picture 7,243 -> 2,615 ms, `/lens-lab/` TBT 6,555 -> 1,094 ms (EN 6,188 -> 1,089), desktop first picture 1,853 -> 1,013 ms, phone heap 26-40 -> 23-26 MB. LCP and CLS unchanged.<br>**Pictures:** desktop screenshots byte-identical; no visible change on the phone.<br>**Tests** (`87b3efb`): Lens Lab / vision set 229/229; "rapid repeated" 5/5.<br>**Open:** the phone first picture is 0.1 s above the 2.5 s goal. CDP does not throttle workers, so about 0.75 s of worker time is free on this harness; on a real phone it runs in parallel on another core. A real-device check is still needed. See `17_PERFORMANCE_RESULTS.md` ("PF-01 fix"). |
| PF-02 (P3, LCP improved 2026-12-03) | Initial home JS +16 KiB gzip (content sections); `/gallery/` and `/videos/` throttled LCP 3.8 s / 2.9 s (image LCP).  LCP improved: eager + fetchpriority + head preload of the first image, gallery 4.7 -> 2.6 s (still just above 2.5 s), videos 3.7 -> 2.2 s, same session, 390 px Arabic only (17 §6). Preload/priority pinned by `content-preload.spec.js` (2026-12-05). JS +16 KiB (index gzip 101.5) remains open: lazy split needs async routing, deferred. |
