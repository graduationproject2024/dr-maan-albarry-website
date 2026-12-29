// Phase 1 — dedicated pages, homepage budget, responsive overflow, internal links, restored content and the
// optional-feature loaders. Runs against the production build (see playwright.config.js).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { DOCTOR, PROCEDURES } from '../doctor-data.js';
import { SECTION_PAGES, PAGES, pageMeta, pathFor, ROUTE_PATTERN, breadcrumbFor } from '../site-routes.js';
import { GUIDES, VISIT, DISCLAIMER, questionnaireResult, QUESTIONNAIRE } from '../src/site/content.js';

const PREFERENCE = /\bprefer(red|s)?\b(?![-\w])|favou?r(ed|s|ite)?\b|clinically (preferred|favou?red)|المفضل|يفضل|يفضّل|الخيار المفضل|المفضل سريري/i;
const LANGS = [['ar', 'rtl'], ['en', 'ltr']];
const url = (lang, key) => `/${pathFor(lang, null, key)}`;

test.describe('Section pages — with JavaScript', () => {
  for (const [lang, dir] of LANGS) {
    for (const s of SECTION_PAGES) {
      test(`${url(lang, s.key)} renders its page (${lang})`, async ({ page }) => {
        const errors = [];
        page.on('pageerror', e => errors.push(String(e)));
        await page.goto(url(lang, s.key));
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await expect(page.locator('html')).toHaveAttribute('dir', dir);
        await expect(page.locator('main')).toHaveAttribute('data-page', s.key);
        await expect(page.locator('main h1')).toHaveCount(1);
        await expect(page.locator('main h1')).toBeVisible();
        expect(await page.title()).toBe(pageMeta(lang, null, s.key).title);
        // visible breadcrumb mirrors the BreadcrumbList trail
        const crumbs = await page.locator('main .crumbs li').allInnerTexts();
        expect(crumbs.map(t => t.trim())).toEqual(breadcrumbFor(lang, null, s.key).map(c => c.name));
        // the header marks the current page
        if (!['how-vision-works', 'privacy', 'data-rights'].includes(s.key)) await expect(page.locator(`#site-header .nav-links a[data-section="${s.key}"]`)).toHaveAttribute('aria-current', 'page');
        // heading order: no level is skipped below the h1
        const levels = await page.$$eval('main h1, main h2, main h3, main h4', hs => hs.filter(h => h.getClientRects().length).map(h => +h.tagName[1]));
        for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `heading jump on ${s.key}: ${levels.join(',')}`).toBeLessThanOrEqual(1);
        expect(errors).toEqual([]);
      });
    }
  }
});

