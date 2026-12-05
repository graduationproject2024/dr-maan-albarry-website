// Lens Lab first build (PF-01, 2026-12-03; review 2026-12-05): the picture worker is an optimisation only. Without a
// worker, or with a worker that never answers (the watchdog gives up on it), the page still reaches the same picture, up
// to GPU noise. Choices made while the picture is still being prepared are saved once it is ready.
// Byte-for-byte equality was too strict (2026-12-05 full GPU run): in 3 of 4 repeats exactly 2 pixels differed by one
// level at the same spot, and the odd picture out was a different one each time (worker, no worker or silent worker),
// so it is rasteriser noise, not the worker path. A missing or different texture changes thousands of pixels.
import { test, expect } from '@playwright/test';

const H = '#simulator-host';
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
const lbl = (page, group, value) => page.locator(`${H} label[for$="-${group}-${value}"]`);

/** Count the workers the page starts (the real Worker still runs). */
const COUNT_WORKERS = `(() => { const W = window.Worker; window.__workers = 0;
  window.Worker = class extends W { constructor(...a) { super(...a); window.__workers++; } }; })();`;
/** No Worker at all (old browser, blocked by policy): constructing one throws. */
const NO_WORKER = `(() => { window.__workers = 0; window.Worker = function () { throw new Error('workers blocked'); }; })();`;
/** A worker that takes the messages and never answers or fails: only the watchdog can end the wait. */
const SILENT_WORKER = `(() => { window.__workers = 0; window.__terminated = 0;
  window.Worker = class { constructor() { window.__workers++; } postMessage() {} terminate() { window.__terminated++; }
    addEventListener() {} removeEventListener() {} }; })();`;

/** Pixels that differ between two PNG screenshots of the same size, and the largest channel difference (decoded in a page). */
async function pixelDiff(browser, a, b) {
  const page = await browser.newPage();
  try {
    return await page.evaluate(async ([a64, b64]) => {
      const load = async (s) => { const im = new Image(); im.src = `data:image/png;base64,${s}`; await im.decode(); return im; };
      const [ia, ib] = await Promise.all([load(a64), load(b64)]);
      if (ia.width !== ib.width || ia.height !== ib.height) return { count: Infinity, max: 255 };
      const px = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      const da = px(ia), db = px(ib);
      let count = 0, max = 0;
      for (let i = 0; i < da.length; i += 4) {
        const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
        if (d) { count++; if (d > max) max = d; }
      }
      return { count, max };
    }, [a.toString('base64'), b.toString('base64')]);
  } finally { await page.close(); }
}
/** Same picture up to GPU noise: at most 8 pixels (of ~280,000) off by at most 2 levels (seen: 2 px, 1 level). The exact
 *  bytes of the worker-made pictures are checked without a GPU in lens-lab-pixels.spec.js. */
const SAME = (d) => d.count <= 8 && d.max <= 2;

function watchConsole(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}
const ready = (page, timeout = 45_000) => page.waitForFunction((host) => document.querySelector(`${host} canvas`) && !document.querySelector(`${host} .vsim-loading:not([hidden])`), H, { timeout });

/** Open the page with an init script, wait for the picture and grab it (overlay labels hidden: rendered pixels only). */
async function pictureWith(browser, script, opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = watchConsole(page);
  await page.addInitScript(script);
  await page.goto('/en/lens-lab/');
  await page.locator('main h1').waitFor();
  await page.locator(H).scrollIntoViewIfNeeded();
  const t0 = Date.now();
  await ready(page);
  const ms = Date.now() - t0;
  await page.evaluate((host) => { const b = document.querySelector(`${host} .vsim-bench`); window.scrollTo(0, b.getBoundingClientRect().top + window.scrollY - document.getElementById('site-header').offsetHeight); }, H);
  await page.waitForTimeout(400);
  const tag = await page.addStyleTag({ content: '.vsim-tag,.vsim-caption,.vsim-expand,.vsim-target{visibility:hidden!important}' });
  const png = await page.locator(`${H} canvas`).screenshot({ type: 'png' });
  await tag.evaluate((n) => n.remove());
  const info = await page.evaluate(() => ({ workers: window.__workers, terminated: window.__terminated || 0 }));
  await ctx.close();
  return { png, ms, errors, ...info };
}

for (const [name, opts] of [['phone 390x844', phone], ['desktop 1366x900', { viewport: { width: 1366, height: 900 } }]]) {
  test(`${name}: without a worker, and with a silent one, the picture is the worker-made picture`, async ({ browser }) => {
    test.setTimeout(150_000);
    const withWorker = await pictureWith(browser, COUNT_WORKERS, opts);
    expect(withWorker.workers, 'the first build used the picture worker').toBeGreaterThan(0);
    const noWorker = await pictureWith(browser, NO_WORKER, opts);
    const silent = await pictureWith(browser, SILENT_WORKER, opts);
    expect(silent.workers, 'the silent worker was asked').toBeGreaterThan(0);
    expect(silent.terminated, 'the watchdog terminated the silent worker').toBeGreaterThan(0);
    expect(silent.ms, 'ready within a bounded time despite the silent worker').toBeLessThan(20_000);
    const dNo = await pixelDiff(browser, noWorker.png, withWorker.png), dSilent = await pixelDiff(browser, silent.png, withWorker.png);
    expect(SAME(dNo), `no worker: same picture (${dNo.count} px differ, max ${dNo.max})`).toBe(true);
    expect(SAME(dSilent), `silent worker: same picture (${dSilent.count} px differ, max ${dSilent.max})`).toBe(true);
    for (const r of [withWorker, noWorker, silent]) expect(r.errors, 'console errors').toEqual([]);
  });
}

test.describe('taps while the picture is prepared', () => {
  test.use(phone);
  test('a lens tap then a distance tap during loading are both saved to the URL once the picture is ready', async ({ page }) => {
    const errors = watchConsole(page);
    // the silent worker holds the first build for the watchdog's 3 s, so the taps surely land while it loads
    await page.addInitScript(SILENT_WORKER);
    await page.goto('/en/lens-lab/');
    await page.locator('main h1').waitFor();
    await page.locator(H).scrollIntoViewIfNeeded();
    await expect(page.locator(`${H} .vsim-loading`)).toBeVisible({ timeout: 30_000 });
    await lbl(page, 'lensA', 'edof').tap();
    await lbl(page, 'preset', 'near').tap();
    await expect(page.locator(`${H} .vsim-loading`), 'both taps were made during loading').toBeVisible();
    await ready(page);
    await expect.poll(() => page.evaluate(() => { const q = new URL(location.href).searchParams; return `${q.get('lens')}|${q.get('dist')}`; })).toBe('edof|near');
    await expect(page.locator(`${H} input[data-group="lensA"][value="edof"]`)).toBeChecked();
    await expect(page.locator(`${H} input[data-group="preset"][value="near"]`)).toBeChecked();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('lens-lab-choice') || 'null'));
    expect(saved).toMatchObject({ lens: 'edof', dist: 'near' });
    expect(errors).toEqual([]);
  });
});
