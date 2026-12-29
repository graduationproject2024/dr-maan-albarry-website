// /booking/ with the flags on (playwright.v5.config.js): the routing through the real page, in both languages, and the
// promise that the questions leave no trace. The rule itself: tests/booking-route.test.mjs.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const MAGRABI = 'https://ob.magrabi.com.sa/OnlineBooking/';
const BOOKING = 'https://booking.test.invalid';
const LANGS = [
  { lang: 'ar', home: '', path: 'booking/', q1: 'هل سبق أن أوصى لك طبيب عيون بإجراء عملية للمشكلة التي تحجز من أجلها؟', q2: 'هل هذه أول زيارة لك مع د. معن البري؟', q3: 'هل سبق أن راجعت طبيب عيون آخر بخصوص نفس المشكلة؟' },
  { lang: 'en', home: 'en/', path: 'en/booking/', q1: 'Has an eye doctor ever recommended surgery for the problem you are booking for?', q2: 'Is this your first visit with Dr. Maan Al Barry?', q3: 'Have you seen another eye doctor about this same problem before?' }
];
const KEY = { u: 'urgentOrPostOp', q1: 'priorSurgeryRecommendation', q2: 'firstWithMaan', q3: 'priorOtherSameConcern' };

const wizard = (page) => page.locator('[data-booking-wizard]');
const result = (page) => page.locator('[data-bk-result]');
const question = (page) => page.locator('[data-bk-question]');
const choose = (page, value) => question(page).locator(`button[data-value="${value}"]`).click();

async function open(page, path) {
  await page.goto(`/${path}`);
  await wizard(page).waitFor();
}

/** Answer whatever is asked from `answers` ({u,q1,q2,q3}) until a result shows; returns the questions asked. */
async function run(page, answers, onStep = async () => {}) {
  const asked = [];
  for (;;) {
    await onStep();
    if (await result(page).count()) return asked;
    const id = await question(page).getAttribute('data-bk-question');
    const short = Object.keys(KEY).find(k => KEY[k] === id);
    asked.push(short);
    expect(answers[short], `the page asked ${short}`).toBeDefined();
    await choose(page, answers[short]);
  }
}
const restart = (page) => page.locator('[data-bk="restart"]').click();

// Eight Boolean combinations (route, and the questions that may be asked), then unsure and urgent.
const TABLE = [];
for (const q1 of ['yes', 'no']) for (const q2 of ['yes', 'no']) for (const q3 of ['yes', 'no']) {
  const route = q1 === 'yes' || (q2 === 'yes' && q3 === 'no') ? 'direct' : 'magrabi';
  const asked = q1 === 'yes' ? ['u', 'q1'] : q2 === 'no' ? ['u', 'q1', 'q2'] : ['u', 'q1', 'q2', 'q3'];
  TABLE.push({ answers: { u: 'no', q1, q2, q3 }, route, asked });
}
TABLE.push(
  { answers: { u: 'no', q1: 'unsure' }, route: 'human', asked: ['u', 'q1'] },
  { answers: { u: 'no', q1: 'no', q2: 'unsure' }, route: 'human', asked: ['u', 'q1', 'q2'] },
  { answers: { u: 'no', q1: 'no', q2: 'yes', q3: 'unsure' }, route: 'human', asked: ['u', 'q1', 'q2', 'q3'] },
  { answers: { u: 'yes' }, route: 'urgent', asked: ['u'] },
  { answers: { u: 'unsure' }, route: 'urgent', asked: ['u'] }
);

async function storage(page) {
  return { ...(await page.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage }, cookie: document.cookie }))), cookies: await page.context().cookies() };
}

