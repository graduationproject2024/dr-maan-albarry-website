// Evidence capture for Lens Lab V4 (the lens row, the toric switch and the before-surgery view). Run against a running
// preview:   PW_PORT=4681 node tests/capture-lens-lab-v4.mjs before|after
// Writes PNG screenshots to docs/implementation/final-release/evidence/lens-lab-v4/ and prints a few measurements.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const port = Number(process.env.PW_PORT || 4681);
const phase = process.argv[2] === 'after' ? 'after' : 'before';
const OUT = 'docs/implementation/final-release/evidence/lens-lab-v4';
fs.mkdirSync(OUT, { recursive: true });
const args = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : [];
const browser = await chromium.launch({ args });
const SIZES = [[390, 844, true], [1366, 768, false]];
const report = [];

for (const lang of ['ar', 'en']) {
  for (const theme of ['light', 'dark']) {
    for (const [width, height, mobile] of SIZES) {
      if (theme === 'dark' && phase === 'before') continue;
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', colorScheme: theme });
      const page = await ctx.newPage();
      await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch { /* ignore */ } }, theme);
      await page.goto(`http://localhost:${port}/${lang === 'en' ? 'en/' : ''}lens-lab/`);
      await page.locator('#simulator-host').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('#simulator-host canvas'), null, { timeout: 45000 });
      await page.waitForTimeout(700);
      await page.evaluate(() => {
        const top = document.querySelector('#simulator-host .vsim-stage').getBoundingClientRect().top;
        window.scrollBy(0, top - document.getElementById('site-header').offsetHeight);
      });
      await page.waitForTimeout(500);
      const name = (s) => path.join(OUT, `${phase}-${lang}-${theme}-${width}x${height}-${s}.png`);
      await page.screenshot({ path: name('1-workbench') });
      // a long name with the toric suffix, compared
      // clicks are made in the page so the view does not scroll between the pictures
      const press = (sel) => page.evaluate((q) => document.querySelector(`#simulator-host ${q}`).click(), sel);
      if (phase === 'after') {
        await press('label[for$="-lensA-enhanced"]');
        await press('[data-ref="toric"]');
      }
      await press('.vsim-compare');
      await page.waitForTimeout(500);
      await page.screenshot({ path: name('2-compare-toric') });
      if (phase === 'after') {
        await press('.vsim-compare');
        await press('label[for$="-lensA-multifocal"]');
        await page.waitForTimeout(300);
        await page.screenshot({ path: name('3-multifocal-toric-disabled') });
        await press('[data-ref="before"]');
        await page.waitForTimeout(500);
        await page.screenshot({ path: name('4-before-surgery') });
      }
      report.push({ lang, theme, size: `${width}x${height}`, overflowX: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) });
      await ctx.close();
    }
  }
}
await browser.close();
console.log(JSON.stringify(report, null, 1));
