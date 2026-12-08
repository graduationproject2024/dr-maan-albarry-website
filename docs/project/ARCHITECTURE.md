# Architecture (pointer)

- **App:** a single-page app (`src/main.ts`, `src/site/*`) with client routing. Every route is also prerendered to static HTML by `scripts/prerender.mjs`; the app takes over on load.
- **Content registries:** `doctor-data.js` (contacts, credentials), `clinical-profile.js`, `section-registry.js`, `src/professional/{gallery,research,videos}.js`. One registry per kind of content.
- **3D:** loaded on demand by `src/feature-loaders.js`.
  - `src/cataract-sim`: the cataract simulator (benchmark).
  - `src/surgical-sim`: the shared engine for the other procedures (IOL, ICL, laser, CXL, corneal transplant, intravitreal).
  - `src/vision-sim`: the Lens Lab picture. The optics in `optics/` (`model.js`, `params.js`) are the single source of truth; scene art is in `scene/`.
  - `src/light-journey`: the light-path explainer.
- **Security:** CSP with script hashes (prerender), no inline handlers, no runtime origins beyond those in the CSP. Scanners on PRs: CodeQL, Semgrep, Gitleaks, OSV, ZAP.
- **Tests:** Playwright in two layers (`tests/layers.mjs`): CPU (`npm run test:cpu`, runs on GitHub) and GPU (`npm run test:gpu`, a local machine with a GPU). Gate suite: `npm run test:gate`.
- **Knowledge graph:** `graphify-out/` (local, untracked) holds an AST graph of `src/`. Rebuild it with graphify when the code changes a lot.
