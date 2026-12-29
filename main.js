// ============================================================
// DR. MAAN AL BARRY — OFFICIAL SITE
// Phase 1 "premium personal-physician" experience.
// Design system:          docs/phase-1/DESIGN_SYSTEM.md
// Information architecture: docs/phase-1/INFORMATION_ARCHITECTURE.md
// Every doctor fact is read from doctor-data.js; every procedure from PROCEDURES;
// page copy and patient education from src/site/content.js.
// ============================================================

import { DOCTOR, FAQ, PROCEDURES, PROCEDURE_GROUPS, procedureBySlug, whatsappUrl, publishableTestimonials, yearsOfExperience, buildJsonLd, buildProcedureJsonLd, buildSectionJsonLd, PORTRAIT, portraitSrcset } from './doctor-data.js';
import { parseRoute, splitPath, pathFor, pageMeta, breadcrumbFor, sectionPage } from './site-routes.js';
import { headerNav, drawerNav, footerNav, publishedSections, sectionHasFeature, FEATURE_HOST_SELECTOR, NAV_GROUPS } from './section-registry.js';
import { GUIDES, FEATURED_GUIDES, QUESTIONNAIRE, questionnaireResult, VISIT, ASSESSMENTS, AREAS, WHY_IT_MATTERS, DISCLAIMER, RED_FLAGS, LENS_SUMMARY, LIGHT_PATH, SURGERY_STAGES, OCULAR_SURFACE } from './src/site/content.js';
import { createFeatureMount, hasFeature } from './src/feature-loaders.js';
import { withTimeout, loadChunk, recoverStaleBuild } from './src/chunk-recovery.js';
import { EMPLOYMENT, publicAchievements, achievementById, verifiedPublications, DEVICES, timelineItems, publishedPhotos, GALLERY_CATEGORIES } from './clinical-profile.js';
import { createSectionPatterns } from './src/site/section-patterns.js';
import { GALLERY_HIGHLIGHTS, galleryYears, galleryCollections } from './src/professional/gallery.js';
import { RESEARCH, RESEARCH_CATEGORIES, researchNewestFirst, researchYears, researchCategory, researchUrl, isVerifiedResearch, verifiedResearch, featuredResearch, researchIdentifiers, researchLocator, isLeadAuthor } from './src/professional/research.js';
import { publishedVideos, libraryVideos, homeVideos, YOUTUBE_CHANNEL } from './src/professional/videos.js';
import { professionalListItems } from './src/professional/structured-data.js';
import { galleryMarkup } from './src/gallery/markup.js';
import { LEGAL_PAGES, LAST_UPDATED, PRIVACY_MESSAGE } from './src/site/privacy.js';
import { bookingPage } from './src/booking/page.js'; // used only behind __FLAG_BOOKING__: dropped when off

// Pick the current-language value from an { ar, en } pair.
const L = (pair) => pair[currentLang];

// --- ROUTING -------------------------------------------------
// The site lives at a domain root or under a GitHub Pages subpath. index.html pins <base> to the
// site root before anything loads, so every relative URL in this file is relative to the root.
const SITE_URL = (typeof __SITE_URL__ !== 'undefined' ? __SITE_URL__ : 'https://drmaanalbarry.com').replace(/\/+$/, '');
const PROC_IMAGES = typeof __PROC_IMAGES__ !== 'undefined' ? __PROC_IMAGES__ : {};
const SITE_ROOT = (() => {
  const b = document.querySelector('base');
  return new URL(b ? b.href : splitPath(location.pathname).root, location.href);
})();
/** Site-root-relative path of an absolute URL, or null when it is outside this site. */
const relOf = href => {
  const u = new URL(href, SITE_ROOT);
  if (u.origin !== SITE_ROOT.origin || !u.pathname.startsWith(SITE_ROOT.pathname)) return null;
  return u.pathname.slice(SITE_ROOT.pathname.length);
};

let route = parseRoute(relOf(location.href) || '');

// --- APP STATE & LOCAL STORAGE ---
// Language comes from the URL. The bare Arabic root still honours a saved English choice
// (and moves to /en/), so a returning English reader lands on English.
let currentLang = route.lang;
(() => {
  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) { /* storage unavailable */ }
  // An address that is not a page of this site (route.known === false) shows the not-found page. It has no URL of
  // its own to carry the language, so a saved English choice applies there too.
  if (route.known === false && route.lang === 'ar' && saved === 'en') { route = { ...route, lang: 'en' }; currentLang = 'en'; }
  if (route.page === 'home' && route.known !== false && route.lang === 'ar' && relOf(location.href) === '' && saved === 'en') {
    route = { ...route, lang: 'en' };
    currentLang = 'en';
    history.replaceState(history.state, '', new URL(pathFor('en') + location.hash, SITE_ROOT));
  }
})();
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// Theme: an explicit visitor choice ('light' | 'dark') is stored under localStorage 'theme'.
// With no saved choice the site follows the device (prefers-color-scheme), live.
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
let savedTheme = (() => {
  try { const t = localStorage.getItem('theme'); return t === 'dark' || t === 'light' ? t : null; } catch (e) { return null; }
})();
const resolvedTheme = () => savedTheme || (darkQuery.matches ? 'dark' : 'light');
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let currentQStep = 0;
let qAnswers = [];
let qCompleted = false;
let procFilter = 'all';

// Long-form procedure text is a separate lazy chunk: the homepage never downloads it.
let PROC = null;
const loadProcedureContent = () => PROC ? Promise.resolve(PROC) : loadChunk('procedures', () => import('./src/procedures/content.js')).then(m => (PROC = m));

const tr = (ar, en) => (currentLang === 'ar' ? ar : en);
const isHome = () => route.page === 'home';

/** href of a page (relative to the site root). The Arabic home is './'. */
const pageHref = (lang = currentLang, slug = null, page = null) => pathFor(lang, slug, page) || './';
/** href of a section page in the current language. */
const P = key => pageHref(currentLang, null, key);
/** href of an anchor on the current page. */
const hereHref = id => `${pathFor(currentLang, route.slug, route.page)}#${id}`;

// --- ICONS: one inline SVG set (24px grid, 1.6 stroke, round joins). No emoji anywhere. ---
const IC = {
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
  phone: '<path d="M20.5 16.3v2.8a1.9 1.9 0 0 1-2.1 1.9A18.6 18.6 0 0 1 3 5.6 1.9 1.9 0 0 1 4.9 3.5h2.8a1.9 1.9 0 0 1 1.9 1.6c.1.9.4 1.8.7 2.6a1.9 1.9 0 0 1-.4 2l-1.2 1.2a15 15 0 0 0 5.4 5.4l1.2-1.2a1.9 1.9 0 0 1 2-.4c.8.3 1.7.6 2.6.7a1.9 1.9 0 0 1 1.6 1.9z"/>',
  pin: '<path d="M12 21s-7-6.1-7-11.4a7 7 0 0 1 14 0C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.6" r="2.4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  arrow: '<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
  external: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13M17.5 14v5.5h-13v-13H10"/>',
  menu: '<path d="M4 7.5h16M4 12h16M4 16.5h10"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.6v6.8l5.6-3.4z" fill="currentColor" stroke="none"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8 7.5 9.5 4.4-1.5 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
  alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.1"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8v.1"/>',
  draft: '<path d="M14.5 3.5H6.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.5z"/><path d="M14.5 3.5v5h5M8.5 13h7M8.5 16.5h4.5"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
  book: '<path d="M4.5 5.5A2 2 0 0 1 6.5 3.5h13v15h-13a2 2 0 0 0-2 2z"/><path d="M4.5 20.5a2 2 0 0 1 2-2h13v2z"/>',
  lens: '<ellipse cx="12" cy="12" rx="5" ry="8.5"/><path d="M12 3.5v17M2.5 12h4.5M17 12h4.5"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.7-4.7M10.5 7.5v6M7.5 10.5h6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.7-4.7"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m20.5 16-4.5-4.5L7 19"/>'
};
const icon = (name, size = 20) =>
  `<svg class="ic ic-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${IC[name]}</svg>`;

// Brand glyphs (filled) — Instagram, X, YouTube, WhatsApp.
const GLYPH = {
  instagram: '<path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.62-6.78-6.98-6.98C15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z"/>',
  x: '<path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24H16.17l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25H8.08l4.71 6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z"/>',
  youtube: '<path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.87.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z"/>',
  whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/>'
};
const glyph = (name, size = 18) =>
  `<svg class="ic ic-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true" focusable="false">${GLYPH[name]}</svg>`;

const { editorialIntro, imageTextSplit, procedureGallery, educationalGuide, faqList, appointmentsTimeline, toolPreview, contactCta } = createSectionPatterns({ icon, tr });

const EXT = 'target="_blank" rel="noopener noreferrer"';
const D = DOCTOR;
const C = DOCTOR.contact;
// Where a "book" link goes: Magrabi in a new tab, or the site's own booking page when that flag is on.
// The footer, the mobile bar and #clinic-booking-cta do not use it (the last one stays Magrabi).
const bookAttrs = () => __FLAG_BOOKING__ ? `href="${pathFor(currentLang)}booking/" data-nav` : `href="${C.bookingUrl}" ${EXT}`;
/** Icon after a book link's label: an outside link, or a page of this site. */
const bookIcon = () => (__FLAG_BOOKING__ ? 'arrow' : 'external');
const role = id => D.professional.roles.find(r => r.id === id);
const short = r => (currentLang === 'ar' ? (r.shortAr || r.ar) : (r.shortEn || r.en));
const STAT = D.credibility.statistics[0] || null; // the one public career statistic (doctor-data.js)
/** A count-up statistic: the final value is in the markup (no-JS, prerender, screen readers); bindCounters() animates it once. */
// The visible digits are drawn from data-n by CSS (::after), so the page's text content is always the final value (no-JS,
// prerender adoption and screen readers all read "25,000+"); bindCounters() only changes data-n while it animates.
const statValue = (st, cls = '') => `<strong class="stat-count ${cls}" data-count="${st.count}"><bdi dir="ltr" class="stat-num" aria-hidden="true" data-n="${st.value}"></bdi><span class="sr-only">${st.value}</span></strong>`;
const groupOf = id => PROCEDURE_GROUPS.find(g => g.id === id);
const guideBy = id => GUIDES.find(g => g.id === id);

function getWhatsAppUrl(msg) {
  return whatsappUrl(msg || tr(
    'مرحباً، أود الاستفسار عن حجز موعد استشارة مع د. معن بن عبدالله البري في مستشفى مغربي المدينة المنورة.',
    'Hello, I would like to inquire about booking a consultation with Dr. Maan bin Abdullah Al Barry at Magrabi Madinah.'));
}

/** Source tag for a doctor fact ("as published by Magrabi Health" / "confirmed by Dr. Maan"). */
function sourceTag(src) {
  const label = {
    magrabi: tr('منشور لدى مغربي الصحية', 'Published by Magrabi Health'),
    taibah: tr('منشور لدى جامعة طيبة', 'Published by Taibah University'),
    doctor: tr('أكده د. معن', 'Confirmed by Dr. Maan'),
    owner: tr('من إدارة الموقع', 'Supplied by the site owner'),
    'owner-2026-11-23': tr('معلومات قدّمها د. معن عبر إدارة الموقع', 'Provided by Dr. Maan via the site owner')
  }[src];
  return label ? `<span class="src-tag">${label}</span>` : '';
}

// Shared section head (section pages): kicker + title + optional lede.
const sectionHead = (num, kicker, title, lede = '', { cls = '', id = '' } = {}) => `
      <header class="section-head ${cls} fade-in">
        <p class="kicker">${num ? `<span class="kicker-num" aria-hidden="true">${num}</span>` : ''}<span>${kicker}</span></p>
        <h2${id ? ` id="${id}"` : ''}>${title}</h2>
        ${lede ? `<p class="lede">${lede}</p>` : ''}
      </header>`;

/** Numbered chapter head (homepage): a large italic chapter numeral, kicker, h2, and an optional lede column. */
const chapterHead = (num, kicker, title, { id = '', lede = '', aside = '', cls = '' } = {}) => `
      <header class="chap-head ${cls}">
        <p class="chap-num" aria-hidden="true">${num}</p>
        <div class="chap-titles">
          <p class="chap-k"><span class="chap-k-n" aria-hidden="true">${num}</span><span>${kicker}</span></p>
          <h2${id ? ` id="${id}"` : ''}>${title}</h2>
        </div>
        ${lede || aside ? `<div class="chap-lede">${lede ? `<p>${lede}</p>` : ''}${aside}</div>` : ''}
      </header>`;

/** Quiet underlined text link with an accent arrow (Direction A's secondary action). */
const quietLink = (href, label, { nav = true, ext = false, cls = '', id = '', attrs = '' } = {}) =>
  `<a href="${href}" ${nav ? 'data-nav' : ''} ${ext ? EXT : ''} class="link-quiet ${cls}"${id ? ` id="${id}"` : ''} ${attrs}><span>${label}</span>${icon(ext ? 'external' : 'arrow', 16)}</a>`;

/** Breadcrumb trail for the current page (visible counterpart of the BreadcrumbList JSON-LD). */
function crumbs(trail) {
  if (!trail.length) return '';
  return `<nav class="crumbs" aria-label="${tr('مسار التنقل', 'Breadcrumb')}">
          <ol>${trail.map((c, i) => i === trail.length - 1
            ? `<li aria-current="page">${c.name}</li>`
            : `<li><a href="${c.path || './'}" data-nav>${c.name}</a></li>`).join('')}</ol>
        </nav>`;
}

/** Hero band shared by the section pages. */
function pageHero(intro) {
  return editorialIntro({ ...intro, breadcrumb: crumbs(breadcrumbFor(currentLang, null, route.page)) });
}

// --- ANATOMICAL ILLUSTRATIONS ---
// The 3D renders (public/images/procedures/<slug>.webp, 1600×1000, plus <slug>-dark.webp and -800 variants) are
// referenced only when they exist at build time (__PROC_IMAGES__). Otherwise — or if one fails to load — a
// schematic line drawing of the eye in section stands in, with the structure each procedure concerns highlighted.
const EYE_BASE = `
  <circle class="ap-globe" cx="150" cy="100" r="78"/>
  <path class="ap-retina" d="M118 30a74 74 0 0 0 0 140"/>
  <path class="ap-nerve" d="M73 92h-34M73 108h-34"/>
  <path class="ap-cornea" d="M214 56c26 22 26 66 0 88"/>
  <path class="ap-iris" d="M212 60v26M212 114v26"/>
  <path class="ap-zonule" d="M196 72l14-8M196 128l14 8"/>`;
const EYE_FOCUS = {
  'cataract-surgery': '<ellipse class="ap-focus ap-cloud" cx="196" cy="100" rx="12" ry="28"/><ellipse class="ap-focus-line" cx="196" cy="100" rx="6" ry="17"/>',
  'lens-implants': '<ellipse class="ap-focus" cx="196" cy="100" rx="8" ry="20"/><path class="ap-focus-line" d="M196 80c-8-6-10-12-6-18M196 120c-8 6-10 12-6 18"/>',
  'laser-vision-correction': '<path class="ap-focus-stroke" d="M214 56c26 22 26 66 0 88"/><path class="ap-beam" d="M300 70l-58 20M300 100h-56M300 130l-58-20"/>',
  icl: '<ellipse class="ap-lens-ghost" cx="196" cy="100" rx="12" ry="28"/><path class="ap-focus-stroke" d="M206 74c4 8 4 44 0 52"/>',
  'keratoconus-cxl': '<path class="ap-focus-stroke" d="M214 56c18 12 34 34 38 46-6 14-20 32-38 42"/><path class="ap-beam" d="M300 84l-40 10M300 116l-40-10"/>',
  'corneal-transplant': '<path class="ap-focus-stroke" d="M226 70c12 18 12 42 0 60"/><path class="ap-graft" d="M226 70l-6-4M226 130l-6 4"/>',
  'intravitreal-injections': '<path class="ap-vitreous" d="M186 44a68 68 0 1 0 0 112c-8-18-8-94 0-112z"/><path class="ap-focus-stroke" d="M118 30a74 74 0 0 0 0 140"/><circle class="ap-focus" cx="76" cy="100" r="5"/><path class="ap-needle" d="M230 4l-30 40"/><circle class="ap-drop" cx="186" cy="60" r="3"/>'
};
function anatomyPlate(slug, label) {
  const g = `<g class="ap-base">${EYE_BASE}</g><g class="ap-hl">${EYE_FOCUS[slug] || ''}</g>`;
  return `<svg class="anat-plate" viewBox="0 0 320 200" role="img" aria-label="${label}" focusable="false" preserveAspectRatio="xMidYMid meet">${g}</svg>`
    + `<svg class="anat-thumb" viewBox="${slug === 'intravitreal-injections' ? '62 6 188 188' : '122 18 172 164'}" role="img" aria-label="${label}" focusable="false" preserveAspectRatio="xMidYMid meet">${g}</svg>`;
}
/** Procedure illustration: the 3D render when it exists (with a 800 px variant for small slots), otherwise the plate.
 *  The light/dark render follows the theme (applyTheme swaps it); `night: true` always uses the dark render (for the
 *  dark "night plate" chapters, whose ground is the dark render's ground). `priority: true` marks the LCP image. */
function illustration(p, { eager = false, priority = false, night = false, cls = '', alt = null, sizes = '(min-width: 1024px) 50vw, 100vw' } = {}) {
  const img = PROC_IMAGES[p.slug] || {};
  const label = alt !== null ? alt : L(p.alt);
  const plate = anatomyPlate(p.slug, label);
  if (!img.light) return `<div class="illus is-plate ${cls}">${plate}</div>`;
  const set = v => `images/procedures/${p.slug}${v}-800.webp 800w, images/procedures/${p.slug}${v}.webp 1600w`;
  const dark = img.dark ? '-dark' : '';
  const v = dark && (night || resolvedTheme() === 'dark') ? '-dark' : '';
  const swap = night ? '' : `data-light="images/procedures/${p.slug}.webp" data-light-set="${set('')}" ${dark ? `data-dark="images/procedures/${p.slug}-dark.webp" data-dark-set="${set('-dark')}"` : ''}`;
  const load = priority ? 'loading="eager" fetchpriority="high"' : eager ? 'loading="eager"' : 'loading="lazy"';
  return `<div class="illus ${cls}">
      <img src="images/procedures/${p.slug}${v}.webp" srcset="${set(v)}" sizes="${sizes}" ${swap} width="1600" height="1000" alt="${label}" ${load} decoding="async" data-fallback="parent">
      ${plate}
    </div>`;
}

// --- PLATES (B's image presentation, drawn in A's tokens) ---
// The anatomical atlas (public/images/procedures/manifest.json, bundled in compact form as __PROC_MANIFEST__ by
// vite.config.js) gives every procedure an L1 card (4:5), an L2 hero (16:9) and one or two L3 close-ups (4:3), each
// with label anchors projected from the 3D scene (normalised x, y + EN/AR term), alt text and a caption.
// A plate = an atlas image + numbered pins placed exactly at those anchors + a numbered key with the terms. No pin is
// ever placed by eye, and text never sits on the image (anchors are close together, so terms live in the key).
// Images are never mirrored in RTL: pin positions are physical (left/top); only the key follows the reading direction.
// Every clinical image carries the visible "Educational illustration — pending physician review" note.
// Without an atlas asset (or if its file fails), the legacy render / line-drawing fallback of illustration() is used.
const PROC_MANIFEST = typeof __PROC_MANIFEST__ !== 'undefined' ? __PROC_MANIFEST__ : null;
const ATLAS = (PROC_MANIFEST && PROC_MANIFEST.assets) || [];
const atlasOf = (slug, level) => ATLAS.filter(a => a.procedure === slug && a.level === level);
const plateCode = i => `PL.${String(i + 1).padStart(2, '0')}`;
const pendingNote = () => tr('رسم توضيحي تثقيفي — بانتظار مراجعة الطبيب', 'Educational illustration — pending physician review');
/** The labels of an atlas image in plain words, essential ones first (the numbering on the pins follows this order).
 *  Three levels: L1 cards keep only their essential label(s); L2 heroes show the essential ones and offer the rest behind
 *  "Show all labels"; L3 close-ups live behind "More detail" and show everything. Which labels are essential is recorded
 *  per image in the manifest (labelAnchors[].essential), pending physician review. */
const atlasLabels = a => {
  const all = (a && a.labels ? a.labels : []).filter(l => l.x >= 0 && l.x <= 1 && l.y >= 0 && l.y <= 1)
    .map(l => ({ x: l.x, y: l.y, essential: !!l.essential, term: (l.plain && l.plain[currentLang]) || l[currentLang] || l.en }));
  const sorted = [...all.filter(l => l.essential), ...all.filter(l => !l.essential)];
  return a && a.level === 'L1' ? sorted.filter(l => l.essential) : sorted;
};

/** An atlas image in its .illus frame. bg 'alpha' = transparent master (L1/L2 on paper or night surfaces);
 *  'neutral' = on the series off-white (L3 close-ups fill their frame). WebP srcset + JPEG fallback when available. */
function atlasIllus(a, { bg = 'alpha', sizes = '100vw', priority = false, eager = false, cls = '', alt = null, pins = true } = {}) {
  const kind = a[bg] && a[bg].length ? bg : 'neutral';
  const ws = a[kind];
  const url = (k, w, ext = 'webp') => `images/procedures/atlas/${a.id}-${k}-${w}.${ext}`;
  const jpg = a.jpg && a.jpg.length ? url('neutral', a.jpg[a.jpg.length - 1], 'jpg') : url(kind, ws[ws.length - 1]);
  const load = priority ? 'loading="eager" fetchpriority="high"' : eager ? 'loading="eager"' : 'loading="lazy"';
  const label = alt !== null ? alt : L(a.alt);
  const p = procedureBySlug(a.procedure);
  return `<div class="illus atlas-illus is-${kind} ${cls}" style="aspect-ratio:${a.w} / ${a.h}">
      <picture><source type="image/webp" srcset="${ws.map(w => `${url(kind, w)} ${w}w`).join(', ')}" sizes="${sizes}"><img src="${jpg}" width="${a.w}" height="${a.h}" alt="${label}" ${load} decoding="async" data-fallback="picture"></picture>
      ${pins ? pinLayer(spreadPins(atlasLabels(a), a.w / a.h), { progressive: a.level === 'L2' }) : ''}
      ${anatomyPlate(a.procedure, p ? L(p.alt) : label)}
    </div>`;
}
/** Two structures that lie close together gave two numbered pins that overlapped (4 figures in the audit: the pins
 *  are 20 to 28 px wide, the anchors were 16 to 23 px apart). The pins of such a pair are moved apart along the line
 *  between them, each by at most about 1.3 % of the picture's width, until their centres are 7 % of the width apart.
 *  Drawing only: the anchor coordinates in the manifest (what the physician reviews) are not changed. */
function spreadPins(labels, aspect, minDist = 0.07) {
  const pts = labels.map(l => ({ ...l }));
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[j].x - pts[i].x, dy = (pts[j].y - pts[i].y) / aspect; // both in units of the picture's width
      const d = Math.hypot(dx, dy);
      if (d >= minDist) continue;
      const push = Math.min(0.013, (minDist - d) / 2), ux = d ? dx / d : 1, uy = d ? dy / d : 0;
      pts[i].x -= ux * push; pts[i].y -= uy * push * aspect;
      pts[j].x += ux * push; pts[j].y += uy * push * aspect;
    }
  }
  return pts.map(l => ({ ...l, x: Math.min(0.97, Math.max(0.03, l.x)), y: Math.min(0.97, Math.max(0.03, l.y)) }));
}
/** Numbered pins at the projected anchors (decorative duplicates of the key, which carries the text).
 *  progressive: pins that are not essential stay hidden until the figure's "Show all labels" is open. */
function pinLayer(labels, { progressive = false } = {}) {
  if (!labels.length) return '';
  return `<ol class="pins" aria-hidden="true" dir="ltr">${labels.map((l, i) => `<li class="pin${progressive && !l.essential ? ' is-extra' : ''}" data-n="${i + 1}" style="left:${(l.x * 100).toFixed(2)}%;top:${(l.y * 100).toFixed(2)}%">${i + 1}</li>`).join('')}</ol>`;
}
/** The key to the pins: number + term, in reading order. `from` is the number of the first entry (the labels behind
 *  "Show all labels" continue the numbering of the essential ones). */
function pinKey(labels, cls = '', from = 1) {
  if (!labels.length) return '';
  return `<ol class="pin-key ${cls}" start="${from}" aria-label="${tr('مفتاح الأرقام على الرسم', 'Key to the numbers on the illustration')}">${labels.map((l, i) => `<li data-n="${from + i}"><span class="pk-n" aria-hidden="true">${from + i}</span><bdi>${l.term}</bdi></li>`).join('')}</ol>`;
}
/** "Show all labels": the remaining labels, one tap away. Native <details>, so it also works before and without the script. */
function labelsMore(more, shown) {
  if (!more.length) return '';
  const total = more.length + shown;
  return `<details class="labels-more"><summary class="labels-toggle"><span class="lm-closed">${tr(`عرض كل التسميات (${total})`, `Show all labels (${total})`)}</span><span class="lm-open">${tr('عرض التسميات الأساسية فقط', 'Show essential labels only')}</span><span class="lm-icon" aria-hidden="true">${icon('plus', 16)}</span></summary>${pinKey(more, 'plate-key', shown + 1)}</details>`;
}
/** The enlarge control on a figure (opens the dialog built by openPlateZoom). */
const zoomButton = () => `<button type="button" class="plate-zoom" aria-haspopup="dialog" aria-label="${tr('تكبير الرسم', 'Enlarge illustration')}" data-act="plate-zoom">${icon('zoom', 20)}</button>`;
/** The large labelled plate on a procedure page (L2 hero, Fig. 1). */
function plateFigure(p, i, { priority = false, sizes = '100vw', cls = '' } = {}) {
  const a = atlasOf(p.slug, 'L2')[0];
  if (!a) {
    return `
        <figure class="plate proc-figure ${cls}">
          <div class="plate-frame">${illustration(p, { priority, cls: 'plate-illus', sizes })}</div>
          <figcaption class="fig-cap"><span class="fig-n"><bdi dir="ltr">${plateCode(i)}</bdi> · ${tr('شكل ١', 'Fig. 1')}</span><span>${L(p.alt)}.</span><span class="fig-pending">${pendingNote()}</span></figcaption>
        </figure>`;
  }
  const labels = atlasLabels(a), core = labels.filter(l => l.essential), rest = labels.filter(l => !l.essential);
  return `
        <figure class="plate proc-figure ${cls}">
          <div class="plate-frame">${atlasIllus(a, { priority, sizes, cls: 'plate-illus' })}${zoomButton()}</div>
          <figcaption class="fig-cap plate-cap">
            <span class="fig-n"><bdi dir="ltr">${plateCode(i)}</bdi> · ${tr('شكل ١', 'Fig. 1')}</span>
            <span class="fig-text">${L(a.caption)}</span>
            ${pinKey(core, 'plate-key')}
            ${labelsMore(rest, core.length)}
            <span class="fig-pending">${pendingNote()}</span>
          </figcaption>
        </figure>`;
}
/** Close-up "magnifier" figures (L3, Fig. 2 and Fig. 3): the optional level, behind "More detail". Everything a patient needs
 *  to understand the page is in the text and the L2 figure; the close-ups and their full labels are one tap away. */
function magnifier(p) {
  const l3 = atlasOf(p.slug, 'L3');
  if (!l3.length) return '';
  return `<details class="anat-detail"><summary class="anat-detail-sum"><span class="lm-closed">${tr(`مزيد من التفاصيل: رسوم مقرّبة (${l3.length})`, `More detail: close-up illustrations (${l3.length})`)}</span><span class="lm-open">${tr('إخفاء الرسوم المقرّبة', 'Hide the close-up illustrations')}</span><span class="lm-icon" aria-hidden="true">${icon('plus', 18)}</span></summary>
      <div class="loupes${l3.length > 1 ? ' is-pair' : ''}">${l3.map((a, k) => {
    const labels = atlasLabels(a);
    return `
        <figure class="loupe">
          <div class="loupe-lens">${atlasIllus(a, { bg: 'neutral', sizes: l3.length > 1 ? '(min-width: 1024px) 520px, 100vw' : '(min-width: 1024px) 880px, 100vw', cls: 'loupe-illus' })}
            <span class="loupe-tag" aria-hidden="true">${icon('eye', 16)}<bdi dir="ltr">L3</bdi></span>
            ${zoomButton()}
          </div>
          <figcaption class="fig-cap">
            <span class="fig-n">${tr(['شكل ٢', 'شكل ٣'][k] || 'شكل', ['Fig. 2', 'Fig. 3'][k] || 'Fig.')} · ${tr('تفصيل مقرّب', 'Close-up')}</span>
            <span class="fig-text">${L(a.caption)}</span>
            ${pinKey(labels)}
            <span class="fig-pending">${pendingNote()}</span>
          </figcaption>
        </figure>`;
  }).join('')}</div></details>`;
}
/** Card image for a procedure: the L1 atlas card when it exists, otherwise the legacy render. */
function cardIllus(p, { sizes, priority = false, cls = 'pc-illus', pins = false } = {}) {
  const a = atlasOf(p.slug, 'L1')[0];
  return a ? atlasIllus(a, { sizes, priority, cls, pins }) : illustration(p, { cls, sizes, priority });
}

