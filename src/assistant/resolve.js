// Turns the refs of a library entry into the published text they point at. Runs on the page (and in Node for the
// library check). Answers are never retyped: what is shown is what these modules export today.
import * as doctorData from '../../doctor-data.js';
import * as site from '../site/content.js';
import * as procedures from '../procedures/content.js';
import * as lensLab from '../lens-lab/content.js';
import * as videos from '../professional/videos.js';

export const MODULES = { D: doctorData, S: site, P: procedures, L: lensLab, V: videos };
export const RED_FLAGS = site.RED_FLAGS;
export const DOCTOR = doctorData.DOCTOR;

/** "<alias>#dot.path" -> the value. Throws with the step that failed. */
export function follow(ref, lang, modules = MODULES) {
  const [alias, path] = ref.split('#');
  const steps = path.split(/\.(?![^[]*\])/);
  const walk = (value, i) => {
    if (i === steps.length) return value;
    if (steps[i] === '*') {
      if (!Array.isArray(value)) throw new Error(`${ref}: "*" needs a list`);
      return value.map((item) => walk(item, i + 1));
    }
    const [, key, field, wanted] = steps[i].replace('{lang}', lang).match(/^([^[]*)(?:\[([^=\]]+)=([^\]]*)\])?$/);
    let next = key ? value?.[key] : value;
    if (field !== undefined) next = Array.isArray(next) ? next.find((x) => String(x?.[field]) === wanted) : undefined;
    if (next === undefined || next === null) throw new Error(`${ref} (${lang}): nothing at "${steps[i]}"`);
    return walk(next, i + 1);
  };
  return walk(modules[alias], 0);
}

const isText = (v) => typeof v === 'string' && v.trim().length > 0;
/** ["title", "text"] or ["name", "code", "description"] */
const isRow = (v) => Array.isArray(v) && v.length >= 2 && v.every((x) => typeof x === 'string');

function block(value, ref) {
  if (isText(value)) return { type: 'p', text: value };
  // a list of strings is a list; a list of rows ([title, text] or [name, code, description]) shows "title: text"
  if (Array.isArray(value) && value.length) {
    return {
      type: 'ul',
      items: value.map((item) => {
        if (isText(item)) return { text: item };
        if (isRow(item)) return { term: item[0], text: item[item.length - 1] };
        throw new Error(`${ref}: a list item is not text`);
      }),
    };
  }
  throw new Error(`${ref}: not text`);
}

/** The blocks to show for an entry: { type: 'p', text, label? } or { type: 'ul', items: [{ term?, text }] }. */
export function resolveAnswer(entry, lang, modules = MODULES) {
  return entry.answer.map((part) => {
    if (part.text) return { type: 'p', text: part.text[lang] };
    const out = block(follow(part.ref, lang, modules), part.ref);
    return part.label ? { ...out, label: part.label[lang] } : out;
  });
}

export const plainText = (blocks) => blocks.map((b) => (b.type === 'p' ? b.text : b.items.map((i) => `${i.term || ''} ${i.text}`).join(' '))).join(' ');