test.describe('Section pages — prerendered, no JavaScript', () => {
  for (const [lang, dir] of LANGS) {
    test(`all section pages serve real content and metadata (${lang})`, async ({ browser, request }) => {
      const home = await (await request.get('/')).text();
      const canonAr = home.match(/<link rel="canonical" href="([^"]+)">/)[1];
      const abs = (l, key) => new URL(pathFor(l, null, key), canonAr).href;
      const ctx = await browser.newContext({ javaScriptEnabled: false });
      const page = await ctx.newPage();
      for (const s of SECTION_PAGES) {
        const res = await page.goto(url(lang, s.key));
        expect(res.status(), s.key).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await expect(page.locator('html')).toHaveAttribute('dir', dir);
        await expect(page.locator('main h1')).toHaveCount(1);
        expect((await page.locator('main h1').innerText()).trim().length).toBeGreaterThan(3);
        expect(await page.title()).toBe(pageMeta(lang, null, s.key).title);
        await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', pageMeta(lang, null, s.key).description);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', abs(lang, s.key));
        await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute('href', abs('ar', s.key));
        await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', abs('en', s.key));
        await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', abs('ar', s.key));
        const blocks = await page.$$eval('script[type="application/ld+json"]', x => x.map(n => n.textContent));
        expect(blocks).toHaveLength(1);
        expect(blocks[0]).not.toMatch(/AggregateRating|"Review"|ratingValue|priceRange|"geo"/);
        const graph = JSON.parse(blocks[0])['@graph'];
        const bc = graph.find(n => n['@type'] === 'BreadcrumbList');
        expect(bc.itemListElement.map(i => i.name)).toEqual(breadcrumbFor(lang, null, s.key).map(c => c.name));
        expect(bc.itemListElement.at(-1).item).toBe(abs(lang, s.key));
        const type = { about: 'ProfilePage', procedures: 'CollectionPage', clinic: 'ContactPage', gallery: 'CollectionPage', research: 'CollectionPage', videos: 'CollectionPage', privacy: 'WebPage', 'data-rights': 'WebPage' }[s.key] || 'MedicalWebPage';
        expect(graph.some(n => n['@type'] === type), `${s.key} ${type}`).toBe(true);
        if (s.key === 'clinic') {
          const clinic = graph.find(n => n['@type'] === 'MedicalClinic');
          expect(clinic.telephone).toBe(DOCTOR.contact.clinicDirect.tel);
          expect(clinic.openingHoursSpecification.map(o => o.opens)).toEqual(['09:00', '17:00']);
        }
        // no blank reserved gaps without JavaScript (BUG-10): interactive hosts are empty and unreserved
        expect(await page.locator('[data-reserve]').count(), s.key).toBe(0);
        // every image carries alternative text
        expect(await page.$$eval('main img', imgs => imgs.filter(i => !i.getAttribute('alt')).length), s.key).toBe(0);
      }
      await ctx.close();
    });
  }

  test('sitemap lists every page once, with hreflang pairs; robots and llms.txt agree', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    expect(locs).toHaveLength(PAGES.length);
    expect(new Set(locs).size).toBe(PAGES.length);
    for (const s of SECTION_PAGES) for (const l of ['ar', 'en']) expect(locs.some(u => u.endsWith(`/${pathFor(l, null, s.key)}`)), `${l} ${s.key}`).toBe(true);
    const llms = await (await request.get('/llms.txt')).text();
    for (const s of SECTION_PAGES) expect(llms).toContain(`/${s.key}/`);
  });

  test('the inline <base> script and site-routes.js use the same route pattern', () => {
    // The pattern is generated into the page at build time (vite.config.js), so the built pages are what is checked.
    expect(fs.readFileSync('index.html', 'utf8')).toContain('(__ROUTE_PATTERN__)$/');
    for (const p of PAGES) expect(fs.readFileSync(`dist/${p.path}index.html`, 'utf8'), p.path).toContain(`(${ROUTE_PATTERN})$/`);
  });
});

