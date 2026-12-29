// The professional journey (owner brief 2026-11-30): photo gallery, research and video library.
// Manifests and their safety rules, the photo viewer (keyboard, focus, swipe, Back), the gallery filter, research search
// (Arabic and English), filters, sort and empty state, the video cards, navigation, SEO, accessibility and small screens.
// Runs against the production build (playwright.config.js).
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import path from 'node:path';
import { GALLERY, GALLERY_CATEGORIES, publishedPhotos, isPublishablePhoto, galleryCategoriesInUse, GALLERY_HIGHLIGHTS, isLandscape, galleryYears, galleryCollections } from '../src/professional/gallery.js';
import { RESEARCH, verifiedResearch, researchUrl, researchMatches, researchNewestFirst, foldSearch, featuredResearch, researchIdentifiers, researchLocator, researchStatus, pubmedUrl, doiUrl, isLeadAuthor } from '../src/professional/research.js';
import { VIDEOS, publishedVideos, youtubeUrl, YOUTUBE_ID, YOUTUBE_CHANNEL, libraryVideos, homeVideos, VIDEO_FEATURED, isHomeVisible, consentAllowsHome } from '../src/professional/videos.js';
import { galleryOrder } from '../src/gallery/markup.js';
import { RELEASED_PHOTOS, MEDIA_SOURCES } from '../src/professional/released-photos.js';
import { createHash } from 'node:crypto';
import { SECTIONS, UNPUBLISHED, validateSections, headerNav, drawerNav, footerNav } from '../section-registry.js';
import { createRouting, pathFor, breadcrumbFor, pageMeta } from '../site-routes.js';

const KEYS = ['gallery', 'research', 'videos'];
const LANGS = ['ar', 'en'];
const url = (lang, key) => `/${pathFor(lang, null, key)}`;
const errorsOf = (page) => { const e = []; page.on('pageerror', (x) => e.push(String(x))); return e; };
// The first 18 approved photos (2026-11-30). More records are added later by appending to the manifest, so counts and
// "n / N" labels below are derived from the publishable list, never written as literals.
const PHOTO_IDS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14', '15', '18', '19', '20'].map((n) => `photo-${n}`);
const N_PHOTOS = publishedPhotos().length;
const HELD_PHOTOS = [16, 17].map((n) => `photo-${n}`); // private: published only through content/photo-publication.json
const PUBLICATION = JSON.parse(fs.readFileSync('content/photo-publication.json', 'utf8'));
// Photos this build was given (MEDIA_SOURCE and the newPhotos flag). None in the gate: it never sees the private files.
const SUPPLIED = RELEASED_PHOTOS.map((p) => p.id);
const SUPPLIED_FILES = SUPPLIED.length
  ? JSON.parse(fs.readFileSync(MEDIA_SOURCES[process.env.MEDIA_SOURCE].manifest, 'utf8')).photos.filter((p) => SUPPLIED.includes(p.id)).flatMap((p) => p.files)
  : [];
// The 30 published photos and their 61 files, written out: a file that appears or disappears must be a decision.
const KNOWN_NUMBERS = [...Array.from({ length: 15 }, (_, i) => i + 1), ...Array.from({ length: 15 }, (_, i) => i + 18)].map((n) => String(n).padStart(2, '0'));
const KNOWN_FILES = [...KNOWN_NUMBERS.flatMap((n) => [`photo-${n}-480.webp`, `photo-${n}-960.webp`]), 'photo-19-1440.webp'].sort();
const sha256 = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const VERIFIED = ['R01', 'R02', 'R03', 'R04', 'R05', 'R06', 'R07', 'R08', 'R09', 'R12', 'R13', 'R15', 'R17', 'R18', 'R19'];
const PENDING = ['R10', 'R11', 'R14', 'R16'];
const VIDEO_IDS = ['dan-NlZ-yj8', 'X2RHuF1aGqk', 'vCjOnks3wkU', 'nobeI7h9b9o', 'PhPSxuRjOQs'];

/** Width and height of a WebP file (VP8, VP8L and VP8X headers). */
function webpSize(file) {
  const b = fs.readFileSync(file);
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  throw new Error(`${file}: not a WebP`);
}
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));

