// Procedure simulators, surgery-v3: the instruments drawn in every stage and the instrument inspector.
//  - pure: the catalogue (bilingual names and purposes, no settings), every stage's list refers to real instruments,
//    every instrument builds into a real, eye-scaled model with its tip at its origin
//  - rendered: in every stage of every technique, each instrument the stage names is on screen at some moment of the
//    stage, and no other instrument ever is; the inspector opens and closes accessibly, lists the stage's instruments,
//    draws its preview with the viewer's own renderer (no new WebGL context), works in Arabic, on a phone and without WebGL
import { test, expect } from '@playwright/test';

const MODS = { 'lens-implants': 'iol', icl: 'icl', 'laser-vision-correction': 'laser', 'keratoconus-cxl': 'keratoconus-cxl', 'corneal-transplant': 'corneal-transplant', 'intravitreal-injections': 'intravitreal' };
const SLUGS = Object.keys(MODS);

async function open(page, slug, { lang = 'en', width = 1366, height = 900 } = {}) {
  await page.setViewportSize({ width, height });
  await page.goto(lang === 'en' ? `/en/procedures/${slug}/` : `/procedures/${slug}/`);
  await page.locator('#procedure-3d-start').click();
  await expect.poll(() => page.evaluate(() => window.__procedureSim && window.__procedureSim.getState().state), { timeout: 25_000 }).toBe('ready');
}
const S = (page) => page.evaluate(() => window.__procedureSim.getState());

test('instrument catalogue: bilingual names and purposes, no operative settings; every stage list names real instruments (pure)', async () => {
  const { CATALOGUE } = await import('../src/surgical-sim/anatomy/instruments.js');
  const ids = Object.keys(CATALOGUE);
  expect(ids.length).toBeGreaterThanOrEqual(12);
  for (const id of ids) {
    const c = CATALOGUE[id];
    for (const k of ['name', 'purpose']) for (const l of ['ar', 'en']) {
      expect(c[k][l], `${id} ${k} ${l}`).toBeTruthy();
      // generic education only: no sizes, gauges, powers, durations or percentages
      expect(c[k][l], `${id} ${k} ${l}`).not.toMatch(/\d+(\.\d+)?\s*(mm|µm|um|mw|mj|nm|%|°|g\b|gauge|sec|s\b|min|seconds|minutes)/i);
    }
    expect(c.purpose.ar).toMatch(/[؀-ۿ]/);
  }
  let named = 0;
  for (const m of Object.values(MODS)) {
    const def = (await import(`../src/surgical-sim/procedures/${m}.js`)).default;
    expect(def.tools, `${m} lists its instruments`).toBeTruthy();
    for (const [variant, map] of Object.entries(def.tools)) {
      const stageIds = def.stages(variant === '*' ? undefined : variant).map((s) => s.id);
      for (const [stageId, list] of Object.entries(map)) {
        expect(stageIds, `${m} ${variant}: ${stageId} is a stage`).toContain(stageId);
        for (const id of list) { expect(ids, `${m} ${variant} ${stageId}: ${id}`).toContain(id); named++; }
      }
    }
  }
  expect(named).toBeGreaterThanOrEqual(16);
});

test('every instrument builds into a detailed, eye-scaled model with its working tip at its origin (pure)', async () => {
  const THREE = await import('three');
  const { CATALOGUE, instrumentMaterials } = await import('../src/surgical-sim/anatomy/instruments.js');
  const M = instrumentMaterials();
  for (const [id, c] of Object.entries(CATALOGUE)) {
    const r = c.build(M);
    let tris = 0, meshes = 0;
    r.object.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3; } });
    expect(meshes, `${id}: built from several parts`).toBeGreaterThanOrEqual(3);
    expect(tris, `${id}: not a primitive`).toBeGreaterThan(900);
    const b = new THREE.Box3().setFromObject(r.object);
    const len = b.max.z - b.min.z, wide = Math.max(b.max.x - b.min.x, b.max.y - b.min.y);
    expect(len, `${id}: hand-held or device length in mm`).toBeGreaterThan(10);
    expect(len, `${id}: length in mm`).toBeLessThan(90);
    expect(wide, `${id}: width in mm`).toBeLessThan(25);
    expect(b.min.z, `${id}: the working tip is at the origin, the body along +Z`).toBeGreaterThan(-3.5);
  }
});

