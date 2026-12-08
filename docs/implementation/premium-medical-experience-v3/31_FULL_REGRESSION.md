# 31 — Full regression (v3)

Machine: the owner's Windows 11 PC. Chromium uses the real GPU through ANGLE/Direct3D 11; WebKit runs for the iPhone specs. Production build (`npm run build`, then `vite preview`). Ports `PW_PORT=4671`, `PRERENDER_PORT=4676`, 2 workers. Layers are defined in `tests/layers.mjs`.

## Final runs

### Release candidate (after the history rewrite, 2026-12-08)

| Layer | Commit | Result |
|---|---|---|
| GPU | `0ea8d2c` | **475 passed, 0 failed, 4 skipped** (23.5 min) |
| CPU | `0ea8d2c` | 639 passed, **1 failed**, 20 skipped: `motion.spec` figure dialog. The test read the page lock one moment after the dialog closed (below) |
| CPU | `418e1d2` (only that test changed) | **640 passed, 0 failed, 20 skipped** (7.4 min) |

**GPU record (CLAUDE.md): commit `0ea8d2c`, 2026-12-08, passed.** `418e1d2` changes only `tests/motion.spec.js`, so the product code is the code the GPU layer passed on.

The one extra CPU test, against 639 earlier, is the new gallery caption test.

`motion.spec` "figure dialog … closes with Escape" is a pre-existing test; v3 did not change the dialog or the motion layer.
- **Cause:** the dialog drops `html.dialog-open` in its `close` event. The motion layer restarts Lenis from a class observer after that, and the test read `lenis-stopped` in the same instant. This is the same pattern as the `plates-clarity` fix.
- **Fix:** `expect.poll` on the same assertion.
- **Check:** `motion.spec` passed 55/55 with `--repeat-each 5`.

### Before the rewrite

| Layer | Command | Commit | Result |
|---|---|---|---|
| CPU | `npm run test:cpu -- --workers 2` | `6a8becf` | **639 passed, 0 failed, 20 skipped** (7.2 min) |
| GPU | `npm run test:gpu -- --workers 2` | `e0d2410` (same code as `6a8becf`; only a doc and an agent file changed) | **475 passed, 0 failed, 4 skipped** (32.8 min) |

The skipped tests are evidence and performance captures. They run only when an environment flag is set, and their number is the same as in earlier releases.

## How the branch got there

| Run | Commit | Result | Cause and action |
|---|---|---|---|
| GPU 1 | `05d6d9b` (after both merges) | 475 passed, 0 failed, 4 skipped | — |
| CPU 1 | `05d6d9b` | 637 passed, 1 failed | gallery "touch double tap" test (new in `c1bde60`) |
| CPU 2 | `05d6d9b` + pre-swipe check | 635 passed, 3 failed | gallery again; `plates-clarity` enlarge dialog (en, ar) |
| CPU 3 | same + event log in the test | 636 passed, 2 failed | the log showed the cause, below |
| CPU 4 | `6a8becf` | 639 passed, 0 failed | — |
| GPU 2 | `e0d2410` | stopped at test 355 of 479, no summary | Windows ended the workers (exit codes 0xC000026B, 0x40010004: session lock, logoff or sleep while the owner was away). Not a test result. |
| GPU 3 | `e0d2410` | 475 passed, 0 failed, 4 skipped | — |

### Gallery: a real bug, fixed

- **Symptom:** the double-tap detector stored "no earlier tap" as `0`. While `performance.now()` was under 300 ms, a single tap counted as the second tap of a double tap and zoomed the photo.
- **Why only the full run caught it:** that run loads pages fast enough that the taps landed at 279–283 ms. Isolated runs, 10 repeats, 4-worker load and an 8× CPU slowdown never reached that window.
- **Fix (`6a8becf`):** "no earlier tap" is now `-Infinity`.
- **New test:** it restarts the page clock before tapping, so the case runs every time. It fails on the old code (one tap zoomed) and passes now.

### `plates-clarity`: test timing, not a product change

- The enlarge dialog empties itself and releases the page lock in its `close` event. The browser fires that event one task after the dialog hides, and the test read the state in the same instant.
- The test now waits for that end state (`expect.poll`) with the same assertions.
- v3 did not touch this code. The Lens Lab builder had also seen this failure once under load.

## Restored evidence

Each run rewrites tracked screenshots and logs in three older evidence folders. They were restored after every run (`git restore docs/implementation/clinical-visual-reconstruction docs/implementation/premium-experience-reconstruction docs/implementation/final-stabilization-phase-2-3-readiness`), so the branch keeps the evidence that belongs to those releases.

The GPU result is recorded for the release as required by CLAUDE.md: commit `e0d2410`, 2026-12-08, passed.

## History rewrite before the first push (2026-12-08)

The owner chose "Rewrite, then push". One commit (then `dd20f5d`) had added a local folder path to `.claude/agents/asset-inventory.md`; `d3ca092` removed it. The branch had never been pushed.

- **Method:** `git filter-branch --index-filter` over the 53 commits of this branch.
  - In every commit that held the old version of that one file, the file was replaced byte for byte by the version from `d3ca092`.
  - Nothing else changed: merge structure, authors, dates and messages are kept.
- **Tree equality:**
  - the new head has the same tree as the old head (`c5b5c54`);
  - **the GPU-tested commit `d3ca092` is now `e0d2410`, with the identical tree `6cab6ed`**, so the GPU result above stands for the rewritten history;
  - the CPU-run commit `9bc4020` is now `6a8becf`; its tree differs only in that agent file.
- **Check:** `git log -p origin/main..HEAD` and every commit message on the branch contain no local path or user name.
- **Old commit messages** may still name pre-rewrite hashes; the docs now use the new ones. Main hashes, old → new:

| Before | After |
|---|---|
| `dd20f5d` | `ab9f41d` |
| `ce8d9b5` | `c1bde60` |
| `1443104` | `e754ec3` |
| `799ecf5` | `ccb27ae` |
| `56b0c79` | `7bf4c22` |
| `dd91b10` | `33aeaa6` |
| `961f633` | `05d6d9b` |
| `9bc4020` | `6a8becf` |
| `d3ca092` | `e0d2410` |
| `7daa439` | `ad71626` |
| `6a3c322` | `ea45368` |
| `504ca16` | `fc2b242` |
| `0009737` | `395ebe1` |
