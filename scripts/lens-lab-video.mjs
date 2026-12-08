// Lens Lab screen capture (brief 18.9): continuous motion (guided tour), lens switching and distance selection,
// on a desktop (1366 x 900) and a phone (390 x 844), production build served by `vite preview`.
// usage: node scripts/lens-lab-video.mjs <outDir> [port=4681] [extra query]   → <outDir>/lens-lab-desktop-en.webm, lens-lab-phone-ar.webm
import { chromium } from '@playwright/test';
import { mkdirSync, renameSync } from 'node:fs';

const [outDir, port = '4681', extra = ''] = process.argv.slice(2); // extra: more page query, e.g. motion=1 (Lens Lab V3 scene motion)
if (!outDir) { console.error('usage: node scripts/lens-lab-video.mjs <outDir> [port]'); process.exit(2); }
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const H = '#simulator-host';
for (const [tag, w, h, dpr, lang] of [['desktop-en', 1366, 900, 1, 'en'], ['phone-ar', 390, 844, 2, 'ar']]) {
  const phone = w < 900;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: phone, isMobile: phone, recordVideo: { dir: outDir, size: { width: w, height: h } } });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${port}${lang === 'en' ? '/en' : ''}/lens-lab/?lens=monofocal${extra ? `&${extra}` : ''}`);
  await page.locator(H).scrollIntoViewIfNeeded();
  await page.waitForFunction((host) => document.querySelector(`${host} canvas`) && !document.querySelector(`${host} .vsim-loading:not([hidden])`), H, { timeout: 45_000 });
  // the picture and its distance buttons on screen together, just under the header
  await page.evaluate((host) => { const b = document.querySelector(`${host} .vsim-bench`); window.scrollTo(0, b.getBoundingClientRect().top + scrollY - document.getElementById('site-header').offsetHeight); }, H);
  await page.waitForTimeout(1200);
  const tap = async (sel) => { const l = page.locator(sel).first(); await l.scrollIntoViewIfNeeded(); if (phone) await l.tap(); else await l.click(); };
  const label = (group, value) => `${H} input[data-group="${group}"][value="${value}"] + label`;
  // 1. distance selection with the standard monofocal: near 40 cm → screen 50 cm → intermediate 65 cm → far
  for (const d of ['near', 'screen', 'intermediate', 'distance']) { await tap(label('preset', d)); await page.waitForTimeout(1600); }
  // 2. lens switching at the 50 cm screen: monofocal → enhanced → EDOF → trifocal
  await tap(label('preset', 'screen')); await page.waitForTimeout(1200);
  for (const l of ['enhanced', 'edof', 'trifocal']) { await tap(label('lensA', l)); await page.waitForTimeout(1800); }
  // 3. continuous motion: the guided near → far tour with the trifocal (≈ 16 s)
  await page.evaluate((host) => { const b = document.querySelector(`${host} .vsim-bench`); window.scrollTo(0, b.getBoundingClientRect().top + scrollY - document.getElementById('site-header').offsetHeight); }, H);
  await page.waitForTimeout(500);
  await tap(`${H} .vsim-tour`);
  await page.waitForTimeout(17_000);
  const v = page.video();
  await ctx.close();
  renameSync(await v.path(), `${outDir}/lens-lab-${tag}.webm`);
  console.log(`${outDir}/lens-lab-${tag}.webm`);
}
await browser.close();
