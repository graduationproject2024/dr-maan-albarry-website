# New content routes and privacy QA (2026-12-03)

Scope: Photo Gallery, Research library, Video library added on `feat/pre-phase-3-closure` (merge `530e19e`, fixes `d1cc20e`, `cf5ea00`). Compared with production `e87ca05`.

## Routes

| Route (AR / EN) | Prerendered | Sitemap | Canonical + hreflang | Breadcrumb | Nav |
|---|---|---|---|---|---|
| `/gallery/` · `/en/gallery/` | yes | yes | yes | yes | header "Journey" menu; phone menu under About |
| `/research/` · `/en/research/` | yes | yes | yes | yes | same |
| `/videos/` · `/en/videos/` | yes | yes | yes | yes | same |

Build: 36 prerendered pages, no errors (`npm run build`, 2026-12-03).

## Tests — `tests/content-sections.spec.js`: 29 passed (2.7 min, local production build, 2026-12-03, commit `d1cc20e`)

- **Manifests:** 18 approved photos with real files and sizes. 19 research records: 13 verified with a safe link, 6 held with no link or DOI. 5 video IDs, with URLs built only from the ID.
- **Privacy guard:** the two private photos exist nowhere. The test checks the source images, the manifest and the build, and builds the file names at runtime.
- **Gallery:**
  - Works without JavaScript.
  - Filter with counts.
  - Viewer in AR and EN: dialog, focus kept and restored, keys, swipe mirrored in Arabic.
  - The Back button closes the viewer.
- **Research:**
  - Newest first.
  - Search folds Arabic letter forms and diacritics.
  - Filters, sort, live count, empty state.
  - Survives a language switch.
  - `ScholarlyArticle` only for the 13 verified records.
- **Videos:** one real link per card; new tab with `rel="noopener noreferrer"`; labelled as opening YouTube; no embed.
- **Home teasers, sitemap, hreflang, titles, header disclosure, phone menu.**
- **Accessibility and small screens:**
  - axe light and dark, AR and EN: 0 violations.
  - No horizontal scroll at 320 px, including with the viewer open.

## Security and privacy audit (independent Opus `security-auditor`, 2026-12-03, on `78c6764` plus built `dist/`)

Result: **PASS**. No critical, high or medium findings.

| Check | Result |
|---|---|
| Private photos 16/17 in tracked files, full git history, `dist/`, sitemap, JSON-LD, llms.txt | **absent** |
| WebP metadata (82 files) | VP8 data only; no EXIF, XMP or ICC chunk |
| Private intake files or brief in git history | none |
| Local machine paths in `src/`, `public/`, `dist/`, `tests/` | none. (Scope note, 2026-12-06: older tracked docs and evidence from earlier phases still contain local user-profile paths, e.g. a Playwright results JSON and a few setup notes. They never reach the build; rewriting them or the history is an owner decision, 36.) |
| Patient content in thumbnails | none. V03 has no preview image because its thumbnail shows a face. |
| XSS | Gallery output is escaped and the viewer uses `textContent`. Search input is never written into the page. Links are validated (`youtubeUrl`, `SAFE_URL`). |
| `target="_blank"` links | all 888 have `rel="noopener noreferrer"` |
| CSP | `script-src` uses hashes only; every inline script matches its hash; nothing widened from production |
| Third-party requests | only the existing Google Maps iframe on /clinic. No YouTube iframe or script, no remote thumbnails, no analytics. |
| Secrets (pattern scan of the diff) | none |
| JSON-LD (36 blocks) | All parse. No ratings, reviews or awards. |

Low findings, both fixed:
1. The checkpoint named the private intake folder by local path. Replaced with "kept outside Git" (`d1cc20e`).
2. `npm audit` showed 1 high in `ws` 8.22.0, a dev-only dependency pulled in by `puppeteer-core` for prerendering. `npm audit fix` moved it to 8.23.1; `npm audit` now reports 0 (`cf5ea00`).

Hardening: research topic and video title/summary fields are now escaped as well, although they contained no markup (`d1cc20e`).

Not run locally: Gitleaks, OSV, CodeQL, Semgrep and ZAP. They run in `.github/workflows/security.yml` and need the branch pushed, which waits for owner authorization. See doc 15 for the last full scanner run (0 findings after fixes).

## Owner confirmations needed (content, not code)
- Photo 13 event name; photo 18 month (October vs December 2024).
- Society name in photo 19 caption ("Saudi Group of Cornea and Refractive Surgery") differs from the site's own wording for the society. Confirm the official name.
- Research R02 author identity, R08/R14 possible duplicate, R10/R11 details (doc 31).
- Held video claims V02 "first since 2014" and V04 "ESCRS best videos 2020" (doc 32).
- Consent for photos 16/17 if they are ever to be published.