// --- NAVIGATION MODEL ---
// Header: the dedicated pages. Drawer and footer add the remaining pages and every procedure.
// Both menus are generated from section-registry.js.
const navItem = s => [s.id, s.nav.label.ar, s.nav.label.en, s.nav.group || null];
/** Adjacent menu items with the same nav.group become one run: [{ item }] or [{ group, items }]. */
const navRuns = items => items.reduce((out, it) => {
  const last = out[out.length - 1];
  if (it[3] && last && last.group === it[3]) last.items.push(it);
  else out.push(it[3] ? { group: it[3], items: [it] } : { item: it });
  return out;
}, []);
const NAV = headerNav().map(navItem);
const DRAWER_NAV = drawerNav().map(navItem);
/** The header item that represents the current page. */
const activeKey = () => (route.slug ? 'procedures' : route.page);

function renderThemeToggle(id) {
  const isDark = resolvedTheme() === 'dark';
  const label = isDark ? tr('الوضع الليلي مفعّل، انقر للتحويل للوضع النهاري', 'Dark mode on. Switch to light mode')
    : tr('الوضع النهاري مفعّل، انقر للتحويل للوضع الليلي', 'Light mode on. Switch to dark mode');
  return `<button id="${id}" type="button" class="icon-btn theme-toggle" data-act="theme" role="switch" aria-checked="${isDark}" aria-label="${label}" title="${label}">${icon('sun', 20)}${icon('moon', 20)}</button>`;
}

// The language switch shows the other language's own name ("English" / "العربية"); its accessible name contains it.
function renderLangToggle(extra = '') {
  return `<button type="button" class="icon-btn lang-switch ${extra}" data-act="lang" aria-label="${tr('English — التحويل إلى الإنجليزية', 'العربية — التحويل إلى العربية')}" title="${tr('Switch to English', 'التحويل إلى العربية')}">
          <span lang="${tr('en', 'ar')}">${tr('English', 'العربية')}</span>
        </button>`;
}

// --- HEADER ---
// Fixed, translucent (backdrop blur; solid under prefers-reduced-transparency), hides while reading down and returns
// on the first scroll up (bindHeaderScroll). Desktop: numbered page links 01–06 + one Book pill. Phones and tablets:
// a full-height menu sheet (numbered pages, all seven procedures, booking as the last filled row).
function renderHeader() {
  const cur = activeKey();
  const link = ([id, ar, en], i, drawer) => {
    const on = cur === id;
    const n = drawer ? (id === 'home' ? '00' : String(i).padStart(2, '0')) : String(i + 1).padStart(2, '0');
    return `<a href="${id === 'home' ? pageHref() : P(id)}" data-nav data-section="${id}" class="${on ? 'active' : ''}" ${on ? 'aria-current="page"' : ''}><span class="nav-num" aria-hidden="true">${n}</span><span>${tr(ar, en)}</span></a>`;
  };
  const subLink = ([id, ar, en], cls) => {
    const on = cur === id;
    return `<a href="${P(id)}" data-nav data-section="${id}" class="${cls}${on ? ' active' : ''}" ${on ? 'aria-current="page"' : ''}><span>${tr(ar, en)}</span></a>`;
  };
  // A group (the professional journey): a native disclosure, so it opens without JavaScript and needs no hover.
  const navGroup = (r, i) => {
    const on = r.items.some(([id]) => id === cur);
    return `<details class="nav-group${on ? ' is-active' : ''}">
          <summary class="nav-group-btn"><span class="nav-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span>${L(NAV_GROUPS[r.group].label)}</span>${icon('chevron', 16)}</summary>
          <div class="nav-menu">${r.items.map(it => subLink(it, 'nav-sub')).join('')}</div>
        </details>`;
  };
  // Drawer: numbered pages; a group's pages follow their parent, indented and unnumbered.
  const drawerLinks = () => {
    let n = 0;
    return DRAWER_NAV.map(it => it[3] ? subLink(it, 'drawer-sub') : link(it, n++, true)).join('');
  };
  return `
  <header class="site-header" id="site-header">
    <div class="header-inner">
      <a href="${pageHref()}" data-nav data-section="home" class="wordmark">
        <span class="wordmark-text"><span class="wordmark-name">${L(D.identity.shortName)}</span>
        <span class="wordmark-sub">${tr('استشاري طب وجراحة العيون', 'Consultant Ophthalmologist')}</span><span class="sr-only"> — ${tr('الصفحة الرئيسية', 'home')}</span></span>
      </a>

      <nav class="header-nav" aria-label="${tr('التنقل الرئيسي', 'Main navigation')}">
        <div class="nav-links">${navRuns(NAV).map((r, i) => r.item ? link(r.item, i, false) : navGroup(r, i)).join('')}</div>
      </nav>

      <div class="header-actions">
        ${renderLangToggle()}
        ${renderThemeToggle('theme-toggle-btn')}
        <a ${bookAttrs()} class="btn btn-primary btn-sm btn-header-book" data-cta="book">
          <span class="btn-label">${tr('احجز موعداً', 'Book appointment')}</span>
        </a>
        <button type="button" class="icon-btn mobile-menu-btn" data-act="menu" aria-label="${tr('القائمة', 'Menu')}" aria-expanded="false" aria-controls="mobile-nav"><span class="burger" aria-hidden="true"><span></span><span></span></span></button>
      </div>
    </div>

    <nav class="mobile-nav" id="mobile-nav" aria-label="${tr('قائمة الموقع', 'Site menu')}">
      <div class="drawer-inner">
        <div class="drawer-head">
          <span class="drawer-title">${tr('المحتويات', 'Contents')}</span>
        </div>
        <div class="drawer-links">${drawerLinks()}</div>
        <div class="drawer-procs">
          <p class="drawer-label">${tr('الإجراءات السبعة', 'The seven procedures')}</p>
          <ul>${PROCEDURES.map((p, i) => `<li><a href="${pageHref(currentLang, p.slug)}" data-nav ${route.slug === p.slug ? 'aria-current="page"' : ''}><bdi dir="ltr" class="drawer-pl" aria-hidden="true">${plateCode(i)}</bdi><span>${L(p.name)}</span></a></li>`).join('')}</ul>
        </div>
        <a ${bookAttrs()} class="drawer-book" data-cta="book"><span>${tr('احجز موعد كشف أو استشارة', 'Book a consultation')}</span>${icon(bookIcon(), 18)}</a>
        <div class="drawer-foot">
          <a href="${D.clinic.mapUrl}" ${EXT} class="drawer-map">${icon('pin', 18)}<span>${tr('موقع المستشفى على خرائط جوجل', 'Hospital on Google Maps')}</span></a>
          <div class="drawer-row">
            <span>${tr('المظهر', 'Appearance')}</span>
            ${renderThemeToggle('theme-toggle-btn-mobile')}
          </div>
          <div class="drawer-row">
            <span>${tr('قنوات الدكتور', 'Channels')}</span>
            <span class="social-row">
              <a href="${D.social.instagram}" ${EXT} class="icon-btn" aria-label="Instagram">${glyph('instagram')}</a>
              <a href="${D.social.twitter}" ${EXT} class="icon-btn" aria-label="X (Twitter)">${glyph('x', 16)}</a>
              <a href="${D.social.youtube}" ${EXT} class="icon-btn" aria-label="YouTube">${glyph('youtube')}</a>
            </span>
          </div>
        </div>
      </div>
    </nav>
  </header>`;
}

// ============================================================
// HOMEPAGE — ten numbered chapters (Direction A, "The Monograph"):
// 01 the doctor · 02 pathways · 03 the procedure plates · 04 credentials · 05 vision education · 06 cataract 3D
// · 07 patient guides · 08 questions · 09 clinic & booking · footer.
// Detail lives on the dedicated pages; every chapter ends in a route to its page.
// Placement of every block: docs/implementation/premium-experience-reconstruction/HOMEPAGE_CONTENT_MATRIX.md
// ============================================================

// 01 — the doctor. The 295×225 portrait is shown at (never above) its own pixel size and composed with the L2
// anatomical plate, so the first screen is full without enlarging a soft photograph.
function renderHero() {
  const chief = role('magrabi-chief');
  const years = yearsOfExperience();
  return `
  <section class="hero" id="home" aria-labelledby="hero-title">
    <div class="container hero-grid">
      <figure class="hero-portrait">
        <div class="portrait-frame">
          <img src="${PORTRAIT.src}"${portraitSrcset() ? ` srcset="${portraitSrcset()}" sizes="${PORTRAIT.sizes}"` : ''} width="${PORTRAIT.width}" height="${PORTRAIT.height}" alt="${tr('صورة د. معن بن عبدالله البري', 'Portrait of Dr. Maan bin Abdullah Al Barry')}" loading="eager" fetchpriority="high" decoding="async">
        </div>
        <figcaption class="portrait-caption"><span class="portrait-name">${L(D.identity.shortName)}</span><span class="portrait-role hero-role-text">${short(chief)}</span></figcaption>
      </figure>
      <div class="hero-text">
        <p class="eyebrow hero-kicker"><span class="eyebrow-n" aria-hidden="true">01</span><span>${tr('استشاري طب وجراحة العيون', 'Consultant ophthalmologist')}</span><span class="eyebrow-sep" aria-hidden="true"></span><span>${tr('المدينة المنورة', 'Madinah')}</span></p>
        <h1 class="hero-title" id="hero-title">${L(D.identity.name)}</h1>
        <p class="hero-specialty-subtitle">${L(D.identity.title)}</p>
        <p class="hero-intro">${tr(
          `${chief.shortAr}، و${D.professional.academicRank.ar}، يمارس طب وجراحة العيون منذ <bdi>${D.professional.experienceSince}</bdi> ويستقبل مراجعيه في ${D.clinic.name.ar}.`,
          `${chief.shortEn} and ${D.professional.academicRank.en}. In ophthalmic practice since <bdi>${D.professional.experienceSince}</bdi>, he sees patients at ${D.clinic.name.en}.`)}</p>
        <div class="hero-cta">
          <a ${bookAttrs()} class="btn btn-primary btn-lg" id="hero-primary-cta" data-cta="book"><span class="btn-label">${tr('احجز موعد كشف أو استشارة', 'Book a consultation')}</span></a>
          ${quietLink(P('about'), tr('تعرّف على خبرته', 'Discover his expertise'), { id: 'hero-about-cta' })}
        </div>
      </div>

    </div>

    <div class="container">
      <ul class="hero-facts ledger" aria-label="${tr('حقائق مهنية', 'Professional facts')}">
        <li class="hero-fact">
          <strong class="hero-fact-value"><bdi>${D.professional.experienceSince}</bdi></strong>
          <span class="hero-fact-label">${tr('بداية الممارسة السريرية والجراحية', 'In clinical & surgical practice since')}</span>
          <span class="hero-fact-sub">${tr(`<bdi>${years}</bdi> عاماً من الخبرة`, `<bdi>${years}</bdi> years of experience`)}</span>
        </li>
        ${STAT ? `<li class="hero-fact">
          ${statValue(STAT, 'hero-fact-value')}
          <span class="hero-fact-label">${L(STAT.label)}</span>
          <span class="hero-fact-sub">${L(STAT.sub)}</span>
        </li>` : ''}
        <li class="hero-fact">
          <strong class="hero-fact-value"><bdi dir="ltr">FRCS</bdi></strong>
          <span class="hero-fact-label">${tr('زميل كلية الجراحين الملكية – بريطانيا', 'Royal College of Surgeons, UK')}</span>
          <span class="hero-fact-sub">${tr('والبورد السعودي في طب وجراحة العيون', 'and the Saudi Board in Ophthalmology')}</span>
        </li>
      </ul>
    </div>
  </section>`;
}

