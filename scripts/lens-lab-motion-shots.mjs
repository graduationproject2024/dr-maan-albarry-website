// Lens Lab V3 — stills of the ambient scene motion at fixed scene times (the internal harness, production build).
// usage: node scripts/lens-lab-motion-shots.mjs <outDir> [port=4711] [times=0,3,6,9] [query]
// Each picture is the simulator posed at that scene time (controller.setSceneTime), so the frames are reproducible.
// query: extra harness query, e.g. "lighting=night&lens=trifocal" or "compare=1&lens=monofocal&lensB=trifocal".
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const [outDir, port = '4711', times = '0,3,6,9', query = ''] = process.argv.slice(2);
if (!outDir) { console.error('usage: node scripts/lens-lab-motion-shots.mjs <outDir> [port] [times] [query]'); process.exit(2); }
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const VIEWS = (process.env.VIEWS || 'd').split(',');
const SIZE = { d: [1366, 900, 1], m: [390, 844, 2] };
for (const v of VIEWS) {
  const [w, h, dpr] = SIZE[v];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: v === 'm', hasTouch: v === 'm' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://localhost:${port}/vision-sim-preview.html?lang=en&${query}`);
  await page.waitForFunction(() => window.__vsim && window.__vsim.getState().state === 'ready', null, { timeout: 60_000 });
  for (const t of times.split(',').map(Number)) {
    await page.evaluate((x) => window.__vsim.setSceneTime(x), t);
    await page.waitForTimeout(250);
    const tag = (query.replace(/[^a-z0-9=]+/gi, '-') || 'default').slice(0, 60);
    await page.locator('.vsim-viewport').screenshot({ path: `${outDir}/${v}-${tag}-t${String(t).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80 });
  }
  console.log(v, query, 'errors', errors.length, errors.slice(0, 3).join(' | '));
  await ctx.close();
}
await browser.close();
