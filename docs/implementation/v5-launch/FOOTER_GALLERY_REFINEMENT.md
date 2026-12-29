# Footer and gallery on phones (V5)

Measured on 2026-12-27 on the production build (`npm run build`, `vite preview`), Chromium, light theme, screen height 844 px. "Before" is commit e0871a2.

## Footer

Phones (under 640 px) only. From 640 px up the layout and the heights are unchanged.

- The 11 page links fold behind a native `<details>`. The links follow it in the markup, and CSS hides them while it is closed. From 640 px up CSS hides the disclosure and shows the links. No script is needed.
- Always visible: "Book online", the clinic's direct number, both Magrabi numbers, hours, directions, address, both medical notices and the bottom links.
- The headings "Book an appointment…" and "Contact & location" stay for screen readers only. The button and the row labels already say the same.
- The directions link shares the "Location" line. No text was rewritten.
- No link was removed. Call and WhatsApp buttons were already left to the booking bar on phones. "Book online" stays in the footer because the brief and the tests require it, so it still repeats the bar's "Book".

Footer height in CSS px, page links closed, including the strip kept clear for the booking bar:

| Width | Text | Arabic before | Arabic after | English before | English after |
|---|---|---|---|---|---|
| 320 | 100% | 1273 | 904 | 1395 | 1038 |
| 320 | 150% | 2005 | 1503 | 2342 | 1728 |
| 320 | 200% | 3031 | 2315 | 3826 | 2911 |
| 360 | 100% | 1184 | 815 | 1299 | 932 |
| 360 | 150% | 1801 | 1366 | 2122 | 1602 |
| 360 | 200% | 2699 | 1995 | 3441 | 2615 |
| **390** | **100%** | **1139** | **773** | **1278** | **893** |
| 390 | 150% | 1721 | 1257 | 2012 | 1503 |
| 390 | 200% | 2655 | 1954 | 3068 | 2344 |
| 430 | 100% | 1139 | 773 | 1220 | 852 |
| 430 | 150% | 1619 | 1190 | 1800 | 1392 |
| 430 | 200% | 2328 | 1688 | 2811 | 2177 |
| 768 | 100% | 865 | 865 | 872 | 872 |
| 1366 | 100% | 567 | 567 | 622 | 622 |
| 1440 | 100% | 568 | 568 | 623 | 623 |

"Text" is the root font size. Browser zoom on a 390 px phone gives a narrower page: at 150% (260 px) the footer is 1079 px Arabic and 1234 px English; at 200% (195 px) it is 1300 and 1577. With the page links open at 390 px it is 1043 and 1162.

The Arabic target (650-800 px) is met. English is 893 px, because its notices are longer and none of the text was cut.

Browsers: the disclosure was checked by hand-run script in Chromium 156, Firefox 162 and WebKit 27.2, with and without JavaScript. WebKit on this PC applies the 125% Windows display scale, so it was checked again at true widths of 390, 639, 640 and 768 px. The automated tests run in Chromium only.

Privacy link: `renderFooter` has a one-line hook in `.footer-links`. A link added there fits on the same line at 390 px in both languages. At 360 px in English, "Privacy policy" adds one 44 px line.

## Gallery

Phones under 560 px: tighter spacing, a smaller page title and introduction, and no kicker (it repeated the last breadcrumb). A lead photo's caption shows at most three lines. The full caption is in the viewer, and on the page when JavaScript is off. Photos, order, numbers, dates, filters and captions are unchanged. No photo is cropped.

First photo at 390 x 844 (the booking bar starts at 773 px, the photo is 263 px tall):

| | Top before | Top after | Visible before | Visible after |
|---|---|---|---|---|
| Arabic | 568 | 421 | 205 of 263 px (78%) | 263 px (all) |
| English | 631 | 422 | 142 of 263 px (54%) | 263 px (all) |

At 320, 360 and 430 px wide the whole first photo is also visible in both languages.

The test limit is 460 px. The photo is whole down to 510 px; 460 allows one more line of text on systems that draw it wider.

## Known, not changed here

- At the largest text and zoom settings the page scrolls sideways. The cause is outside the footer, and the page widths are the same as before: at 200% text, 351 px on a 320 px Arabic page and 493 px on a 390 px English page; at 150% text, 378 px on 320 and 360 px English pages; at the 195 px zoom width, 229 px Arabic and 263 px English.
- At 200% the "WhatsApp" label is wider than its button in the booking bar.

## Evidence

`evidence/footer/` and `evidence/gallery/`. The site header and skip link are hidden in the footer captures, because they are fixed and would cover it.
