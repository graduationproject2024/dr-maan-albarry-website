# Lens Lab V5

Date: 2026-12-28. Branch: `feat/v5-d`. Evidence: [evidence/lens-lab](evidence/lens-lab/).
The optical model (`src/vision-sim/optics/`) and the scene (`src/vision-sim/scene/`) have 0 changed lines.

## 1. Toolbar outside the picture

Four buttons used to lie on the picture: guided tour, scene motion, whole scene, enlarge. They now have a toolbar of their own.

| Screen | Place of the toolbar | Labels |
|---|---|---|
| Tablets and desktops | One row above the picture | Icon and word |
| Phones held upright, 640 px high or more | One column of four beside the picture | Icon; the name is there for screen readers and as a tooltip |
| Phones held sideways, and upright phones under 640 px high | Two by two beside the picture | Same |
| Enlarged view | Beside the picture (sideways) or above it (upright), on the black surround | Same |

- Phones use a column because height is scarce there. A row would take about 45 px from the picture or push controls off the screen.
- "Whole scene" stays visible and is marked unavailable while the whole scene is shown. It used to disappear, and keyboard focus was lost with it.
- Tour and whole scene now also work in the enlarged view. They were hidden there before.
- The tour and whole-scene icons are new. As icons only, the old ones looked the same as the scene-motion and enlarge icons.
- Tab reaches every button. The arrow keys, Home and End also move between them, in reading direction.
- Without WebGL the toolbar is hidden, because there is no picture to control.

The lens name, the caption and the white frame are still drawn on the picture. They are labels, not buttons. In the enlarged view on a wide screen the educational notice still lies over the bottom edge of the picture, as before.

### Picture size

Measured on the page between the site header and the booking bar. At every size below, the picture, distances, lenses, lighting and actions still fit without scrolling.

| Screen | Picture height before | Picture height after | Width given to the toolbar |
|---|---|---|---|
| 320 x 640 (English) | 179 px | 179 px | 45 px |
| 360 x 800 | 280 px | 270 px | 45 px |
| 390 x 844 | 323 px | 296 px | 45 px |
| 667 x 375 | 152 px | 152 px | 89 px |
| 844 x 390 | 183 px | 183 px | 89 px |
| 768 x 1024 | 395 px | 395 px | none |
| 1366 x 768 | 418 px | 418 px | none |

The cost is on upright phones: at 390 px the picture is about 12 % narrower. No part of it is covered by a button any more.

## 2. Multifocal: in the simulator, not in the written comparison

Decision: **not added**. The brief allows it only from specifically reviewed content. The records show none:

- `REVIEW` in `src/lens-lab/content.js` is `draft`, with no reviewer and no date.
- Question V4-1 in the [physician review package](../final-release/PHYSICIAN_REVIEW_PACKAGE.md) asks exactly this and is Open.
- Questions Q-A and Q-C in [IOL_COMPARISON_REVIEW.md](../../phase-1/IOL_COMPARISON_REVIEW.md) question the multifocal levels themselves.
- The five compared types are the owner's list of 2026-11-23.

The comparison now carries one sentence. It uses only statements already on the site.

- English: "This comparison covers five types; the multifocal (two-focus) lens, which splits light between two foci, one for distance and one for near, is shown only in the simulator."
- Arabic: «تشمل هذه المقارنة خمسة أنواع؛ أما العدسة متعددة البؤر (ثنائية البؤرة)، التي تقسم الضوء بين بؤرتين للبعيد وللقريب، فتُعرض في المحاكي فقط.»

A test in `tests/lens-lab.spec.js` pins the written list, the simulator list, the static summary, the draft levels and the sentence. No level was changed.

### Questions for the physician

1. V4-1: should the written comparison also show the multifocal (two-focus) lens? If yes, please review its six levels and its wording.
2. The draft level for multifocal intermediate vision is 2 of 3 ("often weaker than near or distance; varies by design"). The model gives a relative sharpness of 0.00 at 65 cm. Is level 2 right, or should it be 1 (same as Q-C)?
3. The enhanced monofocal has a similar gap: level 2, and 0.01 in the model at 65 cm. Is level 2 right?
4. Is the new sentence acceptable in both languages?

Model values are relative numbers from an educational approximation. They are not measured vision.

| Relative sharpness by day | 40 cm | 65 cm | 6 m |
|---|---|---|---|
| Monofocal | 0.00 | 0.00 | 0.80 |
| Enhanced | 0.00 | 0.01 | 0.65 |
| EDOF | 0.00 | 0.12 | 0.48 |
| Multifocal | 0.41 | 0.00 | 0.33 |
| Trifocal | 0.27 | 0.18 | 0.36 |

## 3. Scene realism: not changed

The street was looked at by day and at night, at two moments of the scene clock. No fault in scale, occlusion or motion was seen in those four pictures. Moving cars and people already have contact shadows, and cars already light the road at night.

Any change to the street changes the source picture that is blurred for every lens. That needs its own before/after pixel review, which did not fit this time box. If it is wanted later, these are the candidates:

- The road sign at night is dim. A brighter sign would change the contrast of the far reading target, so it needs the physician's view as well.
- The lit windows of the far towers read as loose specks at night. Fainter towers would help.
- The wheels of moving cars do not turn.

## 4. Frame time

Same PC (RTX 2060), night scene, scene motion on, 3 interleaved runs, 1,800 frames per row. Other test runs were active on the PC. Raw output: [frame-times.txt](evidence/lens-lab/frame-times.txt).

| Screen | Build | Median | p95 | Longest | Frames over 33 ms | Lens tap to next frame, median / p95 | JS heap |
|---|---|---|---|---|---|---|---|
| 1366 x 768 | before | 17.0 ms | 18.2 ms | 21.3 ms | 0 | 29.7 / 37.9 ms | 35.6 MB |
| 1366 x 768 | after | 17.0 ms | 18.4 ms | 35.1 ms | 2 | 25.2 / 31.5 ms | 35.6 to 37.8 MB |
| 390 x 844 | before | 1.2 ms | 2.1 ms | 10.5 ms | 0 | 18.7 / 27.0 ms | 31.6 MB |
| 390 x 844 | after | 1.1 ms | 2.0 ms | 8.4 ms | 0 | 17.5 / 27.4 ms | 31.6 to 35.6 MB |

The desktop rows are limited by the screen's refresh rate, so they show dropped frames and not spare capacity. The phone rows were not limited. They are a phone-sized window on this PC, not a phone. Load time was not measured.

## 5. Not verified

- Real phones, Safari on an iPhone, and Firefox.
- A screen reader. Names, roles and focus were checked by tests only.
