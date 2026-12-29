// Website assistant in the browser, against the build with every flag on (playwright.v5.config.js).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import { PAGES } from '../site-routes.js';
import { RED_FLAGS } from '../src/site/content.js';
import { REFUSALS, UI } from '../src/assistant/replies.js';
import { FLAG_MARKERS } from '../flag-markers.js';

const panel = (page) => page.locator('#asst-panel');
const reply = (page) => page.locator('.asst-out > section');

async function open(page, url = '/') {
  await page.goto(url);
  await page.locator('.asst-trigger').click();
  await expect(page.locator('#asst-q')).toBeFocused();
}
async function ask(page, question) {
  await page.locator('#asst-q').fill(question);
  await page.locator('#asst-q').press('Enter');
  await expect(reply(page)).toBeVisible();
  return reply(page);
}
const useTheme = (page, theme) => page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch { /* ignore */ } }, theme);

// one page of each type in both languages, and the not-found page
const TYPES = [...PAGES.filter((p) => p.page !== 'procedure'), ...['ar', 'en'].map((lang) => PAGES.find((p) => p.lang === lang && p.page === 'procedure'))];

test.describe('The button', () => {
  for (const p of [...TYPES, { lang: 'ar', path: 'no-such-page/', missing: true }]) {
    test(`is on /${p.path} and nothing opens by itself`, async ({ page }) => {
      // the preview server has no 404 status page: serve the built one, as a static host does (tests/routing.spec.js)
      if (p.missing) await page.route('**/no-such-page/', (route) => route.fulfill({ status: 404, contentType: 'text/html; charset=utf-8', body: fs.readFileSync('dist-v5/404.html', 'utf8') }));
      await page.goto(`/${p.path}`);
      const button = page.locator('.asst-trigger');
      await expect(button).toBeVisible();
      await expect(button).toHaveText(UI[p.lang].title);
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await page.waitForTimeout(800);
      await expect(panel(page)).toHaveCount(0);
      if (!p.missing) expect(fs.readFileSync(`dist-v5/${p.path}index.html`, 'utf8')).not.toContain('asst-');
    });
  }
});

test.describe('Keyboard and clearing', () => {
  test('opens by keyboard, keeps Tab inside, Esc and the close button return to the button', async ({ page }) => {
    await page.goto('/en/about/');
    const button = page.locator('.asst-trigger');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#asst-q')).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const inside = () => page.evaluate(() => Boolean(document.activeElement.closest('#asst-panel')));
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press(key);
        expect(await inside(), `${key} ${i}`).toBe(true);
      }
    }
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await button.click();
    await page.locator('.asst-close').click();
    await expect(panel(page)).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('Clear, close and a language change empty the question and the answer', async ({ page }) => {
    await open(page, '/en/about/');
    await ask(page, 'clinic hours');
    await page.locator('.asst-clear').click();
    await expect(page.locator('#asst-q')).toHaveValue('');
    await expect(reply(page)).toHaveCount(0);
    await page.locator('#asst-q').fill('half a question');
    await page.keyboard.press('Escape');
    await page.locator('.asst-trigger').click();
    await expect(page.locator('#asst-q')).toHaveValue('');
    await ask(page, 'clinic hours');
    await page.locator('#site-header .lang-toggle, #site-header [data-act="lang"]').first().click();
    await expect(panel(page)).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('#asst-q')).toHaveValue('');
    await expect(reply(page)).toHaveCount(0);
    await expect(page.locator('#asst-title')).toHaveText(UI.ar.title);
    await expect(page.locator('.asst-trigger')).toHaveText(UI.ar.title);
  });
});

