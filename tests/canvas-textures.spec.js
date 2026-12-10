// Texture pictures are drawn on CPU-backed 2D canvases (willReadFrequently).
// Real-device check 2026-12-09 (doc 32): on the Pixel 10 (PowerVR D-Series, Android 16, Chrome 152) GPU-backed 2D
// canvases made in quantity come out silently blank — no contextlost event, the WebGL upload works, the picture is
// empty. Lens Lab showed black signs, screens and shop names; the ICL view stayed white and its corneal layers were
// blank. Forcing CPU-backed canvases cured both on the device. Desktop GPUs cannot reproduce the driver fault, so this
// guard checks the cure itself: every off-screen 2D canvas a simulator draws a texture on asks for willReadFrequently.
// (On-screen 2D canvases, such as the instrument preview, are not texture sources and are left as they are.)
import { test, expect } from '@playwright/test';

/** Record every 2D context the page creates and whether it asked for a CPU-backed canvas. */
const RECORD_2D = `(() => {
  const list = window.__ctx2d = [];
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opts) {
    if (type === '2d' && !this.__rec) { this.__rec = 1; list.push({ c: this, wrf: !!(opts && opts.willReadFrequently) }); }
    return gc.call(this, type, opts);
  };
})();`;

/** Off-screen 2D canvases (texture sources) and the ones among them that are GPU-backed. */
const offscreen = (page) => page.evaluate(() => {
  const off = window.__ctx2d.filter((r) => !r.c.isConnected);
  return { count: off.length, gpuBacked: off.filter((r) => !r.wrf).map((r) => `${r.c.width}x${r.c.height}`) };
});

test.beforeEach(async ({ page }) => { await page.addInitScript(RECORD_2D); });

test('Lens Lab: every picture canvas (signs, screens, shop names, sky) is CPU-backed', async ({ page }) => {
  await page.goto('lens-lab-preview.html?lang=en');
  await page.waitForFunction(() => document.body.dataset.ready === '1' && window.__llab, null, { timeout: 30_000 });
  await page.locator('[data-lens-lab-sim]').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => window.__llab.getState().sim.status === 'ready', null, { timeout: 30_000 });
  const r = await offscreen(page);
  expect(r.count, 'the street scene draws its pictures on 2D canvases').toBeGreaterThan(10);
  expect(r.gpuBacked, 'GPU-backed picture canvases').toEqual([]);
});

test('ICL simulator: every tissue texture canvas (iris, sclera, corneal layers) is CPU-backed', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/en/procedures/icl/');
  await page.locator('#procedure-3d-start').click();
  await expect.poll(() => page.evaluate(() => window.__procedureSim && window.__procedureSim.getState().state), { timeout: 25_000 }).toBe('ready');
  const r = await offscreen(page);
  expect(r.count, 'iris, sclera, lamellae and cross-link textures').toBeGreaterThanOrEqual(4);
  expect(r.gpuBacked, 'GPU-backed texture canvases').toEqual([]);
});

test('cataract simulator: every tissue texture canvas is CPU-backed', async ({ page }) => {
  await page.goto('cataract-sim-preview.html?lang=en&reduced=0');
  await page.waitForFunction(() => window.__csim && window.__csim.getState().state === 'ready', null, { timeout: 30_000 });
  const r = await offscreen(page);
  expect(r.count, 'iris, sclera, nucleus and cortex textures').toBeGreaterThanOrEqual(4);
  expect(r.gpuBacked, 'GPU-backed texture canvases').toEqual([]);
});
