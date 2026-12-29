// The assistant window: a dialog that searches the published site. Loaded on the first tap. It is not modal (the
// booking bar stays usable); Tab stays inside it while it has focus, and Esc leaves.
//
// Privacy: the question lives in the input element only. It goes to the worker in this browser and is never stored,
// put in an address, logged or sent. Clear, close, a language change and leaving the page empty it.
import './styles.css';
import { TOPICS } from '../../content/assistant/library.js';
import { reachableEntries } from './reachable.js';
import { keepFocus } from '../keep-focus.js';
import { pathFor, sectionPage } from '../../site-routes.js';
import { PROCEDURES } from '../../doctor-data.js';
import { ruleResult, settle } from './rules.js';
import { createRanker } from './ranker.js';
import { resolveAnswer, RED_FLAGS, DOCTOR } from './resolve.js';
import { UI, REFUSALS } from './replies.js';

const NARROW = '(max-width: 639px)';

export function createPanel({ flags, trigger }) {
  const entries = reachableEntries(flags);
  const live = new Map(entries.map((e) => [e.id, e]));
  const ranker = createRanker(entries);
  let lang = null;
  let turn = 0;
  const el = {};

  const t = (key) => UI[lang][key];

  /** A DOM element. Text is always set as text, never parsed as HTML. */
  function h(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) {
      if (name === 'onClick') node.addEventListener('click', value);
      else if (value !== false && value !== null) node.setAttribute(name, value === true ? '' : value);
    }
    node.append(...children.flat().filter((c) => c !== null && c !== false));
    return node;
  }
  /** Text with its long digit runs (phone numbers) kept left to right. */
  const words = (text) => String(text).split(/(\+?\d[\d ]{4,}\d)/).map((part, i) => (i % 2 ? h('bdi', { dir: 'ltr' }, part) : part));

  // ---------- links ----------
  function internal(href, label, className) {
    return h('a', {
      href, class: className, 'data-nav': true,
      // on a phone the window covers the page, so it closes and the visitor sees where the link went
      onClick: () => { if (matchMedia(NARROW).matches) close(false); },
    }, label);
  }
  const external = (href, label, className, newTab = true) => h('a', { href, class: className, target: newTab && '_blank', rel: newTab && 'noopener noreferrer' }, label);
  const hrefOf = ({ page, slug, anchor }) => `${pathFor(lang, slug || null, page || null)}#${anchor}`;
  const pageName = ({ page, slug }) => {
    if (slug) return PROCEDURES.find((p) => p.slug === slug)?.name[lang];
    return sectionPage(page)?.crumb[lang] || (lang === 'ar' ? 'الصفحة الرئيسية' : 'Home page');
  };

  function action(kind, className = 'btn btn-quiet btn-sm') {
    const c = DOCTOR.contact;
    if (kind === 'call') return external(`tel:${c.clinicDirect.tel}`, t('call'), className, false);
    if (kind === 'callCenter') return external(`tel:${c.callCenter.tel}`, t('callCenter'), className, false);
    if (kind === 'whatsapp') return external(`https://wa.me/${c.whatsapp.number}`, t('whatsapp'), className); // no prefilled text
    if (kind === 'map') return external(DOCTOR.clinic.mapUrl, t('map'), className);
    return external(c.bookingUrl, t('booking'), className);
  }
  const contacts = () => h('p', { class: 'asst-actions' }, action('call'), action('whatsapp'), action('callCenter'));

  // ---------- replies ----------
  const chip = (label, onClick) => h('button', { type: 'button', class: 'asst-chip', onClick }, label);
  const entryChip = (entry) => chip(entry.title[lang], () => { show(answerView(entry)); });

  function answerView(entry) {
    const blocks = resolveAnswer(entry, lang).map((b) => {
      const label = b.label ? [`${b.label}: `] : [];
      if (b.type === 'p') return h('p', {}, label, b.label ? h('bdi', {}, b.text) : words(b.text));
      return [b.label ? h('p', {}, b.label) : null, h('ul', {}, b.items.map((i) => h('li', {}, i.term ? [h('strong', {}, i.term), ': '] : [], words(i.text))))];
    });
    const next = entry.next && (entry.next.external
      ? action(entry.next.external, 'btn btn-primary btn-sm')
      : internal(hrefOf(entry.next), `${t('next')}: ${pageName(entry.next)}`, 'btn btn-primary btn-sm'));
    return h('section', { class: 'asst-answer', 'data-entry': entry.id },
      h('h3', {}, entry.title[lang]),
      blocks,
      entry.scope === 'medical' ? h('p', { class: 'asst-note' }, t('medical')) : null,
      h('p', { class: 'asst-source' }, internal(hrefOf(entry.source), `${t('source')}: ${pageName(entry.source)}`, 'link-quiet')),
      next ? h('p', { class: 'asst-actions' }, next) : null);
  }

  /** The approved urgent-care text of the site, and nothing that could read as "book and wait". */
  const urgentView = () => h('section', { class: 'asst-urgent-reply', role: 'alert' },
    h('h3', {}, RED_FLAGS.title[lang]),
    h('p', { class: 'asst-urgent-action' }, RED_FLAGS.action[lang]),
    h('ul', {}, RED_FLAGS.items[lang].map((item) => h('li', {}, item))),
    h('p', {}, internal(`${pathFor(lang, null, 'education')}#red-flags`, `${t('source')}: ${pageName({ page: 'education' })}`, 'link-quiet')));

  function view(result) {
    if (result.kind === 'urgent') return urgentView();
    // not sure of the message, or a weak sign of trouble in it: the same advice in full, then what was found
    if (result.kind === 'urgent-first') {
      return h('section', { class: 'asst-urgent-first', 'data-reply': 'urgent-first' }, urgentView(), h('p', { class: 'asst-note' }, t('unsure')), view(result.then));
    }
    if (result.kind === 'refuse') return h('section', { class: 'asst-reply', 'data-reply': result.category }, h('p', {}, REFUSALS[result.category][lang]), contacts());
    if (result.kind === 'answer') return answerView(live.get(result.intent));
    const simple = result.simple ? h('p', { class: 'asst-note' }, t('basic')) : null;
    if (result.kind === 'suggest') {
      return h('section', { class: 'asst-reply', 'data-reply': 'suggest' }, simple,
        h('p', {}, t('suggest')), h('div', { class: 'asst-chips' }, result.suggestions.map((id) => entryChip(live.get(id)))), contacts());
    }
    return h('section', { class: 'asst-reply', 'data-reply': 'contact' }, simple, h('p', {}, t('contact')), contacts());
  }

  function show(node) {
    turn++;
    el.out.replaceChildren(node);
    el.body.scrollTop += node.getBoundingClientRect().top - el.body.getBoundingClientRect().top - 8;
  }

  async function ask() {
    const question = el.input.value.trim();
    if (!question) { el.input.focus(); return; }
    // the urgent rules run here, before and without the worker
    const fixed = ruleResult(question);
    if (fixed?.kind === 'urgent') { show(view(fixed)); return; }
    const mine = ++turn;
    el.out.replaceChildren(h('p', { class: 'asst-note' }, t('loading')));
    const { read, ...ranked } = await ranker.rank(question);
    if (mine === turn) show(view(settle(question, fixed || ranked, read))); // cleared, closed or asked again in the meantime: drop it
  }

  // ---------- topics ----------
  function topicList(topic) {
    const list = entries.filter((e) => e.topic === topic.id);
    el.topics.replaceChildren(
      h('h3', {}, topic[lang]),
      h('div', { class: 'asst-chips' }, list.map(entryChip)),
      chip(t('back'), () => { allTopics(); el.topics.querySelector('button').focus(); }),
    );
    el.topics.querySelector('button').focus();
  }
  function allTopics() {
    el.topics.replaceChildren(
      h('h3', {}, t('topics')),
      h('div', { class: 'asst-chips' }, TOPICS.filter((topic) => entries.some((e) => e.topic === topic.id)).map((topic) => chip(topic[lang], () => topicList(topic)))),
    );
  }

  function clear() {
    turn++;
    if (!el.input) return;
    el.input.value = '';
    el.out.replaceChildren();
    allTopics();
  }

  // ---------- the window ----------
  function build() {
    el.input = h('input', {
      id: 'asst-q', type: 'text', maxlength: 300, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off',
      // the browser's spelling service may send what is typed to its maker
      spellcheck: 'false', enterkeyhint: 'search', placeholder: t('placeholder'),
    });
    el.input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ask(); } });
    el.out = h('div', { class: 'asst-out', 'aria-live': 'polite' });
    el.topics = h('div', { class: 'asst-topics' });
    el.body = h('div', { class: 'asst-body' },
      h('p', { class: 'asst-intro' }, t('intro')),
      h('p', {}, internal(`${pathFor(lang, null, 'education')}#red-flags`, t('urgentLink'), 'link-quiet link-alert')),
      el.out, el.topics);
    el.dialog.replaceChildren(
      h('div', { class: 'asst-head' },
        h('h2', { id: 'asst-title' }, t('title')),
        h('button', { type: 'button', class: 'asst-close', 'aria-label': t('close'), onClick: () => close() }, '×')),
      el.body,
      h('div', { class: 'asst-foot' },
        h('label', { for: 'asst-q' }, t('label')),
        h('div', { class: 'asst-row' },
          el.input,
          h('button', { type: 'button', class: 'btn btn-primary btn-sm asst-send', onClick: ask }, t('send')),
          h('button', { type: 'button', class: 'btn btn-quiet btn-sm asst-clear', onClick: () => { clear(); el.input.focus(); } }, t('clear'))),
        h('p', { class: 'asst-privacy' }, t('privacy'))),
    );
    allTopics();
  }

  /** On a phone the window covers the page, so what is behind it must not take focus. */
  function setBehind(inert) {
    const on = inert && matchMedia(NARROW).matches;
    for (const node of document.querySelectorAll('#app > main, #app > footer')) node.inert = on;
  }

  /** Follows the page's language; called after every re-render of the page. */
  function sync() {
    const now = document.documentElement.lang === 'en' ? 'en' : 'ar';
    if (now !== lang) {
      lang = now;
      turn++;
      el.dialog.setAttribute('lang', lang);
      el.dialog.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
      build();
    }
    if (el.dialog.open) setBehind(true);
  }

  function open() {
    sync();
    ranker.start();
    if (!el.dialog.open) el.dialog.show();
    setBehind(true);
    trigger.setAttribute('aria-expanded', 'true');
    el.input.focus();
  }

  function close(returnFocus = true) {
    if (!el.dialog.open) return;
    clear();
    el.dialog.close();
    setBehind(false);
    trigger.setAttribute('aria-expanded', 'false');
    if (returnFocus) trigger.focus();
  }

  el.dialog = h('dialog', { id: 'asst-panel', class: 'asst-panel', 'data-runtime': true, 'data-assistant': true, 'aria-labelledby': 'asst-title' });
  el.dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'Tab') keepFocus(e, el.dialog, 'a[href], button, input');
  });
  document.body.append(el.dialog);
  addEventListener('pagehide', clear);

  return { open, close, sync, isOpen: () => el.dialog.open };
}
