# Review records

Date: 2026-12-27. For the owner and for Dr. Maan.

The site keeps one record per reviewed item in `content/review-records.json`. A record is tied to one exact
version of the item. `npm run release:check` compares them on every build.

## The four states

| State | Meaning | Counts as reviewed |
|---|---|---|
| `pending` | No record | No |
| `owner-reported` | The owner reported on 2026-12-27 that Dr. Maan reviewed and approved the scientific information on the website | No |
| `lapsed` | The item changed after its record | No |
| `approved` | A formal review: reviewer, review date and evidence reference, for the current version | Yes |

## What "owner-reported" means

- The owner's statement is recorded, with the date it was received (2026-12-27).
- It is linked to the text that was live then (site code `6645e82`).

## What it does not mean

- It is not a signature and not a formal approval. No review date is known, so none is written.
- It does not cover optical models, 3D models, drawings or scenes. They have no record.
- It does not cover software testing, media rights, or publication names.
- It does not prove authorship, priority ("first in the region") or professional counts.
- It does not cover text written or changed after that date, including chat texts.

The site still shows the material as "pending physician review". That changes only after a formal review.

## How a formal approval is recorded

A person does this, after Dr. Maan has reviewed the item.

1. Run `node scripts/review-versions.mjs` and check that the record's `hash` is the current one
   (`--json` prints the full hash).
2. Show Dr. Maan that version. Keep the signed or written confirmation outside this public repository.
3. Add an entry to the private review register, numbered `REV-YYYY-NNN` (for example `REV-2027-001`). The
   register stays outside this public repository. It says who reviewed what, when, and where the signed or written
   confirmation is kept.
4. In the record set `status` to `approved`, `reviewer` (the reviewer's own name), `reviewedOn` (the real review
   date) and `evidenceRef` (the register number). Add a record if there is none.
5. Run `npm run release:check`.

The check stops the build if:

- an approval has no reviewer, date or reference;
- the reference is not `REV-YYYY-NNN` ("none", "n/a", "pending" or "tbd" are refused);
- the reviewer is a placeholder, or the wording mentions the owner or a report;
- an `owner-reported` record has a review date or an evidence reference;
- a date is in the future, an id is unknown or repeated, the kind is wrong, or the file is not valid JSON.

The check cannot open the private register. The person who writes the number is responsible for the entry.

Two more rules:

- An atlas image marked `reApprovalNeeded` in its manifest cannot have an `approved` record. Clear the flag first.
- `medicalReview.status` in `release-status.json` may say "complete" only when every item is approved.

## What lapses a record

| Kind | Items | Lapses when |
|---|---|---|
| text | 17 | The wording or data changes. Comments and line ends do not count |
| model | 8 | A listed source file changes, even a comment |
| drawing, scene | 2 | A listed source file changes, even a comment |
| atlas | 27 | The image files or the manifest entry (without review fields) change |

A lapsed record does not stop a release. It counts as not reviewed. Ask for a new review; do not copy the new
hash into an old record.

Some text items also hold wording that is not medical (buttons in the vision simulator, the booking answer in
the FAQ). A change there also lapses the record. This errs on the safe side.

## Not covered by any record

These are not versioned, so no record covers them, including the owner's report:

- the doctor's biography and roles;
- his qualifications;
- the surgery statistic ("25,000+");
- sentences written directly in `main.js`;
- control labels and notes inside the viewer interface files (for example `src/cataract-sim/ui.js`);
- page titles and search (SEO) descriptions;
- gallery captions.

## Version inventory at the owner's confirmation

Site code `6645e82`. 54 items. `node scripts/review-versions.mjs --json` lists the files behind each one.

