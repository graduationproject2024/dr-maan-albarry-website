// Lens Lab V3 (2026-12-07) — ambient scene motion in the picture, on one deterministic scene clock, and the new primary
// controls. Internal harness (/vision-sim-preview.html, debug build: window.__vsim, window.__visionSim) and the public page.
// GPU layer (tests/layers.mjs). The pure pose functions are checked in lens-lab-motion-model.spec.js (CPU layer).
import { test, expect } from '@playwright/test';

const PAGE = 'vision-sim-preview.html';
const H = '#simulator-host';

// ---------- the picture (GPU) ----------
function watchConsole(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}
async function open(page, query = 'lang=en') {
  await page.goto(`${PAGE}?${query}`);
  await page.waitForFunction(() => window.__vsim && window.__vsim.getState().state === 'ready', null, { timeout: 30_000 });
}
const S = (page) => page.evaluate(() => window.__vsim.getState());
const sample = (page, region) => page.evaluate((r) => window.__visionSim.sample(r), region);
const at = (page, t) => page.evaluate((x) => window.__vsim.setSceneTime(x), t);
const LEFT = { x: 0.02, y: 0.02, w: 0.46, h: 0.96 }, RIGHT = { x: 0.52, y: 0.02, w: 0.46, h: 0.96 };
// the street (upper part of the picture), where the cars and people move
const STREET = { x: 0.05, y: 0.45, w: 0.9, h: 0.3 };

