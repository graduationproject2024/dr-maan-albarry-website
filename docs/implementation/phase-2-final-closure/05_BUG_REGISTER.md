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
| FS-10 | P3 | register | Breadcrumb under load | NOT REPRODUCIBLE (92 repeats) |
| BUG-05 | P2 | register | Font layout shift | RESOLVED (+ CL-06) |
Open engineering defects: 0 known.

## Recurrence check, 2026-12-03 (HEAD `01d96e2`, vs live `e87ca05`; details in `17_PERFORMANCE_RESULTS.md`)
| ID | Result |
|---|---|
| BUG-05 font CLS | NOT RECURRED: CLS 0 on home AR/EN at 320, 360, 390 px, Fast 3G + CPU 4x (all runs) |
| FS-10 breadcrumb under load | NOT RECURRED: `routing.spec.js` (breadcrumb + subpath tests) 10/10 at `--repeat-each=5 --workers 4`, then routing + phase1-pages + content-sections `--repeat-each=5 --workers 4`: 470 passed, 0 failed |
| Card #24 throttled LCP | NOT RECURRED: home AR 2364 ms, EN 1988 ms (refs 2460 / 2000) |
| CL-04/05 Lens Lab CLS | NOT RECURRED: CLS 0 at 390 px |
| NEW PF-01 (P2, open) | Lens Lab throttled-phone time to first canvas 2.1 s -> 7.5 s and page TBT 2.7 s -> 7.6 s (heavier `scenes` chunk 8.4 -> 18.5 KiB gz and scene build on load). Not a correctness bug; needs an owner decision (defer scene work to idle, or accept). |
| PF-02 (P3, LCP part fixed 2026-12-03) | Initial home JS +16 KiB gzip (content sections); `/gallery/` and `/videos/` throttled LCP 3.8 s / 2.9 s (image LCP).  LCP fixed: eager + fetchpriority + head preload of the first image, gallery 4.7 -> 2.6 s, videos 3.7 -> 2.2 s same session (17 §6). JS +16 KiB (index gzip 101.5) remains open: lazy split needs async routing, deferred. |
