// Research page tools — search (Arabic and English), year, field and record-status filters, sort, live result count and empty state.
// Lazily loaded by main.js. The list itself is prerendered (main.js renderResearchPage) and readable without JavaScript;
// this module only shows, hides and reorders it, so nothing reloads. Matching: src/professional/research.js.
//
// enhance(root, { lang }) → { destroy, getState, set }
import { RESEARCH, researchMatches, researchStatus } from '../professional/research.js';

const T = {
  ar: { shown: (n, total) => (n === total ? `يُعرض كل الأبحاث (${total})` : `يُعرض ${n} من ${total}`), none: 'لا توجد نتائج' },
  en: { shown: (n, total) => (n === total ? `Showing all ${total} research topics` : `Showing ${n} of ${total}`), none: 'No results' }
};

export function enhance(root, { lang = 'ar' } = {}) {
  if (!root) throw new TypeError('research enhance(root): root is required');
  const t = T[lang === 'en' ? 'en' : 'ar'];
  const form = root.querySelector('[data-rs-form]');
  const q = root.querySelector('#rs-q'), year = root.querySelector('#rs-year'), cat = root.querySelector('#rs-cat'), sort = root.querySelector('#rs-sort'), status = root.querySelector('#rs-status');
  const list = root.querySelector('.rs-years');
  const count = root.querySelector('.rs-count');
  const empty = root.querySelector('.rs-empty');
  const resets = [...root.querySelectorAll('[data-rs-reset]')];
  const byId = new Map(RESEARCH.map((r) => [r.id, r]));
  const offs = [];
  const on = (el, type, fn) => { if (!el) return; el.addEventListener(type, fn); offs.push(() => el.removeEventListener(type, fn)); };
  root.classList.add('is-enhanced');

  function apply() {
    const query = q ? q.value : '', y = year ? year.value : '', c = cat ? cat.value : '', s = status ? status.value : '';
    let n = 0;
    for (const item of root.querySelectorAll('.rs-item')) {
      const rec = byId.get(item.id);
      const ok = Boolean(rec) && (!y || String(rec.year) === y) && (!c || rec.category === c) && (!s || researchStatus(rec) === s) && researchMatches(rec, query);
      item.hidden = !ok;
      if (ok) n++;
    }
    for (const g of root.querySelectorAll('.rs-year')) g.hidden = !g.querySelector('.rs-item:not([hidden])');
    // newest or oldest first: reorder the year groups (items inside a year keep their order)
    if (list && sort) {
      const groups = [...list.children];
      const dir = sort.value === 'old' ? 1 : -1;
      const sorted = [...groups].sort((a, b) => dir * (Number(a.dataset.year) - Number(b.dataset.year)));
      if (sorted.some((g, i) => g !== groups[i])) sorted.forEach((g) => list.appendChild(g));
    }
    const total = byId.size;
    if (count) count.textContent = n ? t.shown(n, total) : t.none;
    if (empty) empty.hidden = n > 0;
    if (list) list.hidden = n === 0;
    const filtered = Boolean((q && q.value.trim()) || y || c || s);
    resets.forEach((b) => { if (!b.closest('.rs-empty')) b.hidden = !filtered; });
    return n;
  }
  function reset() {
    if (q) q.value = '';
    if (year) year.value = '';
    if (cat) cat.value = '';
    if (status) status.value = '';
    apply();
    q && q.focus();
  }

  on(form, 'submit', (e) => { e.preventDefault(); apply(); });
  on(q, 'input', apply);
  on(q, 'search', apply);
  [year, cat, sort, status].forEach((el) => on(el, 'change', apply));
  resets.forEach((b) => on(b, 'click', reset));
  apply();

  return {
    destroy() { offs.splice(0).forEach((f) => f()); root.classList.remove('is-enhanced'); },
    getState: () => ({ query: q ? q.value : '', year: year ? year.value : '', category: cat ? cat.value : '', status: status ? status.value : '', sort: sort ? sort.value : 'new', shown: root.querySelectorAll('.rs-item:not([hidden])').length }),
    set({ query, y, c, s, v } = {}) {
      if (q && query !== undefined) q.value = query;
      if (year && y !== undefined) year.value = y;
      if (cat && c !== undefined) cat.value = c;
      if (sort && s !== undefined) sort.value = s;
      if (status && v !== undefined) status.value = v;
      return apply();
    }
  };
}
