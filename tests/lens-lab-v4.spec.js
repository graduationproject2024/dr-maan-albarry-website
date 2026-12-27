// Lens Lab V4 (2026-12-17): every focusing design in the lens row, the Toric switch beside them, the cataract view as a
// separate "Before surgery" control, one state object for the picture's controls, and a workbench whose badges and
// buttons never overflow, overlap or shrink below 44 px — Arabic and English, light and dark, portrait and landscape,
// normal and 150 % text. Model values are untouched (vision-optics.spec.js); this file holds the interface.
import { test, expect } from '@playwright/test';
import { STRINGS } from '../src/vision-sim/i18n.js';

const HARNESS = 'vision-sim-preview.html';
const H = '#simulator-host';
const DESIGNS = ['monofocal', 'enhanced', 'edof', 'multifocal', 'trifocal'];
const TORIC_ID = { monofocal: 'toric', enhanced: 'enhanced-toric', edof: 'edof-toric', trifocal: 'trifocal-toric' };

function watchConsole(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}
let errors;
test.beforeEach(({ page }) => { errors = watchConsole(page); });
test.afterEach(() => { expect(errors, 'console errors').toEqual([]); });

async function openHarness(page, query = 'lang=en') {
  await page.goto(`${HARNESS}?${query}`);
  await page.waitForFunction(() => window.__vsim && window.__vsim.getState().state === 'ready', null, { timeout: 30_000 });
}
const S = (page) => page.evaluate(() => window.__vsim.getState());
const design = (page, v) => page.locator(`.vsim-field-lens label[for$="-lensA-${v}"]`);
const toric = (page) => page.locator('.vsim-field-lens [data-ref="toric"]');
const before = (page) => page.locator('.vsim-bench-actions [data-ref="before"]');

