# Public booking page (V5, flag `directBooking`)

Status on 2026-12-28: built and tested with synthetic addresses. Off in `feature-flags.js`. Not deployed.

## What it is
- `/booking/` and `/en/booking/`. Exists only when the flag is on. With the flag off there is no page, chunk or text.
- Static part (works without JavaScript): direct booking, Magrabi portal, clinic contacts, the approved urgent-care signs.
- Questions (own chunk): urgent check, then Q1 to Q3, one at a time.

## Files
| File | Content |
|---|---|
| `src/booking/route.js` | The routing rule. Pure function |
| `src/booking/eligibility-cases.json` | Copy of the booking service truth table. Keep both copies equal |
| `src/booking/page.js` | Static markup and contact channels |
| `src/booking/wizard.js`, `styles.css` | The questions |

## Rule
1. Urgent or post-operative: "yes" or "not sure" gives urgent advice and no booking link.
2. Prior surgery recommendation "yes": direct. Q2 and Q3 are not asked.
3. Otherwise: first visit AND no other eye doctor for the same concern: direct. A definite "no" elsewhere: Magrabi.
4. Any "not sure" that matters: contact the clinic team.

"Not sure" on the urgent check goes to urgent, not to the clinic team. This follows architecture A4 and the service truth table.

## Privacy
Answers are a variable in the page's memory. No form, storage, cookie, URL change, console output or request.
Leaving or reloading the page clears them. Switching language also starts again.
The direct link is the service origin plus `/ar/` or `/en/`, with `rel="noopener noreferrer"`.

## Turning it on
Set `directBooking: true` and `SERVICE_URLS.directBooking` in `feature-flags.js`. Before that:

- Owner: approve the wording below. Name the data controller. Confirm the service is running.
- Physician: approve the urgent check, which also asks about "a problem after an eye operation" and then shows the
  existing emergency sentence.
- Run `npm run test:booking` and `npm run test:v5`.
- Hook the two book links that still go straight to Magrabi: `renderFooter` (`.footer-act-book`) and
  `renderBookingBar` (`.booking-action-book`) with `bookAttrs()`.
- Update `tests-v5/booking.spec.js` ("book links across the site") to include those two links.

## New wording that needs approval
All Arabic and English text in `page.js` and `wizard.js`, except the three questions (owner's words, Arabic) and the
emergency signs (already on the site). The English questions are translations.
