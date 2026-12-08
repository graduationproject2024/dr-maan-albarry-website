# 31 — Full regression (v3)

Machine: the owner's Windows 11 PC. Chromium uses the real GPU through ANGLE/Direct3D 11; WebKit runs for the iPhone specs. Production build (`npm run build`, then `vite preview`). Ports `PW_PORT=4671`, `PRERENDER_PORT=4676`, 2 workers. Layers are defined in `tests/layers.mjs`.

## Final runs

| Layer | Command | Commit | Result |
|---|---|---|---|
| CPU | `npm run test:cpu -- --workers 2` | `9bc4020` | **639 passed, 0 failed, 20 skipped** (7.2 min) |
| GPU | `npm run test:gpu -- --workers 2` | `d3ca092` (same code as `9bc4020`; only a doc and an agent file changed) | **475 passed, 0 failed, 4 skipped** (32.8 min) |

The skipped tests are evidence and performance captures. They run only when an environment flag is set, and their number is the same as in earlier releases.

## How the branch got there

| Run | Commit | Result | Cause and action |
|---|---|---|---|
| GPU 1 | `961f633` (after both merges) | 475 passed, 0 failed, 4 skipped | — |
| CPU 1 | `961f633` | 637 passed, 1 failed | gallery "touch double tap" test (new in `ce8d9b5`) |
| CPU 2 | `961f633` + pre-swipe check | 635 passed, 3 failed | gallery again; `plates-clarity` enlarge dialog (en, ar) |
| CPU 3 | same + event log in the test | 636 passed, 2 failed | the log showed the cause, below |
| CPU 4 | `9bc4020` | 639 passed, 0 failed | — |
| GPU 2 | `d3ca092` | stopped at test 355 of 479, no summary | Windows ended the workers (exit codes 0xC000026B, 0x40010004: session lock, logoff or sleep while the owner was away). Not a test result. |
| GPU 3 | `d3ca092` | 475 passed, 0 failed, 4 skipped | — |

### Gallery: a real bug, fixed

- **Symptom:** the double-tap detector stored "no earlier tap" as `0`. While `performance.now()` was under 300 ms, a single tap counted as the second tap of a double tap and zoomed the photo.
- **Why only the full run caught it:** that run loads pages fast enough that the taps landed at 279–283 ms. Isolated runs, 10 repeats, 4-worker load and an 8× CPU slowdown never reached that window.
- **Fix (`9bc4020`):** "no earlier tap" is now `-Infinity`.
- **New test:** it restarts the page clock before tapping, so the case runs every time. It fails on the old code (one tap zoomed) and passes now.

### `plates-clarity`: test timing, not a product change

- The enlarge dialog empties itself and releases the page lock in its `close` event. The browser fires that event one task after the dialog hides, and the test read the state in the same instant.
- The test now waits for that end state (`expect.poll`) with the same assertions.
- v3 did not touch this code. The Lens Lab builder had also seen this failure once under load.

## Restored evidence

Each run rewrites tracked screenshots and logs in three older evidence folders. They were restored after every run (`git restore docs/implementation/clinical-visual-reconstruction docs/implementation/premium-experience-reconstruction docs/implementation/final-stabilization-phase-2-3-readiness`), so the branch keeps the evidence that belongs to those releases.

The GPU result is recorded for the release as required by CLAUDE.md: commit `d3ca092`, 2026-12-08, passed.