test.describe('scene motion in the picture', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  let errors;
  test.beforeEach(({ page }) => { errors = watchConsole(page); });
  test.afterEach(() => { expect(errors, 'console errors').toEqual([]); });

  test('automated browsers start paused: the picture is still and the button offers Play', async ({ page }) => {
    await open(page);
    const s = await S(page);
    expect(s.motion).toMatchObject({ status: 'paused', t: 0 });
    await expect(page.locator('.vsim-motion')).toHaveAttribute('aria-label', 'Play scene motion');
    await expect(page.locator('.vsim-motion'), 'the label says what a press does; no pressed state as well').not.toHaveAttribute('aria-pressed', /.*/);
    const a = await sample(page);
    await page.waitForTimeout(600);
    expect(await sample(page), 'nothing moves while paused').toEqual(a);
  });

  test('same scene time, same picture; another time, another picture (deterministic clock)', async ({ page }) => {
    await open(page, 'lang=en&t=5');
    const a = await sample(page, STREET);
    await at(page, 9.5);
    const b = await sample(page, STREET);
    expect(b, 'the street moved between 5 s and 9.5 s').not.toEqual(a);
    await at(page, 5);
    expect(await sample(page, STREET), 'back at 5 s: the same picture').toEqual(a);
    // a lighting change and back rebuilds the scenes at the same moment
    await page.evaluate(() => window.__vsim.setLighting('night'));
    await page.evaluate(() => window.__vsim.setLighting('day'));
    expect(await sample(page, STREET)).toEqual(a);
  });

  test('comparison: both halves show the same moment — each half equals that lens on its own at that time', async ({ page }) => {
    await open(page, 'lang=en&t=7&d=6');
    const single = {};
    for (const lens of ['monofocal', 'trifocal']) {
      await page.evaluate((l) => { window.__vsim.setCompare(false); window.__vsim.setLens(l); }, lens);
      single[lens] = { left: await sample(page, LEFT), right: await sample(page, RIGHT) };
    }
    await page.evaluate(() => { window.__vsim.setLens('monofocal'); window.__vsim.setCompare(true, 'trifocal'); window.__vsim.setSplit(0.5); });
    expect(await sample(page, LEFT), 'left half = monofocal at 7 s').toEqual(single.monofocal.left);
    expect(await sample(page, RIGHT), 'right half = trifocal at 7 s').toEqual(single.trifocal.right);
    // the moment changes for both halves together
    await at(page, 11);
    const l11 = await sample(page, LEFT), r11 = await sample(page, RIGHT);
    expect(l11).not.toEqual(single.monofocal.left);
    expect(r11).not.toEqual(single.trifocal.right);
    await page.evaluate(() => window.__vsim.setCompare(false));
    expect(await sample(page, LEFT), 'left half = monofocal on its own at 11 s').toEqual(l11);
  });

  test('motion never changes the blur, the optics, the reading targets or the camera', async ({ page }) => {
    await open(page, 'lang=en&lens=trifocal&lighting=night');
    const box = () => page.evaluate(() => { const t = document.querySelector('.vsim-target'); return t.hidden ? null : t.getAttribute('style'); });
    for (const preset of ['Near', 'Intermediate', 'Far']) {
      await page.getByRole('group', { name: 'Viewing distance' }).getByText(preset, { exact: true }).click();
      await page.waitForTimeout(500);
      await sample(page); // draw, so the blur keys are those of this view
      const s0 = await S(page), b0 = await box(), k0 = await page.evaluate(() => window.__visionSim.blurKeys());
      expect(k0.A.distance && k0.A.intermediate && k0.A.near, 'every layer has a blur key').toBeTruthy();
      for (const t of [3, 8.5, 17]) {
        await at(page, t);
        await sample(page);
        const s = await S(page);
        // the blur of every layer (per-lens terms, light loss, straylight, taps, zoom, number of lamps) is what it was
        const k = await page.evaluate(() => window.__visionSim.blurKeys());
        expect(k.A.intermediate, `${preset} t=${t}: intermediate blur unchanged`).toBe(k0.A.intermediate);
        expect(k.A.near, `${preset} t=${t}: near blur unchanged`).toBe(k0.A.near);
        // the distance key counts the lamps in view: moving cars' lamps may come and go, the blur terms may not
        const terms = (key) => JSON.stringify(JSON.parse(key).slice(0, 4));
        expect(terms(k.A.distance), `${preset} t=${t}: distance blur unchanged`).toBe(terms(k0.A.distance));
        expect(await page.evaluate(() => window.__visionSim.lastBlurred), `${preset} t=${t}: the laptop layer is never blurred again for motion`).not.toContain('A:intermediate');
        expect(s.optics, `${preset} t=${t}: optics unchanged`).toEqual(s0.optics);
        expect(s.frame, `${preset} t=${t}: camera framing unchanged`).toEqual(s0.frame);
        expect(await box(), `${preset} t=${t}: the target frame does not move`).toBe(b0);
      }
    }
  });

  test('play, pause and reset: the clock runs only while playing; Reset returns to the start', async ({ page }) => {
    await open(page);
    const btn = page.locator('.vsim-motion');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-label', 'Pause scene motion');
    await expect(page.locator('.vsim-sr[aria-live="polite"]')).toHaveText('Scene motion on');
    await expect.poll(async () => (await S(page)).motion.t, { timeout: 5000 }).toBeGreaterThan(0.6);
    await btn.click();
    const p = (await S(page)).motion;
    expect(p.status).toBe('paused');
    await page.waitForTimeout(700);
    expect((await S(page)).motion.t, 'paused: the clock stands still').toBe(p.t);
    const still = await sample(page);
    await page.waitForTimeout(300);
    expect(await sample(page)).toEqual(still);
    // Reset starts the scene again but keeps the visitor's choice: paused stays paused (WCAG 2.2.2) …
    await page.locator('.vsim-reset').click();
    expect((await S(page)).motion).toMatchObject({ status: 'paused', t: 0 });
    // … and playing stays playing
    await btn.click();
    await expect.poll(async () => (await S(page)).motion.t, { timeout: 5000 }).toBeGreaterThan(0.6);
    await page.locator('.vsim-reset').click();
    const r = (await S(page)).motion;
    expect(r.status).toBe('playing');
    expect(r.t).toBeLessThan(0.5);
  });

  test('scrolled out of view, the scene clock stops; back in view, it goes on', async ({ page }) => {
    await open(page, 'lang=en&motion=1');
    await expect.poll(async () => (await S(page)).motion.t, { timeout: 5000 }).toBeGreaterThan(0.4);
    await page.evaluate(() => { document.body.style.paddingBottom = '4000px'; window.scrollTo(0, document.documentElement.scrollHeight); });
    await page.waitForTimeout(400); // the observer reports the picture out of view
    const t = (await S(page)).motion.t;
    await page.waitForTimeout(1200);
    expect((await S(page)).motion.t, 'no scene time passes off screen').toBe(t);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => (await S(page)).motion.t, { timeout: 5000 }).toBeGreaterThan(t);
  });

  test('turning on "reduce motion" while the page is open pauses the scene', async ({ page }) => {
    await open(page, 'lang=en&motion=1');
    await expect.poll(async () => (await S(page)).motion.status).toBe('playing');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect.poll(async () => (await S(page)).motion.status).toBe('paused');
    expect((await S(page)).reducedMotion).toBe(true);
  });

  test('destroy frees what the moving scene added (renderer memory back to zero, no live counters)', async ({ page }) => {
    await open(page, 'lang=en&lighting=night&motion=1');
    await expect.poll(async () => (await S(page)).motion.t, { timeout: 5000 }).toBeGreaterThan(0.3);
    const r = await page.evaluate(async () => {
      const renderer = window.__visionSim.renderer;
      // rebuild the scenes (other lightings) while the scene moves. The first round fills the shared texture cache (the
      // sky and screens of each lighting are kept for quick switching); a second identical round must not grow anything.
      const round = async () => {
        for (const l of ['day', 'dusk', 'night']) { window.__vsim.setLighting(l); await new Promise((res) => setTimeout(res, 250)); }
        window.__visionSim.renderNow();
        return { ...renderer.info.memory };
      };
      const before = await round();
      const again = await round();
      window.__vsim.destroy();
      return { before, again, after: { ...renderer.info.memory }, counters: { ...window.__visionSimCounters } };
    });
    expect(r.again, 'a second round of rebuilds: the same geometries and textures').toEqual(r.before);
    expect(r.after, 'everything the scene created is disposed').toEqual({ geometries: 0, textures: 0 });
    expect(r.counters).toMatchObject({ live: 0, renderers: 0, rafLoops: 0, listeners: 0, observers: 0, renderTargets: 0 });
  });

  test('?motion=1 plays from the start; the clock stops while the tab is hidden', async ({ page }) => {
    await open(page, 'lang=en&motion=1');
    await expect.poll(async () => (await S(page)).motion.t, { timeout: 5000 }).toBeGreaterThan(0.4);
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const t = (await S(page)).motion.t;
    await page.waitForTimeout(1200);
    expect((await S(page)).motion.t, 'no scene time passes while hidden').toBe(t);
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await expect.poll(async () => (await S(page)).motion.t).toBeGreaterThan(t);
    // returning never jumps the clock by the hidden time
    expect((await S(page)).motion.t - t).toBeLessThan(1.0);
  });

  test('reduced motion starts still even when motion is asked for; the visitor can still press Play', async ({ page }) => {
    await open(page, 'lang=en&reduced=1&motion=1');
    const s0 = await S(page);
    expect(s0.reducedMotion).toBe(true);
    expect(s0.motion.status).toBe('paused');
    await page.waitForTimeout(500);
    expect((await S(page)).motion.t).toBe(0);
    await page.locator('.vsim-motion').click();
    await expect.poll(async () => (await S(page)).motion.t, { timeout: 5000 }).toBeGreaterThan(0.2);
  });

  test('Compare is a primary control: one tap compares, More settings keeps the same switch, the divider is shared', async ({ page }) => {
    await open(page);
    const cmp = page.locator('.vsim-bench-actions .vsim-compare');
    await expect(cmp).toHaveText('Compare');
    await expect(cmp).toHaveAttribute('aria-pressed', 'false');
    await cmp.click();
    expect((await S(page)).compare).toBe(true);
    await expect(cmp).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.vsim-divider')).toBeVisible();
    await expect(page.locator('.vsim-tag-b')).toBeVisible();
    // lens B is chosen in More settings, whose switch follows the button
    await page.locator('.vsim-more').click();
    await expect(page.locator('[data-ref="compare"]')).toBeChecked();
    await page.getByRole('group', { name: 'Compare with', exact: true }).getByText('EDOF', { exact: true }).click();
    expect((await S(page)).lensB).toBe('edof');
    expect(await page.evaluate(() => document.querySelectorAll('canvas').length), 'one picture, one WebGL context').toBe(1);
    await cmp.click();
    expect((await S(page)).compare).toBe(false);
    await expect(page.locator('[data-ref="compare"]')).not.toBeChecked();
    await expect(page.locator('.vsim-divider')).toBeHidden();
  });

  test('guided tour: each step heads the caption with one short line (near to far)', async ({ page }) => {
    await open(page);
    await page.locator('.vsim-tour').click();
    await expect(page.locator('.vsim-caption-guide')).toHaveText('Step 1 of 4 · Reading the phone in your hand');
    await page.evaluate(() => window.__vsim.tour('skip'));
    await expect(page.locator('.vsim-caption-guide')).toHaveText('Step 2 of 4 · A phone or tablet a little further away');
    await page.evaluate(() => { window.__vsim.tour('skip'); window.__vsim.tour('skip'); });
    await expect(page.locator('.vsim-caption-guide')).toHaveText('Step 4 of 4 · The road sign far away');
    await page.evaluate(() => window.__vsim.tour('skip'));
    await expect(page.locator('.vsim-caption-guide')).toHaveCount(0);
  });

  test('enlarged view: focus stays inside, Escape closes it and the page returns to where it was', async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.scrollTo(0, 120));
    const y0 = await page.evaluate(() => window.scrollY);
    await page.locator('.vsim-expand').click();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement.closest('.vsim-stage')), `Tab ${i + 1} stays in the enlarged view`).toBe(true);
    }
    // Shift+Tab from the first control wraps to the last one, still inside
    const first = await page.evaluate(() => {
      const items = [...document.querySelector('.vsim-stage').querySelectorAll('button, [tabindex="0"]')].filter((el) => !el.hidden && el.offsetParent !== null);
      items[0].focus();
      return items.length;
    });
    expect(first).toBeGreaterThan(1);
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => {
      const items = [...document.querySelector('.vsim-stage').querySelectorAll('button, [tabindex="0"]')].filter((el) => !el.hidden && el.offsetParent !== null);
      return document.activeElement === items[items.length - 1];
    }), 'Shift+Tab wraps to the last control').toBe(true);
    // Safari on a Mac leaves buttons out of its own Tab order, so the view must move focus itself on every Tab, not only at the ends
    expect(await page.evaluate(() => {
      const items = [...document.querySelector('.vsim-stage').querySelectorAll('button, [tabindex="0"]')].filter((el) => !el.hidden && el.offsetParent !== null);
      const press = (shiftKey) => { const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }); document.activeElement.dispatchEvent(e); return [e.defaultPrevented, items.indexOf(document.activeElement)]; };
      items[0].focus();
      return [press(false), press(true)];
    }), 'Tab and Shift+Tab between two controls').toEqual([[true, 1], [true, 0]]);
    // a click on the picture leaves focus on the page: Tab still goes into the view, and Escape below still closes it
    const pic = await page.locator('.vsim-stage canvas').boundingBox();
    const click = () => page.mouse.click(pic.x + pic.width / 2, pic.y + pic.height * 0.3);
    await click();
    expect(await page.evaluate(() => !!document.activeElement.closest('.vsim-stage'))).toBe(false);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('.vsim-stage')), 'Tab after a click on the picture').toBe(true);
    await click();
    await page.keyboard.press('Escape');
    await expect(page.locator('.vsim')).not.toHaveClass(/vsim--expanded/);
    await expect(page.locator('.vsim-expand'), 'focus goes back to Enlarge').toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y0);
  });
});

