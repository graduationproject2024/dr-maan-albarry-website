// Photo gallery viewer — "محطات من مسيرتي العلمية والمهنية" (owner brief 2026-11-23 / 2026-11-30). No dependencies.
//
// API: mount(host, { lang: 'ar'|'en', photos, categories, category? }) → { destroy, setLang, setTheme, getState, open, close, setCategory }
//   photos      entries of src/professional/gallery.js that passed isPublishablePhoto() (the caller filters)
//   categories  GALLERY_CATEGORIES (a category without photos never shows a filter)
// The page prerenders the grid (./markup.js); mounting adopts that markup, so nothing on the page moves or reloads. Without
// a prerendered grid (the test harness) the module renders it.
//
// Viewer: a modal <dialog> with the photograph whole, its title, full caption and details, and "n / total". Previous/next
// buttons, arrow keys (RTL-aware), swipe with the photo following the finger, Escape, a click on the backdrop and the
// browser's Back button all work; focus stays inside and returns to the photo that opened it. Motion is a short fade and
// settle on transform/opacity only; with reduced motion it is a plain cross-fade.
import './styles.css';
import { GAL_T, galleryGrid, galleryMarkup } from './markup.js';

export const counters = { mounts: 0, destroys: 0, live: 0 };
let uid = 0;
const SVG = (d, size) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
const ICON = { close: SVG('M6 6l12 12M18 6 6 18', 22), prev: SVG('m14.5 6-6 6 6 6', 24), next: SVG('m9.5 6 6 6-6 6', 24) };
const EASE = 'cubic-bezier(.22, 1, .36, 1)';
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOCUSABLE = 'button:not([disabled]):not([hidden]), a[href], [tabindex]:not([tabindex="-1"])';