test.describe('Internal links', () => {
  test('every internal link on every prerendered page returns 200', async ({ request }) => {
    test.setTimeout(180_000);
    const seen = new Set();
    for (const p of PAGES) {
      const html = await (await request.get(`/${p.path}`)).text();
      const base = new URL(`http://x/${p.path}`);
      const baseHref = html.match(/<base href="([^"]*)">/)[1];
      const root = new URL(baseHref, base);
      for (const [, href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
        if (/^(https?:|tel:|mailto:|#)/.test(href)) continue;
        const u = new URL(href, root);
        seen.add(u.pathname);
      }
    }
    expect(seen.size).toBeGreaterThan(20);
    for (const path of seen) expect((await request.get(path)).status(), path).toBe(200);
  });
});

test.describe('Homepage height budget (owner complaint 1)', () => {
  // Baseline before Phase 1 (docs/phase-1/evidence/baseline): about 10,700 px at 1440 and 15,000 px at 390.
  // 390 px budget: owner decision on 2026-11-08 ("Trim, new limit"). The phone page shows all seven procedures with their summaries, both
  // vision previews, the 3D poster and full credentials, so the old 8,350 px limit no longer fits. The page was first trimmed without hiding
  // anything (from 9,846 AR / 10,614 EN to 9,153 AR / 9,943 EN); the limits below are those measured heights plus about 100 px.
  // The 1440 px budget (5,750) is unchanged; English gained room by trimming the spacing, not by raising it.
  // 2026-11-23: the owner asked for large procedure images (image + name only), one per row on phones, which adds about
  // 850 px at 390; the summaries left the homepage. New 390 limits = measured (10,097 AR / 10,856 EN) + about 100 px.
  // 2026-11-30: the owner's brief adds the professional-journey teasers (photo gallery, research, videos) to chapter 04.
  // On desktop they are one compact band and fit the unchanged 5,750 limit (measured 5,594 AR / 5,733 EN). On a phone the
  // three stack (about 640 px): new 390 limits = measured (10,812 AR / 11,586 EN) + about 100 px. To confirm with the owner.
  // 2026-12-07: owner decision "Raise the limit" (docs/project/DECISION_LOG.md). The v3 home band gives the gallery, research
  // and video libraries real previews (photos, a featured paper, video stills) instead of text teasers. New limits = measured
  // (1440: 6,844 AR / 6,961 EN; 390: 12,529 AR / 13,321 EN) + about 100 px. The desktop page stays at least a third shorter
  // than the pre-Phase-1 baseline (10,700 px), so the desktop guard moves from 55% to 66% of it.
  const budgets = { 1440: { ar: 6950, en: 7060 }, 390: { ar: 12630, en: 13420 } };
  for (const w of [1440, 390]) {
    for (const lang of ['ar', 'en']) {
      const max = budgets[w][lang];
      test(`home is at most ${max}px tall at ${w}px (${lang})`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: 900 });
        // Measured with the site's fonts applied. The site uses font-display: optional (2026-11-28), so on a slow runner a
        // page can keep its fallback fonts (Linux fallbacks made it 82 px taller). For this measurement only, the page is
        // served with font-display: swap so the web fonts are always applied once loaded.
        await page.route((u) => !/\.[a-z0-9]+$/i.test(new URL(u).pathname), async (route) => {
          const r = await route.fetch();
          route.fulfill({ response: r, body: (await r.text()).replace(/font-display:\s*optional/g, 'font-display: swap') });
        });
        await page.goto(lang === 'en' ? '/en/' : '/');
        await page.locator('main h1').waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => [...document.fonts].some((f) => /Plex Sans Arabic|Newsreader/.test(f.family) && f.status === 'loaded'));
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        expect(h).toBeLessThanOrEqual(max);
        if (w > 800) expect(h).toBeLessThan(10700 * 0.66);
      });
    }
  }
});

test.describe('No horizontal overflow', () => {
  const paths = ['', ...SECTION_PAGES.map(s => `${s.key}/`), 'procedures/cataract-surgery/'];
  for (const w of [320, 390, 768, 1024, 1366, 1440]) {
    test(`pages fit ${w}px (AR + EN)`, async ({ page }) => {
      test.setTimeout(150_000);
      await page.setViewportSize({ width: w, height: 900 });
      for (const lang of ['', 'en/']) {
        for (const p of paths) {
          await page.goto(`/${lang}${p}`);
          await page.locator('main h1').waitFor();
          const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect(over, `/${lang}${p} at ${w}px`).toBeLessThanOrEqual(0);
        }
      }
    });
  }
});

