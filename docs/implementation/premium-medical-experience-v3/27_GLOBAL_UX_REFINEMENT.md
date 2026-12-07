# 27 · Global UX audit (UI v3)

**Scope.** Shared layout and CSS only. The simulators were not touched: `src/vision-sim`, `src/lens-lab`, `src/surgical-sim` and `src/cataract-sim` belong to other teams.

**Pages audited.** Home, header and navigation, about (doctor profile), the procedures index, a procedure page (cataract surgery), clinic and booking, education, the footer and the 404 page.

**Matrix.**
- 1440 and 390 px, AR and EN.
- Home and clinic in dark mode; the other pages in light.
- The open menu was captured on home: the desktop "Journey" disclosure and the phone drawer.

**Screenshots.**
- `evidence/ui-v3/audit/<page>-<lang>-<width>-<theme>.jpg`
- `…-menu.jpg` for the open menus.
- Capture script: `scripts/ui-v3-audit-shots.mjs`.

## Fixed in this pass (low risk, shared CSS)

| # | Where | Issue | Fix | Evidence |
|---|---|---|---|---|
| 1 | Home, chapter 04 | The professional band was three thin equal columns. Research titles were cut with an ellipsis and videos showed 20 px icons. | Rebuilt as one editorial band (06) | `audit/home-*-1440-*.jpg`, `after/home-*` |
| 2 | About, credentials ledger | A long source note ("Provided by Dr. Maan via the site owner") wrapped inside a pill radius and read as a stretched capsule | A wrapped note uses `--r-2` corners (`.ledger-val .src-tag`) | `audit/about-en-1440-light.jpg` (before the fix) |
| 3 | Phones and tablets, every page footer | The fixed booking bar's spacer (`body` padding-bottom, 70 px) showed as a strip of page colour under the `--paper-2` footer | The footer ground extends under the bar (negative margin plus matching padding); the scroll height is unchanged | `audit/missing-en-390-light.jpg`, `audit/home-en-390-light.jpg` (bottom) |
| 4 | Gallery and videos, image alternatives | Event-collection covers and video stills had empty `alt`. The site rule (`tests/phase1-pages.spec.js`) is that every content image has a text alternative | Covers use their photo's alt text; stills use "Preview image" / «صورة المعاينة» | `phase1-pages` "all section pages serve real content" |
| 5 | Gallery at 320 px (AR) | A narrow portrait plate let the Latin word "(CapsuLaser)" push the page 7 px wide | Plate titles wrap anywhere. On phones, plates show the title only, and the number and event move to the viewer | `content-sections` "no horizontal scrolling at 320 px" |

## Checked, no change needed

- **Header.**
  - At 1180–1366 px the seven items and the booking button fit; the test is green.
  - The "Journey" disclosure opens under its label, closes with Escape or an outside click, and returns focus.
  - The phone drawer lists Gallery, Research and Videos under About.
- **Home hero (390 px).**
  - The portrait, name, specialty, "Book a consultation" and the bottom Book / Call / WhatsApp bar are all in the first two screens.
  - The 1998 statistic is shown in the hero text on phones; the statistics row shows 25,000+ and FRCS.
- **Procedure page (cataract, AR 390).** Section numbers, plates, FAQs and the closing booking band are intact.
- **Clinic (dark, AR 390).**
  - Hours, address, "Directions in Google Maps" and the accreditation note read correctly.
  - The map frame is a dark placeholder in the capture because the Google Maps iframe (the site's one third-party frame) does not load in the offline capture. This is not a defect.
- **404 (unknown procedure address, EN 390).** It shows "Error 404", four ways back and "Book an appointment".
  - An unknown single-segment address such as `/no-such-page/` is treated as a possible Pages sub-path base by the router. That is the existing routing design, covered by `tests/routing.spec.js`.

## Recommended next (not done: outside this team's scope or needs an owner decision)

- **Home height budget.**
  - The owner-requested band adds about 1,230 px at 1440 and 1,700 px at 390.
  - `tests/phase1-pages.spec.js` caps the home page at 5,750 px (1440) and 10,900 / 11,690 px (390), so its four height tests now fail.
  - The limits were not raised: changing a test budget needs the owner's confirmation. See 06.
- **Video stills.**
  - The local stills are 480 px wide and look soft on the 750 px featured card.
  - 960 or 1280 px local copies of the two home-safe stills (V02, V05) and of V01, V04 and V05 for the library would sharpen them (15).
- **Arabic bidi in video summaries.**
  - A Latin term in parentheses at a line end can show a mirrored bracket, for example "(Double-Flanged Fixation)" in V05.
  - Wrapping such terms in `<bdi>` belongs in the content data and needs the content owner's sign-off.
