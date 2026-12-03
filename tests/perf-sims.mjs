// Pre-Phase-3 closure: simulator readiness timings (Lens Lab scroll -> first canvas + steady frame time; surgical sim tap -> ready).
//   node tests/perf-sims.mjs <label> <baseUrl> [runs]   (3 runs default; reports medians)
// Profiles: desktop 1440x900 unthrottled on the local GPU (ANGLE/D3D11), and phone 390x844 Fast 3G + CPU 4x (as perf-final.mjs).
import { chromium } from '@playwright/test';
const [label, baseArg, runsArg] = process.argv.slice(2);
const base = baseArg.replace(/\/?$/, '/'); const RUNS = Number(runsArg || 3);
const NET = { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024 * 0.9) / 8, uploadThroughput: (750 * 1024 * 0.9) / 8 };
const browser = await chromium.launch({ args: process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : [] });
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const PROFILES = [['desktop', { w: 1440, h: 900, mobile: false, net: false }], ['phone-3G-4x', { w: 390, h: 844, mobile: true, net: true }]];
const out = {};
for (const [pname, P] of PROFILES) {
  const lens = [], sim = [];
  for (let i = 0; i < RUNS; i++) {
    for (const kind of ['lens', 'sim']) {
      const ctx = await browser.newContext({ viewport: { width: P.w, height: P.h }, deviceScaleFactor: P.mobile ? 2 : 1, isMobile: P.mobile, hasTouch: P.mobile });
      const page = await ctx.newPage();
      try {
        if (kind === 'lens') {
          await page.goto(base + 'lens-lab/', { waitUntil: 'load', timeout: 120000 });
          await page.locator('#simulator-host').waitFor({ timeout: 60000 });
          if (P.net) { const c = await ctx.newCDPSession(page); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', NET); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
          const t0 = Date.now();
          await page.locator('#simulator-host').scrollIntoViewIfNeeded();
          await page.waitForFunction(() => { const r = document.querySelector('#simulator-host .vsim'); return r && (r.querySelector('canvas') || r.classList.contains('vsim--fallback')); }, null, { timeout: 300000 });
          const ready = Date.now() - t0;
          const fr = await page.evaluate(() => new Promise((res) => { const d = []; let last = performance.now(); const end = last + 3000; const f = (t) => { d.push(t - last); last = t; t < end ? requestAnimationFrame(f) : res(d.slice(2)); }; requestAnimationFrame(f); }));
          fr.sort((a, b) => a - b);
          const info = await page.evaluate(() => { const v = window.__visionSim; const r = v && v.renderer; return { fallback: !!document.querySelector('#simulator-host .vsim--fallback'), glInfo: r ? { geometries: r.info.memory.geometries, textures: r.info.memory.textures, programs: r.info.programs && r.info.programs.length } : null, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }; });
          lens.push({ ready, frameMedian: +fr[Math.floor(fr.length / 2)].toFixed(1), frameP95: +fr[Math.floor(fr.length * 0.95)].toFixed(1), frames: fr.length, ...info });
        } else {
          await page.goto(base + 'procedures/icl/', { waitUntil: 'load', timeout: 120000 });
          await page.locator('#procedure-3d-start').waitFor({ timeout: 60000 });
          if (P.net) { const c = await ctx.newCDPSession(page); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', NET); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
          const b = page.locator('#procedure-3d-start'); await b.scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
          const t0 = Date.now(); P.mobile ? await b.tap() : await b.click();
          await page.waitForFunction(() => window.__procedureSim && window.__procedureSim.getState().state === 'ready', null, { timeout: 300000 });
          sim.push({ ready: Date.now() - t0 });
        }
      } catch (e) { (kind === 'lens' ? lens : sim).push({ error: String(e).slice(0, 120) }); }
      await ctx.close();
    }
  }
  out[pname] = { lens, sim, lensReadyMedian: med(lens.map((r) => r.ready)), lensFrameMedian: med(lens.map((r) => r.frameMedian)), lensFrameP95Median: med(lens.map((r) => r.frameP95)), simReadyMedian: med(sim.map((r) => r.ready)) };
}
await browser.close();
console.log(JSON.stringify({ label, ...out }, null, 1));
