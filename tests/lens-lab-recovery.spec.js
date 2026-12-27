// Lens Lab / vision simulator: every way the picture can fail ends in a clear, recoverable state — a retry, or the
// static non-WebGL comparison with the educational content — never a stuck "Loading" or a blank area.
// Failure paths F1–F7 and their exact conditions: docs/implementation/phase-2-final-closure/06_LENS_LAB_FINAL_RECOVERY.md
// Also: each of the five lens categories changes the rendered pixels (canvas readback).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { STRINGS } from '../src/vision-sim/i18n.js';

const H = '#simulator-host';
const HARNESS = 'vision-sim-preview.html';
const VS_CHUNK = /\/assets\/vision-sim-[^/]*\.js$/;
const PICTURE = /\/assets\/(pipeline|scenes)-[^/]*\.js$/;
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

function watchConsole(page) {
  const errors = [];
  // a 404 / aborted request is the condition under test; anything else logged as an error fails the test
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_|Failed to fetch dynamically/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}
let errors;
test.beforeEach(({ page }) => { errors = watchConsole(page); });
test.afterEach(() => { expect(errors, 'console errors').toEqual([]); });

const S = (page) => page.evaluate(() => window.__vsim.getState());
const C = (page) => page.evaluate(() => ({ ...window.__visionSimCounters }));
async function openHarness(page, query = 'lang=en') {
  await page.goto(`${HARNESS}?${query}`);
  await page.waitForFunction(() => window.__vsim && ['ready', 'fallback'].includes(window.__vsim.getState().state), null, { timeout: 30_000 });
}
/** Remount the harness simulator with test-only timings (options of the public mount API). */
const remount = (page, o) => page.evaluate(async (opts) => { window.__vsim.destroy(); window.__vsim = await window.__vsimMount(opts); return window.__vsim.getState().state; }, o);

test.describe('F1 · stale page after a deploy (old chunk names 404)', () => {
  test.use(phone);

  test('the tab reloads once to the current build; if that still fails, the retry message stays', async ({ page }) => {
    let navigations = 0;
    page.on('domcontentloaded', () => { navigations++; }); // full document loads only (not history.replaceState)
    await page.route(VS_CHUNK, (r) => r.fulfill({ status: 404, body: 'gone' }));
    // the server now sends HTML that points at a newer entry script (what a deploy does)
    await page.route(/\/en\/lens-lab\/(\?.*)?$/, async (r) => {
      if (r.request().resourceType() !== 'fetch') return r.continue();
      const res = await r.fetch();
      const body = (await res.text()).replace(/\/assets\/index-[\w-]+\.js/g, '/assets/index-NEWBUILD.js');
      return r.fulfill({ response: res, body });
    });
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded().catch(() => {}); // the reload may already be under way
    await expect.poll(() => navigations, { timeout: 30_000 }).toBe(2); // one reload, then …
    await page.locator('main h1').waitFor();
    await page.locator(H).scrollIntoViewIfNeeded();
    const err = page.locator(`${H} .vsim-load-error`);
    await expect(err).toBeVisible({ timeout: 30_000 }); // … the guard stops a loop and the retry message is shown
    await expect(err.locator('button')).toBeVisible();
    await page.waitForTimeout(1500);
    expect(navigations).toBe(2);
    expect(await page.evaluate(() => sessionStorage.getItem('stale-build-reload'))).toBe('/assets/index-NEWBUILD.js');
  });

  test('a 404 on the current build does not reload: message and a working retry', async ({ page }) => {
    let navigations = 0;
    page.on('domcontentloaded', () => { navigations++; }); // full document loads only (not history.replaceState)
    await page.route(VS_CHUNK, (r) => r.fulfill({ status: 404, body: 'gone' }));
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded();
    const err = page.locator(`${H} .vsim-load-error`);
    await expect(err).toBeVisible({ timeout: 30_000 });
    expect(navigations).toBe(1);
    await page.unroute(VS_CHUNK);
    await err.locator('button').tap();
    await page.waitForFunction((h) => document.querySelector(`${h} canvas`) && !document.querySelector(`${h} .vsim-loading:not([hidden])`), H, { timeout: 30_000 });
    await expect(err).toHaveCount(0);
  });
});

