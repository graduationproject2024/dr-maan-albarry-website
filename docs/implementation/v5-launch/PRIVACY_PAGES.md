# Privacy and data-rights pages (V5)

Pages: `/privacy/`, `/en/privacy/`, `/data-rights/`, `/en/data-rights/`. Always on. Text: `src/site/privacy.js`. Renderer: `renderLegalPage` in `main.js`. Written 2026-12-27 from the code on `feat/v5-c` and from public sources read the same day. **No lawyer or privacy officer has reviewed the text.**

## Decisions the owner still has to make

| # | Question | Where it goes | Needed for |
|---|---|---|---|
| 1 | ANSWERED 2026-12-29 by the owner: Dr. Maan. The privacy page now says so (`WEBSITE_CONTROLLER`). Was: who is the data controller for this website: Dr. Maan, the clinic or Magrabi? | A sentence on `/privacy/` | A complete privacy notice |
| 2 | Who is the controller for direct booking and for clinic updates? | `PRIVACY_FACTS.controller` | Booking, updates |
| 3 | Who answers privacy requests, and how are they reached? Today the pages give the clinic's phone and WhatsApp, because no email address is published (`doctor-data.js`, `email: null`) | `PRIVACY_FACTS.privacyContact` | Booking, updates |
| 4 | ANSWERED 2026-12-29 by the owner: yes. Was: is the clinic team ready to receive photo and data requests on the clinic line? The pages send people there | Clinic procedure | The live pages |
| 5 | Who hosts booking and updates, and where? | `bookingHost`, `updatesHost` | Booking, updates |
| 6 | How long is a booking kept? A subscription? | `bookingRetention`, `updatesRetention` | Booking, updates |
| 7 | STILL OPEN; on 2026-12-29 the owner accepted publishing both pages before a legal review. Who reviews both pages for Saudi law? | This file | Release |

No response time is promised, because none was given.

`scripts/privacy-check.mjs` runs inside `npm run build`. It stops the build when `directBooking` or `clinicUpdates` is on and a fact that it needs is empty in Arabic or English. Test builds with those flags on and no facts set `ALLOW_MISSING_PRIVACY_FACTS=1`: the two texts are then left out. `DEPLOY=1` refuses that switch.

## Each statement and its proof

`PP` = `tests/privacy-pages.spec.js`. Line numbers are from the commit that adds this file.

### `/privacy/`

| Statement | Proof |
|---|---|
| Dr. Maan Al Barry is responsible for the website and is the controller for data that concerns it | The owner's answer of 2026-12-29, recorded in [OWNER_DECISIONS_V5.md](OWNER_DECISIONS_V5.md). PP: the page shows the sentence in both languages. Not a legal review |
| No account, no request for name or number, no form that sends details | The only `<form>` is the research filter (`main.js`, `data-rs-form`; `src/research/index.js` filters in the page). PP: questionnaire test sees GET requests only |
| No cookies | No `document.cookie` in the code (PP: "exactly the keys the code writes"). PP loads all pages: no cookie. The live host sent no `Set-Cookie` header for `/`, `/en/` and `/clinic/` on 2026-12-27 |
| No analytics, advertising or tracking | PP: on all 40 pages the only outside request is the clinic map. CSP in `index.html` L6 allows scripts and connections from the site only |
| Simulators and learning tools run in the browser | Same test and CSP |
| Questionnaire answers are not stored or sent, and are gone after a reload | `main.js` L74 (a variable). PP: questionnaire test |
| Three stored items: `lang`, `theme`, `lens-lab-choice` | `main.js` L2312, L2304, L1417. PP reads every storage write in the code |
| None is saved before a choice | PP: nothing stored after loading all pages |
| If English was chosen, the main address opens in English | `main.js` L51-61. `tests/returning-visitor.spec.js` |
| "Reset language and theme" clears those two only, and shows once one is saved | `main.js` L2282-2296. PP: reset test |
| "Reset" in the simulator clears its choice | `main.js` L1404-1410. PP: reset test |
| The simulator choice also shows in the page address | `main.js` L1395. PP: reset test |
| It does not describe the visitor's eyes | It holds lens, distance and lighting only: `vsimClean`, `main.js` |
| Reading position, for the Back button | `main.js` L2450 (`history.state`). `tests/returning-visitor.spec.js` |
| A version note, so that a newer build reloads the page only once | `src/chunk-recovery.js` L16, L141-142 (`sessionStorage`, key `stale-build-reload`) |
| Hosted on GitHub Pages | `.github/workflows/deploy.yml` |
| GitHub logs visitors' IP addresses for security | [GitHub Docs, "Data collection"](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection), read 2026-12-27. Retention is not described, only linked |
| The map loads from Google by itself, on the clinic page only | `main.js` L940 (`loading="lazy"`). PP: all pages. Measured: Chromium loads it at once at 390 and 1440 px wide, without scrolling |
| Google receives the address of that page | `referrerpolicy="no-referrer-when-downgrade"` on the frame |
| The clinic address is at the bottom of every page | `renderFooter`. `tests/phase1-pages.spec.js`, footer tests |
| Other websites open in a new tab | `EXT`, `main.js` L137. PP: all pages. Phone links are not websites and open the calling app |
| Online booking goes to Magrabi | `doctor-data.js`, `bookingUrl` |
| WhatsApp opens with a general message, without the answers | `main.js` L150. PP: questionnaire test |
| Nothing from YouTube loads here | PP: all pages. `tests/content-sections.spec.js` |
| How to ask about a photo or video | Contact route only. No consent process is claimed |

