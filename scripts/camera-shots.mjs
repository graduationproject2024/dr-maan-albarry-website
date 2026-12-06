// Camera QA screenshots of the procedure simulators (and the cataract simulator as the framing reference).
// Every procedure, technique and stage at desktop (1366x900), phone portrait (390x844) and phone landscape (844x390):
// the initial view after loading, then each stage at its start, middle and end, and Before / After where the technique
// has it. Viewport only, labels off (the default), light theme, reduced motion so every stage camera is reached
// instantly. Writes one contact sheet per procedure and viewport (rows = stages, columns = start / mid / end) and a
// JSON log of the camera state per shot.
//   node scripts/camera-shots.mjs <base-url> <out-dir> [--sizes desktop,portrait,landscape] [--lang en|ar] [slug...]
//   slug "cataract" captures the cataract simulator on its procedure page (initial + each stage at start / mid / end).
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(name); if (i < 0) return dflt; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const sizesArg = flag('--sizes', 'desktop,portrait,landscape').split(',');
const lang = flag('--lang', 'en') === 'ar' ? 'ar' : 'en';
const [base = 'http://localhost:4701', out = 'shots', ...only] = argv;
const ALL = ['cataract', 'lens-implants', 'icl', 'laser-vision-correction', 'keratoconus-cxl', 'corneal-transplant', 'intravitreal-injections'];
const SLUGS = only.length ? only : ALL;
const SIZES = [['desktop', 1366, 900], ['portrait', 390, 844], ['landscape', 844, 390]].filter((s) => sizesArg.includes(s[0]));
const PHASES = [['start', 0.04], ['mid', 0.5], ['end', 0.999]];
const gpu = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : [];
const browser = await chromium.launch({ args: gpu });
const log = [];
const errors = [];
const prefix = lang === 'en' ? '/en' : '';

