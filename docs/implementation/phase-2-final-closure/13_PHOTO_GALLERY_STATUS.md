# Photo gallery, research and video library (professional journey)

Owner brief 2026-11-30. Branch `wt/content`. Publication decisions are recorded privately (not in the repository).

## Pages

| Section | Arabic | English | Content |
|---|---|---|---|
| Photo gallery | `/gallery/` | `/en/gallery/` | `src/professional/gallery.js` (18 photos) |
| Research | `/research/` | `/en/research/` | `src/professional/research.js` (R01–R19) |
| Video library | `/videos/` | `/en/videos/` | `src/professional/videos.js` (V01–V05) |

All six are registry entries (`section-registry.js`): routes, breadcrumbs, sitemap, prerender, titles, descriptions,
canonical/hreflang, `llms.txt`, footer, drawer (indented under About) and one "Journey / المسيرة" disclosure in the
desktop header. The home page gains one compact band at the end of chapter 04 (three photos, the three newest
research topics, three video titles as text: no surgical image on the home page).

## Photo gallery

- 18 of the 20 supplied photos are published. Two show patients and stay private: they are in no file, manifest,
  build or test fixture (`tests/content-sections.spec.js` scans `public/` and `dist/`).
- Publishing rule (`isPublishablePhoto`): `publicationStatus: 'published'`, bilingual alt text, documented permission,
  EXIF removed, known category; the operating room also needs a patient-privacy review. No operating-room photo was
  approved, so that filter does not show.
- Captions: the owner's Arabic with typos and punctuation fixed, an English translation, a short title for the grid.
  No date, name or event was added. Photo 13's wording is deliberately general ("an ophthalmology conference, 2025")
  until the owner clarifies it; photo 18 shows the year only.
- The grid is prerendered (readable without JavaScript, each photo links to its full file). The lazily loaded viewer
  (`src/gallery/`) adopts it: modal dialog, title + full caption + details, "n / total", previous/next, RTL-aware
  arrow keys, Home/End, swipe, Escape, backdrop, focus kept inside and returned, and the browser Back button closes
  it without leaving the page. Photos are contained, never cropped.

## Research

- 19 topics as supplied; 13 have a verified publication record (PubMed / Crossref, each lists Dr. Maan as an author):
  exact title, journal, publication year, authors and a "View publication" link. The other 6 (R01, R02, R10, R11,
  R14, R16) show the topic summary only, marked "publication record being confirmed", with no link or DOI.
- The page states both counts. ScholarlyArticle JSON-LD only for the 13 verified records.
- Search (Arabic and English, forgiving of diacritics, letter forms and digit scripts), year and field filters,
  newest/oldest order, a live result count and an empty state with a way back.

## Video library

- Five cards; each is one link to `https://www.youtube.com/watch?v=<id>` (IDs validated, URLs built only from the
  ID), new tab, `rel="noopener noreferrer"`. No iframe, no YouTube script, no API key.
- V03 has no preview image (its YouTube preview shows a patient): a labelled fallback is shown instead.
- Unverified claims (priority since 2014, ESCRS best-video 2020) are held.

## Open items (owner)

- Photo 13: which conference.
- R11 reads "intravenous Avastin" as supplied; confirm the route of administration.
- R01, R02, R10, R11, R14, R16: publication records to confirm.
- The 390 px home-page height limit was raised for the new band (tests/phase1-pages.spec.js); the desktop limit is unchanged.
