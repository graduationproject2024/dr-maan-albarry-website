// /privacy/ and /data-rights/ (V5). The pages say what the site does today, so these tests check the site, not only the
// text: what the browser stores, what loads from other companies, and which links leave. If the site changes, a test here
// fails until the text is corrected. Statement by statement: docs/implementation/v5-launch/PRIVACY_PAGES.md.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { build } from 'vite';
import { DOCTOR } from '../doctor-data.js';
import { PAGES, pathFor } from '../site-routes.js';
import { LEGAL_PAGES, LAST_UPDATED, STORED_ITEMS, PRIVACY_FACTS, FACTS_NEEDED, WEBSITE_CONTROLLER } from '../src/site/privacy.js';
import { privacyProblems } from '../scripts/privacy-check.mjs';

const LANGS = [['ar', 'rtl'], ['en', 'ltr']];
const KEYS = Object.keys(LEGAL_PAGES);
const url = (lang, key) => `/${pathFor(lang, null, key)}`;
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
/** One marker per flagged text: the id of its section. */
const FLAGGED = { chat: 'privacy-assistant', booking: 'privacy-booking', updates: 'privacy-updates' };

test.describe('The two pages', () => {
  test('are complete without JavaScript, in both languages, with their addresses', async ({ browser, request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    const root = sitemap.match(/<loc>([^<]+)<\/loc>/)[1];
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    for (const key of ['privacy', 'data-rights']) {
      const abs = { ar: new URL(`${key}/`, root).href, en: new URL(`en/${key}/`, root).href };
      for (const [lang, dir] of LANGS) {
        expect((await page.goto(url(lang, key))).status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang', lang);
        await expect(page.locator('html')).toHaveAttribute('dir', dir);
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.locator('h1')).toHaveText(LEGAL_PAGES[key].title[lang]);
        await expect(page.locator('main h2')).toHaveText(LEGAL_PAGES[key].sections.map((s) => s.title[lang]));
        await expect(page.locator('.legal-date time')).toHaveText(LAST_UPDATED[lang]);
        // the privacy page names who answers for the website's data (the owner's answer of 2026-12-29)
        // the name is spelled as on the rest of the site, and the sentence keeps the word the data-rights page explains
        expect(WEBSITE_CONTROLLER[lang]).toContain(lang === 'ar' ? 'د. معن البري' : 'Dr. Maan Al Barry');
        expect(WEBSITE_CONTROLLER[lang]).toContain(lang === 'ar' ? 'جهة التحكم' : 'controller');
        if (key === 'privacy') await expect(page.locator('#today .guide-body > p').first()).toHaveText(WEBSITE_CONTROLLER[lang]);
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', abs[lang]);
        for (const l of ['ar', 'en']) await expect(page.locator(`link[hreflang="${l}"]`)).toHaveAttribute('href', abs[l]);
        await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href', abs.ar);
        expect(sitemap).toContain(`<loc>${abs[lang]}</loc>`);
        // a plain web page: not medical content, not addressed to patients only
        const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
        expect(graph.map((n) => n['@type'])).toEqual(['WebPage', 'BreadcrumbList']);
        const text = await page.locator('body').innerText();
        expect(text).not.toMatch(/\bnull\b|undefined|TODO|\[object/);
      }
    }
    await ctx.close();
  });

  test('the footer of every page links to both; the bottom line links to the privacy page', () => {
    for (const p of PAGES) {
      const html = fs.readFileSync(path.join('dist', p.path, 'index.html'), 'utf8');
      const footer = html.slice(html.indexOf('<footer'), html.indexOf('</footer>'));
      for (const key of ['privacy', 'data-rights']) expect(footer, `${p.path} → ${key}`).toContain(`href="${pathFor(p.lang, null, key)}"`);
      expect(footer.slice(footer.indexOf('footer-links')), p.path).toContain(`href="${pathFor(p.lang, null, 'privacy')}"`);
    }
  });

  for (const [lang] of LANGS) {
    test(`the footer link opens the page, the contact link lands on the clinic's published numbers (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(lang === 'en' ? '/en/' : '/');
      const link = page.locator('.footer-links a').first();
      await link.scrollIntoViewIfNeeded();
      expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${url(lang, 'privacy')}$`));
      await expect(page.locator('h1')).toHaveText(LEGAL_PAGES.privacy.title[lang]);
      await page.locator('#photos .link-quiet').click();
      await expect(page).toHaveURL(new RegExp(`${url(lang, 'data-rights')}#contact$`));
      const box = page.locator('#contact');
      await expect(box).toBeInViewport();
      await expect(box.locator('[data-cta="call"]')).toHaveAttribute('href', `tel:${DOCTOR.contact.clinicDirect.tel}`);
      expect(await box.locator('[data-cta="whatsapp"]').getAttribute('href')).toContain(`https://wa.me/${DOCTOR.contact.whatsapp.number}?text=`);
      await expect(box).toContainText(DOCTOR.contact.clinicDirect.display);
      await expect(box).toContainText(DOCTOR.clinic.workingHours[lang]);
      expect(await page.locator('main a[href^="mailto:"]').count()).toBe(0); // no address has been published (doctor-data.js email: null)
    });
  }

  test('no sideways scroll from 320 px to desktop, both themes', async ({ page }) => {
    for (const theme of ['light', 'dark']) {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      for (const w of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width: w, height: 844 });
        for (const key of KEYS) for (const [lang] of LANGS) {
          await page.goto(url(lang, key));
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          expect(await page.evaluate(() => document.documentElement.scrollWidth), `${key} ${lang} ${w}`).toBeLessThanOrEqual(w);
        }
      }
    }
  });
});

