// Vision simulator (src/vision-sim) — runs against the isolated harness /vision-sim-preview.html, which
// mounts the lazy module with { debug: true } (exposes window.__visionSim and window.__visionSimCounters).
import { test, expect } from '@playwright/test';

const PAGE = 'vision-sim-preview.html';
const DISCLAIMER_EN = 'Educational illustration — not a prediction of your vision; your surgeon will advise.';

function watchConsole(page) {
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}
async function open(page, query = 'lang=en') {
  await page.goto(`${PAGE}?${query}`);
  await page.waitForFunction(() => window.__vsim && ['ready', 'fallback'].includes(window.__vsim.getState().state), null, { timeout: 30_000 });
}
const S = (page) => page.evaluate(() => window.__vsim.getState());
const C = (page) => page.evaluate(() => ({ ...window.__visionSimCounters }));
// readPixels region in drawing-buffer fractions (origin bottom-left)
const sample = (page, region) => page.evaluate((r) => window.__visionSim.sample(r), region);
const PHONE = { x: 0.66, y: 0.05, w: 0.18, h: 0.38 };
const SIGN = { x: 0.56, y: 0.84, w: 0.26, h: 0.14 };
const lensGroup = (page, name = 'Lens') => page.getByRole('group', { name, exact: true });
const pick = (group, text) => group.getByText(text, { exact: true }).click();
// Since the workbench rebuild the essential controls are always shown; everything else sits in More settings.
const openMore = (page) => page.locator('.vsim-more').click();
// Lens Lab V4 (2026-12-17): every design is in the lens row; the cataract view is the separate "Before surgery" button
const beforeSurgery = (page) => page.getByRole('button', { name: 'Before surgery (cataract)' });
// A distance preset brings a closer view of that object (lens-lab-distance.spec.js); this goes back to the whole scene.
const wholeScene = (page) => page.locator('.vsim-whole').click();
// Eye settings and the model values are folded groups inside More settings.
const openFold = (page, ref) => page.locator(`details[data-ref="${ref}"]:not([open]) > summary`).click();

let errors;
test.beforeEach(({ page }) => { errors = watchConsole(page); });
test.afterEach(() => { expect(errors, 'console errors').toEqual([]); });

