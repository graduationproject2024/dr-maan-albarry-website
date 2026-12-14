// Screen-reader pass, last part: Lens Lab controls and the Arabic home. Writes step marks.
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
  const key = async (k, label, ms = 3000) => { mark(label); await page.keyboard.press(k); await wait(ms); };
  const focusName = () => page.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 60) : ''; });
  await page.setContent('<main style="font:28px system-ui;padding:60px"><h1>Screen-reader pass</h1><button id="go" style="font:28px system-ui;padding:24px 40px">Click here to start, then leave the PC for 1 minute</button></main>');
  await page.bringToFront();
  mark('waiting for the start click');
  await page.evaluate(() => new Promise((r) => document.getElementById('go').addEventListener('click', r, { once: true })));
  mark('start click received');
  // Lens Lab: focus the first control in main after the breadcrumb, then Tab through the controls
  mark('lenslab load'); await page.goto(`${B}/en/lens-lab/`, { waitUntil: 'load' }); await page.bringToFront(); await wait(6000);
  await page.evaluate(() => {
    const main = document.querySelector('main');
    const sel = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
    const first = [...main.querySelectorAll(sel)].find((el) => !el.closest('nav') && el.offsetParent !== null);
    if (first) first.focus();
  });
  mark('lenslab focus first control: ' + await focusName()); await wait(3500);
  for (let i = 1; i <= 7; i++) { await key('Tab', `lenslab Tab ${i}`); mark('  focus: ' + await focusName()); }
  // Arabic home
  mark('home-ar load'); await page.goto(`${B}/`, { waitUntil: 'load' }); await wait(18000);
  mark('end');
  fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks, null, 1));
  await browser.close();
})().catch((e) => { console.error('FAILED', e.message); fs.writeFileSync(`${OUT}/marks.json`, JSON.stringify(marks, null, 1)); process.exit(1); });