for (const slug of SLUGS) {
  test(`instruments ${slug}: each stage shows the instruments it names, at some moment of the stage, and no others`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await open(page, slug);
    const report = await page.evaluate(() => {
      const sim = window.__procedureSim, out = [];
      const variants = [...document.querySelectorAll('[data-variant]')].map((b) => b.dataset.variant);
      for (const v of variants.length ? variants : [null]) {
        if (v) sim.setVariant(v);
        const n = sim.getState().stageCount, ends = [];
        for (let i = 0; i < n; i++) { sim.setStage(i); ends.push(sim.getState().progress); }
        for (let i = 0; i < n; i++) {
          const a = i ? ends[i - 1] : 0, b = ends[i];
          sim.setStage(i);
          const named = sim.getState().instruments.stage, seen = new Set();
          for (let k = 1; k < 40; k++) { sim.seek(a + ((b - a) * k) / 40); sim.getState().instruments.visible.forEach((x) => seen.add(x)); }
          out.push({ v, i, id: sim.getState().stageId, named, seen: [...seen] });
        }
      }
      return out;
    });
    expect(report.length).toBeGreaterThan(3);
    let shown = 0;
    for (const r of report) {
      for (const id of r.named) expect(r.seen, `${slug} ${r.v || ''} ${r.id}: ${id} on screen`).toContain(id);
      for (const id of r.seen) expect(r.named, `${slug} ${r.v || ''} ${r.id}: ${id} is not named for this stage`).toContain(id);
      shown += r.named.length;
    }
    expect(shown, `${slug} draws at least one instrument`).toBeGreaterThan(0);
    // the end of every stage (what a chosen stage shows) is deterministic and free of instruments in flight
    const again = await page.evaluate(() => { const sim = window.__procedureSim; sim.setStage(0); const x = JSON.stringify(sim.getState().probe); sim.setStage(1); sim.setStage(0); return x === JSON.stringify(sim.getState().probe); });
    expect(again).toBe(true);
    expect(errors).toEqual([]);
  });
}

test.describe('instrument tips in the stage camera frame', () => {
  test.use({ reducedMotion: 'reduce' }); // every stage camera is reached at once
  for (const slug of SLUGS) {
    test(`camera ${slug}: in each stage, the working tip of every instrument it names is inside the frame at some moment, and an instrument is only shown or hidden while its working tip is outside the frame`, async ({ page }) => {
      await open(page, slug);
      const variants = await page.locator('[data-variant]').evaluateAll((els) => els.map((e) => e.dataset.variant));
      let checked = 0;
      for (const v of variants.length ? variants : [null]) {
        if (v) await page.evaluate((id) => window.__procedureSim.setVariant(id), v);
        const ends = await page.evaluate(() => { const sim = window.__procedureSim, out = []; for (let i = 0; i < sim.getState().stageCount; i++) { sim.setStage(i); out.push(sim.getState().progress); } return out; });
        for (let i = 0; i < ends.length; i++) {
          await page.evaluate((k) => window.__procedureSim.setStage(k), i);
          await page.waitForTimeout(80);
          const r = await page.evaluate(([a, b]) => {
            const sim = window.__procedureSim, seen = new Set(), pops = [];
            let prev = null;
            for (let k = 1; k < 80; k++) {
              sim.seek(a + ((b - a) * k) / 80);
              const t = sim.getState().instruments;
              t.inView.forEach((x) => seen.add(x));
              // no pop-in / pop-out: an instrument only appears or disappears while its tip is outside the frame
              if (prev) {
                for (const x of t.visible) if (!prev.visible.includes(x) && t.inView.includes(x)) pops.push(`${x} appears in view at ${k}/80`);
                for (const x of prev.visible) if (!t.visible.includes(x) && prev.inView.includes(x)) pops.push(`${x} vanishes in view at ${k}/80`);
              }
              prev = t;
            }
            const st = sim.getState();
            return { id: st.stageId, named: st.instruments.stage, seen: [...seen], pops };
          }, [i ? ends[i - 1] : 0, ends[i]]);
          expect(r.pops, `${slug} ${v || ''} ${r.id}`).toEqual([]);
          for (const id of r.named) { expect(r.seen, `${slug} ${v || ''} ${r.id}: the tip of ${id} is in the frame`).toContain(id); checked++; }
        }
      }
      expect(checked).toBeGreaterThan(0);
    });
  }
});