test.describe('vision simulator — desktop', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('mounts lazily, renders a non-blank image and shows the persistent disclaimer', async ({ page }) => {
    await open(page);
    await expect(page.locator('.vsim canvas')).toHaveCount(1);
    await expect(page.locator('.vsim-disclaimer')).toHaveText(DISCLAIMER_EN);
    await expect(page.locator('.vsim-disclaimer')).toBeVisible();
    const s = await S(page);
    expect(s).toMatchObject({ state: 'ready', webgl: true, lang: 'en', lens: 'monofocal', lighting: 'day', subject: 'distance' });
    const px = await sample(page);
    expect(px.uniqueColors).toBeGreaterThan(150);
    expect(px.std).toBeGreaterThan(20);
    expect(await C(page)).toMatchObject({ live: 1, rafLoops: 1, renderers: 1 });
    expect((await C(page)).renderTargets).toBeGreaterThanOrEqual(7);
  });

  test('mount/destroy ×8 leaves no listeners, observers, loops, renderers or render targets', async ({ page }) => {
    await open(page);
    const r = await page.evaluate(async () => {
      const peaks = [];
      for (let i = 0; i < 8; i++) {
        const c = await window.__vsimMount({ compare: i % 2 === 1, lighting: ['day', 'dusk', 'night'][i % 3] });
        peaks.push({ ...window.__visionSimCounters });
        c.destroy();
        c.destroy(); // idempotent
      }
      return { peaks, after: { ...window.__visionSimCounters }, children: window.__vsimHost.children.length, canvases: document.querySelectorAll('canvas').length, handle: 'controller' in (window.__visionSim || {}) };
    });
    for (const p of r.peaks) expect(p).toMatchObject({ live: 1, rafLoops: 1, renderers: 1 });
    expect(r.peaks[0].listeners).toBeGreaterThan(5);
    expect(r.after).toMatchObject({ live: 0, listeners: 0, observers: 0, rafLoops: 0, renderers: 0, renderTargets: 0 });
    expect(r.after.mounts - r.after.destroys).toBe(0);
    expect(r.children).toBe(0);
    expect(r.canvases).toBe(0);
    expect(r.handle).toBe(false);
  });

  test('mount is idempotent per host (sequential and concurrent)', async ({ page }) => {
    await open(page);
    await page.evaluate(async () => { const [, b] = await Promise.all([window.__vsimMount(), window.__vsimMount()]); window.__vsim = b; });
    await page.waitForFunction(() => window.__vsim.getState().state === 'ready');
    const r = await page.evaluate(() => ({ roots: window.__vsimHost.querySelectorAll('.vsim').length, canvases: window.__vsimHost.querySelectorAll('canvas').length, c: { ...window.__visionSimCounters } }));
    expect(r.roots).toBe(1);
    expect(r.canvases).toBe(1);
    expect(r.c).toMatchObject({ live: 1, rafLoops: 1, renderers: 1 });
  });

  test('lens, distance and lighting controls drive the model and the image', async ({ page }) => {
    await open(page);
    // near preset, monofocal: the phone (40 cm) is blurred
    await page.getByRole('group', { name: 'Viewing distance' }).getByText('Near', { exact: true }).click();
    await wholeScene(page); // a preset brings a closer view; the fixed sample regions below are whole-scene coordinates
    let s = await S(page);
    expect(s.distanceM).toBeCloseTo(0.4, 6);
    expect(s.subject).toBe('near');
    expect(s.optics.A.layers.near.defocusD).toBeCloseTo(2.5, 6);
    await expect(page.locator('.vsim-range-out')).toHaveText('40 cm · phone');
    const monoPhone = await sample(page, PHONE);
    // trifocal has a near focus: the phone is sharper
    await pick(lensGroup(page), 'Trifocal');
    s = await S(page);
    expect(s.lens).toBe('trifocal');
    await expect(lensGroup(page).getByRole('radio', { name: 'Trifocal' })).toBeChecked();
    const triPhone = await sample(page, PHONE);
    expect(triPhone.edgeEnergy).toBeGreaterThan(monoPhone.edgeEnergy * 1.3);
    expect(s.optics.A.layers.near.sharpness).toBeGreaterThan(0.2);
    // distance preset: the road sign; cataract scatter makes it less sharp than monofocal
    await page.getByRole('group', { name: 'Viewing distance' }).getByText('Far', { exact: true }).click();
    await wholeScene(page);
    await pick(lensGroup(page), 'Monofocal');
    const monoSign = await sample(page, SIGN);
    await expect(page.locator('.vsim-adv')).toBeHidden(); // no need for More settings
    await beforeSurgery(page).click();
    expect((await S(page)).lens).toBe('cataract');
    await expect(beforeSurgery(page)).toHaveAttribute('aria-pressed', 'true');
    const catSign = await sample(page, SIGN);
    expect(catSign.edgeEnergy).toBeLessThan(monoSign.edgeEnergy);
    expect((await S(page)).subject).toBe('distance');
    // lighting changes the assumed pupil
    const light = page.getByRole('group', { name: 'Lighting' });
    const pupils = [];
    for (const l of ['Day', 'Dim', 'Night']) { await light.getByText(l, { exact: true }).click(); pupils.push((await S(page)).pupilMm); }
    expect(pupils[0]).toBeLessThan(pupils[1]);
    expect(pupils[1]).toBeLessThan(pupils[2]);
    expect((await S(page)).lighting).toBe('night');
    // the programmatic API mirrors the UI
    await page.evaluate(() => { const c = window.__vsim; c.setLens('edof'); c.setDistance(0.66); c.setLighting('dusk'); c.setLens('bogus'); c.setDistance(999); });
    s = await S(page);
    expect(s).toMatchObject({ lens: 'edof', lighting: 'dusk', distanceM: 6, subject: 'distance' });
    await expect(lensGroup(page).getByRole('radio', { name: 'EDOF' })).toBeChecked();
  });

  test('comparison: split divider is keyboard operable and both lenses render', async ({ page }) => {
    await open(page, 'lang=en&d=0.4&lens=monofocal&lensB=trifocal');
    await openMore(page);
    await page.getByText('Compare two lenses').click();
    await expect(lensGroup(page, 'Compare with')).toBeVisible();
    const divider = page.getByRole('slider', { name: /Comparison divider/ });
    await expect(divider).toBeVisible();
    await divider.focus();
    await page.keyboard.press('Home');
    await expect(divider).toHaveAttribute('aria-valuenow', '0');
    const allB = await sample(page, PHONE); // split at 0: whole image is lens B (trifocal)
    await page.keyboard.press('End');
    await expect(divider).toHaveAttribute('aria-valuenow', '100');
    const allA = await sample(page, PHONE);
    expect(allB.edgeEnergy).toBeGreaterThan(allA.edgeEnergy * 1.3);
    await page.keyboard.press('ArrowLeft');
    await expect(divider).toHaveAttribute('aria-valuenow', '95');
    await expect(page.locator('.vsim-tag-a')).toHaveText('Monofocal');
    await expect(page.locator('.vsim-tag-b')).toHaveText('Trifocal');
    expect(await S(page)).toMatchObject({ compare: true, lensB: 'trifocal', split: 0.95 });
  });

  test('rapid lens switching ends in a consistent state without leaks', async ({ page }) => {
    await open(page);
    const g = lensGroup(page);
    await openMore(page);
    const before = await C(page);
    // every design is in the lens row (Lens Lab V4); the before-surgery view is its own button
    const order = ['EDOF', 'Trifocal', 'Enhanced', 'Multifocal', 'Before', 'Monofocal'];
    for (let i = 0; i < 30; i++) await (order[i % 6] === 'Before' ? beforeSurgery(page) : g.getByText(order[i % 6], { exact: true })).click({ delay: 0 });
    await page.evaluate(() => { for (const l of ['edof', 'trifocal', 'toric', 'cataract', 'monofocal', 'trifocal']) window.__vsim.setLens(l); });
    const s = await S(page);
    expect(s.lens).toBe('trifocal');
    await expect(g.getByRole('radio', { name: 'Trifocal' })).toBeChecked();
    const after = await C(page);
    expect(after).toMatchObject({ live: 1, rafLoops: 1, renderers: 1, listeners: before.listeners, renderTargets: before.renderTargets });
    expect((await sample(page)).uniqueColors).toBeGreaterThan(150);
  });

  test('language and theme APIs switch direction, text and self-contained tokens', async ({ page }) => {
    await open(page, 'lang=ar');
    const root = page.locator('.vsim');
    await expect(root).toHaveAttribute('dir', 'rtl');
    await expect(root).toHaveAttribute('lang', 'ar');
    await expect(page.locator('.vsim-disclaimer')).toContainText('ليس توقعاً لرؤيتك');
    await page.evaluate(() => window.__vsim.setLang('en'));
    await expect(root).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('.vsim-disclaimer')).toHaveText(DISCLAIMER_EN);
    await expect(lensGroup(page)).toBeVisible();
    const bgLight = await root.evaluate((el) => getComputedStyle(el).backgroundColor);
    // host colours must not leak in
    await page.evaluate(() => { document.body.style.color = 'rgb(255, 0, 0)'; document.body.style.setProperty('--vsim-bg', 'red'); });
    expect(await root.evaluate((el) => getComputedStyle(el).color)).not.toBe('rgb(255, 0, 0)');
    await page.evaluate(() => window.__vsim.setTheme('dark'));
    await expect(root).toHaveAttribute('data-theme', 'dark');
    const bgDark = await root.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(bgDark).not.toBe(bgLight);
    const ev = await page.evaluate(() => window.__vsimEvents.map((e) => e.ev));
    expect(ev).toEqual(expect.arrayContaining(['langchange', 'themechange']));
    expect(await S(page)).toMatchObject({ lang: 'en', theme: 'dark', state: 'ready' });
    expect((await sample(page)).uniqueColors).toBeGreaterThan(150); // scene rebuilt with localised text
  });

  test('WebGL context loss shows a note and restore resumes rendering', async ({ page }) => {
    await open(page);
    await page.evaluate(() => { window.__lose = window.__visionSim.renderer.getContext().getExtension('WEBGL_lose_context'); window.__lose.loseContext(); });
    await expect.poll(async () => (await S(page)).state).toBe('error');
    await expect(page.locator('.vsim-note')).toBeVisible();
    expect(await C(page)).toMatchObject({ rafLoops: 0 });
    await page.evaluate(() => window.__lose.restoreContext());
    await expect.poll(async () => (await S(page)).state).toBe('ready');
    await expect(page.locator('.vsim-note')).toBeHidden();
    expect(await C(page)).toMatchObject({ rafLoops: 1, live: 1 });
    await page.evaluate(() => window.__vsim.setLens('trifocal'));
    const px = await sample(page);
    expect(px.uniqueColors).toBeGreaterThan(150);
    expect(px.std).toBeGreaterThan(20);
  });

  test('rendering is deterministic for the same state', async ({ page }) => {
    await open(page, 'lang=en&lens=trifocal&lighting=night&d=0.66');
    const a = await sample(page);
    await page.evaluate(() => { window.__vsim.setLens('monofocal'); });
    await sample(page);
    await page.evaluate(() => { window.__vsim.setLens('trifocal'); });
    const b = await sample(page);
    expect(b).toEqual(a);
  });

  test('without WebGL a static explanatory comparison is shown', async ({ page }) => {
    await open(page, 'lang=en&nowebgl=1');
    expect(await S(page)).toMatchObject({ state: 'fallback', webgl: false, fallbackReason: 'no-webgl' });
    await expect(page.locator('.vsim-fallback svg[role="img"]')).toBeVisible();
    await expect(page.locator('.vsim-fallback')).toContainText('Trifocal');
    await expect(page.locator('.vsim-disclaimer')).toHaveText(DISCLAIMER_EN);
    expect(await C(page)).toMatchObject({ renderers: 0, rafLoops: 0 });
  });

  test('workbench order; everyday situations in More settings drive distance + lighting', async ({ page }) => {
    await open(page);
    // technical controls are not shown until More settings is opened
    await expect(page.getByRole('group', { name: 'Corneal astigmatism' })).toBeHidden();
    await expect(page.locator('.vsim-range')).toBeHidden();
    await expect(page.getByRole('group', { name: 'Everyday situation' })).toBeHidden();
    await openMore(page);
    const scn = page.getByRole('group', { name: 'Everyday situation' });
    await expect(scn).toBeVisible();
    // reading order: picture → distance → lens → lighting → actions → more settings → explanation → limitations → questions
    const inOrder = await page.evaluate(() => {
      const els = ['.vsim-stage', '.vsim-field-presets', '.vsim-field-lens', '.vsim-field-light', '.vsim-bench-actions', '.vsim-adv', '.vsim-explain', '.vsim-limits', '.vsim-questions'].map((sel) => document.querySelector(sel));
      return els.every((e, i) => i === 0 || (els[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING));
    });
    expect(inOrder).toBe(true);
    // the essential controls sit beside the picture on a desktop, the explanation below the workbench
    const box = async (sel) => page.locator(sel).boundingBox();
    const view = await box('.vsim-viewport'), lens = await box('.vsim-field-lens'), bench = await box('.vsim-bench'), explain = await box('.vsim-explain');
    expect(lens.x).toBeGreaterThanOrEqual(view.x + view.width - 1);
    expect(lens.y).toBeLessThan(view.y + view.height);
    expect(explain.y).toBeGreaterThanOrEqual(bench.y + bench.height - 1);
    expect((await S(page)).scenario).toBe('signs');
    const expectations = { 'Laptop work': [0.65, 'day', 'laptop'], 'Reading a phone': [0.35, 'day', 'phone'], 'Reading a book': [0.4, 'day', 'book'], 'Night driving': [6, 'night', 'night-driving'], 'Distance signs': [6, 'day', 'signs'] };
    for (const [label, [d, light, id]] of Object.entries(expectations)) {
      await scn.getByText(label, { exact: true }).click();
      const s = await S(page);
      expect(s.distanceM).toBeCloseTo(d, 6);
      expect(s).toMatchObject({ lighting: light, scenario: id });
      await expect(scn.getByRole('radio', { name: new RegExp(label) })).toBeChecked();
    }
    // a fine adjustment leaves the presets: no situation is checked and a note says so
    await page.getByRole('group', { name: 'Lighting' }).getByText('Dim', { exact: true }).click();
    expect((await S(page)).scenario).toBe(null);
    await expect(page.locator('.vsim-custom')).toBeVisible();
    await expect(scn.getByRole('radio', { checked: true })).toHaveCount(0);
    await page.evaluate(() => window.__vsim.setScenario('phone'));
    expect(await S(page)).toMatchObject({ scenario: 'phone', lighting: 'day', subject: 'near' });
    // the explanation is visible; limitations and questions for the doctor are one tap away, clearly labelled
    await expect(page.locator('.vsim-seeing')).toContainText('Reading a phone screen');
    await expect(page.locator('.vsim-limits > summary')).toBeVisible();
    await expect(page.locator('.vsim-questions > summary')).toBeVisible();
    await page.locator('.vsim-limits > summary').click();
    await expect(page.locator('.vsim-limits li')).toHaveCount(5);
    await page.locator('.vsim-questions > summary').click();
    await expect(page.locator('.vsim-questions li').first()).toBeVisible();
    await expect(page.getByRole('group', { name: 'Corneal astigmatism' }), 'eye settings are folded until asked for').toBeHidden();
    await openFold(page, 'eyeBox');
    await expect(page.getByRole('group', { name: 'Corneal astigmatism' })).toBeVisible();
    await expect(page.locator('.vsim-range')).toBeVisible();
    await expect(page.locator('.vsim-model')).toBeHidden();
    await openFold(page, 'modelBox');
    await expect(page.locator('.vsim-model')).toBeVisible();
    await expect(page.locator('.vsim-model')).toContainText('Assumed pupil');
  });

  test('multifocal (two-focus) lens is available and differs from trifocal at the laptop', async ({ page }) => {
    await open(page, 'lang=en&d=0.66');
    await expect(page.locator('.vsim-adv')).toBeHidden(); // in the lens row since Lens Lab V4
    await pick(lensGroup(page), 'Multifocal');
    const s = await S(page);
    expect(s.lens).toBe('multifocal');
    const tri = await page.evaluate(() => { window.__vsim.setLens('trifocal'); return window.__vsim.getState().optics.A.layers.intermediate.sharpness; });
    expect(s.optics.A.layers.intermediate.sharpness).toBeLessThan(tri);
  });

  test('enlarge view: opens over the page, Escape closes it and focus returns to the button', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Enlarge view' }).click();
    expect((await S(page)).expanded).toBe(true);
    await expect(page.locator('.vsim')).toHaveClass(/vsim--expanded/);
    const vp = await page.locator('.vsim-viewport').boundingBox();
    expect(vp.width).toBeGreaterThan(1100);
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await S(page)).expanded).toBe(false);
    await expect(page.getByRole('button', { name: 'Enlarge view' })).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
    expect((await sample(page)).uniqueColors).toBeGreaterThan(150);
  });

  test('viewer-only mode renders the picture without the controls', async ({ page }) => {
    await open(page);
    await page.evaluate(async () => { window.__vsim = await window.__vsimMount({ ui: 'viewer', compare: true, lens: 'edof', lensB: 'trifocal', scenario: 'night-driving' }); });
    await page.waitForFunction(() => window.__vsim.getState().state === 'ready');
    expect(await S(page)).toMatchObject({ ui: 'viewer', compare: true, lens: 'edof', lensB: 'trifocal', scenario: 'night-driving', lighting: 'night' });
    await expect(page.locator('.vsim--viewer canvas')).toHaveCount(1);
    await expect(page.locator('.vsim--viewer .vsim-seg-btn')).toHaveCount(0);
    await expect(page.getByRole('slider', { name: /Comparison divider/ })).toBeVisible();
    await expect(page.locator('.vsim-disclaimer')).toHaveText(DISCLAIMER_EN);
    expect((await sample(page)).uniqueColors).toBeGreaterThan(150);
  });

  test('reduced motion is honoured', async ({ page }) => {
    await open(page, 'lang=en&reduced=1');
    expect((await S(page)).reducedMotion).toBe(true);
    await expect(page.locator('.vsim')).toHaveAttribute('data-reduced-motion', 'true');
    const dur = await page.locator('.vsim-seg-btn').first().evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(dur.split(',').every((d) => parseFloat(d) === 0)).toBe(true);
  });
});

