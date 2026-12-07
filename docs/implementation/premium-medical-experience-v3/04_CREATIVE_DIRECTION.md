# 04 · Creative direction: gallery, research and video library (UI v3)

Branch `wt/ui3`. Date 2026-12-06. Scope: the home-page professional band and the `/gallery/`, `/research/` and `/videos/` pages (AR and EN). This is not a site redesign. The approved identity stays: Premium Medical Editorial plus anatomical atlas, ivory paper, ink, one oxide-bronze accent, Newsreader / Noto Naskh / IBM Plex.

## Owner feedback (2026-12-06)

- The home band puts gallery, research and videos in narrow, equal columns: small thumbnails, plain text rows, research titles cut off, small play icons and weak hierarchy.
- It does not show the doctor's professional and academic standing.
- The three dedicated pages look too basic.

## Baseline

Screenshots: `evidence/ui-v3/before/`. Matrix: 1440, 390 and 360 px; AR and EN; light and dark. Measurements are in `before/measurements.json`.

- **Home band at 1440:** 142 px tall.
  - Three 124 px photos.
  - Research titles cut to one line with an ellipsis.
  - Videos shown as 20 px play icons beside text.
- **Gallery:** a uniform 3-column grid of 4:3 frames, so the portrait photos 09 and 20 shrink inside letterboxes.
  - No featured photo.
  - No navigation by year or event.
- **Research:**
  - Leads with the topic summary; the published title sits in small type underneath.
  - No featured paper.
  - PMID and DOI are not shown.
- **Videos:**
  - Five equal cards.
  - Small play badge in the corner.
  - No featured video.

## Three concepts (real prototypes)

Each concept was built as a throwaway page. The pages used the production CSS bundle, the self-hosted fonts and the real manifest data and images. They were captured at 1440 and 390 px in AR and EN, and the code was deleted after the decision.

Screenshots: `evidence/ui-v3/concepts/concept-{a,b,c}-{en,ar}-{1440,390}.jpg`

| | A · Luxury Medical Editorial | B · Scientific & Professional Archive | C · Immersive Physician Journey |
|---|---|---|---|
| Idea | A magazine spread: a featured photo triptych, one featured publication set large, and a large featured video with its play button. | A catalogue: count tiles, a bibliographic table (year, title, journal, PMID/DOI), small index cards. | A full-bleed dark chapter with a horizontal year rail mixing photos and papers, then a large video. |
| Brand fit | High: the existing chapter rules, bronze numerals and display serif. | Medium: correct tokens, but reads as a database rather than an editorial monograph. | Low to medium: the night ground belongs to the 3D chapters. A second dark band dilutes them. |
| Credibility | High: an exact paper title at display size, the journal and the first-author mark. | Highest per square centimetre: identifiers are visible. | Medium: the timeline is emotive, but papers become small tiles. |
| Desktop | Strong hierarchy. | Dense and flat. | Strong, but the rail hides items off-screen. |
| Mobile | Stacks cleanly: photo, mosaic, caption, paper, video. | The table collapses poorly at 360 px. | The rail needs horizontal swiping; long Arabic titles cut inside the tiles (seen in `concept-c-ar-1440.jpg`). |
| Accessibility | Simple reading order; every item is a normal link. | Tables need responsive handling. | Horizontal scrolling and hidden items are harder for keyboard and screen-reader users. |
| Comprehension | Patients see "lectures, papers, surgery" at a glance. | Needs reading. | Chronology is clear; the item types are not. |
| Performance | Three lazy photos and one or two video stills. | Light. | The rail loads more images on the home page. |
| Originality | Restrained; atlas plates for withheld previews. | Low. | High. |

## Decision: A, with B's rigour and C's chronology where they help

- **Home band = A.**
  - Gallery triptych: caption column, featured 3:2 photo and a two-photo mosaic.
  - Research: the featured verified publication set large (year, journal, field, first-author mark), three supporting verified records shown in full, and B's honest counts (19 topics, 13 verified).
  - Videos: a large still with a 64 px play disc, the title, the summary, two supporting rows and links to the library and the channel.
- **/research/ = A + B.**
  - A featured-publication plate.
  - Each verified record leads with its exact published title, then the journal, year and authors, and B's identifiers (PMID, DOI).
  - Records still being confirmed are visibly quieter and say so.
- **/gallery/ = A + C.**
  - A's lead plate.
  - C's chronology as a year index plus event collections, without a horizontal rail: justified rows keep every photo whole and in reading order.
- **/videos/ = A.**
  - A featured video plate, then large 16:9 cards in two columns and a channel panel.
- **Rejected:**
  - C's dark full-bleed band and horizontal rail, for brand dilution and accessibility.
  - B's table layout, which reads poorly on phones.

## Content rules kept

- **Nothing invented.**
  - Collections group only photos with an identical supplied event name.
  - Years come only from supplied years.
  - The first-author mark is read from the verified author list.
  - The featured paper (R03) and featured video (V05) are editorial choices among verified records.
- **No graphic surgical imagery on the home page.** Each preview was reviewed:
  - V02 (a drawn paintbrush) and V05 (the title slide) are `homeSafe`.
  - V01 and V04 show the operated eye, so the home page draws a typographic plate ("V.01") for them.
  - V03 keeps its privacy fallback everywhere.
- **Photos 16 and 17 stay out of every file.** The privacy guard in `tests/content-sections.spec.js` is unchanged.

Design tokens and components: `05_DESIGN_SYSTEM_REFINEMENT.md`.