test.describe('What the privacy page says is what the site does', () => {
  test('stored items: exactly the keys the code writes', () => {
    const keys = STORED_ITEMS.map((s) => s.key);
    // every write in the site's own code. The two clinical review panels (review.js) also save, but only on the test-only
    // preview pages: main.js never starts a simulator in review mode.
    const files = ['main.js', 'index.html', ...walk('src').filter((f) => /\.(js|ts)$/.test(f) && !/[\\/]review\.js$/.test(f))];
    const writes = files.flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/(localStorage|sessionStorage)\s*(?:\.setItem\(\s*([^,]+),|\[)/g)].map((m) => `${m[1]}:${m[2]}`));
    expect(writes.sort()).toEqual(["localStorage:'lang'", "localStorage:'theme'", 'localStorage:VSIM_STORE', 'sessionStorage:GUARD_KEY']);
    const main = fs.readFileSync('main.js', 'utf8');
    expect(main).toContain("const VSIM_STORE = 'lens-lab-choice';");
    expect(main).not.toMatch(/\breview:\s*true/);
    expect(keys).toEqual(['lang', 'theme', 'lens-lab-choice']);
    expect(files.map((f) => fs.readFileSync(f, 'utf8')).join('\n')).not.toMatch(/document\.cookie|indexedDB|serviceWorker|sendBeacon/);
    // returning-visitor.spec.js checks a visit without the simulator: the same list without the simulator's key
    const visit = fs.readFileSync('tests/returning-visitor.spec.js', 'utf8').match(/toEqual\(\{ local: (\[[^\]]*\]), session: \[\], cookie: '' \}\)/);
    expect(JSON.parse(visit[1].replace(/'/g, '"'))).toEqual(keys.filter((k) => k !== 'lens-lab-choice').sort());
  });

  test('the buttons the page names carry those names', () => {
    const main = fs.readFileSync('main.js', 'utf8'), sim = fs.readFileSync('src/vision-sim/i18n.js', 'utf8');
    const [lang, , lens] = STORED_ITEMS;
    expect(main).toContain("tr('إعادة ضبط اللغة والمظهر', 'Reset language and theme')");
    expect(lang.clear.ar).toContain('«إعادة ضبط اللغة والمظهر»');
    expect(lang.clear.en).toContain('“Reset language and theme”');
    expect(sim).toContain("reset: 'إعادة الضبط'");
    expect(sim).toContain("reset: 'Reset'");
    expect(lens.clear.ar).toContain('«إعادة الضبط»');
    expect(lens.clear.en).toContain('“Reset”');
  });

  test('stored items: each reset control clears what the page says it clears', async ({ page }) => {
    test.setTimeout(120_000);
    const stored = () => page.evaluate(() => Object.keys(localStorage).sort());
    // The 3D picture is never delivered: the controls work and save without it, so this also runs where there is no GPU.
    await page.route(/assets\/pipeline-[^/]*\.js$/, () => {});
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/en/lens-lab/');
    await page.locator('#simulator-host').scrollIntoViewIfNeeded();
    const reset = page.locator('#simulator-host [data-ref="reset"]');
    await reset.waitFor({ timeout: 60_000 });
    expect(await stored(), 'nothing before a choice').toEqual([]);
    const lens = page.locator('#simulator-host [data-ref="lensA"] input[type="radio"]').nth(2);
    await lens.evaluate((el) => el.click());
    await expect.poll(stored).toEqual(['lens-lab-choice']);
    await expect(page).toHaveURL(/[?&]lens=/); // "the choice also shows in the page address"
    await page.evaluate(() => window.toggleTheme());
    await page.evaluate(() => localStorage.setItem('lang', 'en')); // the switch itself: returning-visitor.spec.js
    expect(await stored()).toEqual(STORED_ITEMS.map((s) => s.key).sort());
    // the footer button: language and theme only
    await expect(page.locator('#prefs-reset')).toHaveText('Reset language and theme');
    await page.locator('#prefs-reset').evaluate((el) => el.click());
    expect(await stored()).toEqual(['lens-lab-choice']);
    // the simulator's own button
    await expect(reset).toHaveText('Reset');
    await reset.evaluate((el) => el.click());
    await expect.poll(stored).toEqual([]);
  });

  test('every page: no cookie, nothing stored, only the clinic page asks another company (Google), other sites open in a new tab', async ({ browser }) => {
    test.setTimeout(240_000);
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const asked = {}; // page → outside hosts it requested
    let at = '';
    await ctx.route(/^https?:\/\/(?!localhost)/, (r) => { (asked[at] ||= new Set()).add(new URL(r.request().url()).host); return r.fulfill({ status: 204, body: '' }); });
    for (const p of PAGES) {
      at = `/${p.path}`;
      await page.goto(at);
      await page.locator('main h1').waitFor();
      await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 800) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } });
      const seen = await page.evaluate(() => ({
        cookie: document.cookie, local: Object.keys(localStorage), session: Object.keys(sessionStorage),
        frames: [...document.querySelectorAll('iframe')].map((f) => new URL(f.src).host),
        sameTab: [...document.querySelectorAll('a[href^="http"]')].filter((a) => a.origin !== location.origin && a.target !== '_blank').map((a) => a.href)
      }));
      expect(seen, at).toEqual({ cookie: '', local: [], session: [], frames: p.page === 'clinic' ? ['maps.google.com'] : [], sameTab: [] });
    }
    expect(Object.fromEntries(Object.entries(asked).map(([k, v]) => [k, [...v]]))).toEqual({ '/clinic/': ['maps.google.com'], '/en/clinic/': ['maps.google.com'] });
    expect(await ctx.cookies()).toEqual([]);
    await ctx.close();
  });

  test('the questionnaire: answers are not in the WhatsApp message, the address or storage, and a reload clears them', async ({ page }) => {
    const out = [];
    page.on('request', (r) => { if (r.method() !== 'GET') out.push(r.url()); });
    await page.goto('/en/education/');
    const start = page.url();
    const picked = [];
    for (let i = 0; i < 4; i++) {
      const option = page.locator('.q-option').nth(1);
      picked.push((await option.innerText()).trim());
      await option.click();
      await page.locator('.q-nav .btn-primary').click();
    }
    const wa = decodeURIComponent(await page.locator('.q-result [data-cta="whatsapp"]').getAttribute('href'));
    for (const a of picked) expect(wa).not.toContain(a);
    expect(page.url()).toBe(start);
    expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([[], []]);
    expect(out).toEqual([]);
    await page.reload();
    await expect(page.locator('.q-step-label')).toContainText('Step 1');
    await expect(page.locator('.q-option.selected')).toHaveCount(0);
  });
});

