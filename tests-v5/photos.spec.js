// Released photos in a flag-on build (playwright.v5.config.js: MEDIA_SOURCE=fixtures, drawn test squares 91 and 92).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { GALLERY, publishedPhotos } from '../src/professional/gallery.js';

const FIXTURES = JSON.parse(fs.readFileSync('tests/fixtures/media/photo-publication.json', 'utf8')).photos;
const FILES = FIXTURES.flatMap((p) => p.files);
const TEXT = FIXTURES.map((p) => JSON.parse(fs.readFileSync(`tests/fixtures/media/files/${p.captionId}.json`, 'utf8')));
const sha256 = (f) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');

test.describe('released photos (fixtures)', () => {
  test('they are appended: 32 photos, the first 30 keep their places', () => {
    const ids = publishedPhotos().map((p) => p.id);
    expect(ids).toHaveLength(32);
    expect(ids.slice(-2)).toEqual(['photo-91', 'photo-92']);
    expect(ids.slice(0, 30)).toEqual([...Array(32).keys()].map((i) => i + 1).filter((n) => n !== 16 && n !== 17).map((n) => `photo-${String(n).padStart(2, '0')}`));
    expect(GALLERY).toHaveLength(32);
  });

  test('the built gallery holds the 61 files and the released ones with equal hashes, and the check passes', () => {
    const built = fs.readdirSync('dist-v5/images/gallery').sort();
    expect(built).toEqual([...fs.readdirSync('public/images/gallery'), ...FILES.map((f) => f.name)].sort());
    expect(built).toHaveLength(65);
    for (const f of FILES) expect(sha256(`dist-v5/images/gallery/${f.name}`), f.name).toBe(f.sha256);
    const check = spawnSync(process.execPath, ['scripts/media/verify.mjs', 'after'], { encoding: 'utf8' });
    expect(check.status, check.stdout + check.stderr).toBe(0);
    expect(check.stdout).toContain('4 released image file(s)');
  });

  for (const [lang, url] of [['ar', '/gallery/'], ['en', '/en/gallery/']]) {
    test(`last in the register with their captions, and the viewer shows them (${lang})`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(url);
      await page.locator('.gal.is-enhanced').waitFor();
      await page.locator('.gal-view[data-view="all"]').click();
      const items = page.locator('.gal-item');
      await expect(items).toHaveCount(32);
      for (const [i, id] of ['photo-91', 'photo-92'].entries()) {
        const item = items.nth(30 + i);
        await expect(item).toHaveAttribute('id', id);
        await expect(item.locator('.gal-n')).toHaveText(String(31 + i));
        await expect(item.locator('.gal-text')).toHaveText(TEXT[i].caption[lang]);
        await expect(item.locator('img')).toHaveAttribute('alt', TEXT[i].alt[lang]);
        await item.scrollIntoViewIfNeeded();
        await expect.poll(() => item.locator('img').evaluate((img) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
      }
      await items.nth(30).locator('.gal-thumb').click();
      const box = page.locator('.gal-pos');
      await expect(box).toContainText('31 / 32');
      const viewer = page.locator('dialog.gal-box');
      await expect(viewer).toBeVisible();
      const shown = viewer.locator('.gal-box-img');
      await expect(shown).toHaveAttribute('src', /fixture-photo-91-960\.webp$/);
      await expect.poll(() => shown.evaluate((img) => (img.complete ? img.naturalWidth : 0))).toBeGreaterThan(0);
      await expect(viewer).toContainText(TEXT[0].caption[lang]);
      // arrow keys are mirrored in Arabic
      await page.keyboard.press(lang === 'ar' ? 'ArrowLeft' : 'ArrowRight');
      await expect(box).toContainText('32 / 32');
      await expect(viewer).toContainText(TEXT[1].caption[lang]);
      await page.keyboard.press('Escape');
      await expect(viewer).toBeHidden();
      expect(errors).toEqual([]);
    });
  }

  test('no real held photo is in the flag-on build', () => {
    for (const f of fs.readdirSync('dist-v5', { recursive: true })) expect(String(f)).not.toMatch(/photo-1[67]/);
  });
});