test('inspector: hidden by default; opens as a modal dialog listing the stage instruments with both names; focus trap, Esc and focus restore', async ({ page }) => {
  await page.addInitScript(() => {
    window.__glContexts = 0;
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { const c = orig.call(this, type, ...rest); if (c && /webgl/.test(type)) window.__glContexts++; return c; };
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await open(page, 'icl');
  const dlg = page.locator('.ssim-insp');
  await expect(dlg).not.toBeVisible();
  expect(await page.locator('.ssim').getAttribute('data-inspector')).toBeNull();
  await page.evaluate(() => window.__procedureSim.setStage('insert'));
  const btn = page.locator('.ssim-insp-open');
  await expect(btn).toBeVisible();
  await expect(btn).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(btn).toHaveAttribute('aria-label', /Instruments \(1\)/);
  const gl0 = await page.evaluate(() => window.__glContexts);
  await btn.focus();
  await page.keyboard.press('Enter');
  await expect(dlg).toBeVisible();
  expect(await dlg.evaluate((d) => d.open && d.matches(':modal'))).toBe(true);
  await expect(dlg.locator('.ssim-insp-title')).toHaveText('Instruments used');
  // this stage's instrument first, the rest of the procedure after it; English name with the Arabic one beside it
  await expect(dlg.locator('[data-group="stage"] [data-inst]')).toHaveCount(1);
  await expect(dlg.locator('[data-group="stage"] .ssim-insp-name')).toHaveText('ICL injector and cartridge');
  await expect(dlg.locator('[data-group="stage"] .ssim-insp-alt')).toHaveAttribute('lang', 'ar');
  await expect(dlg.locator('[data-group="procedure"] [data-inst="manipulator"]')).toHaveCount(1);
  expect(await page.evaluate(() => document.activeElement.dataset.inst)).toBe('iclInjector');
  // the preview is drawn (through the viewer's renderer) and is not blank
  await expect.poll(async () => (await S(page)).instruments.preview?.renders || 0).toBeGreaterThan(0);
  const variance = await page.evaluate(() => {
    const c = document.querySelector('.ssim-insp-canvas'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0, s = 0, s2 = 0; for (let k = 0; k < d.length; k += 16) { const y = d[k] + d[k + 1] + d[k + 2]; n++; s += y; s2 += y * y; }
    return s2 / n - (s / n) ** 2;
  });
  expect(variance, 'the preview shows an object, not a flat colour').toBeGreaterThan(50);
  // choosing another instrument shows it; drag and keys turn it
  await dlg.locator('[data-inst="manipulator"]').click();
  await expect.poll(async () => (await S(page)).instruments.preview.id).toBe('manipulator');
  await expect(dlg.locator('[data-inst="manipulator"]')).toHaveAttribute('aria-pressed', 'true');
  await dlg.locator('.ssim-insp-canvas').focus();
  const r0 = (await S(page)).instruments.preview.renders;
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await S(page)).instruments.preview.renders).toBeGreaterThan(r0);
  await dlg.locator('[data-zoom="in"]').click();
  await expect.poll(async () => (await S(page)).instruments.preview.zoom).toBeGreaterThan(0);
  // no second WebGL context, still one viewer canvas
  expect(await page.evaluate(() => window.__glContexts)).toBe(gl0);
  await expect(page.locator('.ssim-canvas-host canvas')).toHaveCount(1);
  // focus stays inside the dialog
  for (let k = 0; k < 12; k++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('.ssim-insp'))).toBe(true);
  }
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => !!document.activeElement.closest('.ssim-insp'))).toBe(true);
  // every step is made by the page, not only the wrap: Safari on a Mac leaves buttons out of its own Tab order
  expect(await page.evaluate(() => {
    const items = [...document.querySelectorAll('.ssim-insp button, .ssim-insp canvas[tabindex]')].filter((el) => !el.hidden && !el.disabled && el.offsetParent !== null);
    const press = (shiftKey) => { const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }); document.activeElement.dispatchEvent(e); return [e.defaultPrevented, items.indexOf(document.activeElement)]; };
    items[0].focus();
    return [press(false), press(true)];
  })).toEqual([[true, 1], [true, 0]]);
  // Esc closes it, focus returns to the button, the viewer keeps working and the preview is released
  await page.keyboard.press('Escape');
  await expect(dlg).not.toBeVisible();
  expect(await page.evaluate(() => document.activeElement.classList.contains('ssim-insp-open'))).toBe(true);
  expect((await S(page)).instruments.preview).toBeNull();
  expect((await S(page)).expanded).toBe(false);
  // the close button works the same way
  await btn.click();
  await expect(dlg).toBeVisible();
  await dlg.locator('.ssim-insp-close').click();
  await expect(dlg).not.toBeVisible();
  expect(await page.evaluate(() => document.activeElement.classList.contains('ssim-insp-open'))).toBe(true);
  expect(await page.evaluate(() => window.__glContexts)).toBe(gl0);
  expect(errors).toEqual([]);
});