test.describe('Text of features that are off', () => {
  test('is on no built page, and not in the code once the flags exist', () => {
    // The flag constants come from vite.config.js together with feature-flags.js. Without them the bundler cannot remove the
    // branch, so the scripts are then covered by the build below only.
    const files = walk('dist').filter((f) => (fs.existsSync('feature-flags.js') ? /\.(html|js|txt|json|xml)$/ : /\.(html|txt|json|xml)$/).test(f));
    expect(files.length).toBeGreaterThan(40);
    const found = files.flatMap((f) => Object.values(FLAGGED).filter((m) => fs.readFileSync(f, 'utf8').includes(m)).map((m) => `${m} in ${f}`));
    expect(found).toEqual([]);
  });

  test('is removed from a build with the flags off; with flags and facts it is there, and without facts the two service texts stay out', async () => {
    test.setTimeout(120_000);
    /** The page text module alone, built with these flags. */
    const bundle = async (on, facts) => {
      const flag = (name) => String(on.includes(name));
      const out = await build({
        configFile: false, logLevel: 'silent',
        define: { __FLAG_CHAT__: flag('chat'), __FLAG_BOOKING__: flag('booking'), __FLAG_UPDATES__: flag('updates') },
        plugins: facts ? [{ name: 'facts', enforce: 'pre', transform: (code, id) => (id.endsWith('privacy.js') ? code.replace(/^( {2}\w+): null/gm, "$1: { ar: 'قيمة-اختبار', en: 'TEST-FACT' }") : null) }] : [],
        build: { write: false, minify: true, lib: { entry: path.resolve('src/site/privacy.js'), formats: ['es'], fileName: 'p' } }
      });
      const code = [out].flat()[0].output[0].code;
      return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`).then((m) => ({ code, text: JSON.stringify(m.LEGAL_PAGES) }));
    };
    const off = await bundle([], false);
    for (const m of Object.values(FLAGGED)) expect(off.code).not.toContain(m);
    const all = Object.keys(FLAGGED);
    const on = await bundle(all, true);
    for (const m of Object.values(FLAGGED)) expect(on.text).toContain(m);
    expect(on.text).toContain('TEST-FACT');
    expect(on.text).not.toMatch(/undefined|null/);
    const undecided = await bundle(all, false);
    expect(undecided.text).toContain(FLAGGED.chat);
    expect(undecided.text).not.toContain(FLAGGED.booking);
    expect(undecided.text).not.toContain(FLAGGED.updates);
  });

  test('the build stops when booking or updates is on and a fact is not decided', () => {
    const fact = { ar: 'نص', en: 'text' };
    const all = Object.fromEntries(Object.keys(PRIVACY_FACTS).map((k) => [k, fact]));
    expect(privacyProblems({})).toEqual([]);
    expect(privacyProblems({ chat: true }, {})).toEqual([]); // the assistant collects nothing
    for (const [flag, names] of Object.entries(FACTS_NEEDED)) {
      expect(privacyProblems({ [flag]: true }, all)).toEqual([]);
      for (const n of names) for (const bad of [null, '', 'text', { ar: 'نص' }, { ar: ' ', en: 'text' }]) expect(privacyProblems({ [flag]: true }, { ...all, [n]: bad }), `${flag} ${n}`).toHaveLength(1);
    }
    expect(JSON.parse(fs.readFileSync('package.json', 'utf8')).scripts.build).toContain('node scripts/privacy-check.mjs');
    // the script itself, in a copy of the project with one flag on
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'privacy-check-'));
    try {
      for (const f of ['scripts/privacy-check.mjs', 'src/site/privacy.js']) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.copyFileSync(f, path.join(dir, f)); }
      fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
      const run = (flags, env = {}) => {
        fs.writeFileSync(path.join(dir, 'feature-flags.js'), `export const effectiveFlags = () => (${JSON.stringify(flags)});`);
        return spawnSync(process.execPath, [path.join(dir, 'scripts/privacy-check.mjs')], { encoding: 'utf8', env: { ...process.env, DEPLOY: '', ALLOW_MISSING_PRIVACY_FACTS: '', ...env } });
      };
      const undecided = Object.values(PRIVACY_FACTS).some((v) => !v);
      expect(run({ chat: true, directBooking: false, clinicUpdates: false }).status).toBe(0);
      test.skip(!undecided, 'every fact is decided: the script has nothing to stop');
      const stopped = run({ directBooking: true });
      expect(stopped.status).toBe(1);
      expect(stopped.stderr).toContain('PRIVACY_FACTS.controller is not decided');
      expect(run({ clinicUpdates: true }).status).toBe(1);
      expect(run({ directBooking: true }, { ALLOW_MISSING_PRIVACY_FACTS: '1' }).status).toBe(0);
      expect(run({ directBooking: true }, { ALLOW_MISSING_PRIVACY_FACTS: '1', DEPLOY: '1' }).status).toBe(1);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
});