test.describe('manifests', () => {
  test('gallery: the approved photos, each publishable, with real files, sizes and bilingual text', () => {
    const ids = GALLERY.map((p) => p.id);
    expect(new Set(ids).size, 'unique IDs').toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^photo-\d{2}$/);
    expect(ids).toEqual(expect.arrayContaining(PHOTO_IDS)); // the first 18 stay published
    expect(publishedPhotos().map((p) => p.id)).toEqual(ids);
    for (const p of GALLERY) {
      expect(isPublishablePhoto(p), p.id).toBe(true);
      for (const k of ['id', 'category', 'image', 'srcset', 'width', 'height', 'alt', 'caption', 'title', 'year', 'event', 'location', 'publicationStatus']) expect(p, `${p.id}.${k}`).toHaveProperty(k);
      for (const k of ['alt', 'caption', 'title']) { expect(p[k].ar.trim().length, `${p.id} ${k} ar`).toBeGreaterThan(3); expect(p[k].en.trim().length, `${p.id} ${k} en`).toBeGreaterThan(3); }
      expect(['conferences', 'meetings']).toContain(p.category);
      if (p.year !== null) expect(p.year).toBeGreaterThanOrEqual(2019);
      // every file of the srcset exists, and its stated width is its real width; width/height = the largest file
      const files = p.srcset.split(', ').map((s) => s.split(' '));
      expect(files.length).toBeGreaterThanOrEqual(2);
      for (const [f, w] of files) {
        const real = webpSize(path.join('public', f));
        expect(real[0], f).toBe(Number(w.replace('w', '')));
      }
      const [w, h] = webpSize(path.join('public', p.image));
      expect([w, h], p.image).toEqual([p.width, p.height]);
      expect(fs.existsSync(path.join('public', p.thumb)), p.thumb).toBe(true);
    }
    // no filter for an empty category: the operating room has no approved photo
    expect(galleryCategoriesInUse().map((c) => c.id)).toEqual(['conferences', 'meetings']);
    expect(GALLERY_CATEGORIES.map((c) => c.id)).toContain('operating-room');
    for (const id of GALLERY_HIGHLIGHTS) expect(PHOTO_IDS).toContain(id);
    // the home page frames its highlights 3:2, so they must be landscape photographs
    for (const id of GALLERY_HIGHLIGHTS) expect(isLandscape(GALLERY.find((p) => p.id === id)), id).toBe(true);
  });

  test('gallery years and event collections come from the supplied data only', () => {
    const years = galleryYears();
    expect(years).toEqual([...years].sort((a, b) => b - a));
    expect(years).toEqual([...new Set(GALLERY.map((p) => p.year).filter(Boolean))].sort((a, b) => b - a));
    const cols = galleryCollections();
    expect(cols.length).toBeGreaterThan(0);
    for (const c of cols) {
      expect(c.ids.length).toBeGreaterThanOrEqual(2);
      const photos = c.ids.map((id) => GALLERY.find((p) => p.id === id));
      // one collection = one identical supplied event name, never a guessed merge
      expect(new Set(photos.map((p) => p.event.en)).size, c.id).toBe(1);
      expect(c.years).toEqual([...new Set(photos.map((p) => p.year).filter(Boolean))].sort((a, b) => a - b));
      expect(c.ids).toContain(c.cover);
    }
    expect(cols.find((c) => c.ids.includes('photo-01')).ids.length).toBe(GALLERY.filter((p) => p.event && p.event.en === 'EPOMEC conference').length);
  });

  test('v3 photos whose people are not confirmed never claim that someone spoke or took part (doc 08)', () => {
    // doc 08, "Owner to confirm" item 1: until the owner confirms who is pictured, these say only "From …" the event shown
    const UNCONFIRMED = ['photo-21', 'photo-24', 'photo-25', 'photo-30', 'photo-31', 'photo-32'];
    const claim = /taking part|took part|lecture|speaking|speaker|talk|expert|المشاركة|مشاركة|محاضرة|الخبراء/i;
    for (const id of UNCONFIRMED) {
      const p = GALLERY.find((x) => x.id === id);
      expect(p, id).toBeTruthy();
      for (const k of ['title', 'caption']) for (const lang of ['ar', 'en']) expect(p[k][lang], `${id}.${k}.${lang}`).not.toMatch(claim);
    }
    // no year unless the photo or the matched owner caption shows it: the two EPOMEC editions and the hall shot stay undated
    for (const id of ['photo-25', 'photo-31', 'photo-32']) expect(GALLERY.find((x) => x.id === id).year, id).toBeNull();
  });

  test('a private photo exists nowhere unless it is released and supplied: not in the source images, the manifest or anything built', () => {
    expect(PUBLICATION.photos.map((p) => p.id)).toEqual(HELD_PHOTOS);
    for (const p of PUBLICATION.photos) expect(['held', 'released', 'withdrawn'], p.id).toContain(p.status);
    // a real photo can reach a build only as a released entry; while both are held this list is both of them
    const forbidden = HELD_PHOTOS.filter((id) => !SUPPLIED.includes(id));
    for (const id of HELD_PHOTOS.filter((x) => SUPPLIED.includes(x))) expect(PUBLICATION.photos.find((p) => p.id === id).status, id).toBe('released');
    const re = new RegExp(forbidden.join('|') || '(?!)');
    for (const f of walk('public')) expect(re.test(f), f).toBe(false);
    expect(re.test(JSON.stringify(GALLERY))).toBe(false);
    const built = walk('dist');
    expect(built.length).toBeGreaterThan(50);
    for (const f of built) {
      expect(re.test(f), f).toBe(false);
      if (/\.(html|js|css|json|txt|xml|webmanifest|svg)$/.test(f)) expect(re.test(fs.readFileSync(f, 'utf8')), f).toBe(false);
    }
  });

  test('the built gallery holds exactly the 61 known files and the released ones, byte for byte', () => {
    expect(KNOWN_FILES).toHaveLength(61);
    expect(fs.readdirSync('public/images/gallery').sort()).toEqual(KNOWN_FILES);
    // and their bytes (V5 review): a private photo saved under a published name would change a hash here. An intended
    // re-encode updates tests/gallery-files.sha256.json in the same change.
    const KNOWN_HASHES = JSON.parse(fs.readFileSync('tests/gallery-files.sha256.json', 'utf8'));
    expect(Object.keys(KNOWN_HASHES).sort()).toEqual(KNOWN_FILES);
    for (const f of KNOWN_FILES) expect(sha256(`public/images/gallery/${f}`), f).toBe(KNOWN_HASHES[f]);
    const released = SUPPLIED_FILES.map((f) => f.name);
    expect(fs.readdirSync('dist/images/gallery').sort()).toEqual([...KNOWN_FILES, ...released].sort());
    for (const f of KNOWN_FILES) expect(sha256(`dist/images/gallery/${f}`), f).toBe(sha256(`public/images/gallery/${f}`));
    for (const f of SUPPLIED_FILES) expect(sha256(`dist/images/gallery/${f.name}`), f.name).toBe(f.sha256);
  });

  test('photo count is 30 plus the released ones, which come last', () => {
    expect(publishedPhotos()).toHaveLength(30 + SUPPLIED.length);
    expect(GALLERY.map((p) => p.id)).toEqual([...KNOWN_NUMBERS.map((n) => `photo-${n}`), ...SUPPLIED]);
  });

  test('no original or source-style photo file name anywhere in the public folder or the build', () => {
    for (const root of ['public', 'dist']) {
      for (const f of walk(path.join(root, 'images', 'gallery'))) expect(path.basename(f), f).toMatch(/^(fixture-)?photo-\d{2}-(480|960|1440)\.webp$/);
      for (const f of walk(root)) expect(path.basename(f), f).not.toMatch(/^IMG_|^(photo[-_ ]?)?1[67]\.(jpe?g|png|heic|webp)$|\.heic$/i);
    }
  });

  test('research: 19 records, 15 verified with a safe link, 4 held without any link or DOI', () => {
    expect(RESEARCH.map((r) => r.id)).toEqual(Array.from({ length: 19 }, (_, i) => `R${String(i + 1).padStart(2, '0')}`));
    expect(verifiedResearch().map((r) => r.id)).toEqual(VERIFIED);
    for (const r of RESEARCH) {
      expect(r.year).toBeGreaterThanOrEqual(2013);
      expect(r.year).toBeLessThanOrEqual(2025);
      expect(r.topic.ar.length).toBeGreaterThan(10);
      expect(r.topic.en.length).toBeGreaterThan(10);
    }
    for (const id of PENDING) {
      const r = RESEARCH.find((x) => x.id === id);
      expect(r.verified, id).toBeNull();
      expect(researchUrl(r), id).toBeNull();
    }
    for (const r of verifiedResearch()) {
      const v = r.verified;
      expect(v.title.length).toBeGreaterThan(10);
      expect(v.journal.length).toBeGreaterThan(3);
      // Indexed spellings of his surname (doc 12): Albarry, Al-Barry, Barry, and "Al Barri" (R01, PubMed 41994238).
      expect(v.authors.some((a) => /barr(y|i)\b/i.test(a)), `${r.id} lists Dr. Maan`).toBe(true);
      expect(researchUrl(r)).toMatch(/^https:\/\/(pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/|doi\.org\/10\.)/);
      if (v.pmid) expect(researchUrl(r)).toBe(`https://pubmed.ncbi.nlm.nih.gov/${v.pmid}/`);
      else expect(researchUrl(r)).toBe(`https://doi.org/${v.doi}`);
    }
    // an unsafe or unverified link is never returned
    expect(researchUrl({ verified: { url: 'javascript:alert(1)' } })).toBeNull();
    expect(researchUrl({ verified: { url: 'https://example.com/paper' } })).toBeNull();
    // the supplied year places a record; where the publication year differs, it is kept as published
    expect(RESEARCH.find((r) => r.id === 'R15').verified.year).toBe(2018);
    expect(RESEARCH.find((r) => r.id === 'R18').verified.year).toBe(2016);
    expect(researchNewestFirst().map((r) => r.year)).toEqual([...RESEARCH].map((r) => r.year).sort((a, b) => b - a));
  });

  test('research: optional bibliographic fields are null until verified and render only when present', () => {
    for (const r of verifiedResearch()) {
      for (const k of ['volume', 'issue', 'pages', 'doi', 'pmid']) expect(r.verified, `${r.id}.${k}`).toHaveProperty(k);
      // nothing derived: identifiers listed are exactly the well-formed ones on the record
      const ids = researchIdentifiers(r);
      expect(ids.map((x) => x.kind)).toEqual([r.verified.pmid ? 'PMID' : null, r.verified.doi ? 'DOI' : null].filter(Boolean));
      for (const x of ids) expect(x.url).toBe(x.kind === 'PMID' ? `https://pubmed.ncbi.nlm.nih.gov/${x.value}/` : `https://doi.org/${x.value}`);
      if (!r.verified.volume && !r.verified.pages) expect(researchLocator(r)).toBe('');
      expect(researchStatus(r)).toBe('verified');
    }
    for (const id of PENDING) { const r = RESEARCH.find((x) => x.id === id); expect(researchIdentifiers(r)).toEqual([]); expect(researchStatus(r)).toBe('pending'); }
    // the shape renders volume, issue and pages when a verified record carries them
    const withAll = { verified: { title: 't', journal: 'j', url: 'https://doi.org/10.1/x', authors: ['A'], volume: '16', issue: '2', pages: 'e0246607' } };
    expect(researchLocator(withAll)).toBe('16(2):e0246607');
    expect(researchLocator({ verified: { volume: '12' } })).toBe('12');
    expect(researchLocator({ verified: { pages: '45-52' } })).toBe('pp. 45-52');
    // malformed identifiers never become links
    for (const bad of ['', 'abc', '123x', '1234567890', null]) expect(pubmedUrl(bad)).toBeNull();
    for (const bad of ['', '10.1/x', 'doi:10.1000/x', '10.1000/x y', '10.1000/"x', null]) expect(doiUrl(bad)).toBeNull();
    // the featured record is verified, and the first-author mark is read from the author list
    const f = featuredResearch();
    expect(researchStatus(f)).toBe('verified');
    expect(isLeadAuthor(f)).toBe(/barry/i.test(f.verified.authors[0]));
  });

  test('research search folds Arabic letter forms, diacritics, digits and case', () => {
    expect(foldSearch('الأَبحاث ٢٠١٧ OPHTHALMOLOGY Díez')).toBe('الابحاث 2017 ophthalmology diez');
    const ids = (q) => RESEARCH.filter((r) => researchMatches(r, q)).map((r) => r.id);
    expect(ids('واردنبرغ')).toEqual(['R03', 'R08', 'R14']);
    expect(ids('Waardenburg')).toEqual(['R03', 'R08', 'R14']);
    expect(ids('القَرنيّة المخروطية')).toEqual(expect.arrayContaining(['R06', 'R18']));
    expect(ids('Cureus')).toEqual(['R05']);
    expect(ids('٢٠١٣')).toEqual(['R19']);
    expect(ids('')).toHaveLength(19);
  });

  test('videos: five validated IDs, canonical watch URLs built only from the ID', () => {
    expect(VIDEOS.map((v) => v.youtubeId)).toEqual(VIDEO_IDS);
    expect(publishedVideos().map((v) => v.url)).toEqual(VIDEO_IDS.map((id) => `https://www.youtube.com/watch?v=${id}`));
    for (const v of VIDEOS) {
      expect(v.youtubeId).toMatch(YOUTUBE_ID);
      expect(v.title.ar && v.title.en && v.summary.ar && v.summary.en).toBeTruthy();
      if (v.thumb) { expect(webpSize(path.join('public', v.thumb))).toEqual([480, 270]); expect(v.thumb).toContain(v.youtubeId); }
    }
    expect(VIDEOS.find((v) => v.id === 'V03').thumb).toBeNull(); // the YouTube preview shows a patient
    for (const bad of ['', 'abc', 'dan-NlZ-yj8&list=x', 'dan-NlZ-yj8x', '"><script>', 'javascript:1', null, 42]) expect(() => youtubeUrl(bad)).toThrow();
    expect(YOUTUBE_CHANNEL).toBe('https://www.youtube.com/@drmaanalbarry3195');
    // held claims stay out of the public text
    const text = JSON.stringify(VIDEOS);
    expect(text).not.toMatch(/2014|ESCRS|الأولى من نوعها|best surgical/i);
    // the library leads with the featured video; the home page shows only home-safe previews or previews with a home consent record
    expect(libraryVideos()[0].id).toBe(VIDEO_FEATURED);
    expect(libraryVideos().map((v) => v.id).sort()).toEqual(VIDEOS.map((v) => v.id).sort());
    expect(VIDEOS.filter((v) => v.homeSafe).map((v) => v.id)).toEqual(['V02', 'V05']); // reviewed 2026-12-06: no surgical field (unchanged)
    expect(VIDEOS.filter((v) => v.homeVisible).map((v) => v.id)).toEqual(['V01', 'V02', 'V05']); // V01 by its consent record (owner, 2026-12-17)
    expect(VIDEOS.filter((v) => v.consent).map((v) => v.id)).toEqual(['V01']);
    const home = homeVideos(2);
    expect(home.featured.homeVisible).toBe(true);
    expect(home.supporting.map((v) => v.id)).not.toContain(home.featured.id);
    expect(VIDEOS.find((v) => v.id === 'V03').homeVisible).toBe(false);
  });

  test('videos: V01 reaches the home page only through its consent record; a surgical preview without one stays a plate', () => {
    const v01 = VIDEOS.find((v) => v.id === 'V01');
    expect(v01.surgical).toBe(true);
    expect(v01.homeSafe).toBe(false); // not an engineering "no surgical field" assessment: the preview shows the operated eye
    expect(v01.consent).toEqual({ scope: 'thumbnail: home + library', source: 'doc 32', documentReference: null });
    expect(consentAllowsHome(v01.consent)).toBe(true);
    expect(v01.homeVisible).toBe(true);
    // the same record without its consent (or with a consent that does not name the home page) is not home-visible
    expect(isHomeVisible({ ...v01, consent: null })).toBe(false);
    expect(isHomeVisible({ ...v01, consent: { scope: 'thumbnail: library', source: 'x', documentReference: null } })).toBe(false);
    expect(isHomeVisible({ ...v01, consent: { scope: 'thumbnail: home + library', source: '', documentReference: null } })).toBe(false);
    expect(isHomeVisible({ ...v01, thumb: null })).toBe(false); // no local image, nothing to show
    // every other surgical preview (no homeSafe assessment, no consent) still gets the plate
    for (const v of VIDEOS.filter((x) => !x.homeSafe && x.id !== 'V01')) { expect(v.consent, v.id).toBeNull(); expect(v.homeVisible, v.id).toBe(false); }
    expect(VIDEOS.find((v) => v.id === 'V04').thumb).toBeTruthy(); // V04 has a local preview, but it stays off the home page
    // home selection: V01 is shown, and only home-visible records are offered before the others
    const { featured, supporting } = homeVideos(2);
    expect([featured.id, ...supporting.map((v) => v.id)]).toEqual(['V05', 'V01', 'V02']);
  });

  test('registry: the three sections are published; a gallery without approved photos would leave every list', () => {
    expect(validateSections()).toEqual([]);
    const real = createRouting();
    for (const k of KEYS) expect(real.SECTION_KEYS).toContain(k);
    const list = SECTIONS.map((s) => (s.id === 'gallery' ? { ...s, visibility: UNPUBLISHED } : s));
    const r = createRouting(list);
    expect(r.PAGES).toHaveLength(real.PAGES.length - 2);
    expect(r.PAGES.some((p) => p.page === 'gallery')).toBe(false);
    expect(r.parseRoute('gallery/')).toMatchObject({ page: 'home', known: false }); // an unknown address, like any other
    expect(r.pathFor('en', null, 'gallery')).toBe('en/'); // a link to it resolves to the home page, never a dead link
    expect(headerNav(list).map((s) => s.id)).not.toContain('gallery');
    expect(drawerNav(list).map((s) => s.id)).not.toContain('gallery');
    expect(footerNav(list).map((s) => s.id)).not.toContain('gallery');
  });
});