test.describe('Restored content is on its destination page (content preservation matrix)', () => {
  test('the questionnaire summary is chosen by the answers, in neutral wording', async ({ page }) => {
    for (const lang of ['ar', 'en']) {
      await page.goto(url(lang, 'education'));
      const run = async answers => {
        await page.evaluate(a => { window.restartQ(); for (const i of a) { window.selectQOption(i); window.nextQStep(); } }, answers);
        return page.locator('#questionnaire .q-result-item').evaluateAll(els => els.map(e => e.dataset.block));
      };
      const night = await run([0, 0, 0, 0]);
      const reading = await run([2, 1, 2, 1]);
      expect(night).toEqual(['nightDriving', 'nextStep']);
      expect(reading).toEqual(['nearVision', 'previousLaser', 'eyeCondition', 'nextStep']);
      expect(await run([4, 4, 1, 3])).toEqual(['intermediate', 'historyUnknown', 'conditionUnknown', 'nextStep']);
      const text = await page.locator('#questionnaire').innerText();
      expect(text).not.toMatch(PREFERENCE);
      expect(text).toContain(questionnaireResult([4, 4, 1, 3], lang)[0].title);
    }
    // every block in both languages stays neutral
    for (const lang of ['ar', 'en']) for (let a = 0; a < 4; a++) for (let b = 0; b < 5; b++) for (let d = 0; d < 4; d++) {
      for (const blk of questionnaireResult([0, b, a, d], lang)) expect(`${blk.title} ${blk.text}`).not.toMatch(PREFERENCE);
    }
    expect(QUESTIONNAIRE.ar).toHaveLength(4);
  });

  test('the four guides are on the education page with their headed sections', async ({ page }) => {
    for (const lang of ['ar', 'en']) {
      await page.goto(url(lang, 'education'));
      for (const g of GUIDES) {
        const art = page.locator(`article.guide#${g.id}`);
        await expect(art.locator('h3')).toHaveText(g.title[lang]);
        await expect(art.locator('h4')).toHaveCount(g.sections[lang].length);
        await expect(art.locator(`a[href$="procedures/${g.slug}/"]`)).toHaveCount(1);
      }
      const text = await page.locator('main').innerText();
      expect(text).not.toMatch(/2[.,]2\s?(mm|ملم|مم)|zero pain|دون ألم حقيقي|15\s?(to|–|-|إلى)\s?20|Pentacam|بنتاكام/i);
      await expect(page.locator('#red-flags li')).toHaveCount(4);
    }
  });

  test('"Your visit" pathway and the core assessments are on the clinic page', async ({ page }) => {
    for (const lang of ['ar', 'en']) {
      await page.goto(url(lang, 'clinic'));
      await expect(page.locator('.pathway .path-step h3')).toHaveText(VISIT.map(v => v[lang][0]));
      await expect(page.locator('.tech-grid .tech-item')).toHaveCount(4);
      const clinic = await page.locator('main').innerText();
      expect(clinic).toContain(DOCTOR.clinic.workingHours[lang]);
      expect(clinic).toContain(DOCTOR.contact.clinicDirect.display);
      await expect(page.locator('#clinic-booking-cta')).toHaveAttribute('href', DOCTOR.contact.bookingUrl);
      await expect(page.locator('.clinic-map iframe')).toHaveCount(1);
    }
  });

  test('footer carries the emergency sentence on every page type', async ({ page }) => {
    for (const p of ['/', '/en/about/', '/procedures/icl/', '/en/lens-lab/']) {
      await page.goto(p);
      const lang = p.startsWith('/en/') ? 'en' : 'ar';
      await expect(page.locator('.footer-disclaimer').first()).toContainText(DISCLAIMER[lang].split('. ').at(-1).replace(/\.$/, ''));
    }
  });

  // The footer (owner feedback 2026-12-17: compact, clear hierarchy). Read from the prerendered HTML with JavaScript off, so the
  // footer a visitor gets before any script runs is the one checked.
  for (const lang of ['ar', 'en']) {
    test(`footer (${lang}, no JavaScript): booking CTA, verified contact, every link resolves, no procedure list, disclaimer, 320 px`, async ({ browser }) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
      const page = await ctx.newPage();
      const C = DOCTOR.contact;
      const routes = new Set(PAGES.filter(p => p.lang === lang).map(p => `/${p.path}`));
      const external = new Set([C.bookingUrl, DOCTOR.clinic.mapUrl, DOCTOR.social.instagram, DOCTOR.social.twitter, DOCTOR.social.youtube, DOCTOR.social.magrabiProfile, DOCTOR.social.taibahProfile]);
      const tels = new Set([C.clinicDirect.tel, C.callCenter.tel, C.callCenterShort.tel].map(t => `tel:${t}`));
      for (const start of ['', 'about/', 'procedures/icl/', 'clinic/']) {
        const at = lang === 'en' ? `/en/${start}` : `/${start}`;
        await page.goto(at);
        const f = page.locator('.site-footer');
        await expect(f).toHaveCount(1);
        // booking CTA first. On phones the call / WhatsApp pair is left to the sticky booking bar (owner, 2026-12-19); the
        // clinic's direct number stays visible as a plain tel: link in the contact block, so it works without JavaScript
        const book = f.locator('.footer-book [data-cta="book"]');
        await expect(book).toHaveAttribute('href', C.bookingUrl);
        await expect(book).toBeVisible();
        await expect(f.locator('.footer-book .footer-act-call')).toBeHidden();
        await expect(f.locator('.footer-book .footer-act-wa')).toBeHidden();
        const direct = f.locator(`.footer-contact a[href="tel:${C.clinicDirect.tel}"]`);
        await expect(direct).toBeVisible();
        await expect(direct).toContainText(C.clinicDirect.display);
        expect(await f.locator('.footer-book [data-cta="whatsapp"]').getAttribute('href')).toContain(`https://wa.me/${C.whatsapp.number}?text=`);
        // verified contact: both Magrabi numbers, hours, location and directions
        for (const t of [C.callCenter, C.callCenterShort]) await expect(f.locator(`a[href="tel:${t.tel}"]`)).toContainText(t.display);
        await expect(f.locator('.footer-contact')).toContainText(DOCTOR.clinic.workingHours[lang]);
        await expect(f.locator('.footer-contact')).toContainText(DOCTOR.clinic.address[lang]);
        await expect(f.locator(`.footer-contact a[href="${DOCTOR.clinic.mapUrl}"]`)).toHaveCount(1);
        // every link is a real page of this site in this language, an approved external address, a tel: or the WhatsApp link
        const links = await f.locator('a').evaluateAll(xs => xs.map(a => ({ raw: a.getAttribute('href'), abs: a.href, origin: new URL(a.href).origin === location.origin, path: new URL(a.href).pathname, blank: a.target === '_blank', rel: a.rel })));
        expect(links.length).toBeGreaterThan(10);
        for (const l of links) {
          if (l.raw.startsWith('tel:')) expect(tels, l.raw).toContain(l.raw);
          else if (l.origin) expect(routes, `${at}: ${l.raw}`).toContain(l.path);
          else if (l.raw.startsWith('https://wa.me/')) expect(l.raw.startsWith(`https://wa.me/${C.whatsapp.number}?text=`)).toBe(true);
          else expect(external, l.raw).toContain(l.raw);
          if (!l.origin && !l.raw.startsWith('tel:')) { expect(l.blank, l.raw).toBe(true); expect(l.rel, l.raw).toContain('noopener'); }
        }
        // essential navigation: home and every published section once; one link to the procedures overview, no procedure list
        const internal = links.filter(l => l.origin).map(l => l.path);
        expect(new Set(internal)).toEqual(new Set([`/${pathFor(lang, null, 'home')}`.replace(/\/\/$/, '/'), ...SECTION_PAGES.map(s => `/${pathFor(lang, null, s.key)}`)]));
        expect(internal.filter(p => /\/procedures\/[a-z-]+\/$/.test(p))).toEqual([]);
        expect(internal).toContain(`/${pathFor(lang, null, 'procedures')}`);
        expect(internal).toContain(`/${pathFor(lang, null, 'education')}`);
        expect(internal).toContain(`/${pathFor(lang, null, 'research')}`);
        // the medical disclaimer, whole; copyright
        await expect(f.locator('.footer-disclaimer').first()).toContainText(DISCLAIMER[lang]);
        await expect(f.locator('.footer-bottom')).toContainText('©');
        // no sideways scroll at 320 px
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      }
      // the procedure pages the footer no longer lists stay one step away: the overview links every one of them
      await page.goto(`/${pathFor(lang, null, 'procedures')}`);
      for (const p of PROCEDURES) expect(await page.locator(`main a[href$="${pathFor(lang, p.slug)}"]`).count(), p.slug).toBeGreaterThan(0);
      await ctx.close();
    });

    // V5 (owner brief): 650-800 px on a 390 px Arabic phone at the default text size, including the strip kept clear for the
    // booking bar. Measured 773 px Arabic and 893 px English (before: 1139 and 1278); the caps leave room for one more line
    // where a system draws text wider. Desktop keeps its booking group.
    test(`footer (${lang}) at 390 px stays short; at 1440 px the call and WhatsApp buttons are back`, async ({ page }) => {
      const at = lang === 'en' ? '/en/' : '/';
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(at);
      await expect(page.locator('html')).not.toHaveClass(/first-load/);
      const f = page.locator('.site-footer');
      await f.scrollIntoViewIfNeeded();
      const h = await f.evaluate(el => el.getBoundingClientRect().height);
      expect(h).toBeLessThanOrEqual({ ar: 800, en: 920 }[lang]);
      await expect(f.locator('.footer-act-call')).toBeHidden();
      await expect(f.locator(`.footer-contact a[href="tel:${DOCTOR.contact.clinicDirect.tel}"]`)).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(f.locator('.footer-act-call')).toBeVisible();
      await expect(f.locator('.footer-act-wa')).toBeVisible();
      await expect(f.locator('.footer-direct')).toBeHidden(); // shown once only: beside "Book online"
    });
  }

  // V5: on phones the page links fold behind a native <details>; what a patient needs is never inside it. JavaScript is off.
  for (const lang of ['ar', 'en']) {
    test(`footer page links (${lang}, no JavaScript): folded on phones, opened and closed by keyboard; always shown from 640 px`, async ({ browser }) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await page.goto(lang === 'en' ? '/en/' : '/');
      const f = page.locator('.site-footer');
      const links = f.locator('.footer-nav a');
      const summary = f.locator('.footer-more > summary');
      const shown = () => links.evaluateAll(xs => xs.filter(a => a.getClientRects().length).length);
      const all = SECTION_PAGES.length + 1;
      await expect(links).toHaveCount(all);
      expect(await shown()).toBe(0);
      await expect(summary).toHaveText(lang === 'en' ? 'Site pages' : 'صفحات الموقع');
      expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
      // available without opening it: booking, the clinic's number, directions, the medical disclaimer, the bottom links
      for (const s of ['.footer-act-book', '.footer-direct a', '.footer-map', '.footer-disclaimer >> nth=0', '.footer-links']) await expect(f.locator(s), s).toBeVisible();
      await summary.focus();
      await page.keyboard.press('Enter');
      expect(await shown()).toBe(all);
      expect(await links.evaluateAll(xs => Math.min(...xs.map(a => a.getBoundingClientRect().height)))).toBeGreaterThanOrEqual(44);
      await page.keyboard.press('Tab');
      await expect(links.first()).toBeFocused();
      await page.keyboard.press('Shift+Tab');
      await expect(summary).toBeFocused();
      await page.keyboard.press('Space');
      expect(await shown()).toBe(0);
      for (const width of [639, 640, 768, 1366, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await shown(), `${width}px`).toBe(width < 640 ? 0 : all);
        await expect(summary, `${width}px`).toBeVisible({ visible: width < 640 });
        await expect(f.locator('.footer-nav h3'), `${width}px`).toBeVisible({ visible: width >= 640 });
      }
      await ctx.close();
    });
  }

  // V5: the phone footer at 150% and 200% text, and at the widths browser zoom gives a 390 px phone (260 and 195 px).
  test('phone footer with large text or browser zoom: nothing outside the screen, clipped or overlapping', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    for (const at of ['/', '/en/']) {
      await page.goto(at);
      await page.evaluate(() => { document.querySelector('.footer-more').open = true; });
      for (const [width, pct] of [...[320, 360, 390, 430].flatMap(w => [100, 150, 200].map(p => [w, p])), [260, 100], [195, 100]]) {
        await page.setViewportSize({ width, height: 844 });
        const r = await page.evaluate((t) => {
          document.documentElement.style.fontSize = `${t}%`;
          const f = document.querySelector('.site-footer');
          const seen = [...f.querySelectorAll('a, p, span, svg, summary, strong')].filter(e => { const q = e.getBoundingClientRect(); return q.width > 1 && q.height > 1; });
          const name = e => e.className.baseVal ?? (e.className || e.tagName);
          const out = seen.filter(e => { const q = e.getBoundingClientRect(); return q.right > innerWidth + 1 || q.left < -1; }).map(name);
          const clipped = seen.filter(e => getComputedStyle(e).overflow !== 'visible' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) && !(e instanceof SVGElement)).map(name);
          // the drawn lines of every text and every icon; two of them may touch (tall Arabic line boxes) but never cover each other
          const marks = [];
          const walk = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode(); n; n = walk.nextNode()) {
            const b = n.parentElement.getBoundingClientRect();
            if (!n.data.trim() || b.width <= 1 || n.parentElement.closest('.sr-only')) continue;
            const range = document.createRange(); range.selectNodeContents(n);
            for (const q of range.getClientRects()) if (q.width > 1) marks.push([n.parentElement, q, n.data.trim().slice(0, 20)]);
          }
          for (const e of f.querySelectorAll('svg')) { const q = e.getBoundingClientRect(); if (q.width > 1) marks.push([e, q, name(e)]); }
          const over = [];
          for (let i = 0; i < marks.length; i++) for (let j = i + 1; j < marks.length; j++) {
            const [a, p, x] = marks[i], [b, q, y] = marks[j];
            if (a !== b && Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > Math.min(p.height, q.height) * .4) over.push(`${x} / ${y}`);
          }
          return { out, clipped, over };
        }, pct);
        expect(r, `${at} ${width}px ${pct}%`).toEqual({ out: [], clipped: [], over: [] });
      }
    }
    await ctx.close();
  });

  // Large text (WCAG 1.4.4): the two-column footer once kept a fixed label column, which pushed the map link out of the page.
  test('footer with large text: no sideways scroll; at normal size a label and its value share a line', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    for (const at of ['/', '/en/']) {
      await page.goto(at);
      for (const width of [640, 667, 740, 844, 1024, 1280]) for (const pct of [100, 150, 200]) {
        await page.setViewportSize({ width, height: 375 });
        const r = await page.evaluate((t) => {
          document.documentElement.style.fontSize = `${t}%`;
          const f = document.querySelector('.site-footer');
          const out = [...f.querySelectorAll('a, button, p, span, svg')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 1 && (q.right > innerWidth + 1 || q.left < -1); }).map((e) => e.className.baseVal ?? e.className);
          const row = f.querySelector('.footer-place').parentElement;
          const [k, v] = [...row.children].map((e) => e.getBoundingClientRect());
          return { out, sameLine: v.top < k.bottom };
        }, pct);
        expect(r.out, `${at} ${width}px ${pct}%`).toEqual([]);
        if (pct === 100) expect(r.sameLine, `${at} ${width}px: label beside its value`).toBe(true);
      }
    }
    await ctx.close();
  });

  test('cataract page shows the post-operative photograph; lens pages link to the Lens Lab', async ({ page }) => {
    await page.goto('/procedures/cataract-surgery/');
    const img = page.locator('#p-recovery .proc-photo img');
    await expect(img).toHaveAttribute('src', 'images/surgery-phaco.jpg');
    expect((await img.getAttribute('alt')).length).toBeGreaterThan(20);
    await page.goto('/en/procedures/lens-implants/');
    await expect(page.locator('#p-types a[href="en/lens-lab/"]')).toHaveCount(1);
    expect(fs.readFileSync('src/procedures/content.js', 'utf8')).not.toContain('قصو البصر');
  });

  test('/about/ shows the biography, why each credential matters, and no pending facts', async ({ page }) => {
    const registry = JSON.parse(fs.readFileSync('content/internal-registry.json', 'utf8'));
    const pending = registry.facts.filter(f => f.display === 'pending');
    expect(pending.map(f => f.id)).toEqual(expect.arrayContaining(['role-redsea-scientific-council', 'role-sos-former-secretary']));
    for (const lang of ['ar', 'en']) {
      await page.goto(url(lang, 'about'));
      await expect(page.locator('main h1')).toHaveText(DOCTOR.identity.name[lang]);
      await expect(page.locator('.bio-lede')).toBeVisible();
      const text = await page.locator('main').innerText();
      for (const r of DOCTOR.professional.roles) expect(text).toContain(r[lang]);
      for (const q of DOCTOR.professional.qualifications) expect(text).toContain(q[lang]);
      expect(await page.locator('#profile .why').count()).toBeGreaterThanOrEqual(7);
      for (const f of pending) expect(text).not.toContain(f[lang]);
      await expect(page.locator('.about-portrait img')).toHaveAttribute('alt', /.{20,}/);
      expect(text).not.toMatch(/dr-maan-faculty|“|”/); // no conference group photo, no invented quotes
      expect(await page.locator('img[src*="dr-maan-faculty"]').count()).toBe(0);
    }
  });

  test('every public procedure is reachable from the library with its 7 cards and filter', async ({ page }) => {
    await page.goto('/en/procedures/');
    await expect(page.locator('#procedures .proc-card')).toHaveCount(PROCEDURES.length);
    await page.locator('.proc-filter .chip[data-filter="refractive"]').click();
    await expect(page.locator('#procedures .proc-card:visible')).toHaveCount(PROCEDURES.filter(p => p.group === 'refractive').length);
  });
});