test.describe('vision simulator — keyboard', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('radio groups, the distance slider and the live region work from the keyboard', async ({ page }) => {
    await open(page);
    const mono = lensGroup(page).getByRole('radio', { name: 'Monofocal' });
    await mono.focus();
    await page.keyboard.press('ArrowRight'); // simple-row order since 2026-11-30: monofocal, enhanced, EDOF, trifocal
    await expect(lensGroup(page).getByRole('radio', { name: 'Enhanced' })).toBeChecked();
    await page.keyboard.press('ArrowRight');
    await expect(lensGroup(page).getByRole('radio', { name: 'EDOF' })).toBeChecked();
    expect((await S(page)).lens).toBe('edof');
    await expect(page.locator('.vsim-sr')).toContainText('Extended depth of focus (EDOF)');
    // the raw distance slider lives in More settings
    await openMore(page);
    const range = page.getByRole('slider', { name: 'Viewing distance' });
    await range.focus();
    await page.keyboard.press('Home');
    await expect.poll(async () => (await S(page)).distanceM).toBeCloseTo(0.33, 3);
    await expect(range).toHaveAttribute('aria-valuetext', '33 cm — phone');
    await page.keyboard.press('End');
    await expect.poll(async () => (await S(page)).distanceM).toBeCloseTo(6, 3);
    await page.keyboard.press('PageDown');
    const d = (await S(page)).distanceM;
    expect(d).toBeLessThan(6);
    await expect(page.locator('.vsim-sr')).toContainText(/EDOF/, { timeout: 3000 });
    const tabbable = await page.evaluate(() => [...document.querySelectorAll('.vsim input, .vsim summary, .vsim [tabindex="0"]')].filter((e) => !e.closest('[hidden]')).length);
    expect(tabbable).toBeGreaterThan(10);
  });
});

