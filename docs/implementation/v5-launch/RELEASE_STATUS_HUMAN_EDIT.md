# Human edit for release-status.json

Date prepared: 2026-12-27. A person makes this edit. No script and no agent writes this file.

## What changes

| Place | Change |
|---|---|
| `medicalReview.ownerCommunications` | New list: the owner's statement of 2026-12-27 |
| `medicalReview.status`, `visualQa.status` | No change. Both stay `pending` |
| `deployment.liveCommit` | `d324f4c` to `e0871a2` |
| `deployment.siteCodeCommit` | New: `6645e82` |
| `deployment.date`, `pending`, `note` | Updated |
| `deployment.history` | PRs 10 to 21 added. Old entries unchanged |

## Where the history comes from

- Commits and dates (UTC): the merge commits on `main`.
- Run numbers: GitHub Actions, "Deploy to GitHub Pages", read on 2026-12-27. All twelve runs ended with success.
- Authorization: only what the release documents record. Where there is no quote, the entry says so.
  Correct an entry if you have the exact words.

## The file to paste

Replace the whole content of `release-status.json` with this. Then run `npm run release:check`.
If the file changed after 2026-12-27, merge by hand instead.

```json
{
  "_readme": "Human release states. Edited by a person only. CI reads it (scripts/release-check.mjs) and never writes it. Medical review can only be set to complete with the reviewer's name and the date, after every clinical item in the content files carries that review.",
  "visualQa": {
    "status": "pending",
    "by": null,
    "date": null,
    "note": "Automated screenshots and real-device cloud screenshots exist; no person has signed off the Phase 2 build."
  },
  "medicalReview": {
    "status": "pending",
    "reviewer": null,
    "date": null,
    "ownerCommunicated": {
      "date": "2026-11-17",
      "source": "Owner, in the Phase 2 brief in chat (Claude Code session)",
      "statement": "Dr. Maan has reviewed the existing medical information and data, raised no objections, and authorized the project to continue.",
      "scope": "Existing medical information and data as of live commit 9e1773f; authorization to continue development (Phase 2). Not a deployment authorization.",
      "perItemEvidence": "None supplied: no reviewer signature, session record or item-level decision. Item statuses stay pending until that evidence exists.",
      "notCovered": "Phase 2 changes listed in docs/implementation/phase-2-advanced-clinical-visualization/PHASE_2_MEDICAL_CHANGELOG.md"
    },
    "ownerCommunications": [
      {
        "date": "2026-12-27",
        "source": "Owner, V5 brief",
        "statement": "The doctor reviewed and approved all scientific information currently on the website. We received written paper permission from the patients whose images are involved to use them on the website and in scientific content.",
        "scope": "Text live at site code 6645e82; hashes in content/review-records.json",
        "reviewDate": null,
        "perItemEvidence": "None supplied",
        "notCovered": "Optical and 3D models, software tests, new chat texts, V5 changes, publishing names"
      }
    ]
  },
  "deployment": {
    "liveCommit": "e0871a2",
    "siteCodeCommit": "6645e82",
    "date": "2026-12-27",
    "history": [
      {
        "commit": "9e1773f",
        "date": "2026-11-17",
        "authorization": "Owner in chat: 'Yes, deploy'",
        "run": "44077997526"
      },
      {
        "commit": "4a3e4f9",
        "date": "2026-11-23",
        "authorization": "Owner in chat: 'merge it' (PR #3, Phase 2 simulators); then 'Merge now'",
        "run": "45165305866"
      },
      {
        "commit": "639e450",
        "date": "2026-11-23",
        "authorization": "Owner in chat: 'merge it' (PR #4, clinical profile expansion)",
        "run": "45230465355 — blocked by a failing gate test; nothing published"
      },
      {
        "commit": "4e55b40",
        "date": "2026-11-23",
        "authorization": "Owner in chat: 'merge it' after CI passed (PR #5, test fix)",
        "run": "45242684926"
      },
      {
        "pr": 6,
        "date": "2026-11-28",
        "authorization": "Owner in chat: 'Merge and publish' (PR #6, Phase 0–2 final closure)",
        "gpuRun": "Full local suite on GPU, 2026-11-28, combined branch: 950 passed, 1 failed (touch-gestures scroll read while moving; fixed, 3/3 under load), 24 skipped. Product code unchanged since that run (later commits: that test fix and docs).",
        "commit": "edb9882",
        "run": "46168320729"
      },
      {
        "pr": 7,
        "date": "2026-11-28",
        "authorization": "Owner in chat: 'Yes, fix it' then 'Yes, merge when green' (PR #7, font layout shift)",
        "gpuRun": "GPU layer 2026-11-28 on fix/home-font-shift: 410 passed, 0 failed, 4 skipped; later commits change tests only.",
        "commit": "e87ca05",
        "run": "46173704851"
      },
      {
        "pr": 8,
        "date": "2026-12-06",
        "authorization": "Owner in chat: 'Yes, push it', then 'MERGE IT AND DEPLOY IT TO SHOW IT TO CUSTOMER' (PR #8, pre-Phase-3 closure)",
        "gpuRun": "GPU layer 2026-12-06 on c83eac3 (Windows, RTX 2060 via ANGLE): 437 passed, 0 failed, 4 skipped (22.9 min). Later commit 05629d3 changes only the CSP-hash regex in prerender and its test; the built pages are byte-for-byte the same hashes (37/37 checked).",
        "commit": "bdfb9ec",
        "run": "47656756373"
      },
      {
        "pr": 9,
        "date": "2026-12-08",
        "authorization": "Owner in chat: 'Rewrite, then push', then 'Merge and deploy' (PR #9, Premium Medical Experience v3)",
        "gpuRun": "GPU layer 2026-12-08 on 0ea8d2c (Windows, real GPU via ANGLE): 475 passed, 0 failed, 4 skipped (23.5 min). Later commit 418e1d2 changes only tests/motion.spec.js (CPU layer 640 passed, 0 failed, 20 skipped); later commits after that change docs and this file only.",
        "commit": "d324f4c",
        "run": "48101685281",
        "liveCheck": "2026-12-08/09: 36/36 sitemap routes 200; photo-16/17 files 404; gallery 30 photos, research 15 PubMed/DOI links, Lens Lab motion and Compare, ICL Instruments dialog; no console errors (home, gallery, research, Lens Lab, ICL)"
      },
      {
        "pr": 10,
        "date": "2026-12-10",
        "authorization": "Owner: 'Merge and deploy' (recorded in docs/implementation/premium-medical-experience-v3/32_ANDROID_RESULTS.md)",
        "commit": "a37d882",
        "run": "48566543736"
      },
      {
        "pr": 11,
        "date": "2026-12-10",
        "authorization": "not recorded",
        "commit": "dac6991",
        "run": "48574196595"
      },
      {
        "pr": 12,
        "date": "2026-12-12",
        "authorization": "not recorded",
        "commit": "d63b41e",
        "run": "48973533735"
      },
      {
        "pr": 13,
        "date": "2026-12-14",
        "authorization": "not recorded",
        "commit": "1607c4c",
        "run": "49270192163"
      },
      {
        "pr": 14,
        "date": "2026-12-14",
        "authorization": "not recorded",
        "commit": "b302d86",
        "run": "49298348721"
      },
      {
        "pr": 15,
        "date": "2026-12-14",
        "authorization": "not recorded",
        "commit": "ba16c33",
        "run": "49306758211"
      },
      {
        "pr": 16,
        "date": "2026-12-17",
        "authorization": "not recorded (docs/STATE.md says the owner's yes for PR 16 to PR 21 was used; no quote)",
        "commit": "a73d6fc",
        "run": "50055160910"
      },
      {
        "pr": 17,
        "date": "2026-12-26",
        "authorization": "no quote recorded. FINAL_RELEASE_HANDOVER.md: the owner gave the instruction to merge PR 17 once all checks were green (2026-12-26)",
        "commit": "98f4cf0",
        "run": "51973237033"
      },
      {
        "pr": 18,
        "date": "2026-12-26",
        "authorization": "not recorded (docs/STATE.md says the owner's yes for PR 16 to PR 21 was used; no quote)",
        "commit": "d9c4cbf",
        "run": "51976616868"
      },
      {
        "pr": 19,
        "date": "2026-12-27",
        "authorization": "not recorded (docs/STATE.md says the owner's yes for PR 16 to PR 21 was used; no quote)",
        "commit": "f337fa7",
        "run": "52067245083"
      },
      {
        "pr": 20,
        "date": "2026-12-27",
        "authorization": "no quote recorded. FINAL_RELEASE_HANDOVER.md: the owner said yes to the pull request and to the merge (2026-12-27)",
        "commit": "6645e82",
        "run": "52111070852"
      },
      {
        "pr": 21,
        "date": "2026-12-27",
        "authorization": "not recorded (docs/STATE.md says the owner's yes for PR 16 to PR 21 was used; no quote)",
        "commit": "e0871a2",
        "run": "52115947216"
      }
    ],
    "pending": "None.",
    "note": "Merging to main publishes after the gate passes. An entry quotes the owner's own instruction where the release documents hold one; otherwise it says so."
  }
}
```