export function mount(host, o = {}) {
  if (!host || host.nodeType !== 1) throw new TypeError('gallery mount(host): host must be an element');
  counters.mounts++; counters.live++;
  const id = `gal${++uid}`;
  const st = { lang: o.lang === 'en' ? 'en' : 'ar', cat: 'all', index: -1, opener: null, destroyed: false, pushed: false, drag: null };
  const photos = Array.isArray(o.photos) ? o.photos.slice() : [];
  const categories = o.categories || [];
  const cats = categories.filter((c) => photos.some((p) => p.category === c.id));
  if (o.category && cats.some((c) => c.id === o.category)) st.cat = o.category;
  const offs = [];
  const on = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); offs.push(() => el.removeEventListener(type, fn, opt)); };
  const shown = () => photos.filter((p) => st.cat === 'all' || p.category === st.cat);
  const L = (x) => (x && typeof x === 'object' ? x[st.lang] || x.en || '' : x || '');
  const t = () => GAL_T[st.lang];

  // Adopt the prerendered gallery when it is there and complete; otherwise render it.
  let root = host.querySelector(':scope > .gal');
  const adopted = Boolean(root && root.getAttribute('lang') === st.lang && st.cat === 'all' && root.querySelectorAll('.gal-item').length === photos.length);
  if (!adopted) {
    if (root) root.remove();
    host.insertAdjacentHTML('beforeend', galleryMarkup({ photos, categories, lang: st.lang, category: st.cat }));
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
  function boxMarkup() {
    const tt = t();
    box.lang = st.lang; box.dir = st.lang === 'ar' ? 'rtl' : 'ltr';
    box.innerHTML = `
      <div class="gal-box-in">
        <div class="gal-box-bar">
          <p class="gal-pos"></p>
          <button type="button" class="gal-x" data-act="close" aria-label="${tt.close}">${ICON.close}</button>
        </div>
        <div class="gal-stage">
          <button type="button" class="gal-nav gal-prev" data-act="prev" aria-label="${tt.prev}">${ICON.prev}</button>
          <figure class="gal-box-fig"><img class="gal-box-img" alt="" decoding="async"></figure>
          <button type="button" class="gal-nav gal-next" data-act="next" aria-label="${tt.next}">${ICON.next}</button>
        </div>
        <div class="gal-box-cap">
          <p class="gal-box-k"></p>
          <h2 class="gal-box-title" id="${id}-title"></h2>
          <p class="gal-box-text" id="${id}-text"></p>
          <p class="gal-box-meta"></p>
        </div>
      </div>`;
  }
  boxMarkup();
  root.appendChild(box);

  const bindThumbs = () => root.querySelectorAll('.gal-thumb').forEach((a) => { a.setAttribute('aria-haspopup', 'dialog'); a.setAttribute('aria-controls', box.id); a.setAttribute('data-runtime-attrs', 'aria-haspopup aria-controls'); });
  bindThumbs();
  const fig = () => box.querySelector('.gal-box-fig');

  function showPhoto(i, dir = 0) {
    const list = shown();
    if (!list.length) return;
    st.index = (i + list.length) % list.length;
    const p = list[st.index];
    const tt = t();
    const img = box.querySelector('.gal-box-img');
    img.width = p.width; img.height = p.height;
    img.sizes = '(min-width: 1180px) 1080px, 96vw';
    img.srcset = p.srcset || '';
    img.src = p.image;
    img.alt = L(p.alt);
    const cat = categories.find((c) => c.id === p.category);
    box.querySelector('.gal-box-k').textContent = [cat ? cat[st.lang] : '', p.year ? String(p.year) : ''].filter(Boolean).join(' · ');
    box.querySelector('.gal-box-title').textContent = L(p.title) || L(p.caption);
    box.querySelector('.gal-box-text').textContent = L(p.caption);
    const meta = [L(p.event), L(p.location)].filter(Boolean).join(' · ');
    const metaEl = box.querySelector('.gal-box-meta');
    metaEl.textContent = meta; metaEl.hidden = !meta;
    box.querySelector('.gal-pos').innerHTML = `<span aria-hidden="true" dir="ltr"><bdi>${st.index + 1}</bdi> / <bdi>${list.length}</bdi></span><span class="sr-only">${tt.photo} ${st.index + 1} ${tt.of} ${list.length}</span>`;
    box.querySelectorAll('.gal-nav').forEach((b) => { b.hidden = list.length < 2; });
    // the new photo settles in from the side it came from (mirrored in Arabic); reduced motion: a fade only
    const el = fig();
    if (dir && typeof el.animate === 'function') {
      el.getAnimations().forEach((a) => a.cancel());
      const sign = (st.lang === 'ar' ? -1 : 1) * dir;
      const from = reduced() ? { opacity: 0 } : { opacity: 0, transform: `translateX(${24 * sign}px)` };
      el.animate([from, { opacity: 1, transform: 'none' }], { duration: reduced() ? 160 : 280, easing: EASE });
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

  /** Close the viewer. `fromHistory`: Back has already removed the viewer's history entry. */
  function close({ fromHistory = false } = {}) {
    if (box.open) { if (typeof box.close === 'function') box.close(); else box.removeAttribute('open'); }
    lock(false);
    st.index = -1;
    if (st.pushed) { st.pushed = false; if (!fromHistory) { try { history.back(); } catch (e) { /* ignore */ } } }
    if (st.opener && st.opener.isConnected) st.opener.focus({ preventScroll: true });
    st.opener = null;
  }

  function setCategory(c, focus = false) {
    if (!(c === 'all' || cats.some((x) => x.id === c))) return;
    st.cat = c;
    root.querySelectorAll('.gal-chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cat === c)));
    const old = root.querySelector('.gal-grid, .gal-empty');
    const list = shown();
    const wrap = document.createElement('div');
    wrap.innerHTML = galleryGrid(list, st.lang);
    if (old) old.replaceWith(wrap.firstElementChild); else root.insertBefore(wrap.firstElementChild, box);
    bindThumbs();
    const status = root.querySelector('.gal-status');
    if (status) status.textContent = t().count(list.length);
    if (focus) root.querySelector(`.gal-chip[data-cat="${CSS.escape(c)}"]`)?.focus();
  }

  on(root, 'click', (e) => {
    const chip = e.target.closest('.gal-chip');
    if (chip) { setCategory(chip.dataset.cat, true); return; }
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
      return;
    }
    if (e.target === box) close(); // the backdrop
  });
  on(box, 'keydown', (e) => {
    if (!box.open) return;
    const rtl = st.lang === 'ar';
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const d = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
      showPhoto(st.index + d, d);
    } else if (e.key === 'Home') { e.preventDefault(); showPhoto(0, -1); }
    else if (e.key === 'End') { e.preventDefault(); showPhoto(shown().length - 1, 1); }
    else if (e.key === 'Tab') { // focus stays inside the viewer
      const f = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !box.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  });
  on(box, 'cancel', (e) => { e.preventDefault(); close(); }); // a native Escape still restores focus and history
  on(window, 'popstate', () => { if (box.open && st.pushed && !(history.state && history.state.galViewer === id)) { st.pushed = false; close({ fromHistory: true }); } });

  // swipe: the photo follows the finger; a long or quick swipe changes photo, a short one settles back
  on(box, 'pointerdown', (e) => {
    if (!e.isPrimary || !e.target.closest('.gal-box-fig')) return;
    st.drag = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, axis: null, id: e.pointerId };
  });
  on(box, 'pointermove', (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.axis && Math.hypot(dx, dy) > 8) d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (d.axis !== 'x') return;
    d.dx = dx;
    if (!reduced()) { const el = fig(); el.style.transform = `translateX(${dx}px)`; el.style.opacity = String(Math.max(0.55, 1 - Math.abs(dx) / 700)); }
  });
  const endDrag = (e) => {
    const d = st.drag;
    if (!d || e.pointerId !== d.id) return;
    st.drag = null;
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
      fresh.innerHTML = galleryMarkup({ photos, categories, lang: next, category: st.cat });
      const chips = root.querySelector('.gal-filter'), nf = fresh.querySelector('.gal-filter');
      if (chips && nf) chips.replaceWith(nf);
      setCategory(st.cat);
      boxMarkup();
      if (wasOpen >= 0) {
        showPhoto(wasOpen);
        // boxMarkup() replaced the focused control: keep focus inside the open viewer
        box.querySelector('[data-act="close"]')?.focus();
      }
    },
    setTheme() { /* colours follow the page tokens */ },
    getState: () => ({ lang: st.lang, category: st.cat, count: shown().length, total: photos.length, open: box.open, index: st.index }),
    open: (i) => open(i),
    close: () => close(),
    setCategory: (c) => setCategory(c)
  };
}