test.describe('vision simulator — mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

  test('touch: lens / distance / lighting / compare work and touch targets are ≥ 44 px', async ({ page }) => {
    await open(page, 'lang=ar');
    await lensGroup(page, 'العدسة').getByText('ثلاثية', { exact: true }).tap();
    expect((await S(page)).lens).toBe('trifocal');
    await page.getByRole('group', { name: 'مسافة النظر' }).getByText('قريب', { exact: true }).tap();
    expect((await S(page)).subject).toBe('near');
    await page.locator('.vsim-more').tap();
    await page.getByRole('group', { name: 'موقف يومي' }).getByText('قراءة الهاتف', { exact: true }).tap();
    expect((await S(page))).toMatchObject({ subject: 'near', scenario: 'phone' });
    await page.getByRole('group', { name: 'الإضاءة' }).getByText('ليل', { exact: true }).tap();
    expect((await S(page)).lighting).toBe('night');
    await page.getByText('قارن بين عدستين').tap();
    expect((await S(page)).compare).toBe(true);
    await lensGroup(page, 'قارن مع').getByText('أحادية', { exact: true }).tap();
    expect((await S(page)).lensB).toBe('monofocal');
    const small = await page.evaluate(() => [...document.querySelectorAll('.vsim .vsim-seg-btn, .vsim .vsim-switch, .vsim summary, .vsim-range, .vsim-divider')]
      .filter((e) => e.offsetParent !== null)
      .map((e) => { const r = e.getBoundingClientRect(); return { c: e.className, w: r.width, h: r.height }; })
      .filter((r) => r.h < 44 || r.w < 44));
    expect(small).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    const st = await S(page);
    expect(st.quality.internal.width).toBeGreaterThanOrEqual(300);
    // phones: the viewer runs edge to edge in the card at 7:6 (was 4:3 with an 8 px bleed)
    const vp = await page.locator('.vsim-viewport').boundingBox();
    expect(vp.height / vp.width).toBeCloseTo(6 / 7, 2);
    // V5: picture and toolbar together run edge to edge; the toolbar takes one 44 px column and its hairline, nothing more
    const tb = await page.locator('.vsim-toolbar').boundingBox(), card = await page.locator('.vsim-bench').boundingBox();
    expect(vp.width + tb.width, 'no gap beside the picture').toBeCloseTo(card.width, 0);
    expect(card.width).toBeGreaterThanOrEqual(390 - 40);
    expect(tb.width).toBeLessThanOrEqual(46);
    expect(tb.x >= vp.x + vp.width - 0.5 || tb.x + tb.width <= vp.x + 0.5, 'the toolbar is not on the picture').toBe(true);
    expect((await sample(page)).uniqueColors).toBeGreaterThan(100);
  });
});

