// V01 (brief 02B): its thumbnail really loads on the home page and in the library, with the warning before opening and
// nothing loaded from YouTube. Also covered in content-sections.spec.js, not repeated here: the scoped consent record
// and homeSafe only on V02 and V05, the plate when consent is withdrawn, every card's link, and the new-tab popup.
import { test, expect } from '@playwright/test';
import { VIDEOS, youtubeUrl } from '../src/professional/videos.js';

const V01 = VIDEOS.find((v) => v.id === 'V01');
const PLACES = [
  { name: 'home teaser', path: { ar: '/', en: '/en/' }, link: '#profile .pb-vid a.jr-video[data-video="V01"]', warning: '.pb-vid-k' },
  { name: 'videos page', path: { ar: '/videos/', en: '/en/videos/' }, link: 'a.vcard[data-video="V01"]', warning: '.vcard-flag' }
];
const FLAG = { ar: 'يحتوي على لقطات جراحية', en: 'Contains surgical footage' };

test.describe('V01 video card', () => {
  test('the record is the one the brief names', () => {
    expect(V01.youtubeId).toBe('dan-NlZ-yj8');
    expect(V01.thumb).toBe('images/videos/dan-NlZ-yj8.webp');
    expect(V01.homeSafe).toBe(false);
    expect(V01.consent).toEqual({ scope: 'thumbnail: home + library', source: 'doc 32', documentReference: null });
  });

  for (const place of PLACES) {
    for (const lang of ['ar', 'en']) {
      for (const [device, viewport] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1366, height: 900 }]]) {
        test(`${place.name}, ${lang}, ${device}: thumbnail loads, labelled, opens YouTube in a new tab, no request to it`, async ({ page, baseURL }) => {
          const requests = [];
          page.on('request', (r) => requests.push(r.url()));
          await page.setViewportSize(viewport);
          await page.goto(place.path[lang]);
          const link = page.locator(place.link);
          await link.scrollIntoViewIfNeeded();
          const img = link.locator('img');
          await expect(img).toHaveAttribute('src', V01.thumb);
          await expect.poll(() => img.evaluate((i) => (i.complete ? i.naturalWidth : 0))).toBeGreaterThan(0);
          await expect(link.locator(place.warning)).toContainText(FLAG[lang]);
          await expect(link).toHaveAttribute('href', youtubeUrl('dan-NlZ-yj8'));
          await expect(link).toHaveAttribute('target', '_blank');
          await expect(link).toHaveAttribute('rel', /noopener/);
          await expect(page.locator('iframe')).toHaveCount(0);
          await page.waitForLoadState('networkidle');
          expect(requests.filter((u) => u.endsWith(V01.thumb)).length).toBeGreaterThan(0);
          expect(requests.filter((u) => !u.startsWith(baseURL) && !u.startsWith('data:'))).toEqual([]); // no YouTube, Google or other host
        });
      }
    }
  }

  test('the warning is in the page before any script runs', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    for (const lang of ['ar', 'en']) {
      await page.goto(PLACES[1].path[lang]);
      await expect(page.locator('.vid-notice')).toContainText(lang === 'ar' ? 'قبل المشاهدة' : 'Before you watch');
      for (const place of PLACES) {
        await page.goto(place.path[lang]);
        await expect(page.locator(`${place.link} ${place.warning}`)).toContainText(FLAG[lang]);
      }
    }
    await context.close();
  });
});
