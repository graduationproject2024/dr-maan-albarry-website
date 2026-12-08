# 29 — Security and privacy results (v3)

The audit was done by an independent Opus `security-auditor` on 2026-12-08: read-only, on `git diff origin/main..6a8becf` (origin/main is the live release `bdfb9ec`). **Verdict: PASS WITH FIXES.** There were no critical, high or medium findings.

## Findings

| Level | Finding | Status |
|---|---|---|
| Low | `.claude/agents/asset-inventory.md` (added in `ab9f41d`) named the local Windows account and the private intake folder path. | Fixed in the working tree, and **resolved 2026-12-08: on the owner's instruction ("Rewrite, then push") the branch history was rewritten before its first push, so the path never reached GitHub (doc 31)**. |
| Info | `window.__procedureSim` is set on every page load (`main.js`); this was already the case on main. | No secrets and nothing cross-origin; the tests use it. Left as is. |
| Info | The gallery puts one inline `style="--r:…"` (a rounded number) on each photo. | `style-src` already allows inline styles; `index.html` is unchanged. Note this if the style CSP is ever tightened. |
| Info | Home-page image URLs (`p.thumb`, `p.srcset`, `v.thumb`) are not wrapped in `esc()`. | Build-time constants, so not exploitable. Can be made consistent in a later change. |

## Checks that passed

- **XSS:**
  - All new HTML escapes data (`esc()`, `galEsc`, `textContent`).
  - Publication links only accept `https://pubmed.ncbi.nlm.nih.gov/<digits>/` or `https://doi.org/10.…`.
  - YouTube links are built only from validated 11-character IDs.
  - Every external link has `rel="noopener noreferrer"`.
- **CSP:**
  - `index.html`, `scripts/prerender.mjs` and `vite.config.js` are unchanged.
  - No new inline script, event-handler attribute, `javascript:` URL, eval, network call, telemetry or external origin.
- **Privacy:**
  - The 26 new or changed gallery files are bare WebP files with no EXIF, XMP or ICC data, and no GPS bytes.
  - Photos 16, 17 and U30 are not in `public/` or in the manifest, and their captions appear nowhere.
  - The 668 evidence JPEGs have no metadata.
  - The evidence JSON has no local paths.
  - Owner briefs are not committed.
  - No new emails, phone numbers or credentials.
  - Only V02 and V05 stills appear on the home page.
- **Debug hooks:** `__visionSim` and its counters exist only in debug mode; the production mount never passes `debug`.
- **URL parameters:** `?motion=` accepts exactly `1` or `0`, and is neither reflected nor stored. `?t=` exists only in the test harness.
- **Dependencies:** `package.json` and the lockfile are identical to origin/main. `npm audit`: 0 vulnerabilities.
- **YouTube:** plain watch links only, with no iframe, embed, `ytimg` or API.
- **Other:** no new redirects, no unsafe storage parsing, no prototype-pollution path.

## GitHub scanners on the PR (2026-12-08)

Security scan run 48090509488 and CI run 48090509708 on PR #9 at `0ea8d2c` (2026-12-08), all **success**:

| Job | Result |
|---|---|
| CodeQL (JavaScript) | success |
| Semgrep | success |
| Gitleaks (full history, redacted) | success |
| OSV-Scanner + npm audit | success |
| OWASP ZAP baseline (local production build) | success |
| verify: type check, build, gate tests | success |

Gitleaks scanned the full history after the rewrite (doc 31), so the removed path was not in what it read.

## Pre-existing findings (not from v3), for the owner

Found by the content review on 2026-12-08 (doc 37):
- **Local user path:** 12 tracked files contain a Windows path with the local user name. They are already on `main` and therefore public. They are two Playwright `results.json` files (phase 0–1 and master redesign), `MOBILE_TEST_ENVIRONMENT.md` (phase 2), and three docs plus six generator scripts in `premium-experience-reconstruction`.
  - A forward clean-up commit can remove the name from the current files, but not from history.
  - Rewriting the history of `main` is the owner's call. It would change every published commit.
- **Portrait metadata:** `public/images/doctor-portrait.jpg` (initial commit) carries Exif and XMP segments with Photoshop strings and no GPS. Re-saving it without metadata is a one-line fix. It goes with the portrait decision (doc 11).
