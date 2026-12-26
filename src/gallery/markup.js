// Markup of the photo gallery, shared by the page (main.js, prerendered so it reads without JavaScript) and the lazily
// loaded viewer (./index.js), which adopts the prerendered gallery instead of replacing it.
//
// Gallery v4 (2026-12-17): a catalogue of occasions.
//   - "By occasion" (default, prerendered): one chapter per supplied event name with two or more photos, then "Other
//     occasions" for the rest, so every published photo appears exactly once. A chapter of four or more photos opens
//     with its lead photograph; on wide screens the chapter heading and the photo's full caption sit beside it (the lead
//     is sized so the whole photo fits the first screen under the page header). A chapter of two or three is one row.
//   - The desk: on phones one compact row (view switch, a folded "Filter" button, the live count); on wide screens a
//     side rail (view, categories, timeline) whose chapter index stays in view (plain in-page links: work without JS).
//   - "All photos": the complete register of every published photo (current filters applied), in manifest order.
//   - Category chips and a year timeline (a ruler from the first to the last year, one mark per year that has photos)
//     filter both views. Photos without a supplied year show under "All years" only, and the timeline says how many.
// Every photograph keeps its own aspect ratio (--r = width / height): plates are never cropped. Each photo carries a fixed
// catalogue number (its place in the manifest), the same in both views. Nothing here depends on the number of photos.
import { collectionsOf, yearsOf } from './derive.js';

