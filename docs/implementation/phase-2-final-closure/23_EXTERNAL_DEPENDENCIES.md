# External dependencies

Updated 2026-12-06 for branch `feat/pre-phase-3-closure` (live: `e87ca05`). Each item needs a named person; engineering cannot finish it alone.

| Item | Why needed | What was done | Who | Blocks Phase 3? | Smallest action |
|---|---|---|---|---|---|
| Push the branch, open the PR | CI, security scanners and a reviewable PR | branch tested locally (19, 18) | Owner | yes (release baseline) | say "push it" |
| Merge + deploy | publishes this pass | GPU + CPU runs on the candidate (19) | Owner | yes (release baseline) | say "merge it" after the PR is green |
| Security scanners on this branch (CodeQL, Semgrep, Gitleaks, OSV, ZAP) | last full scan was before PF-01/PF-02/CL-14/CL-15 (15, 35) | `npm audit` clean; CSP hash test; Opus security audit on `78c6764` | Orchestrator after the push | no (parallel) | run `security.yml` on the PR |
| Real iPhone Safari + physical Android of this build | emulation and emulator are not phones (18) | Android emulator both AVDs: 26/26 + 37/37 each | Owner | no (parallel), required before calling mobile QA complete | test on a phone after deploy, or approve BrowserStack minutes |
| Physician review: N-01…N-11, R-01…R-09, W-1…W-6, CAM-1…CAM-4 (14) | medical accuracy | every item listed with where to look | Dr. Maan | no (parallel); required for "approved" status | answer OK / change / remove per ID |
| Lens Lab realism level | owner asked for a realistic scene; result is better but stylised (33) | two realism passes, screen capture, independent comparison | Owner | no | accept, or name what must look more real |
| Camera composition limits (34) | reviewer rates some rows less balanced than cataract | every stage centred, 64/64 pass | Owner | no | accept or point at rows |
| 390-px home height budget raised (AR 10,900, EN 11,690) | the new teaser band | measured (35) | Owner | no | accept or ask to trim |
| Photo #13 event name, #18 month, #19 society name | captions kept neutral where unsure (30; #19 society name: 35) | public text avoids the uncertain parts | Owner | no | send the correct wording |
| Photos #16 / #17 | show a patient; private until specific consent | kept out of repo, build, tests, Trello | Owner / patient | no | written consent, or leave private |
| 39 unnumbered photos | no captions (30) | none published | Owner | no | send captions for any to publish |
| Research R02 (author name), R08/R14 (same work?), R10/R11 (journal), R01/R16 (not found) (31) | no invented citations | shown without links | Owner / Dr. Maan | no | send DOI / PMID or confirm |
| About-page paper list vs Research page | the About page lists 6 papers, 4 not among the 19 research topics; "dropless" paper may be R02 | found by the acceptance audit | Owner | no | confirm which papers to show where |
| Video claims V02, V04 (32) | no public evidence found | held, not shown | Owner | no | send a source or drop |
| Device photos (iTrace, Pentacam) | 12 | none supplied | Owner / clinic | no | send licensed photos |
| Content claims: EDOF 2010, 25,000+ attribution, association name, "first" claims | 11, 14 §C | shown without the unverified parts | Owner / Dr. Maan | no | send sources or accept current wording |
| D-1…D-14 clinic decisions | card #13 | — | Clinic | no | answer per item |
| Domain + header-capable host | security headers, canonical URLs (15) | in-page CSP with script hashes | Owner (purchase) | no | buy / point a domain |
| Cards #7, #8, #9 | empty cards, no requirements | — | Owner | no | define or cancel |
| PF-02 home JS split (+16 KiB) | performance item, deferred (17) | measured | Owner (priority) | no | decide whether to do it now |
| Type checking of the application JavaScript | `tsc` checks only two unused template `.ts` files; the app JS is not type-checked (25 Gate C) | claim withdrawn | Owner (priority) | no | decide whether to enable `checkJs` and fix what it finds |
| Local machine paths in older tracked docs and Git history | older evidence docs name local folders (35); history keeps them even if the files change | removed from the closure docs (02, 17, 29); older docs left as written | Owner | no | accept, or ask for a docs cleanup (a history rewrite needs its own decision) |
| A stray local folder and old local worktrees (named in the chat, not here) | machine tidy-up, outside the repo | listed, not deleted | Owner | no | delete by hand or say "clean up" |