test.describe('F1b · Lens Lab comparison picture (desktop) chunk fails', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('the comparison slot explains and offers a retry that works', async ({ page }) => {
    await page.route(VS_CHUNK, (r) => r.abort('connectionfailed'));
    await page.goto('/en/lens-lab/');
    await page.locator('#lab').scrollIntoViewIfNeeded();
    await page.locator('#lens-lab-host [data-lens-lab-sim]').scrollIntoViewIfNeeded();
    const retry = page.locator('#lens-lab-host .llab-retry');
    await expect(retry).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('#lens-lab-host .llab-sim-status')).toContainText('could not load');
    await expect(page.locator('#lens-lab-host .llab-table')).toBeVisible(); // the written comparison stays
    await page.unroute(VS_CHUNK);
    await retry.click();
    await expect(page.locator('#lens-lab-host .llab canvas')).toHaveCount(1, { timeout: 30_000 });
    await expect(page.locator('#lens-lab-host .llab')).toHaveAttribute('data-sim', 'ready');
  });
});

// The connection drops: the script AND the stylesheet of a viewer fail. The build tool's <link> tags for them stay on the
// page, and a new try used to trip over them: no styles in any browser, and in Safari no new request for the script.
test.describe('F1c · the connection drops while a viewer downloads', () => {
  test.use(phone);
  const viewers = [
    { name: 'simulator', path: '/en/lens-lab/', files: /\/assets\/vision-sim-[^/]*\.(js|css)$/, area: H, again: `${H} .vsim-load-error button`, ready: `${H} canvas` },
    { name: 'Lens Lab', path: '/en/lens-lab/', files: /\/assets\/lens-lab-[^/]*\.(js|css)$/, area: '#lens-lab-host', again: '#lens-lab-host [data-feature-retry]', ready: '#lens-lab-host .llab' },
    { name: 'cataract walkthrough', path: '/en/procedures/cataract-surgery/', files: /\/assets\/cataract-sim-[^/]*\.(js|css)$/, area: '#cataract-3d-start', again: '#cataract-3d-start', status: '#cataract-3d .c3d-status', ready: '#cataract-3d-stage canvas' },
    { name: 'procedure viewer', path: '/en/procedures/icl/', files: /\/assets\/surgical-sim-[^/]*\.(js|css)$/, area: '#procedure-3d-start', again: '#procedure-3d-start', status: '#procedure-3d .c3d-status', ready: '#procedure-3d-stage canvas' },
  ];
  for (const v of viewers) {
    test(`${v.name}: Try again brings it back, with its styles, on the same page`, async ({ page }) => {
      let documents = 0, online = false;
      const asked = [];
      page.on('domcontentloaded', () => { documents++; });
      await page.route(v.files, (r) => {
        if (online) asked.push(`${r.request().resourceType()} ${r.request().url().split('.').pop()}`);
        return online ? r.continue() : r.abort('connectionfailed');
      });
      await page.goto(v.path);
      await page.locator(v.area).scrollIntoViewIfNeeded();
      const again = page.locator(v.again);
      if (v.status) { // these viewers start with the visitor's tap
        await again.tap();
        await expect(page.locator(v.status)).toContainText('could not', { timeout: 30_000 });
      }
      await expect(again).toBeVisible({ timeout: 30_000 });
      online = true;
      await again.tap();
      await expect(page.locator(v.ready).first()).toBeVisible({ timeout: 45_000 });
      expect(asked, 'the failed script is asked for with a plain request first (Safari)').toContain('fetch js');
      expect(asked, 'the stylesheet is asked for again').toContain('stylesheet css');
      const sheets = await page.evaluate((re) => [...document.styleSheets].filter((s) => new RegExp(re).test(s.href || '')).map((s) => s.cssRules.length > 0), v.files.source);
      expect(sheets).toEqual([true]);
      expect(documents, 'the page is not loaded again').toBe(1);
    });
  }

  test('procedure viewer: the file of the procedure itself fails (the viewer is there): Start asks for it again', async ({ page }) => {
    let online = false;
    const asked = [];
    await page.route(/\/assets\/icl-[^/]*\.js$/, (r) => { asked.push(r.request().resourceType()); return online ? r.continue() : r.abort('connectionfailed'); });
    await page.goto('/en/procedures/icl/');
    const start = page.locator('#procedure-3d-start');
    await start.scrollIntoViewIfNeeded();
    await start.tap();
    await expect(page.locator('#procedure-3d .c3d-status')).toContainText('could not', { timeout: 30_000 });
    online = true; asked.length = 0;
    await start.tap();
    await expect(page.locator('#procedure-3d-stage canvas').first()).toBeVisible({ timeout: 45_000 });
    expect(asked[0], 'a plain request comes first (Safari)').toBe('fetch');
  });

  test('a procedure page whose text cannot load opens at once, also while the repair of a viewer hangs', async ({ page }) => {
    let plain = 0;
    await page.route(/\/assets\/(vision-sim|content)-[^/]*\.js$/, (r) => {
      if (r.request().resourceType() === 'fetch' && ++plain) return undefined; // never answered
      return r.abort('connectionfailed');
    });
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded();
    await expect.poll(() => plain, { timeout: 15_000 }).toBeGreaterThan(0);
    await page.evaluate(() => document.querySelector('a[data-nav][href*="procedures/icl"], a[data-nav][href*="procedures/lens-implants"]').click());
    await expect(page).toHaveURL(/\/en\/procedures\/(icl|lens-implants)\//, { timeout: 5_000 });
  });

  test('a procedure page that arrives late does not replace the page chosen after it', async ({ page }) => {
    let release;
    const held = new Promise((r) => { release = r; });
    await page.route(/\/assets\/content-[^/]*\.js$/, async (r) => { await held; return r.continue(); });
    await page.goto('/en/procedures/');
    const asked = page.waitForRequest(/\/assets\/content-[^/]*\.js$/);
    await page.evaluate(() => document.querySelector('main a[data-nav][href$="en/procedures/icl/"]').click());
    await asked;
    await page.evaluate(() => document.querySelector('a[data-nav][href$="en/about/"]').click());
    await expect(page).toHaveURL(/\/en\/about\/$/);
    const arrived = page.waitForResponse(/\/assets\/content-[^/]*\.js$/);
    release();
    await (await arrived).finished();
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/en\/about\/$/);
  });

  test('Back to a procedure page that arrives late, then Forward: the page shown matches the address', async ({ page }) => {
    let held = null, release;
    await page.route(/\/assets\/content-[^/]*\.js$/, async (r) => { if (held) await held; return r.continue(); });
    await page.goto('/en/procedures/icl/');
    await page.evaluate(() => document.querySelector('a[data-nav][href$="en/about/"]').click());
    await expect(page).toHaveURL(/\/en\/about\/$/);
    held = new Promise((r) => { release = r; });
    await page.reload(); // the procedure text is not in memory any more
    const title = await page.locator('main h1').textContent();
    const asked = page.waitForRequest(/\/assets\/content-[^/]*\.js$/);
    await page.evaluate(() => history.back());
    await asked;
    await page.evaluate(() => history.forward());
    await expect(page).toHaveURL(/\/en\/about\/$/);
    const arrived = page.waitForResponse(/\/assets\/content-[^/]*\.js$/);
    release();
    await (await arrived).finished();
    await page.waitForTimeout(500);
    await expect(page.locator('main h1')).toHaveText(title);
  });

  test('only the styles of the simulator fail: it says so until they arrive, and the Lens Lab is not affected', async ({ page }) => {
    let online = false;
    await page.route(/\/assets\/vision-sim-[^/]*\.css$/, (r) => (online ? r.continue() : r.abort('connectionfailed')));
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded();
    const again = page.locator(viewers[0].again);
    await expect(again).toBeVisible({ timeout: 30_000 });
    await again.evaluate((b) => { b.dataset.old = '1'; });
    await again.tap();
    await expect(page.locator(`${viewers[0].again}:not([data-old])`)).toBeVisible({ timeout: 15_000 }); // never unstyled
    await expect(page.locator(`${H} canvas`)).toHaveCount(0);
    await page.locator('#lens-lab-host').scrollIntoViewIfNeeded();
    await expect(page.locator('#lens-lab-host .llab')).toBeVisible({ timeout: 30_000 });
    online = true;
    await again.tap();
    await expect(page.locator(viewers[0].ready).first()).toBeVisible({ timeout: 45_000 });
  });

  test('a failure remembered from before a page reload heals by itself (Safari)', async ({ page }) => {
    // the engine answers the import from its memory until a plain request for the file has succeeded
    let healed = false, scripts = 0;
    await page.route(VS_CHUNK, async (r) => {
      if (r.request().resourceType() === 'fetch') { healed = true; return r.continue(); }
      scripts++;
      return healed ? r.continue() : r.abort('connectionfailed');
    });
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded();
    await expect(page.locator(viewers[0].ready).first()).toBeVisible({ timeout: 45_000 }); // no tap was needed
    expect(healed).toBe(true);
    expect(scripts).toBeGreaterThan(1);
    await expect(page.locator(viewers[0].again)).toHaveCount(0);
  });

  test('a repair that hangs holds up nobody else, ends by itself, and the next try asks anew', async ({ page }) => {
    test.setTimeout(90_000);
    let mode = 'drop', plain = 0;
    await page.route(VS_CHUNK, (r) => {
      if (mode === 'online') return r.continue();
      if (r.request().resourceType() === 'fetch' && ++plain) return undefined; // never answered
      return r.abort('connectionfailed');
    });
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded();
    await expect.poll(() => plain, { timeout: 15_000 }).toBeGreaterThan(0); // the simulator's repair hangs now
    await page.locator('#lens-lab-host').scrollIntoViewIfNeeded();
    await expect(page.locator('#lens-lab-host .llab')).toBeVisible({ timeout: 8_000 }); // the Lens Lab does not wait for it
    const again = page.locator(viewers[0].again);
    await expect(again).toBeVisible({ timeout: 25_000 });
    mode = 'online';
    await again.tap();
    await expect(page.locator(viewers[0].ready).first()).toBeVisible({ timeout: 20_000 });
  });

  test('still offline: the message returns, and a later try works', async ({ page }) => {
    let online = false;
    await page.route(viewers[0].files, (r) => (online ? r.continue() : r.abort('internetdisconnected')));
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded();
    const again = page.locator(viewers[0].again);
    await expect(again).toBeVisible({ timeout: 30_000 });
    for (let i = 0; i < 2; i++) {
      await again.evaluate((b) => { b.dataset.old = '1'; });
      await again.tap();
      await expect(page.locator(`${viewers[0].again}:not([data-old])`)).toBeVisible({ timeout: 15_000 }); // a new message
    }
    online = true;
    await again.tap();
    await expect(page.locator(viewers[0].ready).first()).toBeVisible({ timeout: 45_000 });
  });

  for (const v of viewers.slice(2)) {
    test(`${v.name}: a tab from before a deploy loads the page once more, then Start works`, async ({ page }) => {
      let documents = 0;
      page.on('domcontentloaded', () => { documents++; });
      await page.route(v.files, (r) => (documents < 2 ? r.fulfill({ status: 404, body: 'gone' }) : r.continue()));
      await page.route(new RegExp(`${v.path}(\\?.*)?$`), async (r) => {
        if (r.request().resourceType() !== 'fetch') return r.continue();
        const res = await r.fetch();
        return r.fulfill({ response: res, body: (await res.text()).replace(/\/assets\/index-[\w-]+\.js/g, '/assets/index-NEWBUILD.js') });
      });
      await page.goto(v.path);
      await page.locator(v.again).scrollIntoViewIfNeeded();
      await page.locator(v.again).tap();
      await expect.poll(() => documents, { timeout: 15_000 }).toBe(2);
      await page.locator('main h1').waitFor();
      await page.locator(v.again).scrollIntoViewIfNeeded();
      await page.locator(v.again).tap();
      await expect(page.locator(v.ready).first()).toBeVisible({ timeout: 45_000 });
      expect(documents).toBe(2);
    });
  }
});

