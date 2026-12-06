// Lens Lab picture worker, without a GPU (2026-12-05): every per-pixel picture (pixels.js PIXELS) is the same, byte for
// byte, whether it is made in one go, in short slices (the page's runJobs stops after each yield), or by the real worker
// script (pixel-worker.js) in its own thread. The screenshot test (lens-lab-loading.spec.js) allows for GPU noise, so
// this is where the exact guarantee lives. Arguments are the ones the scenes use (street.js, table.js, sky.js shape).
import { test, expect } from '@playwright/test';
import { Worker } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { PIXELS } from '../src/vision-sim/scene/pixels.js';

const SKY = { sun: [0.42, 0.55, -0.72], zen: [0.08, 0.2, 0.52], mid: [0.25, 0.42, 0.7], hor: [0.62, 0.7, 0.78], gnd: [0.2, 0.18, 0.15], glowC: [1, 0.85, 0.6], cloudC: [0.95, 0.95, 0.97], disc: [1, 0.97, 0.9], cloudSeed: 5, clouds: 0.35, glow: 0.6, discRad: 0.03, discGain: 6 };
const CASES = [
  ['stucco', 256, 256, null],
  ['road', 256, 512, null],
  ['oak', 512, 256, null],
  ['sky', 512, 256, SKY],
  ['grain', 256, 256, { seed: 31, period: 8, octaves: 4, sx: 8, sy: 8, base: 0.9, amp: 0.18 }],
  ['grain', 1024, 360, { seed: 61, period: 8, octaves: 3, sx: 16, sy: 6, base: 0.94, amp: 0.1 }]
];
const bytes = (v) => Buffer.from(v.buffer, v.byteOffset, v.byteLength);
const hash = (v) => createHash('sha256').update(bytes(v)).digest('hex');

/** Drain a generator; `step` is called at every yield (the page's slices end there). */
function run(it, step = () => {}) { let r; while (!(r = it.next()).done) step(); return r.value; }

/** The real worker script in a worker thread; `self` is the thread's port, as in a browser worker. */
function inWorker(kind, w, h, args) {
  const url = pathToFileURL(resolve('src/vision-sim/scene/pixel-worker.js')).href;
  const src = `const { parentPort } = require('node:worker_threads');
    globalThis.self = { postMessage: (m, t) => parentPort.postMessage(m, t) };
    parentPort.on('message', (data) => self.onmessage({ data }));
    import(${JSON.stringify(url)}).then(() => parentPort.postMessage('ready'));`;
  return new Promise((ok, fail) => {
    const wk = new Worker(src, { eval: true });
    wk.on('error', fail);
    wk.on('message', (m) => {
      if (m === 'ready') return wk.postMessage({ id: 1, kind, w, h, args });
      wk.terminate();
      if (m.error) fail(new Error(m.error)); else ok(m.data);
    });
  });
}

for (const [kind, w, h, args] of CASES) {
  test(`${kind} ${w}x${h}: one go, sliced and in the worker give the same bytes`, async () => {
    const whole = run(PIXELS[kind](w, h, args));
    expect(whole.length).toBeGreaterThan(0);
    let yields = 0;
    const sliced = run(PIXELS[kind](w, h, args), () => { yields++; Math.random(); /* other work between slices */ });
    expect(yields, 'the picture is made in several slices').toBeGreaterThan(1);
    const worker = await inWorker(kind, w, h, args);
    expect(hash(sliced)).toBe(hash(whole));
    expect(hash(worker)).toBe(hash(whole));
    // and the picture is not trivial: a constant or empty buffer would also be "equal" (sampled over the whole picture)
    const seen = new Set(); for (let i = 0; i < whole.length; i += 97) seen.add(Math.round(whole[i] * 1000));
    expect(seen.size).toBeGreaterThan(8);
  });
}