async function newPage(vp, width, height) {
  const isPhone = vp !== 'desktop';
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: isPhone, isMobile: isPhone, deviceScaleFactor: isPhone ? 2 : 1 });
  await ctx.addInitScript((l) => { try { localStorage.setItem('lang', l); localStorage.setItem('theme', 'light'); } catch { /* ignore */ } }, lang);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${vp}: ${e}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${vp}: ${m.text()}`); });
  return { ctx, page };
}

/** Scroll the viewer to sit just under the fixed site header (on a phone held sideways the booking bar covers the bottom). */
const place = (page, sel) => page.evaluate((s) => {
  const hd = document.querySelector('.site-header, #site-header'); const v = document.querySelector(s);
  scrollBy(0, v.getBoundingClientRect().top - (hd ? hd.getBoundingClientRect().bottom : 0) - 4);
}, sel);

async function sheetOf(name, rows, vp) {
  const cols = Math.max(...rows.map((r) => r.cells.length));
  const w = vp === 'portrait' ? 170 : 300;
  const html = `<body style="margin:0;background:#222;font:12px sans-serif;color:#eee"><table style="border-spacing:5px">${rows.map((r) => `<tr><td style="width:110px;vertical-align:middle">${r.label}</td>${r.cells.map((c) => `<td style="vertical-align:top"><img style="width:${w}px;display:block" src="data:image/jpeg;base64,${readFileSync(c.file).toString('base64')}"><div>${c.name}</div></td>`).join('')}</tr>`).join('')}</table></body>`;
  const sp = await browser.newPage({ viewport: { width: 130 + cols * (w + 10), height: 400 } });
  await sp.setContent(html);
  await sp.waitForTimeout(200);
  await sp.screenshot({ path: join(out, `_sheet-${name}-${vp}.jpg`), type: 'jpeg', quality: 72, fullPage: true });
  await sp.close();
}

// ---------- procedure simulators (src/surgical-sim) ----------
async function procedure(slug, vp, width, height) {
  const { ctx, page } = await newPage(vp, width, height);
  await page.goto(`${base}${prefix}/procedures/${slug}/`);
  await page.locator('#procedure-3d-start').click();
  await page.waitForFunction(() => window.__procedureSim && window.__procedureSim.getState().state === 'ready', null, { timeout: 45000 });
  await place(page, '.ssim-viewport');
  await page.waitForTimeout(300);
  const dir = join(out, slug, vp);
  mkdirSync(dir, { recursive: true });
  const rows = [];
  const S = () => page.evaluate(() => window.__procedureSim.getState());
  const shoot = async (name) => {
    await page.waitForFunction(() => !window.__procedureSim.getState().camera.moving, null, { timeout: 5000 });
    await page.waitForTimeout(220);
    const file = join(dir, `${name}.jpg`);
    await page.locator('.ssim-viewport').screenshot({ path: file, type: 'jpeg', quality: 72 });
    const st = await S();
    log.push({ slug, vp, name, stage: st.stageIndex, id: st.stageId, variant: st.variant, progress: +st.progress.toFixed(4), camera: st.camera });
    return { name, file };
  };
  rows.push({ label: 'initial', cells: [await shoot('00-initial')] });
  const variants = await page.evaluate(() => [...document.querySelectorAll('[data-variant]')].map((b) => b.dataset.variant));
  for (const v of variants.length ? variants : [null]) {
    if (v) await page.evaluate((id) => window.__procedureSim.setVariant(id), v);
    const n = (await S()).stageCount;
    // stage end positions on the timeline (setStage lands at 99.9 % of the stage)
    const ends = [];
    for (let i = 0; i < n; i++) { await page.evaluate((k) => window.__procedureSim.setStage(k), i); ends.push((await S()).progress); }
    for (let i = 0; i < n; i++) {
      const a = i ? ends[i - 1] : 0, b = ends[i];
      const cells = [];
      let id = '';
      for (const [ph, f] of PHASES) {
        if (f >= 0.999) await page.evaluate((k) => window.__procedureSim.setStage(k), i);
        else await page.evaluate((t) => window.__procedureSim.seek(t), a + (b - a) * f);
        id = (await S()).stageId;
        cells.push(await shoot(`${v ? v + '-' : ''}${String(i + 1).padStart(2, '0')}-${id}-${ph}`));
      }
      rows.push({ label: `${v ? v + ' ' : ''}${i + 1} ${id}`, cells });
    }
    // Before / After where the technique has it
    if (await page.locator('.ssim-ba-btn[data-value="before"]').isVisible().catch(() => false)) {
      const cells = [];
      for (const w of ['before', 'after']) { await page.evaluate((k) => window.__procedureSim.compare(k), w); cells.push(await shoot(`${v ? v + '-' : ''}ba-${w}`)); }
      rows.push({ label: `${v ? v + ' ' : ''}before/after`, cells });
    }
  }
  await ctx.close();
  await sheetOf(slug, rows, vp);
}

// ---------- cataract simulator (src/cataract-sim), the framing reference ----------
async function cataract(vp, width, height) {
  const DUR = [9, 8, 8, 10, 12, 12, 9];
  const TOTAL = DUR.reduce((x, y) => x + y, 0);
  const { ctx, page } = await newPage(vp, width, height);
  await page.goto(`${base}${prefix}/procedures/cataract-surgery/`);
  await page.locator('#cataract-3d-start').click();
  await page.locator('#cataract-3d-stage .csim[data-state="ready"]').waitFor({ timeout: 45000 });
  const dir = join(out, 'cataract', vp);
  mkdirSync(dir, { recursive: true });
  const rows = [];
  const shoot = async (name) => {
    await place(page, '.csim-viewport');
    await page.waitForTimeout(400);
    const file = join(dir, `${name}.jpg`);
    await page.locator('#cataract-3d-stage .csim-viewport').screenshot({ path: file, type: 'jpeg', quality: 72 });
    const camera = await page.evaluate(() => (window.__cataractCamera ? window.__cataractCamera() : null));
    log.push({ slug: 'cataract', vp, name, camera });
    return { name, file };
  };
  rows.push({ label: 'initial', cells: [await shoot('00-initial')] });
  for (let i = 0; i < DUR.length; i++) {
    await page.locator(`.csim-seg[data-seg="${i}"]`).click();
    const start = DUR.slice(0, i).reduce((x, y) => x + y, 0);
    const cells = [];
    for (const [ph, f] of PHASES) {
      await page.locator('.csim-scrubber').fill(String(Math.round(((start + DUR[i] * Math.min(f, 0.97)) / TOTAL) * 1000)));
      cells.push(await shoot(`${String(i + 1).padStart(2, '0')}-stage-${ph}`));
    }
    rows.push({ label: `stage ${i + 1}`, cells });
  }
  await ctx.close();
  await sheetOf('cataract', rows, vp);
}

for (const slug of SLUGS) {
  for (const [vp, width, height] of SIZES) {
    if (slug === 'cataract') await cataract(vp, width, height); else await procedure(slug, vp, width, height);
    console.log(`${slug} ${vp} done`);
  }
}
writeFileSync(join(out, `cameras${only.length === 1 ? '-' + only[0] : ''}.json`), JSON.stringify(log, null, 1));
await browser.close();
console.log(JSON.stringify({ shots: log.length, errors }));