test.describe('photo gallery', () => {
  // Gallery v4 (2026-12-17): the prerendered view is "By occasion" (chapters), so the plates follow the chapter order
  // (galleryOrder), each chapter of four or more photos has its own lead, and every caption is in the HTML.
  test('prerendered without JavaScript: all photos, alt text, reserved sizes, first image high priority and the rest lazy, a link to each full photo', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    const order = galleryOrder(publishedPhotos());
    for (const lang of LANGS) {
      await page.goto(url(lang, 'gallery'));
      await expect(page.locator('main h1')).toHaveText(lang === 'ar' ? 'محطات من مسيرتي العلمية والمهنية' : 'Milestones from My Scientific and Professional Journey');
      await expect(page.locator('.gal-item')).toHaveCount(N_PHOTOS);
      await expect(page.locator('.gal-desk-a')).toBeHidden(); // view, filter and count need JavaScript (the chapter index is plain links)
      await expect(page.locator('.gal-filter')).toBeHidden();
      await expect(page.locator('.gal-time')).toBeHidden();
      await expect(page.locator('.gal-item').first()).toHaveClass(/is-lead/);
      await expect(page.locator('.gal-item.is-lead')).toHaveCount(await page.locator('.gal-ch:not(.is-row)').count()); // one lead per full chapter
      await expect(page.locator('.gal-item.is-lead .gal-text').first()).toHaveText(order[0].caption[lang]);
      await expect(page.locator('.gal-box')).toHaveCount(0); // the viewer is never prerendered
      const imgs = await page.$$eval('.gal-item img', (xs) => xs.map((i) => ({ alt: i.alt, w: i.getAttribute('width'), h: i.getAttribute('height'), lazy: i.loading, prio: i.getAttribute('fetchpriority'), srcset: i.srcset, sizes: i.sizes })));
      for (const [n, i] of imgs.entries()) { if (n === 0) expect(i.lazy).not.toBe('lazy'); else expect(i.lazy).toBe('lazy'); expect(i.prio).toBe(n === 0 ? 'high' : null); expect(i.alt.length).toBeGreaterThan(10); expect(+i.w).toBeGreaterThan(0); expect(+i.h).toBeGreaterThan(0); expect(i.srcset).toMatch(/ 480w, /); expect(i.sizes).toBeTruthy(); }
      const hrefs = await page.$$eval('.gal-thumb', (xs) => xs.map((a) => a.getAttribute('href')));
      expect(hrefs).toEqual(order.map((p) => p.image));
      await expect(page.locator('.gal-item').first().locator('.gal-title')).toHaveText(order[0].title[lang]);
    }
    await ctx.close();
  });

  test('filter: All and the two categories that have photos, with counts; the grid follows', async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(url('en', 'gallery'));
    await page.locator('.gal.is-enhanced').waitFor();
    const chips = page.locator('.gal-chip');
    await expect(chips).toHaveCount(3);
    await expect(page.locator('.gal-chip[data-cat="operating-room"]')).toHaveCount(0);
    const meetings = GALLERY.filter((p) => p.category === 'meetings').length;
    await expect(page.locator('.gal-chip[data-cat="all"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.gal-chip[data-cat="meetings"]').click();
    await expect(page.locator('.gal-chip[data-cat="meetings"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.gal-item')).toHaveCount(meetings);
    await expect(page.locator('.gal-status')).toHaveText(`${meetings} photos`);
    await expect(page.locator('.gal-chip[data-cat="meetings"]')).toBeFocused();
    // the viewer walks the filtered set only
    await page.locator('.gal-thumb').first().click();
    await expect(page.locator('.gal-pos')).toContainText(`1 / ${meetings}`);
    await page.keyboard.press('Escape');
    await page.locator('.gal-chip[data-cat="all"]').click();
    await expect(page.locator('.gal-item')).toHaveCount(N_PHOTOS);
    expect(errors).toEqual([]);
  });

  // Gallery v4 (2026-12-17): the years are a timeline, oldest first; event collections are the chapters of the default
  // view (with an index) instead of filter cards, so the collection part checks the chapters.
  test('year timeline, event chapters, combined filters, empty state and reset', async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(url('en', 'gallery'));
    await page.locator('.gal.is-enhanced').waitFor();
    // "All years", then a mark for every year that has a photo, oldest first
    expect(await page.locator('.gal-ychip').evaluateAll((xs) => xs.map((x) => x.dataset.year))).toEqual(['all', ...[...galleryYears()].reverse().map(String)]);
    const y = galleryYears()[1];
    const inYear = GALLERY.filter((p) => p.year === y);
    await page.locator(`.gal-ychip[data-year="${y}"]`).click();
    await expect(page.locator(`.gal-ychip[data-year="${y}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`.gal-ychip[data-year="${y}"]`)).toBeFocused();
    expect(await page.locator('.gal-item').evaluateAll((xs) => xs.map((x) => x.id))).toEqual(galleryOrder(publishedPhotos(), { year: y }).map((p) => p.id));
    expect(new Set(await page.locator('.gal-item').evaluateAll((xs) => xs.map((x) => x.id)))).toEqual(new Set(inYear.map((p) => p.id)));
    await expect(page.locator('.gal-status')).toHaveText(`${inYear.length} ${inYear.length === 1 ? 'photo' : 'photos'}`);
    await expect(page.locator('.gal-reset')).toBeVisible();
    // category and year combine; a combination without photos says so and offers the way back
    const cats = galleryCategoriesInUse().map((c) => c.id);
    const emptyCombo = galleryYears().flatMap((yy) => cats.map((c) => [yy, c])).find(([yy, c]) => !GALLERY.some((p) => p.year === yy && p.category === c));
    if (emptyCombo) {
      await page.locator(`.gal-ychip[data-year="${emptyCombo[0]}"]`).click();
      await page.locator(`.gal-chip[data-cat="${emptyCombo[1]}"]`).click();
      await expect(page.locator('.gal-item')).toHaveCount(0);
      await expect(page.locator('.gal-empty')).toBeVisible();
    }
    await page.locator('.gal-reset').click();
    await expect(page.locator('.gal-item')).toHaveCount(N_PHOTOS);
    await expect(page.locator('.gal-reset')).toBeHidden();
    await expect(page.locator('.gal-chip[data-cat="all"]')).toBeFocused();
    // an event collection is a chapter: exactly its photos, under the event's own name
    const col = galleryCollections()[0];
    expect(new Set(await page.locator(`#${col.id} .gal-item`).evaluateAll((xs) => xs.map((x) => x.id)))).toEqual(new Set(col.ids));
    await expect(page.locator(`#${col.id} .gal-ch-title`)).toHaveText(col.event.en);
    await expect(page.locator(`.gal-toc-a[href="#${col.id}"]`)).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('viewer zoom: button, keyboard and double click; Escape fits first, then closes; the full caption is always reachable', async ({ page }) => {
    const errors = errorsOf(page);
    for (const [w, h] of [[1280, 800], [360, 640]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(url('ar', 'gallery'));
      await page.locator('.gal.is-enhanced').waitFor();
      // the longest Arabic caption
      const longest = publishedPhotos().reduce((a, p, i, all) => (p.caption.ar.length > all[a].caption.ar.length ? i : a), 0);
      const opener = page.locator(`#${publishedPhotos()[longest].id} .gal-thumb`); // v4: plates follow the chapter order
      await opener.scrollIntoViewIfNeeded();
      await opener.click();
      await expect(page.locator('.gal-box-text')).toHaveText(publishedPhotos()[longest].caption.ar);
      await page.locator('.gal-box-fig:not(.is-loading)').waitFor();
      // caption never cut: scrolled to its end, the last line is inside the panel
      const cap = await page.evaluate(() => { const c = document.querySelector('.gal-box-cap'); c.scrollTop = c.scrollHeight; const t = document.querySelector('.gal-box-text').getBoundingClientRect(); const r = c.getBoundingClientRect(); return { tBottom: t.bottom, cBottom: r.bottom, oy: getComputedStyle(c).overflowY, vh: innerHeight }; });
      expect(cap.tBottom).toBeLessThanOrEqual(cap.cBottom + 1);
      expect(cap.cBottom).toBeLessThanOrEqual(cap.vh);
      expect(cap.oy).toBe('auto');
      const fitted = (await page.locator('.gal-box-img').boundingBox()).width;
      const zoom = page.locator('.gal-zoom');
      await zoom.click();
      await expect(zoom).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('.gal-box')).toHaveClass(/is-zoomed/);
      expect((await page.locator('.gal-box-img').boundingBox()).width).toBeGreaterThan(fitted * 1.8);
      await page.keyboard.press('Escape'); // first Escape: back to the fitted view
      await expect(page.locator('.gal-box')).not.toHaveClass(/is-zoomed/);
      await expect(page.locator('.gal-box')).toBeVisible();
      await page.keyboard.press('+');
      await expect(zoom).toHaveAttribute('aria-pressed', 'true');
      await page.keyboard.press('-');
      await expect(zoom).toHaveAttribute('aria-pressed', 'false');
      if (w > 800) {
        await page.locator('.gal-box-img').dblclick();
        await expect(page.locator('.gal-box')).toHaveClass(/is-zoomed/);
        await page.locator('.gal-box-img').dblclick();
        await expect(page.locator('.gal-box')).not.toHaveClass(/is-zoomed/);
      }
      await page.keyboard.press('Escape');
      await expect(page.locator('.gal-box')).toBeHidden();
      await expect(opener).toBeFocused();
    }
    expect(errors).toEqual([]);
  });

  for (const lang of LANGS) {
    test(`viewer (${lang}): dialog, caption, n / total, arrow keys, Home/End, focus kept inside and restored`, async ({ page }) => {
      const errors = errorsOf(page);
      await page.goto(url(lang, 'gallery'));
      await page.locator('.gal.is-enhanced').waitFor();
      const startUrl = page.url();
      const opener = page.locator('.gal-thumb').nth(1);
      await opener.click();
      const box = page.locator('.gal-box');
      await expect(box).toBeVisible();
      await expect(box).toHaveJSProperty('open', true);
      await expect(page.locator('.gal-x')).toBeFocused();
      await expect(box).toHaveAttribute('aria-labelledby', /-title$/);
      await expect(page.locator('.gal-pos')).toContainText(`2 / ${N_PHOTOS}`);
      await expect(page.locator('.gal-box-title')).toHaveText(galleryOrder(publishedPhotos())[1].title[lang]);
      await expect(page.locator('.gal-box-text')).toHaveText(galleryOrder(publishedPhotos())[1].caption[lang]);
      await expect(page.locator('.gal-box-img')).toHaveAttribute('alt', galleryOrder(publishedPhotos())[1].alt[lang]);
      // the image is whole, inside the viewport, and does not cover the caption
      const geo = await page.evaluate(() => { const i = document.querySelector('.gal-box-img').getBoundingClientRect(); const c = document.querySelector('.gal-box-cap').getBoundingClientRect(); return { i: { l: i.left, r: i.right, t: i.top, b: i.bottom }, c: { l: c.left, r: c.right, t: c.top, b: c.bottom }, vh: innerHeight, vw: innerWidth }; });
      const apart = geo.i.b <= geo.c.t + 1 || geo.i.r <= geo.c.l + 1 || geo.c.r <= geo.i.l + 1; // below, or beside (either direction)
      expect(apart, JSON.stringify(geo)).toBe(true);
      expect(geo.i.t).toBeGreaterThanOrEqual(0);
      expect(geo.i.b).toBeLessThanOrEqual(geo.vh);
      // "next" is ArrowRight in English and ArrowLeft in Arabic
      await page.keyboard.press(lang === 'ar' ? 'ArrowLeft' : 'ArrowRight');
      await expect(page.locator('.gal-pos')).toContainText(`3 / ${N_PHOTOS}`);
      await page.keyboard.press(lang === 'ar' ? 'ArrowRight' : 'ArrowLeft');
      await expect(page.locator('.gal-pos')).toContainText(`2 / ${N_PHOTOS}`);
      await page.keyboard.press('End');
      await expect(page.locator('.gal-pos')).toContainText(`${N_PHOTOS} / ${N_PHOTOS}`);
      await page.locator('.gal-next').click();
      await expect(page.locator('.gal-pos')).toContainText(`1 / ${N_PHOTOS}`);
      await page.keyboard.press('Home');
      // Tab and Shift+Tab never leave the viewer
      for (const key of ['Tab', 'Tab', 'Tab', 'Tab', 'Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab', 'Shift+Tab']) {
        await page.keyboard.press(key);
        expect(await page.evaluate(() => Boolean(document.activeElement && document.activeElement.closest('.gal-box')))).toBe(true);
      }
      await page.keyboard.press('Escape');
      await expect(box).toBeHidden();
      await expect(opener).toBeFocused();
      expect(page.url()).toBe(startUrl);
      await expect(page.locator('main')).toHaveAttribute('data-page', 'gallery');
      expect(await page.evaluate(() => document.documentElement.classList.contains('dialog-open'))).toBe(false);
      expect(errors).toEqual([]);
    });
  }

  test('the browser Back button closes the viewer and stays on the page; closing returns the history entry', async ({ page }) => {
    await page.goto(url('ar', 'gallery'));
    await page.locator('.gal.is-enhanced').waitFor();
    const before = await page.evaluate(() => history.length);
    await page.locator('.gal-thumb').nth(4).click();
    await expect(page.locator('.gal-box')).toBeVisible();
    await page.evaluate(() => history.back());
    await expect(page.locator('.gal-box')).toBeHidden();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'gallery');
    expect(new URL(page.url()).pathname).toMatch(/\/gallery\/$/);
    await expect(page.locator('.gal-thumb').nth(4)).toBeFocused();
    // closed with the button: the viewer's own history entry is removed again, so Back then leaves the page as usual
    await page.locator('.gal-thumb').nth(2).click();
    await page.locator('.gal-x').click();
    await expect(page.locator('.gal-box')).toBeHidden();
    await page.waitForFunction(() => !(history.state && history.state.galViewer));
    expect(await page.evaluate(() => history.length)).toBeGreaterThanOrEqual(before);
    await expect(page.locator('main')).toHaveAttribute('data-page', 'gallery');
  });

  test('inside the site (client-side pages): after closing, Back leaves the gallery; a jump back past the open viewer lands on the page chosen, with no extra step back', async ({ page }) => {
    await page.addInitScript(() => {
      window.__backs = 0;
      const orig = History.prototype.back;
      History.prototype.back = function () { window.__backs++; return orig.call(this); };
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(url('en', 'home'));
    await expect(page.locator('main[data-page]')).toBeVisible();
    const home = page.url();
    // reach the gallery the way a visitor does: an internal link, handled by the site's own router (same document)
    const toGallery = async () => {
      await page.evaluate((href) => {
        const a = document.createElement('a');
        a.href = new URL(href, location.href).href; a.dataset.nav = ''; a.textContent = 'Gallery';
        document.body.append(a); a.click(); a.remove();
      }, url('en', 'gallery'));
      await expect(page.locator('main')).toHaveAttribute('data-page', 'gallery');
      await page.locator('.gal.is-enhanced').waitFor();
    };
    const box = page.locator('.gal-box');
    await toGallery();
    // closed with the button: its entry is removed, so the next Back leaves the gallery for the home page
    await page.locator('.gal-thumb').nth(1).click();
    await expect(box).toBeVisible();
    await page.locator('.gal-x').click();
    await expect(box).toBeHidden();
    await page.waitForFunction(() => !(history.state && history.state.galViewer));
    await page.goBack();
    await expect(page).toHaveURL(home);
    // open again, then jump two entries back at once (as from the Back button's history list): the router leaves the
    // page and tears the gallery down with the viewer still open; closing must not step back a further page
    await toGallery();
    await page.locator('.gal-thumb').nth(1).click();
    await expect(box).toBeVisible();
    await page.evaluate(() => { window.__backs = 0; history.go(-2); });
    await expect(page).toHaveURL(home);
    await expect(page.locator('.gal')).toHaveCount(0);
    expect(await page.evaluate(() => window.__backs)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('swipe changes photo (mirrored in Arabic); a short drag settles back', async ({ page }) => {
    for (const [lang, forwardDx] of [['en', -160], ['ar', 160]]) {
      await page.goto(url(lang, 'gallery'));
      await page.locator('.gal.is-enhanced').waitFor();
      await page.locator('.gal-thumb').nth(0).click();
      await expect(page.locator('.gal-pos')).toContainText(`1 / ${N_PHOTOS}`);
      // Firefox starts its own image drag, and the swipe is lost, unless the picture says no (2026-12-27)
      expect(await page.locator('.gal-box-img').evaluateAll((xs) => xs.map((x) => x.draggable))).not.toContain(true);
      const f = await page.locator('.gal-box-fig').boundingBox();
      const cx = f.x + f.width / 2, cy = f.y + f.height / 2;
      const drag = async (dx) => { await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + dx / 2, cy, { steps: 4 }); await page.mouse.move(cx + dx, cy, { steps: 4 }); await page.mouse.up(); };
      await drag(forwardDx);
      await expect(page.locator('.gal-pos')).toContainText(`2 / ${N_PHOTOS}`);
      await drag(-forwardDx);
      await expect(page.locator('.gal-pos')).toContainText(`1 / ${N_PHOTOS}`);
      await drag(forwardDx / 8); // 20 px: not a swipe
      await expect(page.locator('.gal-pos')).toContainText(`1 / ${N_PHOTOS}`);
      await page.keyboard.press('Escape');
    }
  });

  test('touch: a double tap zooms and stays zoomed; a swipe followed by a tap does not zoom', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(url('en', 'gallery'));
    await page.locator('.gal.is-enhanced').waitFor();
    await page.locator('.gal-thumb').nth(0).click();
    await page.locator('.gal-box-fig:not(.is-loading)').waitFor();
    const box = page.locator('.gal-box');
    const img = page.locator('.gal-box-img');
    const b = await img.boundingBox();
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2;
    // a touch pointer: down, optional movement, up at the end point; the browser would also fire a synthesized dblclick
    const touch = (dx = 0) => page.evaluate(([x, y, dx]) => {
      const el = document.querySelector('.gal-box-img');
      const ev = (type, px) => el.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: 7, isPrimary: true, bubbles: true, cancelable: true, clientX: px, clientY: y }));
      ev('pointerdown', x);
      if (dx) ev('pointermove', x + dx);
      ev('pointerup', x + dx);
    }, [cx, cy, dx]);
    const synthDblclick = () => page.evaluate(([x, y]) => document.querySelector('.gal-box-img').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true, clientX: x, clientY: y })), [cx, cy]);
    // the viewer opens fitted
    await expect(box).not.toHaveClass(/is-zoomed/);
    // swipe (too short to change photo), then a single tap right after: no zoom
    await touch(40);
    await touch();
    await page.waitForTimeout(100);
    await expect(box).not.toHaveClass(/is-zoomed/);
    await page.waitForTimeout(400);
    // two quick still taps: zoom on, and a synthesized dblclick must not toggle it back off
    await touch();
    await touch();
    await synthDblclick();
    await expect(box).toHaveClass(/is-zoomed/);
    await page.waitForTimeout(500);
    await expect(box).toHaveClass(/is-zoomed/);
  });
});