for (const lang of ['en', 'ar']) {
  const s = STRINGS[lang];
  test.describe(`lens row (${lang})`, () => {
    test.use({ viewport: { width: 1280, height: 900 } });

    test('all five focusing designs are radios in the one primary lens group, visible without More settings', async ({ page }) => {
      await openHarness(page, `lang=${lang}`);
      await expect(page.locator('.vsim-adv')).toBeHidden();
      const group = page.getByRole('group', { name: s.lens, exact: true });
      const radios = group.getByRole('radio');
      await expect(radios).toHaveCount(5);
      expect(await radios.evaluateAll((els) => els.map((e) => e.value))).toEqual(DESIGNS);
      expect(await radios.evaluateAll((els) => new Set(els.map((e) => e.name)).size)).toBe(1);
      for (const d of DESIGNS) await expect(design(page, d)).toBeVisible();
      await expect(group.getByRole('radio', { name: s.lenses.multifocal.short })).toBeVisible();
      // no lens choice is left in More settings, and the cataract view is not a lens
      await expect(page.locator('.vsim-adv input[data-group="lensA"]')).toHaveCount(0);
      await expect(page.locator('input[data-group="lensA"][value="cataract"]')).toHaveCount(0);
      // every design is reachable from the row itself and changes the model's lens
      for (const d of DESIGNS) {
        await design(page, d).click();
        expect((await S(page)).lens).toBe(d);
        await expect(page.locator(`input[data-group="lensA"][value="${d}"]`)).toBeChecked();
      }
      // initial comparison proposal: monofocal against trifocal
      await page.locator('.vsim-reset').click();
      expect(await S(page)).toMatchObject({ lens: 'monofocal', lensB: 'trifocal', compare: false });
    });

    test('Toric switch: in the lens row, on for the four bases, unavailable with its reason beside the multifocal, kept across designs', async ({ page }) => {
      await openHarness(page, `lang=${lang}`);
      const sw = page.getByRole('switch', { name: s.toricSwitch });
      await expect(sw).toHaveCount(1);
      await expect(page.locator('.vsim-adv')).toBeHidden();
      await expect(page.locator('.vsim-field-lens .vsim-toric')).toBeVisible();
      // each base with the switch on gives its toric id (the monofocal one is the model's 'toric')
      for (const base of Object.keys(TORIC_ID)) {
        await design(page, base).click();
        await expect(sw).not.toHaveAttribute('aria-disabled', 'true');
        if (!(await S(page)).toric) await page.locator('.vsim-field-lens .vsim-toric').click();
        const st = await S(page);
        expect(st).toMatchObject({ lens: TORIC_ID[base], design: base, toric: true, toricAvailable: true });
        await expect(sw).toBeChecked();
        await expect(page.locator('.vsim-tag-a')).toHaveText(s.lenses[TORIC_ID[base]].short);
      }
      // the multifocal has no toric version in the model: the switch stays in place, unavailable, and says why
      await design(page, 'multifocal').click();
      const m = await S(page);
      expect(m).toMatchObject({ lens: 'multifocal', toric: false, toricAvailable: false });
      expect(m.controls.toricWanted, 'the wish is kept').toBe(true);
      await expect(sw).toBeVisible();
      await expect(sw).toHaveAttribute('aria-disabled', 'true');
      await expect(sw).not.toBeChecked();
      await expect(sw).toHaveAccessibleDescription(s.toricWhy.multifocal);
      await expect(page.locator('.vsim-field-lens .vsim-toric')).toContainText(s.toricOff.multifocal);
      const rx = m.refraction;
      await page.locator('.vsim-field-lens .vsim-toric').click({ force: true }); // a real press on the unavailable switch
      expect(await S(page), 'pressing it changes nothing').toMatchObject({ lens: 'multifocal', refraction: rx });
      await sw.focus(); // still reachable from the keyboard, so the reason can be heard
      await page.keyboard.press('Space');
      expect((await S(page)).lens).toBe('multifocal');
      // back to a design with a toric version: the switch is on again
      await design(page, 'trifocal').click();
      expect((await S(page)).lens).toBe('trifocal-toric');
      await expect(sw).toBeChecked();
      await expect(page.locator('.vsim-toric-note')).toBeVisible();
      // off, then another design: stays off
      await page.locator('.vsim-field-lens .vsim-toric').click();
      expect((await S(page)).lens).toBe('trifocal');
      await design(page, 'edof').click();
      expect((await S(page)).lens).toBe('edof');
      await expect(page.locator('.vsim-toric-note')).toBeHidden();
    });

    test('Before surgery (cataract) is a separate, labelled control: not a lens, and back to the lens after', async ({ page }) => {
      await openHarness(page, `lang=${lang}`);
      const btn = page.getByRole('button', { name: s.before.name });
      await expect(btn).toBeVisible();
      await expect(btn).toHaveAttribute('aria-pressed', 'false');
      expect(await btn.evaluate((b) => !!b.closest('.vsim-field-lens')), 'not inside the lens group').toBe(false);
      await design(page, 'edof').click();
      await page.locator('.vsim-field-lens .vsim-toric').click();
      expect((await S(page)).lens).toBe('edof-toric');
      await btn.click();
      let st = await S(page);
      expect(st).toMatchObject({ lens: 'cataract', beforeSurgery: true, design: null, toricAvailable: false });
      expect(st.controls.beforeSurgery).toBe(true);
      await expect(btn).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('input[data-group="lensA"]:checked'), 'no design is shown as chosen').toHaveCount(0);
      await expect(page.locator('.vsim-tag-a')).toHaveText(s.before.short);
      await expect(page.getByRole('switch', { name: s.toricSwitch })).toHaveAccessibleDescription(s.toricWhy.cataract);
      await expect(page.locator('.vsim-seeing')).toContainText(s.catSeeing);
      await expect(page.locator('.vsim-disclaimer')).toHaveText(s.disclaimer);
      // pressed again: the lens that was shown, toric included
      await btn.click();
      st = await S(page);
      expect(st).toMatchObject({ lens: 'edof-toric', beforeSurgery: false });
      await expect(page.locator('input[data-group="lensA"][value="edof"]')).toBeChecked();
      // a design chosen while the before-surgery view is shown leaves it
      await btn.click();
      await design(page, 'multifocal').click();
      expect(await S(page)).toMatchObject({ lens: 'multifocal', beforeSurgery: false });
      await expect(btn).toHaveAttribute('aria-pressed', 'false');
      // before and after side by side: the comparison names the before-surgery side as such
      await design(page, 'monofocal').click();
      await btn.click();
      await page.locator('.vsim-bench-actions .vsim-compare').click();
      await expect(page.locator('.vsim-tag-a')).toHaveText(s.before.short);
      await expect(page.locator('.vsim-tag-b')).toHaveText(s.lenses.trifocal.short);
      // the comparison side (More settings) offers the eye before surgery under the same name, after every lens
      await page.locator('.vsim-more').click();
      const b = page.getByRole('group', { name: s.compareWith, exact: true }).getByRole('radio');
      const values = await b.evaluateAll((els) => els.map((e) => e.value));
      expect(values).toEqual([...DESIGNS, 'toric', 'enhanced-toric', 'edof-toric', 'trifocal-toric', 'cataract']);
      await expect(page.locator('label[for$="-lensB-cataract"]')).toContainText(s.before.short);
    });
  });
}

