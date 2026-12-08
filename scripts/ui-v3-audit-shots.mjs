// UI v3 global UX audit capture (docs/implementation/premium-medical-experience-v3/27_GLOBAL_UX_REFINEMENT.md).
// Usage: node scripts/ui-v3-audit-shots.mjs <baseUrl> <outDir> [filter]
// Full-page JPEGs of the shared pages, the header menu states and the 404 page at 1440 and 390 px.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const [base = 'http://localhost:4752/', outDir = 'docs/implementation/premium-medical-experience-v3/evidence/ui-v3/audit', filter = ''] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const PAGES = { home: '', about: 'about/', procedures: 'procedures/', cataract: 'procedures/cataract-surgery/', clinic: 'clinic/', education: 'education/', missing: 'procedures/no-such-procedure/' };
const plan = [];
for (const [k, p] of Object.entries(PAGES)) for (const lang of ['ar', 'en']) for (const w of [1440, 390]) plan.push({ k, p, lang, w, theme: k === 'home' || k === 'clinic' ? 'dark' : 'light' }, ...(k === 'home' ? [{ k, p, lang, w, theme: 'light' }] : []));
const todo = plan.filter((x) => !filter || `${x.k}-${x.lang}-${x.w}-${x.theme}`.includes(filter));
const browser = await chromium.launch();
for (const { k, p, lang, w, theme } of todo) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w > 800 ? 900 : 844 }, reducedMotion: 'reduce', colorScheme: theme });
  const page = await ctx.newPage();
  await page.addInitScript(([t]) => { try { localStorage.setItem('theme', t); localStorage.removeItem('lang'); } catch { /* ignore */ } }, [theme]);
  await page.goto(new URL(`${lang === 'en' ? 'en/' : ''}${p}`, base).href, { waitUntil: 'networkidle' });
  await page.locator('#app main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
  await page.evaluate(() => document.querySelectorAll('.fade-in').forEach((n) => n.classList.add('visible')));
  await page.waitForTimeout(250);
  const key = `${k}-${lang}-${w}-${theme}`;
  await page.screenshot({ path: path.join(outDir, `${key}.jpg`), fullPage: true, type: 'jpeg', quality: 60 });
  // the first screen with the menu open (desktop disclosure or phone drawer)
  if (k === 'home') {
    if (w > 800) await page.locator('#site-header .nav-group summary').click();
    else await page.locator('.mobile-menu-btn').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(outDir, `${key}-menu.jpg`), type: 'jpeg', quality: 60 });
  }
  console.log(key);
  await ctx.close();
}
await browser.close();
