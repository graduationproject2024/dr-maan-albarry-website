// Feature extraction shared by the trainer and the worker: word 1-2-grams and character 3-5-grams, hashed with
// FNV-1a into a fixed number of buckets (no vocabulary file), sublinear TF x IDF, L2 norm.
import { tokens } from './normalize.js';

export const BUCKETS = 4096;

export function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** bucket -> raw count */
export function counts(text) {
  const words = tokens(text);
  const out = new Map();
  const add = (key) => { const b = hash(key) % BUCKETS; out.set(b, (out.get(b) || 0) + 1); };
  words.forEach((w, i) => {
    add(`w ${w}`);
    if (i) add(`b ${words[i - 1]} ${w}`);
    const t = `<${w}>`;
    for (let n = 3; n <= 5; n++) for (let j = 0; j + n <= t.length; j++) add(`c ${t.slice(j, j + n)}`);
  });
  return out;
}

/** Sparse L2-normalised TF-IDF vector [indices, values]. `idf` is indexed by bucket. */
export function vector(text, idf) {
  const c = counts(text);
  const idx = [...c.keys()].sort((a, b) => a - b);
  const val = idx.map((b) => (1 + Math.log(c.get(b))) * idf[b]);
  const norm = Math.sqrt(val.reduce((s, v) => s + v * v, 0)) || 1;
  return [idx, val.map((v) => v / norm)];
}
