# 10 · Photo gallery reconstruction (`/gallery/`, `/en/gallery/`)

Code: `src/gallery/markup.js` (prerendered markup), `src/gallery/index.js` (viewer and filters, lazily loaded), `src/gallery/styles.css` (viewer), `style.css` § "/gallery/" (page), `src/professional/gallery.js` (data and helpers).

## Before → after

| | Before (v2) | After (v3) |
|---|---|---|
| Grid | 3 equal columns of 4:3 frames; portrait photos letterboxed small | Justified rows: each plate's width follows its own aspect ratio, so rows share one height and every photo is whole |
| Hierarchy | 18 equal tiles | A lead plate (the first photo of the selection) at full width, with its full caption |
| Navigation | Category chips | Category chips, a year index, event collections, a visible live count and a reset |
| Viewer | Caption under the photo, clipped to 7.2 em with a hidden scroll | Caption panel beside the photo from 1024 px and below it on phones; it scrolls and is focusable, so text is never cut |
| Zoom | none | Button, `+`/`-`, double click or double tap. Twice the fitted size, panned by dragging or scrolling. Escape returns to the fitted view first |
| Loading | none | A ring and a dimmed frame until the full-size file arrives (`aria-busy`) |

Screenshots:
- Before: `evidence/ui-v3/before/gallery-{ar,en}-{1440,390,360}-{light,dark}.jpg`
- After: `evidence/ui-v3/final/gallery-…` The earlier `ui-v3/after/` and `ui-v3/after-fix/` folders predate commit e754ec3 (gallery 18 to 30 photos, research 13 to 15 linked) and ea45368 (photo captions).
- Viewer: `evidence/ui-v3/after/viewer-*.jpg` (viewer shots not re-taken)

## Data-driven and ready for about 30 to 60 photos

- **Adding a photo.** Append a `photo(n, w, h, {...})` record to `GALLERY`. The grid, counts, year index, collections, viewer, structured data and sitemap image list all follow. No count appears in code or tests: the tests derive "n / N" from `publishedPhotos()` (coordinator note 2026-12-07).
- **Years.** `galleryYears()` lists only supplied years. A photo without a year appears under "All years" only, and no year is ever inferred.
- **Collections.**
  - `galleryCollections()` groups photos only when their supplied `event.en` is identical, and only events with two or more photos.
  - Today that gives EPOMEC (5), ESCRS (2) and CapsuLaser (2).
  - Red Sea photos carry three different supplied event names, so they are not merged.
- **Categories.** A filter shows only for a category that has published photos. The operating room has 0 approved photos, so it shows no chip (tested).
- **Portrait photos.** Their plate basis is `0.75 × row height`, so a row holds one or two portrait photos among landscape ones. Phones use a 110 px row, so two landscape photos fit side by side at 360 px.
- **Home highlights** must be landscape (tested), because the home page frames them 3:2.

## Viewer behaviour (tested in `tests/content-sections.spec.js`)

- **Dialog behaviour.**
  - Opens as a modal `<dialog>`, labelled by the photo title and described by the caption.
  - Shows "n / N" visibly and "Photo n of N" to screen readers.
  - Focus moves to Close, Tab stays inside, and focus returns to the opening plate.
- **Moving between photos.**
  - Previous and next buttons.
  - Arrow keys, mirrored in Arabic.
  - Home and End.
  - Swipe, mirrored in Arabic; a short drag settles back.
  - Escape, the backdrop and the browser's Back button close it; Back stays on the page.
  - Fixed 2026-12-12: closing removes the viewer's history entry only while it is still the current one. Before, a
    jump several pages back with the viewer open (the Back button's history list) went one page further than chosen,
    because the site's router had already left the gallery. Test: `tests/content-sections.spec.js` ("inside the site
    (client-side pages)"); it fails without the fix (the visitor ends on `about:blank`). Same guard as the Instruments
    dialog (doc 23).
- **Filters.** The viewer walks the current selection only: category, year or collection.
- **Zoom.**
  - Doubles the fitted size.
  - First Escape returns to the fitted view, the second closes.
  - The arrows hide while zoomed, and swipe pans instead of changing photo.
- **Caption.**
  - The longest Arabic caption was checked at 1280×800 and 360×640.
  - Scrolled to the end, its last line lies inside the panel, and the panel lies inside the viewport.
- **No overlap.** The image never overlaps the caption, whether the caption is below or beside it.

## Privacy

Photos 16 and 17 are in no file, manifest, build or test fixture. The guard test is unchanged and passes. It scans `public/` and `dist/` and builds the file names at runtime. No new image file was added in this work.

## Open

- Twelve more records (photos 21 to 32) will be added by the coordinator after merge.
- The layout needs no change for them. After they land, re-check the "All" view at 360 px and the collection list, which will grow if events repeat.
