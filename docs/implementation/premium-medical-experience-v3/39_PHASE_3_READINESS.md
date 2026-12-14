# 39 — Phase 3 readiness (v3)

## Verdict

**CONDITIONAL GO** (2026-12-08). All blocking items B1–B6 are met, which is the condition the independent audit set (doc 38). This was not re-audited independently. Released on the owner's instruction: PR #9 merged as `d324f4c`, live since 2026-12-08 (doc 40). Full GO needs O1–O7.

- It becomes **CONDITIONAL GO** when B1–B6 are met.
- It becomes **GO** when O1–O7 are also resolved, or the owner defers them in writing.

Source: the independent acceptance audit (doc 38), updated with the work done since.

## Blocking items (B)

| # | Condition | Who | State |
|---|---|---|---|
| B1 | Decide the history of the commit that added a local path to an agent file (then `dd20f5d`). After a rewrite, prove the new tree equals the tested tree or re-run the GPU layer, and record it in doc 31 and the PR | owner decided; orchestrator executed | **done**: the owner chose "Rewrite, then push" (2026-12-08). Rewritten before the first push; the GPU-tested tree is unchanged (`d3ca092` → `e0d2410`, same tree; doc 31) |
| B2 | Photo-31 year: confirmed by the owner, or removed | orchestrator | **done** (`ea45368`, removed) |
| B3 | Push and open the PR so CodeQL, Semgrep, Gitleaks, OSV and ZAP run in `verify.yml`; record the results in doc 29 | owner authorizes the push; orchestrator | **done**: PR #9; CodeQL, Semgrep, Gitleaks, OSV and ZAP all success at `0ea8d2c` (doc 29) |
| B4 | Re-capture evidence on the final build: UI v3 (30 photos, 15 linked), Lens Lab sheets and video after `7bf4c22`, WebKit home band with a visibility check | test team (Sonnet) | **done** (`395ebe1`; doc 40) |
| B5 | Docs 34, 35, 38, 39, 40; project state files and execution checkpoint; wording fixes in 07/08, 12, 14, 30, 36 | orchestrator | **done** (docs 34, 35, 38, 39, 40; state files) |
| B6 | Trello: an evidence comment on every v3 card; stale "complete" flags cleared; nothing closed | orchestrator; owner for the flags | **done** (13 comments, read back); the four stale ticks need the owner (doc 34) |

Final runs on the release candidate: GPU 475/0 at `0ea8d2c`; CPU 640/0 at `418e1d2`, which changes one test only (doc 31).

## Owner and physician items (O)

These block card closure, not the push, if the owner defers them in writing.

| # | Item | Doc |
|---|---|---|
| O1 | Portrait: choose from the shortlist, or supply the high-resolution original | 11 |
| O2 | Photos: confirm Dr. Maan is in photos 21, 24, 25, 27, 29, 30, 31, 32; third parties; event-photographer credit; U29 and U32; the EPOMEC years | 07, 08 |
| O3 | Research: confirm R01 "Al Barri", R02 "Omar", R05 "Mann Barry"; citations for R10, R11, R14, R16. Videos: the award and "since 2014" claims | 12, 13, 15 |
| O4 | Confirm the V02 and V05 stills on the home page | 15 |
| O5 | Lens Lab: realism acceptance, motion on by default, the default compare pairing (V3-03) | 17, 18 |
| O6 | Physician review of the Lens Lab optics notes and the surgical simulator package | 18, 26 |
| O7 | After deployment: real iPhone in Safari (home band; the raised tanween in the ICL panel), a physical Android phone (Back on current Chrome), an NVDA or VoiceOver pass. **2026-12-09, real devices on BrowserStack:** iPhone 17 Pro passed (band, viewer and Back, tanween on the line, Instruments, Lens Lab). **Fault on Google Pixel 10** (PowerVR GPU, two units): Lens Lab textured surfaces black, ICL main view white; Samsung S25 and Pixel 9 fine. **Diagnosed** on the device: GPU-backed 2D picture canvases come out blank; CPU-backed canvases cure it. Fixed (PR #10, live `a37d882`) and **re-checked on a Pixel 10 on 2026-12-10: Lens Lab, ICL and Instruments draw** (doc 32). **2026-12-12, emulator, Chrome 113, live `dac6991`:** hardware Back needs two presses with the gallery viewer open (closes it) and with Instruments open (leaves the page); current Chrome could not be installed (doc 32). **2026-12-14, NVDA on Windows, live `b302d86`:** every planned step heard and read correctly (doc 28). Still open: the system Back key on current Chrome (physical phone), VoiceOver or TalkBack on a phone | 32, 33, 28 |

## What is ready

- Code merged on `feat/premium-medical-experience-v3`; optics and the cataract benchmark unchanged.
- CPU 639/0 and GPU 475/0 (doc 31); Android Emulator journeys 26/26 and simulators 37/37 (doc 32); WebKit 5/5 (doc 33).
- No new package, telemetry, cookie or paid service (doc 36); `npm audit` 0.
- Every build cross-model reviewed (doc 37).

## Released

Push, merge and deploy were done on the owner's instructions "Rewrite, then push" and "Merge and deploy" (2026-12-08).