for (const L of LANGS) {
  test.describe(`Booking page (${L.lang})`, () => {
    test('the whole truth table: no request, no storage, no address change, nothing logged, Magrabi at every step', async ({ page }) => {
      test.setTimeout(120_000);
      await page.addInitScript(() => { try { localStorage.setItem('theme', 'light'); } catch { /* ignore */ } });
      await open(page, L.path);
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1500); // the optional desktop motion layer loads in idle time
      const requests = [], logs = [];
      page.on('request', r => requests.push(r.url()));
      page.on('console', m => logs.push(m.text()));
      const before = await storage(page);
      const url = page.url();
      const history = await page.evaluate(() => history.length);

      const everyStep = async () => {
        const urgent = await page.locator('[data-bk-result="urgent"]').count();
        const magrabi = wizard(page).locator('[data-bk-magrabi]');
        if (urgent) {
          await expect(magrabi).toHaveCount(0);
          await expect(wizard(page).locator(`a[href^="${BOOKING}"]`)).toHaveCount(0);
        } else {
          await expect(magrabi).toBeVisible();
          await expect(magrabi).toHaveAttribute('href', MAGRABI);
          await expect(magrabi).toHaveAttribute('rel', 'noopener noreferrer');
        }
        expect(page.url()).toBe(url);
      };
      for (const row of TABLE) {
        const asked = await run(page, row.answers, everyStep);
        expect(asked, JSON.stringify(row.answers)).toEqual(row.asked);
        await expect(result(page), JSON.stringify(row.answers)).toHaveAttribute('data-bk-result', row.route);
        await expect(wizard(page).locator(`a[href^="${BOOKING}"]`)).toHaveCount(row.route === 'direct' ? 1 : 0);
        await restart(page);
      }
      expect(await storage(page)).toEqual(before);
      expect(await page.evaluate(() => history.length)).toBe(history);
      expect(requests).toEqual([]);
      expect(logs).toEqual([]);
      await expect(page.locator('[data-booking-wizard] form, main form')).toHaveCount(0);
    });

    test('a surgery recommendation alone gives the direct link: origin + language, no query, no hash', async ({ page }) => {
      await open(page, L.path);
      await choose(page, 'no');
      await expect(question(page)).toHaveAttribute('data-bk-question', KEY.q1);
      await expect(wizard(page).locator('h4')).toHaveText(L.q1);
      await choose(page, 'yes');
      const link = page.locator('[data-bk-direct]');
      await expect(link).toHaveAttribute('href', `${BOOKING}/${L.lang}/`);
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      const href = new URL(await link.getAttribute('href'));
      expect([href.search, href.hash]).toEqual(['', '']);
    });

    test('control: no recommendation, first visit, seen another doctor goes to Magrabi; the wording is the owner\'s', async ({ page }) => {
      await open(page, L.path);
      await choose(page, 'no');
      await choose(page, 'no');
      await expect(wizard(page).locator('h4')).toHaveText(L.q2);
      await choose(page, 'yes');
      await expect(wizard(page).locator('h4')).toHaveText(L.q3);
      await choose(page, 'yes');
      await expect(result(page)).toHaveAttribute('data-bk-result', 'magrabi');
      await expect(page.locator(`a[href^="${BOOKING}"]`)).toHaveCount(0);
    });

    test('Back keeps the earlier answers; a changed answer drops the later ones; reload forgets', async ({ page }) => {
      await open(page, L.path);
      await run(page, { u: 'no', q1: 'no', q2: 'yes', q3: 'yes' });
      const back = page.locator('[data-bk="back"]');
      for (const [key, value] of [['q3', 'yes'], ['q2', 'yes'], ['q1', 'no']]) {
        await back.click();
        await expect(question(page)).toHaveAttribute('data-bk-question', KEY[key]);
        await expect(question(page).locator(`button[data-value="${value}"] small`)).toBeVisible();
        await expect(wizard(page).locator('h4')).toBeFocused();
      }
      await choose(page, 'yes'); // changed: direct at once
      await expect(result(page)).toHaveAttribute('data-bk-result', 'direct');
      await back.click();
      await choose(page, 'no');
      await expect(question(page)).toHaveAttribute('data-bk-question', KEY.q2);
      await expect(question(page).locator('small')).toHaveCount(0); // Q2 and Q3 were dropped
      await page.reload();
      await wizard(page).waitFor();
      await expect(question(page)).toHaveAttribute('data-bk-question', KEY.u);
      await expect(page.locator('[data-bk="back"]')).toHaveCount(0);
      // the Back/Forward cache keeps a page's memory: leaving it clears the answers too
      await choose(page, 'no');
      await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
      await expect(question(page)).toHaveAttribute('data-bk-question', KEY.u);
    });

    test('keyboard only: Tab and Enter reach a result, focus lands on each new heading, the result is announced', async ({ page }) => {
      await open(page, L.path);
      await expect(wizard(page).locator('h4')).not.toBeFocused(); // no focus is taken on arrival
      await question(page).locator('button[data-value="no"]').focus();
      await page.keyboard.press('Enter');
      await expect(wizard(page).locator('h4')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(question(page).locator('button[data-value="yes"]')).toBeFocused();
      await page.keyboard.press('Space');
      await expect(result(page).locator('h4')).toBeFocused();
      await expect(wizard(page).locator('[role="status"]')).toHaveText(await result(page).locator('h4').innerText());
    });

    test('without JavaScript: both ways, urgent advice and contacts; no dead control', async ({ browser, baseURL }) => {
      const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
      const page = await context.newPage();
      await page.goto(`/${L.path}`);
      await expect(page.locator('#booking-magrabi')).toBeVisible();
      await expect(page.locator('#booking-magrabi')).toHaveAttribute('href', MAGRABI);
      await expect(page.locator('#booking-magrabi')).toHaveAttribute('target', '_blank');
      await expect(page.locator('[data-booking-nojs]')).toBeVisible();
      await expect(page.locator('.booking-ways > li')).toHaveCount(3);
      await expect(page.locator('#booking-urgent li')).toHaveCount(4);
      await expect(page.locator('.booking-ways a[href="tel:+966554946433"]')).toBeVisible();
      await expect(page.locator('.booking-ways a[href^="https://wa.me/"]')).toBeVisible();
      await expect(page.locator('.booking-ways a[href="tel:920018000"]')).toBeVisible();
      await expect(page.locator('main button, main form, main input')).toHaveCount(0);
      await expect(page.locator(`a[href^="${BOOKING}"]`)).toHaveCount(0);
      await expect(page.locator('#booking-updates')).toHaveAttribute('href', `https://updates.test.invalid/${L.lang}/`);
      await context.close();
    });

    test('book links across the site land on the booking page', async ({ page }) => {
      test.setTimeout(90_000);
      const target = new RegExp(`/${L.path}$`);
      for (const path of ['', 'about/', 'procedures/', 'procedures/icl/', 'clinic/', 'no-such-page/']) {
        await page.goto(`/${L.home}${path}`);
        await page.locator('#app main h1').waitFor();
        // not yet hooked: the footer and the mobile bar. #clinic-booking-cta stays Magrabi on purpose.
        const hrefs = await page.locator('[data-cta="book"]').evaluateAll(links => links
          .filter(a => !a.closest('.site-footer, #booking-bar') && a.id !== 'clinic-booking-cta').map(a => a.getAttribute('href')));
        expect(hrefs.length, path).toBeGreaterThan(0);
        // an unknown address has no language of its own in the preview server: follow the language it rendered in
        const lang = await page.evaluate(() => document.documentElement.lang);
        for (const href of hrefs) expect(href, path).toBe(lang === 'ar' ? 'booking/' : 'en/booking/');
        if (path !== 'no-such-page/') expect(lang, path).toBe(L.lang);
      }
      await page.goto(`/${L.home}`);
      await page.locator('#hero-primary-cta').click();
      await expect(page).toHaveURL(target);
      await wizard(page).waitFor();
      await page.goto(`/${L.home}clinic/`);
      await page.locator('#clinic-direct-cta').click();
      await expect(page).toHaveURL(target);
      await wizard(page).waitFor();
      await expect(wizard(page)).toHaveCount(1);
    });
  });
}

