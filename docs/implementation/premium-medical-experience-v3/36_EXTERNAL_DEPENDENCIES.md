# 36 — External dependencies and services (v3)

## Packages

No package was added, removed or upgraded in v3: `package.json` and `package-lock.json` are identical to the live release (`origin/main`, `bdfb9ec`) on this branch, on `wt/lens3` and on `wt/surg3`.

| Runtime | Version |
|---|---|
| three | 0.170.0 |
| gsap | 3.15.1 |
| lenis | 1.3.27 (desktop pointer only) |

`npm audit` (2026-12-07): 0 vulnerabilities, with and without dev dependencies.

## Assets

- Lens Lab V3 and the surgical instruments are fully procedural. No model, texture, HDRI, font or sound was added, so the asset-licence register stays empty.
- The 12 new gallery photos and the clean photo-15 come from the owner's photo set (derivatives only, EXIF removed; doc 09). Some, like photo-20, 21 and 30, were taken by the event's photographer; credit is an open owner question (doc 08, item 6).
- Video stills are the existing local files; nothing is loaded from YouTube.

## Services

| Service | Use in v3 | Paid? | Data sent |
|---|---|---|---|
| YouTube | plain links to the owner's videos (`youtube.com/watch?v=…`); no iframe, script or API | no | none until the visitor clicks |
| PubMed, Crossref, DOI resolvers | research verification during the work; publication links on the site | no | none from the site |
| GitHub Pages and Actions | hosting, gate, CodeQL / Semgrep / Gitleaks / OSV / ZAP on the PR | no (existing) | repository only |
| BrowserStack (MCP) | not used yet; needs a deployed URL for real-iPhone checks (doc 33) | existing account | page URL only |
| Trello | evidence comments | no | text only, no private photos |

No telemetry, analytics, cookies or third-party scripts were added. The CSP is unchanged in kind (hashes are recomputed by the prerender as before).

No paid service was bought.
