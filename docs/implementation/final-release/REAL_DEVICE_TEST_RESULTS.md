# Real device test results

Purpose: checklist for tests on physical phones. Fill each row from the tester's own observation.
Status: Not done. No real-device test was run for this release.

NVDA on Windows passed earlier (2026-12-14, [doc 28](../premium-medical-experience-v3/28_ACCESSIBILITY_RESULTS.md)). That is a different site version and not a real-phone test.

| # | Device and browser | Check | Tester | Date | Result |
|---|---|---|---|---|---|
| 1 | iPhone, Safari, VoiceOver | Home, footer, call and WhatsApp buttons | - | - | Not done |
| 2 | iPhone, Safari, VoiceOver | Gallery: chapters, filter, open viewer, pinch, swipe, close | - | - | Not done |
| 3 | iPhone, Safari, VoiceOver | Lens Lab: lens row, Toric switch, Before surgery, More settings | - | - | Not done |
| 4 | iPhone, Safari | Back closes the gallery viewer | - | - | Not done |
| 5 | Android, Chrome, TalkBack | Home, footer, sticky booking bar | - | - | Not done |
| 6 | Android, Chrome, TalkBack | Gallery: chapters, viewer, pinch, swipe | - | - | Not done |
| 7 | Android, Chrome, TalkBack | Lens Lab: lens row, Toric switch, Before surgery | - | - | Not done |
| 8 | Android, Chrome | System Back key closes the gallery viewer and the Instruments dialog | - | - | Not done |
| 9 | Android, Chrome | Videos page and V01 thumbnail | - | - | Not done |
| 10 | Any phone, landscape | Lens Lab on a short landscape screen (L-1: all controls beside the picture without scrolling) | - | - | Not done |
| 11 | Any phone | Dark and light theme, Arabic and English | - | - | Not done |

Other browsers: Firefox 155 on the PC was checked by script, not on a phone. Safari's engine ran a wider set of automated tests on a Mac, see [FINAL_REGRESSION_REPORT.md](FINAL_REGRESSION_REPORT.md); real Safari on an iPhone was not tested. Related open item: O7 in the [README](../../../README.md).

How to record a result: write Passed or Failed, the device model, browser version, date, and one line of what was seen. Do not record a row as passed without running it.
