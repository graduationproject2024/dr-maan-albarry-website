# 15 · YouTube video library reconstruction (`/videos/`, `/en/videos/`)

Code: `main.js` (`videoCard`, `renderVideosPage`, the home band), `src/professional/videos.js`, `style.css` § "/videos/".

## Before → after

| | Before (v2) | After (v3) |
|---|---|---|
| Order | V01–V05, all equal | The featured video V05 first, as a full-width plate (7/5 split from 1024 px), then four 16:9 cards, two per row |
| Play affordance | 48 px badge in a corner | A centred 64 px disc; 84 px on the featured card |
| Card text | Number, title, summary, flag, "Watch on YouTube" | Plus "Title on YouTube: …" (the verified original title), so a visitor recognises the video on YouTube |
| Channel | One button | A channel panel: "This library shows 5 selected videos. They are published on Dr. Maan's official channel." and the button |
| Home page | Three text rows with 20 px icons | The featured video with a home-safe still and a large play disc, the title, summary and surgical-footage flag, two supporting videos, and links to the library and the channel |

Screenshots:
- Before: `evidence/ui-v3/before/videos-…`
- After: `evidence/ui-v3/final/videos-…` The earlier `ui-v3/after/` and `ui-v3/after-fix/` folders predate commit 1443104 (gallery 18 to 30 photos, research 13 to 15 linked) and 6a3c322 (photo captions).
- Home: `after/home-…`

## Rules (all tested)

**Links**
- Every card is one link to `https://www.youtube.com/watch?v=<id>`, built only from a validated 11-character ID.
- Each link opens in a new tab with `rel="noopener noreferrer"`.
- No tracking parameters and no autoplay. The test checks that every YouTube link on the page is a canonical watch URL or the channel URL `https://www.youtube.com/@drmaanalbarry3195`.

**Nothing from YouTube loads on the site**
- No iframe, YouTube script or remote thumbnail. The local stills are 480×270 WebP files.
- The CSP was not widened.

**Patient privacy and surgical content**
- V03 keeps its labelled privacy fallback, because its YouTube preview shows a patient's face.
- The surgical-footage notice stays on the page, and the flag stays on every card.
- On the home page, `homeSafe` is an engineering assessment made on 2026-12-06 (non-surgical, non-identifying stills). It is not a physician or owner approval; owner confirmation is pending:
  - V02 (a drawn paintbrush) and V05 (the title slide) show no surgical field and may appear.
  - V01 and V04 show the operated eye, so the home page draws a typographic plate ("V.01") instead.
  - The test checks that the home page shows an image only for `homeSafe` videos.

**Claims**
- Held claims (V02 "first since 2014", V04 "ESCRS best videos") stay out of the text (tested).

## Open

- The local stills are 480 px wide. On the featured card at 1440 px they are shown at about 750 px, which softens them.
- A 960 or 1280 px local copy of each home-safe still would sharpen them. It would be downloaded once by the asset team and served locally, with no new origin.
- Categories were not added: with 5 videos, filters would add chrome without helping. Revisit at 12 or more videos.
