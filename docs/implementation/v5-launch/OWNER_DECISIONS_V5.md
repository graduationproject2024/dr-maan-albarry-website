# Owner decisions, V5

The list as of 2026-12-29 (sent on 2026-12-28; the row "Published by the flags-off release" and the V01 clearance were added after the acceptance audit). No answers yet. Launch date: 2026-12-30, contingency 2026-12-31.

**Do not send passwords, scanned consents or patient data in chat.**

## Answered on 2026-12-29 (in chat, by the owner's contact)

| Question | Answer | What was done |
| --- | --- | --- |
| Who is the data controller for this website? | Dr. Maan | The privacy page says so in both languages (`WEBSITE_CONTROLLER` in `src/site/privacy.js`) |
| Is the clinic line ready to receive the photo and data requests the pages send there? | Yes | Nothing to change |
| May the privacy and data-rights pages and the Lens Lab sentence on Multifocal be published before the lawyer's and the physician's review? | Yes | Both stay recorded as not reviewed; the Lens Lab module keeps its "draft pending review" label |
| Push the release branch and open the pull request? | Yes | Pull request 22, open, not merged |

The merge (which deploys) still needs its own explicit yes.

## Still needed

| Topic | Needed from you |
| --- | --- |
| Booking and updates | Controller name and privacy contact; confirmation that bookings may be taken outside the facility's system; hosting (the purchase is yours) and hostname; clinic days and times, and whether the ten places are separate from Magrabi's; staff names and roles (they set their passwords on the server, never in chat); retention period and pending-booking expiry; two security decisions described in the private repository (what a visitor is told at a booking limit; from which addresses the staff pages are reachable) |
| Photos 16 and 17 | Place the originals yourself in the private photo folder on the build PC (outside this repository; its path is in the hand-off note); does the written consent cover visible faces, or is a crop needed (yes/no and a reference, no scans); facility clearance (also for video V01); captions |
| Domain and Trello | drmaanalbarry.com or GitHub Pages; who controls DNS. Trello: reconnect or a board export |
| Physician | The actual review date; answers to [PHYSICIAN_QUESTIONS_V5.md](PHYSICIAN_QUESTIONS_V5.md); the assistant's wording if it is ever opened |
| Assistant | Round 7 failed its unseen set on 2026-12-29 ([figures](ASSISTANT.md)). Recommended: launch without it. Decide: agree, or ask later for a fixed menu of reviewed topics with the urgent rule on top (no free text), after physician review |
| Published by the flags-off release, not yet reviewed (accepted by the owner on 2026-12-29, see above) | The privacy and data-rights pages (both languages) have not been read by a lawyer or the controller; the new Lens Lab sentence about Multifocal has no physician review record. Your yes to the merge publishes both as they are. Say if either must be reviewed first |
| Release | An explicit yes for push and pull request, and a separate yes for the merge (the merge deploys) |

Release steps: [readiness report](LAUNCH_READINESS_REPORT.md#release-steps-that-need-the-owners-explicit-yes). Without your yes
nothing is published.