| Id | Kind | Hash (first 12) | Record |
|---|---|---|---|
| `text:procedures` | text | `b5ee739a5f43` | owner-reported |
| `text:lens-lab` | text | `f8474a4e7a27` | owner-reported |
| `text:site-education` | text | `45731442f260` | owner-reported |
| `text:doctor-data` | text | `2ecb18993ebd` | owner-reported |
| `text:clinical-profile` | text | `961b34c3fa08` | owner-reported |
| `text:research` | text | `fa8838dbf87f` | owner-reported |
| `text:videos` | text | `88bf015f7b24` | owner-reported |
| `text:light-journey` | text | `b160e2a87d69` | owner-reported |
| `text:vision-sim` | text | `2a9a0924d31b` | owner-reported |
| `text:cataract-sim` | text | `4456d3e460ba` | owner-reported |
| `text:procedure-compare` | text | `9cbc689722bc` | owner-reported |
| `text:ssim-kpl` | text | `6e4fcaf5c4cf` | owner-reported |
| `model:ssim-kpl` | model | `c0228e512a7b` | pending |
| `text:ssim-icl` | text | `36f2419df59c` | owner-reported |
| `model:ssim-icl` | model | `0b4601993444` | pending |
| `text:ssim-ivt` | text | `d4dab737f0c3` | owner-reported |
| `model:ssim-ivt` | model | `77f3844c4b02` | pending |
| `text:ssim-iol` | text | `f68d1b4f3aca` | owner-reported |
| `model:ssim-iol` | model | `c9b4e955a07f` | pending |
| `text:ssim-cxl` | text | `5b21f99e275e` | owner-reported |
| `model:ssim-cxl` | model | `48c7540db53e` | pending |
| `text:ssim-laser` | text | `a784fc3a754f` | owner-reported |
| `model:ssim-laser` | model | `6f67561f3e8d` | pending |
| `model:vision-optics` | model | `e31f90db51b9` | pending |
| `model:cataract` | model | `820a52b6615a` | pending |
| `drawing:light-journey` | drawing | `64aceb557a89` | pending |
| `scene:lens-lab` | scene | `7a967cdd5662` | pending |
| `atlas:cataract-surgery-l2-hero` | atlas | `e71bb398a434` | pending |
| `atlas:cataract-surgery-l1-card` | atlas | `b5e6577ad6e1` | pending |
| `atlas:cataract-surgery-l3-lens-capsule` | atlas | `97ed6927400d` | pending |
| `atlas:cataract-surgery-l3-iol-in-bag` | atlas | `482e7755c1c2` | pending |
| `atlas:lens-implants-l2-hero` | atlas | `dcebad172b6b` | pending |
| `atlas:lens-implants-l1-card` | atlas | `76951dcd7975` | pending |
| `atlas:lens-implants-l3-iol-in-bag` | atlas | `2482e4cbc24c` | pending |
| `atlas:lens-implants-l3-optic-types` | atlas | `965087ef67f2` | pending |
| `atlas:laser-vision-correction-l2-hero` | atlas | `e642d45eba56` | pending |
| `atlas:laser-vision-correction-l1-card` | atlas | `649aa3de6b67` | pending |
| `atlas:laser-vision-correction-l3-corneal-layers` | atlas | `93963d53d39c` | pending |
| `atlas:laser-vision-correction-l3-ablation-profile` | atlas | `06a5e0ef514b` | pending |
| `atlas:icl-l2-hero` | atlas | `686befa13641` | pending |
| `atlas:icl-l1-card` | atlas | `99b50dbb8416` | pending |
| `atlas:icl-l3-vault-section` | atlas | `c9112fdec594` | pending |
| `atlas:keratoconus-cxl-l2-hero` | atlas | `c0f4512c150d` | pending |
| `atlas:keratoconus-cxl-l1-card` | atlas | `074502213f0d` | pending |
| `atlas:keratoconus-cxl-l3-cone-section` | atlas | `c281385cfe92` | pending |
| `atlas:keratoconus-cxl-l3-collagen-crosslinks` | atlas | `769ea74fda82` | pending |
| `atlas:corneal-transplant-l2-hero` | atlas | `4645d0434577` | pending |
| `atlas:corneal-transplant-l1-card` | atlas | `df5658c39ca9` | pending |
| `atlas:corneal-transplant-l3-graft-section` | atlas | `7adf9e9ef8f6` | pending |
| `atlas:corneal-transplant-l3-sutured-junction` | atlas | `936aa198df17` | pending |
| `atlas:intravitreal-injections-l2-hero` | atlas | `d391a9c6a5d2` | pending |
| `atlas:intravitreal-injections-l1-card` | atlas | `755e4a52f7bd` | pending |
| `atlas:intravitreal-injections-l3-pars-plana-entry` | atlas | `c7955d57e976` | pending |
| `atlas:intravitreal-injections-l3-macula` | atlas | `4b759c86a9da` | pending |
