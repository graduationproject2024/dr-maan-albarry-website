# Project master context

Read this first in a new session. It says what the project is, where things live and how work is run.

**What:** the bilingual website of Dr. Maan Albarry, consultant ophthalmologist. Arabic (RTL) at `/`, English at `/en/`. Light and dark themes.
- Live: https://graduationproject2024.github.io/dr-maan-albarry-website/
- Repository: https://github.com/graduationproject2024/dr-maan-albarry-website
- Trello: https://trello.com/b/8CkEGIqW/dr-maan-website

**Stack:** Vite, vanilla JS and CSS, Three.js 0.170, GSAP, Lenis (desktop only). Pages are prerendered by `scripts/prerender.mjs` (36 routes). A strict CSP uses script hashes. Hosting is GitHub Pages.

**Release rule:** a merge to `main` runs `deploy.yml`, which runs the test gate (`verify.yml`) and publishes only if it passes. A GPU run (`npm run test:gpu`) on a machine with a real GPU is needed before every release (CLAUDE.md). Merge and deploy need the owner's instruction in chat.

**Main areas**

| Area | Code | Status |
|---|---|---|
| Home, profile, procedures | `src/site`, `src/procedures`, `doctor-data.js`, `clinical-profile.js` | design approved (Premium Medical Editorial + anatomical atlas) |
| Gallery, research, videos | `src/professional`, `src/gallery`, `src/research` | v3 on branch `feat/premium-medical-experience-v3` (30 photos, 15 linked papers, direct YouTube links); not released |
| Lens Lab (vision simulator) | `src/vision-sim`, `src/lens-lab` | v3 scene motion and compare on the branch; optics unchanged; realism acceptance with the owner |
| Cataract simulator | `src/cataract-sim` | quality benchmark |
| Other surgical simulators | `src/surgical-sim` | v3 instruments and inspector on the branch; physician review pending |
| Light Journey | `src/light-journey` | live |

**Private material** (owner content, raw captions, source photos, consent records, intake registers) is kept outside Git in a private folder on the owner's machine. Never commit it. Photos 16 and 17 are private (a patient's treatment); they must not appear anywhere public.

**Where the history is**
- Phase reports: `docs/implementation/<phase>/`. The latest closure is `phase-2-final-closure/` (00–36).
- Current work: `docs/implementation/premium-medical-experience-v3/` (00–40; verdict in 39).
- State and next steps: `CURRENT_EXECUTION_STATE.md` (this folder).
