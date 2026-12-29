// Gallery v4 (2026-12-17): the catalogue of occasions. Every published photo reachable in both views, category and year
// filters, the chapter index, the viewer (keyboard, Tab trap, swipe, pinch, Back), aspect ratios kept, no layout shift,
// the gallery complete without JavaScript, reduced motion and small screens. Runs against the production build.
import { test, expect } from '@playwright/test';
import { publishedPhotos, galleryYears, galleryCategoriesInUse } from '../src/professional/gallery.js';
import { galleryOrder, galleryChapters } from '../src/gallery/markup.js';
import { pathFor } from '../site-routes.js';

const LANGS = ['ar', 'en'];
const PHOTOS = publishedPhotos();
const N = PHOTOS.length;
const url = (lang) => `/${pathFor(lang, null, 'gallery')}`;
const errorsOf = (page) => { const e = []; page.on('pageerror', (x) => e.push(String(x))); return e; };
const ready = async (page, lang = 'en') => { await page.goto(url(lang)); await page.locator('.gal.is-enhanced').waitFor(); };
const ids = (page) => page.locator('.gal-item').evaluateAll((xs) => xs.map((x) => x.id));
const viewerTitle = (page) => page.locator('.gal-box-title').textContent();

test.describe('gallery v4: every photo reachable', () => {
  test('By occasion (default): each published photo exactly once, chapters in the order of the data', async ({ page }) => {
    await ready(page);
    const shown = await ids(page);
    expect(shown).toHaveLength(N);
    expect(new Set(shown)).toEqual(new Set(PHOTOS.map((p) => p.id)));
    expect(shown).toEqual(galleryOrder(PHOTOS).map((p) => p.id));
    const chapters = galleryChapters(PHOTOS, PHOTOS);
    expect(await page.locator('.gal-ch').evaluateAll((xs) => xs.map((x) => x.id))).toEqual(chapters.map((c) => c.id));
    await expect(page.locator('.gal-view[data-view="occasions"]')).toHaveAttribute('aria-pressed', 'true');
  });

  for (const lang of LANGS) {
    test(`All photos (${lang}): the complete register in manifest order, and the viewer walks every one of them`, async ({ page }) => {
      const errors = errorsOf(page);
      await ready(page, lang);
      await page.locator('.gal-view[data-view="all"]').click();
      await expect(page.locator('.gal-view[data-view="all"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.gal-view[data-view="all"]')).toBeFocused();
      await expect(page.locator('.gal-ch')).toHaveCount(0);
      expect(await ids(page)).toEqual(PHOTOS.map((p) => p.id));
      // the catalogue number of each plate is its place in the manifest, the same in both views
      expect(await page.locator('.gal-n').allTextContents()).toEqual(PHOTOS.map((_, i) => String(i + 1).padStart(2, '0')));
      await page.locator('.gal-thumb').first().click();
      const seen = [];
      for (let i = 0; i < N; i++) {
        await expect(page.locator('.gal-pos')).toContainText(`${i + 1} / ${N}`);
        seen.push(await viewerTitle(page));
        await page.keyboard.press(lang === 'ar' ? 'ArrowLeft' : 'ArrowRight');
      }
      expect(seen).toEqual(PHOTOS.map((p) => p.title[lang] || p.caption[lang]));
      await expect(page.locator('.gal-pos')).toContainText(`1 / ${N}`); // wraps round
      await page.keyboard.press('Escape');
      expect(errors).toEqual([]);
    });
  }
});