// Regression (CPU run 2026-12-08): "no earlier tap" was stored as 0, so in the page's first 300 ms (performance.now() < 300)
// a single tap counted as the second tap of a double tap and zoomed. The page clock is reset to 0 just before the taps so
// this case runs every time instead of only when the page happens to load fast.
test('gallery: a single tap in the first 300 ms of the page is not a double tap', async ({ page }) => {
  await page.addInitScript(() => {
    const real = performance.now.bind(performance);
    let base = 0;
    performance.now = () => real() - base;
    window.__restartClock = () => { base = real(); };
  });
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto(url('en', 'gallery'));
  await page.locator('.gal.is-enhanced').waitFor();
  await page.locator('.gal-thumb').nth(0).click();
  await page.locator('.gal-box-fig:not(.is-loading)').waitFor();
  const b = await page.locator('.gal-box-img').boundingBox();
  const zoomed = await page.evaluate(([x, y]) => {
    window.__restartClock();
    const el = document.querySelector('.gal-box-img');
    const ev = (type, px) => el.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: 7, isPrimary: true, bubbles: true, cancelable: true, clientX: px, clientY: y }));
    ev('pointerdown', x); ev('pointerup', x); // one still tap at t < 300 ms
    const one = document.querySelector('.gal-box').classList.contains('is-zoomed');
    ev('pointerdown', x); ev('pointermove', x + 40); ev('pointerup', x + 40); // a swipe, then one still tap
    ev('pointerdown', x); ev('pointerup', x);
    return [one, document.querySelector('.gal-box').classList.contains('is-zoomed'), performance.now() < 300];
  }, [b.x + b.width / 2, b.y + b.height / 2]);
  expect(zoomed[2], 'the taps ran inside the first 300 ms of the page clock').toBe(true);
  expect(zoomed[0], 'one tap').toBe(false);
  expect(zoomed[1], 'a swipe then one tap').toBe(false);
});