test.describe('one state object for the picture controls', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('compare, more, enlarge, tour and motion: the state and the buttons agree; pause is immediate; Reset', async ({ page }) => {
    await openHarness(page, 'lang=en');
    let c = (await S(page)).controls;
    expect(c).toEqual({ motion: 'paused', tour: 'idle', compare: false, beforeSurgery: false, toric: false, toricWanted: false, expanded: false, more: false });
    await page.locator('.vsim-bench-actions .vsim-compare').click();
    expect((await S(page)).controls.compare).toBe(true);
    await expect(page.locator('.vsim-compare')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.vsim-more').click();
    expect((await S(page)).controls.more).toBe(true);
    await expect(page.locator('.vsim-more')).toHaveAttribute('aria-expanded', 'true');
    await page.locator('.vsim-more').click();
    expect((await S(page)).controls.more).toBe(false);
    await expect(page.locator('.vsim-more')).toHaveAttribute('aria-expanded', 'false');
    await page.locator('.vsim-bench-actions .vsim-compare').click();
    await page.locator('.vsim-expand').click();
    expect((await S(page)).controls.expanded).toBe(true);
    await expect(page.locator('.vsim-expand')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await S(page)).controls.expanded).toBe(false);
    await expect(page.locator('.vsim-expand')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('.vsim-tour').click();
    expect((await S(page)).controls.tour).toBe('playing');
    await expect(page.locator('.vsim-tour')).toHaveAttribute('data-status', 'playing');
    await page.locator('.vsim-tour').click();
    expect((await S(page)).controls.tour).toBe('paused');
    await expect(page.locator('.vsim-tour')).toHaveAttribute('aria-label', STRINGS.en.tour.paused);
    // motion: play, then pause — the clock stops at once
    await page.locator('.vsim-motion').click();
    expect((await S(page)).controls.motion).toBe('playing');
    await expect(page.locator('.vsim-motion')).toHaveAttribute('data-status', 'playing');
    await expect.poll(async () => (await S(page)).motion.t, { timeout: 5000 }).toBeGreaterThan(0.3);
    const t = await page.evaluate(() => { document.querySelector('.vsim-motion').click(); return window.__vsim.getState().motion; });
    expect(t.status, 'paused in the same task as the press').toBe('paused');
    await page.waitForTimeout(500);
    expect((await S(page)).motion.t, 'not one more frame of motion').toBe(t.t);
    await expect(page.locator('.vsim-motion')).toHaveAttribute('aria-label', STRINGS.en.motion.play);
    // Reset: monofocal, toric off, no comparison, lens B trifocal, the before-surgery view closed
    // (clicked in the page: after the enlarged view the harness page may sit under its stuck picture)
    const click = (sel) => page.evaluate((q) => document.querySelector(q).click(), sel);
    await click('.vsim-field-lens label[for$="-lensA-trifocal"]');
    await click('.vsim-field-lens [data-ref="toric"]');
    expect((await S(page)).lens).toBe('trifocal-toric');
    await page.evaluate(() => window.__vsim.setCompare(true, 'edof'));
    await click('.vsim-bench-actions [data-ref="before"]');
    expect((await S(page)).beforeSurgery).toBe(true);
    await click('.vsim-reset');
    const r = await S(page);
    expect(r).toMatchObject({ lens: 'monofocal', lensB: 'trifocal', compare: false, toric: false, beforeSurgery: false });
    expect(r.controls).toMatchObject({ compare: false, beforeSurgery: false, toric: false, toricWanted: false, tour: 'idle', motion: 'paused' });
    await expect(page.getByRole('switch', { name: STRINGS.en.toricSwitch })).not.toBeChecked();
    await expect(before(page)).toHaveAttribute('aria-pressed', 'false');
    // after a Reset the Toric switch stays off on the next design
    await click('.vsim-field-lens label[for$="-lensA-edof"]');
    expect((await S(page)).lens).toBe('edof');
  });
});

