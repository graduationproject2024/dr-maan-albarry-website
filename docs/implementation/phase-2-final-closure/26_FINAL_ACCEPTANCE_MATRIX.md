# Final acceptance matrix (brief §48)

Updated 2026-12-06 for the release candidate `d9d42cc` on `feat/pre-phase-3-closure` (later commits are documents or test diagnostics only). Live: `e87ca05`.
"Not live" means: built and tested on the branch, waiting for the owner's push / merge / deploy instruction (24).
The 2026-11-28 version of this table described PR #6 and is superseded.

| Area | Previous state | Actual changes | Final evidence | Status |
|---|---|---|---|---|
| Phase 0 requirements | doctor data single source, live since 2026-11 | none this pass | 04; cards #11, #17 complete | DONE (clinic decisions D-1…D-14 external, #13) |
| Phase 1 requirements | booking / mobile UX live | none this pass | 04; cards #12, #14, #15 | DONE |
| Phase 2 requirements | simulators, devices, fixes live | reconciled; Android re-run on this build | 04, 18 | DONE for engineering; physician review external (#22) |
| Lens Lab | owner: "extremely unrealistic"; first picture 7.5 s on a throttled phone (PF-01) | realistic street scene rebuilt; guided tour; 50 cm screen; five lens categories; worker rendering (PF-01); a tapped control never scrolls (CL-15) | 33 (160 baseline shots, screen capture, two independent visual reviews); `lens-lab-*.spec.js`; 18 | DONE on branch, not live. Realism: better than baseline, still stylised: owner acceptance open |
| Light Journey | primitive drawing (fixed in the Phase 2 pass) | none this pass | 07; GPU layer | DONE (live) |
| Cataract | reference simulator | not modified (reference) | 08, 34 (reference) | DONE (live) |
| IOL | 3 of 6 stages poorly framed | camera v3 | 34: 6/6 PASS | DONE on branch, not live |
| ICL | 5 of 7 + B/A poorly framed | camera v3; After shown in section | 34: 7/7 + B/A PASS | DONE on branch, not live |
| Femto-LASIK | 16 laser stages poorly framed (with PRK, SMILE) | camera v3 | 34: laser 16/16 PASS | DONE on branch, not live |
| PRK | as above | camera v3 | 34 (in the 16) | DONE on branch, not live |
| SMILE | as above | camera v3 | 34 (in the 16) | DONE on branch, not live |
| Keratoconus/CXL | 7 of 11 + B/A poorly framed | camera v3; Before/After from the side | 34: 11/11 + B/A PASS; CAM-1 for the physician | DONE on branch, not live |
| Corneal transplantation | 12 of 18 + EK B/A poorly framed | camera v3 | 34: 18/18 + B/A PASS | DONE on branch, not live |
| Intravitreal injections | 3 of 6 poorly framed | camera v3; whole eye in section | 34: 6/6 PASS; CAM-2 | DONE on branch, not live |
| Medical illustrations | ICL plate rebuilt (Phase 2 pass) | none this pass | 09 | DONE; physician review external |
| Doctor profile | live; some claims unverified | About vs Research paper lists found inconsistent by the audit | 11, 23 | DONE for engineering; claims and paper list need the owner |
| Diagnostic devices | no photos | none (no licensed photos supplied) | 12 | BLOCKED — EXTERNAL (owner / clinic photos) |
| Photo gallery | engine only, no photos | `/gallery/` AR + EN, 18 photos, viewer, filter, no-JS | 13, 30, 35; `content-sections.spec.js` | DONE on branch, not live |
| 20 photo intake records and captions | captions in the owner brief | 20 accessible, 20 mapped, 18 published, 2 private (#16, #17) | 30 (private register outside Git) | DONE; #13/#18/#19 wording and #16/#17 consent with the owner |
| 19 research intake records and bibliographic verification | topic list only | searched in PubMed, Crossref, OpenAlex; every link re-checked | 31: 13 verified + linked, 2 held (R02, R10), 4 not found (R01, R11, R14, R16) | DONE; held / not-found items need the owner |
| Research library | none | `/research/` AR + EN, newest first, links only where verified | 13, 35 | DONE on branch, not live |
| Five YouTube video links and channel | links in the brief | oEmbed-verified 5/5; channel verified | 32 | DONE; V02 / V04 claims held |
| Video library | none | `/videos/` AR + EN; plays on YouTube (no embed, no API key); V03 shows text, not its thumbnail | 13, 32, 35 | DONE on branch, not live |
| Three content routes / homepage teasers | none | 6 prerendered pages (36 in all), sitemap, hreflang, breadcrumbs, nav, home teaser band | 35; `content-sections.spec.js`, `content-preload.spec.js` | DONE on branch, not live |
| Media permissions and private-data exclusion | — | publishing rule in code; the two private photos absent from repo, build, tests, Trello; EXIF removed; no GPS | 30, 35; privacy guard test scans `public/` and `dist/` | DONE |
| Lens Lab visual realism and rendered changes | rejected | rebuilt scene; every lens / distance / lighting change shown in pixels | 33 (before 160 shots, after matrix, screen capture, pixel-difference tests) | DONE; owner acceptance of realism level open |
| All-stage camera contact sheets | v2 rejected on review | v3 framing | 34, `evidence/cameras/`; 64/64 PASS, 0 FAIL | DONE; composition limits for the owner |
| Security | GitHub scanners last run 2026-11-24 (PR #6) | CSP regex fix (CL-16); scripts hash-only | 15; `npm audit` 0; Opus security audit on `78c6764` | PARTIAL: scanners must re-run on GitHub after the push; headers need a host (#3) |
| Accessibility | axe in the gate | 36 pages × 2 themes 0 violations; CL-15 keyboard focus kept | 16 | DONE (automated); no screen-reader session on a real device |
| Performance | measured on the Phase 2 build | PF-01 fixed in code; PF-02 LCP improved | 17 | PARTIAL: PF-01 real-phone timing, PF-02 gallery LCP 2.6 s vs 2.5 s goal, JS split deferred |
| SEO/GEO | sitemap, hreflang, JSON-LD, `llms.txt` live | 6 new pages added to all of them | 35; `phase1-pages.spec.js` | DONE on branch, not live |
| Android | emulator on older builds | emulator, both AVDs, this build: 26/26 journeys + 37/37 simulators each; CL-15 found and fixed | 18; sheets and logs in `phase-2-*/evidence/android*` | PARTIAL: emulator only; no physical phone |
| iPhone Safari | BrowserStack on production (2026-11-17) | none for this branch (cloud reaches only the public site) | 18 | PARTIAL: needs a deploy, then a real iPhone |
| Full regression | runs 1–2 with failures, fixed | run 3 on `d9d42cc` | 19 | GPU 437/0/4; CPU 622/0/20 on the rerun; FS-10 flake once (P3, test only) |
| Model orchestration | — | Opus main session, Sonnet / Opus independent reviews, Opus acceptance audit; Haiku configured, not used | 02, 28 | DONE; no Fable |
| Trello | closures through 2026-12-03 | #10 and #26 retitled REOPENED; evidence comments; full read-back | 21, 22 | DONE for this pass; no card closable (all wait on deploy, owner or physician) |
