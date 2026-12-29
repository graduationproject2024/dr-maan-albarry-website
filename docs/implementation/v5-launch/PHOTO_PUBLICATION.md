# Publishing and withdrawing photos 16 and 17

State: **both photos are held.** This work adds the mechanism only. No real photo file, caption or description is in
this repository.

## Parts

| Part | Role |
|---|---|
| `content/photo-publication.json` | Public register: status (`held`, `released`, `withdrawn`), hashes, opaque references. No names, no captions, no private paths |
| Private repository | The image files and caption records of **released** photos only |
| `feature-flags.js` `newPhotos` | Off. Nothing new is published while it is off |
| `MEDIA_SOURCE` | unset: no new photos. `fixtures`: drawn test squares (tests). `restricted`: `.released-media/` (deployment only) |
| `src/professional/released-photos.js` | Appends released photos at the end of the gallery, so catalogue numbers do not move |
| `scripts/media/verify.mjs` | Fail-closed checks before and after every build |
| `.github/workflows/deploy.yml` | Fetches the private repository only when an entry is `released` |

A photo is published only when all of these are true: the flag is on, its entry is `released`, and `MEDIA_SOURCE`
supplies its files.

## What stops the build

- A released image or caption record is missing, or its hash differs.
- A file has an EXIF, XMP or ICC chunk, any other non-picture chunk, or appended data. Its size differs from the manifest.
- A released entry lacks `consentRef`, `facilityClearanceRef`, `privacyReviewedOn`, or a title, caption or alt text in
  both languages. An operating-room photo lacks `patientPrivacyReviewed`.
- The media folder holds a file that is not listed as released.
- The built gallery folder holds an original or source-style name, or a file that is not listed.
- A file of a `held` or `withdrawn` entry is in `public/` or in the build.
- `restricted` outside a deployment (`DEPLOY=1`), `fixtures` inside one, or an unknown `MEDIA_SOURCE`.
- A deployment with the flag on and a released entry, but no `restricted` source.

Flag on and nothing released is not an error. The build prints one line and has no new photos.

The checks cannot see what a picture shows. A person must do the privacy review of every image.

## What the owner must provide first

1. The local folder that holds the two source files. Derivatives are made only in a private folder outside this repository.
2. Paper consent recorded in the private register under `CR-16` and `CR-17`, checked for website use.
3. The facility clearance answer for each image, and its reference.
4. A private GitHub repository. Its name goes in the repository variable `MEDIA_REPOSITORY` (`owner/name`).
5. A read-only deploy key on that repository. The private half goes in the secret `MEDIA_DEPLOY_KEY` of the
   `github-pages` environment.

## Releasing a photo

1. Make WebP derivatives (480 and 960 px wide; 1440 is optional). Crop as little as possible. Remove identifying
   documents, screens, badges and other people without permission. Strip all metadata and the colour profile.
   Name them `photo-16-480.webp`, `photo-16-960.webp`.
2. Write `cap-16-v1.json` with factual text:

   ```json
   { "category": "conferences | operating-room | meetings",
     "title": { "ar": "…", "en": "…" }, "caption": { "ar": "…", "en": "…" }, "alt": { "ar": "…", "en": "…" },
     "year": null, "event": null, "location": null }
   ```

   `event` and `location` are `{ "ar", "en" }` or `null`. An operating-room photo also needs
   `"patientPrivacyReviewed": true`.
3. Put only these files in the root of the private repository. `README.md` and `.gitattributes` are allowed.
4. In a public pull request, change only the manifest: `status`, the SHA-256, width and height of each file,
   `captionSha256`, `facilityClearanceRef`, `privacyReviewedOn`, `releasedOn`. The caption hash is taken over the text
   with LF line ends:
   `node -e "import('./scripts/media/verify.mjs').then(m => console.log(m.captionHash(require('fs').readFileSync(process.argv[1]))))" <file>`
5. Turn on `newPhotos` in `feature-flags.js` (its own small commit) and merge with the owner's approval.
6. After deployment, check both gallery pages and the photo viewer.

If the private repository cannot be fetched, the job fails and the previous site stays up.

The gate (`verify.yml`) never uses `restricted`. It uploads screenshots, so it must not see the private files.

## Taking a photo down

Do these in order. One photo can be withdrawn while the other stays.

1. Delete the photo's images and caption record from the private repository. Do this first: while the other photo is
   still released, a withdrawn photo's file in the folder stops the build.
2. Set the entry to `"status": "withdrawn"`, merge and deploy. A rollback of the flag alone also removes all new photos.
3. Delete the remaining `github-pages` artifacts of earlier deployment runs (Actions, each run, Artifacts).
4. Remove the files from the private repository's history (rewrite it, or delete and recreate the repository).
   Revoke the deploy key if the repository is deleted.
5. Wait for the Pages cache (about 10 minutes), then check that each image URL returns 404.
6. Ask search engines to remove the image and page URLs (for example the Google Search Console removals tool).
7. Record the date and reason in the private register.

**Copies that people already saved, and third-party caches or archives, cannot be recalled.**

Never re-run an old deployment run: it rebuilds the old commit.

## Repository note

`package.json` has no `deploy` script, and none should be added: publishing through a `gh-pages` branch would put
photos into permanent public history. The `gh-pages` development dependency is still listed and unused.

## Tests

- `npm run test:media`: every stop above, with drawn fixtures.
- `npm run test:v5`: `tests-v5/photos.spec.js`, a flag-on build with two fixture photos.
- `tests/content-sections.spec.js`: the 61 known gallery files byte for byte, the count, and no trace of 16 or 17.

Fixtures are redrawn with `node tests/fixtures/media/generate.mjs`.