test.describe('reduced motion', () => {
  test.use({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  test('no autoplay even when motion is asked for; pause is immediate', async ({ page }) => {
    await openHarness(page, 'lang=en&motion=1');
    const s0 = await S(page);
    expect(s0.reducedMotion).toBe(true);
    expect(s0.controls.motion).toBe('paused');
    await page.waitForTimeout(600);
    expect((await S(page)).motion.t, 'no autoplay').toBe(0);
    await page.locator('.vsim-motion').click();
    await expect.poll(async () => (await S(page)).motion.t, { timeout: 5000 }).toBeGreaterThan(0.2);
    const t = await page.evaluate(() => { document.querySelector('.vsim-motion').click(); return window.__vsim.getState().motion; });
    expect(t.status).toBe('paused');
    await page.waitForTimeout(500);
    expect((await S(page)).motion.t).toBe(t.t);
  });
});

// ---------- public page: no overflow, no overlap, 44 px, at every size ----------
const pageFont = (page, pct) => page.addInitScript((t) => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = `html{font-size:${t}%}`; document.head.appendChild(st); }); }, pct);
async function openPublic(page, lang, theme) {
  await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
  await page.goto(`${lang === 'en' ? '/en' : ''}/lens-lab/`);
  await page.locator('main h1').waitFor();
  await page.locator(H).scrollIntoViewIfNeeded();
  await page.waitForFunction((host) => document.querySelector(`${host} canvas`) && !document.querySelector(`${host} .vsim-loading:not([hidden])`), H, { timeout: 45_000 });
  await page.evaluate((host) => {
    const b = document.querySelector(`${host} .vsim-bench`);
    window.scrollTo(0, b.getBoundingClientRect().top + window.scrollY - document.getElementById('site-header').offsetHeight);
  }, H);
  await page.waitForTimeout(350);
}
/** Clicks without scrolling (state only; the geometry is measured afterwards). */
const press = (page, sel) => page.evaluate((q) => document.querySelector(q).click(), `${H} ${sel}`);
/** Everything that can overflow or collide in the workbench, measured in one frame. */
const audit = (page) => page.evaluate((host) => {
  const q = (s) => document.querySelector(`${host} ${s}`);
  const shown = (e) => e && !e.hidden && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const rect = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
  const name = (e) => `${(e.className.baseVal ?? e.className).toString().split(' ').slice(0, 2).join('.')}:${e.textContent.trim().slice(0, 18)}`;
  const overlap = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const vp = rect(q('.vsim-viewport'));
  const problems = [];
  // the picture's overlays: badges, caption and buttons stay inside the picture and apart from each other
  const overlays = ['.vsim-tag-a', '.vsim-tag-b', '.vsim-caption', '.vsim-tour', '.vsim-motion', '.vsim-expand', '.vsim-whole'].map(q).filter(shown);
  for (const e of overlays) {
    const b = rect(e);
    if (b.l < vp.l - 0.5 || b.r > vp.r + 0.5 || b.t < vp.t - 0.5 || b.b > vp.b + 0.5) problems.push(`outside the picture: ${name(e)}`);
  }
  for (let i = 0; i < overlays.length; i++) for (let j = i + 1; j < overlays.length; j++) {
    if (overlap(rect(overlays[i]), rect(overlays[j])) > 1) problems.push(`overlap: ${name(overlays[i])} / ${name(overlays[j])}`);
  }
  // badges show their whole text: nothing cut off
  for (const e of ['.vsim-tag-a', '.vsim-tag-b'].map(q).filter(shown)) {
    if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) problems.push(`clipped badge: ${name(e)}`);
  }
  // the controls: inside the screen, apart from each other, labels not cut off, at least 44 x 44 px
  const controls = [...document.querySelectorAll(`${host} .vsim-bench .vsim-seg-btn, ${host} .vsim-bench-actions .vsim-action, ${host} .vsim-tour, ${host} .vsim-motion, ${host} .vsim-expand, ${host} .vsim-whole`)].filter(shown);
  for (const e of controls) {
    const b = rect(e);
    if (b.w < 44 - 0.5 || b.h < 44 - 0.5) problems.push(`under 44 px: ${name(e)} ${Math.round(b.w)}x${Math.round(b.h)}`);
    if (b.l < -0.5 || b.r > innerWidth + 0.5) problems.push(`off screen: ${name(e)}`);
    if (e.scrollWidth > e.clientWidth + 1) problems.push(`clipped label: ${name(e)}`);
    for (const t of e.querySelectorAll('span')) {
      if (!shown(t)) continue;
      const tb = t.getBoundingClientRect();
      if (tb.width <= 1) continue; // a visually hidden full name (the accessible name of a shortened label)
      if (tb.right > b.r + 1 || tb.left < b.l - 1) problems.push(`text outside its button: ${name(e)}`);
    }
  }
  const flat = controls.filter((e) => !e.closest('.vsim-viewport'));
  for (let i = 0; i < flat.length; i++) for (let j = i + 1; j < flat.length; j++) {
    if (overlap(rect(flat[i]), rect(flat[j])) > 1) problems.push(`overlap: ${name(flat[i])} / ${name(flat[j])}`);
  }
  if (document.documentElement.scrollWidth > innerWidth) problems.push(`sideways scroll ${document.documentElement.scrollWidth - innerWidth}px`);
  return problems;
}, H);

