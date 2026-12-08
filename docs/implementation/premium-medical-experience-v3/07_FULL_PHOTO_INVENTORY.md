# 07 — Full photo inventory (2026-12-06)

**Source:** the owner's photo folder, read only. Nothing was renamed, changed or deleted. The full register (file names, SHA-256 hashes, sizes, raw captions, contact sheet) is kept in the private intake folder outside Git. This document uses stable IDs only: `1`–`20` for the numbered files and `U01`–`U39` for the unnumbered WhatsApp exports, in file-name order.

**Method**
- SHA-256 for exact duplicates.
- Perceptual hashes (dHash and aHash) of every unnumbered file against every numbered file and against each other.
- Every pair under distance 12 was opened and compared by eye. All 39 unnumbered photos were also looked at one by one (asset team, Sonnet), then the contact sheet was checked again by the orchestrator (Opus).
- No face recognition was used. No unknown person was identified.

**Counts**

| | Files |
|---|---|
| Total in the folder | 59 |
| Numbered (`1`–`20`) | 20 |
| Unnumbered (`U01`–`U39`) | 39 |
| EXIF or GPS data | 0 files |
| Exact duplicates | 1 pair (`U16` = `U36`) |
| Long side | 768–1,589 px |

**Why only 18 photos were published before:** 18 of the 20 numbered photos were published; 16 and 17 are private. The 39 unnumbered files were held back as a group because they had no captions. Reviewed one by one, most of them are WhatsApp re-sends or alternate frames of scenes that are already published:

| Relation of the unnumbered file | Count | IDs |
|---|---|---|
| Re-encode or near-identical frame of a numbered photo | 5 | U07, U20, U24, U27, U28 |
| Alternate frame of a published or another unnumbered scene | 19 | U03, U06, U08, U10, U12, U13, U14, U16, U17, U19, U21, U22, U23, U26, U31, U33, U35, U36, U37 (U36 is the exact copy of U16) |
| Distinct photo, same session as a numbered photo | 3 | U02 (6), U04 (5), U11 (2) |
| Distinct photo, event shown by the backdrop | 9 | U01, U05, U09, U15, U18, U25, U34, U38, U39 |
| Distinct photo, event not shown | 2 | U29, U32 (corrected 2026-12-08 to match doc 08) |
| Clinical scene with a patient | 1 | U30 |

(U28 is listed as a near-duplicate: it is the same shot as photo 15 without the text label added later; see 09.)

The decision for each file is in `08_PHOTO_PUBLICATION_STATUS.md`.