const arCount = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`);
export const GAL_T = {
  ar: {
    views: 'طريقة عرض الصور', byOccasion: 'حسب المناسبة', all: 'كل الصور', filter: 'تصفية الصور حسب الفئة', allCats: 'كل الفئات',
    years: 'تصفية الصور حسب السنة', timeline: 'الخط الزمني', allYears: 'كل السنوات',
    undated: (n) => `${arCount(n, 'صورة واحدة', 'صورتان', 'صور', 'صورة')} بلا سنة مسجّلة، تظهر ضمن «كل السنوات».`,
    filter1: 'تصفية', filters: 'تصفية حسب الفئة والسنة', toc: 'المناسبات في هذا المعرض', other: 'مناسبات أخرى', reset: 'إلغاء التصفية', enlarge: 'تكبير الصورة',
    close: 'إغلاق عارض الصور', prev: 'الصورة السابقة', next: 'الصورة التالية', zoomIn: 'تكبير التفاصيل', zoomOut: 'ملاءمة الصورة للشاشة',
    loading: 'جارٍ تحميل الصورة', photo: 'الصورة', of: 'من', empty: 'لا توجد صور تطابق هذا الاختيار.', viewer: 'عارض الصور', caption: 'وصف الصورة',
    count: (n) => arCount(n, 'صورة واحدة', 'صورتان', 'صور', 'صورة')
  },
  en: {
    views: 'Arrange the photos', byOccasion: 'By occasion', all: 'All photos', filter: 'Filter photos by category', allCats: 'All categories',
    years: 'Filter photos by year', timeline: 'Timeline', allYears: 'All years',
    undated: (n) => `${n} ${n === 1 ? 'photo has' : 'photos have'} no recorded year and ${n === 1 ? 'appears' : 'appear'} under “All years”.`,
    filter1: 'Filter', filters: 'Filter by category and year', toc: 'Occasions in this gallery', other: 'Other occasions', reset: 'Clear filters', enlarge: 'Enlarge photo',
    close: 'Close the photo viewer', prev: 'Previous photo', next: 'Next photo', zoomIn: 'Zoom in', zoomOut: 'Fit to screen',
    loading: 'Loading the photo', photo: 'Photo', of: 'of', empty: 'No photos match this selection.', viewer: 'Photo viewer', caption: 'Photo caption',
    count: (n) => `${n} ${n === 1 ? 'photo' : 'photos'}`
  }
};

export const galEsc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = (x, lang) => (x && typeof x === 'object' ? x[lang] || x.en || '' : x || '');
const ratio = (p) => Math.round((p.width / p.height) * 1000) / 1000;
const two = (n) => String(n).padStart(2, '0');

/** "Event · Location · Year", each part only when supplied. */
export function galMeta(p, lang) {
  return [pick(p.event, lang), pick(p.location, lang), p.year ? String(p.year) : ''].filter(Boolean).map(galEsc).join(' · ');
}

// Image sizes. Lead: the chapter's opening photo (about 8/12 of the chapter column). Plate: a justified row holds about
// three on a desktop and two on a tablet; on a phone a landscape plate is full width. Register (All photos): denser rows.
export const LEAD_SIZES = '(min-width: 1024px) 640px, 92vw';
export const GAL_SIZES = '(min-width: 1024px) 380px, (min-width: 560px) 46vw, 92vw';
const REG_SIZES = '(min-width: 1024px) 300px, (min-width: 560px) 31vw, 46vw';

/** One plate: a figure whose link opens the full photograph (the viewer with JavaScript, the file without). */
export function galleryItem(p, pos, lang, { num = pos + 1, lead = false, sizes = GAL_SIZES, eager = false, head = '' } = {}) {
  const t = GAL_T[lang];
  const meta = galMeta(p, lang);
  return `
        <li class="gal-item${lead ? ' is-lead' : ''}${p.width < p.height ? ' is-portrait' : ''}" id="${galEsc(p.id)}" data-cat="${galEsc(p.category)}" style="--r:${ratio(p)};--i:${Math.min(pos, 12)}">${head}
          <figure class="gal-fig">
            <a class="gal-thumb" href="${galEsc(p.image)}" data-open="${pos}">
              <span class="gal-frame"><img src="${galEsc(p.thumb)}" srcset="${galEsc(p.srcset)}" sizes="${lead ? LEAD_SIZES : sizes}" width="${p.width}" height="${p.height}" alt="${galEsc(pick(p.alt, lang))}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></span>
              <span class="sr-only"> — ${t.enlarge}</span>
            </a>
            <figcaption class="gal-cap"><span class="gal-n" aria-hidden="true">${two(num)}</span><span class="gal-title">${galEsc(pick(p.title, lang))}</span>${meta ? `<span class="gal-meta">${meta}</span>` : ''}<span class="gal-text">${galEsc(pick(p.caption, lang))}</span></figcaption>
          </figure>
        </li>`;
}

/** The photographs of the current filters, in manifest order. */
export function gallerySelection(photos, { category = 'all', year = 'all' } = {}) {
  return photos.filter((p) => (category === 'all' || p.category === category) && (year === 'all' || String(p.year) === String(year)));
}

/** Chapters of the "By occasion" view: [{ id, name{ar,en}|null, years, items }]. Collections come from the whole list
 *  (so a filter never renames or regroups an occasion); each chapter holds only the photos of the current selection. */
export function galleryChapters(photos, selection) {
  const inSel = new Set(selection.map((p) => p.id));
  const cols = collectionsOf(photos);
  const grouped = new Set(cols.flatMap((c) => c.ids));
  const chapters = cols.map((c) => {
    const items = c.ids.filter((id) => inSel.has(id)).map((id) => photos.find((p) => p.id === id));
    // the collection's cover leads when it is shown; otherwise the first landscape photo, otherwise the first
    const lead = items.find((p) => p.id === c.cover) || items.find((p) => p.width > p.height) || items[0];
    return { id: c.id, name: c.event, years: yearsOf(items).reverse(), items: lead ? [lead, ...items.filter((p) => p !== lead)] : [] };
  });
  const rest = selection.filter((p) => !grouped.has(p.id));
  const lead = rest.find((p) => p.width > p.height) || rest[0];
  chapters.push({ id: 'ev-other', name: null, years: yearsOf(rest).reverse(), items: lead ? [lead, ...rest.filter((p) => p !== lead)] : [] });
  return chapters.filter((c) => c.items.length);
}

/** The order the photos are shown in (and walked by the viewer) for a view and filters. */
export function galleryOrder(photos, { view = 'occasions', category = 'all', year = 'all' } = {}) {
  const sel = gallerySelection(photos, { category, year });
  return view === 'all' ? sel : galleryChapters(photos, sel).flatMap((c) => c.items);
}

const LEAD_MIN = 4; // a chapter of fewer photos is one row of equal height, without a lead

/** The body of a view: chapters (with their index) or the full register; an empty state when nothing matches. */
export function galleryBody(photos, lang, { view = 'occasions', category = 'all', year = 'all' } = {}) {
  const t = GAL_T[lang];
  const sel = gallerySelection(photos, { category, year });
  if (!sel.length) return `<p class="gal-empty">${t.empty}</p>`;
  const num = (p) => photos.indexOf(p) + 1;
  if (view === 'all') {
    return `<ul class="gal-grid is-register">${sel.map((p, i) => galleryItem(p, i, lang, { num: num(p), sizes: REG_SIZES, eager: i === 0 })).join('')}</ul>`;
  }
  const chapters = galleryChapters(photos, sel);
  let pos = 0;
  const body = chapters.map((c, k) => {
    const lead = c.items.length >= LEAD_MIN;
    // a chapter with a lead carries its heading inside the lead plate, so wide screens can set it beside the photo
    const head = `<header class="gal-ch-head"><span class="gal-ch-n" aria-hidden="true">${two(k + 1)}</span><h2 class="gal-ch-title" id="${c.id}-h">${chapterName(c, lang)}</h2><p class="gal-ch-meta">${t.count(c.items.length)}${c.years.length ? ` · ${c.years.join(' · ')}` : ''}</p></header>`; // in Arabic the years read right to left
    const items = c.items.map((p, j) => galleryItem(p, pos + j, lang, { num: num(p), lead: lead && j === 0, eager: pos + j === 0, head: lead && j === 0 ? head : '' })).join('');
    pos += c.items.length;
    return `
      <section class="gal-ch${lead ? ' has-lead' : ' is-row'}" id="${c.id}" tabindex="-1" aria-labelledby="${c.id}-h">
        ${lead ? '' : head}<ul class="gal-grid">${items}</ul>
      </section>`;
  }).join('');
  return `<div class="gal-chapters">${body}</div>`;
}

const chapterName = (c, lang) => (c.name ? galEsc(pick(c.name, lang)) : GAL_T[lang].other);

/** The chapter index ("By occasion" only): one link per chapter shown, with its photo count. */
export function galleryIndex(photos, lang, { view = 'occasions', category = 'all', year = 'all' } = {}) {
  const t = GAL_T[lang];
  const sel = gallerySelection(photos, { category, year });
  if (view === 'all' || !sel.length) return '';
  const chapters = galleryChapters(photos, sel);
  return `<nav class="gal-toc" aria-labelledby="gal-toc-h"><p class="gal-toc-h" id="gal-toc-h">${t.toc}</p><ol class="gal-toc-list">${chapters.map((c, k) => `<li><a class="gal-toc-a" href="#${c.id}"><span class="gal-toc-n" aria-hidden="true">${two(k + 1)}</span><span class="gal-toc-name">${chapterName(c, lang)}</span><span class="gal-toc-c"><span aria-hidden="true">${c.items.length}</span><span class="sr-only"> — ${t.count(c.items.length)}</span></span></a></li>`).join('')}</ol></nav>`;
}

/** View switch: "By occasion" and "All photos" (pressed buttons). */
export function galleryViews(photos, lang, current = 'occasions') {
  const t = GAL_T[lang];
  const b = (id, label, n) => `<button type="button" class="gal-view" data-view="${id}" aria-pressed="${current === id}"><span>${label}</span> <span class="gal-count">${n}</span></button>`;
  const occasions = galleryChapters(photos, photos).length;
  return `<div class="gal-views" role="group" aria-label="${t.views}">${b('occasions', t.byOccasion, occasions)}${b('all', t.all, photos.length)}</div>`;
}

/** Category chips: "All categories" and each category that has photos. None when there is only one category. */
export function galleryFilter(photos, categories, lang, current = 'all') {
  const t = GAL_T[lang];
  const cats = categories.filter((c) => photos.some((p) => p.category === c.id));
  if (cats.length < 2) return '';
  const chip = (id, label, n) => `<button type="button" class="gal-chip" data-cat="${galEsc(id)}" aria-pressed="${current === id}"><span>${galEsc(label)}</span> <span class="gal-count">${n}</span></button>`;
  return `<div class="gal-filter" role="group" aria-label="${t.filter}">${chip('all', t.allCats, photos.length)}${cats.map((c) => chip(c.id, c[lang], photos.filter((p) => p.category === c.id).length)).join('')}</div>`;
}

/** Year timeline: a ruler from the first to the last year. A year with photos is a button whose mark is as tall as its
 *  share of photos; a year without photos is only a tick. Photos without a supplied year are counted in a note. */
export function galleryTimeline(photos, lang, current = 'all') {
  const t = GAL_T[lang];
  const years = yearsOf(photos).reverse();
  if (years.length < 2) return '';
  const n = (y) => photos.filter((p) => p.year === y).length;
  const max = Math.max(...years.map(n));
  const marks = [];
  for (let y = years[0]; y <= years.at(-1); y++) {
    const k = n(y);
    marks.push(k
      ? `<li class="gal-yr"><button type="button" class="gal-ychip" data-year="${y}" aria-pressed="${String(current) === String(y)}" style="--h:${(k / max).toFixed(3)}"><span class="gal-ybar" aria-hidden="true"></span><bdi class="gal-y">${y}</bdi><span class="gal-yn" aria-hidden="true">${k}</span><span class="sr-only"> — ${t.count(k)}</span></button></li>`
      : `<li class="gal-yr is-empty" aria-hidden="true"><span class="gal-ybar"></span><span class="gal-y">${y}</span></li>`);
  }
  const undated = photos.filter((p) => !p.year).length;
  return `<div class="gal-time" role="group" aria-labelledby="gal-time-h">
          <div class="gal-time-head"><p class="gal-sub" id="gal-time-h">${t.timeline}</p><button type="button" class="gal-ychip gal-yall" data-year="all" aria-pressed="${current === 'all'}">${t.allYears}</button></div>
          <ol class="gal-ruler">${marks.join('')}</ol>
          ${undated ? `<p class="gal-time-note">${t.undated(undated)}</p>` : ''}
        </div>`;
}

/** Phones: the category and year tools fold behind one button (src/gallery/index.js); it shows how many are in use. */
export function galleryFilterToggle(lang, category = 'all', year = 'all') {
  const n = (category !== 'all') + (year !== 'all');
  return `<button type="button" class="gal-ftoggle" aria-expanded="false" aria-controls="gal-filters" aria-label="${GAL_T[lang].filters}"><span>${GAL_T[lang].filter1}</span><span class="gal-fcount"${n ? '' : ' hidden'}>${n}</span></button>`;
}

/** The whole gallery: the desk (view, filters, live count and reset, chapter index), then the view. */
export function galleryMarkup({ photos, categories, lang, view = 'occasions', category = 'all', year = 'all' }) {
  const t = GAL_T[lang];
  const n = gallerySelection(photos, { category, year }).length;
  const filtered = category !== 'all' || year !== 'all';
  return `<div class="gal" lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}" data-view="${view}">
      <div class="gal-desk">
        <div class="gal-desk-a">
          ${galleryViews(photos, lang, view)}
          ${galleryFilterToggle(lang, category, year)}
          <p class="gal-status" role="status" aria-live="polite">${t.count(n)}</p>
          <button type="button" class="gal-reset btn btn-quiet btn-sm"${filtered ? '' : ' hidden'}>${t.reset}</button>
        </div>
        <div class="gal-filters" id="gal-filters">
          ${galleryFilter(photos, categories, lang, category)}
          ${galleryTimeline(photos, lang, year)}
        </div>
        <div class="gal-index">${galleryIndex(photos, lang, { view, category, year })}</div>
      </div>
      <div class="gal-body">${galleryBody(photos, lang, { view, category, year })}</div>
    </div>`;
}