const SIZES = [[320, 640], [360, 800], [390, 844], [768, 1024], [1366, 768], [667, 375], [568, 320]];
for (const [w, h] of SIZES) {
  for (const lang of ['ar', 'en']) {
    for (const pct of [100, 150]) {
      const theme = (w + (lang === 'ar' ? 1 : 0) + pct) % 2 ? 'dark' : 'light';
      test.describe(`workbench ${w}x${h} ${lang} ${theme} ${pct}% text`, () => {
        const mobile = w < 1024;
        test.use({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
        test('badges and buttons never overflow, overlap or shrink below 44 px', async ({ page }) => {
          test.setTimeout(90_000);
          if (pct !== 100) await pageFont(page, pct);
          await openPublic(page, lang, theme);
          await expect(page.locator(`${H} .vsim`)).toHaveAttribute('data-theme', theme);
          // the five designs and the Toric switch are on the page without opening More settings
          await expect(page.locator(`${H} .vsim-adv`)).toBeHidden();
          expect(await page.locator(`${H} .vsim-field-lens input[data-group="lensA"]`).evaluateAll((els) => els.map((e) => e.value))).toEqual(DESIGNS);
          const states = [
            ['default', []],
            ['long names compared: enhanced toric against trifocal', ['label[for$="-lensA-enhanced"]', '.vsim-field-lens [data-ref="toric"]', '.vsim-bench-actions .vsim-compare']],
            ['before surgery against trifocal', ['.vsim-bench-actions [data-ref="before"]']],
            ['multifocal (Toric unavailable), one lens', ['.vsim-bench-actions .vsim-compare', 'label[for$="-lensA-multifocal"]']],
            ['closer view of the phone', ['label[for$="-preset-near"]']],
          ];
          for (const [label, clicks] of states) {
            for (const c of clicks) await press(page, c);
            await page.waitForTimeout(450);
            expect(await audit(page), `${label}`).toEqual([]);
          }
        });
      });
    }
  }
}

// ---------- "Whole scene" beside the scene-motion button, through the whole guided tour ----------
// The audit above reads the near view only. In the other steps of the tour "Whole scene" lay on top of the pause button
// (2026-12-26): the free place beside it was worked out but never applied. Every frame is read here: the buttons never
// touch, not even for one frame (L-3, 2026-12-27: they used to pass each other while they eased to a new place), and the
// white frame sits on its object in every step of a glide instead of easing after it.
for (const [w, h, lang] of [[320, 640, 'en'], [390, 844, 'en'], [768, 1024, 'ar'], [844, 390, 'en'], [1366, 768, 'ar'], [1920, 1080, 'en']]) {
  test.describe(`tour buttons ${w}x${h} ${lang}`, () => {
    const mobile = w < 1024;
    test.use({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
    test('"Whole scene" is never on the pause, tour or enlarge button, and the frame keeps to its object, from the first step of the tour to the last', async ({ page }) => {
      test.setTimeout(90_000);
      await openPublic(page, lang, 'light');
      const seen = await page.evaluate((host) => new Promise((done) => {
        const q = (sel) => document.querySelector(`${host} ${sel}`);
        const run = {}, longest = {}, guides = new Set();
        let shown = 0, trail = 0, glides = 0, last = performance.now();
        q('.vsim-tour').click();
        const frame = (now) => {
          const gap = now - last, dt = Math.min(gap, 50); last = now; // one slow frame is not a long overlap
          const target = q('.vsim-target'), view = q('.vsim-viewport');
          if (target.classList.contains('is-following') && !target.hidden) {
            glides++;
            const t = target.getBoundingClientRect(), v = view.getBoundingClientRect();
            trail = Math.max(trail, Math.abs(t.left - v.left - view.clientLeft - (parseFloat(target.style.left) / 100) * view.clientWidth), Math.abs(t.top - v.top - view.clientTop - (parseFloat(target.style.top) / 100) * view.clientHeight));
          }
          const whole = q('.vsim-whole');
          if (whole && !whole.hidden) {
            shown += gap;
            guides.add(q('.vsim-caption').textContent);
            const a = whole.getBoundingClientRect();
            for (const sel of ['.vsim-motion', '.vsim-tour', '.vsim-expand']) {
              const b = q(sel).getBoundingClientRect();
              const over = Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
              run[sel] = over ? (run[sel] || 0) + dt : 0;
              longest[sel] = Math.max(longest[sel] || 0, run[sel]);
            }
          }
          if (q('.vsim-tour').dataset.status === 'done') done({ shown, trail, glides, steps: guides.size, longest }); else requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      }), H);
      expect(seen.steps, 'the steps of the tour that were read').toBeGreaterThanOrEqual(3);
      expect(seen.shown, 'ms with "Whole scene" on screen').toBeGreaterThan(8000);
      for (const [sel, ms] of Object.entries(seen.longest)) expect(ms, `ms on top of ${sel}`).toBe(0);
      expect(seen.glides, 'frames read during a glide').toBeGreaterThan(20);
      expect(seen.trail, 'px between the frame and its place').toBeLessThanOrEqual(1.5);
    });
  });
}

// ---------- phones: the page scrolls over the picture; only the divider takes a drag ----------
test.describe('touch: page scroll and the comparison divider', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  test('a vertical swipe on the picture scrolls the page; a drag on the divider moves the divider', async ({ page }) => {
    await openPublic(page, 'en', 'light');
    await press(page, '.vsim-bench-actions .vsim-compare');
    await page.waitForTimeout(250);
    const css = await page.evaluate((host) => ({
      viewport: getComputedStyle(document.querySelector(`${host} .vsim-viewport`)).touchAction,
      divider: getComputedStyle(document.querySelector(`${host} .vsim-divider`)).touchAction,
    }), H);
    expect(css).toEqual({ viewport: 'pan-y', divider: 'none' });
    const vp = await page.locator(`${H} .vsim-viewport`).boundingBox();
    const cdp = await page.context().newCDPSession(page);
    // a swipe up over the picture, a quarter of the way in (away from the divider): the page scrolls
    const y0 = await page.evaluate(() => scrollY);
    const swipe = async (x, y, dx, dy) => { // a real touch: start, ten moves a frame apart, end
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 10, y: y + (dy * i) / 10 }] }); await page.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await swipe(Math.round(vp.x + vp.width * 0.25), Math.round(vp.y + vp.height * 0.7), 0, -160);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y0 + 60);
    // back, then a sideways drag that starts on the divider knob moves it
    await page.evaluate((y) => scrollTo(0, y), y0);
    await page.waitForTimeout(200);
    const knob = await page.locator(`${H} .vsim-divider`).boundingBox();
    const now0 = Number(await page.locator(`${H} .vsim-divider`).getAttribute('aria-valuenow'));
    const sx = Math.round(knob.x + knob.width / 2), sy = Math.round(knob.y + knob.height / 2);
    await swipe(sx, sy, -100, 0);
    await expect.poll(async () => Number(await page.locator(`${H} .vsim-divider`).getAttribute('aria-valuenow'))).toBeLessThan(now0 - 15);
    expect(Math.abs((await page.evaluate(() => scrollY)) - y0), 'the drag on the divider did not scroll the page').toBeLessThanOrEqual(1);
  });
});

