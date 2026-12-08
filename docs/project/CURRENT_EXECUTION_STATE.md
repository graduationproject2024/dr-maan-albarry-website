# Current execution state

**Updated:** 2026-12-08. **Branch:** `feat/premium-medical-experience-v3` (from `4fc2bef`; live is `bdfb9ec`). **Not pushed.**

| Workstream | State | Doc |
|---|---|---|
| Home band, gallery, research and video pages (UI v3) | merged; Sonnet-reviewed; fixes in `ce8d9b5` | 06, 10, 14, 15, 37 |
| Photos: 59 files inventoried; gallery 18 → 30; photo-15 label removed | merged (`1443104`, `6a3c322`); identity, credit, U29/U32 with the owner | 07–09 |
| Portrait | unchanged; shortlist waits for the owner | 11 |
| Research: 15 linked, 4 held without links | merged; three name forms and four citations with the owner | 12–14 |
| Videos: direct YouTube links, local stills | merged | 15 |
| Lens Lab V3 (scene motion, compare, UX); optics unchanged | merged (`dd91b10`) after review fixes | 16–19 |
| Surgical instruments and inspector | merged (`799ecf5`) after review fixes; physician review pending | 20–26 |
| Security | local checks pass; PR scanners not run (no PR yet) | 29 |
| Performance | no regression; costs stated | 30 |
| Full regression | CPU 639/0 at `9bc4020`; GPU 475/0 at `d3ca092` | 31 |
| Android Emulator / WebKit | 26/26 + 37/37 / 5/5; no real devices | 32, 33 |
| Acceptance audit | NO-GO at `7daa439`; conditions in doc 39 | 38, 39 |

**Open blockers:** B1 (history decision on `dd20f5d`), B3 (push and PR scanners), then a final GPU + CPU run on the commit to be merged. Owner and physician items O1–O7 in doc 39.

**Not authorized yet:** push, merge, deploy.
