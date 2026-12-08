# 38 — Independent acceptance audit (v3)

**Auditor:** a fresh-context Opus acceptance auditor (`acceptance-auditor`, read-only), 2026-12-08, at commit `ad71626`. It did not build any part of v3.

**Verdict at `ad71626`: NO-GO** for release and Phase 3 entry. The engineering was judged sound; the release was incomplete.

## What the auditor checked itself

- **Optics and benchmark untouched:** `git diff origin/main..HEAD -- src/vision-sim/optics` and `-- src/cataract-sim` are empty; `VISION_MODEL_VERSION` is `vsim-optics-2026.11-r1` on both. The `pipeline.js` change only changes when layers are redrawn; the blur key is the same.
- **Test runs match the code:** from `6a8becf` to `e0d2410` only an agent file and doc 29 changed; from `e0d2410` on, nothing outside `docs/` (until `ea45368`, below). The CPU and GPU logs show `EXIT 0` with the counts in doc 31; the crashed GPU run shows Windows code 0xC000026B. The logs carry no commit hash; the timestamps fit.
- **Dependencies and config:** `package.json`, lockfile, `index.html`, `vite.config.js`, `prerender.mjs` and `.github` unchanged; `npm audit` 0 vulnerabilities.
- **R01 and R02** re-checked against PubMed and Crossref: titles, journals, DOIs and years match.
- **Private photos:** photos 16, 17 and U30 are not in `public/`, the manifest, the evidence or anywhere in Git history.
- **Home-page video stills** V02 and V05 show no surgery and no patient; YouTube links are plain `watch?v=` links.
- **Photo-15:** the new file is a different, clean capture, not a retouch.
- **No Fable** anywhere.
- **Test changes:** all acceptable. Nothing deleted; no skip, only, fixme or retries added. The home-height budget change rests on the logged owner decision (the desktop guard also moved from 55 % to 66 % of 10,700 px; the page grew about 1,250 px).

## Defects found, and what was done

| # | Defect | Action | State |
|---|---|---|---|
| 1 | Trello and docs not truthful yet: docs 34, 35, 38, 39, 40 missing; "complete" flags on reopened cards #1, #10, #18, #26; project state files stale | docs written; state files updated; Trello comments (doc 34) | see doc 34 |
| 2 | A local path in the history of the commit that added the agent files (then `dd20f5d`, removed again in `d3ca092`); not on any remote | owner chose "Rewrite, then push": history rewritten before the first push; tree equality shown (doc 31) | done |
| 3 | Photo-31 published as "Dubai, 2024", but the 10th and 11th EPOMEC both carry the owner's "2024" caption | year removed; doc 08 corrected (`ea45368`) | done |
| 4 | Captions 25 and 31 said "A lecture at…" while doc 08 marks the people as unconfirmed; content commit `e754ec3` had no cross-model review | captions made neutral ("From the … EPOMEC"), title 30 drops "Speaking" (`ea45368`); Sonnet review of `e754ec3` + `ea45368` (doc 37) | done; review in doc 37 |
| 5 | Visual evidence predates the final build (UI v3 "after", Lens Lab sheets and video); WebKit home-band shots show only the header | re-captured on the final build | see docs 06, 10, 14, 15, 17, 19, 33 |
| 6 | Doc 30's verdict understated its own table | rewritten to state each cost; a 16-load ABBA probe settled the Arabic phone LCP question (no regression) | done |
| 7 | Doc 36 called every new photo the owner's own; two are event-photographer frames | corrected; credit is an owner question | done |
| 8 | The first-author badge is a name match (`/barr(y\|i)\b/i`); R05 gets it on the unconfirmed "Mann Barry" | documented in doc 14; an explicit `firstAuthor` field is proposed for the next content pass | documented, not changed |
| 9 | Doc 12 overstated R02 ("the owner's list names the paper") | corrected: the list gives a topic | done |
| 10 | Doc 07 and 08 disagreed on U32; doc 14 still said 13 | corrected | done |

## Trello (auditor's view)

No card may close now: nothing is deployed, and CLAUDE.md requires work to be implemented, tested and verified first. #1/#18, #2, #4, #5, #10, #26 and #29 stay open, each with an evidence comment.

## Conditions to move from NO-GO

Listed in doc 39: blocking items B1–B6 for a CONDITIONAL GO, and owner/physician items O1–O7 for a full GO.
