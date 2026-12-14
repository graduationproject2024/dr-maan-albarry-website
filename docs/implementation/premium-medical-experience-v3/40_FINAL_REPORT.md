# 40 — Final report (Premium Medical Experience v3)

**Branch:** `feat/premium-medical-experience-v3`, from `4fc2bef`. The live site is `bdfb9ec`. **LIVE since 2026-12-08:** PR #9 merged as `d324f4c` on the owner's instruction ("Merge and deploy"); deploy run 48101685281 passed the gate and published.
**Phase 3 verdict:** **CONDITIONAL GO**: B1–B6 met; GO after O1–O7 (doc 39).

## What the brief asked, and where it stands

| Brief item | Result | Docs |
|---|---|---|
| Complete gallery; explain the 18 | 30 photos published (was 18), all 59 files accounted for. The 18: 16 and 17 are private, and the 39 unnumbered files were held back as a group for lack of captions; most turned out to be re-sends | 07–10 |
| Home previews, gallery, research and video pages | rebuilt within the approved design; the home-height budget was raised on the owner's decision | 05, 06, 10, 14, 15 |
| Missing research links and metadata | 15 of 19 linked (was 13); 4 held with nothing invented | 12–14 |
| Direct YouTube links | plain watch links; no embed, API or paid service; stills show no patient | 15 |
| Stronger authentic portrait | **not done**: shortlist and build script ready; the owner chooses | 11 |
| Remove owner-added logos | photo-15 label removed via the clean original; event-photographer overlays kept | 09 |
| Lens Lab V3 | scene motion, Play/Pause, Compare, phone UX; optics unchanged | 16–19 |
| Surgical instruments and inspector | instrument library and inspector for non-cataract procedures; cataract benchmark unchanged; physician review pending | 20–26 |
| UX, accessibility | global pass; axe and contrast pass; NVDA pass on the live site (2026-12-14, all steps read correctly); no VoiceOver or TalkBack pass | 27, 28 |
| Security | local checks pass; PR scanners pending; history decision pending | 29 |
| Performance | CLS 0; no LCP regression (16-load ABBA); costs stated | 30 |
| Full regression | CPU 639/0 (`6a8becf`); **GPU 475/0 (`e0d2410`, 2026-12-08, passed)** | 31 |
| Android, iPhone | Android Emulator 26/26 + 37/37; WebKit 5/5; no real devices | 32, 33 |
| Truthful Trello | 13 evidence comments; nothing closed; read back | 34, 35 |
| Independent verdict | NO-GO now, with conditions | 37–39 |

## Changes since the GPU run

The GPU run was at `e0d2410`. These later commits changed product code or tests:
- **`ea45368`:** gallery data only. The photo-31 year was removed, and captions 25 and 31 now say "From …".
- **`fc2b242`:** gallery data plus one new data test. Captions 21, 24, 30 and 32 now say "From …". The events are named as printed on the photos, and photo-24 gets the year printed on its backdrop.
  - After this change, `content-sections` and `phase1-pages` ran 87/87.
  - The new test was checked against `ea45368` and finds 11 violations there.

Everything else since `e0d2410` is docs and evidence. CLAUDE.md asks for a GPU run on the release candidate, so the final GPU and CPU runs are repeated on the commit to be merged, after the history decision (B1).

## Evidence re-captured on the final build (`395ebe1`)

- **UI v3:** `evidence/ui-v3/final/` holds 48 screenshots: home, gallery, research and videos at 1440, 390 and 360 px, Arabic and English, light and dark. Gallery and home were shot after `fc2b242`. The gallery shows 30 photos and the research page 15 linked records.
- **Lens Lab:** `evidence/lens-lab-v3/after-final/` holds the contact sheets, motion sheets and two clips, all taken after the walker/lamp fix. The clips were re-encoded to 1.7 MB and 0.7 MB. Night stills show no halo through the buildings and no walker over a car; this was judged by eye.
- **WebKit home band:** re-taken after the fade-in, with a visibility check (opacity 1, inside the viewport). Both languages show the band.

## Reviews

Each build was reviewed by the other model; the content commits were reviewed by Sonnet (doc 37). The acceptance audit was a fresh Opus auditor (doc 38). Every should-fix finding was fixed or recorded with a reason.

