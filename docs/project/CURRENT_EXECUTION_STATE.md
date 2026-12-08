# Current execution state

**Updated:** 2026-12-08. **Branch:** `feat/premium-medical-experience-v3` (from `4fc2bef`; live is `bdfb9ec`). **Not pushed.**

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

**Open blockers:** B1 done (history rewritten before the first push, doc 31); B3 (push and PR scanners), then a final GPU + CPU run on the commit to be merged. Owner and physician items O1–O7 in doc 39.

**Not authorized yet:** push, merge, deploy.
