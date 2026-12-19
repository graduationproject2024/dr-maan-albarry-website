# YouTube videos and channel — verification (2026-11-30)

Method: YouTube's public oEmbed endpoint (`https://www.youtube.com/oembed?url=…`). It needs no key and no login. The thumbnail URL was checked for HTTP 200.

| ID | Video ID | Title on YouTube | Uploader | Link | Thumbnail on site |
|---|---|---|---|---|---|
| V01 | dan-NlZ-yj8 | Novel removal of free floating iris cyst | Dr Maan AlBarry الدكتور معن البري | verified | local copy |
| V02 | X2RHuF1aGqk | Varieties of Uveitic cataract surgery management | same | verified | local copy |
| V03 | vCjOnks3wkU | Management of Traumatic Aphakia by Fugo blade, optic capture and pinhole pupilloplasty | same | verified | **text fallback** (the thumbnail shows a patient's face) |
| V04 | nobeI7h9b9o | Novel flanged scleral fixation of single piece IOL | same | verified | local copy |
| V05 | PhPSxuRjOQs | Simplified Double Flanged CTS (Ahmed segment) | same | verified | local copy |

**Channel:** https://www.youtube.com/@drmaanalbarry3195. All 5 videos come from it, and the site footer already links to it. Verified: YES.

**Links:** canonical `https://www.youtube.com/watch?v=<id>`; the sharing parameters (`si`, `feature`) were removed.

**Claims held** (searched, no public evidence found; the owner can send a source):
- V02: "first of its kind in the Kingdom since 2014" and "adopted by major centres".
- V04: "among ESCRS best surgical videos 2020". The only related item found is a 2021 Eyetube video.

The public text describes the technique and leaves these claims out.

## Thumbnail consent record (2026-12-19, release `release/v4-final`)

| Video | Where the thumbnail shows | Basis | Written document | Status |
|---|---|---|---|---|
| V01 dan-NlZ-yj8 | Home page video row (second, after the featured V05) and the video library | Owner statement in the project chat, 2026-12-17: the patient agreed to publication of the requested thumbnail | **None on file** (`documentReference: null` in `src/professional/videos.js`) | Published on the owner's statement. **Open:** the owner keeps the patient's written or signed consent and records its reference here |
| V02, V05 | Home + library | No identifiable patient (unchanged, `homeSafe`) | n/a | Published |
| V03 | Text fallback only (thumbnail shows a patient's face) | No consent | n/a | Not shown |
| V04 | Library only; home shows the typographic plate | Operated eye, no home consent | n/a | Unchanged |

How it is enforced: a thumbnail reaches the home page only if the video is in `homeSafe` or its consent record names the home page (`consentAllowsHome`). Narrowing V01's `scope` removes it from the home page and brings back the plate; `tests/content-sections.spec.js` checks both ways, and that file is now part of the deploy gate.
