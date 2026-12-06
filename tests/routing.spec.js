// Path-based routing under a relative base: deep links, history, language/theme persistence,
// section links across pages, and serving from a GitHub Pages-style subpath.
import { test, expect } from '@playwright/test';
import { DOCTOR, PROCEDURES } from '../doctor-data.js';

const name = slug => PROCEDURES.find(p => p.slug === slug).name;

test.describe('Deep links', () => {
  for (const [url, lang, slug] of [['/en/procedures/icl/', 'en', 'icl'], ['/procedures/corneal-transplant/', 'ar', 'corneal-transplant'], ['/en/', 'en', null], ['/', 'ar', null]]) {
    test(`direct load ${url}`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      page.on('response', r => { if (r.status() >= 400 && r.url().startsWith('http://localhost')) errors.push(`HTTP ${r.status()} ${r.url()}`); });
      await page.goto(url);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('main h1')).toHaveText(slug ? name(slug)[lang] : DOCTOR.identity.name[lang]);
      // <base> is pinned to the absolute site root, so relative URLs keep working after navigation
      expect(await page.evaluate(() => document.baseURI)).toBe(new URL('/', page.url()).href);
      expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toBeTruthy();
      expect(errors).toEqual([]);
    });
  }
});

test.describe('History and navigation', () => {
  test('home → procedure → related procedure → back → back → forward', async ({ page }) => {
    await page.goto('/en/');
    await page.locator('#procedures a[href="en/procedures/lens-implants/"]').click(); // featured card or the "Also" index
    await expect(page).toHaveURL(/\/en\/procedures\/lens-implants\/$/);
    await page.locator('.proc-related a.proc-card-link').first().click();
    const firstRelated = PROCEDURES.find(p => p.slug === 'lens-implants').related[0];
    await expect(page).toHaveURL(new RegExp(`/en/procedures/${firstRelated}/$`));
    await expect(page.locator('main h1')).toHaveText(name(firstRelated).en);
    await page.goBack();
    await expect(page.locator('main h1')).toHaveText(name('lens-implants').en);
    await page.goBack();
    await expect(page.locator('h1.hero-title')).toHaveText(DOCTOR.identity.name.en);
    await page.goForward();
    await expect(page.locator('main h1')).toHaveText(name('lens-implants').en);
  });

  test('header links work from a procedure page (land on the dedicated page, at the top)', async ({ page }) => {
    // Phase 1: header items are pages (/clinic/, /about/, …) instead of homepage anchors
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/procedures/icl/');
    await page.locator('#site-header .nav-links a[data-section="clinic"]').click();
    await expect(page).toHaveURL(/\/clinic\/$/);
    await expect(page.locator('main')).toHaveAttribute('data-page', 'clinic');
    await expect.poll(() => page.locator('main h1').evaluate(e => e.getBoundingClientRect().top), { timeout: 4000 }).toBeLessThan(200);
    await expect(page.locator('#site-header .nav-links a[data-section="clinic"]')).toHaveAttribute('aria-current', 'page');
    // homepage anchors still work across pages
    await page.goto('/#clinic');
    await expect.poll(() => page.locator('#clinic').evaluate(e => e.getBoundingClientRect().top), { timeout: 4000 }).toBeLessThan(200);
  });

  test('table of contents and breadcrumbs stay on the right page', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/en/procedures/keratoconus-cxl/');
    await page.locator('.proc-toc a[href$="#p-risks"]').click();
    await expect(page).toHaveURL(/\/en\/procedures\/keratoconus-cxl\/#p-risks$/);
    await expect.poll(() => page.locator('#p-risks').evaluate(e => e.getBoundingClientRect().top), { timeout: 4000 }).toBeLessThan(200);
    await page.locator('.crumbs a').nth(1).click();
    // Phase 1: the "Procedures" crumb opens the procedure library page
    await expect(page).toHaveURL(/\/en\/procedures\/$/);
    await expect(page.locator('main')).toHaveAttribute('data-page', 'procedures');
    await expect(page.locator('#procedures .proc-card')).toHaveCount(PROCEDURES.length);
    await expect.poll(() => page.locator('main h1').evaluate(e => e.getBoundingClientRect().top), { timeout: 4000 }).toBeLessThan(200);
  });

  test('skip link targets main on the current page', async ({ page }) => {
    await page.goto('/en/procedures/icl/');
    await expect(page.locator('.skip-link')).toHaveAttribute('href', 'en/procedures/icl/#main');
  });
});

