# 28 · Accessibility results (UI v3)

**Scope.**
- The home professional band.
- `/gallery/`, including the photo viewer.
- `/research/` and `/videos/`.
- The shared fixes in 27.

**Build.** All results are from the production build (`npm run build`, prerendered) on branch `wt/ui3`.

## Automated

| Check | Command | Result |
|---|---|---|
| axe-core (WCAG 2.0/2.1 A and AA, 2.2 AA and best-practice tags) on gallery, research and videos, AR and EN, light and dark; and on the open viewer (WCAG A/AA) | `PW_PORT=4751 PRERENDER_PORT=4756 npx playwright test tests/content-sections.spec.js --workers 2` | 37 / 37 tests passed (6 axe tests: 3 pages × 2 themes, each in AR and EN; the gallery test also scans the open viewer) |
| Site-wide axe journeys | `tests/journeys/axe` (part of the 19-file regression set below) | passed |
| Token contrast (light, dark, night chapters) | `node scripts/contrast.mjs` | all pairs pass: text ≥ 4.5:1, UI lines ≥ 3:1. The design tokens were not changed |
| No horizontal scrolling at 320 px (pages, home band, open viewer) | `content-sections` | passed |

**Regression set** (19 files: content-sections, phase1-pages, phase1-mobile, seo, routing, journeys/axe, security, csp-hashes, premium and journey regressions):
- 433 passed, 6 failed.
- Two failures were missing image alternatives; these are fixed (27, item 4) and the tests now pass.
- Four failures are the home height budget (06), an owner decision.
- Targeted rerun after the fixes (`phase1-pages`, `content-sections`, `phase1-mobile`): 130 passed, 4 failed (the height budget only).

## Behaviour covered by tests (`tests/content-sections.spec.js`)

### Viewer
- It is a modal `<dialog>` with a label and a visible "n / N" position, where N is derived from the published list.
- Focus stays inside while it is open and returns to the photo that opened it.
- Arrow keys follow the reading direction (mirrored in Arabic). Home and End jump to the first and last photo.
- Escape first un-zooms, then closes.

### Zoom
- The zoom button sets `aria-pressed` and swaps its label.
- "+" and "−" keys and a double click (or double tap) also zoom.
- A zoomed photo pans by scrolling.

### Caption
- The full caption is always reachable at 1280×800 and 360×640.
- On phones the caption panel scrolls. It takes keyboard focus (`tabindex=0`, `role=group`, labelled), and arrow keys scroll it rather than change the photo.

### Filters
- Category, year and collection controls are buttons with `aria-pressed`.
- A visible `role=status` line announces the count.
- "Show all photos" appears only when a filter is active.
- An empty result states that nothing matches.

### Research
- Every record has a visible status.
- Pending records show no link or identifier.
- There are no empty links and no download links.
- The status filter is a labelled `<select>`.

### Videos
- The featured home video states "Contains surgical footage" in text, not only by an icon.
- Links open YouTube with an external-link marker and a canonical `youtube.com/watch?v=` address.

## Manual checks

### 200 % zoom
Checked at a 720×450 CSS-px viewport, which is 1440×900 at 200 %.
- Home, gallery, research and videos, AR and EN: no horizontal overflow (`scrollWidth − innerWidth = 0`).
- Open viewer at the same size: no overflow. The caption panel sits inside the viewport (y 303–438 of 450) and scrolls.

### Reduced motion
- The viewer loading spinner is static under `prefers-reduced-motion`.
- The band has no new motion; it uses the site's existing `.fade-in`, which the reduced-motion rules already cover.

### Screenshots
- `evidence/ui-v3/final/` covers home, gallery, research and videos at 1440/390/360, AR/EN, light/dark. The earlier `ui-v3/after/` and `ui-v3/after-fix/` folders predate commit e754ec3 (gallery 18 to 30 photos, research 13 to 15 linked) and ea45368 (photo captions).
- `evidence/ui-v3/after/viewer-*.jpg` shows the viewer in AR 1440 light, EN 1440 dark (zoomed), AR 390 dark and EN 390 light.

## Not done / open

- **GPU test layer (`npm run test:gpu`).** Not run by this team. The changed pages contain no WebGL, but the release rule still requires a GPU run before release.
- **Screen readers.** No NVDA or VoiceOver pass was made. The structure (landmarks, headings, labelled dialog, live status) is covered by axe and the tests above.
  - **2026-12-14, NVDA attempt (not a full pass).** NVDA 2026.3.2 (official, signed by NV Access, run as a portable copy, nothing installed) with Chrome for Testing on the live site (`1607c4c`), speech logged to a file. NVDA only reads the window in front; in three runs the PC was in use in other windows, so NVDA followed those and the planned steps (gallery viewer, Instruments dialog, Lens Lab, Arabic home) were not heard. The raw logs held other windows' text and were deleted; nothing from them is kept.
  - **Heard on the site (run 2, English home, page load):** page title "Dr. Maan bin Abdullah Al Barry | Consultant Ophthalmologist …"; first link "Skip to content" (same page link); banner landmark; main landmark with the heading "Dr. Maan bin Abdullah Al Barry"; the portrait announced as a graphic "Portrait of Dr. Maan bin Abdullah Al Barry" with its caption. The reading order is right.
  - **TalkBack:** not possible on this machine. The emulator image (`android-34`, Google Play) has no TalkBack; installing it needs a Play sign-in or an untrusted download.
  - **Still open:** a full pass by a person, or an NVDA run with the PC left idle for about 5 minutes (driver script: `evidence/screen-reader/sr-pass.cjs`; run NVDA with `--log-level=12 --log-file=…`, click the start button in the test window, then leave the PC), plus VoiceOver or TalkBack on a phone.
- **Arabic bidi.** A Latin term in parentheses at a line end can show a mirrored bracket in one video summary (27). The fix belongs in content data.
