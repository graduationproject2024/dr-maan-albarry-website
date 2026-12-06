// Markup of the photo gallery, shared by the page (main.js, prerendered so it reads without JavaScript) and the lazily
// loaded viewer (./index.js), which adopts the prerendered grid instead of replacing it. Plates keep each photograph
// whole: a fixed 4:3 frame with the photo contained (never cropped), so the grid reads in order, row by row.

export const GAL_T = {
  ar: { all: 'كل الصور', filter: 'تصفية الصور حسب الفئة', enlarge: 'تكبير الصورة', close: 'إغلاق عارض الصور', prev: 'الصورة السابقة', next: 'الصورة التالية', photo: 'الصورة', of: 'من', empty: 'لا توجد صور في هذه الفئة.', viewer: 'عارض الصور', count: (n) => `${n} صورة` },
  en: { all: 'All photos', filter: 'Filter photos by category', enlarge: 'Enlarge photo', close: 'Close the photo viewer', prev: 'Previous photo', next: 'Next photo', photo: 'Photo', of: 'of', empty: 'No photos in this category.', viewer: 'Photo viewer', count: (n) => `${n} ${n === 1 ? 'photo' : 'photos'}` }
};

export const galEsc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (x, lang) => (x && typeof x === 'object' ? x[lang] || x.en || '' : x || '');

/** "Event · Location · Year", each part only when supplied. */
export function galMeta(p, lang) {
  return [pick(p.event, lang), pick(p.location, lang), p.year ? String(p.year) : ''].filter(Boolean).map(galEsc).join(' · ');
}

/** Grid sizes: one column under 560 px, two to 1024, three above (container max 1312 px). */
export const GAL_SIZES = '(min-width: 1024px) 400px, (min-width: 560px) 46vw, 92vw';

export function galleryItem(p, i, lang) {
  const t = GAL_T[lang];
  const meta = galMeta(p, lang);
  return `
        <li class="gal-item" id="${galEsc(p.id)}" data-cat="${galEsc(p.category)}">
          <figure class="gal-fig">
            <a class="gal-thumb" href="${galEsc(p.image)}" data-open="${i}">
              <span class="gal-frame"><img src="${galEsc(p.thumb)}" srcset="${galEsc(p.srcset)}" sizes="${GAL_SIZES}" width="${p.width}" height="${p.height}" alt="${galEsc(pick(p.alt, lang))}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></span>
              <span class="sr-only"> — ${t.enlarge}</span>
            </a>
            <figcaption class="gal-cap"><span class="gal-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="gal-title">${galEsc(pick(p.title, lang))}</span>${meta ? `<span class="gal-meta">${meta}</span>` : ''}</figcaption>
          </figure>
        </li>`;
}

export function galleryGrid(list, lang) {
  return list.length ? `<ul class="gal-grid">${list.map((p, i) => galleryItem(p, i, lang)).join('')}</ul>` : `<p class="gal-empty" role="status">${GAL_T[lang].empty}</p>`;
}

/** Filter chips: "All" and each category that has photos. None when there is only one category. */
export function galleryFilter(photos, categories, lang, current = 'all') {
  const t = GAL_T[lang];
  const cats = categories.filter((c) => photos.some((p) => p.category === c.id));
  if (cats.length < 2) return '';
  const chip = (id, label, n) => `<button type="button" class="gal-chip" data-cat="${galEsc(id)}" aria-pressed="${current === id}"><span>${galEsc(label)}</span> <span class="gal-count">${n}</span></button>`;
  return `<div class="gal-filter" role="group" aria-label="${t.filter}">${chip('all', t.all, photos.length)}${cats.map((c) => chip(c.id, c[lang], photos.filter((p) => p.category === c.id).length)).join('')}</div>`;
}

/** The whole gallery: filter, live count and grid. */
export function galleryMarkup({ photos, categories, lang, category = 'all' }) {
  const list = photos.filter((p) => category === 'all' || p.category === category);
  return `<div class="gal" lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
      ${galleryFilter(photos, categories, lang, category)}
      <p class="gal-status sr-only" role="status" aria-live="polite"></p>
      ${galleryGrid(list, lang)}
    </div>`;
}