for (const lang of ['ar', 'en']) {
  test.describe(`vision simulator — 320 px (${lang})`, () => {
    test.use({ viewport: { width: 320, height: 700 } });

    test('no horizontal overflow and no overlapping controls', async ({ page }) => {
      await open(page, `lang=${lang}&compare=1`);
      await openMore(page);
      const r = await page.evaluate(() => {
        const box = (e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; };
        const overlap = (a, b) => a.x < b.r - 0.5 && b.x < a.r - 0.5 && a.y < b.b - 0.5 && b.y < a.b - 0.5;
        // checkVisibility: the content of a folded <details> is laid out but not shown
        const vis = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden' && e.checkVisibility({ contentVisibilityAuto: true }));
        document.querySelectorAll('.vsim-adv details').forEach((d) => { d.open = true; }); // measure every control, folded groups too
        const controls = vis('.vsim .vsim-seg-btn, .vsim .vsim-switch, .vsim .vsim-range, .vsim .vsim-range-out, .vsim summary').map(box);
        const clashes = [];
        for (let i = 0; i < controls.length; i++) for (let j = i + 1; j < controls.length; j++) if (overlap(controls[i], controls[j])) clashes.push([i, j]);
        const tags = vis('.vsim-tag').map(box);
        const outside = vis('.vsim *').map(box).filter((b) => b.r > 320.5 || b.x < -0.5);
        return { sw: document.documentElement.scrollWidth, clashes, tagsOverlap: tags.length === 2 && overlap(tags[0], tags[1]), outside: outside.length };
      });
      expect(r.sw).toBeLessThanOrEqual(320);
      expect(r.clashes).toEqual([]);
      expect(r.tagsOverlap).toBe(false);
      expect(r.outside).toBe(0);
      await expect(page.locator('.vsim-disclaimer')).toBeVisible();
    });
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Realistic everyday scene (2026-11-30, docs/implementation/phase-2-final-closure/33_LENS_LAB_REALISM_AND_RENDERED_INTERACTION_QA.md).
// Region probes read the rendered frame (drawing-buffer fractions, origin bottom-left, whole scene). Expectations are
// taken from the optics model itself (getState().optics), so the pixels are checked against the single source of truth
// and the thresholds stay tolerant across GPUs.
const LAPTOP = { x: 0.12, y: 0.04, w: 0.38, h: 0.3 };
const LENSES5 = ['monofocal', 'enhanced', 'edof', 'trifocal', 'toric'];
const PRESETS = { near: 0.4, screen: 0.5, intermediate: 0.65, distance: 6 };
const REGION = { near: PHONE, intermediate: LAPTOP, distance: SIGN };

test.describe('vision simulator — realistic scene', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('every lens × distance renders, and each object is as sharp as the model says relative to the other lenses', async ({ page }) => {
    test.setTimeout(120_000);
    await open(page);
    const edge = {}, sharp = {};
    for (const lens of LENSES5) for (const [k, d] of Object.entries(PRESETS)) {
      await page.evaluate(([l, m]) => { window.__vsim.setLens(l); window.__vsim.setDistance(m); }, [lens, d]);
      const s = await S(page);
      expect(s.state).toBe('ready');
      const whole = await sample(page);
      expect(whole.uniqueColors, `${lens} ${k}: not blank`).toBeGreaterThan(300);
      expect(whole.std).toBeGreaterThan(20);
      const band = s.subject;
      edge[`${lens}|${k}`] = (await sample(page, REGION[band])).edgeEnergy;
      sharp[`${lens}|${k}`] = s.optics.A.layers[band].sharpness;
    }
    // wherever the model separates two lenses clearly at a distance, the rendered object follows the same order
    let checked = 0;
    for (const k of Object.keys(PRESETS)) for (const a of LENSES5) for (const b of LENSES5) {
      if (sharp[`${a}|${k}`] > sharp[`${b}|${k}`] + 0.25) {
        expect(edge[`${a}|${k}`], `${k}: ${a} (Q ${sharp[`${a}|${k}`].toFixed(2)}) sharper than ${b} (Q ${sharp[`${b}|${k}`].toFixed(2)})`).toBeGreaterThan(edge[`${b}|${k}`] * 1.04);
        checked++;
      }
    }
    expect(checked, 'enough clearly different pairs were compared').toBeGreaterThan(8);
  });

  test('the frame is unchanged when the optical state is unchanged', async ({ page }) => {
    await open(page, 'lang=en&lens=trifocal&d=0.65');
    const a = await sample(page);
    await page.evaluate(() => { window.__vsim.setLens('trifocal'); window.__vsim.setDistance(0.65); window.__vsim.setLighting('day'); window.__vsim.setSplit(0.5); });
    expect(await sample(page)).toEqual(a);
    // a change and back gives the same frame again (shared shaders, cached textures, deterministic layout)
    await page.evaluate(() => window.__vsim.setLighting('night'));
    const n = await sample(page);
    expect(n).not.toEqual(a);
    await page.evaluate(() => window.__vsim.setLighting('day'));
    expect(await sample(page)).toEqual(a);
  });

  test('day, dim and night light the same scene differently; the night scene is lit by lamps and windows', async ({ page }) => {
    await open(page);
    const m = {};
    for (const l of ['day', 'dusk', 'night']) { await page.evaluate((x) => window.__vsim.setLighting(x), l); m[l] = await sample(page, { x: 0, y: 0.45, w: 1, h: 0.55 }); }
    expect(m.day.mean).toBeGreaterThan(m.dusk.mean);
    expect(m.dusk.mean).toBeGreaterThan(m.night.mean);
    expect(m.night.mean, 'night is not black: lamps, windows, shopfronts').toBeGreaterThan(8);
    expect(m.night.uniqueColors).toBeGreaterThan(200);
  });

  test('toric corrects only the illustrative astigmatism: identical to its design without astigmatism, sharper with it', async ({ page }) => {
    await open(page, 'lang=en&d=6');
    const pic = async (lens) => { await page.evaluate((l) => window.__vsim.setLens(l), lens); return sample(page, { x: 0.3, y: 0.55, w: 0.6, h: 0.4 }); };
    // no astigmatism: the toric version adds nothing (no extra focus range)
    for (const [base, tor] of [['monofocal', 'toric'], ['edof', 'edof-toric'], ['trifocal', 'trifocal-toric']]) expect(await pic(tor), `${tor} = ${base} without astigmatism`).toEqual(await pic(base));
    await page.evaluate(() => window.__vsim.setRefraction({ cylD: -1.5, axisDeg: 90 }));
    const mono = await pic('monofocal'), toric = await pic('toric');
    expect(toric.edgeEnergy).toBeGreaterThan(mono.edgeEnergy * 1.05);
    // the monofocal toric keeps the monofocal's range: the phone at 40 cm stays blurred
    await page.evaluate(() => window.__vsim.setDistance(0.4));
    expect((await S(page)).optics.A.layers.near.sharpness).toBeLessThan(0.3);
  });

  test('opened on a toric lens without eye settings, the picture assumes the illustrative 1.5 D astigmatism', async ({ page }) => {
    await open(page, 'lang=en&lens=toric');
    expect((await S(page)).refraction.cylD).toBe(-1.5);
    await open(page, 'lang=en&lens=monofocal');
    expect(Math.abs((await S(page)).refraction.cylD)).toBe(0);
  });

  test('comparison: one camera for both halves, each half shows its own lens', async ({ page }) => {
    await open(page, 'lang=en&compare=1&lens=monofocal&lensB=trifocal&d=0.4');
    const left = await sample(page, { x: 0.05, y: 0.02, w: 0.4, h: 0.4 });
    const right = await sample(page, { x: 0.55, y: 0.02, w: 0.4, h: 0.4 });
    expect(right.edgeEnergy, 'B (trifocal) sharper at near than A (monofocal)').toBeGreaterThan(left.edgeEnergy * 1.15);
    expect((await S(page)).frame.zoom, 'whole scene while comparing').toBe(1);
  });

  test('guided tour: glides near → 50 cm → 65 cm → far, can pause, ends with replay; the visitor can take over', async ({ page }) => {
    await open(page);
    await expect(page.locator('.vsim-tour')).toHaveAttribute('aria-label', 'Guided tour: near to far');
    await page.locator('.vsim-tour').click();
    let s = await S(page);
    expect(s.tour).toMatchObject({ status: 'playing', step: 0, preset: 'near' });
    expect(s.distanceM).toBe(0.4);
    await expect(page.locator('.vsim-tour')).toHaveAttribute('aria-label', 'Pause the tour');
    // each step is announced once, politely and briefly (STRINGS.tourStep)
    await expect(page.locator('.vsim-sr[aria-live="polite"]')).toHaveText('Tour: Near, 40 cm');
    // the camera moves smoothly: an in-between framing is seen before the closer view is reached
    const zooms = [];
    for (let i = 0; i < 12; i++) { zooms.push((await S(page)).frame.zoom); await page.waitForTimeout(110); }
    expect(zooms.some((z) => z > 1.01 && z < Math.max(...zooms) - 0.01), JSON.stringify(zooms)).toBe(true);
    await page.locator('.vsim-tour').click(); // pause
    s = await S(page);
    expect(s.tour.status).toBe('paused');
    const frozen = s.frame;
    await page.waitForTimeout(600);
    expect((await S(page)).frame, 'nothing moves while paused').toEqual(frozen);
    await page.locator('.vsim-tour').click(); // resume
    for (const [i, preset] of [[1, 'screen'], [2, 'intermediate'], [3, 'distance']]) {
      await page.evaluate(() => window.__vsim.tour('skip'));
      s = await S(page);
      expect(s.tour).toMatchObject({ step: i, preset });
      expect(s.distanceM).toBe(PRESETS[preset]);
      await expect(page.locator('.vsim-sr[aria-live="polite"]')).toHaveText(`Tour: ${{ screen: 'Screen, 50 cm', intermediate: 'Intermediate, 65 cm', distance: 'Far, 6 m+' }[preset]}`);
    }
    await page.evaluate(() => window.__vsim.tour('skip'));
    s = await S(page);
    expect(s.tour.status).toBe('done');
    await expect(page.locator('.vsim-tour')).toHaveAttribute('aria-label', 'Replay the tour');
    // replay, then the visitor picks a distance: the tour stops and the choice stands
    await page.locator('.vsim-tour').click();
    await page.locator('label[for$="-preset-intermediate"]').click();
    s = await S(page);
    expect(s.tour.status).toBe('idle');
    expect(s.distanceM).toBe(0.65);
  });

  test('guided tour while comparing and with reduced motion: no camera motion', async ({ page }) => {
    await open(page, 'lang=en&compare=1');
    await page.evaluate(() => window.__vsim.tour('start'));
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(150); const s = await S(page); expect(s.frame.zoom).toBe(1); expect(s.tour.gliding).toBe(false); }
    await page.evaluate(() => window.__vsim.setCompare(true)); // turning comparison on stops a running tour
    expect((await S(page)).tour.status).toBe('idle');
    await open(page, 'lang=en&reduced=1');
    await page.evaluate(() => window.__vsim.tour('start'));
    const s = await S(page);
    expect(s.tour.gliding).toBe(false);
    expect(s.frame.zoom, 'the closer view arrives at once').toBeGreaterThan(1.15);
  });

  test('the tour pauses while the tab is hidden (it advances with drawn frames only)', async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.__vsim.tour('start'));
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    const a = (await S(page)).tour;
    await page.waitForTimeout(4500);
    expect((await S(page)).tour, 'no step was taken while hidden').toEqual(a);
    expect((await C(page)).rafLoops).toBe(0);
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    expect((await C(page)).rafLoops).toBe(1);
  });

  test('reset ends the tour and goes back to the starting view', async ({ page }) => {
    await open(page, 'lang=en&lens=trifocal&lighting=night');
    await page.evaluate(() => window.__vsim.tour('start'));
    await page.locator('.vsim-reset').click();
    const s = await S(page);
    expect(s).toMatchObject({ lens: 'monofocal', lighting: 'day', distanceM: 6, compare: false, closeUp: false });
    expect(s.tour.status).toBe('idle');
  });

  test('a tap on another light: the button answers at once, the picture follows in slices, and the last tap wins (L-10)', async ({ page }) => {
    await open(page, 'lang=en&lens=monofocal');
    const luma = () => page.evaluate(() => window.__visionSim.sample().mean); // sample() finishes a change under way
    const tap = (...ids) => page.evaluate((list) => {
      const out = [];
      for (const id of list) {
        document.querySelector(`#vsim-host input[data-group="lighting"][value="${id}"]`).click();
        out.push({ checked: document.querySelector('#vsim-host input[data-group="lighting"]:checked').value, state: window.__vsim.getState().lighting, working: window.__visionSim.relighting });
      }
      return out;
    }, ids);
    const done = () => page.waitForFunction(() => !window.__visionSim.relighting);
    const day = await luma();
    // the choice is on the control in the task of the tap; the picture is still being prepared
    expect(await tap('night')).toEqual([{ checked: 'night', state: 'night', working: true }]);
    await done();
    const night = await luma();
    expect(night, 'the night picture is darker').toBeLessThan(day * 0.7);
    // to night and back before the night picture is there: nothing is left to do, and the day picture stays
    await tap('day'); await done();
    expect(await tap('dusk', 'day')).toEqual([{ checked: 'dusk', state: 'dusk', working: true }, { checked: 'day', state: 'day', working: false }]);
    expect(Math.abs(await luma() - day)).toBeLessThan(2);
    // two different lights in a row: the last one is shown
    await tap('dusk', 'night'); await done();
    expect(Math.abs(await luma() - night)).toBeLessThan(2);
    // Reset during a change ends in day, and a saved picture is never one of a change under way
    await tap('day'); await done();
    expect(await page.evaluate(() => {
      document.querySelector('#vsim-host input[data-group="lighting"][value="night"]').click();
      const under = window.__visionSim.relighting;
      document.querySelector('#vsim-host .vsim-reset').click();
      return under;
    }), 'Reset came while the light was changing').toBe(true);
    await done();
    expect((await S(page)).lighting).toBe('day');
    expect(Math.abs(await luma() - day)).toBeLessThan(2);
    const [during, after] = await page.evaluate(async () => {
      document.querySelector('#vsim-host input[data-group="lighting"][value="night"]').click();
      const a = window.__visionSim.screenshot();
      await new Promise((r) => setTimeout(r, 1200));
      return [a, window.__visionSim.screenshot()];
    });
    expect(during === after, 'the saved picture shows the light that was chosen').toBe(true);
    // code that sets the same light while a visitor's change is under way gets the finished picture
    await tap('day'); await done();
    expect(await page.evaluate(() => { document.querySelector('#vsim-host input[data-group="lighting"][value="night"]').click(); window.__vsim.setLighting('night'); return window.__visionSim.relighting; })).toBe(false);
    // another language, another size, and the end of the module during a change
    await tap('day'); await done();
    expect(await page.evaluate(() => {
      document.querySelector('#vsim-host input[data-group="lighting"][value="night"]').click();
      const under = window.__visionSim.relighting;
      window.__vsim.setLang('ar');
      return [under, window.__visionSim.relighting];
    }), 'the rebuild for the new language finishes the change of light').toEqual([true, false]);
    expect((await S(page)).lighting).toBe('night');
    expect(Math.abs(await luma() - night)).toBeLessThan(6); // the signs are in another language
    await tap('day'); await page.setViewportSize({ width: 1100, height: 900 }); await done();
    expect(await luma()).toBeGreaterThan(night * 1.3);
    await tap('dusk'); await page.evaluate(() => window.__vsim.destroy()); await page.waitForTimeout(800);
    await expect(page.locator('#vsim-host canvas')).toHaveCount(0); // and no console error (afterEach)
  });

  test('the first tap on Night holds the page for a much shorter time than painting the night picture in one go (L-10)', async ({ page }) => {
    // the same work twice on a CPU slowed 4 times: set by code (in one go), and by a tap (in slices). Each on a new page.
    const cdp = await page.context().newCDPSession(page);
    const longest = async (byTap) => {
      await open(page, 'lang=en&lens=monofocal');
      await page.waitForTimeout(1500); // the work after the first picture is over
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const ms = await page.evaluate(async (tap) => {
        const seen = [];
        new PerformanceObserver((l) => { for (const e of l.getEntries()) seen.push(e.duration); }).observe({ type: 'longtask' });
        await new Promise((r) => setTimeout(r, 300));
        seen.length = 0;
        await new Promise((r) => setTimeout(() => { if (tap) document.querySelector('#vsim-host input[data-group="lighting"][value="night"]').click(); else window.__vsim.setLighting('night'); r(); }, 0));
        await new Promise((r) => setTimeout(r, 2500));
        return Math.max(0, ...seen);
      }, byTap);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      expect(await page.evaluate(() => window.__visionSim.relighting)).toBe(false);
      return Math.round(ms);
    };
    const whole = await longest(false), sliced = await longest(true);
    console.log(`longest task: in one go ${whole} ms, by a tap ${sliced} ms`);
    expect(sliced, `longest task ${sliced} ms by a tap, ${whole} ms in one go`).toBeLessThan(whole * 0.65);
  });

  test('lighting and language changes reuse shaders and free what they replace', async ({ page }) => {
    await open(page);
    const info = () => page.evaluate(() => { const r = window.__visionSim.renderer; window.__visionSim.renderNow(); return { programs: r.info.programs.length, geometries: r.info.memory.geometries, textures: r.info.memory.textures }; });
    const cycle = async () => {
      for (const l of ['dusk', 'night', 'day']) { await page.evaluate((x) => window.__vsim.setLighting(x), l); await info(); }
      await page.evaluate(() => window.__vsim.setLang('ar')); await info();
      await page.evaluate(() => window.__vsim.setLang('en'));
      return info();
    };
    const a = await cycle(); // every lighting and language seen once
    const b = await cycle();
    const c = await cycle();
    expect(c.programs, 'no new shaders after every lighting was seen once').toBe(a.programs);
    // steady state: replaced scenes, shadow maps and textures are freed (a leak would grow every cycle)
    expect(c).toEqual(b);
  });

  test('repeated mount / destroy across lightings and languages leaks no WebGL context', async ({ page }) => {
    await open(page);
    const r = await page.evaluate(async () => {
      const live = [];
      for (let i = 0; i < 6; i++) {
        window.__vsim.destroy();
        window.__vsim = await window.__vsimMount({ lighting: ['day', 'dusk', 'night'][i % 3], lang: i % 2 ? 'ar' : 'en', lens: i % 2 ? 'toric' : 'edof' });
        live.push({ ...window.__visionSimCounters, canvases: document.querySelectorAll('canvas').length });
      }
      window.__vsim.destroy();
      return { live, after: { ...window.__visionSimCounters }, canvases: document.querySelectorAll('canvas').length };
    });
    for (const p of r.live) expect(p).toMatchObject({ live: 1, renderers: 1, rafLoops: 1, canvases: 1 });
    expect(r.after).toMatchObject({ live: 0, renderers: 0, rafLoops: 0, listeners: 0, observers: 0, renderTargets: 0 });
    expect(r.canvases).toBe(0);
  });
});

