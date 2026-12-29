// Text normalization shared by the page, the worker and the offline trainer. Pure: no DOM, no imports.
// Order: Unicode folding, Arabic letter folding, digits, punctuation, repeated letters, then a small Saudi and
// Egyptian word map. Patterns in urgent.js and refuse.js are written against this folded form.

const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** Dialect and chat spellings mapped to one form. Keys and values are already letter-folded. */
const WORDS = new Map(Object.entries({
  وش: 'ما', ايش: 'ما', اش: 'ما', شو: 'ما', ايه: 'ما', شنو: 'ما', شنهو: 'ما', ماذا: 'ما',
  وين: 'اين', فين: 'اين',
  ابغي: 'اريد', ابغا: 'اريد', ابي: 'اريد', عايز: 'اريد', عاوز: 'اريد', عايزه: 'اريد', عاوزه: 'اريد', ابغالي: 'اريد', حابب: 'اريد', حاب: 'اريد', ودي: 'اريد', بدي: 'اريد',
  امتي: 'متي', متا: 'متي',
  ازاي: 'كيف', شلون: 'كيف', كيفاش: 'كيف', ازاى: 'كيف',
  ليش: 'لماذا', ليه: 'لماذا',
  دلوقتي: 'الان', دحين: 'الان', الحين: 'الان', ذحين: 'الان',
  ميعاد: 'موعد', معاد: 'موعد', ميعادي: 'موعدي',
  تليفون: 'هاتف', تلفون: 'هاتف', جوال: 'هاتف', موبايل: 'هاتف',
  لوكيشن: 'موقع', اللوكيشن: 'الموقع',
  واتس: 'واتساب', الواتس: 'واتساب', وتساب: 'واتساب', الوتساب: 'واتساب', واتسب: 'واتساب',
  دكتر: 'دكتور', دكطور: 'دكتور', الدكتر: 'الدكتور',
  لازك: 'ليزك', اللازك: 'الليزك', lasic: 'lasik', lazik: 'lasik', lasek: 'lasik', lazer: 'laser',
  appt: 'appointment', apointment: 'appointment', appoinment: 'appointment', dr: 'doctor', docter: 'doctor',
  whats: 'what', wheres: 'where', hows: 'how', whos: 'who', u: 'you', ur: 'your', pls: 'please', plz: 'please', wanna: 'want',
  cant: 'cannot', dont: 'not', doesnt: 'not', isnt: 'not',
  // Arabic typed in Latin letters: the words of a booking or directions question (eye and symptom words stay as
  // typed, urgent.js reads them)
  abgha: 'اريد', abga: 'اريد', '3ayez': 'اريد', '3awez': 'اريد', a7jez: 'احجز', ahjez: 'احجز', maw3ed: 'موعد', mawed: 'موعد',
  maw3id: 'موعد', kaif: 'كيف', keef: 'كيف', wain: 'اين', '3eyada': 'العياده', '3iyada': 'العياده', doktor: 'دكتور', duktor: 'دكتور',
}));

/** Lower-cased, letter-folded text with single spaces. Input longer than 400 characters is cut. */
export function normalize(input) {
  const s = String(input ?? '').slice(0, 400).normalize('NFKC').toLowerCase()
    .replace(MARKS, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/[ىی]/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[کگ]/g, 'ك')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/([؀-ۿ])\1{2,}/g, '$1') // "مررره" -> "مره"
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .trim()
    .replace(/(^| )how dose /g, '$1how does ');
  if (!s) return '';
  return s.split(' ').map((w) => WORDS.get(w) ?? w).join(' ');
}

/**
 * A rough stem of one token, so that "lenses" and "lens", or "تعملون" and "تعمل", count as the same known word.
 * Used by the closed-vocabulary check of engine.js and the trainer that writes the vocabulary.
 */
export function stem(word) {
  if (/^[a-z]+$/.test(word)) {
    if (word.length <= 4) return word.replace(/(?<=..)s$/, '');
    return word.replace(/(?:ing|ed|es|s)$/, '').replace(/(.)\1$/, '$1').replace(/e$/, '');
  }
  let out = word.length > 3 ? word.replace(/^[وفبل](?=..)/, '') : word;
  out = out.replace(/^ال(?=..)/, '');
  return out.length > 3 ? out.replace(/(?:ها|هم|ات|ين|ون|يه|ه|ي)$/, '') : out;
}

/** Words of a normalized text with the Arabic article and attached prepositions removed. */
export function tokens(input) {
  const s = normalize(input);
  if (!s) return [];
  return s.split(' ').map((w) => {
    if (w.length >= 5 && /^(وال|بال|كال|فال)/.test(w)) return w.slice(3);
    if (w.length >= 5 && w.startsWith('ال')) return w.slice(2);
    if (w.length >= 4 && w.startsWith('لل')) return w.slice(2);
    return w;
  });
}
