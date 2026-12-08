# 06 · Homepage before and after: the professional band (UI v3)

**Scope.** Chapter 04 of the home page ("Scientific and professional journey"): the gallery, research and video previews. Nothing else on the home page changed except the shared audit fixes in 27.

**Evidence.**
- Before: `evidence/ui-v3/before/home-<lang>-<width>-<theme>.jpg` (base commit `dd20f5d`).
- After: `evidence/ui-v3/final/home-<lang>-<width>-<theme>.jpg`. The earlier `ui-v3/after/` and `ui-v3/after-fix/` folders predate commit 1443104 (gallery 18 to 30 photos, research 13 to 15 linked) and 6a3c322 (photo captions).
- Both sets were captured by `scripts/ui-v3-shots.mjs` (1440 / 390 / 360 px, AR and EN, light and dark). Measurements are in each folder's `measurements.json`.

## What changed

| | Before | After |
|---|---|---|
| Layout | Three equal thin columns of links | One editorial band: a gallery row (featured photograph, two-photo mosaic, full caption), then research beside videos (desktop) or stacked (phones) |
| Gallery | Three small thumbnails, no caption | A featured landscape photograph with its full supplied caption, event, place and year; "Explore the gallery (N)", where N is the published count |
| Research | Titles cut with an ellipsis | The featured verified publication (R03: year, journal, topic, first-author tag, full title), the next three verified records, and two counts: 19 research topics and 13 with a verified PubMed or Crossref record |
| Videos | Three title rows with 20 px play icons, no images | A featured video (V05) with its local preview image, a "Contains surgical footage" notice, a plain-language summary and "Watch on YouTube"; two more rows and a channel link |
| Images | — | Only stills marked `homeSafe` (V02, V05) appear on the home page. Other videos show a numbered plate instead (V.01) |

All text comes from the existing data modules (`src/professional/gallery.js`, `research.js`, `videos.js`). No captions, dates or publications were added.

## Measurements (light theme; dark is identical)

| View | Band before | Band after | Page before | Page after |
|---|---|---|---|---|
| AR 1440 | 142 px | 1,374 px | 5,645 px | 6,895 px |
| EN 1440 | 143 px | 1,353 px | 5,733 px | 6,961 px |
| AR 390 | 639 px | 2,298 px | 10,862 px | 12,530 px |
| EN 390 | 655 px | 2,334 px | 11,600 px | 13,287 px |
| AR 360 | 631 px | 2,375 px | 10,874 px | 12,626 px |
| EN 360 | 647 px | 2,334 px | 11,881 px | 13,576 px |

There is no horizontal overflow in any capture (`ox = 0`), and none at 320 px (`tests/content-sections.spec.js`).

## Size (gzip -9, production build)

| | Before (`dd20f5d`) | After |
|---|---|---|
| Initial home JS (one file) | 344,007 B, gz 100,372 B | 356,189 B, gz 104,220 B (+3.8 kB gz) |
| Home CSS | 114,724 B, gz 21,262 B | 128,083 B, gz 23,409 B (+2.1 kB gz) |
| Lazy gallery viewer JS + CSS | gz 3,492 + 1,039 B | gz 4,548 + 1,577 B |
| Lazy research tools JS | gz 1,123 B | gz 1,175 B |

The pure gallery helpers (years, collections) live in `src/gallery/derive.js`, which has no data imports. Without that split, Rolldown cut the home entry into eight files, costing about 3 kB of gzip efficiency.

## Open owner decision: the home height budget

`tests/phase1-pages.spec.js` ("Homepage height budget", owner complaint 1) caps the home page at 5,750 px (1440) and at 10,900 px (AR) / 11,690 px (EN) at 390 px. The requested band exceeds these caps by about 1,150–1,210 px on desktop and 1,600–1,690 px on phones, so those four tests fail.

The budget was **not** changed: raising a test limit would weaken a test, and the limit records an earlier owner complaint. The owner needs to choose one of these:
1. Accept the taller page and raise the budget to the measured values plus a margin.
2. Keep the budget and shorten the band. On phones, the research list and the video rows could collapse behind the "All research" and "Video library" links. This has not been measured, and it removes previews the brief asked for.