test.describe('Language and theme persistence', () => {
  test('switching language on a procedure page opens its counterpart URL and survives reload', async ({ page }) => {
    await page.goto('/procedures/keratoconus-cxl/');
    await page.locator('button[data-act="lang"]').first().click();
    await expect(page).toHaveURL(/\/en\/procedures\/keratoconus-cxl\/$/);
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('main h1')).toHaveText(name('keratoconus-cxl').en);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en\/procedures\/keratoconus-cxl\/$/);
    await page.reload();
    await expect(page.locator('main h1')).toHaveText(name('keratoconus-cxl').en);
    await page.locator('button[data-act="lang"]').first().click();
    await expect(page).toHaveURL(/\/procedures\/keratoconus-cxl\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  });

  test('a saved English choice moves the bare root to /en/', async ({ page }) => {
    await page.addInitScript(() => { try { localStorage.setItem('lang', 'en'); } catch (e) { /* ignore */ } });
    await page.goto('/');
    await expect(page).toHaveURL(/\/en\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('theme choice persists across client navigation and reload', async ({ browser }) => {
    const ctx = await browser.newContext({ colorScheme: 'light' });
    const page = await ctx.newPage();
    await page.goto('/en/');
    await page.locator('[data-act="theme"]').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.locator('#procedures a.pgal-link').first().click(); // homepage gallery (image + name, 2026-11-23)
    await expect(page.locator('main h1')).toHaveText(PROCEDURES[0].name.en);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await ctx.close();
  });
});

test.describe('Served from a subpath (GitHub Pages)', () => {
  test('/dr-maan-albarry-website/… resolves assets and keeps navigation under the subpath', async ({ page, baseURL }) => {
    const origin = new URL(baseURL).origin;
    const sub = '/dr-maan-albarry-website';
    // emulate Pages: every request under the subpath is answered by the same file at the root
    // A request the browser itself abandons while this handler is still fetching (a speculative preload replaced
    // once <base> is pinned, or a request from a page that has just been navigated away) can no longer be answered:
    // Playwright then throws "Route is already handled". On a loaded machine that window is long enough to hit (seen
    // 1 in 150 runs at 8 workers). Such requests are recorded and checked below instead of failing the handler.
    const abandoned = [];
    await page.route(`${origin}${sub}/**`, async route => {
      const url = route.request().url().replace(`${origin}${sub}/`, `${origin}/`);
      let res;
      try { res = await route.fetch({ url }); await route.fulfill({ response: res }); }
      catch (e) { if (!/already handled|Target page, context or browser has been closed|Request context disposed/i.test(String(e))) throw e; abandoned.push({ url: route.request().url(), type: route.request().resourceType() }); }
    });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(origin)) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    await page.goto(`${sub}/en/procedures/icl/`);
    await expect(page.locator('main h1')).toHaveText(name('icl').en);
    expect(await page.evaluate(() => document.baseURI)).toBe(`${origin}${sub}/`);
    expect(await page.evaluate(() => [...document.styleSheets].length)).toBeGreaterThan(0);
    await page.locator('.proc-related a.proc-card-link').first().click();
    await expect(page).toHaveURL(new RegExp(`^${origin}${sub}/en/procedures/[a-z-]+/$`));
    await page.locator('.crumbs a').first().click();
    await expect(page).toHaveURL(`${origin}${sub}/en/`);
    await expect(page.locator('h1.hero-title')).toHaveText(DOCTOR.identity.name.en);
    await page.locator('button[data-act="lang"]').first().click();
    await expect(page).toHaveURL(`${origin}${sub}/`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    expect(errors).toEqual([]);
    // Late lazy-image requests may still be in the handler above: let them finish, so none is cut off when the context closes.
    // Named step: a full-suite timeout on 2026-12-06 (FS-10) listed no pending action, which points here; the step name
    // makes the next failure say so.
    await test.step('wait for subpath requests still in the handler', () => page.unrouteAll({ behavior: 'wait' }));
    // nothing the page needed was lost: an abandoned request is never the page itself
    expect(abandoned.filter(r => r.type === 'document'), `abandoned: ${JSON.stringify(abandoned)}`).toEqual([]);
    if (abandoned.length) test.info().annotations.push({ type: 'abandoned requests', description: JSON.stringify(abandoned) });
  });
});

// Final stabilization, section 8.3: an address that is not a page of this site used to show a silent copy of the home
// page under an SPA fallback, and GitHub's generic error page on GitHub Pages. It now shows the site's own not-found
// page (in the reader's language, noindex, no canonical), and the build ships a 404.html for static hosts.
// Two kinds of host are covered. A static host (GitHub Pages, the live site) answers an unknown address with
// 404.html and status 404: every unknown address works. A host with an SPA fallback answers with index.html and
// status 200: deep unknown addresses work; a single unknown folder such as /x/ cannot be told apart from the site
// living under /x/ (the same build must run under any sub-path), so that one case needs the host to serve 404.html.
const lostPage = async (page) => {
  const fs = await import('node:fs');
  const body = fs.readFileSync('dist/404.html', 'utf8');
  await page.route(/\/(no-such-page|old)\//, r => (r.request().resourceType() === 'document' ? r.fulfill({ status: 404, contentType: 'text/html; charset=utf-8', body }) : r.continue()));
};
test.describe('Unknown addresses', () => {
  for (const [url, lang, title, host] of [['/no-such-page/', 'ar', 'هذه الصفحة غير موجودة', 'static'], ['/en/no-such-page/', 'en', 'This page does not exist', 'static'], ['/en/procedures/not-a-procedure/', 'en', 'This page does not exist', 'spa'], ['/a/b/c/d', 'ar', 'هذه الصفحة غير موجودة', 'spa']]) {
    test(`${url} shows the not-found page, not the home page (${host === 'static' ? 'static host: 404.html' : 'SPA fallback'})`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      if (host === 'static') await lostPage(page);
      const res = await page.goto(url);
      if (host === 'static') expect(res.status()).toBe(404);
      await expect(page.locator('main[data-page="not-found"] h1')).toHaveText(title);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      expect(await page.locator('link[rel="canonical"][href]').count(), 'no canonical address').toBe(0);
      expect(await page.locator('link[rel="alternate"][hreflang][href]').count(), 'no hreflang').toBe(0);
      expect(await page.title()).toMatch(lang === 'en' ? /Page not found/ : /الصفحة غير موجودة/);
      await expect(page.locator('#hero-primary-cta')).toHaveCount(0); // not the home page
      await expect(page.locator('#site-header')).toBeVisible();
      await expect(page.locator('main a[data-cta="book"]')).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test('the links lead back into the site, Back returns, and the page head is restored', async ({ page }) => {
    await lostPage(page);
    await page.goto('/en/no-such-page/');
    await page.locator('.not-found-links a').first().click();
    await expect(page).toHaveURL(/\/en\/$/);
    await expect(page.locator('main h1')).toHaveText(DOCTOR.identity.name.en);
    await expect(page.locator('meta[name="robots"][data-not-found]')).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en\/$/);
    await page.goBack();
    await expect(page.locator('main[data-page="not-found"] h1')).toBeVisible();
    await page.locator('.not-found-links a').nth(1).click();
    await expect(page).toHaveURL(/\/en\/procedures\/$/);
  });

  test('the language switch changes the not-found page in place', async ({ page }) => {
    await lostPage(page);
    await page.goto('/no-such-page/');
    await expect(page.locator('main h1')).toHaveText('هذه الصفحة غير موجودة');
    await page.locator('[data-act="lang"]').first().click();
    await expect(page.locator('main h1')).toHaveText('This page does not exist');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    expect(new URL(page.url()).pathname).toBe('/no-such-page/');
  });

  test('the build ships 404.html for static hosts: site-root base, noindex, readable without JavaScript', async () => {
    const fs = await import('node:fs');
    const html = fs.readFileSync('dist/404.html', 'utf8');
    expect(html).toMatch(/<base href="\/[^"]*">/);
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toMatch(/rel="canonical"|hreflang=|application\/ld\+json|<meta name="site-route"/);
    expect(html).toContain('هذه الصفحة غير موجودة');
    expect(html).toContain('This page does not exist');
    expect(html).toMatch(/<script type="module"[^>]*src="\.\/assets\/index-/);
    expect(fs.readFileSync('dist/sitemap.xml', 'utf8')).not.toContain('404');
  });

  test('404.html served at a deep address boots the app from the site root', async ({ page }) => {
    const fs = await import('node:fs');
    const body = fs.readFileSync('dist/404.html', 'utf8');
    const failed = [];
    page.on('response', r => { if (r.status() >= 400 && /\/assets\//.test(r.url())) failed.push(r.url()); });
    await page.route('**/en/old/removed/page', r => r.fulfill({ status: 404, contentType: 'text/html; charset=utf-8', body }));
    await page.goto('/en/old/removed/page');
    await expect(page.locator('main[data-page="not-found"] h1')).toHaveText('This page does not exist');
    await expect(page.locator('#site-header')).toBeVisible();
    expect(failed, 'scripts and styles load from the site root').toEqual([]);
  });
});
