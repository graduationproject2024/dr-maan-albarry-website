# د. معن البري — الموقع الطبي الرسمي
## Dr. Maan Al Barry — Official Medical Website

> **استشاري طب وجراحة العيون — المياه البيضاء، تصحيح الإبصار، والقرنية**
> **Consultant Ophthalmologist — Cataract, Refractive Surgery & Cornea**
> مغربي الصحية للعيون والأذن – المدينة المنورة · Magrabi Health Eye & ENT Hospital – Madinah

**Live:** https://graduationproject2024.github.io/dr-maan-albarry-website/
(The owner's domain `drmaanalbarry.com` is used for canonical URLs but does not serve the site yet — see the domain card on Trello.)

---

## What the site is / ما هو الموقع

A bilingual, prerendered medical website for Dr. Maan Al Barry. Arabic (RTL) is the default at `/`, English (LTR) is at `/en/`. Light and dark themes.

موقع طبي ثنائي اللغة: العربية افتراضيًا على `/` والإنجليزية على `/en/`، مع وضعين فاتح وداكن.

| Page | Route | Notes |
|---|---|---|
| Home | `/` · `/en/` | Profile summary, procedures, booking |
| About | `about/` | Roles, qualifications, memberships (each fact carries a source) |
| Procedures | `procedures/` + 7 procedure pages | Cataract, lens implants, laser vision correction, ICL, keratoconus/CXL, corneal transplant, intravitreal injections |
| Lens Lab | `lens-lab/` | WebGL street scene comparing cataract vision with lens designs (monofocal, enhanced monofocal, EDOF, multifocal, trifocal, toric variants). Educational only — not a predicted outcome |
| Surgical education | `surgical-education/` | 3D cataract and ICL walkthroughs with an Instruments inspector |
| Patient education | `education/` | Guides and emergency red flags |
| How vision works | `how-vision-works/` | Light-path explainer |
| Clinic | `clinic/` | Address, hours, map, booking |
| Gallery | `gallery/` | Only photographs that pass the publication rules |
| Research | `research/` | Publications; only verified links are shown |
| Videos | `videos/` | YouTube library with privacy-safe thumbnails |
| Privacy, data rights | `privacy/` · `data-rights/` | V5, not deployed yet |

The site also builds `sitemap.xml`, `robots.txt`, `llms.txt`, JSON-LD (`Physician`, `MedicalBusiness`, `FAQPage`, `BreadcrumbList`) and a web manifest.

---

## Content rules / قواعد المحتوى

- **One source of truth.** Doctor, clinic and contact facts live in [`doctor-data.js`](doctor-data.js) and [`clinical-profile.js`](clinical-profile.js). The page, JSON-LD and `llms.txt` all read from them. Every fact names its source (Magrabi, Taibah University, the doctor, or the owner).
- **Nothing invented.** No clinical facts, publications, credentials, outcomes or approvals are added without a source. Items marked `pending` are not rendered.
- **Privacy.** Patient photos and identifying captions stay out of public assets, bundles, prerendered pages and Git history until publication is authorized.
- **Medical review.** Physician sign-off is tracked in [`release-status.json`](release-status.json), which only a person edits. It is still `pending`.

---

## Tech stack

- Vite, vanilla JavaScript (router in [`main.js`](main.js)), TypeScript type check
- Three.js for the simulators; GSAP + Lenis for desktop motion only
- Prerendered by [`scripts/prerender.mjs`](scripts/prerender.mjs), so every page works without JavaScript
- Hosted on GitHub Pages

---

## Local setup / التشغيل المحلي

```bash
npm install          # install dependencies
npm run dev          # dev server
npm run build        # tsc + vite build + prerender → dist/
npm run preview      # serve the production build
npm run typecheck    # TypeScript only
```

---

## Tests

| Command | What it runs | Where |
|---|---|---|
| `npm run test:gate` | Content, routing, SEO, first render, axe, security | Every PR and deploy (GitHub) |
| `npm run test:cpu` | All non-WebGL suites | GitHub weekly / manual (`full-regression.yml`) |
| `npm run test:gpu` | WebGL suites (Lens Lab, cataract, surgical) | **A machine with a real GPU, before every release** |
| `npm run test:full` | Everything | Local |
| `npm run test:v5` | Every feature flag on, built into `dist-v5` | Local |
| `npm run test:review` · `test:media` · `test:booking` · `test:assistant` | Node tests: review records, photo publication, booking routing, assistant | Local |

GitHub runners have no GPU, so the WebGL suites cannot run there ([`tests/layers.mjs`](tests/layers.mjs)). Record each GPU run (commit, date, passed/failed) in the release docs and the PR.

Local run against the production build:

```bash
PW_PORT=4671 PRERENDER_PORT=4676 npx playwright test <files> --workers 2
```

---

## Release and deploy

1. Work on a branch; open a PR to `main`.
2. PR checks: verify (type check, build, gate tests), CodeQL, Gitleaks, OSV-Scanner + npm audit, OWASP ZAP, Semgrep.
3. A green `npm run test:gpu` run on the release candidate, recorded in the PR.
4. Merge only on the owner's instruction. `deploy.yml` re-runs the gate and publishes to GitHub Pages only if it passes.
5. After deploy: check routes return 200, private photos are absent, and there are no console errors.

Rollback: revert the merge commit on `main`; the deploy workflow publishes the reverted build.

---

## Project layout

```text
main.js, site-routes.js, section-registry.js   router, route table, section list
doctor-data.js, clinical-profile.js            doctor / clinic facts (single source)
src/vision-sim/        Lens Lab (optics, scene, UI)
src/cataract-sim/      cataract 3D simulator
src/surgical-sim/      surgical walkthroughs and instruments
src/professional/      gallery, research and video data
src/site/, src/motion/ shared UI and motion
scripts/               prerender, release check, test layers, asset tools
tests/                 Playwright suites (CPU and GPU layers)
docs/project/          architecture, decisions, owner requirements, handover
docs/implementation/   per-phase plans, evidence and reports
```

---

## Status and open items

**V5 (2026-12-28, not deployed):** four feature flags, all off. There is no `npm run deploy`; only a merge to `main` publishes. See the [V5 supplement](docs/implementation/v5-launch/V5_SUPPLEMENT.md).

As of 2026-12-17 the v3 release is live. Report: [`40_FINAL_REPORT.md`](docs/implementation/premium-medical-experience-v3/40_FINAL_REPORT.md); readiness and owner items: [`39_PHASE_3_READINESS.md`](docs/implementation/premium-medical-experience-v3/39_PHASE_3_READINESS.md).

Still open, and each needs the owner, the physician or a real device:

- **O1–O6:** portrait choice, photo identities and permissions, research citations, video thumbnails, Lens Lab acceptance, and medical review of docs 18 and 26.
- **O7:** VoiceOver or TalkBack on a real phone, and the Android system Back key on a physical device with current Chrome. NVDA on Windows passed on 2026-12-14 ([doc 28](docs/implementation/premium-medical-experience-v3/28_ACCESSIBILITY_RESULTS.md)).

More context: [`docs/project/RELEASE_HANDOVER.md`](docs/project/RELEASE_HANDOVER.md), [`docs/project/ARCHITECTURE.md`](docs/project/ARCHITECTURE.md), [`docs/project/OWNER_REQUIREMENTS.md`](docs/project/OWNER_REQUIREMENTS.md).

---

## Clinic and booking / العيادة والحجز

- **العيادة / Clinic:** مغربي الصحية للعيون والأذن – المدينة المنورة / Magrabi Health Eye & ENT Hospital – Madinah
- **العنوان / Address:** طريق المطار، المدينة المنورة / Airport Road, Madinah, Saudi Arabia
- **مركز الاتصال / Call center:** 920018000 · 19505
- **العيادة مباشرة (اتصال وواتساب) / Clinic direct (call & WhatsApp):** 055 494 6433
- **الحجز الإلكتروني / Online booking:** [Magrabi Online Booking](https://ob.magrabi.com.sa/OnlineBooking/)
- **الاعتمادات / Accreditations:** JCI, CBAHI

Sources for each item are in [`doctor-data.js`](doctor-data.js).

---

© جميع الحقوق محفوظة للدكتور معن البري · All rights reserved.