test.describe('gallery v4: filters', () => {
  test('category filters both views; the viewer walks only the filtered photos', async ({ page }) => {
    await ready(page);
    for (const c of galleryCategoriesInUse()) {
      const want = PHOTOS.filter((p) => p.category === c.id);
      await page.locator(`.gal-chip[data-cat="${c.id}"]`).click();
      await expect(page.locator(`.gal-chip[data-cat="${c.id}"]`)).toHaveAttribute('aria-pressed', 'true');
      expect(await ids(page)).toEqual(galleryOrder(PHOTOS, { category: c.id }).map((p) => p.id));
      expect(new Set(await ids(page))).toEqual(new Set(want.map((p) => p.id)));
      await expect(page.locator('.gal-status')).toHaveText(`${want.length} ${want.length === 1 ? 'photo' : 'photos'}`);
      await page.locator('.gal-view[data-view="all"]').click();
      expect(await ids(page)).toEqual(want.map((p) => p.id));
      await page.locator('.gal-thumb').last().click();
      await expect(page.locator('.gal-pos')).toContainText(`${want.length} / ${want.length}`);
      await page.keyboard.press('Escape');
      await page.locator('.gal-view[data-view="occasions"]').click();
    }
    await page.locator('.gal-reset').click();
    await expect(page.locator('.gal-item')).toHaveCount(N);
    await expect(page.locator('.gal-reset')).toBeHidden();
  });

  test('the timeline: a mark for every year that has photos, oldest first, each filtering to exactly that year', async ({ page }) => {
    await ready(page);
    const years = [...galleryYears()].reverse();
    expect(await page.locator('.gal-ruler .gal-ychip').evaluateAll((xs) => xs.map((x) => x.dataset.year))).toEqual(years.map(String));
    // years in between without photos are ticks only, never buttons
    const span = years.at(-1) - years[0] + 1;
    await expect(page.locator('.gal-ruler > li')).toHaveCount(span);
    // the note counts the photos without a year, which only "All years" shows
    const undated = PHOTOS.filter((p) => !p.year).length;
    await expect(page.locator('.gal-time-note')).toContainText(String(undated));
    for (const y of years) {
      await page.locator(`.gal-ychip[data-year="${y}"]`).click();
      await expect(page.locator(`.gal-ychip[data-year="${y}"]`)).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator(`.gal-ychip[data-year="${y}"]`)).toBeFocused();
      expect(await ids(page)).toEqual(galleryOrder(PHOTOS, { year: y }).map((p) => p.id));
      for (const id of await ids(page)) expect(PHOTOS.find((p) => p.id === id).year).toBe(y);
    }
    // category and year combine; a combination without photos says so and offers the way back
    const cats = galleryCategoriesInUse().map((c) => c.id);
    const combo = years.flatMap((y) => cats.map((c) => [y, c])).find(([y, c]) => !PHOTOS.some((p) => p.year === y && p.category === c));
    if (combo) {
      await page.locator(`.gal-ychip[data-year="${combo[0]}"]`).click();
      await page.locator(`.gal-chip[data-cat="${combo[1]}"]`).click();
      await expect(page.locator('.gal-item')).toHaveCount(0);
      await expect(page.locator('.gal-empty')).toBeVisible();
    }
    await page.locator('.gal-yall').click();
    await page.locator('.gal-chip[data-cat="all"]').click();
    await expect(page.locator('.gal-item')).toHaveCount(N);
  });

  test('the chapter index scrolls to a chapter and focuses it, without a history entry', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await ready(page);
    const before = await page.evaluate(() => history.length);
    const last = page.locator('.gal-toc-a').last();
    const target = (await last.getAttribute('href')).slice(1);
    await last.click();
    await expect(page.locator(`#${target}`)).toBeFocused();
    await expect(page.locator(`#${target} .gal-ch-head`)).toBeInViewport();
    expect(await page.evaluate(() => history.length)).toBe(before);
  });

  test('phones: category and year fold behind one button that counts the filters in use', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await ready(page, 'ar');
    const toggle = page.locator('.gal-ftoggle');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.gal-filter')).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.gal-filter')).toBeVisible();
    await page.locator('.gal-chip[data-cat="meetings"]').click();
    await expect(page.locator('.gal-fcount')).toHaveText('1');
    const box = await toggle.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
  });
});