test('inspector: only a true backdrop click closes it (not the dialog padding, not a drag that ends outside)', async ({ page }) => {
  await open(page, 'laser-vision-correction');
  await page.evaluate(() => window.__procedureSim.setStage('flap'));
  const dlg = page.locator('.ssim-insp');
  await page.locator('.ssim-insp-open').click();
  await expect(dlg).toBeVisible();
  const r = await dlg.boundingBox();
  const pad = { x: r.x + 8, y: r.y + r.height / 2 };
  // the point is the dialog's own padding (the dialog element itself, inside its box)
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.classList.contains('ssim-insp'), pad)).toBe(true);
  await page.mouse.click(pad.x, pad.y);
  await expect(dlg).toBeVisible();
  // a press in the padding released on the backdrop (a drag or text selection) keeps it open
  await page.mouse.move(pad.x, pad.y); await page.mouse.down(); await page.mouse.move(4, 4, { steps: 4 }); await page.mouse.up();
  await expect(dlg).toBeVisible();
  // a press and release on the backdrop closes it, and releases the preview
  await page.mouse.click(4, 4);
  await expect(dlg).not.toBeVisible();
  expect((await S(page)).instruments.preview).toBeNull();
  await expect(page.locator('.ssim-insp-canvas')).toHaveCount(0);
});

test('inspector: the browser Back button closes it and stays on the page; closing it any other way returns its history entry', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await open(page, 'icl');
  await page.evaluate(() => window.__procedureSim.setStage('insert'));
  const startUrl = page.url();
  const dlg = page.locator('.ssim-insp');
  const btn = page.locator('.ssim-insp-open');
  await btn.click();
  await expect(dlg).toBeVisible();
  expect(await page.evaluate(() => history.state && history.state.ssimInsp)).toBeTruthy();
  // Back: the dialog closes, cleans up and gives focus back; the page and its 3D view stay
  await page.evaluate(() => history.back());
  await expect(dlg).not.toBeVisible();
  expect(page.url()).toBe(startUrl);
  await expect(page.locator('.ssim')).toBeVisible();
  expect(await page.locator('.ssim').getAttribute('data-inspector')).toBeNull();
  expect((await S(page)).instruments.preview).toBeNull();
  await expect(page.locator('.ssim-insp-canvas')).toHaveCount(0);
  await expect(btn).toBeFocused();
  expect((await S(page)).state).toBe('ready');
  // closed with Esc, the close button or the backdrop: its entry is removed again, so the next Back leaves the page as usual
  for (const how of ['esc', 'button', 'backdrop']) {
    await btn.click();
    await expect(dlg).toBeVisible();
    if (how === 'esc') await page.keyboard.press('Escape');
    else if (how === 'button') await page.locator('.ssim-insp-close').click();
    else await page.mouse.click(4, 4);
    await expect(dlg).not.toBeVisible();
    await page.waitForFunction(() => !(history.state && history.state.ssimInsp));
    expect(page.url()).toBe(startUrl);
  }
  // re-opened after Back: Back closes it again (the entry is pushed once per opening)
  await btn.click();
  await expect(dlg).toBeVisible();
  await page.goBack();
  await expect(dlg).not.toBeVisible();
  expect(page.url()).toBe(startUrl);
  expect(errors).toEqual([]);
});

