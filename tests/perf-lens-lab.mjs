// Lens Lab timings (Lens Lab V3, 2026-12-07): scroll -> first picture, then 4 s of frame intervals (requestAnimationFrame)
// and the number of frames the simulator actually drew in that time.
//   node tests/perf-lens-lab.mjs <label> <baseUrl> [runs=5] [query]
// query: extra URL query (e.g. "motion=1" to measure with the ambient scene motion running under automation).
// Profiles as tests/perf-sims.mjs: desktop 1440x900 unthrottled on the local GPU (ANGLE/D3D11); phone 390x844 DPR 2 with
// Fast 3G + CPU 4x (CDP). Lab data on one machine, not field data. Reports medians.
import { chromium } from '@playwright/test';

const [label, baseArg, runsArg, query = ''] = process.argv.slice(2);
if (!baseArg) { console.error('usage: node tests/perf-lens-lab.mjs <label> <baseUrl> [runs] [query]'); process.exit(2); }
const base = baseArg.replace(/\/?$/, '/');
const RUNS = Number(runsArg || 5);
const NET = { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024 * 0.9) / 8, uploadThroughput: (750 * 1024 * 0.9) / 8 };
const browser = await chromium.launch({ args: process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : [] });
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const PROFILES = [['desktop-1440', { w: 1440, h: 900, mobile: false, net: false }], ['phone-390-3G-4x', { w: 390, h: 844, mobile: true, net: true }]];
const out = {};
for (const [pname, P] of PROFILES) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    const ctx = await browser.newContext({ viewport: { width: P.w, height: P.h }, deviceScaleFactor: P.mobile ? 2 : 1, isMobile: P.mobile, hasTouch: P.mobile });
    const page = await ctx.newPage();
    try {
      await page.goto(`${base}en/lens-lab/${query ? `?${query}` : ''}`, { waitUntil: 'load', timeout: 120000 });
      await page.locator('#simulator-host').waitFor({ timeout: 60000 });
      let cdp = null;
      if (P.net) { cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', NET); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); }
      const t0 = Date.now();
      await page.locator('#simulator-host').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => { const r = document.querySelector('#simulator-host .vsim'); return r && (r.querySelector('canvas') || r.classList.contains('vsim--fallback')); }, null, { timeout: 300000 });
      const ready = Date.now() - t0;
      await page.evaluate(() => { const b = document.querySelector('#simulator-host .vsim-bench'); if (b) window.scrollTo(0, b.getBoundingClientRect().top + scrollY - 60); });
      await page.waitForTimeout(800);
      const fr = await page.evaluate(() => new Promise((res) => {
        const d = []; let last = performance.now(); const end = last + 4000;
        const f = (t) => { d.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else res(d.slice(2)); };
        requestAnimationFrame(f);
      }));
      fr.sort((a, b) => a - b);
      const drawn = await page.evaluate(() => { const r = document.querySelector('#simulator-host .vsim'); return r ? r.dataset.motion || null : null; });
      runs.push({ ready, frameMedian: +fr[Math.floor(fr.length / 2)].toFixed(1), frameP95: +fr[Math.floor(fr.length * 0.95)].toFixed(1), rafFrames: fr.length, motion: drawn });
    } catch (e) { runs.push({ error: String(e).slice(0, 160) }); }
    await ctx.close();
  }
  out[pname] = { runs, readyMedian: med(runs.map((r) => r.ready)), frameMedian: med(runs.map((r) => r.frameMedian)), frameP95Median: med(runs.map((r) => r.frameP95)) };
}
await browser.close();
console.log(JSON.stringify({ label, query, ...out }, null, 1));