test.describe('gallery v4: viewer', () => {
  for (const lang of LANGS) {
    test(`keyboard (${lang}): Enter opens, arrows (mirrored in Arabic), Home/End, Tab stays inside, Escape closes and focus returns`, async ({ page }) => {
      const errors = errorsOf(page);
      await ready(page, lang);
      const order = galleryOrder(PHOTOS);
      const opener = page.locator('.gal-thumb').nth(2);
      await opener.focus();
      await page.keyboard.press('Enter');
      const box = page.locator('.gal-box');
      await expect(box).toBeVisible();
      await expect(page.locator('.gal-x')).toBeFocused();
      await expect(page.locator('.gal-box-text')).toHaveText(order[2].caption[lang]);
      await expect(page.locator('.gal-box-img')).toHaveAttribute('alt', order[2].alt[lang]);
      await page.keyboard.press(lang === 'ar' ? 'ArrowLeft' : 'ArrowRight');
      await expect(page.locator('.gal-pos')).toContainText(`4 / ${N}`);
      await page.keyboard.press(lang === 'ar' ? 'ArrowRight' : 'ArrowLeft');
      await expect(page.locator('.gal-pos')).toContainText(`3 / ${N}`);
      await page.keyboard.press('End');
      await expect(page.locator('.gal-pos')).toContainText(`${N} / ${N}`);
      await page.keyboard.press('Home');
      await expect(page.locator('.gal-pos')).toContainText(`1 / ${N}`);
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press(i < 5 ? 'Tab' : 'Shift+Tab');
        expect(await page.evaluate(() => Boolean(document.activeElement && document.activeElement.closest('.gal-box')))).toBe(true);
      }
      // every step is made by the page, not only the wrap: Safari on a Mac leaves buttons out of its own Tab order
      expect(await page.evaluate(() => {
        const items = [...document.querySelectorAll('.gal-box button, .gal-box a[href], .gal-box [tabindex="0"]')].filter((el) => !el.hidden && !el.disabled && el.offsetParent !== null);
        const press = (shiftKey) => { const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }); document.activeElement.dispatchEvent(e); return [e.defaultPrevented, items.indexOf(document.activeElement)]; };
        items[0].focus();
        return [press(false), press(true)];
      })).toEqual([[true, 1], [true, 0]]);
      await page.keyboard.press('Escape');
      await expect(box).toBeHidden();
      await expect(opener).toBeFocused();
      expect(errors).toEqual([]);
    });
  }

  test('swipe (touch): forward and back, mirrored in Arabic; a short drag stays', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [lang, fwd] of [['en', -160], ['ar', 160]]) {
      await ready(page, lang);
      await page.locator('.gal-thumb').first().click();
      await page.locator('.gal-box-fig:not(.is-loading)').waitFor();
      const f = await page.locator('.gal-box-fig').boundingBox();
      const swipe = (dx) => page.evaluate(([x, y, dx]) => {
        const el = document.querySelector('.gal-box-img');
        const ev = (type, px) => el.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: 3, isPrimary: true, bubbles: true, cancelable: true, clientX: px, clientY: y }));
        ev('pointerdown', x); ev('pointermove', x + dx / 2); ev('pointermove', x + dx); ev('pointerup', x + dx);
      }, [f.x + f.width / 2, f.y + f.height / 2, dx]);
      await swipe(fwd);
      await expect(page.locator('.gal-pos')).toContainText(`2 / ${N}`);
      await page.waitForTimeout(350);
      await swipe(-fwd);
      await expect(page.locator('.gal-pos')).toContainText(`1 / ${N}`);
      await page.waitForTimeout(350);
      await swipe(fwd / 8);
      await expect(page.locator('.gal-pos')).toContainText(`1 / ${N}`);
      await page.keyboard.press('Escape');
    }
  });

  test('pinch: spreading two fingers zooms in, pinching in fits the photo again; neither changes photo', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await ready(page);
    await page.locator('.gal-thumb').first().click();
    await page.locator('.gal-box-fig:not(.is-loading)').waitFor();
    const b = await page.locator('.gal-box-img').boundingBox();
    const pinch = (from, to) => page.evaluate(([cx, cy, from, to]) => {
      const el = document.querySelector('.gal-box-img');
      const ev = (type, id, x) => el.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: id, isPrimary: id === 1, bubbles: true, cancelable: true, clientX: x, clientY: cy }));
      ev('pointerdown', 1, cx - from); ev('pointerdown', 2, cx + from);
      for (const k of [0.5, 1]) { const d = from + (to - from) * k; ev('pointermove', 1, cx - d); ev('pointermove', 2, cx + d); }
      ev('pointerup', 1, cx - to); ev('pointerup', 2, cx + to);
    }, [b.x + b.width / 2, b.y + b.height / 2, from, to]);
    await pinch(30, 90);
    await expect(page.locator('.gal-box')).toHaveClass(/is-zoomed/);
    await expect(page.locator('.gal-zoom')).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(350);
    const z = await page.locator('.gal-box-fig').boundingBox();
    await page.evaluate(([cx, cy]) => {
      const el = document.querySelector('.gal-box-fig');
      const ev = (type, id, x) => el.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: id, isPrimary: id === 1, bubbles: true, cancelable: true, clientX: x, clientY: cy }));
      ev('pointerdown', 1, cx - 100); ev('pointerdown', 2, cx + 100); ev('pointermove', 1, cx - 40); ev('pointermove', 2, cx + 40); ev('pointerup', 1, cx - 40); ev('pointerup', 2, cx + 40);
    }, [z.x + z.width / 2, z.y + z.height / 2]);
    await expect(page.locator('.gal-box')).not.toHaveClass(/is-zoomed/);
    await expect(page.locator('.gal-pos')).toContainText(`1 / ${N}`);
  });

  test('browser Back closes the viewer, stays on the page, returns focus and keeps the view', async ({ page }) => {
    await ready(page, 'ar');
    await page.locator('.gal-view[data-view="all"]').click();
    const opener = page.locator('.gal-thumb').nth(5);
    await opener.click();
    await expect(page.locator('.gal-box')).toBeVisible();
    await expect(page.locator('.gal-box-title')).toHaveText(PHOTOS[5].title.ar);
    await page.goBack();
    await expect(page.locator('.gal-box')).toBeHidden();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'gallery');
    expect(new URL(page.url()).pathname).toMatch(/\/gallery\/$/);
    await expect(opener).toBeFocused();
    await expect(page.locator('.gal-view[data-view="all"]')).toHaveAttribute('aria-pressed', 'true'); // the view is kept
  });

  test('closing with X or Escape takes back its own history entry: a later Back leaves the gallery, Forward does not reopen', async ({ page }) => {
    // one document throughout (a client-side visit): a fresh page load could never have the viewer open
    await page.goto(url('en').replace('/gallery/', '/'), { waitUntil: 'networkidle' });
    await page.evaluate(() => { window.__sameDoc = true; });
    await page.locator('footer a[href$="en/gallery/"]').first().click();
    await page.locator('.gal.is-enhanced').waitFor();
    const len0 = await page.evaluate(() => history.length);
    for (const how of ['x', 'escape']) {
      await page.locator('.gal-thumb').first().click();
      await expect(page.locator('.gal-box')).toBeVisible();
      if (how === 'x') await page.locator('.gal-x').click(); else await page.keyboard.press('Escape');
      await expect(page.locator('.gal-box')).toBeHidden();
      expect(new URL(page.url()).pathname, `${how}: still on the gallery`).toMatch(/\/gallery\/$/);
      await expect(page.locator('main')).toHaveAttribute('data-page', 'gallery');
    }
    await expect.poll(() => page.evaluate(() => history.state?.galViewer ?? null), { message: 'back on the gallery\'s own entry' }).toBeNull();
    await page.goBack();
    await expect(page.locator('main')).not.toHaveAttribute('data-page', 'gallery');
    for (const step of ['the gallery entry', 'the closed viewer\'s old entry']) {
      await page.goForward();
      await expect(page.locator('main'), step).toHaveAttribute('data-page', 'gallery');
      await page.locator('.gal.is-enhanced').waitFor();
      if (step !== 'the gallery entry') await expect.poll(() => page.evaluate(() => history.state?.galViewer ?? null), { message: step }).not.toBeNull(); // really moved on
      await expect(page.locator('.gal-box'), step).toHaveCount(1);
      await expect(page.locator('.gal-box'), step).toBeHidden();
    }
    expect(await page.evaluate(() => window.__sameDoc), 'no page load happened').toBe(true);
    expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(len0 + 1);
  });
});