test.describe('gallery on a phone', () => {
  for (const lang of LANGS) {
    test(`${lang}: landscape plates are wide (median >= 300px), titles >= 16px`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await page.goto(url(lang, 'gallery'));
      await page.locator('.gal-item').first().waitFor();
      const r = await page.evaluate(() => ({
        w: [...document.querySelectorAll('.gal-item:not(.is-portrait):not(.is-lead)')].map((e) => e.getBoundingClientRect().width).sort((a, b) => a - b),
        t: [...document.querySelectorAll('.gal-item .gal-title')].map((e) => parseFloat(getComputedStyle(e).fontSize)),
      }));
      expect(r.w.length).toBeGreaterThan(10);
      expect(r.w[Math.floor(r.w.length / 2)]).toBeGreaterThanOrEqual(300);
      expect(Math.min(...r.t)).toBeGreaterThanOrEqual(16);
    });
  }
});

test.describe('research', () => {
  const ready = async (page, lang) => { await page.goto(url(lang, 'research')); await page.locator('#research-root.is-enhanced').waitFor(); };
  const shownIds = (page) => page.$$eval('.rs-item:not([hidden])', (xs) => xs.filter((x) => !x.closest('[hidden]')).map((x) => x.id));

  test('timeline newest first, honest counts, links only for verified records', async ({ page }) => {
    await ready(page, 'en');
    expect(await page.$$eval('.rs-year', (xs) => xs.map((x) => +x.dataset.year))).toEqual([2025, 2023, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2013]);
    expect(await shownIds(page)).toEqual(researchNewestFirst().map((r) => r.id));
    await expect(page.locator('.rs-stats dd').nth(0)).toHaveText('19');
    await expect(page.locator('.rs-stats dd').nth(1)).toHaveText(String(VERIFIED.length));
    const links = await page.$$eval('.rs-link', (xs) => xs.map((a) => ({ id: a.closest('.rs-item').id, href: a.href, target: a.target, rel: a.rel })));
    expect(links.map((l) => l.id).sort()).toEqual([...VERIFIED].sort());
    for (const l of links) {
      expect(l.href).toBe(researchUrl(RESEARCH.find((r) => r.id === l.id)));
      expect(l.target).toBe('_blank');
      expect(l.rel).toContain('noopener');
      expect(l.rel).toContain('noreferrer');
    }
    for (const id of PENDING) {
      const item = page.locator(`#${id}`);
      await expect(item.locator('a')).toHaveCount(0);
      await expect(item.locator('.rs-pending')).toContainText('publication record being confirmed');
      expect(await item.innerText()).not.toMatch(/doi|10\.\d{4}/i);
    }
    // the exact publication title, its journal and the verified year (R15 was supplied as 2017, published 2018)
    const r15 = RESEARCH.find((r) => r.id === 'R15');
    await expect(page.locator('#R15 .rs-pub-title')).toHaveText(r15.verified.title);
    await expect(page.locator('#R15 .rs-pub-meta')).toContainText('2018');
    await expect(page.locator('#R15').locator('xpath=ancestor::li[contains(@class,"rs-year")]')).toHaveAttribute('data-year', '2017');
  });

  test('featured publication, identifiers exactly as on the record, honest status and the record filter', async ({ page }) => {
    await ready(page, 'en');
    const f = featuredResearch();
    const feat = page.locator('.rs-feature');
    await expect(feat.locator('.rs-feature-title')).toHaveText(f.verified.title);
    await expect(feat.locator('.rs-feature-year')).toHaveText(String(f.verified.year));
    await expect(feat.locator('.rs-feature-journal')).toContainText(f.verified.journal);
    expect(await feat.locator('.rs-ids dt').allInnerTexts()).toEqual(researchIdentifiers(f).map((x) => x.kind));
    await expect(feat.locator('a.btn')).toHaveAttribute('href', researchUrl(f));
    await expect(feat.locator('a.btn')).toHaveAttribute('rel', /noopener/);
    for (const r of RESEARCH) {
      const item = page.locator(`#${r.id}`);
      expect(await item.locator('.rs-ids dt').allInnerTexts(), r.id).toEqual(researchIdentifiers(r).map((x) => x.kind));
      expect(await item.locator('.rs-ids dd').allInnerTexts(), r.id).toEqual(researchIdentifiers(r).map((x) => x.value));
      await expect(item.locator('.rs-state'), r.id).toHaveText(researchStatus(r) === 'verified' ? 'Verified publication record' : 'Being confirmed');
      // no empty links, no download buttons
      expect(await item.locator('a').evaluateAll((xs) => xs.filter((a) => !a.textContent.trim() || a.hasAttribute('download')).length), r.id).toBe(0);
    }
    await page.locator('#rs-status').selectOption('verified');
    expect(await shownIds(page)).toEqual(researchNewestFirst(verifiedResearch()).map((r) => r.id));
    await page.locator('#rs-status').selectOption('pending');
    expect((await shownIds(page)).sort()).toEqual([...PENDING].sort());
    await expect(page.locator('.rs-count')).toHaveText(`Showing ${PENDING.length} of ${RESEARCH.length}`);
    await page.locator('.rs-bar .rs-reset').click();
    await expect(page.locator('#rs-status')).toHaveValue('');
    expect(await shownIds(page)).toHaveLength(RESEARCH.length);
  });

  test('search in Arabic and English, year and field filters, sort, live count, empty state', async ({ page }) => {
    const errors = errorsOf(page);
    await ready(page, 'ar');
    const q = page.locator('#rs-q');
    await q.fill('واردنبرغ');
    expect(await shownIds(page)).toEqual(['R03', 'R08', 'R14']);
    await expect(page.locator('.rs-count')).toHaveText('يُعرض 3 من 19');
    await expect(page.locator('.rs-bar .rs-reset')).toBeVisible();
    await q.fill('Waardenburg');
    expect(await shownIds(page)).toEqual(['R03', 'R08', 'R14']);
    await q.fill('كاهوك');
    expect(await shownIds(page)).toEqual(['R05']);
    await q.fill('');
    await page.locator('#rs-year').selectOption('2017');
    expect(await shownIds(page)).toEqual(['R12', 'R13', 'R14', 'R15']);
    await expect(page.locator('.rs-year:not([hidden])')).toHaveCount(1);
    await page.locator('#rs-cat').selectOption('genetics');
    expect(await shownIds(page)).toEqual(['R14', 'R15']);
    await page.locator('#rs-year').selectOption('');
    expect(await shownIds(page)).toEqual(['R03', 'R08', 'R14', 'R15', 'R18']);
    await page.locator('#rs-sort').selectOption('old');
    expect(await shownIds(page)).toEqual(['R18', 'R14', 'R15', 'R08', 'R03']);
    await page.locator('#rs-sort').selectOption('new');
    // empty state: announced, with a way back
    await q.fill('zzzz');
    await expect(page.locator('.rs-empty')).toBeVisible();
    await expect(page.locator('.rs-count')).toHaveText('لا توجد نتائج');
    await expect(page.locator('.rs-count')).toHaveAttribute('role', 'status');
    await expect(page.locator('.rs-years')).toBeHidden();
    await page.locator('.rs-empty [data-rs-reset]').click();
    expect(await shownIds(page)).toHaveLength(19);
    await expect(q).toBeFocused();
    await expect(page.locator('#rs-cat')).toHaveValue('');
    expect(errors).toEqual([]);
  });

  test('English search matches topics, titles and journals; the search survives a language switch cleanly', async ({ page }) => {
    await ready(page, 'en');
    await page.locator('#rs-q').fill('retinitis');
    expect(await shownIds(page)).toEqual(['R15']);
    await page.locator('#rs-q').fill('BMC Ophthalmology');
    expect(await shownIds(page)).toEqual(['R17']);
    await expect(page.locator('.rs-count')).toHaveText('Showing 1 of 19');
    await page.locator('.lang-switch').first().click();
    await page.locator('#research-root.is-enhanced').waitFor();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    expect(await shownIds(page)).toHaveLength(19);
  });

  test('ScholarlyArticle structured data only for the 15 verified records', async ({ request }) => {
    for (const lang of LANGS) {
      const html = await (await request.get(url(lang, 'research'))).text();
      const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
      const page = graph.find((n) => n['@type'] === 'CollectionPage');
      const items = page.mainEntity.itemListElement.map((i) => i.item);
      expect(items.every((i) => i['@type'] === 'ScholarlyArticle')).toBe(true);
      expect(items.map((i) => i.headline).sort()).toEqual(verifiedResearch().map((r) => r.verified.title).sort());
      for (const i of items) expect(i.url).toMatch(/^https:\/\/(pubmed|doi)/);
    }
  });
});