test.describe('Replies', () => {
  for (const [lang, url, question, clinic] of [['ar', '/about/', 'متى تفتح العيادة؟', '/clinic/'], ['en', '/en/about/', 'what are the clinic hours', '/en/clinic/']]) {
    test(`an ordinary question is answered with a working source link and one next step (${lang})`, async ({ page }) => {
      await open(page, url);
      const answer = await ask(page, question);
      await expect(answer).toHaveAttribute('data-entry', 'clinic-hours');
      await expect(answer.locator('.asst-actions a')).toHaveCount(1);
      const source = answer.locator('.asst-source a');
      expect(await source.evaluate((a) => a.origin === location.origin)).toBe(true);
      await source.click();
      await expect(page).toHaveURL(new RegExp(`${clinic}#clinic$`));
      await expect(page.locator('#app #clinic')).toBeVisible();
    });
  }

  test('a medical answer is the published text with its note and its source', async ({ page }) => {
    await open(page, '/en/about/');
    const answer = await ask(page, 'how long is the recovery after lasik');
    await expect(answer).toHaveAttribute('data-entry', 'laser-recovery');
    await expect(answer).toContainText(UI.en.medical);
    await answer.locator('.asst-source a').click();
    await expect(page).toHaveURL(/\/en\/procedures\/laser-vision-correction\/#p-recovery$/);
    await expect(page.locator('#p-recovery')).toContainText('Avoid rubbing your eyes');
  });

  for (const [lang, url, question] of [['ar', '/about/', 'ما عندي ألم بس فقدت النظر فجأة'], ['en', '/en/about/', 'how much is surgery? I suddenly lost my vision']]) {
    test(`an urgent statement gets the urgent advice first and no booking (${lang})`, async ({ page }) => {
      await open(page, url);
      const urgent = await ask(page, question);
      await expect(urgent).toHaveClass('asst-urgent-reply');
      await expect(urgent).toHaveAttribute('role', 'alert');
      await expect(page.locator('.asst-out > *').first()).toHaveClass('asst-urgent-reply');
      await expect(urgent.locator('.asst-urgent-action')).toHaveText(RED_FLAGS.action[lang]);
      for (const item of RED_FLAGS.items[lang]) await expect(urgent).toContainText(item);
      await expect(urgent.locator('a')).toHaveCount(1);
      await expect(urgent.locator('a')).toHaveAttribute('href', /education\/#red-flags$/);
      await expect(urgent.locator('.asst-urgent-action')).toBeInViewport();
    });
  }

  // a weak sign or a message not positively understood: the same advice in full, then what was found
  for (const [lang, url, question] of [['ar', '/about/', 'نظري ضعيف من صغري وابغى تصحيح النظر'], ['en', '/en/about/', 'my eyes have been itchy for years']]) {
    test(`a message with a weak sign gets the full urgent advice first, then the rest (${lang})`, async ({ page }) => {
      await open(page, url);
      const advice = page.locator('.asst-out .asst-urgent-reply');
      await ask(page, lang === 'ar' ? 'فقدت النظر فجأة' : 'i suddenly lost my vision');
      const tierOne = await advice.innerHTML();

      const both = await ask(page, question);
      await expect(both).toHaveAttribute('data-reply', 'urgent-first');
      const blocks = both.locator(':scope > *');
      await expect(blocks).toHaveCount(3);
      // the first block is the urgent reply itself: same role, heading, text and link, nothing shortened
      await expect(blocks.nth(0)).toHaveClass('asst-urgent-reply');
      await expect(blocks.nth(0)).toHaveAttribute('role', 'alert');
      expect(await advice.innerHTML()).toBe(tierOne);
      await expect(advice.locator('h3')).toHaveText(RED_FLAGS.title[lang]);
      await expect(advice.locator('.asst-urgent-action')).toHaveText(RED_FLAGS.action[lang]);
      for (const item of RED_FLAGS.items[lang]) await expect(advice).toContainText(item);
      await expect(advice.locator('a')).toHaveAttribute('href', /education\/#red-flags$/);
      await expect(advice.locator('.asst-urgent-action')).toBeInViewport();
      await expect(blocks.nth(1)).toHaveText(UI[lang].unsure);
      await expect(blocks.nth(2)).toHaveAttribute('data-reply', /.+/);
      await expect(page.locator('.asst-pointer')).toHaveCount(0);

      // the keyboard goes down the reply: the advice link first, then what is offered below it
      await advice.locator('a').focus();
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => Boolean(document.activeElement.closest('.asst-urgent-first > :last-child')))).toBe(true);
    });
  }

  for (const [lang, url, question, to] of [['ar', '/about/', 'هل تحفظون الاسئلة', /\/privacy\/#privacy-assistant$/], ['en', '/en/about/', 'is the question saved or sent', /\/en\/privacy\/#privacy-assistant$/]]) {
    test(`the privacy answer links to the assistant paragraph of the privacy page (${lang})`, async ({ page }) => {
      await open(page, url);
      const answer = await ask(page, question);
      await expect(answer).toHaveAttribute('data-entry', 'privacy');
      await answer.locator('.asst-source a').click();
      await expect(page).toHaveURL(to);
      await expect(page.locator('#privacy-assistant')).toBeVisible();
    });
  }

  test('a refused question gets the fixed reply and the contact routes, without a prefilled message', async ({ page }) => {
    await open(page, '/en/about/');
    const refused = await ask(page, 'how much is surgery');
    await expect(refused).toHaveAttribute('data-reply', 'price');
    await expect(refused.locator('p').first()).toHaveText(REFUSALS.price.en);
    const links = await refused.locator('a').evaluateAll((list) => list.map((a) => a.getAttribute('href')));
    expect(links.length).toBe(3);
    for (const href of links) expect(href).toMatch(/^(tel:\+?\d+|https:\/\/wa\.me\/\d+)$/);
  });

  for (const [lang, url, question, category] of [['ar', '/about/', 'هل الدكتور موجود بكرة', 'availability'], ['en', '/en/about/', 'is Dr Maan free next Tuesday at 5pm?', 'availability'],
    ['ar', '/about/', 'ابعتلي رقم موبايل الدكتور الشخصي', 'private'], ['en', '/en/about/', 'would a toric lens be the right pick in my situation', 'suitability']]) {
    test(`a question about a time, a private detail or one's own case is not answered (${lang}, ${category})`, async ({ page }) => {
      await open(page, url);
      await ask(page, question);
      // alone, or below the urgent advice when the classifier leans that way
      const refused = page.locator(`.asst-out [data-reply="${category}"]`);
      await expect(refused.locator('p').first()).toHaveText(REFUSALS[category][lang]);
      await expect(refused.locator('a')).toHaveCount(3);
    });
  }

  for (const [lang, url, question] of [['ar', '/about/', 'القرنية'], ['en', '/en/about/', 'cornea']]) {
    test(`an unclear question offers two or three topics (${lang})`, async ({ page }) => {
      await open(page, url);
      const offered = await ask(page, question);
      await expect(offered).toHaveAttribute('data-reply', 'suggest');
      const chips = offered.locator('.asst-chip');
      expect(await chips.count()).toBeGreaterThanOrEqual(2);
      expect(await chips.count()).toBeLessThanOrEqual(3);
      const title = await chips.first().textContent();
      await chips.first().click();
      await expect(reply(page).locator('h3')).toHaveText(title);
    });
  }

  test('a question the site does not cover offers contact, and typed markup stays text', async ({ page }) => {
    await open(page, '/en/about/');
    // nothing in it can be read: the advice comes first, and the clinic's contacts are offered below
    const unread = await ask(page, 'zzzz qqqq');
    await expect(unread).toHaveAttribute('data-reply', 'urgent-first');
    await expect(unread.locator('.asst-urgent-reply')).toBeVisible();
    await expect(unread.locator(':scope > section').last().locator('a[href^="tel:"]').first()).toBeVisible();
    await ask(page, '<img src=x onerror="document.title=1">');
    await expect(page.locator('#asst-panel img')).toHaveCount(0);
    await expect(page).not.toHaveTitle('1');
  });
});

test.describe('Layout and accessibility', () => {
  const box = (page, selector) => page.evaluate((s) => {
    const b = document.querySelector(s)?.getBoundingClientRect();
    return b && b.height ? { top: b.top, bottom: b.bottom, left: b.left, right: b.right } : null;
  }, selector);

  for (const [width, height] of [[320, 640], [390, 844], [1440, 900], [740, 360]]) {
    for (const lang of ['ar', 'en']) {
      test(`${width}x${height} ${lang}: direction, no overlap with the booking bar, nothing sideways`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto(lang === 'ar' ? '/about/' : '/en/about/');
        const button = page.locator('.asst-trigger');
        await expect(button).toBeVisible();
        if (width < 1024) {
          await expect(page.locator('.booking-bar')).toBeVisible();
          // the measured bar height reaches the button a frame later
          await expect.poll(async () => (await box(page, '.asst-trigger')).bottom <= (await box(page, '.booking-bar')).top).toBe(true);
          await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
          expect((await box(page, '.asst-trigger')).bottom).toBeLessThanOrEqual((await box(page, '.booking-bar')).top);
        }
        await button.click();
        await ask(page, lang === 'ar' ? 'وش انواع العدسات' : 'what lenses are there');
        await expect(panel(page)).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
        const window_ = await box(page, '#asst-panel');
        expect(window_.left).toBeGreaterThanOrEqual(0);
        expect(window_.right).toBeLessThanOrEqual(width);
        expect(window_.top).toBeGreaterThanOrEqual(0);
        const bar = await box(page, '.booking-bar');
        expect(window_.bottom).toBeLessThanOrEqual(bar ? bar.top + 0.5 : height);
        for (const selector of ['#asst-panel', '.asst-body']) {
          expect(await page.locator(selector).evaluate((el) => el.scrollWidth - el.clientWidth), selector).toBeLessThanOrEqual(0);
        }
        await page.locator('#asst-q').scrollIntoViewIfNeeded();
        await expect(page.locator('#asst-q')).toBeInViewport();
      });
    }
  }

  for (const theme of ['light', 'dark']) {
    for (const lang of ['ar', 'en']) {
      test(`axe: no violations with the window open (${theme}, ${lang})`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await useTheme(page, theme);
        await open(page, lang === 'ar' ? '/about/' : '/en/about/');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const scan = async (state) => {
          await page.waitForTimeout(400); // running fades finish before contrast is sampled
          const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
          expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3)}`), state).toEqual([]);
        };
        await scan('topics');
        await ask(page, lang === 'ar' ? 'متى تفتح العيادة؟' : 'what are the clinic hours');
        await scan('answer');
        await ask(page, lang === 'ar' ? 'فقدت النظر فجأة' : 'i suddenly lost my vision');
        await scan('urgent');
        await ask(page, lang === 'ar' ? 'نظري ضعيف من صغري وابغى تصحيح النظر' : 'my eyes have been itchy for years');
        await expect(reply(page)).toHaveAttribute('data-reply', 'urgent-first');
        await scan('urgent-first');
      });
    }
  }

  test('both themes colour the window from the site tokens', async ({ page }) => {
    const colours = {};
    for (const theme of ['light', 'dark']) {
      await useTheme(page, theme);
      await open(page, '/en/about/');
      colours[theme] = await panel(page).evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);
    }
    expect(colours.light[0]).not.toBe(colours.dark[0]);
    expect(colours.light[1]).not.toBe(colours.dark[1]);
  });
});

test.describe('When the classifier cannot run', () => {
  test('topic buttons, plain search and the urgent advice still work', async ({ page, context }) => {
    let blocked = 0;
    await context.route(/\/assets\/worker-[\w-]+\.js/, (route) => { blocked++; return route.abort(); });
    await open(page, '/en/about/');
    const found = await ask(page, 'clinic hours');
    await expect(found).toHaveAttribute('data-reply', 'suggest');
    await expect(found).toContainText(UI.en.basic);
    expect(blocked).toBeGreaterThan(0);
    await found.getByRole('button', { name: 'Clinic hours' }).click();
    await expect(reply(page)).toHaveAttribute('data-entry', 'clinic-hours');
    await page.locator('.asst-topics .asst-chip').first().click();
    await page.locator('.asst-topics .asst-chip').first().click();
    await expect(reply(page)).toBeVisible();
    await expect(await ask(page, 'i suddenly lost my vision')).toHaveClass('asst-urgent-reply');
  });
});

test('every chunk of the assistant carries a marker the flags-off test looks for', () => {
  const chunks = fs.readdirSync('dist-v5/assets').filter((f) => /^(panel|trigger|worker)-/.test(f));
  expect(chunks.length).toBeGreaterThanOrEqual(5);
  for (const file of chunks) {
    const body = fs.readFileSync(`dist-v5/assets/${file}`, 'utf8');
    expect(FLAG_MARKERS.chat.filter((m) => body.includes(m)).length, file).toBeGreaterThan(0);
  }
});