test.describe('Feature loaders (src/feature-loaders.js)', () => {
  test('the Lens Lab mounts lazily on /lens-lab/ and follows language and theme', async ({ page }) => {
    await page.goto('/en/lens-lab/');
    const slot = page.locator('#lens-lab-host');
    await slot.scrollIntoViewIfNeeded();
    await expect(page.locator('.feature-lens-lab')).toHaveClass(/is-mounted/, { timeout: 30_000 });
    await expect(slot).not.toHaveAttribute('data-reserve', /.*/);
    await expect(page.locator('.feature-lens-lab .feature-static')).toBeHidden();
    await page.evaluate(() => window.toggleLang());
    await expect(page).toHaveURL(/\/lens-lab\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('.feature-lens-lab')).toHaveClass(/is-mounted/);
    // leaving the page destroys the module
    await page.locator('#site-header a.wordmark').click();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'home');
    await expect(page.locator('#lens-lab-host')).toHaveCount(0);
  });

  test('a missing module shows a written summary with a "coming soon" note, not a blank gap', async ({ page }) => {
    const hasLightJourney = fs.existsSync('src/light-journey/index.js');
    for (const lang of ['ar', 'en']) {
      await page.goto(url(lang, 'how-vision-works'));
      const feature = page.locator('.feature-light-journey');
      await expect(feature.locator('.light-path li')).toHaveCount(4);
      if (hasLightJourney) {
        await page.locator('#light-journey-host').scrollIntoViewIfNeeded();
        await expect(feature).toHaveClass(/is-mounted/, { timeout: 30_000 });
      } else {
        await expect(feature.locator('.feature-soon')).toBeVisible();
        await expect(feature.locator('.light-path')).toBeVisible();
        await expect(page.locator('#light-journey-host')).not.toHaveAttribute('data-reserve', /.*/);
        expect((await page.locator('#light-journey-host').boundingBox())?.height || 0).toBeLessThan(2);
      }
    }
  });

  test('a module that fails to load releases its reservation and offers a retry', async ({ page }) => {
    await page.route(/\/assets\/lens-lab-[^/]+\.js$/, r => r.abort()); // only the Lens Lab chunk fails
    await page.goto('/lens-lab/');
    await page.locator('#lens-lab-host').scrollIntoViewIfNeeded();
    await expect(page.locator('#lens-lab-host .feature-status')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('#lens-lab-host')).not.toHaveAttribute('data-reserve', /.*/);
    await expect(page.locator('.feature-lens-lab .feature-static')).toBeVisible();
    await expect(page.locator('#lens-lab-host [data-feature-retry]')).toBeVisible();
  });
});