// ---- every state of the questions, for axe and for the layout checks ----
const STATES = [
  ['urgent check', []], ['question 1', ['no']], ['question 2', ['no', 'no']], ['question 3', ['no', 'no', 'yes']],
  ['direct', ['no', 'yes']], ['magrabi', ['no', 'no', 'no']], ['human', ['no', 'unsure']], ['urgent', ['yes']]
];
async function eachState(page, check) {
  for (const [name, clicks] of STATES) {
    for (const value of clicks) await choose(page, value);
    await check(name);
    if (await result(page).count()) await restart(page);
    else while (await page.locator('[data-bk="back"]').count()) await page.locator('[data-bk="back"]').click();
    if (await question(page).getAttribute('data-bk-question') !== KEY.u) await page.reload().then(() => wizard(page).waitFor());
    else if (await question(page).locator('small').count()) await page.reload().then(() => wizard(page).waitFor());
  }
}

for (const L of LANGS) for (const theme of ['light', 'dark']) {
  test(`axe: every state of the booking page (${L.lang}, ${theme})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(t => { try { localStorage.setItem('theme', t); } catch { /* ignore */ } }, theme);
    await open(page, L.path);
    await eachState(page, async (name) => {
      await page.evaluate(() => Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`), name).toEqual([]);
    });
  });
}

/** Every control of the wizard, once focused, is on top at its centre: not under the header or the booking bar. */
async function uncovered(page, name) {
  const bad = await page.evaluate(() => [...document.querySelectorAll('[data-booking-wizard] :is(a, button)')].filter(el => {
    el.focus();
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !(hit && el.contains(hit)) || r.height < 44;
  }).map(el => el.textContent.trim().slice(0, 40)));
  expect(bad, `${name}: covered or under 44 px`).toEqual([]);
  // The page's own content only: at 200% text on 320 px the site header already overflows on every page (not this feature).
  const wide = await page.evaluate(() => [...document.querySelectorAll('main *')].filter(el => {
    const r = el.getBoundingClientRect();
    return r.width > 1 && !el.closest('.sr-only') && (r.right > document.documentElement.clientWidth + 1 || r.left < -1);
  }).map(el => `${el.tagName}.${el.getAttribute('class') || ''}`).slice(0, 8));
  expect(wide, `${name}: wider than the screen`).toEqual([]);
}

for (const L of LANGS) for (const [width, height, text] of [[390, 844, 100], [740, 360, 100], [320, 640, 200], [1920, 1080, 100]]) {
  test(`layout ${width}x${height}, text ${text}% (${L.lang}): nothing covered, nothing sideways`, async ({ browser, baseURL }, info) => {
    test.setTimeout(120_000);
    const context = await browser.newContext({ baseURL, viewport: { width, height }, hasTouch: width < 1024, reducedMotion: 'reduce' });
    const page = await context.newPage();
    if (text !== 100) await page.addInitScript(t => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${t}%`; }), text);
    await open(page, L.path);
    if (width < 1024) await expect(page.locator('#booking-bar')).toBeVisible();
    await eachState(page, async (name) => {
      const heading = wizard(page).locator('h4');
      if (name !== 'urgent check') await expect(heading).toBeInViewport();
      if (name === 'question 1' || name === 'direct') await page.screenshot({ path: info.outputPath(`${name}.png`) });
      await uncovered(page, name);
    });
    await page.screenshot({ path: info.outputPath('page.png'), fullPage: true });
    await context.close();
  });
}