test.describe('gallery v4: layout', () => {
  // Owner review 2026-12-19: the first screen must show photography. Phone: at least the top half of the first chapter's
  // lead photo above the sticky booking bar. Desktop: the whole lead photo inside the first screen.
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    for (const lang of LANGS) {
      test(`first screen ${w}x${h} (${lang}): the lead photo is on it, uncropped`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: h });
        await page.goto(url(lang), { waitUntil: 'networkidle' });
        await page.locator('.gal.is-enhanced').waitFor();
        await page.evaluate(() => document.fonts.ready);
        const g = await page.evaluate(() => {
          const img = document.querySelector('.gal-item.is-lead img').getBoundingClientRect();
          const bar = document.querySelector('.booking-bar');
          const floor = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : innerHeight;
          return { top: img.top, bottom: img.bottom, height: img.height, floor, y: scrollY };
        });
        expect(g.y).toBe(0);
        expect(g.top, 'the photo starts on the first screen').toBeGreaterThanOrEqual(0);
        if (w < 800) expect(g.floor - g.top, 'at least half of it above the booking bar').toBeGreaterThanOrEqual(g.height / 2);
        else expect(g.bottom, 'all of it on the first screen').toBeLessThanOrEqual(g.floor);
      });
    }
  }

  // V5 (owner brief): on a phone the first photo comes early and is whole on the first screen. The booking bar starts at 773 px
  // and the photo is 263 px tall, so it is whole when its top is at 510 px or less. Measured: 421 px Arabic, 422 px English
  // (before: 568 and 631). The limit of 460 px allows one more line of introduction where a system draws text wider.
  for (const lang of LANGS) {
    test(`first screen 390x844 (${lang}): the first photo starts by 460 px and is whole above the booking bar`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(url(lang), { waitUntil: 'networkidle' });
      await page.locator('.gal.is-enhanced').waitFor();
      await page.evaluate(() => document.fonts.ready);
      const g = await page.evaluate(() => {
        const r = document.querySelector('.gal-item .gal-frame').getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, bar: document.querySelector('.booking-bar').getBoundingClientRect().top, y: scrollY };
      });
      expect(g.y).toBe(0);
      expect(g.top).toBeLessThanOrEqual(460);
      expect(g.bottom).toBeLessThanOrEqual(g.bar);
      // the page still says what it is and how to read a photo
      for (const s of ['.gallery-hero .crumbs [aria-current]', '.gallery-hero h1', '.gallery-hero .page-lede', '.gal-hint', '.gal-ftoggle']) await expect(page.locator(s), s).toBeInViewport();
    });

    test(`phones (${lang}): a lead's caption shows three lines at most, all of it in the viewer and without JavaScript`, async ({ page, browser }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await ready(page, lang);
      const lines = (p) => p.locator('.gal-item.is-lead .gal-text').evaluateAll((xs) => xs.map((e) => ({ n: Math.round(e.clientHeight / parseFloat(getComputedStyle(e).lineHeight)), cut: e.scrollHeight > e.clientHeight + 1 })));
      const short = await lines(page);
      for (const x of short) expect(x.n).toBeLessThanOrEqual(3);
      const i = short.findIndex((x) => x.cut);
      expect(i, 'at least one caption is long enough to be shortened').toBeGreaterThanOrEqual(0);
      const item = page.locator('.gal-item.is-lead').nth(i);
      const id = await item.getAttribute('id');
      await item.locator('.gal-thumb').click();
      await expect(page.locator('.gal-box-text')).toHaveText(PHOTOS.find((p) => p.id === id).caption[lang]);
      const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
      const plain = await ctx.newPage();
      await plain.goto(url(lang));
      for (const x of await lines(plain)) expect(x.cut).toBe(false);
      await ctx.close();
    });
  }

  // A row that wraps pushes the lead photo 31 px down (GitHub run 51954399765). 6 px spare: other systems draw text wider.
  for (const w of [360, 375, 390]) {
    for (const lang of LANGS) {
      test(`phones ${w}px (${lang}): view switch, Filter and count share one row with room to spare`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: 844 });
        await ready(page, lang);
        await page.evaluate(() => document.fonts.ready);
        const r = await page.locator('.gal-desk-a').evaluate((row) => {
          const k = [...row.children].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect());
          return { lines: new Set(k.map((b) => Math.round((b.top + b.bottom) / 2))).size, used: k.reduce((a, b) => a + b.width, 0) + parseFloat(getComputedStyle(row).columnGap) * (k.length - 1), width: row.clientWidth, short: Math.min(...[...row.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect().height)) };
        });
        expect(r.lines).toBe(1);
        if (w === 390) expect(r.width - r.used).toBeGreaterThanOrEqual(6);
        if (w === 360) expect(r.width - r.used, 'Linux draws the row up to 9 px wider (L-8)').toBeGreaterThanOrEqual(process.platform === 'win32' ? 10 : 0);
        expect(r.short).toBeGreaterThanOrEqual(44);
      });
    }
  }

  for (const [w, h] of [[390, 844], [1440, 900]]) {
    test(`aspect ratios kept at ${w}px: every plate within 2% of its photo's width / height, in both views`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await ready(page, 'ar');
      for (const view of ['occasions', 'all']) {
        await page.locator(`.gal-view[data-view="${view}"]`).click();
        const got = await page.locator('.gal-item').evaluateAll((xs) => xs.map((x) => { const f = x.querySelector('.gal-frame').getBoundingClientRect(); const i = x.querySelector('img').getBoundingClientRect(); return { id: x.id, f: f.width / f.height, i: i.width / i.height }; }));
        expect(got).toHaveLength(N);
        for (const g of got) {
          const p = PHOTOS.find((x) => x.id === g.id);
          const r = p.width / p.height;
          expect(Math.abs(g.f - r) / r, `${view} ${g.id} frame`).toBeLessThanOrEqual(0.02);
          expect(Math.abs(g.i - r) / r, `${view} ${g.id} image`).toBeLessThanOrEqual(0.02);
        }
      }
    });
  }

  test('no layout shift while the page and its photos load (CLS < 0.02), AR and EN, phone and desktop', async ({ browser }) => {
    for (const [w, h] of [[390, 844], [1440, 900]]) {
      for (const lang of LANGS) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h } });
        const page = await ctx.newPage();
        await page.addInitScript(() => {
          window.__cls = 0;
          new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
        });
        await page.goto(url(lang), { waitUntil: 'networkidle' });
        await page.locator('.gal.is-enhanced').waitFor();
        await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } });
        await page.evaluate(() => Promise.all([...document.querySelectorAll('.gal img')].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))));
        await page.waitForTimeout(300);
        expect(await page.evaluate(() => window.__cls), `${lang} ${w}`).toBeLessThan(0.02);
        await ctx.close();
      }
    }
  });

  test('no horizontal overflow at 320px (AR and EN): both views, the open filters and the open viewer', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const ox = () => page.evaluate(() => document.documentElement.scrollWidth);
    for (const lang of LANGS) {
      await ready(page, lang);
      expect(await ox(), `${lang} occasions`).toBeLessThanOrEqual(320);
      await page.locator('.gal-ftoggle').click();
      expect(await ox(), `${lang} filters open`).toBeLessThanOrEqual(320);
      for (const b of await page.locator('.gal-desk button:visible').all()) {
        const r = await b.boundingBox();
        expect(r.height, `${lang} target height`).toBeGreaterThanOrEqual(44);
        expect(r.x).toBeGreaterThanOrEqual(0);
        expect(r.x + r.width).toBeLessThanOrEqual(320.5);
      }
      await page.locator('.gal-view[data-view="all"]').click();
      expect(await ox(), `${lang} all`).toBeLessThanOrEqual(320);
      const portrait = PHOTOS.find((p) => p.height > p.width);
      await page.locator(`#${portrait.id} .gal-thumb`).click();
      await page.locator('.gal-box[open]').waitFor();
      const r = await page.evaluate(() => { const i = document.querySelector('.gal-box-img').getBoundingClientRect(); return { l: i.left, r: i.right, sw: document.documentElement.scrollWidth }; });
      expect(r.l).toBeGreaterThanOrEqual(0);
      expect(r.r).toBeLessThanOrEqual(320.5);
      expect(r.sw).toBeLessThanOrEqual(320);
      await page.keyboard.press('Escape');
    }
  });

  test('reduced motion: no rise-in on a change, no hover zoom, no grow-from-plate or slide in the viewer', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await ready(page);
    await page.locator('.gal-view[data-view="all"]').click();
    const s = await page.locator('.gal-item').first().evaluate((el) => ({ anim: getComputedStyle(el).animationName, tr: getComputedStyle(el.querySelector('.gal-frame img')).transitionDuration }));
    expect(s.anim).toBe('none');
    expect(parseFloat(s.tr)).toBeLessThan(0.01); // the site's global reduced-motion rule leaves 0.01 ms
    await page.locator('.gal-thumb').first().click();
    await page.locator('.gal-box[open]').waitFor();
    await page.keyboard.press('ArrowRight');
    const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.getKeyframes().some((k) => k.transform && k.transform !== 'none')).length);
    expect(moving).toBe(0);
    await ctx.close();
  });

  test('with motion: a change of view rises in (the animation the reduced-motion test turns off)', async ({ page }) => {
    await ready(page);
    await page.locator('.gal-view[data-view="all"]').click();
    expect(await page.locator('.gal-item').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('gal-rise');
  });
});

