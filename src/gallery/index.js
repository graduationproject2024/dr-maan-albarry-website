// Photo gallery viewer — "محطات من مسيرتي العلمية والمهنية" (owner brief 2026-11-23 / 2026-11-30; UI v3 2026-12-06). No dependencies.
//
// API: mount(host, { lang: 'ar'|'en', photos, categories, category? }) → { destroy, setLang, setTheme, getState, open, close, setCategory, setYear, setCollection, reset }
//   photos      entries of src/professional/gallery.js that passed isPublishablePhoto() (the caller filters)
//   categories  GALLERY_CATEGORIES (a category without photos never shows a filter)
// The page prerenders the gallery (./markup.js); mounting adopts that markup, so nothing on the page moves or reloads.
// Without a prerendered gallery (the test harness) the module renders it.
//
// Selection: category, year and event collection (a collection clears the other two; a category or year clears the
// collection). The grid, the live count and the viewer always follow the current selection.
//
// Viewer: a modal <dialog> with the photograph whole, its title, full caption (never cut: the caption panel scrolls) and
// details, and "n / total". Previous/next buttons, arrow keys (RTL-aware), Home/End, swipe with the photo following the
// finger, Escape, a click on the backdrop and the browser's Back button all work; focus stays inside and returns to the
// photo that opened it. Zoom: the zoom button, "+", a double click or a double tap shows the photo at twice the fitted
// size, panned by dragging or scrolling; Escape, "-" or the button return to the fitted view. A loading state shows until
// the full-size file has arrived. Motion is a short fade and settle on transform/opacity only; reduced motion: a fade.
import './styles.css';
import { GAL_T, galleryGrid, galleryMarkup, gallerySelection } from './markup.js';

export const counters = { mounts: 0, destroys: 0, live: 0 };
let uid = 0;
const SVG = (d, size) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
const ICON = {
  close: SVG('M6 6l12 12M18 6 6 18', 22), prev: SVG('m14.5 6-6 6 6 6', 24), next: SVG('m9.5 6 6 6-6 6', 24),
  zoomIn: SVG('M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.7-4.7M10.5 7.5v6M7.5 10.5h6', 22),
  zoomOut: SVG('M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.7-4.7M7.5 10.5h6', 22)
};
const EASE = 'cubic-bezier(.22, 1, .36, 1)';
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOCUSABLE = 'button:not([disabled]):not([hidden]), a[href], [tabindex]:not([tabindex="-1"])';
const ZOOM = 2;

