// Screen-reader pass driver: opens the live site in a headed Chromium while NVDA runs.
// Writes step marks (wall-clock) so the NVDA speech log can be split per step.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.env.OUT;
const B = 'https://graduationproject2024.github.io/dr-maan-albarry-website';
const marks = [];
const mark = (label) => { const t = new Date(); marks.push({ label, t: t.toISOString(), local: t.toTimeString().slice(0, 8) }); console.log(t.toTimeString().slice(0, 8), label); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ headless: false, args: ['--force-renderer-accessibility', '--start-maximized'] });
  const ctx = await browser.newContext({ viewport: null, locale: 'en-US' });
  const page = await ctx.newPage();
  const key = async (k, label, ms = 3500) => { mark(label || `key ${k}`); await page.keyboard.press(k); await wait(ms); };
  const state = async () => page.evaluate(() => ({ focus: document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent || '').trim().slice(0, 80), dialog: !!document.querySelector('dialog[open]') }));
  const shots = [];
  const shot = async (n) => { const p = `${OUT}/${n}.png`; await page.screenshot({ path: p }); shots.push(p); };

  // 0. NVDA only reads the window in front: wait for one click in this window from the person running the pass
  await page.setContent('<main style="font:28px system-ui;padding:60px"><h1>Screen-reader pass</h1><button id="go" style="font:28px system-ui;padding:24px 40px">Click here to start, then leave the PC for 5 minutes</button></main>');
  await page.bringToFront();
  mark('waiting for the start click');
  await page.evaluate(() => new Promise((r) => document.getElementById('go').addEventListener('click', r, { once: true })));
  mark('start click received'); await wait(1500);
  // 1. English home: page load (NVDA reads the page from the top)
  mark('home-en load'); await page.goto(`${B}/en/`, { waitUntil: 'load' }); await page.bringToFront(); await wait(25000);
  await key('Tab', 'home-en Tab 1 (skip link)'); await key('Tab', 'home-en Tab 2'); await key('Tab', 'home-en Tab 3');

  // 2. Gallery viewer
  mark('gallery load'); await page.goto(`${B}/en/gallery/`, { waitUntil: 'load' }); await page.locator('.gal.is-enhanced').waitFor(); await wait(12000);
  await page.locator('.gal-thumb').first().focus(); mark('gallery focus first photo'); await wait(3500);
  await key('Enter', 'gallery Enter (open viewer)', 5000); await shot('gallery-open'); mark('gallery state ' + JSON.stringify(await state()));
  await key('ArrowRight', 'gallery ArrowRight (next photo)', 4000);
  await key('Tab', 'gallery Tab in viewer'); await key('Tab', 'gallery Tab in viewer 2');
  await key('Escape', 'gallery Escape (close)', 4000); mark('gallery state ' + JSON.stringify(await state()));

  // 3. ICL procedure page, 3D view and Instruments dialog
  mark('icl load'); await page.goto(`${B}/en/procedures/icl/`, { waitUntil: 'load' }); await wait(15000);
  await page.locator('#procedure-3d-start').focus(); mark('icl focus Start'); await wait(3500);
  await key('Enter', 'icl Enter (start 3D)', 3000);
  await page.waitForFunction(() => window.__procedureSim && window.__procedureSim.getState().state === 'ready', null, { timeout: 30000 }).catch(() => mark('icl not ready'));
  await page.evaluate(() => window.__procedureSim && window.__procedureSim.setStage('insert')); await wait(4000);
  await page.locator('.ssim-insp-open').focus(); mark('icl focus Instruments button'); await wait(3500);
  await key('Enter', 'icl Enter (open Instruments)', 5000); await shot('icl-instruments'); mark('icl state ' + JSON.stringify(await state()));
  await key('Tab', 'icl Tab in dialog'); await key('Tab', 'icl Tab in dialog 2'); await key('Tab', 'icl Tab in dialog 3');
  await key('Escape', 'icl Escape (close)', 4000); mark('icl state ' + JSON.stringify(await state()));

  // 4. Lens Lab
  mark('lenslab load'); await page.goto(`${B}/en/lens-lab/`, { waitUntil: 'load' }); await wait(15000);
  for (let i = 1; i <= 6; i++) await key('Tab', `lenslab Tab ${i}`, 2500);

  // 5. Arabic home (language switch of the voice)
  mark('home-ar load'); await page.goto(`${B}/`, { waitUntil: 'load' }); await wait(20000);
  mark('end');
  fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks, null, 1));
  await browser.close();
})().catch((e) => { console.error('FAILED', e.message); fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks, null, 1)); process.exit(1); });
