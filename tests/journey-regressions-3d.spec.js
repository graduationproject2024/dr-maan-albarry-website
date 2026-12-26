// Moved word for word from journey-regressions.spec.js: it opens the cataract 3D viewer five times. Without a GPU that takes
// 36 to 56 s of the 60 s limit, so it failed on GitHub now and then (also on main, run 50777662238). GPU layer, see layers.mjs.
import { test, expect } from '@playwright/test';

const GL_PROBE = () => {
  const orig = HTMLCanvasElement.prototype.getContext;
  window.__gl = new Set();
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const ctx = orig.call(this, type, ...rest);
    if (ctx && /webgl/.test(String(type))) window.__gl.add(ctx);
    return ctx;
  };
};
const liveGL = (page) => page.evaluate(() => [...window.__gl].filter((c) => !c.isContextLost()).length);
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

test.describe('journey regressions — phone, 3D viewer', () => {
  test.use(phone);

  test('BUG-02 3D stage text is at least 16px; BUG-03 opening/closing the 3D viewer leaks no WebGL contexts', async ({ page }) => {
    await page.addInitScript(GL_PROBE);
    await page.goto('/procedures/cataract-surgery/'); await page.locator('#p-faq').waitFor();
    for (let i = 0; i < 5; i++) {
      await page.locator('#cataract-3d-start').tap();
      await page.waitForFunction(() => document.querySelector('#cataract-3d-stage .csim')?.dataset.state === 'ready');
      if (i === 0) expect(await page.locator('#cataract-3d-stage [data-ref="stageText"]').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
      expect(await liveGL(page)).toBe(1); // only the viewer's own renderer — the capability probe is released
      await page.locator('#cataract-3d-stage [data-ref="close"]').tap();
      await expect(page.locator('#cataract-3d-stage .csim')).toHaveCount(0);
    }
    expect(await liveGL(page)).toBe(0);
  });
});