export function mount(host, o = {}) {
  if (!host || host.nodeType !== 1) throw new TypeError('gallery mount(host): host must be an element');
  counters.mounts++; counters.live++;
  const id = `gal${++uid}`;
  const st = { lang: o.lang === 'en' ? 'en' : 'ar', cat: 'all', year: 'all', col: '', index: -1, opener: null, destroyed: false, pushed: false, backPending: false, drag: null, zoom: false, lastTap: -Infinity, ptype: 'mouse' };
  const photos = Array.isArray(o.photos) ? o.photos.slice() : [];
  const categories = o.categories || [];
  const cats = categories.filter((c) => photos.some((p) => p.category === c.id));
  if (o.category && cats.some((c) => c.id === o.category)) st.cat = o.category;
  const offs = [];
  const on = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); offs.push(() => el.removeEventListener(type, fn, opt)); };
  const shown = () => gallerySelection(photos, { category: st.cat, year: st.year, collection: st.col });
  const L = (x) => (x && typeof x === 'object' ? x[st.lang] || x.en || '' : x || '');
  const t = () => GAL_T[st.lang];
  const markup = () => galleryMarkup({ photos, categories, lang: st.lang, category: st.cat, year: st.year, collection: st.col });

  // Adopt the prerendered gallery when it is there and complete; otherwise render it.
  let root = host.querySelector(':scope > .gal');
  const adopted = Boolean(root && root.getAttribute('lang') === st.lang && st.cat === 'all' && root.querySelectorAll('.gal-item').length === photos.length);
  if (!adopted) {
    if (root) root.remove();
    host.insertAdjacentHTML('beforeend', markup());
    root = host.querySelector(':scope > .gal');
  }
  root.classList.add('is-enhanced');
  root.querySelectorAll(':scope > .gal-box').forEach((n) => n.remove()); // never two viewers

  // ---- the viewer ----
  const box = document.createElement('dialog');
  box.className = 'gal-box';
  box.setAttribute('data-runtime', '');
  box.id = `${id}-box`;
  box.setAttribute('aria-labelledby', `${id}-title`);
  box.setAttribute('aria-describedby', `${id}-text`);
  const fig = () => box.querySelector('.gal-box-fig');
  function loaded(img) {
    if (!img.isConnected) return;
    const f = fig();
    f.classList.remove('is-loading');
    f.removeAttribute('aria-busy');
  }
  function boxMarkup() {
    const tt = t();
    box.lang = st.lang; box.dir = st.lang === 'ar' ? 'rtl' : 'ltr';
    box.innerHTML = `
      <div class="gal-box-in">
        <div class="gal-box-bar">
          <p class="gal-pos"></p>
          <div class="gal-box-acts">
            <button type="button" class="gal-zoom" data-act="zoom" aria-pressed="false" aria-label="${tt.zoomIn}">${ICON.zoomIn}</button>
            <button type="button" class="gal-x" data-act="close" aria-label="${tt.close}">${ICON.close}</button>
          </div>
        </div>
        <div class="gal-stage">
          <button type="button" class="gal-nav gal-prev" data-act="prev" aria-label="${tt.prev}">${ICON.prev}</button>
          <figure class="gal-box-fig"><img class="gal-box-img" alt="" decoding="async"><span class="gal-loading"><span class="gal-spin" aria-hidden="true"></span><span class="sr-only">${tt.loading}</span></span></figure>
          <button type="button" class="gal-nav gal-next" data-act="next" aria-label="${tt.next}">${ICON.next}</button>
        </div>
        <div class="gal-box-cap" tabindex="0" role="group" aria-label="${tt.caption}">
          <p class="gal-box-k"></p>
          <h2 class="gal-box-title" id="${id}-title"></h2>
          <p class="gal-box-text" id="${id}-text"></p>
          <p class="gal-box-meta"></p>
        </div>
      </div>`;
    const img = box.querySelector('.gal-box-img');
    img.addEventListener('load', () => loaded(img));
    img.addEventListener('error', () => loaded(img));
  }
  boxMarkup();
  root.appendChild(box);

  const bindThumbs = () => root.querySelectorAll('.gal-thumb').forEach((a) => { a.setAttribute('aria-haspopup', 'dialog'); a.setAttribute('aria-controls', box.id); a.setAttribute('data-runtime-attrs', 'aria-haspopup aria-controls'); });
  bindThumbs();

  // ---- zoom: twice the fitted size, panned by dragging or scrolling ----
  function setZoom(z, at = null) {
    if (z === st.zoom) return;
    const f = fig();
    const img = box.querySelector('.gal-box-img');
    const btn = box.querySelector('.gal-zoom');
    if (z) {
      const r = img.getBoundingClientRect();
      if (!r.width) return;
      const px = at ? Math.min(1, Math.max(0, (at.x - r.left) / r.width)) : 0.5;
      const py = at ? Math.min(1, Math.max(0, (at.y - r.top) / r.height)) : 0.5;
      st.zoom = true;
      box.classList.add('is-zoomed');
      img.style.width = `${Math.round(r.width * ZOOM)}px`;
      img.style.height = `${Math.round(r.height * ZOOM)}px`;
      const fr = f.getBoundingClientRect();
      // keep the chosen point in view (the figure is laid out left to right in both languages: styles.css)
      f.scrollTo({ left: Math.max(0, r.width * ZOOM * px - fr.width / 2), top: Math.max(0, r.height * ZOOM * py - fr.height / 2) });
    } else {
      st.zoom = false;
      box.classList.remove('is-zoomed');
      img.style.width = ''; img.style.height = '';
      f.scrollTo({ left: 0, top: 0 });
    }
    if (btn) {
      btn.setAttribute('aria-pressed', String(st.zoom));
      btn.setAttribute('aria-label', st.zoom ? t().zoomOut : t().zoomIn);
      btn.innerHTML = st.zoom ? ICON.zoomOut : ICON.zoomIn;
    }
  }

  function showPhoto(i, dir = 0) {
    const list = shown();
    if (!list.length) return;
    setZoom(false);
    st.index = (i + list.length) % list.length;
    const p = list[st.index];
    const tt = t();
    const img = box.querySelector('.gal-box-img');
    const f = fig();
    if (img.getAttribute('src') !== p.image) { f.classList.add('is-loading'); f.setAttribute('aria-busy', 'true'); }
    img.width = p.width; img.height = p.height;
    img.sizes = '(min-width: 1024px) 860px, 96vw';
    img.srcset = p.srcset || '';
    img.src = p.image;
    img.alt = L(p.alt);
    if (img.complete && img.naturalWidth) loaded(img);
    const cat = categories.find((c) => c.id === p.category);
    box.querySelector('.gal-box-k').textContent = [cat ? cat[st.lang] : '', p.year ? String(p.year) : ''].filter(Boolean).join(' · ');
    box.querySelector('.gal-box-title').textContent = L(p.title) || L(p.caption);
    box.querySelector('.gal-box-text').textContent = L(p.caption);
    const meta = [L(p.event), L(p.location)].filter(Boolean).join(' · ');
    const metaEl = box.querySelector('.gal-box-meta');
    metaEl.textContent = meta; metaEl.hidden = !meta;
    box.querySelector('.gal-box-cap').scrollTop = 0;
    box.querySelector('.gal-pos').innerHTML = `<span aria-hidden="true" dir="ltr"><bdi>${st.index + 1}</bdi> / <bdi>${list.length}</bdi></span><span class="sr-only">${tt.photo} ${st.index + 1} ${tt.of} ${list.length}</span>`;
    box.querySelectorAll('.gal-nav').forEach((b) => { b.hidden = list.length < 2; });
    // the new photo settles in from the side it came from (mirrored in Arabic); reduced motion: a fade only
    if (dir && typeof f.animate === 'function') {
      f.getAnimations().forEach((a) => a.cancel());
      const sign = (st.lang === 'ar' ? -1 : 1) * dir;
      const from = reduced() ? { opacity: 0 } : { opacity: 0, transform: `translateX(${24 * sign}px)` };
      f.animate([from, { opacity: 1, transform: 'none' }], { duration: reduced() ? 160 : 280, easing: EASE });
    }
  }

  const lock = (yes) => { document.documentElement.classList.toggle('dialog-open', yes); document.documentElement.classList.toggle('gal-locked', yes); };

  function open(i, opener = null) {
    if (st.destroyed) return;
    st.opener = opener || document.activeElement;
    showPhoto(i);
    if (!box.open) {
      if (typeof box.showModal === 'function') box.showModal(); else box.setAttribute('open', '');
      lock(true);
      if (typeof box.animate === 'function') {
        box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced() ? 120 : 200, easing: 'ease-out' });
        if (!reduced()) fig().animate([{ opacity: 0, transform: 'scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE });
      }
      // Back closes the viewer instead of leaving the page: the open viewer owns one history entry
      try { history.pushState({ ...(history.state || {}), galViewer: id }, ''); st.pushed = true; } catch (e) { st.pushed = false; }
    }
    box.querySelector('.gal-x').focus();
  }

  // the viewer's history entry is still the current one (not after a jump further back or a new page: the site's
  // router has then already left the page and tears the gallery down; stepping back would go one page too far)
  const ownEntry = () => Boolean(history.state && history.state.galViewer === id);

  /** Close the viewer. `fromHistory`: Back has already removed the viewer's history entry. */
  function close({ fromHistory = false } = {}) {
    setZoom(false);
    if (box.open) { if (typeof box.close === 'function') box.close(); else box.removeAttribute('open'); }
    lock(false);
    st.index = -1;
    if (st.pushed) { st.pushed = false; if (!fromHistory && ownEntry()) { st.backPending = true; try { history.back(); } catch (e) { st.backPending = false; } } }
    if (st.opener && st.opener.isConnected) st.opener.focus({ preventScroll: true });
    st.opener = null;
  }

  /** Bring the pressed states, the grid, the live count and the reset button in line with the current selection. */
  function refresh(focusSel = '') {
    root.querySelectorAll('.gal-chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === st.cat)));
    root.querySelectorAll('.gal-ychip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.year === String(st.year))));
    root.querySelectorAll('.gal-col').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.col === st.col)));
    const old = root.querySelector('.gal-grid, .gal-empty');
    const list = shown();
    const wrap = document.createElement('div');
    wrap.innerHTML = galleryGrid(list, st.lang);
    if (old) old.replaceWith(wrap.firstElementChild); else root.insertBefore(wrap.firstElementChild, box);
    bindThumbs();
    const status = root.querySelector('.gal-status');
    if (status) status.textContent = t().count(list.length);
    const rs = root.querySelector('.gal-reset');
    if (rs) rs.hidden = st.cat === 'all' && st.year === 'all' && !st.col;
    if (focusSel) root.querySelector(focusSel)?.focus();
  }
  function setCategory(c, focus = false) {
    if (!(c === 'all' || cats.some((x) => x.id === c))) return;
    st.cat = c; st.col = '';
    refresh(focus ? `.gal-chip[data-cat="${CSS.escape(c)}"]` : '');
  }
  function setYear(y, focus = false) {
    const v = y === 'all' ? 'all' : String(y);
    if (v !== 'all' && !photos.some((p) => String(p.year) === v)) return;
    st.year = v; st.col = '';
    refresh(focus ? `.gal-ychip[data-year="${CSS.escape(v)}"]` : '');
  }
  function setCollection(c, focus = false) {
    const next = st.col === c ? '' : c; // a second press returns to all photos
    if (next && !root.querySelector(`.gal-col[data-col="${CSS.escape(next)}"]`)) return;
    st.col = next; st.cat = 'all'; st.year = 'all';
    refresh(focus ? `.gal-col[data-col="${CSS.escape(c)}"]` : '');
  }
  function reset(focus = false) {
    st.cat = 'all'; st.year = 'all'; st.col = '';
    refresh(focus ? '.gal-chip[data-cat="all"]' : '');
  }

  on(root, 'click', (e) => {
    const chip = e.target.closest('.gal-chip');
    if (chip) { setCategory(chip.dataset.cat, true); return; }
    const ychip = e.target.closest('.gal-ychip');
    if (ychip) { setYear(ychip.dataset.year, true); return; }
    const col = e.target.closest('.gal-col');
    if (col) { setCollection(col.dataset.col, true); return; }
    if (e.target.closest('.gal-reset')) { reset(true); return; }
    const th = e.target.closest('[data-open]');
    if (th && !box.contains(th)) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab still opens the file
      e.preventDefault(); open(Number(th.dataset.open), th); return;
    }
    const a = e.target.closest('[data-act]');
    if (a && box.contains(a)) {
      if (a.dataset.act === 'close') close();
      else if (a.dataset.act === 'prev') showPhoto(st.index - 1, -1);
      else if (a.dataset.act === 'next') showPhoto(st.index + 1, 1);
      else if (a.dataset.act === 'zoom') setZoom(!st.zoom);
      return;
    }
    if (e.target === box) close(); // the backdrop
  });
  on(box, 'dblclick', (e) => { if (st.ptype !== 'mouse') return; /* touch and pen use the tap detector below */ if (e.target.closest('.gal-box-img')) { e.preventDefault(); setZoom(!st.zoom, { x: e.clientX, y: e.clientY }); } });
  on(box, 'keydown', (e) => {
    if (!box.open) return;
    const rtl = st.lang === 'ar';
    const inCaption = Boolean(e.target.closest && e.target.closest('.gal-box-cap')); // the caption panel scrolls with the keys
    if (e.key === 'Escape') { e.preventDefault(); if (st.zoom) setZoom(false); else close(); }
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !inCaption) {
      e.preventDefault();
      const d = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
      showPhoto(st.index + d, d);
    } else if (e.key === 'Home' && !inCaption) { e.preventDefault(); showPhoto(0, -1); }
    else if (e.key === 'End' && !inCaption) { e.preventDefault(); showPhoto(shown().length - 1, 1); }
    else if ((e.key === '+' || e.key === '=') && !st.zoom) { e.preventDefault(); setZoom(true); }
    else if (e.key === '-' && st.zoom) { e.preventDefault(); setZoom(false); }
    else if (e.key === 'Tab') { // focus stays inside the viewer
      const f = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !box.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  });
  on(box, 'cancel', (e) => { e.preventDefault(); if (st.zoom) setZoom(false); else close(); }); // a native Escape still restores focus and history
  on(window, 'popstate', () => {
    // the step back that closing asked for: never closes a viewer re-opened before it landed
    if (st.backPending) { st.backPending = false; if (box.open && !ownEntry()) st.pushed = false; return; }
    if (box.open && st.pushed && !ownEntry()) { st.pushed = false; close({ fromHistory: true }); }
  });

  // swipe: the photo follows the finger; a long or quick swipe changes photo, a short one settles back.
  // Zoomed: dragging pans the photo instead (touch pans natively); a double tap returns to the fitted view.
  on(box, 'pointerdown', (e) => {
    if (!e.isPrimary || !e.target.closest('.gal-box-fig')) return;
    const now = performance.now();
    st.ptype = e.pointerType;
    const f = fig();
    st.drag = { x: e.clientX, y: e.clientY, t: now, dx: 0, axis: null, id: e.pointerId, sl: f.scrollLeft, stp: f.scrollTop, img: Boolean(e.target.closest('.gal-box-img')), moved: 0 };
  });
  on(box, 'pointermove', (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.moved = Math.max(d.moved, Math.hypot(dx, dy));
    if (st.zoom) { if (e.pointerType === 'mouse') { const f = fig(); f.scrollLeft = d.sl - dx; f.scrollTop = d.stp - dy; } return; }
    if (!d.axis && Math.hypot(dx, dy) > 8) d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (d.axis !== 'x') return;
    d.dx = dx;
    if (!reduced()) { const el = fig(); el.style.transform = `translateX(${dx}px)`; el.style.opacity = String(Math.max(0.55, 1 - Math.abs(dx) / 700)); }
  });
  const endDrag = (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    st.drag = null;
    // double tap (touch / pen): both taps must be short and still; a swipe or a pan never arms it
    if (e.type === 'pointerup' && e.pointerType !== 'mouse') {
      const t = performance.now();
      const still = d.moved <= 10 && t - d.t < 300;
      if (still && d.img && t - st.lastTap < 300) { st.lastTap = -Infinity; setZoom(!st.zoom, { x: e.clientX, y: e.clientY }); return; }
      st.lastTap = still ? t : -Infinity; // -Infinity = no earlier tap (0 would count as a tap in the page's first 300 ms)
    } else st.lastTap = -Infinity;
    if (st.zoom) return;
    const el = fig();
    const v = Math.abs(d.dx) / Math.max(1, performance.now() - d.t); // px per ms
    const go = d.axis === 'x' && (Math.abs(d.dx) > 60 || (Math.abs(d.dx) > 24 && v > 0.45));
    el.style.transform = ''; el.style.opacity = '';
    if (go) {
      const fwd = st.lang === 'ar' ? d.dx > 0 : d.dx < 0;
      showPhoto(st.index + (fwd ? 1 : -1), fwd ? 1 : -1);
    } else if (d.axis === 'x' && !reduced() && typeof el.animate === 'function') {
      el.animate([{ transform: `translateX(${d.dx}px)` }, { transform: 'none' }], { duration: 260, easing: EASE });
    }
  };
  on(box, 'pointerup', endDrag);
  on(box, 'pointercancel', endDrag);

  return {
    destroy() {
      if (st.destroyed) return;
      if (box.open) close();
      offs.splice(0).forEach((f) => f());
      box.remove();
      if (adopted) root.classList.remove('is-enhanced'); else root.remove();
      st.destroyed = true; counters.destroys++; counters.live--;
    },
    setLang(l) {
      const next = l === 'en' ? 'en' : 'ar';
      if (next === st.lang) return;
      const wasOpen = box.open ? st.index : -1;
      st.lang = next;
      root.lang = next; root.dir = next === 'ar' ? 'rtl' : 'ltr';
      const fresh = document.createElement('div');
      fresh.innerHTML = markup();
      for (const sel of ['.gal-tools', '.gal-cols', '.gal-bar']) {
        const cur = root.querySelector(`:scope > ${sel}`), nf = fresh.querySelector(`.gal > ${sel}`);
        if (cur && nf) cur.replaceWith(nf);
      }
      refresh();
      boxMarkup();
      if (wasOpen >= 0) {
        showPhoto(wasOpen);
        // boxMarkup() replaced the focused control: keep focus inside the open viewer
        box.querySelector('[data-act="close"]')?.focus();
      }
    },
    setTheme() { /* colours follow the page tokens */ },
    getState: () => ({ lang: st.lang, category: st.cat, year: st.year, collection: st.col, count: shown().length, total: photos.length, open: box.open, index: st.index, zoom: st.zoom }),
    open: (i) => open(i),
    close: () => close(),
    setCategory: (c) => setCategory(c),
    setYear: (y) => setYear(y),
    setCollection: (c) => setCollection(c),
    reset: () => reset()
  };
}