test.describe('video library', () => {
  test('each card is one real link to the canonical YouTube URL, new tab, safe rel, labelled as opening YouTube', async ({ page }) => {
    const errors = errorsOf(page);
    await page.goto(url('en', 'videos'));
    const cards = page.locator('a.vcard');
    await expect(cards).toHaveCount(5);
    const meta = await cards.evaluateAll((xs) => xs.map((a) => ({ href: a.getAttribute('href'), target: a.target, rel: a.rel })));
    expect(meta.map((m) => m.href)).toEqual(libraryVideos().map((v) => `https://www.youtube.com/watch?v=${v.youtubeId}`));
    expect(meta.map((m) => m.href).sort()).toEqual(VIDEO_IDS.map((id) => `https://www.youtube.com/watch?v=${id}`).sort());
    await expect(page.locator('.vcard-item').first()).toHaveClass(/is-featured/);
    await expect(page.locator('.vcard-item.is-featured a.vcard')).toHaveAttribute('data-video', VIDEO_FEATURED);
    for (const m of meta) { expect(m.target).toBe('_blank'); expect(m.rel).toContain('noopener'); expect(m.rel).toContain('noreferrer'); }
    for (const v of VIDEOS) await expect(page.getByRole('link', { name: new RegExp(`${v.title.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*YouTube.*new tab`) })).toHaveCount(1);
    // the whole card is the target: its image, title and footer all belong to the link
    for (const sel of ['.vcard-media', '.vcard-title', '.vcard-foot']) {
      const hit = await page.locator(`a.vcard >> nth=1`).locator(sel).evaluate((el) => { const r = el.getBoundingClientRect(); el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); const at = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return at && at.closest('a.vcard') && at.closest('a.vcard').getAttribute('href'); });
      expect(hit, sel).toBe(libraryVideos()[1].url);
    }
    // V03: the labelled fallback instead of an image of a patient
    await expect(page.locator('a.vcard[data-video="V03"] img')).toHaveCount(0);
    await expect(page.locator('a.vcard[data-video="V03"] .vcard-fallback')).toContainText('privacy');
    // surgical footage notice, on the page and on every card
    await expect(page.locator('.vid-notice')).toContainText('surgical footage');
    await expect(page.locator('.vcard-flag')).toHaveCount(5);
    // nothing from YouTube is embedded or loaded
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(await page.$$eval('script[src], img[src], link[href]', (xs) => xs.map((x) => x.src || x.href).filter((u) => /youtube|ytimg|google/.test(u)))).toEqual([]);
    await expect(page.locator('.vid-more a')).toHaveAttribute('href', YOUTUBE_CHANNEL);
    // every YouTube link on the page is a canonical watch URL or the channel: no tracking parameters, no autoplay
    for (const h of await page.$$eval('a[href*="youtube.com"]', (xs) => xs.map((a) => a.getAttribute('href')))) expect(h).toMatch(/^https:\/\/www\.youtube\.com\/(watch\?v=[A-Za-z0-9_-]{11}|@drmaanalbarry3195)$/);
    expect(errors).toEqual([]);
  });

  test('clicking a card opens YouTube in a new tab without an opener', async ({ page, context }) => {
    await context.route('https://www.youtube.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>stub</title>' }));
    await page.goto(url('ar', 'videos'));
    const [popup] = await Promise.all([page.waitForEvent('popup'), page.locator('a.vcard').first().locator('.vcard-title').click()]);
    await popup.waitForLoadState();
    expect(popup.url()).toBe(libraryVideos()[0].url);
    expect(await popup.evaluate(() => window.opener)).toBeNull();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'videos');
  });
});

