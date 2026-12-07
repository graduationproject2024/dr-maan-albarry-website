// Markup of the photo gallery, shared by the page (main.js, prerendered so it reads without JavaScript) and the lazily
// loaded viewer (./index.js), which adopts the prerendered grid instead of replacing it.
//
// Layout (UI v3): justified rows. Each plate's width follows its photograph's own aspect ratio (--r = width / height), so
// a row of landscape and portrait photos shares one height and every photograph stays whole (never cropped), in reading
// order. The first plate of the current selection is the lead: full width, with its caption in full beside it. Scales to
// any number of photos; nothing here depends on the count.
import { galleryCollections, galleryYears } from '../professional/gallery.js';

export const GAL_T = {
  ar: {
    all: 'كل الصور', filter: 'تصفية الصور حسب الفئة', years: 'تصفية الصور حسب السنة', allYears: 'كل السنوات', collections: 'مجموعات المناسبات',
    collectionsHint: 'صور المناسبة الواحدة معاً', reset: 'عرض كل الصور', enlarge: 'تكبير الصورة', close: 'إغلاق عارض الصور', prev: 'الصورة السابقة',
    next: 'الصورة التالية', zoomIn: 'تكبير التفاصيل', zoomOut: 'ملاءمة الصورة للشاشة', loading: 'جارٍ تحميل الصورة', photo: 'الصورة', of: 'من',
    empty: 'لا توجد صور تطابق هذا الاختيار.', viewer: 'عارض الصور', caption: 'وصف الصورة', featured: 'الصورة الأولى في هذا العرض',
    count: (n) => `${n} صورة`
  },
  en: {
    all: 'All photos', filter: 'Filter photos by category', years: 'Filter photos by year', allYears: 'All years', collections: 'Event collections',
    collectionsHint: 'Photos from the same occasion, together', reset: 'Show all photos', enlarge: 'Enlarge photo', close: 'Close the photo viewer',
    prev: 'Previous photo', next: 'Next photo', zoomIn: 'Zoom in', zoomOut: 'Fit to screen', loading: 'Loading the photo', photo: 'Photo', of: 'of',
    empty: 'No photos match this selection.', viewer: 'Photo viewer', caption: 'Photo caption', featured: 'First photo in this view',
    count: (n) => `${n} ${n === 1 ? 'photo' : 'photos'}`
  }
};

export const galEsc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (x, lang) => (x && typeof x === 'object' ? x[lang] || x.en || '' : x || '');
const ratio = (p) => Math.round((p.width / p.height) * 1000) / 1000;

/** "Event · Location · Year", each part only when supplied. */
export function galMeta(p, lang) {
  return [pick(p.event, lang), pick(p.location, lang), p.year ? String(p.year) : ''].filter(Boolean).map(galEsc).join(' · ');
}

/** Image sizes: a justified row holds about three plates on a desktop, two on a tablet and two on a phone. */
export const GAL_SIZES = '(min-width: 1024px) 420px, (min-width: 560px) 46vw, 60vw';
const LEAD_SIZES = '(min-width: 1024px) 860px, 92vw';

export function galleryItem(p, i, lang, { lead = false } = {}) {
  const t = GAL_T[lang];
  const meta = galMeta(p, lang);
  return `
        <li class="gal-item${lead ? ' is-lead' : ''}${p.width < p.height ? ' is-portrait' : ''}" id="${galEsc(p.id)}" data-cat="${galEsc(p.category)}" style="--r:${ratio(p)}">
          <figure class="gal-fig">
            <a class="gal-thumb" href="${galEsc(p.image)}" data-open="${i}">
              <span class="gal-frame"><img src="${galEsc(p.thumb)}" srcset="${galEsc(p.srcset)}" sizes="${lead ? LEAD_SIZES : GAL_SIZES}" width="${p.width}" height="${p.height}" alt="${galEsc(pick(p.alt, lang))}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></span>
              <span class="sr-only"> — ${t.enlarge}</span>
            </a>
            <figcaption class="gal-cap">${lead ? `<span class="gal-lead-k">${t.featured}</span>` : ''}<span class="gal-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="gal-title">${galEsc(pick(p.title, lang))}</span>${meta ? `<span class="gal-meta">${meta}</span>` : ''}${lead ? `<span class="gal-lead-text">${galEsc(pick(p.caption, lang))}</span>` : ''}</figcaption>
          </figure>
        </li>`;
}