test.describe('F2 · WebGL 2 unavailable', () => {
  test.use(phone);
  test('the public page shows the static comparison with the educational content, no retry, no spinner', async ({ page }) => {
    await page.addInitScript(() => {
      const o = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/i.test(t) ? null : o.call(this, t, ...r); };
    });
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded();
    const fb = page.locator(`${H} .vsim-fallback`);
    await expect(fb).toBeVisible({ timeout: 30_000 });
    await expect(fb.locator('svg[role="img"]')).toBeVisible();
    await expect(fb).toContainText('Trifocal');
    await expect(fb).toContainText(STRINGS.en.lenses.edof.name);
    await expect(fb.locator('[data-vsim-reload]')).toHaveCount(0); // a retry cannot help here
    await expect(page.locator(`${H} .vsim-loading`)).toBeHidden();
    await expect(page.locator(`${H} .vsim-disclaimer`)).toBeVisible();
    await expect(page.locator(`${H} canvas`)).toHaveCount(0);
  });

  // The lens names took the dark band's light ink on the light card (1.13:1), in every browser without WebGL (2026-12-27).
  for (const [theme, lang] of [['light', 'en'], ['light', 'ar'], ['dark', 'en']]) {
    test(`the static comparison is readable: text contrast (${theme}, ${lang})`, async ({ page }) => {
      await page.addInitScript((t) => {
        localStorage.setItem('theme', t);
        const o = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (k, ...r) { return /webgl/i.test(k) ? null : o.call(this, k, ...r); };
      }, theme);
      await page.goto(lang === 'en' ? '/en/lens-lab/' : '/lens-lab/');
      await page.locator(H).scrollIntoViewIfNeeded();
      const names = page.locator(`${H} .vsim-lens-list strong`);
      await expect(names).toHaveCount(7, { timeout: 30_000 });
      // each name in the card's own ink, whatever axe can or cannot decide
      expect(await names.evaluateAll((xs) => xs.filter((x) => getComputedStyle(x).color !== getComputedStyle(x.parentElement).color).length)).toBe(0);
      const r = await new AxeBuilder({ page }).include(`${H} .vsim-fallback`).withRules(['color-contrast']).analyze();
      expect(r.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')))).toEqual([]);
      expect(r.passes.length).toBe(1);
    });
  }
});

