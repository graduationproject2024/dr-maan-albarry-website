// The space held for a lazy module while it downloads must match the module, so a reader already scrolled into that
// space does not jump when it arrives (acceptance audit 2026-11-26: Lens Lab CLS 0.141 at 1440 px with a 1,200 px reserve
// for a ~6,500 px module). The module download is delayed 3 s; the reader scrolls to the end of the reserve meanwhile.
import { test, expect } from '@playwright/test';

const CASES = [
  { path: '/en/lens-lab/', module: 'lens-lab', chunk: /lens-lab-[^/]*\.js$/ },
  { path: '/lens-lab/', module: 'lens-lab', chunk: /lens-lab-[^/]*\.js$/ },
  { path: '/en/how-vision-works/', module: 'light-journey', chunk: /light-journey-[^/]*\.js$/ },
  { path: '/how-vision-works/', module: 'light-journey', chunk: /light-journey-[^/]*\.js$/ },
];

for (const [w, h] of [[390, 844], [800, 1000], [1024, 768], [1440, 900]]) {
  for (const c of CASES) {
    test(`${c.module} ${c.path} at ${w}x${h}: a late module moves the page less than CLS 0.1`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.addInitScript(() => {
        window.__cls = 0;
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.route(c.chunk, async (r) => { await new Promise((res) => setTimeout(res, 3000)); r.continue(); });
      await page.goto(c.path, { waitUntil: 'domcontentloaded' });
      const slot = page.locator(`.feature-${c.module} .feature-slot`);
      await expect(slot).toHaveAttribute('data-reserve', '');
      await slot.evaluate((s) => { const r = s.getBoundingClientRect(); window.scrollTo(0, r.bottom + scrollY - innerHeight + 200); });
      await expect(page.locator(`.feature-${c.module}`)).toHaveClass(/is-mounted/, { timeout: 30_000 });
      await page.waitForTimeout(800);
      const cls = await page.evaluate(() => window.__cls);
      expect(cls, `layout shift after the ${c.module} module arrived`).toBeLessThan(0.1);
    });
  }
}

// The height held for each picture must follow the picture's layout. V5 put a toolbar above the picture and the held
// heights stayed as they were: 42-51 px short for the simulator and 55 px for the comparison picture at 1440 px, so Back
// to a place below them landed about 100 px off (tests/returning-visitor.spec.js "Back below a module that mounts late").
// Both modules are held back until their empty slots have been measured.
for (const [w, h] of [[1024, 768], [1280, 800], [1440, 900]]) {
  for (const path of ['/en/lens-lab/', '/lens-lab/']) {
    test(`${path} at ${w}x${h}: the slots hold the height their content takes once it is there`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: w, height: h });
      const hold = async (chunk) => {
        let release;
        const held = new Promise((r) => { release = r; });
        await page.route(chunk, async (r) => { await held; await r.continue(); });
        return release;
      };
      const releaseSim = await hold(/assets\/vision-sim-[^/]+\.js$/), releaseLab = await hold(/assets\/lens-lab-[^/]+\.js$/);
      const heightOf = (sel) => page.locator(sel).evaluate((el) => Math.round(el.getBoundingClientRect().height));
      const SIM = '#simulator-host', LAB = '.feature-lens-lab .feature-slot', PICTURE = '.llab-sim-slot';

      await page.goto(path);
      await expect(page.locator('html')).not.toHaveClass(/first-load/);
      await expect(page.locator(SIM)).toHaveAttribute('data-reserve', '');
      await expect(page.locator(LAB)).toHaveAttribute('data-reserve', '');
      const sim = await heightOf(SIM), lab = await heightOf(LAB);
      releaseLab();
      await page.locator('#lens-lab-host').scrollIntoViewIfNeeded();
      await expect(page.locator('.feature-lens-lab')).toHaveClass(/is-mounted/, { timeout: 30_000 });
      await page.locator(PICTURE).scrollIntoViewIfNeeded();
      await expect(page.locator('.llab')).toHaveAttribute('data-sim', 'loading');
      const picture = await heightOf(PICTURE);

      releaseSim();
      await expect(page.locator('.llab')).toHaveAttribute('data-sim', 'ready', { timeout: 40_000 });
      await page.locator(SIM).scrollIntoViewIfNeeded();
      await expect(page.locator(SIM)).not.toHaveAttribute('data-reserve', '', { timeout: 40_000 });
      expect.soft(Math.abs(await heightOf(PICTURE) - picture), 'comparison picture: held against real height').toBeLessThanOrEqual(2);
      await expect.configure({ soft: true }).poll(async () => Math.abs(await heightOf(SIM) - sim), { message: 'simulator: held against real height' }).toBeLessThan(30);
      // the Lens Lab is one number for every width from 1280 px (126 px off at 1280 px), and a late web font moves it by up to 41 px
      expect.soft(Math.abs(await heightOf(LAB) - lab), 'Lens Lab: held against real height').toBeLessThan(180);
    });
  }
}