export function galleryGrid(list, lang) {
  return list.length ? `<ul class="gal-grid">${list.map((p, i) => galleryItem(p, i, lang, { lead: i === 0 })).join('')}</ul>` : `<p class="gal-empty" role="status">${GAL_T[lang].empty}</p>`;
}

/** Category chips: "All" and each category that has photos. None when there is only one category. */
export function galleryFilter(photos, categories, lang, current = 'all') {
  const t = GAL_T[lang];
  const cats = categories.filter((c) => photos.some((p) => p.category === c.id));
  if (cats.length < 2) return '';
  const chip = (id, label, n) => `<button type="button" class="gal-chip" data-cat="${galEsc(id)}" aria-pressed="${current === id}"><span>${galEsc(label)}</span> <span class="gal-count">${n}</span></button>`;
  return `<div class="gal-filter" role="group" aria-label="${t.filter}">${chip('all', t.all, photos.length)}${cats.map((c) => chip(c.id, c[lang], photos.filter((p) => p.category === c.id).length)).join('')}</div>`;
}

/** Year chips: every year that has a photograph (a photo without a supplied year shows under "All years" only). */
export function galleryYearBar(photos, lang, current = 'all') {
  const t = GAL_T[lang];
  const years = galleryYears(photos);
  if (years.length < 2) return '';
  const chip = (y, label) => `<button type="button" class="gal-ychip" data-year="${y}" aria-pressed="${String(current) === String(y)}"><bdi>${label}</bdi></button>`;
  return `<div class="gal-years" role="group" aria-label="${t.years}">${chip('all', t.allYears)}${years.map((y) => chip(y, y)).join('')}</div>`;
}

/** Event collections: one card per event with two or more photographs (identical supplied event names only). */
export function galleryCollectionStrip(photos, lang, current = '') {
  const t = GAL_T[lang];
  const cols = galleryCollections(photos);
  if (!cols.length) return '';
  const span = (ys) => (ys.length ? `<bdi dir="ltr">${ys.length > 1 ? `${ys[0]}–${ys.at(-1)}` : ys[0]}</bdi>` : '');
  return `<section class="gal-cols" aria-labelledby="gal-cols-title">
        <div class="gal-cols-head"><h2 class="gal-sub" id="gal-cols-title">${t.collections}</h2><p class="gal-cols-hint">${t.collectionsHint}</p></div>
        <ul class="gal-cols-list">${cols.map((c) => {
          const cover = photos.find((p) => p.id === c.cover);
          return `<li><button type="button" class="gal-col" data-col="${galEsc(c.id)}" aria-pressed="${current === c.id}"><span class="gal-col-img"><img src="${galEsc(cover.thumb)}" width="${cover.width}" height="${cover.height}" alt="${galEsc(pick(cover.alt, lang))}" loading="lazy" decoding="async"></span><span class="gal-col-body"><span class="gal-col-name">${galEsc(pick(c.event, lang))}</span><span class="gal-col-meta">${t.count(c.ids.length)}${c.years.length ? ' · ' : ''}${span(c.years)}</span></span></button></li>`;
        }).join('')}</ul>
      </section>`;
}

/** The photographs of the current selection, in manifest order. */
export function gallerySelection(photos, { category = 'all', year = 'all', collection = '' } = {}) {
  const col = collection ? galleryCollections(photos).find((c) => c.id === collection) : null;
  return photos.filter((p) => (category === 'all' || p.category === category)
    && (year === 'all' || String(p.year) === String(year))
    && (!col || col.ids.includes(p.id)));
}

/** The whole gallery: tools (category, year), collections, live status, reset and grid. */
export function galleryMarkup({ photos, categories, lang, category = 'all', year = 'all', collection = '' }) {
  const t = GAL_T[lang];
  const list = gallerySelection(photos, { category, year, collection });
  const filtered = category !== 'all' || year !== 'all' || Boolean(collection);
  return `<div class="gal" lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
      <div class="gal-tools">
        ${galleryFilter(photos, categories, lang, category)}
        ${galleryYearBar(photos, lang, year)}
      </div>
      ${galleryCollectionStrip(photos, lang, collection)}
      <div class="gal-bar"><p class="gal-status" role="status" aria-live="polite">${t.count(list.length)}</p><button type="button" class="gal-reset btn btn-quiet btn-sm"${filtered ? '' : ' hidden'}>${t.reset}</button></div>
      ${galleryGrid(list, lang)}
    </div>`;
}
