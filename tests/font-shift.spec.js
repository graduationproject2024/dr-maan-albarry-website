// Web fonts that arrive after the first paint must not re-wrap the page (live 2026-11-28: home at 800 px CLS 0.19 when
// the Arabic face arrived late; 920 px re-wrapped by the Latin faces). All faces use font-display: optional, so a face
// that misses the first paint is used from the next page view on, never swapped in. Fonts are delayed 900 ms here, as
// on a real network; the shift must stay under 0.01.
import { test, expect } from '@playwright/test';

const PAGES = ['/', '/en/', '/about/', '/lens-lab/', '/procedures/cataract-surgery/'];
for (const w of [390, 800, 920, 1280]) {
  for (const path of PAGES) {
    test(`late web fonts do not move ${path} at ${w} px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await page.route(/\.woff2$/, async (r) => { await new Promise((x) => setTimeout(x, 900)); r.continue(); });
      await page.addInitScript(() => {
        window.__cls = 0;
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(path, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.01);
    });
  }
}

test('on a normal load the web fonts are used, not the fallbacks', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });
  const loaded = await page.evaluate(() => document.fonts.ready.then(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''))));
  expect(loaded).toEqual(expect.arrayContaining(['Noto Naskh Arabic', 'IBM Plex Sans Arabic']));
});

// L-5 (2026-12-27): Android has none of the Windows and Linux fonts of the first fallback faces. Its own fonts get faces
// with measured sizes, after the others in every stack (checked by hand on Android 14: FINAL_REGRESSION_REPORT.md).
test('Android fallback faces: size-matched, from the phone itself, and after the other fallbacks in each stack', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });
  const { faces, stacks } = await page.evaluate(() => {
    const rules = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } });
    const root = getComputedStyle(document.documentElement);
    return {
      faces: rules.filter((r) => r instanceof CSSFontFaceRule && /Fallback Android/.test(r.cssText)).map((r) => r.cssText),
      stacks: Object.fromEntries(['--f-ar-display', '--f-ar-text', '--f-en-display', '--f-num'].map((k) => [k, root.getPropertyValue(k).split(',').map((x) => x.trim().replace(/["']/g, ''))])),
    };
  });
  expect(faces.length).toBe(4);
  for (const f of faces) {
    expect(f).toMatch(/size-adjust:\s*\d/); expect(f).toMatch(/ascent-override:\s*\d/);
    expect(f, 'nothing is downloaded').not.toMatch(/url\(/);
  }
  for (const [k, names] of Object.entries(stacks)) {
    const android = names.map((n, i) => (/Fallback Android$/.test(n) ? i : -1)).filter((i) => i >= 0), other = names.map((n, i) => (/Fallback$/.test(n) ? i : -1)).filter((i) => i >= 0);
    expect(android.length, k).toBeGreaterThan(0);
    expect(Math.min(...android), `${k}: ${names}`).toBeGreaterThan(Math.max(...other));
  }
});