test.describe('gallery v4: without JavaScript', () => {
  for (const lang of LANGS) {
    test(`prerendered (${lang}): every published photo as a figure with its caption and a link to the full image`, async ({ browser }) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false });
      const page = await ctx.newPage();
      await page.goto(url(lang));
      await expect(page.locator('.gal-desk-a')).toBeHidden(); // view, filter and count need JavaScript
      await expect(page.locator('.gal-filters')).toBeHidden();
      const figs = await page.locator('.gal-item').evaluateAll((xs) => xs.map((li) => {
        const a = li.querySelector('figure > a.gal-thumb'); const img = a && a.querySelector('img'); const text = li.querySelector('figcaption .gal-text');
        return { id: li.id, href: a && a.getAttribute('href'), alt: img && img.alt, w: img && +img.getAttribute('width'), h: img && +img.getAttribute('height'), text: text && text.textContent, shown: Boolean(text && text.offsetParent), title: li.querySelector('figcaption .gal-title').textContent };
      }));
      expect(figs.map((f) => f.id).sort()).toEqual(PHOTOS.map((p) => p.id).sort());
      for (const f of figs) {
        const p = PHOTOS.find((x) => x.id === f.id);
        expect(f.href, f.id).toBe(p.image);
        expect(f.alt, f.id).toBe(p.alt[lang]);
        expect([f.w, f.h], f.id).toEqual([p.width, p.height]);
        expect(f.title, f.id).toBe(p.title[lang]);
        expect(f.text, f.id).toBe(p.caption[lang]);
        expect(f.shown, `${f.id} caption visible without JavaScript`).toBe(true);
      }
      // the chapter index works as plain links
      const hrefs = await page.locator('.gal-toc-a').evaluateAll((xs) => xs.map((a) => a.getAttribute('href')));
      for (const h of hrefs) await expect(page.locator(h)).toHaveCount(1);
      await ctx.close();
    });
  }
});
