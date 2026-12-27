# Final performance report

Purpose: state what was measured about speed in this release.
Status: Page loading, tap delay and frame rate measured on 2026-12-26 in a lab setup. Real phones not measured.

## Page loading, live site against release

Live build a73d6fc and release build a3d3042, served from the same PC and measured at the same time. Emulated phone, 390 px wide, Fast 3G, CPU slowed 4 times, 5 cold loads per page. Values are medians; the range is in brackets. LCP is Largest Contentful Paint. TBT is Total Blocking Time.

| Page | LCP live (ms) | LCP release (ms) | TBT live (ms) | TBT release (ms) | Size live (KB) | Size release (KB) |
|---|---|---|---|---|---|---|
| Home, Arabic | 2552 [2404-3912] | 2556 [2496-3664] | 794 | 861 | 879 | 882 |
| Home, English | 2168 [2140-2280] | 2204 [2124-2288] | 581 | 638 | 777 | 780 |
| Cataract surgery | 2824 [2652-3864] | 2860 [2672-3816] | 496 | 563 | 483 | 487 |
| Gallery | 2716 [2280-3808] | 2880 [2652-3528] | 196 | 291 | 659 | 814 |
| Videos | 2376 [2140-2504] | 2260 [2200-2568] | 38 | 56 | 436 | 439 |
| Lens Lab | 2212 [2152-2720] | 2184 [2140-2252] | 968 | 964 | 639 | 644 |

Layout shift (CLS) was 0 on every load of both builds. Raw values: [page-loads-2026-12-26.json](evidence/performance/page-loads-2026-12-26.json).

What it shows:

- The LCP ranges of the two builds overlap on every page. No clear change in loading.
- The gallery page is 155 KB heavier and its median TBT is about 95 ms higher. The new gallery shows more photos on the first screen.
- Home, English home and the cataract page have a median TBT about 60 ms higher. The cause was not looked into.

Limits: lab numbers from one PC, not from real visitors. The commits after a3d3042 change header and gallery spacing, fallback font names and the Lens Lab loading code. They were not measured again.

## Tap delay and frame rate

2026-12-26, one Windows PC with a real GPU. "Phone" is an emulated phone, 390 px wide, CPU slowed 4 times. Time from the tap to the next picture on screen, 3 runs, in ms. Raw values: [taps-and-frames-2026-12-26.json](evidence/performance/taps-and-frames-2026-12-26.json).

| Tap | Phone | Desktop |
|---|---|---|
| Home: theme | 160-176 | 32 (1 run) |
| Gallery: open a photo | 176-216 | 24-32 |
| Gallery: next photo | 24-40 | up to 24 |
| Gallery: close | 72-88 | 16-40 |
| Lens Lab: Trifocal | 128-192 | 16-24 |
| Lens Lab: Near | 200-216 | 24-40 |
| Lens Lab: Compare | 120-152 | 24 |
| Lens Lab: Night, first time | **768-808** | 128-160 |
| Lens Lab: More settings | 136-144 | 16-32 |
| Lens Lab: Reset | 344-400 | 56-64 |

Under 200 ms counts as good. The first Night tap was slow on the phone setting.

After the change for L-10 ([bug register](FINAL_BUG_REGISTER.md), branch `fix/open-notes`, not live), 2026-12-27, phone setting, 3 runs, in ms, measured one after the other. The live site was loaded from the internet, the branch from the same PC:

| Tap | Live (f337fa7) | Branch (1342173) |
|---|---|---|
| Night, first time | 944-1096 | 184-192 |
| Dim, first time | 736-880 | 136-208 |
| Night again | 384-424 | 120-176 |
| Reset | 336-408 | 240-280 |
| Near | 296-456 | 320-400 |

The longest single block of work after the first Night tap fell from 688-792 ms to 247-266 ms. Near did not change.

Lens Lab frame rate with the scene moving: 16.7 ms per frame (60 per second) on desktop and on the phone setting. Ready after 0.8 s on desktop and 2.6 s on the phone setting (Fast 3G, median).

## Not measured

| Measure | Note |
|---|---|
| Interaction to Next Paint of real visitors | Needs real use. No measuring code was added |
| Pinch in the gallery viewer | Phone |
| Any value on a real phone | See [REAL_DEVICE_TEST_RESULTS.md](REAL_DEVICE_TEST_RESULTS.md) |

## Facts that are not measurements of speed

| Item | Note |
|---|---|
| Footer height on phone (390 px wide) | Arabic 1162 to 1139 px. English 1371 to 1278 px |
| Footer height on desktop (1440 px) | Arabic 712 to 568 px. English 722 to 623 px |
| New dependencies | None |

Trello card for automation (#7) stays open.
