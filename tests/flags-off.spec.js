// A feature whose flag is off in feature-flags.js must not reach the build at all: not its code, its texts, its files
// or its pages. Also the rules of the flags themselves.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { COMMITTED, SERVICE_URLS, effectiveFlags } from '../feature-flags.js';
import { RELEASED } from './released-flags.js';
import { FLAG_MARKERS } from '../flag-markers.js';
import { EXPECTED_PAGES } from './expected-pages.js';

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const OFF = Object.keys(COMMITTED).filter(name => !COMMITTED[name]);

test.describe('A flag that is off leaves nothing in the build', () => {
  test('every flag has markers', () => {
    expect(Object.keys(FLAG_MARKERS)).toEqual(Object.keys(COMMITTED));
    for (const [name, list] of Object.entries(FLAG_MARKERS)) expect(list.length, name).toBeGreaterThan(0);
  });

  test('no file in dist carries a marker of a feature that is off', () => {
    const files = walk('dist');
    expect(files.length).toBeGreaterThan(40);
    const found = [];
    for (const file of files) {
      const name = file.split(path.sep).join('/');
      const body = fs.readFileSync(file); // bytes: markers are searched in every file, binary ones too
      for (const flag of OFF) {
        for (const marker of FLAG_MARKERS[flag]) {
          if (name.includes(marker) || body.includes(marker)) found.push(`${flag}: "${marker}" in ${name}`);
        }
      }
    }
    expect(found).toEqual([]);
  });

  test('no extra page and no extra sitemap line', () => {
    // the test build also writes the *-preview.html harness pages; real pages are the index.html files
    expect(walk('dist').filter(f => path.basename(f) === 'index.html')).toHaveLength(EXPECTED_PAGES);
    expect([...fs.readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>/g)]).toHaveLength(EXPECTED_PAGES);
  });
});

test.describe('The rules of the flags', () => {
  const urls = { SITE_BOOKING_URL: 'https://booking.test.invalid', SITE_UPDATES_URL: 'https://updates.test.invalid' };
  const allOff = { chat: false, directBooking: false, clinicUpdates: false, newPhotos: false, urls: { directBooking: '', clinicUpdates: '' } };

  // the rules below are tried on a file with everything off, whatever feature-flags.js commits today
  const none = { chat: false, directBooking: false, clinicUpdates: false, newPhotos: false };
  const noUrls = { directBooking: '', clinicUpdates: '' };
  const rule = (env) => effectiveFlags(env, none, noUrls);

  test('the committed flags are exactly the ones this release names, and a deployment uses them as they are', () => {
    expect({ ...COMMITTED }).toEqual({ ...RELEASED });
    expect(effectiveFlags({ DEPLOY: '1' })).toEqual(effectiveFlags({}));
    for (const name of Object.keys(SERVICE_URLS)) { // a service flag that is on has its address committed too
      if (COMMITTED[name]) expect(effectiveFlags({ DEPLOY: '1' })[name], `${name} needs its https origin in SERVICE_URLS`).toBe(true);
    }
    expect(rule({})).toEqual(allOff);
    expect(rule({ DEPLOY: '1' })).toEqual(allOff);
  });

  test('an address alone turns nothing on', () => {
    expect(rule(urls)).toEqual(allOff);
  });

  test('test overrides turn flags on', () => {
    expect(rule({ ...urls, SITE_FLAGS: 'chat, directBooking,clinicUpdates,newPhotos' })).toEqual({
      chat: true, directBooking: true, clinicUpdates: true, newPhotos: true,
      urls: { directBooking: urls.SITE_BOOKING_URL, clinicUpdates: urls.SITE_UPDATES_URL }
    });
  });

  test('a service flag stays off without a plain https origin', () => {
    const bad = ['', 'booking.test.invalid', 'http://booking.test.invalid', 'https://booking.test.invalid/?a=1', 'https://booking.test.invalid/?',
      'https://booking.test.invalid/#x', 'https://booking.test.invalid/path', 'https://user:pass@booking.test.invalid'];
    for (const url of bad) {
      const flags = rule({ SITE_FLAGS: 'directBooking,clinicUpdates', SITE_BOOKING_URL: url, SITE_UPDATES_URL: url });
      expect(flags, url).toEqual(allOff);
    }
  });

  test('an unknown name throws', () => {
    expect(() => effectiveFlags({ SITE_FLAGS: 'chat,booking' })).toThrow(/unknown name.*booking/);
    expect(() => effectiveFlags({ SITE_FLAGS: 'toString' })).toThrow(/unknown name/);
  });

  test('a deployment refuses every test override', () => {
    for (const env of [{ SITE_FLAGS: 'chat' }, { SITE_BOOKING_URL: urls.SITE_BOOKING_URL }, { SITE_UPDATES_URL: urls.SITE_UPDATES_URL }]) {
      expect(() => effectiveFlags({ DEPLOY: '1', ...env })).toThrow(/DEPLOY=1/);
    }
  });
});