test.describe('choices made while the 3D view is still being built', () => {
  // Found by the release GPU run (2026-12-21): on a slow device the page listened for changes only once the 3D view
  // was ready, so a lens chosen while it loaded reached the address (and storage) seconds later, and never if the
  // build ended in the static fallback. The picture code is held back here to make "slow" deterministic.
  const hold = (page, ms, { abort = false } = {}) => page.route(/\/assets\/(pipeline|scenes)-[\w-]+\.js$/, async (route) => {
    await new Promise((r) => setTimeout(r, ms));
    try { if (abort) await route.abort(); else await route.continue(); } catch { /* the test may have ended */ }
  });
  const lensParam = (page) => page.evaluate(() => new URL(location.href).searchParams.get('lens'));
  for (const [name, abort] of [['the 3D view then loads', false], ['the build then fails to the static view', true]]) {
    test(`a lens chosen during loading is in the address at once and stays (${name})`, async ({ page }) => {
      await page.setViewportSize({ width: 1366, height: 900 });
      await hold(page, 6000, { abort });
      await page.goto('/en/lens-lab/');
      await page.locator('#simulator').scrollIntoViewIfNeeded();
      await expect(page.locator('.vsim-field-lens input[data-group="lensA"]')).toHaveCount(5, { timeout: 30_000 });
      await expect(page.locator('.vsim [data-ref="loading"]')).toBeVisible(); // still being built
      await page.locator('.vsim-field-lens label[for$="lensA-edof"]').click();
      await page.locator('.vsim-field-lens .vsim-toric').click();
      await expect.poll(() => lensParam(page), { timeout: 2000 }).toBe('edof-toric');
      await expect(page.locator('.vsim [data-ref="loading"]')).toBeVisible(); // the address did not wait for the build
      if (abort) await expect(page.locator('.vsim--fallback')).toHaveCount(1, { timeout: 30_000 });
      else {
        await expect(page.locator('.vsim [data-ref="loading"]')).toBeHidden({ timeout: 30_000 });
        await expect(page.locator('.vsim--fallback')).toHaveCount(0); // really loaded, not the static view
        await expect(page.locator('.vsim canvas')).toHaveCount(1);
      }
      await page.waitForTimeout(300); // anything the page still does after "ready" has run
      expect(await lensParam(page)).toBe('edof-toric');
      await page.unrouteAll({ behavior: 'ignoreErrors' });
    });
  }
  test('a lens chosen after a Reset during loading survives the end of loading (address and storage)', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await hold(page, 6000);
    await page.goto('/en/lens-lab/');
    await page.locator('#simulator').scrollIntoViewIfNeeded();
    await expect(page.locator('.vsim-field-lens input[data-group="lensA"]')).toHaveCount(5, { timeout: 30_000 });
    await page.locator('.vsim-field-lens label[for$="lensA-edof"]').click();
    await expect.poll(() => lensParam(page), { timeout: 2000 }).toBe('edof');
    await page.locator('.vsim [data-ref="reset"]').click();
    await expect.poll(() => lensParam(page), { timeout: 2000 }).toBeNull();
    await page.locator('.vsim-field-lens label[for$="lensA-trifocal"]').click();
    await expect.poll(() => lensParam(page), { timeout: 2000 }).toBe('trifocal');
    await expect(page.locator('.vsim [data-ref="loading"]')).toBeVisible(); // all of it while still loading
    await expect(page.locator('.vsim [data-ref="loading"]')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.vsim--fallback')).toHaveCount(0);
    await page.waitForTimeout(300); // anything the page still does after "ready" has run
    expect(await lensParam(page)).toBe('trifocal');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lens-lab-choice') || '{}').lens)).toBe('trifocal');
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
  // Review of a3d3042 (2026-12-26): replaying the changes after "ready" deleted a choice that was already stored.
  const loadingLab = async (page) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await hold(page, 6000);
    await page.goto('/en/lens-lab/');
    await page.locator('#simulator').scrollIntoViewIfNeeded();
    await expect(page.locator('.vsim-field-lens input[data-group="lensA"]')).toHaveCount(5, { timeout: 30_000 });
  };
  const loaded = async (page) => {
    await expect(page.locator('.vsim [data-ref="loading"]')).toBeVisible(); // everything before this was during loading
    await expect(page.locator('.vsim [data-ref="loading"]')).toBeHidden({ timeout: 30_000 });
    await expect(page.locator('.vsim--fallback')).toHaveCount(0);
    await page.waitForTimeout(300);
  };
  const storedLens = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('lens-lab-choice') || '{}').lens);
  test('Reset, a lens, then Before surgery during loading: the lens stays stored for the next visit', async ({ page }) => {
    await loadingLab(page);
    await page.locator('.vsim [data-ref="reset"]').click();
    await page.locator('.vsim-field-lens label[for$="lensA-edof"]').click();
    await expect.poll(() => storedLens(page), { timeout: 2000 }).toBe('edof');
    await page.getByRole('button', { name: 'Before surgery (cataract)' }).click();
    await expect.poll(() => lensParam(page), { timeout: 2000 }).toBe('cataract');
    await loaded(page);
    expect(await storedLens(page)).toBe('edof');
    expect(await lensParam(page)).toBe('cataract');
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
  test('opening More settings during loading is not a choice: a stored lens stays out of the address', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lens-lab-choice', JSON.stringify({ lens: 'edof' })));
    await loadingLab(page);
    await expect(page.locator('.vsim-field-lens input[value="edof"]')).toBeChecked(); // the stored lens is shown
    const more = page.locator('.vsim [data-ref="more"]');
    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await loaded(page);
    expect(new URL(page.url()).search).toBe('');
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
  test('a lens chosen during loading is still in the address after a language switch during loading', async ({ page }) => {
    await loadingLab(page);
    await page.locator('.vsim-field-lens label[for$="lensA-edof"]').click();
    await expect.poll(() => lensParam(page), { timeout: 2000 }).toBe('edof');
    await page.locator('#site-header .lang-switch').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await loaded(page);
    expect(new URL(page.url()).pathname).not.toContain('/en/');
    expect(await lensParam(page)).toBe('edof');
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });
});