test.describe('Arabic', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test('motion, compare and guided strings are translated', async ({ page }) => {
    await open(page, 'lang=ar');
    await expect(page.locator('.vsim-motion')).toHaveAttribute('aria-label', 'تشغيل حركة المشهد');
    await expect(page.locator('.vsim-bench-actions .vsim-compare')).toHaveText('مقارنة');
    await page.locator('.vsim-tour').click();
    await expect(page.locator('.vsim-caption-guide')).toHaveText('الخطوة ١ من ٤ · قراءة الهاتف في اليد');
  });
});

// ---------- mobile: picture and primary controls together ----------
for (const [w, h] of [[360, 640], [320, 640]]) {
  test.describe(`public page ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    test('the picture and the primary controls (lens, distance, lighting, compare, reset) are on screen together', async ({ page }) => {
      const errors = watchConsole(page);
      await page.goto('/en/lens-lab/');
      await page.locator('main h1').waitFor();
      await page.locator(H).scrollIntoViewIfNeeded();
      await page.waitForFunction((host) => document.querySelector(`${host} canvas`) && !document.querySelector(`${host} .vsim-loading:not([hidden])`), H, { timeout: 45_000 });
      await page.waitForFunction(() => { const l = document.querySelector('.vsim-launch'); return l.classList.contains('visible') && !l.getAnimations().length; }, null, { timeout: 10_000 });
      await page.evaluate((host) => { const b = document.querySelector(`${host} .vsim-bench`); window.scrollTo(0, b.getBoundingClientRect().top + window.scrollY - document.getElementById('site-header').offsetHeight); }, H);
      await page.waitForTimeout(400);
      const r = await page.evaluate((host) => {
        const q = (s) => document.querySelector(`${host} ${s}`);
        const bar = document.querySelector('.booking-bar');
        const barTop = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : innerHeight;
        const header = document.getElementById('site-header').getBoundingClientRect().bottom;
        const vis = (e) => { const b = e.getBoundingClientRect(); return b.height > 0 && b.top >= header - 1 && b.bottom <= barTop + 1; };
        return {
          picture: vis(q('.vsim-viewport')), pictureH: q('.vsim-viewport').getBoundingClientRect().height,
          lens: vis(q('.vsim-field-lens')), distance: vis(q('.vsim-field-presets')), light: vis(q('.vsim-field-light')),
          compare: vis(q('.vsim-compare')), reset: vis(q('.vsim-reset')), motion: vis(q('.vsim-motion')),
          sw: document.documentElement.scrollWidth,
        };
      }, H);
      expect(r, 'all on screen between the header and the booking bar').toMatchObject({ picture: true, lens: true, distance: true, light: true, compare: true, reset: true, motion: true });
      expect(r.pictureH, 'a picture worth looking at').toBeGreaterThanOrEqual(150);
      expect(r.sw).toBeLessThanOrEqual(w);
      // every primary control is a 44 px target
      const small = await page.evaluate((host) => [...document.querySelectorAll(`${host} .vsim-bench .vsim-seg-btn, ${host} .vsim-action, ${host} .vsim-motion, ${host} .vsim-expand, ${host} .vsim-tour`)]
        .filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((b) => b.width < 43.5 || b.height < 43.5).length, H);
      expect(small).toBe(0);
      expect(errors).toEqual([]);
    });
  });
}
