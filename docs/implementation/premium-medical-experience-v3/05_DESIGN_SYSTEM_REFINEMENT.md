# 05 · Design-system refinement (UI v3)

No new tokens, fonts, colours or external origins. Every component below uses the existing variables in `style.css` § 1:

- Surfaces: `--paper`, `--paper-2`, `--night`.
- Ink: `--ink`, `--ink-2`, `--ink-3`.
- Rules and accent: `--rule`, `--rule-ink`, `--accent`.
- Type and spacing: `--f-display`, `--f-en-display`, `--f-num`, `--s-*`, `--col-gap`.

Dark mode follows from the token re-values. Arabic is the default and English the variant. All layout uses logical properties (`inset-inline-*`, `padding-inline-*`) or grid areas, so it mirrors without per-language rules.

## Shared patterns (new)

| Pattern | Class | Rule |
|---|---|---|
| Section label | `.pb-label` | Accent, caption size. Upper case with tracking in English only (Arabic has no case). |
| Year numeral | `.pb-year`, `.rs-feature-year` | Newsreader italic, lining figures, accent colour. The large version is the featured year. |
| Tag | `.pb-tag` | Pill with a hairline `--rule-strong` border, caption size. Used for the field and "first author". |
| Play disc | `PLAY_DISC` (`main.js`), `.pb-play` | 64 px SVG disc: night fill at 78 %, ivory stroke and triangle, shadow. 36 px in lists, 84 px on the featured library card. Centred on the still. Scales to 1.06 on hover; no motion with reduced motion. |
| Withheld-preview plate | `.pb-plate` | Night-ground plate with an inset hairline frame and the video number in Newsreader italic. Used on the home page when a preview shows the surgical field. |
| Featured plate | `.rs-feature` | `--paper-2` ground, 2 px accent top rule, 3/9 split on desktop. |
| Identifier list | `.rs-ids` | `<dl>`: PMID and DOI in tracked caps, values in tabular figures. Always `lang="en" dir="ltr"`. |
| Image frames | all | Every `<img>` has `width`/`height` and a CSS `aspect-ratio` frame, so nothing shifts while it loads. |

## Home band (`.journey.pb`)

- **1100 px and wider:** a gallery triptych on a 3fr / 6fr / 3fr grid.
  - The caption column holds the head and the caption.
  - The featured photo is 3:2 with `object-fit: cover`.
  - The two mosaic photos are absolutely positioned inside the rows, so the featured photo alone sets the height.
  - Below, research and videos at 7fr / 5fr.
- **700 to 1099 px:** featured photo 2fr and mosaic 1fr; the caption runs below.
- **Under 700 px:** one column (head, featured photo, two-up mosaic, caption), then research, then videos.
- **No clamping anywhere.** Titles wrap in full. The line-clamp and ellipsis of v2 are removed.
- **Highlights are landscape photos only** (tested), because the frames are 3:2.

## Gallery (`.gal`)

- **Justified rows.**
  - Each plate has `--r = width / height` and `flex: var(--r) 1 calc(var(--r) * var(--row))`.
  - `--row` is 110 px on phones, 200 px on tablets and 248 px on desktops.
  - A row of mixed landscape and portrait photos therefore shares one height, and no photo is cropped.
  - A `::after` spacer stops the last row from stretching.
  - This scales to 30 to 60 photos with a third portrait without any layout change.
- **Lead plate.** The first photo of the current selection is full width, with its full caption beside it from 900 px. A portrait lead switches to a 5/7 split.
- **Phones.**
  - Plates show the short title only.
  - The number and the event line move to the viewer.
  - Titles wrap anywhere, so a long Latin word such as "(CapsuLaser)" never overflows.
- **Tools.**
  - Category chips (unchanged).
  - A quieter year index: italic numerals, the selected year underlined.
  - Event-collection cards: 88 px cover, name, count and year span.
  - A visible live count and a "Show all photos" reset.
- **Viewer** (`src/gallery/styles.css`).
  - Wide screens (1024 px and up): photo stage and a 300–360 px caption panel side by side.
  - Phones: the caption sits under the photo and scrolls (at most 34 dvh), so long Arabic captions are never cut.
  - Zoom button (pressed state inverts), loading ring, 48 px controls with an `#D99C6C` focus ring.

## Research (`.rs-*`)

- **Verified record.**
  - State line: field, then "✓ Verified publication record" in the accent colour.
  - The exact published title as `h4`, in Newsreader at 1.19–1.5 rem.
  - Journal in italic, then year, then volume/issue/pages when present.
  - Authors, with Dr. Maan in bold.
  - "In brief:" with the topic in the page language.
  - Footer: identifiers on one side, one "View publication · PubMed/DOI" link on the other.
- **Record being confirmed.**
  - The topic as a quieter `h4` (`--ink-2`), plus "Being confirmed" with a clock icon.
  - An info line saying that no link or identifier is shown yet.
  - No links, no identifier, no download.
- **Tools.** Search, year, field, record status and order, in a 2fr + 4 × 1fr row from 1100 px; two columns below that.

## Videos (`.vcard`)

- **Layout.** The featured card spans both columns and splits 7/5 from 1024 px. The other cards sit two per row with 16:9 stills.
- **Text.** Each card shows the title, then "Title on YouTube: …" (the verified original title, in italic), the summary, and a footer with the surgical-footage flag and "Watch on YouTube".
- **Link.** The whole card is one link to the canonical watch URL.
- **Channel panel.** `--paper-2` ground, YouTube mark, one line of text and the button.

## Screenshots

- Concepts: `evidence/ui-v3/concepts/`.
- Before: `evidence/ui-v3/before/`.
- After: `evidence/ui-v3/after/` (same matrix: home band, gallery, research and videos at 1440/390/360, AR/EN, light/dark).
