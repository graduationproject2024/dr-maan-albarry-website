// Runs against the build with every flag on (playwright.v5.config.js).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const MAGRABI = 'magrabi.com.sa';

test.describe('With the booking flag on', () => {
  test('every flag and both addresses are defined for the build', async () => {
    const { default: config, OUT_DIR } = await import('../vite.config.js');
    expect(OUT_DIR).toBe('dist-v5');
    expect(config.define).toMatchObject({
      __FLAG_CHAT__: 'true', __FLAG_BOOKING__: 'true', __FLAG_UPDATES__: 'true', __FLAG_PHOTOS__: 'true',
      __BOOKING_URL__: '"https://booking.test.invalid"', __UPDATES_URL__: '"https://updates.test.invalid"'
    });
  });

  // The define values are constants, so what proves them is the code that is left in the bundle.
  test('the bundle holds the flag-on branch of the book link', () => {
    const assets = 'dist-v5/assets';
    const main = fs.readdirSync(assets).filter(f => /^index-.*\.js$/.test(f)).map(f => fs.readFileSync(path.join(assets, f), 'utf8')).join('\n');
    expect(main).toContain('booking/" data-nav');
    expect(main).not.toMatch(/__FLAG_[A-Z]+__|__(BOOKING|UPDATES)_URL__/);
  });

  for (const [lang, home, booking] of [['ar', '/', 'booking/'], ['en', '/en/', 'en/booking/']]) {
    test(`book links go to the site's booking page (${lang})`, async ({ page }) => {
      await page.goto(home);
      const hero = page.locator('#hero-primary-cta');
      await expect(hero).toHaveAttribute('href', booking);
      await expect(hero).not.toHaveAttribute('target', '_blank');
      await expect(page.locator('.btn-header-book')).toHaveAttribute('href', booking);
      expect(fs.readFileSync(`dist-v5${home}index.html`, 'utf8')).toContain(`href="${booking}" data-nav`);
    });
  }

  test('the clinic page keeps its Magrabi booking button', async ({ page }) => {
    await page.goto('/en/clinic/');
    await expect(page.locator('#clinic-booking-cta')).toHaveAttribute('href', new RegExp(MAGRABI.replace(/\./g, '\\.')));
  });
});
