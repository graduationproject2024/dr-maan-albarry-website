# 08 — Photo publication status (v3)

**Result:** the gallery goes from 18 to 30 photos. 12 distinct photos are added (`photo-21` … `photo-32`). Photo 15 gets the clean original of the same shot (see 09). Every one of the 59 files has a status below.

**Caption rules**
- A photo from the same session as a numbered photo reuses that photo's public caption.
- Other photos state only what the photo itself shows: the conference name on the backdrop, the podium or the screen.
- A year is given only when the backdrop shows it or the matched numbered photo's owner caption gives it. Nothing is inferred (so `photo-25`, `photo-26`, `photo-31` and `photo-32` carry no year).
- Where the people pictured are not confirmed, the caption says only "From …" the event shown, never that someone spoke or took part (2026-12-08).
- Alt text describes what is visible ("a speaker at the podium"). It names Dr. Maan only where the photo shows his name (`photo-28`).

## Published (30)

| Public ID | Source | Category | Caption basis |
|---|---|---|---|
| photo-01 … photo-14, photo-18 … photo-20 | numbered 1–14, 18–20 | as before | owner captions (unchanged) |
| photo-15 | U28 (clean original of 15) | conferences | owner caption of 15 (unchanged) |
| photo-21 | U01 | conferences | backdrop and overlay: "Saudi 2024 Ophthalmology – The Red Sea" (#SOS2024). Event named as printed; caption "From …" (2026-12-08) |
| photo-22 | U02 | conferences | same debate session as 6 |
| photo-23 | U04 | conferences | same lecture as 5 (MyoRing slide visible) |
| photo-24 | U05 | conferences | backdrop: 5th International Ophthalmology Conference, Moorfields Eye Hospitals UAE, "14–15 January 2023" → year 2023; caption "From …" (2026-12-08) |
| photo-25 | U09 | conferences | podium: 11th EPOMEC |
| photo-26 | U11 | conferences | same slide and session as 2 |
| photo-27 | U15 | conferences | backdrop: RSOS 2019 (5th Red Sea Symposium) |
| photo-28 | U18 | conferences | screen: EPOMEC 2019 keratoconus symposium, name "Maan Al Barry" |
| photo-29 | U25 | meetings | backdrop of 12 (ELITA and SILK launch, Riyadh 2025) |
| photo-30 | U34 | conferences | overlay: "Saudi 2024 Ophthalmology – The Red Sea"; letters "THE RED SEA" behind. Event named as printed; caption "From …" (2026-12-08) |
| photo-31 | U38 | conferences | podium: 10th EPOMEC, Dubai skyline on the screen. **No year** (corrected 2026-12-08): the owner captioned photo-01 (11th EPOMEC podium) and photo-03 (10th EPOMEC stage) both "Dubai 2024", so the year of this edition cannot be told from the photos |
| photo-32 | U39 | meetings | backdrop: Moorfields Eye Hospitals UAE, "5th …" (same hall as 4). No year (the date is not legible); caption "From …", no claim about the people (2026-12-08) |

Derivatives: `public/images/gallery/photo-NN-480.webp` and `-960.webp` (WebP quality 80, metadata not written, no upscaling; `photo-31` tops out at its native 768 px width). Sizes: 12–125 KB each.

## Not published (29)

| Status | IDs | Reason |
|---|---|---|
| Private (privacy) | 16, 17 | captions disclose a named patient's treatment; specific consent needed (unchanged) |
| Private (privacy) | U30 | operating-room scene with a patient visible; no documented consent. It would be the only operating-room photo, so that category stays hidden. |
| Duplicate | U03, U06, U07, U08, U10, U12, U13, U14, U16, U17, U19, U20, U21, U22, U23, U24, U26, U27, U31, U33, U35, U36, U37 | re-send or alternate frame of a published photo; adds nothing new |
| Replaced | numbered 15 (file) | same shot as U28 with an added text label; U28 is used instead, caption unchanged |
| Held for the owner | U29 | dark selfie; event not shown |
| Held for the owner | U32 | good photo, but no event is visible and the people cannot be confirmed |

> **Note 2026-12-17.** Current code count: **30 published** (`publishedPhotos()`: 23 conferences, 7 meetings; operating room 0). Photos 16 and 17: the owner stated in chat on 2026-12-17 that the patient agreed to publication with captions that name the patient and the treatment. Derivatives (`photo-16/17-480/960.webp`, metadata-free) were prepared outside the repository (private staging, not committed). They stay unpublished until the bilingual captions and alt text are supplied; the row above is kept as the record of 2026-12-08.

## Owner to confirm (does not block publication of the 12)

1. That the speaker or group in photo-21, 24, 25, 27, 29, 30, 31 and 32 includes Dr. Maan. Alt texts stay neutral until then; captions 25 and 31 say only "From the … EPOMEC" and the title of 30 no longer says "Speaking" (2026-12-08). Captions 21, 24, 30 and 32 also say only "From …" (2026-12-08). Caption 27 reuses the owner's caption of the same session.
2. Third parties in group photos 29 and 32: acceptable to show (as in the already-published group photos 10 and 12).
3. Years of the 10th and 11th EPOMEC (photos 1, 3, 25, 31: the owner's captions give 2024 for both editions) Photo-24's backdrop shows the 5th Moorfields conference on 14–15 January 2023, matching the owner's "2023" for photo 4. Whether "Saudi Ophthalmology 2024 – The Red Sea" (photos 21, 30) is the same event as the owner's "Red Sea International Ophthalmology conference 2024" (photo 20).
4. U29 and U32: publish or not, and with which caption.
5. U30: only with the patient's written consent.
6. Credit for the event photographer's pictures (20, 21, 30), if wanted.