test.describe('home page professional band (UI v3)', () => {
  test('a surgical preview whose consent record is withdrawn renders the typographic plate on the home page', async ({ page }) => {
    // The shipped bundle with V01's consent scope narrowed to the library: the client render must fall back to the plate.
    await page.route(/\/assets\/.*\.js$/, async (route) => {
      const res = await route.fetch();
      const body = await res.text();
      await route.fulfill({ response: res, body: body.replaceAll('thumbnail: home + library', 'thumbnail: library') });
    });
    await page.goto('/');
    await page.evaluate(() => window.toggleLang()); // a client-side render of the home page from the (altered) data
    await expect(page).toHaveURL(/\/en\/$/);
    const row = page.locator('#profile .pb-vid a.jr-video[data-video="V01"]');
    await expect(row.locator('.pb-plate')).toHaveCount(1);
    await expect(row.locator('img')).toHaveCount(0);
    await expect(row.locator('.pb-vid-k')).toContainText('Contains surgical footage');
    await expect(page.locator('#profile .pb-vid a.jr-video[data-video="V05"] img')).toHaveCount(1); // home-safe previews are unaffected
    // late lazy chunks (e.g. motion) can still be in this handler when the test ends; release them so the worker survives
    await page.unrouteAll({ behavior: 'ignoreErrors' });
  });

  test('one band in chapter 04: featured photo and mosaic, featured verified publication, featured home-safe video, all linked', async ({ page }) => {
    for (const lang of LANGS) {
      await page.goto(lang === 'en' ? '/en/' : '/');
      const j = page.locator('#profile .journey');
      await expect(j).toHaveCount(1);
      // gallery: the highlights in order, each lazy with its size reserved, linking to its plate on the gallery page
      const photos = await j.locator('.pb-gal .jr-photo').evaluateAll((xs) => xs.map((a) => ({ href: a.getAttribute('href'), img: a.querySelector('img').getAttribute('src'), lazy: a.querySelector('img').loading, w: a.querySelector('img').getAttribute('width') })));
      expect(photos.map((p) => p.href.split('#')[1])).toEqual(GALLERY_HIGHLIGHTS);
      for (const p of photos) { expect(p.lazy).toBe('lazy'); expect(+p.w).toBeGreaterThan(0); }
      const f = GALLERY.find((p) => p.id === GALLERY_HIGHLIGHTS[0]);
      await expect(j.locator('.pb-gal-text')).toHaveText(f.caption[lang]);
      // research: the featured verified publication (exact title, journal, year), then the next newest verified records
      const fr = featuredResearch();
      await expect(j.locator('.pb-res-title')).toHaveText(fr.verified.title);
      await expect(j.locator('.pb-res-meta')).toContainText(fr.verified.journal);
      await expect(j.locator('.pb-res-meta')).toContainText(String(fr.verified.year));
      const next = researchNewestFirst(verifiedResearch()).filter((r) => r.id !== fr.id).slice(0, 3);
      expect(await j.locator('.pb-res-list a').evaluateAll((xs) => xs.map((a) => a.getAttribute('href').split('#')[1]))).toEqual(next.map((r) => r.id));
      expect(await j.locator('.pb-res-name').allInnerTexts()).toEqual(next.map((r) => r.topic[lang]));
      await expect(j.locator('.pb-res-stats dd').nth(0)).toHaveText(String(RESEARCH.length));
      await expect(j.locator('.pb-res-stats dd').nth(1)).toHaveText(String(verifiedResearch().length));
      // videos: canonical links in a new tab; images only for home-visible previews (home-safe or home consent), plates otherwise
      const { featured, supporting } = homeVideos(2);
      const vids = await j.locator('.pb-vid a.jr-video').evaluateAll((xs) => xs.map((a) => ({ id: a.dataset.video, href: a.getAttribute('href'), target: a.target, rel: a.rel, img: a.querySelector('img') && a.querySelector('img').getAttribute('src') })));
      expect(vids.map((v) => v.id)).toEqual([featured.id, ...supporting.map((v) => v.id)]);
      for (const v of vids) {
        const rec = VIDEOS.find((x) => x.id === v.id);
        expect(v.href).toBe(`https://www.youtube.com/watch?v=${rec.youtubeId}`);
        expect(v.target).toBe('_blank');
        expect(v.rel).toContain('noopener');
        expect(v.rel).toContain('noreferrer');
        expect(v.img, v.id).toBe(rec.homeVisible ? rec.thumb : null);
        expect(await j.locator(`a.jr-video[data-video="${v.id}"] .pb-plate`).count(), v.id).toBe(rec.homeVisible ? 0 : 1);
        await expect(j.locator(`a.jr-video[data-video="${v.id}"] .pb-vid-k`), v.id).toContainText(lang === 'en' ? 'Contains surgical footage' : 'يحتوي على لقطات جراحية');
      }
      await expect(j.locator('.pb-vid-feat')).toContainText(lang === 'en' ? 'Contains surgical footage' : 'يحتوي على لقطات جراحية');
      await expect(j.locator('.pb-vid-channel a')).toHaveAttribute('href', YOUTUBE_CHANNEL);
      for (const k of KEYS) await expect(j.locator(`a.jr-all[href$="${pathFor(lang, null, k)}"]`)).toHaveCount(1);
      await expect(j.locator('iframe')).toHaveCount(0);
    }
  });

  for (const w of [1440, 390, 360]) {
    test(`band layout at ${w}px (AR and EN): hierarchy, no truncation, no overflow, reserved image frames`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      for (const lang of LANGS) {
        await page.goto(lang === 'en' ? '/en/' : '/');
        const j = page.locator('#profile .journey');
        await j.scrollIntoViewIfNeeded();
        const g = await page.evaluate(() => {
          const r = (s) => { const e = document.querySelector(s); const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
          const clipped = [...document.querySelectorAll('#profile .journey :is(.pb-res-title, .pb-res-name, .pb-vid-title, .pb-vid-name, .pb-gal-title, .pb-gal-text)')]
            .filter((e) => { const cs = getComputedStyle(e); const hides = cs.overflowX !== 'visible' || cs.overflowY !== 'visible'; return (hides && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) || cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none'; }) // text that is cut: clipped overflow, an ellipsis or a line clamp
            .map((e) => e.className);
          const imgs = [...document.querySelectorAll('#profile .journey img')].map((i) => { const b = i.getBoundingClientRect(); return b.width > 0 && b.height > 0; });
          return { feat: r('.pb-gal-feat'), mosaic: r('.pb-gal-mosaic'), tile: r('.pb-gal-mosaic .jr-photo'), res: r('.pb-res'), vid: r('.pb-vid'), clipped, imgs, sw: document.documentElement.scrollWidth, vw: innerWidth };
        });
        expect(g.sw, `${lang} overflow`).toBeLessThanOrEqual(g.vw);
        expect(g.clipped, `${lang} truncated text`).toEqual([]);
        expect(g.imgs.every(Boolean), `${lang} image frames`).toBe(true);
        // the featured photograph is the largest image of the band
        expect(g.feat.w * g.feat.h).toBeGreaterThan(2 * g.tile.w * g.tile.h);
        if (w >= 1100) {
          expect(Math.abs(g.feat.h - g.mosaic.h), `${lang} mosaic matches the featured photo`).toBeLessThanOrEqual(2);
          expect(Math.abs(g.res.t - g.vid.t), `${lang} research and videos side by side`).toBeLessThanOrEqual(2);
          expect(g.res.w).toBeGreaterThan(g.vid.w); // research leads
          expect(g.feat.w / g.feat.h).toBeCloseTo(1.5, 1);
        } else {
          expect(g.vid.t, `${lang} stacked`).toBeGreaterThan(g.res.b - 1);
          expect(g.feat.w).toBeGreaterThan(w * 0.8); // full-width featured photo on a phone
        }
      }
    });
  }
});

test.describe('navigation, breadcrumbs, sitemap and hreflang', () => {
  test('sitemap, canonical, hreflang, titles and breadcrumbs for the six new pages', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text();
    const home = await (await request.get('/')).text();
    const canonAr = home.match(/<link rel="canonical" href="([^"]+)">/)[1];
    const abs = (l, k) => new URL(pathFor(l, null, k), canonAr).href;
    const llms = await (await request.get('/llms.txt')).text();
    for (const k of KEYS) {
      expect(llms).toContain(`/${k}/`);
      for (const lang of LANGS) {
        expect(sitemap).toContain(`<loc>${abs(lang, k)}</loc>`);
        const html = await (await request.get(url(lang, k))).text();
        expect(html).toContain(`<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`);
        expect(html).toContain(`<link rel="canonical" href="${abs(lang, k)}">`);
        expect(html).toContain(`<link rel="alternate" hreflang="ar" href="${abs('ar', k)}">`);
        expect(html).toContain(`<link rel="alternate" hreflang="en" href="${abs('en', k)}">`);
        expect(html).toContain(`<link rel="alternate" hreflang="x-default" href="${abs('ar', k)}">`);
        const title = html.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, '&');
        expect(title).toBe(pageMeta(lang, null, k).title);
        const crumbs = [...html.matchAll(/<nav class="crumbs"[\s\S]*?<\/nav>/g)][0][0];
        for (const c of breadcrumbFor(lang, null, k)) expect(crumbs).toContain(c.name);
      }
    }
  });

  test('desktop header: one "Journey" disclosure with the three pages; Escape and an outside click close it', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 900 });
    await page.goto('/en/');
    const group = page.locator('#site-header .nav-group');
    const summary = group.locator('summary');
    await expect(summary).toBeVisible();
    await expect(group.locator('.nav-menu')).toBeHidden();
    await summary.click();
    await expect(group.locator('.nav-menu a')).toHaveText(['Photo Gallery', 'Research', 'Video Library']);
    await page.keyboard.press('Escape');
    await expect(group.locator('.nav-menu')).toBeHidden();
    await expect(summary).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(group.locator('.nav-menu')).toBeVisible();
    await page.locator('main h1').click();
    await expect(group.locator('.nav-menu')).toBeHidden();
    await summary.click();
    await group.locator('.nav-menu a[data-section="research"]').click();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'research');
    await expect(page.locator('#site-header .nav-group')).toHaveClass(/is-active/);
    await expect(page.locator('#site-header .nav-links a[data-section="research"]')).toHaveAttribute('aria-current', 'page');
    // seven header items still fit beside the wordmark at the narrowest desktop width
    for (const w of [1180, 1280, 1366]) {
      await page.setViewportSize({ width: w, height: 800 });
      for (const lang of ['/en/', '/']) {
        await page.goto(lang);
        const fit = await page.evaluate(() => { const t = document.querySelector('.wordmark-text'); const b = document.querySelector('.btn-header-book'); return { word: t.scrollWidth - t.clientWidth, book: b.getBoundingClientRect().height, sw: document.documentElement.scrollWidth - innerWidth }; });
        expect(fit.word, `${w} ${lang} wordmark clipped`).toBeLessThanOrEqual(4);
        expect(fit.book, `${w} ${lang} booking button wraps`).toBeLessThanOrEqual(46);
        expect(fit.sw).toBeLessThanOrEqual(0);
      }
    }
  });

  test('phone menu lists the three pages under About', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('.mobile-menu-btn').click();
    const subs = page.locator('#mobile-nav .drawer-links a.drawer-sub');
    await expect(subs).toHaveCount(3);
    expect(await subs.evaluateAll((xs) => xs.map((a) => a.dataset.section))).toEqual(KEYS);
    await subs.nth(2).click();
    await expect(page.locator('main')).toHaveAttribute('data-page', 'videos');
  });
});