test('inspector inside the site (client-side pages): after closing, Back leaves the page; a jump back past the open dialog lands on the page chosen, with no extra step back', async ({ page }) => {
  await page.addInitScript(() => {
    window.__backs = 0;
    const orig = History.prototype.back;
    History.prototype.back = function () { window.__backs++; return orig.call(this); };
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/en/');
  await expect(page.locator('main[data-page]')).toBeVisible();
  const home = page.url();
  // reach the ICL page the way a visitor does: an internal link, handled by the site's own router (same document)
  const toIcl = async () => {
    await page.evaluate(() => {
      const a = document.createElement('a');
      a.href = new URL('/en/procedures/icl/', location.href).href; a.dataset.nav = ''; a.textContent = 'ICL';
      document.body.append(a); a.click(); a.remove();
    });
    await expect(page).toHaveURL(/\/en\/procedures\/icl\/$/);
    await page.locator('#procedure-3d-start').click();
    await expect.poll(() => page.evaluate(() => window.__procedureSim && window.__procedureSim.getState().state), { timeout: 25_000 }).toBe('ready');
    await page.evaluate(() => window.__procedureSim.setStage('insert'));
  };
  const dlg = page.locator('.ssim-insp');
  await toIcl();
  // closed with Esc: its entry is removed, so the next Back leaves the ICL page for the home page
  await page.locator('.ssim-insp-open').click();
  await expect(dlg).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dlg).not.toBeVisible();
  await page.waitForFunction(() => !(history.state && history.state.ssimInsp));
  await page.goBack();
  await expect(page).toHaveURL(home);
  // open again, then jump two entries back at once (as from the Back button's history list): the router leaves the
  // page and tears the simulator down with the dialog still open; closing must not step back a further page
  await toIcl();
  await page.locator('.ssim-insp-open').click();
  await expect(dlg).toBeVisible();
  await page.evaluate(() => { window.__backs = 0; history.go(-2); });
  await expect(page).toHaveURL(home);
  await expect(page.locator('.ssim')).toHaveCount(0);
  expect(await page.evaluate(() => window.__backs)).toBe(0);
  expect(errors).toEqual([]);
});

test('inspector: closing releases its GPU geometry and stops the preview drawing; closing the dialog any other way cleans up too', async ({ page }) => {
  await open(page, 'corneal-transplant');
  await page.evaluate(() => { window.__procedureSim.setVariant('pk'); window.__procedureSim.setStage('stitches'); });
  // wait until the scene (and the background shader warm-up) has settled
  let geo0 = -1;
  await expect.poll(async () => { const g = (await S(page)).render.geometries; const same = g === geo0; geo0 = g; return same; }, { intervals: [400, 400, 400, 600, 800, 1000] }).toBe(true);
  await page.locator('.ssim-insp-open').click();
  await expect.poll(async () => (await S(page)).instruments.preview?.renders || 0).toBeGreaterThan(0);
  await page.locator('.ssim-insp [data-inst="trephine"]').click();
  await expect.poll(async () => (await S(page)).instruments.preview.id).toBe('trephine');
  await expect.poll(async () => (await S(page)).render.geometries).toBeGreaterThan(geo0);
  await page.locator('.ssim-insp-close').click();
  await expect(page.locator('.ssim-insp')).not.toBeVisible();
  expect((await S(page)).render.geometries).toBe(geo0);
  const f0 = (await S(page)).instruments.previewFrames;
  expect(f0).toBeGreaterThan(0);
  await page.waitForTimeout(700);
  expect((await S(page)).instruments.previewFrames, 'no preview frame after close').toBe(f0);
  // closed by script (dialog.close(), as another component might): the same clean-up runs and focus comes back
  await page.locator('.ssim-insp-open').click();
  await expect.poll(async () => (await S(page)).instruments.preview?.renders || 0).toBeGreaterThan(0);
  await page.evaluate(() => document.querySelector('.ssim-insp').close());
  await expect.poll(async () => (await S(page)).instruments.preview).toBeNull();
  await expect(page.locator('.ssim-insp-canvas')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement.classList.contains('ssim-insp-open'))).toBe(true);
  expect((await S(page)).render.geometries).toBe(geo0);
  // and it opens again normally
  await page.locator('.ssim-insp-open').click();
  await expect(page.locator('.ssim-insp')).toBeVisible();
  await expect(page.locator('.ssim-insp-canvas')).toHaveCount(1);
  await expect(page.locator('.ssim-insp-canvas')).toHaveAttribute('aria-describedby', /insp-hint$/);
  expect(await page.evaluate(() => { const c = document.querySelector('.ssim-insp-canvas'); return document.getElementById(c.getAttribute('aria-describedby'))?.textContent; })).toMatch(/turn/i);
  await page.keyboard.press('Escape');
});