// 02 — patient pathways: navigational, not diagnostic.
function renderPathways() {
  const tiles = [
    [P('procedures'), tr('علاجات العين', 'Eye treatments'), tr('سبعة إجراءات بلغة واضحة: التشريح والخطوات والتعافي.', 'Seven procedures in plain language: anatomy, steps and recovery.')],
    [P('lens-lab'), tr('الرؤية والعدسات', 'Vision & lenses'), tr('قارن العدسات المزروعة، وتتبّع رحلة الضوء في العين.', 'Compare lens implants and follow light through the eye.')],
    [P('about'), tr('عن الطبيب', 'The doctor'), tr('المؤهلات والمناصب والمسيرة المهنية.', 'Qualifications, appointments and career.')],
    [P('clinic'), tr('الحجز والزيارة', 'Book a visit'), tr('ثلاث طرق للحجز، والمواعيد، والعنوان.', 'Three ways to book, clinic hours and the address.')]
  ];
  return `
  <section class="chapter pathways" id="pathways" aria-labelledby="pathways-title">
    <div class="container">
      ${chapterHead('02', tr('مسارات الزيارة', 'Patient pathways'), tr('من أين تبدأ؟', 'Where would you like to start?'), { id: 'pathways-title', cls: 'chap-head-compact' })}
      <ol class="path-tiles fade-in">
        ${tiles.map(([href, t, d], i) => `<li><a href="${href}" data-nav class="path-tile${i === 3 ? ' is-book' : ''}"><span class="pt-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span class="pt-t">${t}</span><span class="pt-d">${d}</span>${icon('arrow', 18)}</a></li>`).join('')}
      </ol>
    </div>
  </section>`;
}

// 03 — the seven procedures as numbered anatomical plates (PL.01–07). The whole plate is one link (its title), so
// every target is large; the summary stays visible at every width.
function plateCard(p, i, { cls = 'spec-card', sizes = '(min-width: 1024px) 30vw, 50vw', heading = 'h3', more = tr('اقرأ الدليل', 'Read the guide'), badge = false, pins = false } = {}) {
  const g = groupOf(p.group);
  const a = pins ? atlasOf(p.slug, 'L1')[0] : null;
  return `
        <article class="plate-card ${cls}" data-group="${p.group}" data-slug="${p.slug}">
          <div class="pc-fig">${cardIllus(p, { sizes, pins })}</div>
          <div class="pc-body">
            <p class="pc-code"><bdi dir="ltr" class="pc-pl">${plateCode(PROCEDURES.indexOf(p))}</bdi><span class="pc-group proc-card-group">${L(g)}</span></p>
            <${heading} class="proc-card-title"><a class="proc-card-link" href="${pageHref(currentLang, p.slug)}" data-nav>${L(p.name)}</a></${heading}>
            <p class="pc-sum proc-card-text">${L(p.summary)}</p>
            ${a ? pinKey(atlasLabels(a), 'pc-key') : ''}
            ${badge && p.simulator ? `<p class="proc-card-badge">${icon('cube', 16)}<span>${tr('مع تجربة ثلاثية الأبعاد', 'With a 3D walkthrough')}</span></p>` : ''}
            <p class="pc-more" aria-hidden="true">${more}${icon('arrow', 16)}</p>
          </div>
        </article>`;
}
// The homepage gallery: illustration + name only (Dr. Maan's request, 2026-11-23). Each item is one large link; the
// summaries stay on the procedure pages and in doctor-data.js. Every procedure now has an interactive 3D walkthrough,
// marked with a small badge rather than a label line.
function galleryItem(p, i) {
  return `
        <li class="pgal-item" data-slug="${p.slug}">
          <a class="pgal-link" href="${pageHref(currentLang, p.slug)}" data-nav>
            <span class="pgal-fig">${cardIllus(p, { cls: 'pgal-illus', sizes: '(min-width: 1024px) 380px, (min-width: 560px) 46vw, 92vw' })}</span>
            <span class="pgal-meta">
              <span class="pgal-n" aria-hidden="true"><bdi dir="ltr">${String(i + 1).padStart(2, '0')}</bdi></span>
              <span class="pgal-name">${L(p.name)}</span>
              <span class="pgal-3d" title="${tr('يتضمن شرحاً تفاعلياً ثلاثي الأبعاد', 'Includes an interactive 3D walkthrough')}">${icon('cube', 14)}<span>3D</span><span class="sr-only">${tr(' — يتضمن شرحاً تفاعلياً ثلاثي الأبعاد', ' — includes an interactive 3D walkthrough')}</span></span>
            </span>
          </a>
        </li>`;
}
function renderSpecialties() {
  return `
  <section class="chapter gallery" id="procedures" aria-labelledby="procedures-title">
    <div class="container">
      ${chapterHead('03', tr('الإجراءات والعلاجات', 'Procedures & treatments'), tr('ما الذي يعالجه د. معن؟', 'What Dr. Maan treats'), {
        id: 'procedures-title',
        aside: quietLink(P('procedures'), tr('مكتبة الإجراءات الكاملة', 'The full procedure library'))
      })}
      <ol class="pgal fade-in">${PROCEDURES.map(galleryItem).join('')}</ol>
      <p class="pgal-note">${icon('cube', 16)}<span>${tr('لكل إجراء شرح تفاعلي ثلاثي الأبعاد داخل صفحته.', 'Every procedure has an interactive 3D walkthrough on its page.')}</span> ${quietLink(P('surgical-education'), tr('استكشف العمليات تفاعلياً', 'Explore the procedures in 3D'))}</p>
    </div>
  </section>`;
}

// 04 — credentials summary (the full ledger with "why it matters" lives on /about/).
function renderExpertise() {
  const P_ = D.professional;
  return `
  <section class="chapter credentials" id="profile" aria-labelledby="profile-title">
    <div class="container">
      ${chapterHead('04', tr('المؤهلات والمناصب', 'Credentials'), tr('خبرة سريرية وأكاديمية منذ', 'Clinical and academic experience since') + ` <bdi>${P_.experienceSince}</bdi>`, {
        id: 'profile-title',
        lede: tr('يعمل ضمن وحدة الماء الأبيض ووحدة القرنية وتصحيح النظر. كل بند هنا منشور لدى مغربي الصحية أو جامعة طيبة، أو أكده د. معن شخصياً.', 'He works within the cataract unit and the cornea & refractive unit. Every item here is published by Magrabi Health or Taibah University, or confirmed by Dr. Maan himself.'),
        aside: quietLink(P('about'), tr('السيرة المهنية الكاملة', 'Full professional profile'))
      })}
      <div class="cred-grid fade-in" id="qualifications">
        <div class="ledger-block">
          <h3 class="ledger-title">${tr('المؤهلات والصفة الأكاديمية', 'Qualifications & academic rank')}</h3>
          <ul class="cred-list">
            ${P_.qualifications.map(q => `<li class="cred"><span class="cred-key"><bdi dir="ltr">${q.short}</bdi></span><span class="cred-val">${L(q)}</span></li>`).join('')}
            <li class="cred"><span class="cred-key">${tr('أكاديمي', 'Academic')}</span><span class="cred-val">${L(P_.academicRank)}</span></li>
            <li class="cred cred-quiet"><span class="cred-key">${tr('عضوية', 'Member')}</span><span class="cred-val">${P_.memberships.map(m => L(m)).join(tr('، ', ', '))}</span></li>
          </ul>
        </div>
        <div class="ledger-block">
          <h3 class="ledger-title">${tr('القيادة والمناصب', 'Leadership & appointments')}</h3>
          ${appointmentsTimeline(P_.roles, { title: short })}
        </div>
      </div>
      ${renderJourneyTeasers()}
    </div>
  </section>`;
}

// 04 (continued) — the professional journey (owner feedback 2026-12-06: one editorial system, not three thin columns).
// Gallery: the featured photograph, a two-photo mosaic and its full caption. Research: one featured verified publication
// (journal, year, field) and the next newest verified records, never truncated. Videos: the featured video with a
// home-visible preview, supporting videos (a typographic plate where the preview shows surgery and has no home-page consent
// record: src/professional/videos.js), the library and the channel. Every video keeps its visible surgical-footage label.
// No iframe; every image is lazy with its size reserved. A section that is not published leaves its part out.
const PLAY_DISC = '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="31" class="pd-bg"/><path d="M26 21.5v21l17-10.5z" class="pd-fg"/></svg>';
const YT_NOTE = () => `<span class="sr-only">${tr(' — فيديو جراحي على يوتيوب، يفتح في نافذة جديدة', ' — surgical video on YouTube, opens in a new tab')}</span>`;
const videoNo = v => `V.${v.id.slice(1)}`;
function renderJourneyTeasers() {
  const head = (id, title, key, all) => `<div class="jr-head pb-head"><h3 class="ledger-title" id="${id}">${title}</h3><a href="${P(key)}" data-nav class="jr-all"><span>${all}</span>${icon('arrow', 14)}</a></div>`;
  let gal = '';
  const row = [];
  if (sectionPage('gallery')) {
    const all = publishedPhotos();
    const [f, ...mosaic] = GALLERY_HIGHLIGHTS.map(id => all.find(p => p.id === id)).filter(Boolean);
    const img = (p, sizes) => `<img src="${p.thumb}" srcset="${p.srcset}" sizes="${sizes}" width="${p.width}" height="${p.height}" alt="${esc(L(p.alt))}" loading="lazy" decoding="async">`;
    if (f) {
      const meta = [f.event ? L(f.event) : '', f.location ? L(f.location) : '', f.year ? String(f.year) : ''].filter(Boolean).map(esc).join(' · ');
      gal = `
        <section class="jr jr-gallery pb-gal" aria-labelledby="jr-gallery-title">
          ${head('jr-gallery-title', tr('معرض الصور', 'Photo Gallery'), 'gallery', tr(`استكشف المعرض (${all.length})`, `Explore the gallery (${all.length})`))}
          <a href="${P('gallery')}#${f.id}" data-nav class="jr-photo pb-gal-feat">${img(f, '(min-width: 1100px) 640px, (min-width: 700px) 62vw, 92vw')}</a>
          <ul class="jr-photos pb-gal-mosaic">${mosaic.map(p => `<li><a href="${P('gallery')}#${p.id}" data-nav class="jr-photo">${img(p, '(min-width: 1100px) 320px, (min-width: 700px) 30vw, 46vw')}</a></li>`).join('')}</ul>
          <div class="pb-gal-cap">
            <p class="pb-label">${tr('صورة مختارة', 'Featured photograph')}</p>
            <p class="pb-gal-title">${esc(L(f.title))}</p>
            <p class="pb-gal-text">${esc(L(f.caption))}</p>
            ${meta ? `<p class="pb-meta">${meta}</p>` : ''}
          </div>
        </section>`;
    }
  }
  if (sectionPage('research')) {
    const feat = featuredResearch();
    const rest = researchNewestFirst(verifiedResearch()).filter(r => !feat || r.id !== feat.id).slice(0, 3);
    const cat = r => { const c = researchCategory(r.category); return c ? L(c) : ''; };
    row.push(`
        <section class="jr jr-research pb-res" aria-labelledby="jr-research-title">
          ${head('jr-research-title', tr('الأبحاث المنشورة', 'Published research'), 'research', tr(`كل الأبحاث (${RESEARCH.length})`, `All research (${RESEARCH.length})`))}
          ${feat ? `<article class="pb-res-feat" aria-labelledby="pb-res-feat-title">
            <p class="pb-label">${tr('بحث مختار', 'Featured publication')}</p>
            <p class="pb-res-meta"><span class="jr-year pb-year"><bdi>${feat.verified.year}</bdi></span><span class="pb-journal" lang="en" dir="ltr">${esc(feat.verified.journal)}</span><span class="pb-tag">${cat(feat)}</span>${isLeadAuthor(feat) ? `<span class="pb-tag">${tr('د. معن المؤلف الأول', 'Dr. Maan, first author')}</span>` : ''}</p>
            <h4 class="pb-res-title" id="pb-res-feat-title"><a href="${P('research')}#${feat.id}" data-nav lang="en" dir="ltr">${esc(feat.verified.title)}</a></h4>
            <p class="pb-res-topic">${esc(L(feat.topic))}</p>
          </article>` : ''}
          <ol class="jr-list pb-res-list">${rest.map(r => `<li><span class="jr-year pb-year"><bdi>${r.verified.year}</bdi></span><a href="${P('research')}#${r.id}" data-nav class="jr-text pb-res-link"><span class="pb-res-name">${esc(L(r.topic))}</span><span class="pb-res-src" lang="en" dir="ltr">${esc(r.verified.journal)}</span></a></li>`).join('')}</ol>
          <dl class="pb-res-stats">
            <div><dt>${tr('موضوعاً بحثياً بين', 'research topics,')} <bdi>${researchYears().at(-1)}</bdi>${tr(' و', '–')}<bdi>${researchYears()[0]}</bdi></dt><dd><bdi>${RESEARCH.length}</bdi></dd></div>
            <div><dt>${tr('بسجل نشر موثّق في PubMed أو Crossref', 'with a verified record in PubMed or Crossref')}</dt><dd><bdi>${verifiedResearch().length}</bdi></dd></div>
          </dl>
        </section>`);
  }
  if (sectionPage('videos')) {
    const { featured: fv, supporting } = homeVideos(2);
    const media = (v, cls = '') => `${v.homeVisible ? `<img src="${v.thumb}" width="480" height="270" alt="${tr('لقطة من الفيديو', 'Still from the video')}" loading="lazy" decoding="async">` : `<span class="pb-plate"><bdi dir="ltr">${videoNo(v)}</bdi></span>`}<span class="pb-play ${cls}">${PLAY_DISC}</span>`;
    if (fv) row.push(`
        <section class="jr jr-videos pb-vid" aria-labelledby="jr-videos-title">
          ${head('jr-videos-title', tr('من مكتبة الفيديوهات', 'From the video library'), 'videos', tr(`مكتبة الفيديوهات (${publishedVideos().length})`, `Video library (${publishedVideos().length})`))}
          <a href="${fv.url}" ${EXT} class="jr-video pb-vid-feat" data-video="${fv.id}">
            <span class="pb-vid-media">${media(fv)}</span>
            <span class="pb-vid-k"><bdi dir="ltr">${videoNo(fv)}</bdi><span aria-hidden="true"> · </span>${tr('يحتوي على لقطات جراحية', 'Contains surgical footage')}</span>
            <span class="jr-text pb-vid-title">${esc(L(fv.title))}</span>
            <span class="pb-vid-text">${esc(L(fv.summary))}</span>
            <span class="pb-yt">${glyph('youtube', 16)}<span>${tr('مشاهدة على يوتيوب', 'Watch on YouTube')}</span>${icon('external', 14)}</span>${YT_NOTE()}
          </a>
          <ul class="jr-list pb-vid-list">${supporting.map(v => `<li><a href="${v.url}" ${EXT} class="jr-video pb-vid-row" data-video="${v.id}"><span class="pb-vid-thumb">${media(v, 'is-sm')}</span><span class="pb-vid-row-body"><span class="pb-vid-k"><bdi dir="ltr">${videoNo(v)}</bdi><span aria-hidden="true"> · </span>${tr('يحتوي على لقطات جراحية', 'Contains surgical footage')}</span><span class="jr-text pb-vid-name">${esc(L(v.title))}</span></span>${YT_NOTE()}</a></li>`).join('')}</ul>
          <p class="pb-vid-channel"><a href="${YOUTUBE_CHANNEL}" ${EXT} class="link-quiet">${glyph('youtube', 16)}<span>${tr('قناة د. معن على يوتيوب', 'Dr. Maan’s YouTube channel')}</span>${icon('external', 14)}<span class="sr-only">${tr(' (يفتح في نافذة جديدة)', ' (opens in a new tab)')}</span></a></p>
        </section>`);
  }
  if (!gal && !row.length) return '';
  return `
      <div class="journey pb fade-in" role="group" aria-labelledby="pb-title">
        <p class="pb-kicker" id="pb-title">${tr('المسيرة العلمية والمهنية', 'Scientific and professional journey')}</p>
        ${gal}
        ${row.length ? `<div class="pb-row${row.length === 1 ? ' is-single' : ''}">${row.join('')}</div>` : ''}
      </div>`;
}

// 05 + 06 — vision education and the cataract 3D preview share the homepage's one "night" chapter (full bleed, the
// dark render's own ground). No module loads here: the previews are drawings and the 3D chapter is a poster image.
// Lens Lab preview: which distances each lens type covers (from LENS_SUMMARY), not decoration.
const LENS_LAB_ART = () => {
  const zones = [tr('بعيد', 'Far'), tr('متوسط', 'Intermediate'), tr('قريب', 'Near')];
  const x0 = 116, zw = (480 - x0) / 3;
  const bars = LENS_SUMMARY.filter(l => l.reach > 0).map(l => ({ code: l.code, w: zw * l.reach }));
  return `
  <svg class="disc-art lab-art" viewBox="0 0 480 214" role="img" aria-label="${tr('رسم: العدسة الأحادية للبعيد، والأحادية المطورة للبعيد والمتوسط، وممتدة المدى حتى نحو ٥٠ سم، والثلاثية من البعيد إلى القريب', 'Diagram: a standard monofocal covers far, an enhanced monofocal far and intermediate, EDOF to about 50 cm, and a trifocal far to near')}" focusable="false" direction="ltr" style="direction:ltr">
    <g class="da-grid">${[1, 2].map(k => `<path d="M${x0 + zw * k} 8V206"/>`).join('')}<path d="M${x0} 8V206"/></g>
    <g class="da-icons" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
      <g transform="translate(${x0 + zw / 2 - 80} -22)"><path d="M50 70 80 34l30 36M62 70v20h36V70"/><path d="M44 100h72"/></g>
      <g transform="translate(${x0 + zw * 1.5 - 240} -24)"><rect x="205" y="38" width="70" height="44" rx="4"/><path d="M228 94h24M240 82v12"/></g>
      <g transform="translate(${x0 + zw * 2.5 - 400} -20)"><path d="M366 42h34v52h-34z"/><path d="M400 42h34v52h-34z"/></g>
    </g>
    <g class="da-labels">${zones.map((z, k) => `<text x="${(x0 + zw * k + zw / 2).toFixed(1)}" y="104" text-anchor="middle">${z}</text>`).join('')}</g>
    <g class="da-bands">${bars.map((b, i) => `<text class="da-code" x="${x0 - 12}" y="${132 + i * 21}" text-anchor="end">${b.code}</text><rect x="${x0 + 6}" y="${124 + i * 21}" width="${(b.w - 12).toFixed(1)}" height="9" rx="4.5"/>`).join('')}</g>
  </svg>`;
};
// Light Journey preview: the light path through the eye, labelled (cornea → lens → retina), drawn in the same
// atlas language as the module (2026-11-24): globe wall with retina and macula, cornea, iris, lens, optic nerve, a
// cone of light bent most at the cornea and finely by the lens to a focus on the macula. Light enters from the
// reading start (left in English, right in Arabic); photon pulses move only without a reduced-motion preference.
const LIGHT_ART = (where = 'card') => {
  const ar = currentLang === 'ar';
  const gid = `la-mac-${where}`; // one drawing per place on a page, so the gradient id stays unique and stable
  const mx = (x) => (ar ? 360 - x : x);
  const O = [16, 78], F = [296, 108];
  const rays = [-2, -1, 0, 1, 2].map((i) => {
    const h = i * 5.5;
    const c = [140.5 + Math.abs(h) * 0.02, 105 + h], l1 = [168, 105 + h * 0.72], l2 = [191, 105 + h * 0.56];
    return [O, c, l1, l2, F];
  });
  const pd = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
  const beam = `${pd([...rays[0], ...rays[4].slice().reverse()])}Z`;
  return `
  <svg class="disc-art light-art" viewBox="0 0 360 210" role="img" aria-label="${tr('رسم: يمر الضوء عبر القرنية والعدسة ويتجمع على الشبكية', 'Diagram: light passes through the cornea and the lens and focuses on the retina')}" focusable="false" direction="ltr" style="direction:ltr">
    <defs><radialGradient id="${gid}"><stop offset="0" class="la-mac-a"/><stop offset="1" class="la-mac-b"/></radialGradient></defs>
    <g${ar ? ' transform="matrix(-1 0 0 1 360 0)"' : ''}>
      <path class="la-nerve" d="M296 116C318 118 338 124 356 130L356 152C338 146 318 140 292 136Z"/>
      <circle class="la-gel" cx="226" cy="105" r="72"/>
      <path class="la-sclera" d="M162 61A78 78 0 1 1 162 149"/>
      <path class="la-retina" d="M254 38A72 72 0 0 1 297 103M296 117A72 72 0 0 1 254 172"/>
      <ellipse class="la-mac" cx="296" cy="106" rx="7" ry="20" fill="url(#${gid})"/>
      <path class="la-lens" d="M180 73A12 32 0 0 0 180 137A15 32 0 0 0 180 73Z"/>
      <path class="la-iris" d="M165 66V95M165 115V144"/>
      <path class="la-cornea" d="M158 64A55 55 0 0 0 158 146L163 146A50 50 0 0 1 163 64Z"/>
      <path class="la-beam" d="${beam}"/>
      <g class="la-rays">${rays.map((r) => `<path d="${pd(r)}"/>`).join('')}</g>
      <g class="la-flow">${rays.map((r, i) => `<path style="animation-delay:-${(i * 0.37).toFixed(2)}s" d="${pd(r)}"/>`).join('')}</g>
      <circle class="la-src" cx="${O[0]}" cy="${O[1]}" r="3.5"/>
      <circle class="la-focus" cx="${F[0]}" cy="${F[1]}" r="4"/>
    </g>
    <g class="la-labels">
      <path d="M${mx(150)} 66V44M${mx(184)} 140V158M${mx(290)} 42V30"/>
      <text x="${mx(150)}" y="38" text-anchor="middle">${tr('القرنية', 'Cornea')}</text>
      <text x="${mx(184)}" y="174" text-anchor="middle">${tr('العدسة', 'Lens')}</text>
      <text x="${mx(290)}" y="24" text-anchor="middle">${tr('الشبكية', 'Retina')}</text>
    </g>
  </svg>`;
};
/** Poster of the 3D walkthrough: the dark cataract render (a real image with a text alternative), never the engine. */
function c3dPoster({ caption = true } = {}) {
  const p = procedureBySlug('cataract-surgery');
  return `
        <figure class="c3d-poster">
          ${illustration(p, { night: true, cls: 'c3d-poster-illus', sizes: '(min-width: 1024px) 720px, 100vw', alt: tr(`ملصق الشرح ثلاثي الأبعاد: ${p.alt.ar}`, `Poster for the 3D walkthrough: ${p.alt.en}`) })}
          ${caption ? `<figcaption class="fig-cap"><span class="fig-n"><bdi dir="ltr">3D</bdi></span><span>${tr('محتوى تعليمي توضيحي قيد المراجعة الطبية من الطبيب.', 'Illustrative education, pending physician review.')}</span></figcaption>` : ''}
        </figure>`;
}
function renderDiscovery() {
  return `
      <div class="explore-part explore-discover" id="discover" aria-labelledby="discover-title" role="region">
        ${chapterHead('05', tr('اكتشف رؤيتك', 'Vision education'), tr('افهم كيف ترى، وما الذي يغيّره كل خيار', 'Understand how you see, and what each option changes'), {
          id: 'discover-title', cls: 'chap-head-stack',
          lede: tr('أداتان تثقيفيتان لمن يستعد لموعده، ولكل من يحب أن يفهم العين.', 'Two educational tools for anyone preparing for a visit, and for anyone curious about the eye.')
        })}
        <div class="discover-list fade-in">
          ${toolPreview({
            cls: 'disc-lab', art: LENS_LAB_ART(), kicker: tr('مختبر الرؤية والعدسات', 'Vision & Lens Lab'),
            title: tr('قارن العدسات كما تعيش يومك', 'Compare lenses the way you live your day'),
            text: tr('ماذا تقدم كل عدسة مزروعة للرؤية البعيدة والمتوسطة والقريبة، وللأضواء ليلاً؟ مع محاكي رؤية تقريبي.', 'What does each lens implant give at far, intermediate and near distances, and to lights at night? With an approximate vision simulator.'),
            link: quietLink(P('lens-lab'), tr('افتح مختبر العدسات', 'Open the Lens Lab'))
          })}
          ${toolPreview({
            cls: 'disc-light', art: LIGHT_ART(), kicker: tr('رحلة الضوء', 'The light journey'),
            title: tr('كيف تتحول الأشعة إلى صورة؟', 'How does light become an image?'),
            text: tr('تتبّع الضوء عبر القرنية والعدسة حتى الشبكية، واعرف أين يحدث كل إجراء.', 'Follow light through the cornea and lens to the retina, and see where each procedure takes place.'),
            link: quietLink(P('how-vision-works'), tr('ابدأ رحلة الضوء', 'Start the light journey'))
          })}
        </div>
      </div>`;
}
function renderSurgeryPreview() {
  return `
      <div class="explore-part explore-surgery" id="surgery-3d" aria-labelledby="surgery-3d-title" role="region">
        ${chapterHead('06', tr('التثقيف الجراحي', 'Surgical education'), tr('عملية الماء الأبيض بالأبعاد الثلاثة', 'Cataract surgery in 3D'), {
          id: 'surgery-3d-title', cls: 'chap-head-stack',
          lede: tr('نموذج تفاعلي للعين يشرح مراحل إزالة الساد وزراعة العدسة، لتفهم ما يحدث قبل موعدك.', 'An interactive model of the eye that walks through cataract removal and lens implantation, so you understand what happens before your visit.')
        })}
        <div class="surgery-body fade-in">
          ${c3dPoster()}
          <div class="surgery-text">
            <ol class="stage-list">${SURGERY_STAGES[currentLang].map(([t], i) => `<li><span class="stage-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${t}</li>`).join('')}</ol>
            <div class="c3d-actions">
              <a href="${P('surgical-education')}" data-nav class="btn btn-light">${icon('play', 20)}<span class="btn-label">${tr('شاهد التجربة ثلاثية الأبعاد', 'Open the 3D walkthrough')}</span></a>
              ${quietLink(pageHref(currentLang, 'cataract-surgery'), tr('دليل جراحة الماء الأبيض', 'Cataract surgery guide'))}
            </div>
          </div>
        </div>
      </div>`;
}
function renderExplore() {
  return `
  <section class="chapter chapter-night explore" aria-label="${tr('اكتشف وتعلّم', 'Explore and learn')}">
    <div class="container explore-grid">
      ${renderDiscovery()}
      ${renderSurgeryPreview()}
    </div>
  </section>`;
}

// 07 + 08 — three curated guides and the general FAQ (mirrored in the FAQPage JSON-LD; procedure-specific questions
// live on their procedure pages).
function renderFaqList(prefix = 'faq') {
  return faqList(FAQ.map(f => ({ q: L(f.q), a: L(f.a) })), prefix);
}
function renderEducationPreview() {
  const items = FEATURED_GUIDES.map(guideBy);
  return `
  <div class="container duo">
    <section class="chapter-part" id="education" aria-labelledby="education-title">
      ${chapterHead('07', tr('التثقيف الصحي', 'Patient guides'), tr('ما يفيد معرفته قبل موعدك', 'Worth knowing before your visit'), {
        id: 'education-title', cls: 'chap-head-stack',
        lede: tr('أدلة قصيرة بلغة واضحة. محتوى توعوي عام لا يغني عن الفحص.', 'Short guides in plain language. General education that does not replace an examination.')
      })}
      <div class="guide-list fade-in">
        ${items.map((g, i) => `
        <article class="guide-row">
          <span class="guide-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
          <div>
            <h3><a href="${P('education')}#${g.id}" data-nav>${L(g.title)}</a></h3>
            <p>${L(g.summary)}</p>
          </div>
        </article>`).join('')}
        <div class="guide-foot">
          ${quietLink(P('education'), tr('مكتبة التثقيف واستبيان الزيارة', 'Education library & visit questionnaire'))}
          <a href="${P('education')}#red-flags" data-nav class="link-quiet link-alert">${icon('alert', 18)}<span>${tr('طوارئ العين: متى تتوجه فوراً؟', 'Eye emergency: when to go now')}</span></a>
        </div>
      </div>
    </section>
    <section class="chapter-part" id="faq" aria-labelledby="faq-title">
      ${chapterHead('08', tr('أسئلة عامة', 'Questions'), tr('أسئلة يطرحها المرضى كثيراً', 'Questions patients often ask'), {
        id: 'faq-title', cls: 'chap-head-stack',
        lede: tr('عن د. معن والعيادة والحجز. أسئلة كل إجراء في صفحته.', 'About Dr. Maan, the clinic and booking. Each procedure answers its own questions on its page.')
      })}
      <div class="fade-in">${renderFaqList('faq')}</div>
    </section>
  </div>`;
}

// 09 — clinic & booking: verified methods only (the /clinic/ page adds the map, visit pathway and assessments).
function bookingWays() {
  return `
        <ol class="booking-ways fade-in">
          <li class="way way-featured">
            <span class="way-num" aria-hidden="true">01</span>
            <div class="way-body">
              <h3>${tr('الحجز الإلكتروني', 'Book online')}</h3>
              <p>${tr('عبر البوابة الرسمية لمستشفيات مغربي — اختر د. معن البري وموعداً مناسباً.', 'Through Magrabi’s official booking portal — choose Dr. Maan Al Barry and a suitable time.')}</p>
              <a href="${C.bookingUrl}" ${EXT} class="btn btn-primary" id="clinic-booking-cta" data-cta="book">
                <span class="btn-label">${tr('الحجز عبر بوابة مغربي', 'Book on the Magrabi portal')}</span>${icon('external', 18)}
              </a>${__FLAG_BOOKING__ ? `
              <a ${bookAttrs()} class="btn btn-quiet" id="clinic-direct-cta" data-cta="book"><span class="btn-label">${tr('الحجز الخاص مع د. معن', 'Private booking with Dr. Maan')}</span>${icon('arrow', 18)}</a>` : ''}
            </div>
          </li>
          <li class="way">
            <span class="way-num" aria-hidden="true">02</span>
            <div class="way-body">
              <h3>${tr('عيادة د. معن مباشرة — اتصال أو واتساب', 'Dr. Maan’s clinic — call or WhatsApp')}</h3>
              <p class="way-number"><bdi dir="ltr">${C.clinicDirect.display}</bdi></p>
              <div class="way-actions">
                <a href="tel:${C.clinicDirect.tel}" class="btn btn-quiet" data-cta="call">${icon('phone', 18)}<span>${tr('اتصال', 'Call')}</span></a>
                <a href="${getWhatsAppUrl()}" ${EXT} class="btn btn-whatsapp" data-cta="whatsapp">${glyph('whatsapp')}<span>${tr('واتساب', 'WhatsApp')}</span></a>
              </div>
            </div>
          </li>
          <li class="way">
            <span class="way-num" aria-hidden="true">03</span>
            <div class="way-body">
              <h3>${tr('مركز اتصال مغربي الصحية', 'Magrabi Health contact center')}</h3>
              <p class="contact-numbers">
                <a href="tel:${C.callCenter.tel}" class="contact-number" data-cta="call">${icon('phone', 16)}<bdi dir="ltr">${C.callCenter.display}</bdi></a>
                <a href="tel:${C.callCenterShort.tel}" class="contact-number" data-cta="call">${icon('phone', 16)}<bdi dir="ltr">${C.callCenterShort.display}</bdi></a>
              </p>
            </div>
          </li>
        </ol>`;
}
function visitFacts({ map = false } = {}) {
  return `
        <div class="visit fade-in">
          <div class="visit-row">
            <p class="visit-label">${icon('clock', 18)}<span>${tr('مواعيد العيادة', 'Clinic hours')}</span></p>
            <p class="visit-strong visit-hours-text">${L(D.clinic.workingHours)}</p>
            <p class="visit-small">${tr('يُرجى تأكيد الموعد عبر الحجز، فقد يتغير الجدول.', 'Please confirm through booking, as the schedule can change.')}</p>
          </div>
          <div class="visit-row">
            <p class="visit-label">${icon('pin', 18)}<span>${tr('المستشفى والعنوان', 'Hospital & address')}</span></p>
            <p class="visit-strong">${L(D.clinic.name)}</p>
            <p class="visit-small">${L(D.clinic.address)}</p>
            <a href="${D.clinic.mapUrl}" ${EXT} class="link-quiet"><span>${tr('الاتجاهات عبر خرائط جوجل', 'Directions in Google Maps')}</span>${icon('external', 16)}</a>
          </div>
          ${map ? `<div class="clinic-map">
            <iframe src="https://maps.google.com/maps?q=${D.clinic.mapEmbedQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed" title="${tr('خريطة موقع مستشفى مغربي المدينة المنورة', 'Map of Magrabi Eye Hospital, Madinah')}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
          </div>` : ''}
          <p class="accreditation">${icon('shield', 18)}<span>${tr(
            `${D.clinic.name.ar} معتمد من الهيئة المشتركة الدولية (JCI) والمركز السعودي لاعتماد المنشآت الصحية (CBAHI)، بحسب ما تنشره مغربي الصحية.`,
            `${D.clinic.name.en} is accredited by Joint Commission International (JCI) and CBAHI, as published by Magrabi Health.`)}</span></p>
        </div>`;
}
function renderClinicHome() {
  return `
  <section class="chapter chapter-band clinic-home" id="clinic" aria-labelledby="clinic-title">
    <div class="container">
      ${chapterHead('09', tr('العيادة والحجز', 'Clinic & booking'), tr('موعدك مع د. معن البري', 'Your appointment with Dr. Maan'), {
        id: 'clinic-title',
        lede: tr('ثلاث طرق للحجز، ومواعيد ثابتة، وعنوان واحد.', 'Three ways to book, regular hours, one address.'),
        aside: quietLink(P('clinic'), tr('خطوات الزيارة والفحوصات والخريطة', 'Your visit, assessments and map'))
      })}
      <div class="clinic-grid">
        ${bookingWays()}
        <div class="clinic-side">${visitFacts()}</div>
      </div>
      ${renderTestimonials()}
    </div>
  </section>`;
}

// PATIENT TESTIMONIALS (publication-gated) — renders nothing unless a testimonial has a source
// URL, documented reuse permission, attribution and approved text (isPublishableTestimonial).
function renderTestimonials() {
  const items = publishableTestimonials();
  if (!items.length) return '';
  return `
      <div class="testimonials fade-in" id="testimonials">
        <p class="kicker"><span>${tr('آراء المرضى', 'Patient testimonials')}</span></p>
        <div class="reviews-grid">
          ${items.map(t => `
          <figure class="review-card">
            <blockquote class="review-text">${t.approvedText[currentLang] || t.approvedText.ar || t.approvedText.en}</blockquote>
            <figcaption class="review-author">
              <strong>${t.attribution}</strong>
              <a href="${t.source.url}" ${EXT}>${tr('المصدر', 'Source')}</a>
            </figcaption>
          </figure>`).join('')}
        </div>
      </div>`;
}

function renderHome() {
  return `
      ${renderHero()}
      ${renderPathways()}
      ${renderSpecialties()}
      ${renderExpertise()}
      ${renderExplore()}
      ${renderEducationPreview()}
      ${renderClinicHome()}`;
}

// ============================================================
// /about/ — the physician profile
// ============================================================
const TL_KIND = {
  employment: { ar: 'العمل', en: 'Clinical post' }, qualification: { ar: 'مؤهل', en: 'Qualification' },
  innovation: { ar: 'إدخال تقنية أو إجراء', en: 'Introduction' }, clinical: { ar: 'خبرة سريرية', en: 'Clinical experience' },
  research: { ar: 'بحث وعلاج', en: 'Research & treatment' }, devices: { ar: 'تقنية تشخيصية', en: 'Diagnostics' }
};
const INNOV_GROUPS = [
  { cats: ['innovation'], title: { ar: 'إجراءات وتقنيات أدخلها وأجراها', en: 'Procedures and techniques he introduced' } },
  { cats: ['clinical', 'research', 'experience'], title: { ar: 'خبرة سريرية وبحثية', en: 'Clinical and research experience' } }
];
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function innovItem(a) {
  const pubs = verifiedPublications().filter(pb => (a.publicationIds || []).includes(pb.id));
  const link = a.link ? ` <a href="${pageHref(currentLang, a.link)}" data-nav class="text-link innov-more">${L(procedureBySlug(a.link).name)}</a>` : '';
  return `<li class="innov">${a.year ? `<span class="innov-year"><bdi>${a.year}</bdi></span>` : '<span class="innov-year" aria-hidden="true">—</span>'}<div><p>${L(a.public)}${link}</p>${pubs.map(pb => `<p class="innov-pub">${icon('book', 14)}<a href="${pb.pubmed}" ${EXT} class="text-link" lang="en" dir="ltr">${esc(pb.title)} (${pb.year})</a></p>`).join('')}</div></li>`;
}
function deviceCard(d) {
  const a = achievementById(d.achievementId);
  const photo = d.image ? `<figure class="dev-photo"><img src="${d.image.src}" width="${d.image.width}" height="${d.image.height}" alt="${L(d.image.alt)}" loading="lazy" decoding="async"><figcaption>${esc(d.image.credit)}</figcaption></figure>` : '';
  return `
          <article class="dev-card${d.image ? ' has-photo' : ''}" id="device-${d.id}">
            ${photo}
            <div class="dev-body">
              <p class="dev-maker" lang="en" dir="ltr">${esc(d.maker)}</p>
              <h3 class="dev-name" lang="en" dir="ltr">${esc(d.name)}</h3>
              <p class="dev-kind">${L(d.kind)}</p>
              <p>${L(d.what)}</p>
              <ul class="bullets">${d.uses.map(u => `<li>${L(u)}</li>`).join('')}</ul>
              ${a ? `<p class="dev-intro">${icon('sparkle', 16)}<span>${L(a.public)}</span></p>` : ''}
              <p class="dev-src"><a href="${d.url}" ${EXT} class="text-link">${tr('صفحة الجهاز لدى الشركة المصنّعة', 'Manufacturer’s product page')}${icon('external', 14)}</a></p>
            </div>
          </article>`;
}
function renderAboutPage() {
  const P_ = D.professional;
  const chief = role('magrabi-chief');
  const groups = [
    { title: tr('المؤهلات', 'Qualifications'), rows: P_.qualifications.map(q => [q.short, L(q), false, q.id, q.source]) },
    { title: tr('الصفة الأكاديمية', 'Academic'), rows: [[tr('حالياً', 'Rank'), L(P_.academicRank), false, 'rank', P_.academicRank.source], [tr('سابقاً', 'Former'), short(role('taibah-chair')), false, 'taibah-chair', role('taibah-chair').source]] },
    { title: tr('القيادة', 'Leadership'), rows: [[tr('حالياً', 'Current'), short(chief), true, 'magrabi-chief', chief.source], [tr('سابقاً', 'Former'), short(role('sscc-president')), false, 'sscc-president', role('sscc-president').source]] },
    { title: tr('العضويات', 'Memberships'), rows: P_.memberships.map(m => [tr('عضو', 'Member'), L(m), false, null, m.source]) }
  ];
  const aside = `
        <figure class="about-portrait">
          <img src="images/dr-maan-redsea.jpg" width="682" height="1024" alt="${tr('د. معن البري في مؤتمر طب العيون السعودي 2024 – البحر الأحمر', 'Dr. Maan Al Barry at Saudi Ophthalmology 2024 – The Red Sea')}" loading="eager" fetchpriority="high" decoding="async">
          <figcaption class="fig-cap"><span class="fig-n"><bdi>2024</bdi></span><span>${tr('في مؤتمر طب العيون السعودي 2024 – البحر الأحمر', 'At Saudi Ophthalmology 2024 – The Red Sea')}</span></figcaption>
        </figure>`;
  const facts = `
          <ul class="about-facts ledger" aria-label="${tr('حقائق مهنية', 'Professional facts')}">
            <li><strong><bdi>${P_.experienceSince}</bdi></strong><span>${tr('بداية الممارسة السريرية والجراحية', 'Start of clinical and surgical practice')}</span></li>
            ${STAT ? `<li>${statValue(STAT)}<span>${L(STAT.label)}</span><small>${L(STAT.sub)}</small></li>` : ''}
            <li><strong><bdi dir="ltr">FRCS</bdi></strong><span>${tr('زمالة كلية الجراحين الملكية – بريطانيا', 'Fellowship of the Royal College of Surgeons, UK')}</span></li>
          </ul>`;
  return `
    ${pageHero({
      kicker: tr('عن الطبيب', 'About the doctor'),
      title: L(D.identity.name),
      lede: tr(
        `${D.identity.name.ar}، ${D.identity.title.ar}، في ${D.clinic.name.ar}، بخبرة سريرية وأكاديمية وجراحية ممتدة منذ عام <bdi>${P_.experienceSince}</bdi>.`,
        `${D.identity.name.en} is a ${D.identity.title.en} at ${D.clinic.name.en}, with clinical, academic and surgical experience since <bdi>${P_.experienceSince}</bdi>.`),
      after: facts, aside, cls: 'about-hero'
    })}
    <section class="section about-bio" aria-labelledby="bio-title">
      <div class="container about-bio-grid">
        <h2 id="bio-title" class="side-title"><span class="side-n" aria-hidden="true">01</span><span>${tr('نبذة', 'Profile')}</span></h2>
        <div class="prose">
          <p class="bio-lede">${tr(
            `يعمل د. معن البري ضمن وحدة جراحة الماء الأبيض ووحدة جراحة القرنية وتصحيح النظر، ويساعد المرضى في تقييم الحالات التي تتطلب دقة في فحص عدسة العين، وتشخيص القرنية المخروطية، وتحديد خيارات تصحيح الإبصار بالليزر أو زراعة العدسات.`,
            `He works within the cataract unit and the cornea & refractive surgery unit, helping patients whose care depends on careful assessment of the lens and cornea — from keratoconus diagnosis to laser vision correction and lens implantation.`)}</p>
          <p>${tr(
            `يشغل حالياً منصب ${chief.ar}، وهو ${P_.academicRank.ar}. ومن مناصبه السابقة: ${role('sscc-president').ar}، و${role('taibah-chair').ar}.`,
            `He is currently ${chief.en}, and ${P_.academicRank.en}. Earlier roles include ${role('sscc-president').en}, and ${role('taibah-chair').en}.`)}</p>
          <div class="about-cta">
            <a ${bookAttrs()} class="btn btn-primary btn-lg" data-cta="book"><span class="btn-label">${tr('احجز موعداً مع د. معن', 'Book with Dr. Maan')}</span></a>
            ${quietLink(P('clinic'), tr('العيادة والتواصل', 'Clinic & contact'))}
          </div>
        </div>
      </div>
    </section>

    <section class="section section-band" id="expertise" aria-labelledby="areas-title">
      <div class="container">
        ${sectionHead('02', tr('مجالات الخبرة', 'Areas of expertise'), tr('ثلاثة مجالات، وسبعة إجراءات', 'Three fields, seven procedures'), '', { id: 'areas-title' })}
        <div class="areas">
          ${AREAS.map(a => {
            const p = procedureBySlug(a.slug);
            return imageTextSplit({
              figure: cardIllus(p, { cls: 'area-illus', sizes: '(min-width: 1024px) 420px, (min-width: 480px) 40vw, 240px' }),
              code: plateCode(PROCEDURES.indexOf(p)), title: L(a.title), text: L(a.text),
              links: [a.slug, ...a.more].map(s => quietLink(pageHref(currentLang, s), L(procedureBySlug(s).name)))
            });
          }).join('')}
        </div>
      </div>
    </section>

    <section class="section" id="profile" aria-labelledby="quals-title">
      <div class="container">
        ${sectionHead('03', tr('المؤهلات والمناصب', 'Qualifications & appointments'), tr('ما تعنيه كل شهادة لك كمريض', 'What each credential means for you as a patient'),
          tr('مؤهلات ومناصب كما نشرتها مغربي الصحية وجامعة طيبة، أو أكدها د. معن شخصياً. السطر الثاني في كل بند يشرح بلغة بسيطة لماذا يهمك.', 'Qualifications and roles as published by Magrabi Health and Taibah University, or confirmed by Dr. Maan himself. The second line of each item explains, in plain words, why it matters to you.'), { cls: 'section-head-split', id: 'quals-title' })}
        <div class="profile-grid" id="qualifications">
          <div class="ledger qualifications-grid fade-in">
            ${groups.map(g => `
            <div class="ledger-group">
              <h3 class="ledger-title">${g.title}</h3>
              <ul class="ledger-list">
                ${g.rows.map(([k, v, em, why, src]) => `<li class="ledger-row${em ? ' is-emphasis' : ''}"><span class="ledger-key">${k}</span><span class="ledger-val">${v}${why && WHY_IT_MATTERS[why] ? `<span class="why">${L(WHY_IT_MATTERS[why])}</span>` : ''}${sourceTag(src)}</span></li>`).join('')}
              </ul>
            </div>`).join('')}
          </div>
          <div class="appointments fade-in">
            <h3 class="ledger-title">${tr('المناصب والمسيرة', 'Appointments')}</h3>
            ${appointmentsTimeline(P_.roles, { title: r => r[currentLang], numbered: true, note: r => (WHY_IT_MATTERS[r.id] ? `<p class="why">${L(WHY_IT_MATTERS[r.id])}</p>` : '') })}
          </div>
        </div>
      </div>
    </section>

    <section class="section section-band" id="record" aria-labelledby="record-title">
      <div class="container">
        ${sectionHead('04', tr('المسيرة المهنية', 'Professional timeline'), tr('محطات مؤرخة', 'Dated milestones'),
          tr('السنوات كما قدّمها د. معن أو نشرتها الجهات الرسمية. البنود غير المؤرخة لا تُنسب إليها سنة.', 'Years as provided by Dr. Maan or published by the institutions. Undated items are never given a year.'), { cls: 'section-head-split', id: 'record-title' })}
        <ol class="tl fade-in">
          <li class="tl-item"><span class="tl-year"><bdi>${P_.experienceSince}</bdi></span><div class="tl-body"><p class="tl-kind">${tr('البداية', 'Start')}</p><h3>${tr('بداية الممارسة السريرية والجراحية في طب العيون', 'Start of clinical and surgical practice in ophthalmology')}</h3>${sourceTag('owner')}</div></li>
          ${timelineItems().map(t => `<li class="tl-item tl-${t.kind}"><span class="tl-year"><bdi dir="ltr">${t.from}${t.to ? `–${t.to}` : ''}</bdi></span><div class="tl-body"><p class="tl-kind">${TL_KIND[t.kind] ? L(TL_KIND[t.kind]) : ''}</p><h3>${L(t.title)}</h3>${t.text ? `<p>${L(t.text)}</p>` : ''}${sourceTag('owner-2026-11-23')}</div></li>`).join('')}
          <li class="tl-item"><span class="tl-year"><bdi>2024</bdi></span><div class="tl-body"><p class="tl-kind">${tr('مؤتمرات', 'Conferences')}</p><h3>${tr('مشاركة في مؤتمر طب العيون السعودي 2024 – البحر الأحمر', 'Took part in Saudi Ophthalmology 2024 – The Red Sea')}</h3>${sourceTag('owner')}</div></li>
          <li class="tl-item is-now"><span class="tl-year">${tr('اليوم', 'Today')}</span><div class="tl-body"><p class="tl-kind">${tr('حالياً', 'Current')}</p><h3>${chief[currentLang]}</h3>${sourceTag(chief.source)}</div></li>
        </ol>
      </div>
    </section>

    <section class="section" id="innovation" aria-labelledby="innov-title">
      <div class="container">
        ${sectionHead('05', tr('الخبرة السريرية والإسهامات', 'Clinical experience & contributions'), tr('ما أدخله ومارسه في طب العيون', 'What he has introduced and practised'),
          tr('بنود قدّمها د. معن عبر إدارة الموقع. حيث يوجد بحث منشور يُذكر رابطه.', 'Items provided by Dr. Maan via the site owner. Where a peer-reviewed paper exists, it is linked.'), { cls: 'section-head-split', id: 'innov-title' })}
        <div class="innov-grid fade-in">
          ${INNOV_GROUPS.map(g => `
          <div class="innov-group">
            <h3 class="ledger-title">${L(g.title)}</h3>
            <ul class="innov-list">${publicAchievements().filter(a => g.cats.includes(a.category)).map(a => innovItem(a)).join('')}</ul>
          </div>`).join('')}
        </div>
        <div class="kkesh-teach fade-in">${icon('book', 20)}<p>${L(EMPLOYMENT[0].teaching)} <span class="kkesh-when">${L(EMPLOYMENT[0].place)}, <bdi dir="ltr">${EMPLOYMENT[0].from}–${EMPLOYMENT[0].to}</bdi></span></p></div>
      </div>
    </section>

    <section class="section section-band" id="diagnostics" aria-labelledby="diag-title">
      <div class="container">
        ${sectionHead('06', tr('تقنيات تشخيصية', 'Diagnostic technology'), tr('تقنيات تشخيصية متقدمة في عيادته', 'Advanced diagnostic technology in his practice'),
          tr('أجهزة أدخلها د. معن إلى ممارسته. الأجهزة من صنع شركاتها؛ والوصف مأخوذ من صفحات الشركات المصنّعة الرسمية.', 'Devices Dr. Maan brought into his practice. The devices are made by their manufacturers; descriptions follow the makers’ official pages.'), { cls: 'section-head-split', id: 'diag-title' })}
        <div class="dev-grid fade-in">${DEVICES.map(deviceCard).join('')}</div>
      </div>
    </section>

    <section class="section" id="publications" aria-labelledby="pubs-title">
      <div class="container about-pubs">
        ${sectionHead('07', tr('أبحاث منشورة', 'Published research'), tr('مختارات من أبحاثه المحكّمة', 'Selected peer-reviewed papers'),
          tr('أبحاث يظهر فيها اسمه مؤلفاً في PubMed، مع الرابط إلى كل بحث.', 'Papers listing him as an author in PubMed, each with its link.'), { cls: 'section-head-split', id: 'pubs-title' })}
        ${sectionPage('research') ? `<p class="pubs-more">${quietLink(P('research'), tr('كل الأبحاث والدراسات المنشورة', 'All research and publications'))}</p>` : ''}
        <ol class="pubs fade-in">${verifiedPublications().sort((a, b) => b.year - a.year).map(pb => `<li><span class="pub-year"><bdi>${pb.year}</bdi></span><div><p class="pub-title" lang="en" dir="ltr">${esc(pb.title)}</p><p class="pub-meta" lang="en" dir="ltr">${esc(pb.journal)} · <a href="${pb.pubmed}" ${EXT} class="text-link">PubMed${icon('external', 14)}</a>${pb.doi ? ` · <a href="https://doi.org/${pb.doi}" ${EXT} class="text-link">DOI${icon('external', 14)}</a>` : ''}</p></div></li>`).join('')}</ol>
        <div class="about-teach">
          ${sectionHead('08', tr('الإسهام التعليمي', 'Educational contributions'), tr('التعليم جزء من الممارسة', 'Teaching is part of the practice'), '', { id: 'contrib-title' })}
          <ul class="contrib">
            <li>${icon('book', 20)}<span>${L(P_.academicRank)}: ${tr('تعليم طلاب الطب والأطباء المتدربين.', 'teaching medical students and doctors in training.')}</span></li>
            <li>${icon('book', 20)}<span>${role('taibah-chair')[currentLang]}.</span></li>
            <li>${icon('book', 20)}<span>${L(EMPLOYMENT[0].teaching)}</span></li>
            <li>${icon('book', 20)}<span>${role('redsea')[currentLang]}.</span></li>
            <li>${icon('book', 20)}<span>${role('sos-rep')[currentLang]}.</span></li>
            <li>${icon('sparkle', 20)}<span>${tr('على هذا الموقع: ', 'On this site: ')}<a href="${P('education')}" data-nav class="text-link">${tr('مكتبة التثقيف', 'the education library')}</a>، <a href="${P('surgical-education')}" data-nav class="text-link">${tr('الجراحة ثلاثية الأبعاد', 'the 3D surgery walkthrough')}</a>، <a href="${P('lens-lab')}" data-nav class="text-link">${tr('مختبر العدسات', 'the Lens Lab')}</a>.</span></li>
          </ul>
          <div class="social-row profile-social">
            <span>${tr('قنوات الدكتور', 'Dr. Maan’s channels')}</span>
            <a href="${D.social.instagram}" ${EXT} class="icon-btn" aria-label="Instagram">${glyph('instagram')}</a>
            <a href="${D.social.twitter}" ${EXT} class="icon-btn" aria-label="X (Twitter)">${glyph('x', 16)}</a>
            <a href="${D.social.youtube}" ${EXT} class="icon-btn" aria-label="YouTube">${glyph('youtube')}</a>
          </div>
          <p class="profile-links"><a href="${D.social.magrabiProfile}" ${EXT} class="text-link">${tr('الملف الطبي في مغربي الصحية', 'Magrabi Health profile')}${icon('external', 14)}</a> <a href="${D.social.taibahProfile}" ${EXT} class="text-link">${tr('ملف جامعة طيبة', 'Taibah University profile')}${icon('external', 14)}</a></p>
        </div>
      </div>
    </section>
    ${renderClosing('about')}`;
}

// ============================================================
// /procedures/ — the full procedure library
// ============================================================
function procCard(p, { featured = false, compact = false } = {}) {
  return plateCard(p, PROCEDURES.indexOf(p), {
    cls: `proc-card${featured ? ' is-featured' : ''}${compact ? ' is-compact' : ''}`,
    sizes: featured ? '(min-width: 1024px) 760px, 100vw' : compact ? '(min-width: 900px) 420px, 104px' : '(min-width: 1024px) 420px, (min-width: 640px) 45vw, 92px',
    more: tr('تفاصيل الإجراء', 'Procedure details'), badge: true, pins: featured
  });
}
function renderProceduresPage() {
  const chips = [['all', tr('جميع الإجراءات', 'All procedures'), PROCEDURES.length], ...PROCEDURE_GROUPS.map(g => [g.id, L(g), PROCEDURES.filter(p => p.group === g.id).length])];
  return `
    ${pageHero({
      kicker: tr('مكتبة الإجراءات · أطلس من سبع لوحات', 'Procedure library · an atlas of seven plates'),
      title: tr('سبعة إجراءات، بلغة واضحة', 'Seven procedures, in plain language'),
      lede: tr('لكل إجراء صفحة تشرح التشريح وخطوات الإجراء والتعافي والمخاطر. معلومات توعوية عامة بانتظار مراجعة د. معن، ولا تغني عن الفحص.', 'Each procedure has a page explaining the anatomy, the steps, recovery and risks. General education pending Dr. Maan’s review; it does not replace an examination.'),
      cls: 'library-hero'
    })}
    <section class="section atlas-section" id="procedures" aria-labelledby="library-title">
      <div class="container">
        <div class="atlas-bar">
          <h2 class="atlas-title" id="library-title">${tr('جميع الإجراءات', 'All procedures')}</h2>
          <div class="proc-filter" role="group" aria-label="${tr('تصفية حسب المجموعة', 'Filter by group')}">
            ${chips.map(([id, label, n]) => `<button type="button" class="chip" data-filter="${id}" aria-pressed="${procFilter === id}" data-act="filter"><span>${label}</span><span class="chip-n" aria-hidden="true">${n}</span></button>`).join('')}
          </div>
        </div>
        ${procedureGallery({ cls: 'proc-grid atlas atlas-library', attrs: `data-filter="${procFilter}"`, cards: PROCEDURES.map((p, i) => procCard(p, { featured: i === 0 })), after: `
          <aside class="proc-help">
            <p class="pc-code"><span class="proc-card-group">${tr('غير متأكد؟', 'Not sure?')}</span></p>
            <h3>${tr('ابدأ بفحص شامل', 'Start with an examination')}</h3>
            <p>${tr('لا تحتاج إلى معرفة اسم الإجراء مسبقاً. يحدد الفحص سبب المشكلة والخيارات المناسبة لعينك.', 'You do not need to know the procedure name. An examination finds the cause and the options that suit your eye.')}</p>
            <a ${bookAttrs()} class="btn btn-primary" data-cta="book"><span class="btn-label">${tr('احجز موعد فحص', 'Book an examination')}</span></a>
          </aside>` })}
        <aside class="library-note">
          ${icon('lens', 22)}
          <p>${tr('تقارن بين أنواع العدسات المزروعة؟ ', 'Comparing lens implants? ')}<a href="${P('lens-lab')}" data-nav class="text-link">${tr('افتح مختبر الرؤية والعدسات', 'Open the Vision & Lens Lab')}</a>${tr(' — أين يحدث كل إجراء في العين؟ ', ' — Where in the eye does each procedure happen? ')}<a href="${P('how-vision-works')}" data-nav class="text-link">${tr('رحلة الضوء', 'The light journey')}</a></p>
        </aside>
      </div>
    </section>
    ${renderClosing('procedures')}`;
}

// ============================================================
// Interactive features: Lens Lab, Light Journey (feature-loaders), vision simulator, 3D cataract.
// ============================================================
const featureMsgs = name => () => ({
  error: tr(`تعذر تحميل ${name.ar} على هذا الجهاز أو الاتصال. الملخص أدناه يعرض أهم النقاط.`, `${name.en} could not load on this device or connection. The summary below covers the key points.`),
  retry: tr('إعادة المحاولة', 'Try again')
});
const lensLab = createFeatureMount({
  key: 'lens-lab', slotId: 'lens-lab-host', enabled: () => sectionHasFeature(route.page, 'lens-lab'),
  options: () => ({ lang: currentLang, theme: resolvedTheme(), reducedMotion: reducedMotion(), simulator: 'auto' }),
  messages: featureMsgs({ ar: 'مختبر العدسات', en: 'The Lens Lab' })
});
const lightJourney = createFeatureMount({
  key: 'light-journey', slotId: 'light-journey-host', enabled: () => sectionHasFeature(route.page, 'light-journey'),
  options: () => ({ lang: currentLang, theme: resolvedTheme(), reducedMotion: reducedMotion(), linkFor: slug => pathFor(currentLang, slug) }),
  messages: featureMsgs({ ar: 'رحلة الضوء', en: 'The light journey' })
});

/** Feature wrapper: module slot (reserved while a mount is expected) + static text summary for no-JS/fallback. */
function featureBlock({ key, hostAttr, slotId, staticHtml, name }) {
  const available = hasFeature(key) && sectionHasFeature(route.page, key);
  return `
      <div class="feature feature-${key}" data-feature="${key}">
        <div class="feature-slot" id="${slotId}" ${hostAttr} ${available ? 'data-reserve' : ''} aria-label="${name}"></div>
        <div class="feature-static">
          ${available ? '' : `<p class="feature-soon" role="note">${icon('sparkle', 18)}<span>${tr('النسخة التفاعلية قيد الإعداد وستظهر هنا قريباً. إلى ذلك الحين، هذا ملخص مكتوب للنقاط الأساسية.', 'The interactive version is being prepared and will appear here soon. Until then, here is a written summary of the key points.')}</span></p>`}
          ${staticHtml}
        </div>
      </div>`;
}

// /lens-lab/
function renderSimulator() {
  return `
  <section class="section section-stage vs-section" id="simulator" aria-labelledby="simulator-title">
    <div class="container">
      ${sectionHead('', tr('أداة تثقيفية تفاعلية', 'Interactive education'), tr('محاكي الرؤية: كيف قد تبدو الرؤية بعد زراعة العدسة؟', 'Vision simulator: how might vision look after a lens implant?'),
        '', { cls: 'section-head-split', id: 'simulator-title' })}
      <div class="vsim-launch fade-in">
        <div class="vsim-host" id="simulator-host" data-vision-host ${vsim.failed ? '' : 'data-reserve'} data-loading-text="${tr('جارٍ تحميل المحاكي…', 'Loading the simulator…')}"></div>
      </div>
      <ul class="disclaimers fade-in">
        <li>${icon('info', 18)}<span>${tr('أداة تعليمية توضح الفروق العامة بين العدسات، ولا تتنبأ بنتيجة عينك.', 'An educational tool showing general differences between lenses. It does not predict your own result.')}</span></li>
        <li>${icon('arrow', 18)}<span><a href="${pageHref(currentLang, 'lens-implants')}" data-nav class="text-link">${tr('اقرأ عن أنواع العدسات المزروعة', 'Read about lens implant types')}</a></span></li>
      </ul>
    </div>
  </section>`;
}
/** Short ocular-surface summary with a link to the full explanation on the Lens Lab page. */
function ocularSurfaceNote() {
  return `<aside class="os-note" aria-label="${L(OCULAR_SURFACE.title)}">${icon('eye', 20)}<div><p class="os-note-t">${L(OCULAR_SURFACE.title)}</p><p>${L(OCULAR_SURFACE.short)}</p><a href="${P('lens-lab')}#ocular-surface" data-nav class="text-link">${tr('لماذا يهم ذلك؟', 'Why it matters')}</a></div></aside>`;
}
/** Full ocular-surface guidance (/lens-lab/#ocular-surface). */
function renderOcularSurface() {
  const o = OCULAR_SURFACE;
  return `
    <section class="section section-band os-sec" id="ocular-surface" aria-labelledby="os-title">
      <div class="container">
        ${sectionHead('', tr('قبل الجراحة', 'Before surgery'), L(o.title), L(o.lede), { cls: 'section-head-split', id: 'os-title' })}
        <ol class="os-points fade-in">
          ${o.points.map((pt, i) => `<li><span class="os-n" aria-hidden="true"><bdi dir="ltr">${String(i + 1).padStart(2, '0')}</bdi></span><h3>${L(pt)[0]}</h3><p>${L(pt)[1]}</p></li>`).join('')}
        </ol>
        <div class="os-decides fade-in">
          <h3>${L(o.decides.title)}</h3>
          <ul class="bullets bullets-check">${L(o.decides.items).map(t => `<li>${t}</li>`).join('')}</ul>
          <p class="proc-note">${icon('info', 18)}<span>${tr('محتوى تثقيفي بانتظار مراجعة د. معن النهائية؛ ولا يغني عن الفحص.', 'Educational content pending Dr. Maan’s final review; it does not replace an examination.')}</span></p>
        </div>
      </div>
    </section>`;
}
function renderLensLabPage() {
  const summary = `
          <ul class="lens-summary">
            ${LENS_SUMMARY.map(l => `<li><p class="type-code"><bdi dir="ltr">${l.code}</bdi></p><h3>${L(l)[0]}</h3><p>${L(l)[1]}</p></li>`).join('')}
          </ul>
          <p class="feature-note">${icon('info', 18)}<span>${tr('لا توجد عدسة تناسب الجميع؛ لكل نوع مزايا وحدود، ويُختار بعد الفحص والقياسات ومناقشة أولوياتك. ', 'No single lens suits everyone; each type has strengths and limits, and the choice follows examination, measurements and a conversation about your priorities. ')}<a href="${pageHref(currentLang, 'lens-implants')}" data-nav class="text-link">${tr('دليل العدسات المزروعة', 'Lens implants guide')}</a></span></p>`;
  return `
    ${pageHero({
      kicker: tr('مختبر الرؤية والعدسات', 'Vision & Lens Lab'),
      title: tr('قارن العدسات المزروعة، مسافةً بمسافة', 'Compare lens implants, distance by distance'),
      lede: tr('أداة تثقيفية لمن يستعد لجراحة الماء الأبيض أو يسأل عن العدسات: ماذا تقدم كل عدسة على المسافة البعيدة والمتوسطة والقريبة، وماذا يحدث للأضواء ليلاً. لا تتنبأ بنتيجة عينك.', 'An educational tool for anyone preparing for cataract surgery or asking about lenses: what each lens offers at far, intermediate and near distances, and what happens to lights at night. It does not predict your own result.'),
      aside: `<nav class="page-hero-links" aria-label="${tr('في هذه الصفحة', 'On this page')}"><a href="${hereHref('simulator')}" data-nav class="text-link" id="sim-jump">${icon('eye', 18)}${tr('محاكي الرؤية بكل أدواته', 'The full vision simulator')}</a><a href="${hereHref('lab')}" data-nav class="text-link">${icon('lens', 18)}${tr('المقارنة', 'The comparison')}</a></nav>`
    })}
    ${renderSimulator()}
    <section class="section" id="lab" aria-labelledby="lab-title">
      <div class="container">
        <h2 class="sr-only" id="lab-title">${tr('المقارنة', 'The comparison')}</h2>
        ${featureBlock({ key: 'lens-lab', hostAttr: 'data-lens-lab-host', slotId: 'lens-lab-host', staticHtml: summary, name: tr('مختبر الرؤية والعدسات', 'Vision & Lens Lab') })}
      </div>
    </section>
    ${renderOcularSurface()}
    ${renderClosing('lens-lab')}`;
}

// /how-vision-works/
function renderLightJourneyPage() {
  const outline = `
          <ol class="light-path">
            ${LIGHT_PATH.map((s, i) => `<li><span class="lp-num" aria-hidden="true">${i + 1}</span><div><h3>${L(s)[0]}</h3><p>${L(s)[1]}</p><a href="${pageHref(currentLang, s.slug)}" data-nav class="text-link">${L(procedureBySlug(s.slug).name)}${icon('arrow', 16)}</a></div></li>`).join('')}
          </ol>`;
  return `
    ${pageHero({
      kicker: tr('رحلة الضوء', 'The light journey'),
      title: tr('كيف ترى العين؟', 'How does the eye see?'),
      lede: tr('يمر الضوء بأربع محطات قبل أن يصبح صورة: القرنية، ثم القزحية والبؤبؤ، ثم العدسة، ثم الشبكية. في كل محطة قد يحدث خلل، ولكل خلل إجراء.', 'Light passes four stations before it becomes an image: the cornea, the iris and pupil, the lens, and the retina. Something can go wrong at each one, and each has its procedure.'),
      aside: `<figure class="page-hero-art">${LIGHT_ART('hero')}</figure>`
    })}
    <section class="section" id="journey" aria-labelledby="journey-title">
      <div class="container">
        <h2 class="sub-title" id="journey-title">${tr('المحطات الأربع', 'The four stations')}</h2>
        ${featureBlock({ key: 'light-journey', hostAttr: 'data-light-journey-host', slotId: 'light-journey-host', staticHtml: outline, name: tr('رحلة الضوء التفاعلية', 'Interactive light journey') })}
      </div>
    </section>
    ${renderClosing('how-vision-works')}`;
}

// Vision simulator: one host node and controller for the page's lifetime; mounted lazily near the viewport.
const vsim = { host: null, ctrl: null, loading: false, io: null, failed: false, chromeRO: null, token: 0 };
// A chunk that has not arrived after this long (stalled connection) ends in the retry message, never an endless
// "Loading" (06_LENS_LAB_FINAL_RECOVERY.md, F6). The download keeps going in the background; a retry reuses it.
const VSIM_LOAD_TIMEOUT_MS = 20000;

// A returning visitor finds the last simple choice again (one localStorage key: lens, distance preset, lighting; never
// anything about their eyes) and a link such as ?lens=edof&dist=near&light=night shows that view. Values are checked
// against known ones; a valid URL value beats the stored one. Changing a control only rewrites the current history
// entry (replaceState), so Back still leaves the page. Keep in step with src/vision-sim/optics/params.js.
const VSIM_STORE = 'lens-lab-choice';
const VSIM_LENSES = ['monofocal', 'enhanced', 'edof', 'multifocal', 'trifocal', 'toric', 'enhanced-toric', 'edof-toric', 'trifocal-toric', 'cataract'];
// every design and toric version in the lens row is remembered (Lens Lab V4: the multifocal joined it); the before-surgery
// (cataract) view is a comparison, not a choice of lens, so it is shared by address only
const VSIM_SIMPLE_LENSES = ['monofocal', 'enhanced', 'edof', 'multifocal', 'trifocal', 'toric', 'enhanced-toric', 'edof-toric', 'trifocal-toric'];
const VSIM_DIST = { near: 0.4, screen: 0.5, intermediate: 0.65, far: 6 }; // screen = 50 cm (2026-11-26, src/vision-sim/presets.js)
const VSIM_LIGHT = { day: 'day', dim: 'dusk', night: 'night' };
const VSIM_DEFAULT = { lens: 'monofocal', dist: 'far', light: 'day' };
/** Only values the simulator knows survive. */
function vsimClean(raw) {
  const c = {};
  if (VSIM_LENSES.includes(raw.lens)) c.lens = raw.lens;
  if (Object.hasOwn(VSIM_DIST, raw.dist || '')) c.dist = raw.dist;
  if (Object.hasOwn(VSIM_LIGHT, raw.light || '')) c.light = raw.light;
  return c;
}
function vsimStored() {
  try { const c = vsimClean(JSON.parse(localStorage.getItem(VSIM_STORE)) || {}); return VSIM_SIMPLE_LENSES.includes(c.lens) ? c : (delete c.lens, c); } catch (e) { return {}; }
}
function vsimFromUrl() {
  const q = new URLSearchParams(location.search);
  return vsimClean({ lens: q.get('lens'), dist: q.get('dist'), light: q.get('light') });
}
/**
 * ?motion=1 / ?motion=0 turns the picture's ambient scene motion on or off for this visit (evidence recordings and
 * tests: automated browsers start with it paused). Read once at mount; never stored or written back to the address.
 */
function vsimMotionFromUrl() {
  const m = new URLSearchParams(location.search).get('motion');
  return m === '1' ? { motion: true } : m === '0' ? { motion: false } : {};
}
function vsimOptions(c) {
  const o = {};
  if (c.lens) o.lens = c.lens;
  if (c.dist) o.distanceM = VSIM_DIST[c.dist];
  if (c.light) o.lighting = VSIM_LIGHT[c.light];
  return o;
}
/** Current view in URL words; the exact-distance slider has no preset word, so it stays out. */
function vsimWords(st) {
  const dist = Object.keys(VSIM_DIST).find(k => Math.abs(VSIM_DIST[k] - st.distanceM) < 0.005);
  const light = Object.keys(VSIM_LIGHT).find(k => VSIM_LIGHT[k] === st.lighting);
  return { lens: st.lens, dist, light };
}
function vsimWriteUrl(words) {
  const u = new URL(location.href);
  const isDefault = words.lens === VSIM_DEFAULT.lens && words.dist === VSIM_DEFAULT.dist && words.light === VSIM_DEFAULT.light;
  for (const k of ['lens', 'dist', 'light']) {
    if (!isDefault && words[k]) u.searchParams.set(k, words[k]); else u.searchParams.delete(k);
  }
  if (u.href !== location.href) history.replaceState(history.state, '', u);
}
const VSIM_CHOICES = ['lens', 'distance', 'lighting', 'scenario', 'reset']; // what the address and storage keep
function vsimRemember({ what, state }) {
  if (!VSIM_CHOICES.includes(what)) return;
  if (what === 'reset') {
    try { localStorage.removeItem(VSIM_STORE); } catch (e) { /* storage unavailable */ }
    vsimWriteUrl(VSIM_DEFAULT);
    return;
  }
  const words = vsimWords(state);
  vsimWriteUrl(words);
  const keep = { ...vsimStored() };
  if (VSIM_SIMPLE_LENSES.includes(words.lens)) keep.lens = words.lens;
  if (words.dist) keep.dist = words.dist;
  keep.light = words.light;
  try { localStorage.setItem(VSIM_STORE, JSON.stringify(keep)); } catch (e) { /* storage unavailable: session-only */ }
}
// The page keeps keyboard focus and jumps clear of the fixed booking bar (style.css, scroll-padding-bottom): it needs the
// bar's real height, which grows with enlarged text (BUG-P2-09).
let bookingBarRO = null;
function watchBookingBar() {
  const bar = document.querySelector('.booking-bar');
  if (bookingBarRO) { bookingBarRO.disconnect(); bookingBarRO = null; }
  if (!bar || !('ResizeObserver' in window)) return;
  bookingBarRO = new ResizeObserver(() => document.documentElement.style.setProperty('--booking-bar-h', `${Math.ceil(bar.getBoundingClientRect().height)}px`));
  bookingBarRO.observe(bar);
}
// The workbench is sized against the bars that are really on screen (they change with enlarged text and rotation).
function vsimWatchChrome() {
  if (vsim.chromeRO) { vsim.chromeRO.disconnect(); vsim.chromeRO = null; }
  const slot = document.getElementById('simulator-host');
  if (!slot || !('ResizeObserver' in window)) return;
  const header = document.getElementById('site-header'), bar = document.querySelector('.booking-bar');
  vsim.chromeRO = new ResizeObserver(() => {
    if (header) slot.style.setProperty('--vsim-chrome-top', `${Math.ceil(header.getBoundingClientRect().height)}px`);
    slot.style.setProperty('--vsim-chrome-bottom', `${bar ? Math.ceil(bar.getBoundingClientRect().height) : 0}px`);
  });
  if (header) vsim.chromeRO.observe(header);
  if (bar) vsim.chromeRO.observe(bar);
}
async function loadVisionSim() {
  if (vsim.loading || vsim.ctrl) return;
  vsim.loading = true;
  const host = vsim.host;
  const token = ++vsim.token;
  try {
    const mod = await withTimeout(loadChunk('vision-sim', () => import('./src/vision-sim/index.js')), VSIM_LOAD_TIMEOUT_MS);
    if (token !== vsim.token || vsim.host !== host || !host.isConnected) return; // visitor left the page while it loaded
    host.innerHTML = ''; // drop a previous load-error message
    // choices are saved from the first tap, also while the 3D view is still being built (see mount's onChange)
    let chosen = false;
    const onChange = (e) => { if (token === vsim.token && vsim.host === host) { chosen ||= VSIM_CHOICES.includes(e.what); vsimRemember(e); } };
    const ctrl = await mod.mount(host, { lang: currentLang, theme: resolvedTheme(), reducedMotion: reducedMotion(), ...vsimMotionFromUrl(), ...vsimOptions({ ...vsimStored(), ...vsimFromUrl() }), onChange });
    if (token !== vsim.token || vsim.host !== host) { ctrl.destroy(); return; } // left during the mount: its WebGL context must not outlive the page
    vsim.ctrl = ctrl;
    vsim.ctrl.setLang(currentLang); vsim.ctrl.setTheme(resolvedTheme()); // in case they changed while loading
    if (chosen) vsimWriteUrl(vsimWords(ctrl.getState())); // a language switch while loading dropped the query
    vsim.failed = false;
    document.getElementById('simulator-host')?.removeAttribute('data-reserve'); // mounted: it sizes itself now
  } catch (err) {
    if (token !== vsim.token) return;
    console.warn('Vision simulator failed to load', err);
    // a tab running an older build than the server (a deploy renamed the chunks) reloads once instead (F1)
    if (await recoverStaleBuild(err)) return;
    if (token === vsim.token && vsim.host === host) showVisionSimError();
  } finally {
    if (token === vsim.token) vsim.loading = false;
    if (vsim.host && vsim.host !== host && !vsim.ctrl && !vsim.loading) mountVisionSim(); // came back while the old load was finishing
  }
}
// A failed download used to leave an empty 1,500 px reserved box with no explanation (BUG-09): say what happened,
// release the reserved height and offer a retry.
function showVisionSimError() {
  vsim.failed = true;
  const slot = document.getElementById('simulator-host');
  if (!slot || !vsim.host) return;
  slot.removeAttribute('data-reserve');
  vsim.host.innerHTML = `<div class="vsim-load-error" role="status">
      <p>${tr('تعذر تحميل محاكي الرؤية على هذا الجهاز أو الاتصال. يمكنك المحاولة مرة أخرى، أو قراءة شرح أنواع العدسات أدناه.', 'The vision simulator could not load on this device or connection. You can try again, or read about lens types below.')}</p>
      <button type="button" class="btn btn-light" data-vsim-retry>${tr('إعادة المحاولة', 'Try again')}</button>
    </div>`;
  vsim.host.querySelector('[data-vsim-retry]').addEventListener('click', () => {
    const s = document.getElementById('simulator-host');
    if (s) s.setAttribute('data-reserve', '');
    vsim.host.innerHTML = '';
    loadVisionSim();
  });
}
function mountVisionSim() {
  const slot = document.getElementById('simulator-host');
  if (!slot) { destroyVisionSim(); return; }
  if (!vsim.host) vsim.host = document.createElement('div');
  if (vsim.host.parentNode !== slot) slot.appendChild(vsim.host); // survive renderApp() re-renders
  vsimWatchChrome();
  if (vsim.ctrl) {
    slot.removeAttribute('data-reserve');
    vsim.ctrl.setLang(currentLang); vsim.ctrl.setTheme(resolvedTheme());
    // a language switch drops the query (write it back); Back to an entry that has one shows that view
    const u = vsimFromUrl();
    if (u.lens) vsim.ctrl.setLens(u.lens);
    if (u.dist) vsim.ctrl.setDistance(VSIM_DIST[u.dist]);
    if (u.light) vsim.ctrl.setLighting(VSIM_LIGHT[u.light]);
    vsimWriteUrl(vsimWords(vsim.ctrl.getState()));
    return;
  }
  if (vsim.loading) return;
  if (vsim.failed) { showVisionSimError(); return; } // re-render in the new language; retry stays one tap away
  if (vsim.io) vsim.io.disconnect();
  vsim.io = new IntersectionObserver((entries) => { // every notice is read, as in feature-loaders.js
    if (!entries.some((e) => e.isIntersecting)) return;
    vsim.io.disconnect(); vsim.io = null;
    loadVisionSim();
  }, { rootMargin: '400px 0px' });
  vsim.io.observe(slot);
}
function destroyVisionSim() {
  if (vsim.chromeRO) { vsim.chromeRO.disconnect(); vsim.chromeRO = null; }
  if (vsim.io) { vsim.io.disconnect(); vsim.io = null; }
  if (vsim.ctrl) { try { vsim.ctrl.destroy(); } catch (e) { /* module handles its own errors */ } vsim.ctrl = null; }
  if (vsim.host) { vsim.host.remove(); vsim.host = null; }
  vsim.failed = false;
}

// 3D cataract surgery (lazy module src/cataract-sim, started on demand). The host node is created once and kept
// outside the re-rendered markup so a re-render never destroys the running scene.
const c3d = { host: null, controller: null, state: 'idle' }; // idle | loading | active | error

function renderCataract3D(onProcedurePage = false) {
  const st = c3d.state;
  return `
  <section class="section section-stage section-stage-deep" id="cataract-3d" data-state="${st}" aria-labelledby="cataract-3d-title">
    <div class="container c3d-grid">
      <div class="c3d-text fade-in">
        <p class="kicker"><span>${tr('تجربة تعليمية ثلاثية الأبعاد', 'Interactive 3D education')}</span></p>
        <h2 id="cataract-3d-title">${tr('عملية الماء الأبيض، خطوة بخطوة', 'Cataract surgery, step by step')}</h2>
        <p class="lede">${tr('نموذج ثلاثي الأبعاد للعين يوضح المراحل الرئيسية لعملية إزالة الساد الحديثة وزراعة العدسة، لتفهم ما يحدث قبل أن تسأل عنه في العيادة.', 'A 3D model of the eye that walks through the main stages of modern cataract removal and lens implantation — so you understand what happens before you ask about it in clinic.')}</p>
        <ul class="c3d-notes">
          <li>${icon('info', 18)}<span>${tr('محتوى تعليمي توضيحي قيد المراجعة الطبية من الطبيب.', 'Illustrative education, pending physician review.')}</span></li>
          <li>${icon('alert', 18)}<span>${tr('لا يغني عن الاستشارة والفحص؛ تختلف تفاصيل كل عملية بحسب حالة العين.', 'Not a substitute for a consultation; every operation is tailored to the individual eye.')}</span></li>
        </ul>
        <div class="c3d-actions">
          <button type="button" class="btn btn-light btn-lg" id="cataract-3d-start" data-act="start-c3d" ${st === 'loading' ? 'aria-busy="true"' : ''}>
            ${icon('play', 20)}<span class="btn-label">${st === 'loading' ? tr('جارٍ التحميل…', 'Loading…') : tr('ابدأ التجربة ثلاثية الأبعاد', 'Start the 3D experience')}</span>
          </button>
          ${onProcedurePage ? '' : quietLink(pageHref(currentLang, 'cataract-surgery'), tr('دليل جراحة الماء الأبيض', 'Cataract surgery guide'))}
          <p class="c3d-status" role="status">${st === 'error' ? tr('تعذر تحميل التجربة ثلاثية الأبعاد على هذا الجهاز. يمكنك المحاولة مرة أخرى.', 'The 3D experience could not load on this device. You can try again.') : ''}</p>
        </div>
      </div>

      ${c3dPoster({ caption: false })}

      <div class="c3d-stage" id="cataract-3d-stage" ${st === 'active' || st === 'loading' ? '' : 'hidden'} aria-label="${tr('التجربة ثلاثية الأبعاد', '3D experience')}" role="region"></div>
    </div>
  </section>`;
}

function c3dSync() {
  const sec = document.getElementById('cataract-3d');
  if (!sec) return;
  sec.dataset.state = c3d.state;
  const stage = document.getElementById('cataract-3d-stage');
  const btn = document.getElementById('cataract-3d-start');
  const status = sec.querySelector('.c3d-status');
  // the header holds still while the viewer runs (headerScrollShadow), so it must also come back when the viewer starts
  if (c3d.state === 'active' || c3d.state === 'loading') document.getElementById('site-header')?.classList.remove('is-hidden');
  if (stage) {
    stage.hidden = !(c3d.state === 'active' || c3d.state === 'loading');
    if (c3d.host && c3d.host.parentNode !== stage) stage.appendChild(c3d.host);
  }
  if (btn) {
    // aria-busy must be the string "true" (an empty value means false) — BUG-08
    if (c3d.state === 'loading') btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
    const label = btn.querySelector('.btn-label');
    if (label) label.textContent = c3d.state === 'loading' ? tr('جارٍ التحميل…', 'Loading…') : tr('ابدأ التجربة ثلاثية الأبعاد', 'Start the 3D experience');
  }
  if (status) status.textContent = c3d.state === 'error' ? tr('تعذر تحميل التجربة ثلاثية الأبعاد على هذا الجهاز. يمكنك المحاولة مرة أخرى.', 'The 3D experience could not load on this device. You can try again.') : '';
}

function closeCataract3D(refocus = true) {
  const ctrl = c3d.controller;
  c3d.controller = null;
  try { if (ctrl) ctrl.destroy(); } catch (e) { /* already torn down */ }
  if (c3d.host) c3d.host.remove();
  c3d.host = null;
  c3d.state = 'idle';
  c3dSync();
  const btn = document.getElementById('cataract-3d-start');
  if (btn && refocus !== false) btn.focus({ preventScroll: true });
}

// Startup profile (CATARACT_STARTUP_PERFORMANCE.md): on a slow connection about 40 % of the wait after the tap is the
// download of the 3D code (~175 KB compressed). So the download starts a little before the tap — never on the home
// page, never on a data-saver or 2G connection, and never the scene itself (no WebGL context, no geometry):
//  - when the visitor reaches for the button (pointer over it, finger down, keyboard focus), on any page;
//  - when the 3D section comes within about one screen of the viewport, in idle time, on pages other than home.
let c3dWarmed = false;
let c3dWarmIO = null;
function c3dWarm() {
  if (c3dWarmed) return;
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return;
  c3dWarmed = true;
  loadChunk('cataract-sim', () => import('./src/cataract-sim/index.js')).catch(() => { c3dWarmed = false; }); // a failure here is silent; the tap reports it
}
function c3dWatchWarm() {
  if (c3dWarmIO) { c3dWarmIO.disconnect(); c3dWarmIO = null; }
  const btn = document.getElementById('cataract-3d-start');
  if (!btn || c3dWarmed) return;
  for (const type of ['pointerenter', 'touchstart', 'focus']) btn.addEventListener(type, c3dWarm, { once: true, passive: true });
  if (route.page === 'home' && !route.slug) return;
  if (!('IntersectionObserver' in window)) return;
  c3dWarmIO = new IntersectionObserver((entries) => {
    if (!entries.some(e => e.isIntersecting)) return;
    c3dWarmIO.disconnect(); c3dWarmIO = null;
    (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(c3dWarm, { timeout: 2500 });
  }, { rootMargin: '100% 0px' });
  c3dWarmIO.observe(btn);
}

window.startCataract3D = async function () {
  if (c3d.state === 'loading' || c3d.state === 'active') return;
  c3d.state = 'loading';
  const host = c3d.host = document.createElement('div');
  host.className = 'c3d-host';
  c3dSync();
  try {
    // Static specifier so Vite code-splits the module (and three.js) out of the main chunk.
    const mod = await loadChunk('cataract-sim', () => import('./src/cataract-sim/index.js'));
    if (c3d.host !== host) return; // the visitor left while it loaded; a later start owns the module now
    const ctrl = await mod.mount(host, { lang: currentLang, theme: resolvedTheme(), reducedMotion: reducedMotion() });
    if (c3d.host !== host) { ctrl && ctrl.destroy && ctrl.destroy(); return; }
    c3d.controller = ctrl;
    c3d.state = 'active';
    // the visitor may have switched language or theme while the module was loading
    ctrl.setLang(currentLang);
    ctrl.setTheme(resolvedTheme());
    if (ctrl && typeof ctrl.on === 'function') ctrl.on('close', closeCataract3D);
    // The Start button is hidden once the viewer is active; if it held focus (keyboard or tap), hand focus to the
    // viewer's own start control so keyboard users are not dropped to <body> — BUG-06
    const hadFocus = document.activeElement === document.getElementById('cataract-3d-start') || document.activeElement === document.body;
    c3dSync();
    if (hadFocus && c3d.host) {
      const target = [...c3d.host.querySelectorAll('[data-ref="start"], [data-ref="playPause"], [data-ref="viewport"]')].find(el => el.offsetParent !== null);
      if (target) target.focus({ preventScroll: true });
    }
    revealViewer();
  } catch (e) {
    console.warn('3D cataract module unavailable:', e);
    if (c3d.host !== host || await recoverStaleBuild(e) || c3d.host !== host) return;
    if (c3d.host) c3d.host.remove();
    c3d.host = null;
    c3d.controller = null;
    c3d.state = 'error';
    c3dSync();
  }
};
window.closeCataract3D = closeCataract3D;

// On a short phone the viewer is taller than the screen, and the fixed booking bar covers the bottom of it. Bring the
// viewer in as before (nearest edge, below the header), then make sure its playback controls end above the bar: otherwise
// the timeline sits under the bar and a tap meant for it lands on the "Call" link.
function revealViewer() {
  const stage = document.getElementById('cataract-3d-stage');
  const controls = c3d.host && c3d.host.querySelector('.csim-playbar');
  if (!stage || !controls) return;
  const top = (document.getElementById('site-header')?.offsetHeight || 68) + 16;
  const bar = document.getElementById('booking-bar');
  const floor = window.innerHeight - (bar && getComputedStyle(bar).display !== 'none' ? bar.offsetHeight : 0) - 8;
  const s = stage.getBoundingClientRect();
  let dy = s.top < top ? s.top - top : s.bottom > window.innerHeight ? Math.min(s.top - top, s.bottom - window.innerHeight) : 0;
  const overhang = controls.getBoundingClientRect().bottom - dy - floor;
  if (overhang > 0) dy += overhang;
  pageScrollTo(window.scrollY + dy, reducedMotion() ? 'auto' : 'smooth');
}

// Procedure simulators (lazy module src/surgical-sim — one shared engine for the six procedures other than cataract,
// which keeps its own simulator). Same contract as the cataract viewer: nothing downloads until the visitor presses
// Start (or reaches for the button), the host node lives outside the re-rendered markup, and leaving the page destroys
// the viewer and its WebGL context.
const SIM_SLUGS = new Set(['lens-implants', 'icl', 'laser-vision-correction', 'keratoconus-cxl', 'corneal-transplant', 'intravitreal-injections']);
const p3d = { host: null, controller: null, state: 'idle', slug: null }; // idle | loading | active | error
const P3D_COPY = {
  'lens-implants': ['العدسة المزروعة داخل العين، ثلاثية الأبعاد', 'The lens implant inside the eye, in 3D', 'شاهد أين توضع العدسة داخل محفظة العدسة الطبيعية، وكيف تختلف أنواعها في توزيع التركيز.', 'See where the implant sits inside the natural lens’s capsule, and how the types differ in sharing focus.'],
  icl: ['عدسة ICL داخل العين، ثلاثية الأبعاد', 'The ICL inside the eye, in 3D', 'شاهد مكان العدسة بين القزحية والعدسة الطبيعية التي تبقى في مكانها.', 'See where the lens sits, between the iris and the natural lens, which stays in place.'],
  'laser-vision-correction': ['تصحيح النظر بالليزر، ثلاثي الأبعاد', 'Laser vision correction, in 3D', 'قارن بين الفيمتوليزيك والتقشير السطحي والسمايل على نموذج للقرنية وطبقاتها.', 'Compare Femto-LASIK, PRK and SMILE on a model of the cornea and its layers.'],
  'keratoconus-cxl': ['القرنية المخروطية وتثبيت القرنية، ثلاثي الأبعاد', 'Keratoconus and cross-linking, in 3D', 'شاهد كيف يختلف شكل القرنية المخروطية، وفكرة تقوية ألياف القرنية بالتثبيت.', 'See how a keratoconic cornea differs in shape, and the idea behind strengthening its fibres with cross-linking.'],
  'corneal-transplant': ['زراعة القرنية، ثلاثية الأبعاد', 'Corneal transplant, in 3D', 'استكشف طبقات القرنية وكيف يستبدل كل نوع من الزراعة الطبقة المتضررة فقط أو القرنية كاملة السماكة.', 'Explore the corneal layers and how each type of transplant replaces only the damaged layer, or the full thickness.'],
  'intravitreal-injections': ['حقن العين، ثلاثية الأبعاد', 'Eye injections, in 3D', 'استكشف الجسم الزجاجي والشبكية والبقعة، وفكرة وصول الدواء إلى خلف العين.', 'Explore the vitreous, the retina and the macula, and the idea of medicine reaching the back of the eye.']
};

function renderProcedure3D(p) {
  const st = p3d.slug === p.slug ? p3d.state : 'idle';
  const c = P3D_COPY[p.slug];
  return `
  <section class="section section-stage section-stage-deep" id="procedure-3d" data-state="${st}" data-procedure="${p.slug}" aria-labelledby="procedure-3d-title">
    <div class="container p3d-grid">
      <div class="c3d-text">
        <p class="kicker"><span>${tr('تجربة تعليمية ثلاثية الأبعاد', 'Interactive 3D education')}</span></p>
        <h2 id="procedure-3d-title">${tr(c[0], c[1])}</h2>
        <p class="lede">${tr(c[2], c[3])}</p>
        <ul class="c3d-notes">
          <li>${icon('info', 18)}<span>${tr('نموذج تعليمي توضيحي جديد، بانتظار المراجعة الطبية من الطبيب.', 'A new illustrative model, awaiting the doctor’s medical review.')}</span></li>
          <li>${icon('alert', 18)}<span>${tr('لا يغني عن الاستشارة والفحص؛ تختلف تفاصيل كل حالة.', 'Not a substitute for a consultation; every case is different.')}</span></li>
        </ul>
        <div class="c3d-actions">
          <button type="button" class="btn btn-light btn-lg" id="procedure-3d-start" data-act="start-p3d" ${st === 'loading' ? 'aria-busy="true"' : ''}>
            ${icon('play', 20)}<span class="btn-label">${st === 'loading' ? tr('جارٍ التحميل…', 'Loading…') : tr('ابدأ التجربة ثلاثية الأبعاد', 'Start the 3D experience')}</span>
          </button>
          <p class="c3d-status" role="status">${st === 'error' ? tr('تعذر تحميل التجربة ثلاثية الأبعاد على هذا الجهاز. يمكنك المحاولة مرة أخرى.', 'The 3D experience could not load on this device. You can try again.') : ''}</p>
        </div>
      </div>
      <div class="c3d-stage p3d-stage" id="procedure-3d-stage" ${st === 'active' || st === 'loading' ? '' : 'hidden'} aria-label="${tr('التجربة ثلاثية الأبعاد', '3D experience')}" role="region"></div>
    </div>
  </section>`;
}

function p3dSync() {
  const sec = document.getElementById('procedure-3d');
  if (!sec || sec.dataset.procedure !== p3d.slug) return;
  sec.dataset.state = p3d.state;
  const stage = document.getElementById('procedure-3d-stage');
  const btn = document.getElementById('procedure-3d-start');
  const status = sec.querySelector('.c3d-status');
  if (p3d.state === 'active' || p3d.state === 'loading') document.getElementById('site-header')?.classList.remove('is-hidden');
  if (stage) {
    stage.hidden = !(p3d.state === 'active' || p3d.state === 'loading');
    if (p3d.host && p3d.host.parentNode !== stage) stage.appendChild(p3d.host);
  }
  if (btn) {
    if (p3d.state === 'loading') btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
    const label = btn.querySelector('.btn-label');
    if (label) label.textContent = p3d.state === 'loading' ? tr('جارٍ التحميل…', 'Loading…') : tr('ابدأ التجربة ثلاثية الأبعاد', 'Start the 3D experience');
  }
  if (status) status.textContent = p3d.state === 'error' ? tr('تعذر تحميل التجربة ثلاثية الأبعاد على هذا الجهاز. يمكنك المحاولة مرة أخرى.', 'The 3D experience could not load on this device. You can try again.') : '';
}

function closeProcedure3D(refocus = true) {
  const ctrl = p3d.controller;
  p3d.controller = null;
  try { if (ctrl) ctrl.destroy(); } catch (e) { /* already torn down */ }
  if (p3d.host) p3d.host.remove();
  p3d.host = null;
  p3d.state = 'idle';
  p3dSync();
  const btn = document.getElementById('procedure-3d-start');
  if (btn && refocus !== false) btn.focus({ preventScroll: true });
}

function p3dWarm() {
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return;
  loadChunk('surgical-sim', () => import('./src/surgical-sim/index.js')).catch(() => {});
}
function p3dWatchWarm() {
  const btn = document.getElementById('procedure-3d-start');
  if (!btn) return;
  for (const type of ['pointerenter', 'touchstart', 'focus']) btn.addEventListener(type, p3dWarm, { once: true, passive: true });
}

window.startProcedure3D = async function () {
  const sec = document.getElementById('procedure-3d');
  const slug = sec && sec.dataset.procedure;
  if (!slug || !SIM_SLUGS.has(slug)) return;
  if (p3d.slug === slug && (p3d.state === 'loading' || p3d.state === 'active')) return;
  if (p3d.controller || p3d.host) closeProcedure3D(false);
  p3d.slug = slug;
  p3d.state = 'loading';
  const host = p3d.host = document.createElement('div');
  host.className = 'c3d-host p3d-host';
  p3dSync();
  try {
    const mod = await loadChunk('surgical-sim', () => import('./src/surgical-sim/index.js'));
    if (p3d.host !== host) return;
    const ctrl = await mod.mount(host, { procedure: slug, lang: currentLang, theme: resolvedTheme(), reducedMotion: reducedMotion() });
    if (p3d.host !== host) { ctrl && ctrl.destroy && ctrl.destroy(); return; }
    p3d.controller = ctrl;
    p3d.state = 'active';
    ctrl.setLang(currentLang);
    ctrl.setTheme(resolvedTheme());
    ctrl.on('close', () => closeProcedure3D());
    window.__procedureSim = ctrl;
    const hadFocus = document.activeElement === document.getElementById('procedure-3d-start') || document.activeElement === document.body;
    p3dSync();
    if (hadFocus && p3d.host) { const t = p3d.host.querySelector('.ssim-play:not(:disabled), .ssim-stage'); if (t) t.focus({ preventScroll: true }); }
    const stage = document.getElementById('procedure-3d-stage');
    if (stage) {
      const top = (document.getElementById('site-header')?.offsetHeight || 68) + 12;
      const r = stage.getBoundingClientRect();
      if (r.top < top || r.top > window.innerHeight * 0.4) pageScrollTo(window.scrollY + r.top - top, reducedMotion() ? 'auto' : 'smooth');
    }
  } catch (e) {
    console.warn('procedure 3D module unavailable:', e);
    if (p3d.host !== host || await recoverStaleBuild(e) || p3d.host !== host) return;
    if (p3d.host) p3d.host.remove();
    p3d.host = null; p3d.controller = null; p3d.state = 'error';
    p3dSync();
  }
};
window.closeProcedure3D = closeProcedure3D;

// /surgical-education/
function renderSurgicalEducationPage() {
  return `
    ${pageHero({
      kicker: tr('التثقيف الجراحي', 'Surgical education'),
      title: tr('جراحة الماء الأبيض، كما تحدث داخل العين', 'Cataract surgery, as it happens inside the eye'),
      lede: tr('تجربة ثلاثية الأبعاد تشرح المراحل الرئيسية للعملية بلغة واضحة. ابدأها عندما تكون مستعداً؛ تُحمَّل فقط عند الضغط على زر البدء.', 'A 3D walkthrough of the main stages of the operation, in plain language. Start it when you are ready; it only loads when you press start.')
    })}
    ${renderCataract3D(false)}
    <section class="section" id="stages" aria-labelledby="stages-title">
      <div class="container stages-grid">
        <div>
          ${sectionHead('', tr('المراحل الرئيسية', 'The main stages'), tr('أربع خطوات في دقائق قليلة', 'Four steps, usually in a short procedure'),
            tr('ملخص مكتوب لما تعرضه التجربة ثلاثية الأبعاد. تختلف التفاصيل بحسب حالة كل عين.', 'A written summary of what the 3D walkthrough shows. Details differ from eye to eye.'), { id: 'stages-title' })}
        </div>
        <ol class="steps steps-lg">
          ${SURGERY_STAGES[currentLang].map(([t, d], i) => `<li><span class="step-num" aria-hidden="true">${i + 1}</span><div><h3>${t}</h3><p>${d}</p></div></li>`).join('')}
        </ol>
      </div>
      <div class="container">
        <aside class="library-note">
          ${icon('book', 22)}
          <p>${tr('التحضير والتعافي والمخاطر بالتفصيل: ', 'Preparation, recovery and risks in detail: ')}<a href="${pageHref(currentLang, 'cataract-surgery')}" data-nav class="text-link">${L(procedureBySlug('cataract-surgery').name)}</a>&nbsp;· <a href="${P('education')}#surgery-journey" data-nav class="text-link">${L(guideBy('surgery-journey').title)}</a>&nbsp;· <a href="${P('lens-lab')}" data-nav class="text-link">${tr('مختبر العدسات', 'The Lens Lab')}</a></p>
        </aside>
      </div>
    </section>
    ${renderClosing('surgical-education')}`;
}

// ============================================================
// /education/ — the medical education library
// ============================================================
function renderQuestionnaireCard() {
  const steps = QUESTIONNAIRE[currentLang];
  if (qCompleted) {
    const blocks = questionnaireResult(qAnswers, currentLang);
    return `
      <div class="questionnaire">
        <div class="q-result" role="status">
          <p class="q-step-label">${tr('الملخص', 'Summary')}</p>
          <h3>${tr('ملخص أولوياتك البصرية جاهز', 'Your discussion summary is ready')}</h3>
          <p class="q-desc">${tr('بناءً على إجاباتك، هذه محاور يُستحسن مناقشتها خلال الاستشارة:', 'Based on your answers, these are topics worth raising in your consultation:')}</p>
          <ol class="q-result-list">
            ${blocks.map(b => `<li class="q-result-item" data-block="${b.id}"><h4>${b.title}</h4><p>${b.text}</p></li>`).join('')}
          </ol>
          <div class="q-actions">
            <a ${bookAttrs()} class="btn btn-primary" data-cta="book"><span class="btn-label">${tr('احجز موعد الفحص', 'Book an examination')}</span></a>
            <a href="${getWhatsAppUrl(tr('مرحباً، أجريت استبيان نمط الحياة البصري على الموقع وأرغب بالاستفسار عن حجز موعد مع د. معن البري.', 'Hello, I completed the visual lifestyle questionnaire on the website and would like to ask about an appointment with Dr. Maan Al Barry.'))}" ${EXT} class="btn btn-whatsapp" data-cta="whatsapp">${glyph('whatsapp')}<span>${tr('واتساب', 'WhatsApp')}</span></a>
            <button type="button" class="btn btn-quiet" data-act="print">${tr('اطبع الملخص', 'Print the summary')}</button>
            <button type="button" class="btn btn-quiet" data-act="q-restart">${tr('إعادة الاستبيان', 'Restart')}</button>
          </div>
          <p class="q-safety"><strong>${tr('تنبيه:', 'Note:')}</strong> ${tr('هذا الملخص تثقيفي فقط ولا يمثل تشخيصاً أو وصفة لنوع عدسة. القرار الطبي يتخذه الاستشاري بعد الفحص المباشر.', 'This summary is educational only and is not a diagnosis or a lens prescription. Treatment decisions follow an in-person examination.')}</p>
        </div>
      </div>`;
  }
  const cur = steps[currentQStep];
  return `
    <div class="questionnaire">
      <div class="q-progress" aria-hidden="true">${steps.map((_, i) => `<span class="step ${i < currentQStep ? 'done' : ''} ${i === currentQStep ? 'current' : ''}"></span>`).join('')}</div>
      <p class="q-step-label">${tr(`الخطوة ${currentQStep + 1} من 4`, `Step ${currentQStep + 1} of 4`)}</p>
      <h3 class="q-question">${cur.question}</h3>
      <p class="q-desc">${cur.desc}</p>
      <div class="q-options" role="group" aria-label="${cur.question}">
        ${cur.options.map((opt, i) => `<button type="button" class="q-option ${qAnswers[currentQStep] === i ? 'selected' : ''}" aria-pressed="${qAnswers[currentQStep] === i}" data-act="q-option" data-arg="${i}"><span class="q-radio" aria-hidden="true"></span><span>${opt}</span></button>`).join('')}
      </div>
      <div class="q-nav">
        ${currentQStep > 0 ? `<button type="button" class="btn btn-quiet btn-sm" data-act="q-prev">${tr('السابق', 'Previous')}</button>` : '<span></span>'}
        <button type="button" class="btn btn-primary btn-sm" data-act="q-next" ${qAnswers[currentQStep] === undefined ? 'disabled' : ''}>
          ${currentQStep < steps.length - 1 ? tr('التالي', 'Next') : tr('عرض الملخص', 'View summary')}
        </button>
      </div>
    </div>`;
}

function guideArticle(g, i) {
  return educationalGuide({
    id: g.id, number: i + 1, title: L(g.title), summary: L(g.summary), sections: g.sections[currentLang],
    moreHref: pageHref(currentLang, g.slug), moreLabel: `${tr('الدليل الكامل للإجراء', 'Full procedure guide')}: ${L(procedureBySlug(g.slug).name)}`
  });
}

function redFlagsCard() {
  return `
        <aside class="red-flags" id="red-flags" aria-labelledby="red-flags-title">
          <h2 id="red-flags-title">${icon('alert', 20)}<span>${L(RED_FLAGS.title)}</span></h2>
          <ul>${RED_FLAGS.items[currentLang].map(t => `<li>${t}</li>`).join('')}</ul>
          <p>${L(RED_FLAGS.action)}</p>
        </aside>`;
}

function eduToc() {
  const items = [...GUIDES.map(g => [g.id, L(g.title)]), ['questionnaire', tr('استبيان نمط الحياة البصري', 'Visual lifestyle questionnaire')], ['red-flags', L(RED_FLAGS.title)], ['more-questions', tr('أسئلة شائعة', 'Common questions')]];
  return items.map(([id, t], i) => `<li><a href="${hereHref(id)}" data-nav data-spy="${id}"><span class="toc-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span>${t}</span></a></li>`).join('');
}
function renderEducationPage() {
  return `
    ${pageHero({
      kicker: tr('مكتبة التثقيف الصحي', 'Patient education library'),
      title: tr('افهم عينك قبل موعدك', 'Understand your eye before your visit'),
      lede: tr('أدلة مبسّطة، واستبيان يرتب أولوياتك قبل الاستشارة، وعلامات تستوجب رعاية عاجلة. محتوى توعوي عام بانتظار مراجعة د. معن، ولا يغني عن الفحص.', 'Plain-language guides, a questionnaire that organises your priorities before the consultation, and the warning signs that need urgent care. General education pending Dr. Maan’s review; it does not replace an examination.')
    })}
    <section class="section" id="guides" aria-labelledby="guides-title">
      <div class="container edu-library">
        <nav class="edu-toc" aria-label="${tr('في هذه الصفحة', 'On this page')}">
          <p class="toc-k">${tr('في هذه الصفحة', 'On this page')}</p>
          <ol>${eduToc()}</ol>
        </nav>
        <details class="toc-m edu-toc-m">
          <summary><span>${tr('في هذه الصفحة', 'On this page')}</span><span class="toc-m-n" aria-hidden="true"><bdi dir="ltr">0${GUIDES.length + 3}</bdi></span></summary>
          <nav aria-label="${tr('في هذه الصفحة (قائمة مختصرة)', 'On this page (compact)')}"><ol>${eduToc()}</ol></nav>
        </details>
        <div class="edu-main">
          <h2 class="sub-title" id="guides-title">${tr('الأدلة', 'Guides')}</h2>
          ${GUIDES.map(guideArticle).join('')}
        </div>
      </div>
    </section>

    <section class="section section-band" id="education" aria-labelledby="q-title">
      <div class="container">
        <div class="q-layout" id="questionnaire">
          <div class="q-intro fade-in">
            <p class="kicker"><span>${tr('استبيان نمط الحياة البصري', 'Visual lifestyle questionnaire')}</span></p>
            <h2 id="q-title">${tr('أربعة أسئلة قبل موعدك', 'Four questions before your visit')}</h2>
            <p>${tr('أداة تثقيفية تساعدك على ترتيب أولوياتك اليومية قبل جلسة الفحص والاستشارة، وتعرض ملخصاً بحسب إجاباتك. لا تُحفظ إجاباتك ولا تُرسل.', 'An educational tool that organises your daily priorities before the consultation and shows a summary based on your answers. Your answers are not stored or sent.')}</p>
          </div>
          <div id="questionnaire-card-container" class="fade-in">${renderQuestionnaireCard()}</div>
        </div>
      </div>
    </section>

    <section class="section" id="safety" aria-label="${tr('السلامة والأسئلة', 'Safety and questions')}">
      <div class="container safety-grid">
        ${redFlagsCard()}
        <div id="more-questions">
          <h2 class="sub-title">${tr('أسئلة شائعة', 'Common questions')}</h2>
          <ul class="link-list">
            <li><a href="${pageHref()}#faq" data-nav>${tr('أسئلة عامة عن د. معن والعيادة والحجز', 'General questions about Dr. Maan, the clinic and booking')}${icon('arrow', 16)}</a></li>
            ${PROCEDURES.map(p => `<li><a href="${pageHref(currentLang, p.slug)}#p-faq" data-nav>${tr('أسئلة عن ', 'Questions about ')}${L(p.name)}${icon('arrow', 16)}</a></li>`).join('')}
          </ul>
        </div>
      </div>
    </section>
    ${renderClosing('education')}`;
}

