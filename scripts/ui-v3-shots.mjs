// UI v3 evidence capture: the home-page professional band and the gallery, research and video pages,
// at 1440 / 390 / 360 px, Arabic and English, light and dark (docs/implementation/premium-medical-experience-v3).
// Usage: node scripts/ui-v3-shots.mjs <baseUrl> <outDir> [filter]
// Home: a clip of the professional band (with a little context). Pages: full-page JPEG.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const [base = 'http://localhost:4752/', outDir = 'docs/implementation/premium-medical-experience-v3/evidence/ui-v3/after', filter = ''] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const PAGES = ['', 'gallery/', 'research/', 'videos/'];
const BAND = '#profile .journey, #journey-band, .pro-band';
const name = (p) => (p.replace(/\/$/, '') || 'home');
const plan = [];
for (const p of PAGES) for (const lang of ['ar', 'en']) for (const w of [1440, 390, 360]) for (const theme of ['light', 'dark']) plan.push({ p, lang, w, theme });
const todo = plan.filter((x) => !filter || `${name(x.p)}-${x.lang}-${x.w}-${x.theme}`.includes(filter));
const browser = await chromium.launch();
const out = {};
for (const { p, lang, w, theme } of todo) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w > 800 ? 900 : 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: theme });
  const page = await ctx.newPage();
  await page.addInitScript(([t]) => { try { localStorage.setItem('theme', t); localStorage.removeItem('lang'); } catch { /* ignore */ } }, [theme]);
  await page.goto(new URL(`${lang === 'en' ? 'en/' : ''}${p}`, base).href, { waitUntil: 'networkidle' });
  await page.locator('#app main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); } scrollTo(0, 0); });
  await page.evaluate(() => Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))));
  await page.evaluate(() => document.querySelectorAll('.fade-in').forEach((n) => n.classList.add('visible')));
  await page.waitForTimeout(250);
  const key = `${name(p)}-${lang}-${w}-${theme}`;
  const file = path.join(outDir, `${key}.jpg`);
  const m = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, ox: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
  if (!p) {
    const band = page.locator(BAND).first();
    const box = await band.evaluate((el) => { const r = el.getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; });
    await page.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 72, clip: { x: 0, y: Math.max(0, box.y - 60), width: w, height: box.h + 120 } });
    m.band = Math.round(box.h);
  } else {
    await page.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 72 });
  }
  out[key] = m;
  console.log(key, JSON.stringify(m));
  await ctx.close();
}
await browser.close();
const f = path.join(outDir, 'measurements.json');
let prev = {}; try { prev = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* first run */ }
fs.writeFileSync(f, JSON.stringify({ ...prev, ...out }, null, 2) + '\n');