test('inspector: every procedure lists its own instruments; a stage without instruments says so', async ({ page }) => {
  for (const slug of SLUGS) {
    await open(page, slug);
    const variants = await page.locator('[data-variant]').evaluateAll((els) => els.map((e) => e.dataset.variant));
    for (const v of variants.length ? variants : [null]) {
      if (v) await page.evaluate((id) => window.__procedureSim.setVariant(id), v);
      const st = await S(page);
      const all = st.instruments.procedure;
      if (!all.length) { await expect(page.locator('.ssim-insp-open')).toBeHidden(); continue; }
      await page.evaluate(() => window.__procedureSim.setStage(0));
      await page.locator('.ssim-insp-open').click();
      const listed = await page.locator('.ssim-insp [data-inst]').evaluateAll((els) => els.map((e) => e.dataset.inst));
      expect(listed.sort(), `${slug} ${v || ''}`).toEqual([...all].sort());
      const first = await S(page);
      if (!first.instruments.stage.length) await expect(page.locator('.ssim-insp-none')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('.ssim-insp')).not.toBeVisible();
    }
  }
});

test('inspector in Arabic: right-to-left, Arabic names first with the English beside them', async ({ page }) => {
  await open(page, 'corneal-transplant', { lang: 'ar' });
  await page.evaluate(() => window.__procedureSim.setStage('remove'));
  await expect(page.locator('.ssim-insp-open-t')).toHaveText('الأدوات المستخدمة');
  await page.locator('.ssim-insp-open').click();
  const dlg = page.locator('.ssim-insp');
  await expect(dlg.locator('.ssim-insp-title')).toHaveText('الأدوات المستخدمة');
  expect(await dlg.evaluate((d) => getComputedStyle(d).direction)).toBe('rtl');
  await expect(dlg.locator('[data-group="stage"] .ssim-insp-name')).toHaveText('المِثقب الدائري (التريفين)');
  await expect(dlg.locator('[data-group="stage"] .ssim-insp-alt')).toHaveText('Trephine (round blade)');
  await page.keyboard.press('Escape');
  await expect(dlg).not.toBeVisible();
});

for (const [w, h] of [[390, 844], [844, 390]]) {
  test(`inspector ${w}x${h}: the dialog fits the screen, its controls are touch sized, nothing overflows sideways`, async ({ page }) => {
    await open(page, 'intravitreal-injections', { width: w, height: h });
    await page.evaluate(() => window.__procedureSim.setStage('injection'));
    await page.locator('.ssim-insp-open').scrollIntoViewIfNeeded();
    await page.locator('.ssim-insp-open').click();
    const dlg = page.locator('.ssim-insp');
    await expect(dlg).toBeVisible();
    const box = await dlg.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(-1); expect(box.y).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width).toBeLessThanOrEqual(w + 1); expect(box.y + box.height).toBeLessThanOrEqual(h + 1);
    expect(await dlg.evaluate((d) => d.scrollWidth <= d.clientWidth + 1)).toBe(true);
    for (const sel of ['.ssim-insp-close', '.ssim-insp-item']) {
      const b = await dlg.locator(sel).first().boundingBox();
      expect(b.height, sel).toBeGreaterThanOrEqual(44);
    }
    await expect.poll(async () => (await S(page)).instruments.preview?.renders || 0).toBeGreaterThan(0);
    await dlg.locator('.ssim-insp-close').click();
    await expect(dlg).not.toBeVisible();
  });
}

test('inspector without WebGL: the list still opens (no preview) from the written fallback', async ({ page }) => {
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) ? null : orig.call(this, type, ...rest); };
  });
  await page.goto('/en/procedures/keratoconus-cxl/');
  await page.locator('#procedure-3d-start').click();
  await expect(page.locator('.ssim-fallback')).toBeVisible({ timeout: 20_000 });
  await page.locator('[data-variant="cxl"]').click();
  await page.locator('.ssim-stage').nth(3).click();
  await page.locator('.ssim-insp-open').click();
  const dlg = page.locator('.ssim-insp');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('[data-group="stage"] [data-inst="uvSource"]')).toHaveCount(1);
  await expect(dlg.locator('.ssim-insp-canvas')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(dlg).not.toBeVisible();
});