### `/data-rights/`

| Statement | Proof |
|---|---|
| This website holds no personal data about its visitors | It is static files with no server of its own. See the rows above |
| Phone, WhatsApp, hours | `doctor-data.js`, `clinicDirect` and `workingHours`. PP: contact test |
| Right to be informed (legal basis and purpose) | Law, Article 4(1) |
| Right of access and to a clear, readable copy | Article 4(2) and 4(3) |
| Correction, completion, update | Article 4(4) |
| Destruction of data no longer needed | Article 4(5), subject to Article 18 |
| Withdrawing consent at any time | Article 5(2) |
| Complaint to the competent authority | Article 34 |
| Conditions and exceptions exist | Articles 4, 5, 9 and 18 refer to the regulations |
| SDAIA receives complaints through the National Data Governance Platform | Its [complaints service](https://dgp.sdaia.gov.sa/wps/portal/pdp/services/reportscomplaints), read 2026-12-27 |

Text of the law: [SDAIA, Arabic](https://dgp.sdaia.gov.sa/wps/portal/pdp/knowledgecenter/details/PDPL), read 2026-12-27. The English summary is our own wording, not an official translation. The law leaves the name of the competent authority to a Cabinet decision, which was not read. So the page says only that SDAIA receives complaints. The legal reviewer should confirm that SDAIA is the competent authority.

## Text behind flags

| Flag | Section id | Before it goes on |
|---|---|---|
| `chat` | `privacy-assistant` | Check the text against the built assistant |
| `directBooking` | `privacy-booking` | Fill the facts. Check the list of data against the built form |
| `clinicUpdates` | `privacy-updates` | Fill the facts. The text says "mobile number"; change it if email is offered |

The three ids are good markers for `flag-markers.js`. The flags' constants come from `vite.config.js` on `feat/v5-p0`. Until that branch is merged, the three texts are on no page, but they are still inside the script file, because the bundler cannot tell that the flags are off. A test builds the module with the constants set to `false` and proves that the text is then removed.

## Footer

The bottom line links to "Privacy". Both pages are also in "Site pages", like every other page. The second link did not fit in the bottom line: at 390 px it adds 44 px (817 px Arabic, 937 px English).

| 390 x 844, Chromium | Before | After |
|---|---|---|
| Arabic | 773 | 773 |
| English | 893 | 893 |
| Arabic, language or theme saved (reset button shown) | 773 | 817 |
| English, language or theme saved | 937 | 937 |

At 1440 px the Arabic footer grows from 568 to 588 px, and the English one stays at 623 px. At 320 px the English footer grows from 1038 to 1082 px.