test.describe('accessibility and small screens', () => {
  for (const theme of ['light', 'dark']) {
    for (const k of KEYS) {
      test(`axe ${theme} ${k} (AR and EN)`, async ({ page }) => {
        test.setTimeout(90_000);
        await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch { /* ignore */ } }, theme);
        for (const lang of LANGS) {
          await page.goto(url(lang, k));
          await page.locator(`main[data-page="${k}"]`).waitFor();
          if (k === 'gallery') await page.locator('.gal.is-enhanced').waitFor();
          if (k === 'research') await page.locator('#research-root.is-enhanced').waitFor();
          await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
          const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
          expect(r.violations.map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), `${lang} ${k} ${theme}`).toEqual([]);
          if (k === 'gallery') { // and the open viewer
            await page.locator('.gal-thumb').first().click();
            await page.locator('.gal-box[open]').waitFor();
            await page.waitForTimeout(400);
            const v = await new AxeBuilder({ page }).include('.gal-box').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
            expect(v.violations.map((x) => x.id), `${lang} viewer ${theme}`).toEqual([]);
            await page.keyboard.press('Escape');
          }
        }
      });
    }
  }

  test('no horizontal scrolling at 320 px (pages, home teasers and the open viewer)', async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 320, height: 700 });
    for (const lang of LANGS) {
      for (const p of ['', ...KEYS.map((k) => pathFor('ar', null, k))]) {
        await page.goto(`/${lang === 'en' ? 'en/' : ''}${p}`);
        await page.locator('main h1').waitFor();
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${lang} /${p}`).toBeLessThanOrEqual(320);
      }
      await page.goto(url(lang, 'gallery'));
      await page.locator('.gal.is-enhanced').waitFor();
      await page.locator(`#${publishedPhotos().find((p) => p.height > p.width).id} .gal-thumb`).click(); // a portrait photo (v4: by id, plates follow the chapter order)
      await page.locator('.gal-box[open]').waitFor();
      const r = await page.evaluate(() => { const i = document.querySelector('.gal-box-img').getBoundingClientRect(); const x = document.querySelector('.gal-x').getBoundingClientRect(); return { right: i.right, left: i.left, xRight: x.right }; });
      expect(r.left).toBeGreaterThanOrEqual(0);
      expect(r.right).toBeLessThanOrEqual(320);
      expect(r.xRight).toBeLessThanOrEqual(320);
      await page.keyboard.press('Escape');
    }
  });
});
