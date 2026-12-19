// Gallery v4 evidence capture (2026-12-17): the /gallery/ page at 390x844 and 1440x900, Arabic and English, light and
// dark (first screen and full page), the "All photos" view, and the open viewer (lightbox).
// Usage: node scripts/gallery-v4-shots.mjs <baseUrl> [outDir] [filter]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const [base = 'http://localhost:4709/', outDir = 'docs/implementation/final-release/evidence/gallery', filter = ''] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const plan = [];
for (const lang of ['ar', 'en']) for (const [w, h] of [[1440, 900], [390, 844]]) for (const theme of ['light', 'dark']) plan.push({ lang, w, h, theme });
const browser = await chromium.launch();
for (const { lang, w, h, theme } of plan) {
  const key = `gallery-${lang}-${w}-${theme}`;
  if (filter && !key.includes(filter)) continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: theme, hasTouch: w < 800 });
  const page = await ctx.newPage();
  await page.addInitScript(([t]) => { try { localStorage.setItem('theme', t); localStorage.removeItem('lang'); } catch { /* ignore */ } }, [theme]);
  await page.goto(new URL(`${lang === 'en' ? 'en/' : ''}gallery/`, base).href, { waitUntil: 'networkidle' });
  await page.locator('.gal.is-enhanced').waitFor();
  await page.evaluate(() => document.fonts.ready);
  const settle = async () => {
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
    await page.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))));
    await page.evaluate(() => document.querySelectorAll('.fade-in').forEach((n) => n.classList.add('visible')));
    await page.waitForTimeout(300);
  };
  await settle();
  const ox = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.screenshot({ path: path.join(outDir, `${key}-first-screen.jpg`), type: 'jpeg', quality: 80 });
  await page.screenshot({ path: path.join(outDir, `${key}-full.jpg`), fullPage: true, type: 'jpeg', quality: 70 });
  // the chapters (desktop: index beside them) scrolled into view
  await page.locator('.gal-ch').first().evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 90));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, `${key}-chapters.jpg`), type: 'jpeg', quality: 80 });
  if (theme === 'light') {
    await page.locator('.gal-view[data-view="all"]').click();
    await settle();
    await page.locator('.gal-body').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 90));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, `${key}-all-photos.jpg`), type: 'jpeg', quality: 80 });
    await page.locator('.gal-view[data-view="occasions"]').click();
  }
  // the viewer: a landscape photo, and (desktop) a portrait one
  for (const id of w > 800 ? ['photo-01', 'photo-24'] : ['photo-01']) {
    await page.locator(`#${id} .gal-thumb`).scrollIntoViewIfNeeded();
    await page.locator(`#${id} .gal-thumb`).click();
    await page.locator('.gal-box[open] .gal-box-fig:not(.is-loading)').waitFor();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(outDir, `${key}-viewer-${id}.jpg`), type: 'jpeg', quality: 80 });
    await page.keyboard.press('Escape');
    await page.locator('.gal-box').waitFor({ state: 'hidden' });
  }
  console.log(`${key}: horizontal overflow ${ox}px`);
  await ctx.close();
}
await browser.close();