// ============================================================
// /clinic/ — clinic & booking
// ============================================================
function renderClinicPage() {
  return `
    ${pageHero({
      kicker: tr('العيادة والحجز', 'Clinic & booking'),
      title: tr('موعدك مع د. معن البري', 'Your appointment with Dr. Maan Al Barry'),
      lede: tr(`يستقبل د. معن مراجعيه في ${D.clinic.name.ar}، طريق المطار. ثلاث طرق للحجز، ومواعيد ثابتة، وخطوات واضحة للزيارة.`, `Dr. Maan sees patients at ${D.clinic.name.en}, Airport Road. Three ways to book, regular hours and a clear visit pathway.`)
    })}
    <section class="section" id="clinic" aria-labelledby="ways-title">
      <h2 class="sr-only" id="ways-title">${tr('طرق الحجز', 'Ways to book')}</h2>
      <div class="container clinic-grid">
        ${bookingWays()}
        <div class="clinic-side">${visitFacts({ map: true })}</div>
      </div>
    </section>
    <section class="section section-band" id="visit" aria-labelledby="visit-title">
      <div class="container">
        ${sectionHead('', tr('زيارتك', 'Your visit'), tr('من الفحص إلى المتابعة', 'From examination to follow-up'),
          tr('أربع خطوات واضحة. لا تحتاج إلى معرفة اسم الإجراء مسبقاً؛ يبدأ كل شيء بفحص شامل.', 'Four clear steps. You do not need to know the procedure name in advance; everything starts with a full examination.'), { cls: 'section-head-split', id: 'visit-title' })}
        <ol class="pathway fade-in">
          ${VISIT.map((s, i) => `<li class="path-step"><span class="path-num" aria-hidden="true">${i + 1}</span><h3>${L(s)[0]}</h3><p>${L(s)[1]}</p></li>`).join('')}
        </ol>
        <div class="assess fade-in">
          <h3 class="sub-title">${tr('قبل أي إجراء: الفحوصات الأساسية', 'Before any procedure: the core assessments')}</h3>
          <ul class="tech-grid" aria-label="${tr('الفحوصات', 'Assessments')}">
            ${ASSESSMENTS.map((a, i) => `<li class="tech-item"><span class="tech-num" aria-hidden="true">${i + 1}</span><h4>${L(a)[0]}</h4><p>${L(a)[1]}</p></li>`).join('')}
          </ul>
        </div>
        <p class="bring">${icon('info', 18)}<span>${tr('أحضر معك: النظارة الحالية أو العدسات اللاصقة، وأي تقارير أو صور فحوصات سابقة، وقائمة بأدويتك.', 'Bring: your current glasses or contact lenses, any previous reports or scans, and a list of your medicines.')}</span></p>
      </div>
    </section>
    ${renderClosing('clinic')}`;
}

