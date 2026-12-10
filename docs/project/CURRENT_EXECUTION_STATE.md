# Current execution state

**Updated:** 2026-12-08. **Branch:** `feat/premium-medical-experience-v3` (from `4fc2bef`; live is `bdfb9ec`). **LIVE:** PR #9 merged as `d324f4c`, deployed 2026-12-08 (run 48101685281).

| Workstream | State | Doc |
|---|---|---|
| Home band, gallery, research and video pages (UI v3) | merged; Sonnet-reviewed; fixes in `c1bde60` | 06, 10, 14, 15, 37 |
| Photos: 59 files inventoried; gallery 18 → 30; photo-15 label removed | merged (`e754ec3`, `ea45368`); identity, credit, U29/U32 with the owner | 07–09 |
| Portrait | unchanged; shortlist waits for the owner | 11 |
| Research: 15 linked, 4 held without links | merged; three name forms and four citations with the owner | 12–14 |
| Videos: direct YouTube links, local stills | merged | 15 |
| Lens Lab V3 (scene motion, compare, UX); optics unchanged | merged (`33aeaa6`) after review fixes | 16–19 |
| Surgical instruments and inspector | merged (`ccb27ae`) after review fixes; physician review pending | 20–26 |
| Security | local checks pass; PR scanners not run (no PR yet) | 29 |
| Performance | no regression; costs stated | 30 |
| Full regression | CPU 639/0 at `6a8becf`; GPU 475/0 at `e0d2410` | 31 |
| Android Emulator / WebKit | 26/26 + 37/37 / 5/5; no real devices | 32, 33 |
| Acceptance audit | NO-GO at `ad71626`; conditions in doc 39 | 38, 39 |

**Verdict:** CONDITIONAL GO. B1–B6 are met: history rewritten, PR scanners green, GPU 475/0 at `0ea8d2c`, CPU 640/0 at `418e1d2` (docs 29, 31, 39). Owner and physician items O1–O7 are in doc 39.

**Real devices (2026-12-09):** iPhone 17 Pro passed; Samsung S25 and Pixel 9 fine; **Google Pixel 10 rendering fault** in Lens Lab and the ICL simulator: diagnosed (GPU-backed 2D picture canvases come out blank), fixed in `a22c79d`; release GPU run at `49326c2` 478/0/4 (doc 32). Merged on the owner's instruction (PR #10, `a37d882`) and live since deploy run `48566543736` (2026-12-10); fix confirmed in the live bundles.

**Next:** re-check Lens Lab, the ICL simulator and the Instruments preview on a Pixel 10 (live site); owner and physician items O1–O7 (doc 39).