test.describe('F3 · shader compile / link failure', () => {
  test('the GPU rejects a shader: static comparison instead of a blank picture, no console error', async ({ page }) => {
    await page.addInitScript(() => {
      const o = WebGL2RenderingContext.prototype.getProgramParameter;
      WebGL2RenderingContext.prototype.getProgramParameter = function (p, pname) { return pname === this.LINK_STATUS ? false : o.call(this, p, pname); };
    });
    await openHarness(page);
    expect(await S(page)).toMatchObject({ state: 'fallback', webgl: false, fallbackReason: 'shader-error' });
    await expect(page.locator('.vsim-fallback svg[role="img"]')).toBeVisible();
    await expect(page.locator('.vsim-fallback [data-vsim-reload]')).toHaveCount(0);
    await expect(page.locator('.vsim-loading')).toBeHidden();
    expect(await C(page)).toMatchObject({ renderers: 0, rafLoops: 0, renderTargets: 0 });
  });
});

test.describe('F4 · WebGL context lost', () => {
  test('not restored in time: static comparison with a retry; the retry brings the picture back without leaks', async ({ page }) => {
    await openHarness(page);
    expect(await remount(page, { restoreTimeoutMs: 1500 })).toBe('ready');
    const before = await C(page);
    await page.evaluate(() => window.__visionSim.renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
    await expect.poll(async () => (await S(page)).state).toBe('error');
    await expect(page.locator('.vsim-note')).toBeVisible();
    await expect.poll(async () => (await S(page)).state, { timeout: 10_000 }).toBe('fallback');
    expect((await S(page)).fallbackReason).toBe('context-not-restored');
    const again = page.locator('.vsim-fallback [data-vsim-reload]');
    await expect(again).toBeVisible();
    await again.click();
    await expect.poll(async () => (await S(page)).state, { timeout: 15_000 }).toBe('ready');
    await expect(page.locator('.vsim--fallback')).toHaveCount(0);
    const px = await page.evaluate(() => window.__visionSim.sample());
    expect(px.uniqueColors).toBeGreaterThan(150);
    await page.evaluate(() => window.scrollTo(0, 0)); // the tall fallback had scrolled the picture away; its loop pauses off screen
    await expect.poll(async () => (await C(page)).rafLoops).toBe(before.rafLoops);
    const after = await C(page);
    expect(after).toMatchObject({ renderers: before.renderers, rafLoops: before.rafLoops, observers: before.observers, live: 1 });
  });
});

test.describe('F5 · navigation interrupts the start', () => {
  test.use(phone);
  test('leaving while the picture code loads, then coming back: one WebGL context, a working picture', async ({ page }) => {
    await page.addInitScript(() => {
      const o = HTMLCanvasElement.prototype.getContext; const live = new Set(); window.__gl = live;
      HTMLCanvasElement.prototype.getContext = function (t, ...r) { const c = o.call(this, t, ...r); if (c && /webgl/i.test(t) && this.isConnected !== undefined) { live.add(c); this.addEventListener('webglcontextlost', () => live.delete(c)); } return c; };
    });
    let release; const gate = new Promise((r) => { release = r; });
    await page.route(PICTURE, async (r) => { await gate; await r.continue(); });
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded();
    await expect(page.locator(`${H} .vsim-loading`)).toBeVisible({ timeout: 30_000 });
    await page.evaluate(() => document.querySelector('a[data-nav][href$="about/"]').click()); // client-side navigation
    await page.waitForURL(/\/en\/about\/$/);
    release();
    await page.waitForTimeout(800);
    await page.goBack();
    await page.waitForURL(/\/en\/lens-lab\//);
    await page.locator(H).scrollIntoViewIfNeeded();
    await page.waitForFunction((h) => document.querySelector(`${h} canvas`) && !document.querySelector(`${h} .vsim-loading:not([hidden])`), H, { timeout: 30_000 });
    // only live contexts count: the probe canvas of hasWebGL2() and the abandoned start are released
    await expect.poll(() => page.evaluate(() => [...window.__gl].filter((c) => !c.isContextLost()).length)).toBeLessThanOrEqual(1);
  });
});

test.describe('F6 · slow or stalled network', () => {
  test('picture code that never arrives ends in the static comparison with a retry, which works once it arrives', async ({ page }) => {
    // the harness's own first mount waits on the same stalled download; ours replaces it on the same host
    let release; const gate = new Promise((r) => { release = r; });
    await page.route(PICTURE, async (r) => { await gate; await r.continue(); });
    await page.goto(`${HARNESS}?lang=en`);
    await page.waitForFunction(() => window.__vsimModule && window.__vsimHost);
    const st = await page.evaluate(async () => { window.__mine = await window.__vsimModule.mount(window.__vsimHost, { lang: 'en', debug: true, loadTimeoutMs: 1500 }); return window.__mine.getState(); });
    expect(st).toMatchObject({ state: 'fallback', fallbackReason: 'load-timeout' });
    await expect(page.locator('.vsim-loading')).toBeHidden();
    const again = page.locator('.vsim-fallback [data-vsim-reload]');
    await expect(again).toBeVisible();
    await expect(page.locator('.vsim-fallback svg[role="img"]')).toBeVisible();
    release();
    await again.click();
    await expect.poll(() => page.evaluate(() => window.__mine.getState().state), { timeout: 30_000 }).toBe('ready');
    await expect(page.locator('.vsim canvas')).toHaveCount(1);
  });
});

test.describe('F6b · stalled chunk AND stalled HTML check', () => {
  test.use(phone);
  test('the stale-build check gives up on its own: the retry message still appears', async ({ page }) => {
    test.setTimeout(90_000);
    await page.route(VS_CHUNK, () => { /* never answered: a stalled connection */ });
    await page.route(/\/en\/lens-lab\/(\?.*)?$/, (r) => (r.request().resourceType() === 'fetch' ? undefined : r.continue())); // the HTML check stalls too
    await page.goto('/en/lens-lab/');
    await page.locator(H).scrollIntoViewIfNeeded();
    // 20 s chunk timeout + at most ~4 s for the HTML check, then the retry message (never an endless "Loading")
    const err = page.locator(`${H} .vsim-load-error`);
    await expect(err).toBeVisible({ timeout: 40_000 });
    await expect(err.locator('button')).toBeVisible();
  });
});

test.describe('lens categories change the rendered picture', () => {
  test('near-layer defocus is intact: the phone at 40 cm is clearly blurred for a far-set monofocal', async ({ page }) => {
    await openHarness(page, 'lang=en&d=6');
    const PHONE = { x: 0.66, y: 0.05, w: 0.18, h: 0.38 }; // drawing-buffer fractions, origin bottom-left (whole scene)
    const edge = {};
    for (const lens of ['monofocal', 'trifocal']) {
      await page.evaluate((l) => window.__vsim.setLens(l), lens);
      edge[lens] = (await page.evaluate((r) => window.__visionSim.sample(r), PHONE)).edgeEnergy;
    }
    // measured 2026-11-25 (1280×720 harness, ANGLE/D3D11): monofocal 1.27, trifocal 1.84 → ratio 0.69
    expect(edge.monofocal, JSON.stringify(edge)).toBeLessThan(edge.trifocal * 0.75);
    expect(edge.monofocal, 'absolute bound: 2.5 D of defocus must stay visibly blurred').toBeLessThan(1.45);
  });

  test('all five categories render differently; toric corrects the astigmatism the others keep', async ({ page }) => {
    await openHarness(page, 'lang=en&cyl=1.5&axis=90&d=0.65');
    const stats = {};
    for (const lens of ['monofocal', 'enhanced', 'edof', 'trifocal', 'toric']) {
      await page.evaluate((l) => window.__vsim.setLens(l), lens);
      stats[lens] = await page.evaluate(() => window.__visionSim.sample());
    }
    const keys = Object.values(stats).map((s) => `${s.mean.toFixed(2)}|${s.edgeEnergy.toFixed(3)}`);
    expect(new Set(keys).size, JSON.stringify(stats)).toBe(5);
    // far, with 1.5 D of corneal astigmatism (axis 90: blur across vertical edges, which the readback's horizontal
    // gradient measures): the toric version is sharper than the same design without it
    await page.evaluate(() => window.__vsim.setDistance(6));
    const edge = {};
    for (const lens of ['monofocal', 'toric', 'edof', 'edof-toric']) {
      await page.evaluate((l) => window.__vsim.setLens(l), lens);
      edge[lens] = (await page.evaluate(() => window.__visionSim.sample({ x: 0.3, y: 0.55, w: 0.6, h: 0.4 }))).edgeEnergy;
    }
    expect(edge.toric).toBeGreaterThan(edge.monofocal * 1.05);
    expect(edge['edof-toric']).toBeGreaterThan(edge.edof * 1.05);
  });

  test('a lens change cross-fades on screen but the finished frame is deterministic', async ({ page }) => {
    await openHarness(page, 'lang=en&d=0.4');
    const a = await page.evaluate(() => window.__visionSim.sample());
    await page.evaluate(() => window.__vsim.setLens('trifocal'));
    await page.waitForTimeout(400);
    await page.evaluate(() => window.__vsim.setLens('monofocal'));
    const b = await page.evaluate(() => window.__visionSim.sample());
    expect(b).toEqual(a);
  });
});