// Closing booking band (section pages and procedure pages).
function renderClosing(key) {
  return contactCta({
    titleId: `closing-title-${key}`,
    kicker: tr('مغربي المدينة المنورة · طريق المطار', 'Magrabi Madinah · Airport Road'),
    title: tr('موعدك مع د. معن البري يبدأ بخطوة', 'Your appointment with Dr. Maan starts here'),
    actions: [
      `<a ${bookAttrs()} class="btn btn-light btn-lg" data-cta="book"><span class="btn-label">${tr('احجز موعداً', 'Book appointment')}</span>${icon('arrow', 18)}</a>`,
      `<a href="${getWhatsAppUrl()}" ${EXT} class="btn btn-whatsapp btn-lg" data-cta="whatsapp">${glyph('whatsapp')}<span>${tr('واتساب العيادة', 'Clinic WhatsApp')}</span></a>`,
      `<a href="${D.clinic.mapUrl}" ${EXT} class="btn btn-ghost-light btn-lg">${icon('pin', 18)}<span>${tr('موقع المستشفى', 'Hospital location')}</span></a>`
    ]
  });
}

// ============================================================
// PROCEDURE PAGE — /procedures/<slug>/ and /en/procedures/<slug>/
// ============================================================
const PROC_SECTIONS = [
  ['anatomy', 'التشريح: أين يحدث الإجراء؟', 'Anatomy: where it happens'],
  ['purpose', 'الهدف من الإجراء', 'What it is for'],
  ['types', 'الأنواع والخيارات', 'Types and options'],
  ['candidates', 'لمن قد يكون مناسباً؟', 'Who may be considered'],
  ['steps', 'ماذا يحدث؟ شرح مبسّط', 'What happens, in plain words'],
  ['benefits', 'الفوائد والحدود', 'Benefits and limitations'],
  ['risks', 'المخاطر والمضاعفات المحتملة', 'Risks and possible complications'],
  ['recovery', 'التعافي', 'Recovery'],
  ['faq', 'أسئلة شائعة', 'Questions']
];

