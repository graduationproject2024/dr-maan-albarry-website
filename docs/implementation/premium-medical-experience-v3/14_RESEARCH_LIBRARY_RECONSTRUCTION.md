# 14 · Research library reconstruction (`/research/`, `/en/research/`)

Code: `main.js` (`researchItem`, `researchFeature`, `renderResearchPage`), `src/research/index.js` (search and filters), `src/professional/research.js` (data), `style.css` § "/research/".

## Before → after

| | Before (v2) | After (v3) |
|---|---|---|
| Lead | Count tiles, then the timeline | Count tiles, then a featured-publication plate (R03, PLoS One 2021, Dr. Maan first author) with the exact title, journal, field, authors, PMID, DOI and "View on PubMed" |
| Verified record | Topic summary as the heading; published title in small type | The exact published title as the heading; journal (italic) · year · volume/issue/pages when present; authors; "In brief:" topic in the page language; PMID and DOI; one "View publication" link |
| Unverified record | Same weight as a verified one, with a small note | Visibly quieter heading, "Being confirmed" state, and a note: "publication record being confirmed, so no link or identifier is shown yet." No link, no identifier, no download |
| Tools | Search, year, field, order | Search (now also by PMID/DOI), year, field, **record status** (all / verified / being confirmed), order; live count; reset |

Screenshots:
- Before: `evidence/ui-v3/before/research-{ar,en}-{1440,390,360}-{light,dark}.jpg`
- After: `evidence/ui-v3/final/research-…` The earlier `ui-v3/after/` and `ui-v3/after-fix/` folders predate commit e754ec3 (gallery 18 to 30 photos, research 13 to 15 linked) and ea45368 (photo captions).

## Record shape (optional fields)

`verified` is now `{ title, journal, year, authors, doi, pmid, url, volume, issue, pages }`:

- **Required for a verified record:** `title`, `journal`, `year`, `authors` and `url`.
- **Optional:** `doi`, `pmid`, `volume`, `issue` and `pages` are `null` until verified, and are set through the optional last argument of `ver(…, { volume, issue, pages })`.
- **Nothing was added to any record in this work.** Volume, issue and pages are `null` for all 13 records, because the verification team has not supplied them yet.

Rendering helpers:

- **`researchIdentifiers(rec)`** returns only well-formed values. A PMID must be 1–9 digits; a DOI must match `10.NNNN/…`. Links are built only from those values.
- **`researchLocator(rec)`** formats `16(2):e0246607` (or `12`, or `pp. 45-52`) and returns an empty string when no field is present, so nothing renders.
- **`researchStatus(rec)`** returns `verified` or `pending`.
- **`isLeadAuthor(rec)`** reads the first name in the verified author list.
- **`featuredResearch()`** returns R03. If R03 ever loses verification, it falls back to the newest verified record.

Tests cover:

- The locator with all fields, with the volume only and with the pages only.
- Malformed PMIDs and DOIs, which never become links.
- That every item on the page shows exactly the identifiers on its record.
- That the 6 records being confirmed show none, and that no link is empty or offers a download.

## Honesty rules kept

- 19 topics and 15 verified records (13 when this page was built; R01 and R02 were linked in `e754ec3`, doc 12). The counts are computed from the data.
- ScholarlyArticle JSON-LD is emitted for the verified records only (15 now; unchanged and tested).
- The "first author" badge is a name match on the indexed surname (`/barr(y|i)/i`; "Al Barri" added for R01 in `e754ec3`). It is a heuristic: R02 ("Maan Omar Albarry") and R05 ("Mann Barry") show the badge on indexed name forms the owner still has to confirm (docs 12, 13). An explicit `firstAuthor` field in the data would be safer; proposed for the next content pass.
- The 6 records being confirmed (R01, R02, R10, R11, R14, R16) show only Dr. Maan's topic summary, with no candidate title, DOI or link.
- The supplied year places a record in the timeline. The published year is shown with the citation; for example, R15 is supplied as 2017 and published in 2018.

## Open (content, not code)

- Volume, issue and pages are to be supplied by the metadata team. Add them to `ver(…, { volume, issue, pages })` and the page renders them.
- R01, R02, R10, R11, R14 and R16 are still being confirmed (see `phase-2-final-closure/31`).
