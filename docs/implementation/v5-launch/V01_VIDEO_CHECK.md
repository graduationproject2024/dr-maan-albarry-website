# V01 check: “Removing a free-floating iris cyst”

Record: `src/professional/videos.js`, id `V01`, YouTube `dan-NlZ-yj8`, thumbnail `public/images/videos/dan-NlZ-yj8.webp`.
Checked 2026-12-28 on a local production build (Windows, Chromium). The file and its consent record were not changed.

| Point | Result | Test |
|---|---|---|
| Thumbnail loads (`naturalWidth > 0`) on the home teaser and the videos page, AR and EN, phone and desktop | pass | `tests/v01-video.spec.js` |
| “Contains surgical footage” on the card before opening, also without JavaScript | pass | `tests/v01-video.spec.js` |
| “Before you watch” notice on the videos page | pass | `tests/v01-video.spec.js`, `tests/content-sections.spec.js` |
| Link is the exact watch URL, new tab, `noopener`; the popup has no opener | pass | `tests/v01-video.spec.js`, `tests/content-sections.spec.js` |
| No iframe; no request to YouTube, Google or any other host from either page | pass | `tests/v01-video.spec.js` |
| Consent object unchanged; `homeSafe` only on V02 and V05 | pass | `tests/content-sections.spec.js` |
| Withdrawn home scope shows the plate instead of the image | pass | `tests/content-sections.spec.js` |

## Still open

- **Facility clearance for treatment media (owner question).** Does the facility where this surgery was performed
  require approval to publish this thumbnail and video, and is there one on record? The repository records none.
- The patient consent is owner-reported (2026-12-17). No signed document is on file (`documentReference: null`).
  It covers the thumbnail only, on the home page and in the library.
- Not checked here: the video on YouTube itself, and the deployed site.