function reviewStatus(cls = '') {
  return `<p class="review-status ${cls}" role="note">${icon('draft', 18)}<span><strong>${tr('حالة المراجعة الطبية:', 'Medical review status:')}</strong> ${tr('مسودة بانتظار مراجعة د. معن', 'draft pending review by Dr. Maan')}</span></p>`;
}

function renderProcedurePage(p) {
  const c = PROC && PROC.CONTENT[p.slug] ? PROC.CONTENT[p.slug][currentLang] : null;
  const g = groupOf(p.group);
  const idx = PROCEDURES.indexOf(p);
  const sim3d = p.simulator ? 'cataract-3d' : SIM_SLUGS.has(p.slug) ? 'procedure-3d' : null;
  const sections = c ? PROC_SECTIONS.filter(([id]) => id !== 'types' || c.types) : [];
  const num = id => String(sections.findIndex(s => s[0] === id) + 1).padStart(2, '0');
  const list = (items, cls = '') => `<ul class="bullets ${cls}">${items.map(t => `<li>${t}</li>`).join('')}</ul>`;
  const sec = (id, inner, cls = '') => {
    const s = PROC_SECTIONS.find(x => x[0] === id);
    return `<section class="proc-sec ${cls}" id="p-${id}" aria-labelledby="p-${id}-h"><span class="sec-n" aria-hidden="true">${num(id)}</span><h2 id="p-${id}-h">${tr(s[1], s[2])}</h2>${inner}</section>`;
  };
  const tocLinks = () => `${sections.map(([id, ar, en]) => `<li><a href="${hereHref(`p-${id}`)}" data-nav data-spy="p-${id}"><span class="toc-n" aria-hidden="true">${num(id)}</span><span>${tr(ar, en)}</span></a></li>`).join('')}${sim3d ? `<li class="toc-3d"><a href="${hereHref(sim3d)}" data-nav data-spy="${sim3d}"><span class="toc-n" aria-hidden="true"><bdi dir="ltr">3D</bdi></span><span>${tr('التجربة ثلاثية الأبعاد', '3D walkthrough')}</span></a></li>` : ''}`;
  // Cataract recovery: the post-operative photograph restored from R5 (matrix I8; origin to be confirmed by the owner).
  const phaco = p.slug === 'cataract-surgery' ? `<figure class="proc-photo"><img src="images/surgery-phaco.jpg" width="512" height="279" loading="lazy" decoding="async" alt="${tr('قطرات العين ونظارة واقية ونشرة إرشادات على طاولة معقمة: أدوات شائعة بعد جراحة الماء الأبيض', 'Eye drops, protective glasses and an instruction leaflet on a sterile drape: common items after cataract surgery')}"><figcaption class="fig-cap"><span>${tr('أدوات شائعة بعد العملية: القطرات الموصوفة، ونظارة واقية، وتعليمات مكتوبة.', 'Common items after surgery: the prescribed drops, protective glasses and written instructions.')}</span></figcaption></figure>` : '';
  const loupe = c ? magnifier(p) : '';
  const body = !c ? `<p class="proc-loading" role="status">${tr('جارٍ تحميل المحتوى…', 'Loading content…')}</p>` : `
        ${sec('anatomy', `<div class="anat${loupe ? ' has-loupe' : ''}"><div class="anat-text"><p>${c.anatomy.text}</p><dl class="anat-parts">${c.anatomy.parts.map(([t, d], i) => `<div><dt><span class="anat-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></div>${loupe}</div>`, 'proc-sec-wide')}
        ${sec('purpose', `<p class="proc-p-lg">${c.purpose}</p>`)}
        ${c.types ? sec('types', `<ul class="types">${c.types.map(([n, code, d]) => `<li class="type"><p class="type-code"><bdi dir="ltr">${code}</bdi></p><h3>${n}</h3><p>${d}</p></li>`).join('')}</ul>${p.slug === 'lens-implants' || p.slug === 'cataract-surgery' ? `<p class="proc-note">${icon('lens', 18)}<span>${tr('قارن العدسات مسافةً بمسافة في ', 'Compare lenses distance by distance in the ')}<a href="${P('lens-lab')}" data-nav class="text-link">${tr('مختبر الرؤية والعدسات', 'Vision & Lens Lab')}</a></span></p>` : ''}`) : ''}
        ${sec('candidates', `${list(c.candidates, 'bullets-check')}${p.slug === 'lens-implants' || p.slug === 'cataract-surgery' ? ocularSurfaceNote() : ''}<p class="proc-note">${icon('info', 18)}<span>${tr('اعتبارات عامة فقط؛ يحدد الطبيب الملاءمة بعد فحص عينك.', 'General considerations only; suitability is decided by your doctor after examining your eye.')}</span></p>`)}
        ${sec('steps', `<ol class="steps">${c.steps.map((t, i) => `<li><span class="step-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><p>${t}</p></li>`).join('')}</ol>`)}
        ${sec('benefits', `<div class="two-col"><div class="pane pane-pos"><h3>${icon('check', 18)}${tr('الفوائد المحتملة', 'Possible benefits')}</h3>${list(c.benefits)}</div><div class="pane"><h3>${icon('minus', 18)}${tr('الحدود', 'Limitations')}</h3>${list(c.limitations)}</div></div>`)}
        ${sec('risks', `${list(c.risks)}<p class="proc-note proc-note-alert">${icon('alert', 18)}<span>${tr('تواصل مع العيادة فوراً عند ألم متزايد، أو احمرار شديد، أو تراجع مفاجئ في الرؤية.', 'Contact the clinic at once for increasing pain, marked redness or a sudden drop in vision.')}</span></p>`)}
        ${sec('recovery', `${list(c.recovery)}${phaco}`)}
        ${sec('faq', faqList(c.faq, 'pfaq'))}
        <aside class="proc-sources">
          <h2 class="sub-title">${tr('المصادر والمراجعة', 'Sources and review')}</h2>
          <p>${tr('معلومات توعوية عامة أُعدت من مصادر طبية للمرضى، ولا تغني عن الفحص والاستشارة:', 'General patient education prepared from these patient-information sources; it does not replace an examination:')}</p>
          <ul>${(PROC.SOURCES[p.slug] || []).map(([label, url]) => `<li><a href="${url}" ${EXT} class="text-link">${label}${icon('external', 14)}</a></li>`).join('')}</ul>
          ${reviewStatus()}
        </aside>`;
  const related = p.related.map(procedureBySlug).filter(Boolean);
  return `
  <article class="proc-page" data-slug="${p.slug}">
    <header class="proc-hero">
      <div class="container">
        ${crumbs(breadcrumbFor(currentLang, p.slug))}
        <div class="proc-hero-grid">
          <div class="proc-hero-text">
            <p class="eyebrow"><bdi dir="ltr" class="eyebrow-n">${plateCode(idx)}</bdi><span class="eyebrow-sep" aria-hidden="true"></span><span>${L(g)}</span></p>
            <h1 class="proc-title">${L(p.name)}</h1>
            <p class="proc-lede">${c ? c.intro : L(p.summary)}</p>
            ${reviewStatus('review-status-hero')}
            <div class="proc-cta">
              <a ${bookAttrs()} class="btn btn-primary btn-lg" data-cta="book"><span class="btn-label">${tr('احجز استشارة مع د. معن', 'Book a consultation with Dr. Maan')}</span></a>
              <a href="${getWhatsAppUrl()}" ${EXT} class="btn btn-whatsapp btn-lg" data-cta="whatsapp">${glyph('whatsapp')}<span>${tr('اسأل عبر واتساب', 'Ask on WhatsApp')}</span></a>
            </div>
            ${sim3d ? `<p class="proc-3d-jump"><a href="${hereHref(sim3d)}" data-nav class="link-quiet">${icon('cube', 18)}<span>${tr('شاهد شرح العملية ثلاثي الأبعاد', 'Watch the 3D walkthrough')}</span></a></p>` : ''}
          </div>
        </div>
      </div>
      <div class="container plate-wrap">
        ${plateFigure(p, idx, { priority: true, sizes: '(min-width: 1400px) 1312px, 100vw' })}
      </div>
    </header>

    <div class="container proc-layout">
      ${c ? `<nav class="proc-toc" aria-label="${tr('في هذه الصفحة', 'On this page')}">
        <p class="toc-k">${tr('في هذه الصفحة', 'On this page')}</p>
        <ol>${tocLinks()}</ol>
      </nav>
      <details class="toc-m">
        <summary><span>${tr('في هذه الصفحة', 'On this page')}</span><span class="toc-m-n" aria-hidden="true"><bdi dir="ltr">${String(sections.length).padStart(2, '0')}</bdi></span></summary>
        <nav aria-label="${tr('في هذه الصفحة (قائمة مختصرة)', 'On this page (compact)')}"><ol>${tocLinks()}</ol></nav>
      </details>` : ''}
      <div class="proc-body">${body}</div>
    </div>

    ${p.simulator ? renderCataract3D(true) : ''}
    ${SIM_SLUGS.has(p.slug) ? renderProcedure3D(p) : ''}

    <section class="section section-band proc-related" aria-labelledby="related-title">
      <div class="container">
        <header class="section-head section-head-split"><p class="kicker"><span>${tr('تابع القراءة', 'Keep reading')}</span></p><h2 id="related-title">${tr('إجراءات ذات صلة', 'Related procedures')}</h2></header>
        ${procedureGallery({ cls: 'related-grid', cards: related.map(r => procCard(r, { compact: true })) })}
        <p class="related-more">${quietLink(P('procedures'), tr('جميع الإجراءات', 'All procedures'))}</p>
      </div>
    </section>

    ${contactCta({
      cls: 'proc-book', titleId: 'proc-book-title',
      kicker: tr('الخطوة التالية', 'Next step'),
      title: tr(`ناقش ${p.name.ar} مع د. معن البري`, `Discuss ${p.name.en.toLowerCase().startsWith('icl') ? p.name.en : p.name.en.charAt(0).toLowerCase() + p.name.en.slice(1)} with Dr. Maan Al Barry`),
      sub: tr('يبدأ كل قرار علاجي بفحص شامل لعينك.', 'Every treatment decision starts with a full examination of your eye.'),
      actions: [
        `<a ${bookAttrs()} class="btn btn-light btn-lg" data-cta="book"><span class="btn-label">${tr('احجز موعداً', 'Book appointment')}</span>${icon('arrow', 18)}</a>`,
        `<a href="tel:${C.clinicDirect.tel}" class="btn btn-ghost-light btn-lg" data-cta="call">${icon('phone', 18)}<span><bdi dir="ltr">${C.clinicDirect.display}</bdi></span></a>`,
        `<a href="${D.clinic.mapUrl}" ${EXT} class="btn btn-ghost-light btn-lg">${icon('pin', 18)}<span>${tr('موقع المستشفى', 'Hospital location')}</span></a>`
      ]
    })}
  </article>`;
}

// --- FOOTER ---
// One compact block in three tiers (owner feedback 2026-12-17: the old footer was crowded and long):
//   1. who and how to book: short name, specialty, social channels; online booking + the clinic's direct line and WhatsApp
//   2. the site's published pages (one link to the procedures overview, not every procedure) and the verified contact,
//      hours and location
//   3. the medical notices, copyright, official profiles and (for returning visitors only) the preferences reset.
// Phones (< 640 px) keep only "Book online" in tier 1 (the sticky booking bar has call and WhatsApp); the clinic's direct
// number is then a tel: link in the contact block (.footer-direct, hidden from 640 px where the booking group shows it).
// Phones also fold the page links behind a native <details> (V5). The links are its siblings, not its content: CSS hides them
// while it is closed, and from 640 px hides the disclosure instead. So every browser shows the links on wide screens, and the
// disclosure needs no script.
// Every value comes from doctor-data.js; every page link comes from the section registry. Pure HTML: works prerendered.
function renderFooter() {
  const NEW_TAB = `<span class="sr-only">${tr(' (يفتح في نافذة جديدة)', ' (opens in a new tab)')}</span>`;
  const cd = C.clinicDirect;
  return `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-top">
        <div class="footer-brand">
          <p class="footer-name">${L(D.identity.shortName)}</p>
          <p class="footer-title">${L(D.identity.title).split(' (')[0]}<span aria-hidden="true"> · </span>${L(D.identity.specialty)}</p>
          <div class="social-row footer-social" role="group" aria-label="${tr('حسابات د. معن', 'Dr. Maan’s channels')}">
            <a href="${D.social.instagram}" ${EXT} class="icon-btn" aria-label="Instagram">${glyph('instagram')}</a>
            <a href="${D.social.twitter}" ${EXT} class="icon-btn" aria-label="X (Twitter)">${glyph('x', 16)}</a>
            <a href="${D.social.youtube}" ${EXT} class="icon-btn" aria-label="YouTube">${glyph('youtube')}</a>
          </div>
        </div>
        <div class="footer-book" role="group" aria-labelledby="footer-book-title">
          <p class="footer-k" id="footer-book-title">${tr('احجز موعدك مع د. معن', 'Book an appointment with Dr. Maan')}</p>
          <div class="footer-actions">
            <a ${bookAttrs()} class="btn btn-primary footer-act-book" data-cta="book">${icon('calendar', 18)}<span class="btn-label">${tr('الحجز الإلكتروني', 'Book online')}</span>${__FLAG_BOOKING__ ? '' : NEW_TAB}</a>
            <a href="tel:${cd.tel}" class="btn btn-quiet footer-act-call" data-cta="call" aria-label="${tr(`اتصال بعيادة د. معن ${cd.display}`, `Call Dr. Maan’s clinic ${cd.display}`)}">${icon('phone', 18)}<bdi dir="ltr">${cd.display}</bdi></a>
            <a href="${getWhatsAppUrl()}" ${EXT} class="btn btn-whatsapp footer-act-wa" data-cta="whatsapp" aria-label="${tr('واتساب عيادة د. معن (يفتح في نافذة جديدة)', 'WhatsApp Dr. Maan’s clinic (opens in a new tab)')}">${glyph('whatsapp', 18)}<span>${tr('واتساب', 'WhatsApp')}</span></a>
          </div>
          <p class="footer-note">${tr('الخط المباشر لعيادة د. معن · اتصال وواتساب', 'Dr. Maan’s direct clinic line · calls and WhatsApp')}</p>
        </div>
      </div>

      <div class="footer-grid">
        <nav class="footer-col footer-nav" aria-label="${tr('صفحات الموقع', 'Site pages')}">
          <h3>${tr('صفحات الموقع', 'Site pages')}</h3>
          <details class="footer-more"><summary>${tr('صفحات الموقع', 'Site pages')}${icon('chevron', 18)}</summary></details>
          <a href="${pageHref()}" data-nav>${tr('الرئيسية', 'Home')}</a>
          ${footerNav().map(s => `<a href="${P(s.id)}" data-nav>${L(s.title)}</a>`).join('')}
        </nav>
        <div class="footer-col footer-contact">
          <h3>${tr('التواصل والموقع', 'Contact & location')}</h3>
          <p class="footer-row footer-row-tel footer-direct"><span class="footer-row-k">${tr('عيادة د. معن · اتصال وواتساب', 'Dr. Maan’s clinic · calls & WhatsApp')}</span>
            <span class="footer-tels"><a href="tel:${cd.tel}" data-cta="call"><bdi dir="ltr">${cd.display}</bdi></a></span></p>
          <p class="footer-row footer-row-tel"><span class="footer-row-k">${tr('مركز اتصال مغربي', 'Magrabi contact center')}</span>
            <span class="footer-tels"><a href="tel:${C.callCenter.tel}" data-cta="call"><bdi dir="ltr">${C.callCenter.display}</bdi></a><span aria-hidden="true">·</span><a href="tel:${C.callCenterShort.tel}" data-cta="call"><bdi dir="ltr">${C.callCenterShort.display}</bdi></a></span></p>
          <p class="footer-row"><span class="footer-row-k">${tr('مواعيد العيادة', 'Clinic hours')}</span><span>${L(D.clinic.workingHours)}</span></p>
          <div class="footer-row footer-row-place"><span class="footer-row-k">${tr('الموقع', 'Location')}</span>
            <span class="footer-place"><span class="footer-addr">${L(D.clinic.name)}<br>${L(D.clinic.address)}</span><a href="${D.clinic.mapUrl}" ${EXT} class="footer-map">${icon('pin', 18)}<span>${tr('الاتجاهات على خرائط جوجل', 'Directions on Google Maps')}</span>${icon('external', 14)}${NEW_TAB}</a></span></div>
        </div>
      </div>

      <div class="footer-notices">
        <p class="footer-disclaimer"><strong>${tr('إخلاء مسؤولية طبي:', 'Medical disclaimer:')}</strong> ${L(DISCLAIMER)}</p>
        <p class="footer-disclaimer"><strong>${tr('عن المحتوى التثقيفي:', 'About the educational content:')}</strong> ${tr('الأدلة والأدوات التفاعلية توضيحية، أُعدت من مصادر طبية للمرضى وهي بانتظار مراجعة د. معن، ولا تتنبأ بنتيجة عينك.', 'Guides and interactive tools are educational illustrations from patient-information sources, pending Dr. Maan’s review; they do not predict your own result.')}</p>
      </div>

      <div class="footer-bottom">
        <p>© <span data-current-year>${new Date().getFullYear()}</span> ${L(D.identity.name)} — ${tr('جميع الحقوق محفوظة', 'All rights reserved')}</p>
        <p class="footer-links">
          <span class="footer-links-set"><a href="${P('privacy')}" data-nav>${tr('الخصوصية', 'Privacy')}</a>
          <a href="${D.social.magrabiProfile}" ${EXT}>${tr('الملف الطبي في مغربي', 'Magrabi profile')}</a>
          <a href="${D.social.taibahProfile}" ${EXT}>${tr('ملف جامعة طيبة', 'Taibah University profile')}</a></span>
        </p>
      </div>
    </div>
  </footer>`;
}

// --- FIXED MOBILE BOOKING BAR ---
// Three primary actions only (book, call, WhatsApp).
function renderBookingBar() {
  const call = C.callCenter;
  return `
  <nav class="booking-bar" id="booking-bar" aria-label="${tr('إجراءات الحجز السريعة', 'Quick booking actions')}">
    <div class="booking-bar-inner">
      <a ${bookAttrs()} class="booking-action booking-action-book" data-cta="book">${icon('calendar', 20)}<span>${tr('احجز موعداً', 'Book')}</span></a>
      <a href="tel:${call.tel}" class="booking-action booking-action-call" data-cta="call" aria-label="${tr(`اتصال بمركز اتصال مغربي ${call.display}`, `Call Magrabi contact center ${call.display}`)}">${icon('phone', 20)}<span>${tr('اتصال', 'Call')}</span></a>
      <a href="${getWhatsAppUrl()}" ${EXT} class="booking-action booking-action-whatsapp" data-cta="whatsapp" aria-label="${tr('واتساب عيادة د. معن', 'Dr. Maan’s clinic on WhatsApp')}">${glyph('whatsapp', 20)}<span>${tr('واتساب', 'WhatsApp')}</span></a>
    </div>
  </nav>`;
}

// --- HEAD METADATA (client-side navigation keeps it in step with the prerendered pages) ---
function updateHead(full) {
  // The not-found page must never be indexed or share the home page's canonical address.
  let robots = document.querySelector('meta[name="robots"]'); // 404.html ships one; elsewhere it is added here
  if (robots && robots.content !== 'noindex') robots = null; // only the not-found marker is managed here
  if (route.known === false) {
    document.title = tr('الصفحة غير موجودة | د. معن البري', 'Page not found | Dr. Maan Al Barry');
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
    robots.setAttribute('data-not-found', '');
    robots.content = 'noindex';
    document.querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]').forEach(n => n.setAttribute('data-parked-href', n.getAttribute('href') || '') || n.removeAttribute('href'));
    return;
  }
  if (robots) {
    robots.remove();
    full = true; // the addresses parked above are written again below
    // 404.html has no canonical or hreflang links at all: a real page needs them back
    const need = [['link[rel="canonical"]', { rel: 'canonical' }], ...['ar', 'en', 'x-default'].map(h => [`link[rel="alternate"][hreflang="${h}"]`, { rel: 'alternate', hreflang: h }])];
    for (const [sel, attrs] of need) if (!document.querySelector(sel)) { const l = document.createElement('link'); Object.entries(attrs).forEach(([k, v]) => l.setAttribute(k, v)); document.head.appendChild(l); }
  }
  const meta = pageMeta(currentLang, route.slug, route.page);
  document.title = meta.title;
  if (!full) return;
  const set = (sel, attr, val) => { const el = document.querySelector(sel); if (el) el.setAttribute(attr, val); };
  const url = (lang) => `${SITE_URL}/${pathFor(lang, route.slug, route.page)}`;
  set('meta[name="description"]', 'content', meta.description);
  set('link[rel="canonical"]', 'href', url(currentLang));
  set('link[rel="alternate"][hreflang="ar"]', 'href', url('ar'));
  set('link[rel="alternate"][hreflang="en"]', 'href', url('en'));
  set('link[rel="alternate"][hreflang="x-default"]', 'href', url('ar'));
  set('meta[property="og:url"]', 'content', url(currentLang));
  set('meta[property="og:title"]', 'content', meta.title);
  set('meta[property="og:description"]', 'content', meta.description);
  set('meta[name="twitter:title"]', 'content', meta.title);
  set('meta[name="twitter:description"]', 'content', meta.description);
  set('meta[property="og:locale"]', 'content', currentLang === 'ar' ? 'ar_SA' : 'en_US');
  set('meta[property="og:locale:alternate"]', 'content', currentLang === 'ar' ? 'en_US' : 'ar_SA');
  const ld = document.querySelector('script[type="application/ld+json"]');
  if (ld) {
    const trail = breadcrumbFor(currentLang, route.slug, route.page);
    let graph;
    if (route.slug) graph = buildProcedureJsonLd(route.slug, currentLang, url(currentLang), SITE_URL, PROC ? PROC.CONTENT[route.slug][currentLang].faq : [], trail);
    else if (route.page !== 'home') graph = buildSectionJsonLd(sectionPage(route.page).schema, currentLang, url(currentLang), SITE_URL, meta, trail, { procedureUrls: PROCEDURES.map(p => ({ name: L(p.name), url: `${SITE_URL}/${pathFor(currentLang, p.slug)}` })), items: professionalListItems(route.page, currentLang, SITE_URL) });
    else graph = buildJsonLd();
    ld.textContent = JSON.stringify(graph, null, 2);
  }
}

// --- THEME ---
function applyTheme() {
  const theme = resolvedTheme();
  document.documentElement.setAttribute('data-theme', theme);
  const isDark = theme === 'dark';
  const label = isDark ? tr('الوضع الليلي مفعّل، انقر للتحويل للوضع النهاري', 'Dark mode on. Switch to light mode')
    : tr('الوضع النهاري مفعّل، انقر للتحويل للوضع الليلي', 'Light mode on. Switch to dark mode');
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.setAttribute('aria-checked', String(isDark));
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  });
  // procedure renders have a dark-studio variant
  document.querySelectorAll('.illus img[data-dark]').forEach(img => {
    const want = isDark ? img.dataset.dark : img.dataset.light;
    const wantSet = isDark ? img.dataset.darkSet : img.dataset.lightSet;
    if (wantSet && img.getAttribute('srcset') !== wantSet) img.setAttribute('srcset', wantSet);
    if (img.getAttribute('src') !== want) img.setAttribute('src', want);
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#181A1E' : '#F3EEE7');
  if (vsim.ctrl) { try { vsim.ctrl.setTheme(theme); } catch (e) { /* module handles its own errors */ } }
  lensLab.setTheme(theme);
  lightJourney.setTheme(theme);
  if (c3d.controller && typeof c3d.controller.setTheme === 'function') {
    try { c3d.controller.setTheme(theme); } catch (e) { /* module handles its own errors */ }
  }
  syncPrefsReset();
}

// --- SAVED PREFERENCES ---
// Only two choices are ever stored: the language and the theme the visitor picked. Once one is saved, the footer offers a
// way back to the defaults (the page's language and the device's theme). The control exists only for those visitors, so
// the prerendered pages are unchanged.
const PREF_KEYS = ['lang', 'theme'];
const hasSavedPrefs = () => { try { return PREF_KEYS.some(k => localStorage.getItem(k) !== null); } catch (e) { return false; } };
function syncPrefsReset() {
  const links = document.querySelector('.footer-links');
  if (!links) return;
  const btn = document.getElementById('prefs-reset');
  links.parentElement.classList.toggle('has-reset', hasSavedPrefs()); // phones: the control shares the copyright line (style.css)
  if (!hasSavedPrefs()) { if (btn) btn.remove(); return; }
  if (btn) return;
  links.insertAdjacentHTML('beforeend', `<button type="button" class="footer-reset" id="prefs-reset" data-act="reset-prefs">${tr('إعادة ضبط اللغة والمظهر', 'Reset language and theme')}</button>`);
}
window.resetPreferences = function () {
  const hadFocus = document.activeElement === document.getElementById('prefs-reset');
  try { PREF_KEYS.forEach(k => localStorage.removeItem(k)); } catch (e) { /* storage unavailable: nothing was saved */ }
  savedTheme = null;
  applyTheme();
  if (hadFocus) document.querySelector('.footer-links a')?.focus({ preventScroll: true }); // the control has gone; keep keyboard users in place
};

darkQuery.addEventListener('change', () => { if (!savedTheme) applyTheme(); });

window.toggleTheme = function () {
  savedTheme = resolvedTheme() === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', savedTheme); } catch (e) { /* storage unavailable: session-only */ }
  applyTheme();
};
window.cycleTheme = window.toggleTheme;

// --- LANGUAGE: switches to the same page in the other language (its own URL) ---
window.toggleLang = function () {
  const lang = currentLang === 'ar' ? 'en' : 'ar';
  try { localStorage.setItem('lang', lang); } catch (e) { /* storage unavailable: session-only */ }
  if (route.known === false) { route = { ...route, lang }; currentLang = lang; renderApp(true); return; } // the not-found page has no address of its own: switch it in place
  go({ lang, slug: route.slug, page: route.page }, { scrollTo: 0 }); // questionnaire answers are language-independent and stay in memory
};

// --- CLIENT-SIDE NAVIGATION ---
// Commit a route: push history, re-render, then scroll (to a section, a saved position or the top).
const samePage = (a, b) => a.lang === b.lang && a.slug === b.slug && a.page === b.page && (a.known === false) === (b.known === false);
let goTurn = 0;
function go(next, { push = true, hash = '', scrollTo = null } = {}) {
  const turn = ++goTurn;
  const commit = () => {
    if (turn !== goTurn) return; // the text arrived late and the visitor has chosen another page since
    if (!push && !samePage(next, parseRoute(relOf(location.href) || ''))) return; // Back, then Forward before it arrived
    const changed = !samePage(next, route);
    if (releaseScrollHold) releaseScrollHold();
    if (changed) {
      if (push) {
        history.replaceState({ ...(history.state || {}), y: window.scrollY }, '');
        history.pushState({ y: 0 }, '', new URL(pathFor(next.lang, next.slug, next.page) + hash, SITE_ROOT));
      }
      route = { lang: next.lang, slug: next.slug, page: next.page, known: next.known !== false };
      currentLang = next.lang;
      renderApp(true);
    } else if (push && hash) {
      history.replaceState(history.state, '', new URL(pathFor(next.lang, next.slug, next.page) + hash, SITE_ROOT));
    }
    const target = hash ? hash.slice(1) : null;
    if (target && document.getElementById(target)) {
      requestAnimationFrame(() => window.scrollToSection(target));
    } else if (changed || scrollTo !== null) {
      pageScrollTo(scrollTo || 0);
      if (changed && push) document.querySelector('main h1, #main')?.focus({ preventScroll: true });
    }
  };
  if (next.slug && !PROC) loadProcedureContent().then(commit, commit); else commit();
}

// One delegated handler for every internal link (data-nav): header, drawer, cards, breadcrumbs, TOC.
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-nav]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const rel = relOf(a.href);
  if (rel === null) return;
  e.preventDefault();
  setMobileMenu(false);
  const next = parseRoute(rel);
  go(next, { hash: new URL(a.href).hash });
});

window.addEventListener('popstate', e => {
  const next = parseRoute(relOf(location.href) || '');
  const y = e.state && typeof e.state.y === 'number' ? e.state.y : 0;
  const hash = location.hash;
  if (samePage(next, route)) {
    if (hash && document.getElementById(hash.slice(1))) window.scrollToSection(hash.slice(1));
    return;
  }
  go(next, { push: false, scrollTo: y });
  // restore the reading position once the page has rendered
  requestAnimationFrame(() => { pageScrollTo(y); if (y > 0) holdScrollTarget(() => y, 'auto', y); });
});

// A section can move after the visitor has asked for it: a simulator further up the page replaces its reserved height
// when its module arrives, which on a busy device is long after the jump has started. So a jump keeps its target until
// the visitor takes over (any scroll, touch, click or key) or the page has had time to finish loading.
/** Every programmatic page scroll goes through here, so the optional desktop smooth-scroll layer (Lenis, src/motion)
 *  and the native page never disagree about the position. Without that layer it is plain window.scrollTo. */
function pageScrollTo(top, behavior = 'auto') {
  const m = window.__siteMotion;
  if (m && m.lenis) m.scrollTo(top, behavior); else window.scrollTo({ top, behavior });
}
let releaseScrollHold = null;
let restoringY = null; // the reading position being restored, while its hold is active
function holdScrollTarget(targetTop, behavior = 'auto', restoreY = null) {
  if (releaseScrollHold) releaseScrollHold();
  restoringY = restoreY;
  const main = document.getElementById('main');
  if (!main || !('ResizeObserver' in window)) return;
  let last = targetTop();
  const ro = new ResizeObserver(() => {
    const top = targetTop();
    // Nothing to do when the target has not moved AND the page is already there. The second half matters for a fixed
    // target (a restored reading position): the page can be too short to reach it until a module further up has
    // mounted, so the first scroll is clamped to the bottom and must be repeated once the page has grown (BUG-FS-01).
    const limit = document.documentElement.scrollHeight - window.innerHeight;
    if (Math.abs(top - last) < 2 && Math.abs(window.scrollY - Math.min(top, limit)) < 2) return;
    last = top;
    window.__headerHoldUntil = performance.now() + 900; // this is not the reader scrolling (headerScrollShadow)
    pageScrollTo(top, behavior);
  });
  ro.observe(main);
  const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  const stop = () => {
    ro.disconnect();
    inputs.forEach(t => window.removeEventListener(t, stop, true));
    clearTimeout(timer);
    releaseScrollHold = null;
    restoringY = null;
  };
  inputs.forEach(t => window.addEventListener(t, stop, { capture: true, passive: true }));
  const timer = setTimeout(stop, 20000);
  releaseScrollHold = stop;
  // A restored position below a module that has not mounted is out of reach while the page is short (a module's reserve
  // is smaller than the module): load the modules now instead of when they near the clamped viewport, which never
  // happens when a section sits between them and the target (BUG-FS-01; Lens Lab with the eye-surface section).
  // One frame later, so the current render's module slots are attached on a first load too.
  // Any module above the position is loaded, not only when the page is too short: a reserve is close to, never exactly,
  // the module's height (it differs by language and width), and the saved position was measured with the modules in.
  if (restoreY != null) requestAnimationFrame(() => {
    if (restoringY !== restoreY) return;
    for (const [m, sel] of [[lensLab, '.feature-lens-lab'], [lightJourney, '.feature-light-journey']]) {
      const el = document.querySelector(sel);
      if (el && el.getBoundingClientRect().top + window.scrollY < restoreY + window.innerHeight) m.mountNow();
    }
  });
}
/** Where the page must be scrolled to show a section just below the fixed header. */
// On phones (and short landscape screens) a jump to the simulator lands on the workbench itself, not on the section title
// above it: the picture and every essential control then sit between the header and the booking bar at once.
const JUMP_TARGET = { simulator: 'simulator-host' };
function sectionTop(id) {
  const compact = window.matchMedia('(max-width: 639px), (max-height: 520px)').matches;
  const bench = compact && JUMP_TARGET[id] ? document.getElementById(JUMP_TARGET[id]) : null;
  const el = bench || document.getElementById(id);
  const headerOffset = document.getElementById('site-header')?.offsetHeight || 68;
  return el ? el.getBoundingClientRect().top + window.scrollY - headerOffset - (bench ? 0 : 8) : window.scrollY; // the workbench sits flush under the header: every pixel counts on a 640 px screen
}

// The reading position is kept on the history entry (never in storage), so Back, Forward and a reload can return to it.
// It is written when scrolling stops and when the page is left: the browser's own restoration is off (scrollRestoration
// is 'manual') because re-rendering #app would defeat it.
// Never written during pagehide: on Back, Safari (WebKit) has already moved to the destination history entry when the
// page being left receives pagehide, so a write there overwrote the DESTINATION's position and Back to a page left by a
// full navigation landed at the top on iPhone (BUG-P2-01, found on a real iPhone 15 / iOS 26.6). The position is taken
// from the last scroll event, saved 200 ms after scrolling stops and immediately when the visitor starts an action
// (pointer or key) that may leave the page.
let lastScrollY = Math.round(window.scrollY);
function saveReadingPosition(y = lastScrollY) {
  // While a position is being restored the page may still be too short to reach it; the clamped position must not
  // replace the one being restored (BUG-FS-01).
  if (releaseScrollHold && restoringY !== null && document.documentElement.scrollHeight - window.innerHeight < restoringY - 2) return;
  if (history.state && history.state.y === y) return; // already saved
  history.replaceState({ ...(history.state || {}), y }, '');
}
let readingPositionTimer = 0;
window.addEventListener('scroll', () => {
  lastScrollY = Math.round(window.scrollY);
  clearTimeout(readingPositionTimer);
  readingPositionTimer = setTimeout(saveReadingPosition, 200);
}, { passive: true });
const flushReadingPosition = () => { clearTimeout(readingPositionTimer); saveReadingPosition(); };
['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, flushReadingPosition, { capture: true, passive: true }));
/** After a reload or a return from another site: go back to where the visitor was. False when there is nothing to restore. */
function restoreReadingPosition() {
  const type = performance.getEntriesByType('navigation')[0]?.type;
  const y = history.state && history.state.y;
  if ((type !== 'reload' && type !== 'back_forward') || !(y > 0)) return false;
  pageScrollTo(y);
  holdScrollTarget(() => y, 'auto', y);
  return true;
}

window.scrollToSection = function (id) {
  if (!document.getElementById(id)) return;
  const behavior = reducedMotion() ? 'auto' : 'smooth';
  pageScrollTo(sectionTop(id), behavior);
  holdScrollTarget(() => sectionTop(id), behavior);
};

// --- MOBILE DRAWER ---
function setMobileMenu(open) {
  const nav = document.getElementById('mobile-nav');
  if (!nav) return;
  const was = nav.classList.contains('open');
  nav.classList.toggle('open', open);
  document.documentElement.classList.toggle('drawer-open', open);
  document.querySelectorAll('.mobile-menu-btn').forEach(b => b.setAttribute('aria-expanded', String(open)));
  if (open && !was) window.__siteMotion?.drawerOpened(nav); // links arrive in reading order (optional motion layer)
}

window.toggleMobileMenu = function () {
  const nav = document.getElementById('mobile-nav');
  setMobileMenu(!(nav && nav.classList.contains('open')));
};

window.closeMobileMenu = function () { setMobileMenu(false); };

// Buttons name their action in data-act (no inline onclick: the page CSP allows only the site's own hashed inline
// scripts, so 'unsafe-inline' is gone from script-src). One listener, registered once, survives re-renders.
const ACTIONS = {
  'plate-zoom': (el) => window.openPlateZoom(el),
  'plate-close': (el) => window.closePlateZoom(el.closest('dialog')),
  theme: () => window.toggleTheme(),
  lang: () => window.toggleLang(),
  menu: () => window.toggleMobileMenu(),
  filter: (el) => window.filterProcedures(el.dataset.filter),
  'start-c3d': () => window.startCataract3D(),
  'start-p3d': () => window.startProcedure3D(),
  print: () => window.print(),
  'q-restart': () => window.restartQ(),
  'q-option': (el) => window.selectQOption(Number(el.dataset.arg)),
  'q-prev': () => window.prevQStep(),
  'q-next': () => window.nextQStep(),
  'reset-prefs': () => window.resetPreferences(),
  faq: (el) => window.toggleFaq(Number(el.dataset.arg), el.dataset.arg2 || 'faq')
};
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = ACTIONS[el.dataset.act];
  if (act) act(el, e);
});
// A missing illustration falls back to its drawn plate (was an inline onerror). 'error' does not bubble: capture it.
function plateFallback(img) {
  if (img.dataset.fallback === 'picture') { const d = img.closest('.illus'); if (d) d.classList.add('is-plate'); img.parentNode && img.parentNode.remove(); }
  else { img.parentNode && img.parentNode.classList.add('is-plate'); img.remove(); }
}
document.addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && t.dataset.fallback) plateFallback(t); }, true);
/** Images that failed before this script ran (prerendered page on a slow link) never fire the listener above. */
function sweepFailedImages() {
  document.querySelectorAll('img[data-fallback]').forEach((img) => { if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) plateFallback(img); });
}

// Escape closes the drawer and returns focus to its button (registered once; survives re-renders).
const openNavGroup = () => document.querySelector('.nav-group[open]');
document.addEventListener('click', e => { const g = openNavGroup(); if (g && !g.contains(e.target)) g.open = false; });
document.addEventListener('focusin', e => { const g = openNavGroup(); if (g && !g.contains(e.target)) g.open = false; });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const g = openNavGroup();
  if (g) { g.open = false; g.querySelector('summary').focus(); return; }
  const nav = document.getElementById('mobile-nav');
  if (nav && nav.classList.contains('open')) {
    setMobileMenu(false);
    const btn = document.querySelector('.mobile-menu-btn');
    if (btn) btn.focus();
  }
});

// --- PROCEDURE LIBRARY FILTER ---
window.filterProcedures = function (id) {
  procFilter = id;
  const grid = document.querySelector('.proc-grid');
  if (grid) grid.dataset.filter = id;
  document.querySelectorAll('.proc-filter .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === id)));
  document.querySelectorAll('.proc-grid .proc-card').forEach(card => { card.hidden = id !== 'all' && card.dataset.group !== id; });
};

// --- QUESTIONNAIRE ---
window.updateQuestionnaireUI = function () {
  const container = document.getElementById('questionnaire-card-container');
  if (container) container.innerHTML = renderQuestionnaireCard();
};
window.selectQOption = function (optIdx) { qAnswers[currentQStep] = optIdx; window.updateQuestionnaireUI(); };
window.nextQStep = function () {
  if (qAnswers[currentQStep] === undefined) return;
  if (currentQStep < 3) currentQStep++; else qCompleted = true;
  window.updateQuestionnaireUI();
};
window.prevQStep = function () { if (currentQStep > 0) { currentQStep--; window.updateQuestionnaireUI(); } };
window.restartQ = function () { currentQStep = 0; qAnswers = []; qCompleted = false; window.updateQuestionnaireUI(); };

// --- ACCORDIONS ---
window.toggleFaq = function (idx, prefix = 'faq') {
  const item = document.getElementById(`${prefix}-${idx}`);
  if (item) {
    const open = item.classList.toggle('open');
    const btn = item.querySelector('.faq-question');
    if (btn) btn.setAttribute('aria-expanded', String(open));
  }
};

// --- REVEAL ON SCROLL ---
let fadeObserver = null;
/** Separates overlapping anatomy pins so every number stays readable. The anchors come from the 3D render and are never
 *  edited: a pin that collides moves the minimum distance (at most 75% of its own size) and only on that device width. */
function declusterPins() {
  document.querySelectorAll('.pins').forEach(layer => {
    const pins = [...layer.children].filter(p => p.offsetWidth);
    if (pins.length < 2) return;
    const box = layer.getBoundingClientRect();
    if (!box.width) return;
    const size = pins[0].offsetWidth;
    const cap = size * 0.75;
    const pts = pins.map(p => { const x = (parseFloat(p.style.left) / 100) * box.width, y = (parseFloat(p.style.top) / 100) * box.height; return { p, ax: x, ay: y, x, y }; });
    for (let round = 0; round < 12; round++) {
      let moved = false;
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= size + 1) continue;
        if (!d) { dx = 1; dy = 0; d = 1; }
        const push = (size + 1 - d) / 2, ux = dx / d, uy = dy / d;
        a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
        moved = true;
      }
      pts.forEach(q => { const ox = q.x - q.ax, oy = q.y - q.ay, o = Math.hypot(ox, oy); if (o > cap) { q.x = q.ax + (ox / o) * cap; q.y = q.ay + (oy / o) * cap; } });
      if (!moved) break;
    }
    pts.forEach(q => { const ox = q.x - q.ax, oy = q.y - q.ay; q.p.style.translate = Math.abs(ox) < 0.5 && Math.abs(oy) < 0.5 ? '' : `${ox.toFixed(1)}px ${oy.toFixed(1)}px`; });
  });
}
let declusterTimer = 0;
window.addEventListener('resize', () => { clearTimeout(declusterTimer); declusterTimer = setTimeout(declusterPins, 150); });
// A disclosure changes which pins are visible; the layout is known once it has opened ("toggle" does not bubble).
document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('.labels-more, .anat-detail')) declusterPins(); }, true);

// Enlarge view: an accessible dialog with a copy of the figure (the labels state follows the figure's). Native <dialog>:
// Escape and the close button close it, focus goes to the close button and back to the figure's control. On a phone the
// image is 1.7x wider and pans with one finger; nothing on the page needs this view to be understood.
window.openPlateZoom = btn => {
  const fig = btn.closest('figure');
  if (!fig) return;
  let dlg = document.getElementById('plate-dialog');
  if (dlg && dlg.open) return;
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'plate-dialog';
    dlg.className = 'plate-dialog';
    dlg.setAttribute('aria-labelledby', 'plate-dialog-title');
    dlg.addEventListener('click', e => { if (e.target === dlg) closePlateZoom(dlg); });
    // Escape: shrink back into the figure's button first (same path as the opening), then close
    dlg.addEventListener('cancel', e => { if (window.__siteMotion) { e.preventDefault(); closePlateZoom(dlg); } });
    dlg.addEventListener('close', () => {
      dlg._closing = false; // however it closed (animated, native second Escape, Back), the next close works again
      if (dlg.open) return; // a late close event after the dialog was already reopened: keep the new content
      document.documentElement.classList.remove('dialog-open');
      dlg.innerHTML = '';
      if (dlg._from && dlg._from.isConnected) dlg._from.focus();
      dlg._from = null;
    });
    window.addEventListener('popstate', () => { if (dlg.open) dlg.close(); });
    document.body.appendChild(dlg);
  }
  dlg._from = btn;
  dlg._closing = false;
  const n = fig.querySelector('.fig-n');
  const open = fig.querySelector('.labels-more') && fig.querySelector('.labels-more').open;
  dlg.innerHTML = `<div class="pd-head"><p class="pd-title" id="plate-dialog-title">${n ? n.innerHTML : ''}</p><button type="button" class="pd-close" aria-label="${tr('إغلاق الرسم المكبّر', 'Close the enlarged illustration')}" data-act="plate-close">${icon('close', 22)}</button></div><figure class="plate pd-figure"><div class="pd-scroll" dir="ltr"></div></figure>`;
  const figure = dlg.querySelector('.pd-figure'), scroller = dlg.querySelector('.pd-scroll');
  const illus = fig.querySelector('.atlas-illus').cloneNode(true);
  illus.querySelectorAll('.pin').forEach(p => { p.style.translate = ''; });
  illus.querySelectorAll('img').forEach(i => { i.loading = 'eager'; i.removeAttribute('fetchpriority'); });
  illus.querySelectorAll('source').forEach(s => s.setAttribute('sizes', '(min-width: 1024px) 1160px, (orientation: landscape) 100vw, 170vw'));
  scroller.appendChild(illus);
  const cap = fig.querySelector('figcaption').cloneNode(true);
  if (open) cap.querySelector('.labels-more').open = true;
  figure.appendChild(cap);
  document.documentElement.classList.add('dialog-open');
  dlg.showModal();
  scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  declusterPins();
  window.__siteMotion?.dialogIn(dlg, btn); // short cross-fade (optional motion layer)
};
/** Close the figure dialog; with the motion layer it first fades out. */
window.closePlateZoom = function (dlg) {
  if (!dlg || !dlg.open || dlg._closing) return;
  const m = window.__siteMotion;
  if (!m) { dlg.close(); return; }
  dlg._closing = true;
  m.dialogOut(dlg, dlg._from, (finished) => { dlg._closing = false; if (finished !== false && dlg.open) dlg.close(); });
};

function observeIntersection() {
  if (fadeObserver) fadeObserver.disconnect();
  const observer = fadeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
  bindCounters();
  bindLightArt();
}

// Light Journey preview (2026-11-25): its photon pulses run only while the drawing is on screen and the tab is
// visible (.is-live); reduced motion never animates them (style.css).
let lightArtIO = null;
function bindLightArt() {
  if (lightArtIO) { lightArtIO.disconnect(); lightArtIO = null; }
  const els = document.querySelectorAll('.light-art');
  if (!els.length || typeof IntersectionObserver !== 'function') return;
  lightArtIO = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('is-live', e.isIntersecting && !document.hidden)), { threshold: 0.15 });
  els.forEach(el => lightArtIO.observe(el));
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) document.querySelectorAll('.light-art.is-live').forEach(el => el.classList.remove('is-live'));
  else if (lightArtIO) document.querySelectorAll('.light-art').forEach(el => { lightArtIO.unobserve(el); lightArtIO.observe(el); });
});

// Count-up for the career statistic: runs once per element when it first enters the viewport, eases out and lands
// exactly on the final value (never overshoots, never repeats). Reduced motion, no IntersectionObserver or a value
// already counted: the final value stays as rendered. Screen readers always get the final value (.sr-only twin).
const countedOnce = new Set();
function bindCounters() {
  const els = [...document.querySelectorAll('.stat-count[data-count]')];
  if (!els.length || typeof IntersectionObserver !== 'function' || reducedMotion()) return;
  const fmt = n => `${Math.round(n).toLocaleString('en-US')}+`;
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const el = e.target, num = el.querySelector('.stat-num'), to = Number(el.dataset.count);
    const key = `${route.page}:${el.className}`;
    if (!num || !(to > 0) || countedOnce.has(key)) return;
    countedOnce.add(key);
    const t0 = performance.now(), dur = 1400;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(1 - k, 3);
      num.dataset.n = fmt(to * eased);
      if (k < 1 && num.isConnected) requestAnimationFrame(step); else num.dataset.n = fmt(to);
    };
    num.dataset.n = fmt(0);
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  els.forEach(el => io.observe(el));
}

// Fixed header: hairline once the page has scrolled; slides away while reading down (after the first screen) and
// returns on the first scroll up (research: 0.45 s, cubic-bezier(.22,1,.36,1)). It never hides while the menu
// sheet is open or while keyboard focus is inside it. One listener for the app's lifetime (renderApp re-runs).
function headerScrollShadow() {
  if (window.__headerShadowBound) return;
  window.__headerShadowBound = true;
  let lastY = window.scrollY, ticking = false;
  const update = () => {
    ticking = false;
    const header = document.getElementById('site-header');
    if (!header) return;
    const y = Math.max(window.scrollY, 0);
    header.classList.toggle('is-scrolled', y > 8);
    const dy = y - lastY;
    // Stays put while the menu is open, while focus is inside it, and while the 3D viewer runs (its language and
    // theme controls must stay one tap away).
    // Only keyboard focus pins it: after a tap the menu button keeps focus, and a phone reader must still get the page back (BUG-19).
    const active = document.activeElement;
    const locked = document.documentElement.classList.contains('drawer-open') || (header.contains(active) && active.matches(':focus-visible'))
      || c3d.state === 'active' || c3d.state === 'loading';
    // A route change restores a scroll position programmatically; that is not the reader scrolling down.
    if (performance.now() < (window.__headerHoldUntil || 0)) { lastY = y; return; }
    if (y < 240 || locked) header.classList.remove('is-hidden');
    else if (dy > 6) header.classList.add('is-hidden');
    else if (dy < -6) header.classList.remove('is-hidden');
    if (Math.abs(dy) > 6 || y < 240) lastY = y;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  document.addEventListener('focusin', e => { const h = document.getElementById('site-header'); if (h && h.contains(e.target)) h.classList.remove('is-hidden'); });
  // Firefox does not scroll to a focused control while any part of it is on screen, so its end stayed behind the fixed
  // booking bar (or its top behind the header). After Tab, move the page just enough to clear it. Chrome already has.
  document.addEventListener('keyup', e => {
    const el = document.activeElement;
    if (e.key !== 'Tab' || !el || el === document.body || el.closest('.booking-bar, .site-header, dialog')) return;
    const box = (/^(radio|checkbox)$/.test(el.type) && el.labels?.[0] || el).getBoundingClientRect(); // these show as their label
    const bar = document.querySelector('.booking-bar'), h = document.getElementById('site-header');
    const top = (h ? h.offsetHeight : 0) + 12, bottom = (bar && bar.offsetHeight ? bar.getBoundingClientRect().top : innerHeight) - 12;
    if (box.height > bottom - top) return; // too tall to show whole: leave the page where the reader has it
    const under = (y, sel) => !!document.elementFromPoint(box.left + box.width / 2, Math.min(Math.max(y, 1), innerHeight - 2))?.closest(sel);
    if (box.top < 0 || under(box.top + 1, '.site-header')) el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); // keeps clear of the simulator's stuck picture too
    else if (under(box.bottom - 1, '.booking-bar')) window.scrollBy({ top: box.bottom - bottom, behavior: 'instant' });
  });
}

// "On this page" scrollspy (procedure pages, education library): marks the section being read in the sticky
// contents list. Re-created on every render; the previous observer is disconnected.
let spyObserver = null;
function bindScrollSpy() {
  if (spyObserver) { spyObserver.disconnect(); spyObserver = null; }
  const links = [...document.querySelectorAll('[data-spy]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  const ids = [...new Set(links.map(a => a.dataset.spy))];
  const targets = ids.map(id => document.getElementById(id)).filter(Boolean);
  const seen = new Map();
  spyObserver = new IntersectionObserver(entries => {
    entries.forEach(e => seen.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : null));
    // the last section inside the reading band is the one just reached (two can overlap the band at a boundary) — BUG-20
    const current = [...ids].reverse().find(id => seen.get(id) != null);
    links.forEach(a => {
      const on = a.dataset.spy === current;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 });
  targets.forEach(t => spyObserver.observe(t));
}

// --- MASTER APPLICATION RENDERER ---
// `navigated` = true after a client-side route change (head metadata is rewritten then; on the
// first render the prerendered head is already correct for this URL).
// Named by each section's `content` in section-registry.js.
// ============================================================
// THE PROFESSIONAL JOURNEY — /gallery/, /research/, /videos/ (owner brief 2026-11-30). Content: src/professional/.
// Each page is complete as prerendered HTML; small lazily imported modules add the photo viewer and the research tools.
// ============================================================
/** Hide controls that need JavaScript from readers without it (inert text when scripting is on). */
const noJs = sel => `<noscript><style>${sel} { display: none !important; }</style></noscript>`;

// /gallery/ — only routed when at least one photograph passes isPublishablePhoto() (section-registry.js).
const gal = { ctrl: null, loading: false };
function renderGalleryPage() {
  const photos = publishedPhotos();
  return `
    ${pageHero({
      kicker: tr('معرض الصور', 'Photo Gallery'),
      title: tr('محطات من مسيرتي العلمية والمهنية', 'Milestones from My Scientific and Professional Journey'),
      lede: tr('محاضرات وجلسات خبراء ومناظرات علمية ولقاءات مهنية في مؤتمرات طب العيون داخل المملكة وخارجها.', 'Lectures, expert panels, scientific debates and professional meetings at ophthalmology conferences in Saudi Arabia and abroad.'),
      cls: 'gallery-hero',
      after: `<p class="gal-hint">${icon('zoom', 18)}<span>${tr('اضغط على أي صورة لتكبيرها وقراءة وصفها كاملاً.', 'Select any photo to enlarge it and read its full caption.')}</span></p>`
    })}
    <section class="section gal-section" aria-label="${tr('الصور', 'Photographs')}">
      ${noJs('.gal-desk-a, .gal-filters')}<noscript><style>.gal-item .gal-text { display: block !important; -webkit-line-clamp: none !important; }</style></noscript>
      <div class="container"><div id="gallery-host" class="gallery-host">${galleryMarkup({ photos, categories: GALLERY_CATEGORIES, lang: currentLang })}</div></div>
    </section>
    ${renderClosing('gallery')}`;
}
async function mountGallery() {
  const host = document.getElementById('gallery-host');
  if (!host) { if (gal.ctrl) { gal.ctrl.destroy(); gal.ctrl = null; } return; }
  if (gal.ctrl) { if (host.querySelector('.gal.is-enhanced')) { gal.ctrl.setLang(currentLang); return; } gal.ctrl.destroy(); gal.ctrl = null; }
  if (gal.loading) return;
  gal.loading = true;
  try {
    const mod = await loadChunk('gallery', () => import('./src/gallery/index.js'));
    if (!host.isConnected) return;
    gal.ctrl = mod.mount(host, { lang: currentLang, photos: publishedPhotos(), categories: GALLERY_CATEGORIES });
  } catch (e) { console.warn('gallery failed to load', e); } finally { gal.loading = false; }
  if (document.getElementById('gallery-host') !== host) mountGallery(); // the page re-rendered while the module loaded
}

// /research/ — an academic archive (UI v3): the featured publication, then every supplied topic in chronological order.
// A verified record leads with its exact published title and shows only the bibliographic fields that are present
// (journal, year, volume/issue/pages, PMID, DOI) and one link. A record still being confirmed shows Dr. Maan's topic
// summary and says so: no link, no identifier, no download.
const isMaan = name => /barr(y|i)\b/i.test(name); // indexed spellings incl. "Al Barri" (R01)
const authorList = v => v.authors.map(a => isMaan(a) ? `<strong>${esc(a)}</strong>` : esc(a)).join(', ');
const researchHost = url => (url && url.includes('pubmed') ? 'PubMed' : 'DOI');
function researchIdsList(r, cls = 'rs-ids') {
  const ids = researchIdentifiers(r);
  return ids.length ? `<dl class="${cls}" lang="en" dir="ltr">${ids.map(x => `<div><dt>${x.kind}</dt><dd><bdi>${esc(x.value)}</bdi></dd></div>`).join('')}</dl>` : '';
}
function researchItem(r) {
  const c = researchCategory(r.category);
  const v = isVerifiedResearch(r) ? r.verified : null;
  const url = v ? researchUrl(r) : null;
  const loc = v ? researchLocator(r) : '';
  return `
            <li class="rs-item${v ? ' is-verified' : ' is-pending'}" id="${r.id}" data-year="${r.year}" data-cat="${r.category}">
              <p class="rs-k"><span class="rs-cat">${c ? L(c) : ''}</span><span class="rs-state">${v ? `${icon('check', 14)}<span>${tr('سجل نشر موثّق', 'Verified publication record')}</span>` : `${icon('clock', 14)}<span>${tr('قيد التأكيد', 'Being confirmed')}</span>`}</span></p>
              ${v ? `<div class="rs-pub">
                <h4 class="rs-pub-title" lang="en" dir="ltr" id="${r.id}-title">${esc(v.title)}</h4>
                <p class="rs-pub-meta" lang="en" dir="ltr"><span class="rs-journal">${esc(v.journal)}</span> · <bdi>${v.year}</bdi>${loc ? ` · <bdi>${esc(loc)}</bdi>` : ''}</p>
                <p class="rs-authors" lang="en" dir="ltr">${authorList(v)}</p>
                <p class="rs-topic"><span class="rs-topic-k">${tr('باختصار:', 'In brief:')}</span> ${esc(L(r.topic))}</p>
                <div class="rs-foot">
                  ${researchIdsList(r)}
                  <a class="rs-link" href="${esc(url)}" ${EXT} aria-describedby="${r.id}-title"><span>${tr('عرض البحث', 'View publication')}</span><span class="rs-host" lang="en">${researchHost(url)}</span>${icon('external', 16)}<span class="sr-only">${tr(' (يفتح في نافذة جديدة)', ' (opens in a new tab)')}</span></a>
                </div>
              </div>` : `<h4 class="rs-topic-h">${esc(L(r.topic))}</h4>
              <p class="rs-pending">${icon('info', 16)}<span>${tr('ملخص الموضوع كما قدّمه د. معن · جارٍ تأكيد بيانات النشر، لذلك لا يُعرض رابط أو معرّف بعد.', 'Topic summary supplied by Dr. Maan · publication record being confirmed, so no link or identifier is shown yet.')}</span></p>`}
            </li>`;
}
function researchFeature() {
  const r = featuredResearch();
  if (!r) return '';
  const v = r.verified, url = researchUrl(r), c = researchCategory(r.category), loc = researchLocator(r);
  return `
        <article class="rs-feature" aria-labelledby="rs-feature-title">
          <div class="rs-feature-side">
            <p class="pb-label">${tr('بحث مختار', 'Featured publication')}</p>
            <p class="rs-feature-year"><bdi>${v.year}</bdi></p>
            <p class="rs-feature-journal" lang="en" dir="ltr">${esc(v.journal)}${loc ? ` · <bdi>${esc(loc)}</bdi>` : ''}</p>
            <p class="rs-feature-tags">${c ? `<span class="pb-tag">${L(c)}</span>` : ''}${isLeadAuthor(r) ? `<span class="pb-tag">${tr('د. معن المؤلف الأول', 'Dr. Maan, first author')}</span>` : ''}</p>
          </div>
          <div class="rs-feature-main">
            <h2 class="rs-feature-title" id="rs-feature-title" lang="en" dir="ltr">${esc(v.title)}</h2>
            <p class="rs-feature-topic">${esc(L(r.topic))}</p>
            <p class="rs-authors" lang="en" dir="ltr">${authorList(v)}</p>
            ${researchIdsList(r, 'rs-ids rs-ids-lg')}
            <p class="rs-feature-acts"><a class="btn btn-primary" href="${esc(url)}" ${EXT}><span class="btn-label">${tr(`فتح البحث (${researchHost(url)})`, `Open the publication (${researchHost(url)})`)}</span>${icon('external', 16)}<span class="sr-only">${tr(' (يفتح في نافذة جديدة)', ' (opens in a new tab)')}</span></a><a class="link-quiet" href="#${r.id}"><span>${tr('موقعه في التسلسل الزمني', 'Its place in the timeline')}</span>${icon('arrow', 16)}</a></p>
          </div>
        </article>`;
}
const rs = { ctrl: null, loading: false };
function renderResearchPage() {
  const list = researchNewestFirst();
  const years = researchYears();
  const nVerified = verifiedResearch().length;
  const usedCats = RESEARCH_CATEGORIES.filter(c => RESEARCH.some(r => r.category === c.id));
  return `
    ${pageHero({
      kicker: tr('الأبحاث العلمية', 'Research'),
      title: tr('الأبحاث والدراسات العلمية المنشورة في المجلات الطبية المحكّمة', 'Research & Peer-Reviewed Publications'),
      lede: tr(`مواضيع بحثية في طب العيون بين عامي ${years[years.length - 1]} و${years[0]}: القرنية وسطح العين، والماء الأبيض والعدسات، والماء الأزرق، والشبكية، والالتهابات العنبية، ووراثة أمراض العيون.`, `Ophthalmology research topics from ${years[years.length - 1]} to ${years[0]}: the cornea and ocular surface, cataract and lens implants, glaucoma, the retina, uveitis and the genetics of eye disease.`)
    })}
    <section class="section rs-section" aria-labelledby="rs-list-title">
      ${noJs('.rs-tools, .rs-bar')}
      <div class="container" id="research-root">
        <div class="rs-summary">
          <dl class="rs-stats">
            <div><dt>${tr('موضوعاً بحثياً قدّمها د. معن', 'research topics supplied by Dr. Maan')}</dt><dd><bdi>${RESEARCH.length}</bdi></dd></div>
            <div><dt>${tr('منها بسجل نشر موثّق ورابط إلى البحث', 'of them with a linked publication record')}</dt><dd><bdi>${nVerified}</bdi></dd></div>
          </dl>
          <p class="rs-note">${tr('كل بحث مرتبط تم التحقق منه في PubMed أو Crossref، ويظهر اسم د. معن بين مؤلفيه. أما بقية المواضيع فيُعرض وصفها كما قدّمه د. معن إلى أن يتم تأكيد بيانات نشرها.', 'Each linked paper was checked in PubMed or Crossref and lists Dr. Maan among its authors. The other topics show Dr. Maan’s own description until their publication record is confirmed.')}</p>
        </div>
        ${researchFeature()}
        <form class="rs-tools" role="search" aria-label="${tr('البحث في الأبحاث', 'Search the research')}" data-rs-form>
          <div class="rs-field rs-field-q">
            <label for="rs-q">${tr('ابحث بالموضوع أو العنوان أو المجلة أو السنة', 'Search by topic, title, journal or year')}</label>
            <span class="rs-input">${icon('search', 18)}<input id="rs-q" type="search" name="q" autocomplete="off" spellcheck="false" placeholder="${tr('مثال: القرنية، Waardenburg، 2017', 'e.g. cornea, Waardenburg, 2017')}"></span>
          </div>
          <div class="rs-field">
            <label for="rs-year">${tr('السنة', 'Year')}</label>
            <span class="rs-input rs-select"><select id="rs-year"><option value="">${tr('كل السنوات', 'All years')}</option>${years.map(y => `<option value="${y}">${y}</option>`).join('')}</select>${icon('chevron', 16)}</span>
          </div>
          <div class="rs-field">
            <label for="rs-cat">${tr('المجال', 'Field')}</label>
            <span class="rs-input rs-select"><select id="rs-cat"><option value="">${tr('كل المجالات', 'All fields')}</option>${usedCats.map(c => `<option value="${c.id}">${L(c)}</option>`).join('')}</select>${icon('chevron', 16)}</span>
          </div>
          <div class="rs-field">
            <label for="rs-status">${tr('حالة السجل', 'Record')}</label>
            <span class="rs-input rs-select"><select id="rs-status"><option value="">${tr('كل السجلات', 'All records')}</option><option value="verified">${tr('بسجل نشر موثّق', 'Verified publication')}</option><option value="pending">${tr('قيد التأكيد', 'Being confirmed')}</option></select>${icon('chevron', 16)}</span>
          </div>
          <div class="rs-field">
            <label for="rs-sort">${tr('الترتيب', 'Order')}</label>
            <span class="rs-input rs-select"><select id="rs-sort"><option value="new">${tr('الأحدث أولاً', 'Newest first')}</option><option value="old">${tr('الأقدم أولاً', 'Oldest first')}</option></select>${icon('chevron', 16)}</span>
          </div>
        </form>
        <div class="rs-bar"><p class="rs-count" role="status" aria-live="polite">${tr(`يُعرض كل الأبحاث (${RESEARCH.length})`, `Showing all ${RESEARCH.length} research topics`)}</p><button type="button" class="btn btn-quiet btn-sm rs-reset" data-rs-reset hidden>${tr('مسح البحث والتصفية', 'Clear search and filters')}</button></div>
        <h2 id="rs-list-title" class="sr-only">${tr('الأبحاث حسب السنة', 'Research by year')}</h2>
        <ol class="rs-years">${years.map(y => `
          <li class="rs-year" data-year="${y}">
            <h3 class="rs-year-h"><bdi>${y}</bdi></h3>
            <ol class="rs-items">${list.filter(r => r.year === y).map(researchItem).join('')}</ol>
          </li>`).join('')}
        </ol>
        <div class="rs-empty" hidden>
          <p class="rs-empty-title">${tr('لا توجد أبحاث تطابق بحثك', 'No research matches your search')}</p>
          <p>${tr('جرّب كلمة أخرى بالعربية أو الإنجليزية، أو اختر سنة أو مجالاً مختلفاً.', 'Try another word in Arabic or English, or choose a different year or field.')}</p>
          <button type="button" class="btn btn-quiet btn-sm" data-rs-reset>${tr('عرض كل الأبحاث', 'Show all research')}</button>
        </div>
      </div>
    </section>
    ${renderClosing('research')}`;
}
async function mountResearch() {
  const root = document.getElementById('research-root');
  if (rs.ctrl && (!root || rs.ctrl.root !== root)) { rs.ctrl.destroy(); rs.ctrl = null; }
  if (!root || rs.ctrl || rs.loading) return;
  rs.loading = true;
  try {
    const mod = await loadChunk('research', () => import('./src/research/index.js'));
    if (root.isConnected) { rs.ctrl = mod.enhance(root, { lang: currentLang }); rs.ctrl.root = root; }
  } catch (e) { console.warn('research tools failed to load', e); } finally { rs.loading = false; }
  if (document.getElementById('research-root') !== root) mountResearch();
}

// /videos/ — every card is one real link to the video on YouTube (new tab). Nothing from YouTube loads on this site.
// `lead`: the first card with a preview image is the page's LCP element (high priority, never lazy; preloaded by prerender).
function videoCard(v, i, lead = false) {
  const featured = i === 0;
  return `
          <li class="vcard-item${featured ? ' is-featured' : ''}">
            <a class="vcard" href="${v.url}" ${EXT} data-video="${v.id}">
              <span class="vcard-media${v.thumb ? '' : ' is-fallback'}">
                ${v.thumb ? `<img src="${v.thumb}" width="480" height="270" alt="${tr('لقطة من الفيديو', 'Still from the video')}" ${lead ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`
                  : `<span class="vcard-fallback">${icon('eye', 30)}<span>${tr('لا تُعرض صورة المعاينة حفاظاً على خصوصية المريض', 'Preview image withheld to protect the patient’s privacy')}</span></span>`}
                <span class="pb-play vcard-play" aria-hidden="true">${PLAY_DISC}</span>
              </span>
              <span class="vcard-body">
                <span class="vcard-n">${featured ? `<span class="vcard-feat">${tr('فيديو مختار', 'Featured video')}</span>` : ''}<bdi dir="ltr" aria-hidden="true">${videoNo(v)}</bdi></span>
                <span class="vcard-title">${esc(L(v.title))}</span>
                <span class="vcard-yt-title"><span class="vcard-yt-k">${tr('العنوان على يوتيوب:', 'Title on YouTube:')}</span> <span lang="en" dir="ltr">${esc(v.youtubeTitle)}</span></span>
                <span class="vcard-text">${esc(L(v.summary))}</span>
                <span class="vcard-foot">
                  <span class="vcard-flag">${tr('يحتوي على لقطات جراحية', 'Contains surgical footage')}</span>
                  <span class="vcard-yt">${glyph('youtube', 16)}<span>${tr('مشاهدة على يوتيوب', 'Watch on YouTube')}</span><span class="sr-only">${tr(' (يفتح في نافذة جديدة)', ' (opens in a new tab)')}</span>${icon('external', 14)}</span>
                </span>
              </span>
            </a>
          </li>`;
}
function renderVideosPage() {
  const videos = libraryVideos();
  return `
    ${pageHero({
      kicker: tr('من قناة د. معن على يوتيوب', 'From Dr. Maan’s YouTube channel'),
      title: tr('مكتبة الفيديوهات', 'Video Library'),
      lede: tr('مقاطع جراحية تعرض تقنيات استخدمها د. معن في حالات معقدة: من إزالة كيس القزحية إلى تثبيت العدسات المزروعة وإعادة تثبيتها.', 'Surgical videos showing techniques Dr. Maan has used in complex cases, from removing an iris cyst to fixing and re-fixing lens implants.')
    })}
    <section class="section vid-section" aria-labelledby="vid-list-title">
      <div class="container">
        <p class="vid-notice">${icon('info', 20)}<span><strong>${tr('قبل المشاهدة:', 'Before you watch:')}</strong> ${tr('تحتوي هذه المقاطع على لقطات جراحية حقيقية من داخل العين قد لا تناسب جميع المشاهدين. تُفتح المقاطع على يوتيوب في نافذة جديدة، ولا يُحمَّل أي محتوى من يوتيوب على هذا الموقع.', 'These videos contain real surgical footage of the eye, which may not suit every viewer. They open on YouTube in a new tab; nothing from YouTube loads on this site.')}</span></p>
        <h2 id="vid-list-title" class="sr-only">${tr('المقاطع', 'Videos')}</h2>
        <ul class="vid-grid">${videos.map((v, i, all) => videoCard(v, i, i === all.findIndex((x) => x.thumb))).join('')}</ul>
        <div class="vid-channel">
          <span class="vid-channel-mark" aria-hidden="true">${glyph('youtube', 28)}</span>
          <div class="vid-channel-text">
            <p class="vid-channel-title">${tr('قناة د. معن على يوتيوب', 'Dr. Maan’s YouTube channel')}</p>
            <p>${tr(`هذه المكتبة تعرض ${videos.length} مقاطع مختارة. تُنشر المقاطع على قناة د. معن الرسمية.`, `This library shows ${videos.length} selected videos. They are published on Dr. Maan’s official channel.`)}</p>
          </div>
          <p class="vid-more"><a href="${YOUTUBE_CHANNEL}" ${EXT} class="btn btn-quiet">${glyph('youtube', 18)}<span class="btn-label">${tr('المزيد من الفيديوهات على يوتيوب', 'More videos on YouTube')}</span>${icon('external', 16)}<span class="sr-only">${tr(' (يفتح في نافذة جديدة)', ' (opens in a new tab)')}</span></a></p>
        </div>
      </div>
    </section>
    ${renderClosing('videos')}`;
}

// /privacy/ and /data-rights/ — one numbered section after another, all text visible. Content: src/site/privacy.js.
function renderLegalPage() {
  const page = LEGAL_PAGES[route.page];
  const item = (b) => {
    if (b.p) return `<p>${L(b.p)}</p>`;
    if (b.list) return `<ul class="bullets">${b.list.map(x => `<li>${L(x)}</li>`).join('')}</ul>`;
    if (b.stored) return `<ul class="legal-stored">${b.stored.map(s => `<li><h3>${L(s.name)} <code dir="ltr">${s.key}</code></h3><p>${L(s.why)}</p><p><strong>${tr('للمسح:', 'To clear it:')}</strong> ${L(s.clear)}</p></li>`).join('')}</ul>`;
    if (b.links) return `<ul class="legal-links">${b.links.map(l => `<li>${quietLink(l.href, `${L(l.label)}<span class="sr-only">${tr(' (يفتح في نافذة جديدة)', ' (opens in a new tab)')}</span>`, { nav: false, ext: true })}</li>`).join('')}</ul>`;
    if (b.page) return `<p>${quietLink(P(b.page) + b.hash, L(b.label))}</p>`;
    return `<div class="legal-contact">
              <p class="way-number"><bdi dir="ltr">${C.clinicDirect.display}</bdi></p>
              <div class="way-actions">
                <a href="tel:${C.clinicDirect.tel}" class="btn btn-quiet" data-cta="call">${icon('phone', 18)}<span>${tr('اتصال', 'Call')}</span></a>
                <a href="${getWhatsAppUrl(L(PRIVACY_MESSAGE))}" ${EXT} class="btn btn-whatsapp" data-cta="whatsapp">${glyph('whatsapp')}<span>${tr('واتساب', 'WhatsApp')}</span></a>
              </div>
              <p>${tr('مواعيد العيادة:', 'Clinic hours:')} ${L(D.clinic.workingHours)}</p>
            </div>`;
  };
  return `
    ${pageHero({ kicker: L(page.kicker), title: L(page.title), lede: L(page.lede), after: `<p class="legal-date">${tr('آخر تحديث:', 'Last updated:')} <time datetime="${LAST_UPDATED.iso}">${L(LAST_UPDATED)}</time></p>` })}
    <div class="section">
      <div class="container edu-library legal">
        <nav class="edu-toc" aria-label="${tr('في هذه الصفحة', 'On this page')}">
          <p class="toc-k">${tr('في هذه الصفحة', 'On this page')}</p>
          <ol>${page.sections.map((s, i) => `<li><a href="${hereHref(s.id)}" data-nav data-spy="${s.id}"><span class="toc-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><span>${L(s.title)}</span></a></li>`).join('')}</ol>
        </nav>
        <div class="edu-main">
          ${page.sections.map((s, i) => `<section class="guide" id="${s.id}" aria-labelledby="${s.id}-h">
            <header class="guide-head"><span class="guide-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h2 id="${s.id}-h">${L(s.title)}</h2></header>
            <div class="guide-body">${s.body.map(item).join('')}</div>
          </section>`).join('')}
        </div>
      </div>
    </div>`;
}

// /booking/ (flag directBooking): the static part (src/booking/page.js). The questions mount at the end of renderApp.
function renderBookingPage() {
  return bookingPage({
    lang: currentLang, hero: pageHero, icon, ext: EXT, whatsapp: getWhatsAppUrl(), urgentHref: hereHref('booking-urgent'),
    updatesUrl: __FLAG_UPDATES__ ? `${__UPDATES_URL__}/${currentLang}/` : ''
  });
}

const PAGE_CONTENT = {
  ...(__FLAG_BOOKING__ ? { booking: renderBookingPage } : {}),
  home: renderHome,
  about: renderAboutPage,
  procedures: renderProceduresPage,
  'lens-lab': renderLensLabPage,
  'surgical-education': renderSurgicalEducationPage,
  education: renderEducationPage,
  'how-vision-works': renderLightJourneyPage,
  clinic: renderClinicPage,
  gallery: renderGalleryPage,
  research: renderResearchPage,
  videos: renderVideosPage,
  privacy: renderLegalPage,
  'data-rights': renderLegalPage
};
/** The current page's renderer. A published section without one stops the prerender (a page error fails the build). */
/** An address that is not a page of this site: say so, in the reader's language, and offer the ways back. */
function renderNotFound() {
  const to = (key) => pathFor(currentLang, null, key);
  const links = [['home', tr('الصفحة الرئيسية', 'Home page')], ['procedures', tr('العمليات والعلاجات', 'Procedures and treatments')], ['about', tr('عن د. معن', 'About Dr. Maan')], ['clinic', tr('العيادة والحجز', 'Clinic and booking')]];
  return editorialIntro({
    cls: 'not-found',
    kicker: tr('خطأ ٤٠٤', 'Error 404'),
    title: tr('هذه الصفحة غير موجودة', 'This page does not exist'),
    lede: tr('ربما تغيّر العنوان أو كُتب بطريقة غير صحيحة. يمكنك المتابعة من أحد هذه الروابط.', 'The address may have changed or been mistyped. You can carry on from one of these links.'),
    after: `<nav class="page-hero-links not-found-links" aria-label="${tr('روابط مفيدة', 'Useful links')}">${links.map(([key, name]) => `<a href="${to(key) || './'}" data-nav class="text-link">${name}</a>`).join('')}</nav>
          <p class="not-found-book"><a ${bookAttrs()} class="btn btn-primary" data-cta="book"><span class="btn-label">${tr('احجز موعداً', 'Book an appointment')}</span></a></p>`,
  });
}
function pageContent() {
  if (route.known === false) return renderNotFound();
  const section = publishedSections().find(s => s.id === route.page);
  const render = PAGE_CONTENT[section.content];
  if (!render) throw new Error(`section "${section.id}" names the renderer "${section.content}", which main.js does not define`);
  return render();
}
// First load: the HTML from the server is already this exact page. Replacing it with an identical copy costs a second
// layout and paint, and made the browser report a later LCP. So the first render keeps the prerendered markup and only
// wires it up. Every later render (navigation, language switch) goes through innerHTML as before.
let firstRender = true;
let adoptedFirstLoad = false;
/** True when #app holds the prerendered markup of the page this URL should show, in this language. */
function canAdoptPrerender() {
  const main = document.querySelector('#app > main[data-page]');
  const site = document.querySelector('meta[name="site-route"]');
  return Boolean(main && site) && route.known !== false
    && site.getAttribute('content') === pathFor(currentLang, route.slug, route.page) // not a fallback page served at another URL
    && document.documentElement.lang === currentLang // not the saved-English redirect from the Arabic root
    && main.dataset.page === (route.slug ? 'procedure' : route.page)
    && (!route.slug || Boolean(main.querySelector(`.proc-page[data-slug="${route.slug}"]`)));
}
/** Undo what scripts/prerender.mjs changed for no-JS readers. Writes only: nothing here may force a layout. */
function adoptPrerender() {
  document.querySelectorAll(FEATURE_HOST_SELECTOR).forEach(n => n.setAttribute('data-reserve', ''));
  document.querySelectorAll('[data-current-year]').forEach(el => { el.textContent = String(new Date().getFullYear()); });
}
/** After the first frame: lift the first-load containment (style.css, html.first-load), so every height is real from
 *  here on, then do the work that has to read the layout. */
function finishFirstLoad() {
  document.documentElement.classList.remove('first-load');
  sweepFailedImages();
  if (adoptedFirstLoad) {
    const belowFold = [...document.querySelectorAll('.fade-in.visible')].filter(el => el.getBoundingClientRect().top >= window.innerHeight);
    belowFold.forEach(el => el.classList.remove('visible')); // they fade in on scroll, as on a client render
    declusterPins();
  }
  if (!restoreReadingPosition()) applyInitialHash();
  bootMotion();
}
// Optional motion layer (src/motion: GSAP reveals and dialog/menu transitions; Lenis smooth wheel on desktop). Loaded
// only after the page has fully loaded (images and fonts first: on a slow phone network it must not compete with them)
// and then in idle time; never on a data-saver or 2G connection. The site is complete without it.
// Desktop pointers only: on a throttled phone its parse time added 50-200 ms of blocking time for effects that are
// only fades there (A/B in docs/implementation/legacy-backlog-zero/PERFORMANCE_COMPARISON.md), so phones keep the
// CSS reveal, native scrolling and instant dialogs exactly as before.
let motionBooted = false;
function bootMotion() {
  if (motionBooted) return;
  motionBooted = true;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ''))) return;
  const start = () => import('./src/motion/index.js').then(m => m.initMotion()).catch(() => { /* optional: the site works without it */ });
  const idle = () => (window.requestIdleCallback || ((f) => setTimeout(f, 600)))(start, { timeout: 4000 });
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
}
function renderApp(navigated = false) {
  const adopt = firstRender && !navigated && canAdoptPrerender(); // before the lang attribute below is rewritten
  firstRender = false;
  if (adopt) adoptedFirstLoad = true;
  window.__headerHoldUntil = performance.now() + 900; // see headerScrollShadow
  document.documentElement.lang = currentLang;
  document.documentElement.dir = (currentLang === 'ar' ? 'rtl' : 'ltr');
  const key = route.slug ? 'procedure' : route.page;
  document.body.className = `${currentLang === 'en' ? 'lang-en' : 'lang-ar'} ${route.known === false ? 'is-section is-not-found' : route.slug ? 'is-procedure' : `is-${route.page === 'home' ? 'home' : 'section'}`}`;
  updateHead(navigated);

  const app = document.getElementById('app');
  if (!app) return;

  // Keep a running 3D scene alive across the re-render: detach its host, re-insert it afterwards.
  if (c3d.host) c3d.host.remove();
  setMobileMenu(false);

  const proc = route.slug ? procedureBySlug(route.slug) : null;
  if (adopt) adoptPrerender();
  else app.innerHTML = `
    <a class="skip-link" href="${hereHref('main')}">${tr('تخطَّ إلى المحتوى', 'Skip to content')}</a>
    ${renderHeader()}
    <main id="main" tabindex="-1" data-page="${route.known === false ? 'not-found' : key}">
      ${proc ? renderProcedurePage(proc) : pageContent()}
    </main>
    ${renderFooter()}
    ${renderBookingBar()}
  `;

  applyTheme();
  observeIntersection();
  headerScrollShadow();
  bindScrollSpy();
  if (!adopt) declusterPins(); // an adopted page does this in finishFirstLoad, after the first paint
  if (route.page === 'procedures') window.filterProcedures(procFilter);

  // 3D: survives re-renders on pages that host it; torn down when the visitor leaves them.
  if ((c3d.state === 'active' || c3d.state === 'loading') && !document.getElementById('cataract-3d-stage')) closeCataract3D(false);
  c3dSync();
  c3dWatchWarm();
  if (c3d.controller && typeof c3d.controller.setLang === 'function') {
    try { c3d.controller.setLang(currentLang); } catch (e) { /* module handles its own errors */ }
  }
  // procedure simulators: torn down when the page no longer hosts the same procedure
  const p3dSec = document.getElementById('procedure-3d');
  if ((p3d.host || p3d.controller) && (!p3dSec || p3dSec.dataset.procedure !== p3d.slug)) closeProcedure3D(false);
  p3dSync();
  p3dWatchWarm();
  if (p3d.controller) {
    try { p3d.controller.setLang(currentLang); p3d.controller.setTheme(resolvedTheme()); } catch (e) { /* module handles its own errors */ }
  }

  watchBookingBar();
  mountVisionSim();
  mountGallery();
  mountResearch();
  lensLab.sync();
  lightJourney.sync();
  window.__siteMotion?.refresh(); // the previous page's reveals are undone; this page's are set up
  if (__FLAG_BOOKING__) {
    const host = document.querySelector('[data-booking-host]');
    const opts = { lang: currentLang, whatsapp: getWhatsAppUrl() };
    // a failed load leaves the static explanation and contacts in place
    if (host) loadChunk('booking', () => import('./src/booking/wizard.js')).then(m => m.mount(host, opts), () => {});
  }

  if (proc && !PROC) loadProcedureContent().then(() => { if (!adopt && route.slug === proc.slug) renderApp(navigated); }, () => {});
  if (__FLAG_CHAT__) loadChunk('assistant-button', () => import('./src/assistant/trigger.js')).then((m) => m.syncAssistant(), () => {});
}

// Initialize: a prerendered page is kept and starts at once. Without one (a fallback page at a procedure URL), wait
// for the procedure content first, so the page is replaced only by an equally complete one (no flash of a loading state).
// A deep link such as /en/procedures/icl/#p-risks: the browser scrolled to the anchor in the prerendered markup,
// but replacing #app collapses the document for a moment and that position is lost. Re-apply it once the app
// has rendered (instantly — this is a page load, not a click) — BUG-12.
function applyInitialHash() {
  let id = '';
  try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
  if (!id || !document.getElementById(id)) return;
  pageScrollTo(sectionTop(id));
  holdScrollTarget(() => sectionTop(id));
}
const boot = () => { renderApp(false); requestAnimationFrame(() => setTimeout(finishFirstLoad)); };
if (route.slug && !canAdoptPrerender()) loadProcedureContent().then(boot, boot);
else boot();
