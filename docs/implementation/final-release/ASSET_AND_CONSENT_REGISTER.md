# Asset and consent register

Purpose: which photos and video thumbnails are public, on what basis, and what is missing.
Status: Written consent is not on file for V01. photo-16 and photo-17 are not published.

No names of people appear here. Earlier mapping: [doc 30](../phase-2-final-closure/30_PHOTO_ASSET_MAPPING_AND_PUBLICATION_STATUS.md). Video checks: [doc 32](../phase-2-final-closure/32_YOUTUBE_VIDEO_AND_CHANNEL_VERIFICATION.md).

## Photos

| Item | Public? | Basis | Open |
|---|---|---|---|
| 30 published gallery photos (23 conferences, 7 meetings) | Yes | Passed the publication rules in doc 30 | Owner still to confirm two caption details noted in doc 30 |
| photo-16 | No | Owner statement in project chat, 2026-12-17: the patient agreed to the photo and to captions naming the patient and the treatment | Bilingual captions and alt text not supplied. Written consent not on file |
| photo-17 | No | Same as photo-16 | Same as photo-16 |
| Unnumbered extra photos | No | No captions or mapping (doc 30) | Owner may send numbers and captions |

Rule: photo-16 and photo-17 stay private until the owner supplies captions and alt text in both languages and answers question 1 in [OWNER_APPROVAL_PACKAGE.md](OWNER_APPROVAL_PACKAGE.md).

## Image files

| Check | Result |
|---|---|
| WebP derivatives | Published photos: in `public/images/gallery/`. photo-16 and photo-17: only in an untracked local folder, never committed |
| Original photos | Unchanged. SHA-256 verified |
| Private photos in build | Absent by file name (`content-sections.spec.js`, in the deploy gate). Live site, 2026-12-26: no page refers to them and the expected file names return 404 |

## Video thumbnails

| Item | Where shown | Basis | Written consent |
|---|---|---|---|
| V01 (operated eye, iris cyst video) | Home page (second, after featured V05) and video library | Consent record in code: `source` is owner statement in chat 2026-12-17, `documentReference` is `null` | Not on file. Open |
| V05 | Home page (featured) | Existing record | Not re-checked in this release |
| V02 | Home page | Existing `homeSafe` list | Not re-checked in this release |

`homeSafe` is still V02 and V05. V01 reaches the home page only through its consent record. Narrowing the record's scope removes it from the home page and restores the plate.
