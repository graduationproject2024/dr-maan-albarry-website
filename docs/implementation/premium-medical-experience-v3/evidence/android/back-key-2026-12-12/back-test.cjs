// Android hardware Back on the live site: gallery viewer and ICL Instruments dialog.
// Back is the OS key (adb keyevent 4); page state is read over Chrome's DevTools socket.
// Usage: NODE_PATH=<repo>/node_modules ADB=<adb.exe> OUT=<dir> node back-test.cjs <label>
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ADB = process.env.ADB;
const OUT = process.env.OUT;
const S = process.env.SERIAL || 'emulator-5554';
const BASE = 'https://graduationproject2024.github.io/dr-maan-albarry-website';
const adb = (...a) => execFileSync(ADB, ['-s', S, ...a]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (name) => fs.writeFileSync(path.join(OUT, name), adb('exec-out', 'screencap', '-p'));
const back = async () => { adb('shell', 'input', 'keyevent', '4'); await sleep(2000); };

(async () => {
  const label = process.argv[2] || 'run';
  const out = { label, when: new Date().toISOString() };
  out.chromeVersion = adb('shell', 'dumpsys package com.android.chrome | grep versionName | head -1').toString().trim();
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const ctx = browser.contexts()[0];
  const page = ctx.pages()[0];
  page.setDefaultTimeout(45000);

  const instr = () => page.evaluate(() => {
    if (window.__bk) return;
    window.__bk = [];
    addEventListener('popstate', () => window.__bk.push({ ev: 'popstate', t: Math.round(performance.now()), st: JSON.stringify(history.state) }));
  });
  const state = async () => {
    try {
      return await page.evaluate(() => ({
        url: location.pathname, hl: history.length, st: JSON.stringify(history.state),
        dialogOpen: !!document.querySelector('dialog[open]'), log: window.__bk || [],
      }));
    } catch (e) { return { err: String(e).slice(0, 200) }; }
  };

  // 1. Gallery viewer
  const g = (out.gallery = {});
  await page.goto(`${BASE}/en/gallery/`, { waitUntil: 'load' });
  await page.waitForSelector('.gal-thumb');
  await instr();
  g.start = await state();
  await page.locator('.gal-thumb').first().click();
  await sleep(1500);
  g.afterOpen = await state();
  shot(`${label}-1-gallery-open.png`);
  await back();
  g.afterBack1 = await state();
  shot(`${label}-2-gallery-after-back1.png`);
  if (g.afterBack1.dialogOpen) { await back(); g.afterBack2 = await state(); shot(`${label}-3-gallery-after-back2.png`); }

  // 2. ICL Instruments dialog
  const i = (out.instruments = {});
  await page.goto(`${BASE}/en/procedures/icl/`, { waitUntil: 'load' });
  await instr();
  i.start = await state();
  await page.locator('#procedure-3d-start').click();
  const openBtn = page.locator('#procedure-3d-stage .ssim-insp-open');
  await openBtn.waitFor({ state: 'visible' });
  await openBtn.click();
  await sleep(2000);
  i.afterOpen = await state();
  shot(`${label}-4-instruments-open.png`);
  await back();
  i.afterBack1 = await state();
  shot(`${label}-5-instruments-after-back1.png`);
  if (i.afterBack1.url === i.afterOpen.url && i.afterBack1.dialogOpen) { await back(); i.afterBack2 = await state(); shot(`${label}-6-instruments-after-back2.png`); }

  fs.writeFileSync(path.join(OUT, `${label}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  // never browser.close(): over CDP it quits Chrome on the device
  process.exit(0);
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