## Open: blocking (B)

- **B1: done.** The owner chose "Rewrite, then push". The commit that added the local path (then `dd20f5d`) was rewritten before the first push. The GPU-tested tree is unchanged (`d3ca092` → `e0d2410`), and the old → new hashes are in doc 31.
- **B3: done.** PR #9; all five scanners and the gate passed at `0ea8d2c` (doc 29).
- **Final runs: done.** GPU 475/0 at `0ea8d2c` (2026-12-08, passed); CPU 640/0 at `418e1d2`, which changes one test only (doc 31).
- **Done:** B2 (`ea45368`), B4 (`395ebe1`), B5 (this pass) and B6 (docs 34 and 35). The stale Trello ticks need the owner's hand.

## Open: owner and physician (O1–O7)

Portrait; photo identities, credit and years; three research name forms and four citations; home video stills; Lens Lab realism, motion default and compare pairing; physician review of docs 18 and 26; real iPhone, physical Android, and VoiceOver or TalkBack on a phone (NVDA done 2026-12-14). Details: doc 39.

## Pre-existing findings for the owner (doc 29)

- 12 older files on `main` contain a local user path.
- The portrait file carries Photoshop metadata.

Neither comes from v3.

## Rules kept

- No Fable; only Opus, Sonnet and Haiku.
- No push, merge or deploy.
- No purchase.
- No private photo, brief or path added in v3's net diff.
- No source photo changed.
- No face identification.
- No invented identity, date, event, link or approval.
- No test removed or weakened.
- No Trello card closed.

## Release (2026-12-08)

- **Merge:** PR #9 merged as `d324f4c` on the owner's instruction "Merge and deploy". Before merging, every PR check was green on head `26e7a05`: CodeQL, Semgrep, Gitleaks, OSV, ZAP and verify.
- **Deploy:** run 48101685281 succeeded. It ran the test gate, then published.
- **Live check:**
  - all 36 sitemap routes return 200;
  - the photo-16 and photo-17 files return 404;
  - `/en/gallery/` shows 30 photos and the new captions;
  - `/research/` has 15 PubMed or DOI links;
  - the Lens Lab has the motion and Compare controls;
  - the ICL Instruments dialog opens with its list;
  - home, gallery, research, Lens Lab and ICL show no console errors.
- **Real devices (2026-12-09, BrowserStack, live `d324f4c`):**
  - iPhone 17 Pro, iOS 26.6: all checks passed; the tanween sits on the line (doc 33).
  - Samsung Galaxy S25 and Pixel 9: Lens Lab and ICL draw in full (doc 32).
  - **Google Pixel 10: rendering fault.** Lens Lab textured surfaces show black and the ICL main view stays white, on two units.
  - **Diagnosed:** off-screen GPU-backed 2D canvases (our texture pictures) come out blank on this GPU. With CPU-backed canvases forced, the same phone draws Lens Lab and the ICL in full.
  - **Fix in code:** `willReadFrequently: true` on every texture canvas; new guard test `tests/canvas-textures.spec.js`. Fix commit `a22c79d`. **Release GPU run at `49326c2`: 478 passed, 0 failed, 4 skipped** (2 workers). Merged on the owner's instruction (PR #10, `a37d882`); deploy run `48566543736` passed and is live (fix confirmed in the live bundles). **Re-checked on a Pixel 10 against the live site (2026-12-10): Lens Lab, the ICL view and the Instruments preview all draw** (doc 32).
- **Back closes the Instruments dialog (owner decision, 2026-12-12):** the open dialog now owns one history entry, as the gallery viewer does. Both the dialog and the gallery viewer also stop going one page too far on a jump several pages back (found by an independent review; the new tests fail without the fix). Fix commit `79da573`; docs 10, 23, 32, 33.
  - **Release GPU run at `79da573` (2026-12-13): 480 passed, 0 failed, 4 skipped** (2 workers, 26.7 min). Two earlier runs on the same commit do not count: one used 6 workers and had 2 cataract timing failures (both spec files then passed alone, 27/27); in the other the PC went to sleep (`ERR_NETWORK_IO_SUSPENDED`). Gate 401/401 and typecheck clean.
  - Not re-checked on real phones since the change.