for (const [w, h] of [[360, 800], [390, 844], [844, 390]]) {
  test.describe(`vision simulator — scene controls ${w}×${h}`, () => {
    test.use({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    test('the five designs, the Toric switch, the distances and the tour button are all usable with the picture, each ≥ 44 px', async ({ page }) => {
      await open(page);
      await page.locator('.vsim-bench').evaluate((b) => b.scrollIntoView({ block: 'start' }));
      const r = await page.evaluate(() => {
        const box = (e) => e.getBoundingClientRect();
        const lens = [...document.querySelectorAll('.vsim-seg-lensA .vsim-seg-btn')].map(box);
        const dist = [...document.querySelectorAll('.vsim-seg-presets .vsim-seg-btn')].map(box);
        const row = (sel) => { const b = box(document.querySelector(sel)); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right }; };
        return {
          lens, dist, tour: box(document.querySelector('.vsim-tour')), view: box(document.querySelector('.vsim-viewport')),
          rows: { view: row('.vsim-viewport'), lens: row('.vsim-seg-lensA'), dist: row('.vsim-seg-presets'), light: row('.vsim-field-light .vsim-seg') },
          vw: innerWidth, vh: innerHeight,
        };
      });
      // the picture and the lens, distance and lighting rows are on screen together (no scrolling between them)
      for (const [name, b] of Object.entries(r.rows)) {
        expect(b.top, `${name} row top inside the viewport`).toBeGreaterThanOrEqual(-0.5);
        expect(b.bottom, `${name} row bottom inside the viewport`).toBeLessThanOrEqual(r.vh + 0.5);
        expect(b.left, `${name} row left inside the viewport`).toBeGreaterThanOrEqual(-0.5);
        expect(b.right, `${name} row right inside the viewport`).toBeLessThanOrEqual(r.vw + 0.5);
      }
      expect(r.lens, 'five designs and the Toric switch (Lens Lab V4)').toHaveLength(6);
      for (const b of [...r.lens, ...r.dist, r.tour]) { expect(b.height).toBeGreaterThanOrEqual(43.5); expect(b.width).toBeGreaterThanOrEqual(43.5); }
      // the tour button sits beside the picture, level with it, and never on it (V5 toolbar)
      expect(r.tour.top).toBeGreaterThanOrEqual(r.view.top - 0.5);
      expect(r.tour.bottom).toBeLessThanOrEqual(r.view.bottom + 0.5);
      expect(r.tour.right <= r.view.left + 0.5 || r.tour.left >= r.view.right - 0.5, 'beside the picture').toBe(true);
      expect(r.view.height).toBeGreaterThan(110);
    });
  });
}
