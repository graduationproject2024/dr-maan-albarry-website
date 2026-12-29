// Ranking: classifier 0.7 + weighted text match 0.3 with confidence bands. The urgent and refusal rules of rules.js
// run before this, never after.
// Pure: no DOM and no content imports, so the page, the worker, the trainer and the evaluator all run this file.
import { normalize, tokens, stem } from './normalize.js';
import { vector } from './features.js';
import { distance } from './fuzzy.js';

export const CLASSIFIER_WEIGHT = 0.7;
/** Classifier classes that are not library entries, and the reply each one gets. */
const REFUSE_CLASSES = { 'refuse-medical': 'medical', 'refuse-money': 'price', 'refuse-scope': 'scope' };
/** Used when the classifier is unavailable: the text match alone may suggest topics, never answer. */
const TEXT_ONLY = { low: 0.3 };

const STOP = new Set(('ما اريد هل في من علي الي عن مع هو هي انا انت انتم لي لكم لو يا او ان اين متي كيف لماذا هذا هذه ذا اللي كل اي عندكم عندك عندي ممكن سمحت '
  + 'a an the is are am be do does did i my me you your we our he his him it its to of for in on at with and or can could will would should '
  + 'what where when how why which who please want like about there this that').split(' ').flatMap((w) => tokens(w)));

/**
 * A question about risks or recovery is never answered with an entry about something else in the same field: the
 * entry id has to end in that word, or the visitor is asked to choose.
 */
const FACETS = [
  ['risks', /(?:^| )(?:و|ب|ال)?(?:مخاطر|خطر|خطوره|خطير|خطيره|اضرار|ضرر|يضر|تضر|مضار|سلبيات|عيوب|مضاعفات|(?:اثار|اعراض) (?:ال)?جانبيه)(?= |$)|(?:^| )(?:risk|risks|risky|harm|harmful|danger|dangers|dangerous|hazard|hazards|complications|side effects|go wrong|safe|safety)(?= |$)/],
  ['recovery', /(?:^| )(?:و|ب|ال)?(?:تعافي|اتعافي|يتعافي|تتعافي|نقاهه|شفاء|التئام|يلتئم|تلتئم|العنايه)(?= |$)|(?:^| )(?:recover|recovery|heal|heals|healing|aftercare|downtime|rest)(?= |$)/],
];

/** A risk or recovery question that names no operation or condition ("how long is recovery?") is not guessed at. */
const TOPIC_WORD = /ساد|ماء (?:ال)?(?:ابيض|ازرق)|(?:ال)?مياه (?:ال)?(?:بيضا|زرقا)|كتاراكت|ليزك|ليزر|حقن|ابر|قرنيه|زراعه|عدس|فيمتو|تصحيح|cataract|laser|lasik|femto|prk|smile|injection|cornea|keratoconus|transplant|graft|icl|lens|cxl|cross ?linking|iol/;

/** Everyday activities. A question that names one is answered only by an entry whose text speaks about it. */
export const ACTIVITIES = [
  ['travel', /(?:^| )(?:و|ب|ال)?(?:طيران|طياره|اسافر|سفر|اطير)(?= |$)|(?:^| )(?:fly|flying|flight|flights|travel|travelling|traveling|plane|aeroplane|airplane)(?= |$)/],
  ['swim', /(?:^| )(?:و|ب|ال)?(?:سباحه|اسبح|يسبح|تسبح|مسبح|بسين)(?= |$)|(?:^| )(?:swim|swimming|pool)(?= |$)/],
  ['drive', /(?:^| )(?:و|ب|ال)?(?:سواقه|اسوق|يسوق|تسوق|قياده|اقود|اسواقه)(?= |$)|(?:^| )(?:drive|driving)(?= |$)/],
  ['makeup', /(?:^| )(?:و|ب|ال)?(?:مكياج|ميكب|ميك اب)(?= |$)|(?:^| )(?:make up|makeup|cosmetics|mascara)(?= |$)/],
  ['pray', /(?:^| )(?:و|ب|ال)?(?:صلاه|اصلي|سجود|اسجد)(?= |$)|(?:^| )(?:pray|prayer|praying)(?= |$)/],
  ['fast', /(?:^| )(?:و|ب|ال)?(?:صيام|اصوم|صايم|رمضان)(?= |$)|(?:^| )(?:fasting|ramadan)(?= |$)/],
  ['sport', /(?:^| )(?:و|ب|ال)?(?:رياضه|تمارين|تمرين|جيم)(?= |$)|(?:^| )(?:sport|sports|exercise|exercising|gym|workout)(?= |$)/],
  ['wash', /(?:^| )(?:و|ب|ال)?(?:استحم|استحمام|اغتسل|اغتسال)(?= |$)|(?:^| )(?:shower|showering|bathe|bathing|bath|wash my hair|wash my face)(?= |$)/],
  // "دوام" alone is the clinic's opening hours, so only going back to work counts
  ['work', /(?:^| )(?:ارجع|اعود|رجوع|العوده) (?:الي )?(?:لل|ال|ل)?(?:دوام|شغل|عمل)(?= |$)|اجازه مرضيه|(?:^| )(?:back to work|return to work|time off work|sick leave)(?= |$)/],
];

/** A named hospital that is not Magrabi: the clinic's address is no answer to where that one is. */
export const OTHER_HOSPITAL = /(?:^| )(?:و|ب|ال|لل)?مستشفي (?:ال)?(?:ملك|امير|حبيب|دكتور سليمان|سعودي الالماني|دله|مواساه|حرس|عسكري|تخصصي|جامعي|فقيه|احد|ميقات|انصار)(?= |$)|(?:^| )(?:king|prince|habib|fakeeh|dallah|mouwasat|saudi german|national guard|military|specialist|university|german|ohud)(?: \S+){0,2} hospital(?= |$)/;

/** "How do I contact you?" names no channel: both are offered instead of picking one. */
const CONTACT_ASK = /(?:^| )(?:اتواصل|التواصل|تواصل|نتواصل|اكلمكم|اراسلكم)(?= |$)|(?:^| )(?:contact|reach|get in touch)(?= |$)/;
const CHANNEL = /رقم|هاتف|اتصل|اتصال|واتساب|ايميل|بريد|phone|call|number|whatsapp|email|message|text/;
const CONTACT_IDS = ['contact-phone', 'contact-whatsapp'];
const LENS_IDS = ['lens-types', 'icl'];

/** Loose words that join two of these ("cataract and lenses") do not say which one is wanted. */
const SUBJECTS = [/ساد|ماء (?:ال)?ابيض|مياه (?:ال)?بيضا|cataract/, /عدس|lens|iol|icl/, /ليزر|ليزك|laser|lasik/, /قرنيه|cornea|keratoconus/, /حقن|ابر(?:ه| |$)|injection/];

/** "A lens inside the eye" is both the implant of cataract surgery and the ICL, unless the question says which. */
const LENS_IN_EYE = /(?:عدسه|عدسات)(?: \S+){0,2} (?:داخل|جوه|جوا) (?:ال)?عين|(?:lens|lenses) (?:\S+ ){0,2}?(?:inside|in) (?:the |my )?eye/;
const LENS_KIND = /icl|iol|طبيعي|ساد|ابيض|natural|cataract|اصق|contact/;

/** A question or a request, as opposed to a few loose words. */
const ASKING = /[?؟]|(?:^|\s)(?:و)?(?:ما|هل|كيف|متى|متي|اين|وين|فين|ليش|ليه|لماذا|كم|وش|ايش|ايه|شو|شنو|ازاي|امتى|امتي|اشرح|عرفني|عرّفني|ابغى|ابغي|ابي|اريد|عايز|عاوز|ممكن|قولي|what|how|when|where|why|who|which|is|are|am|can|could|does|do|did|will|would|should|tell|explain|show|i)(?=\s|$)/i;

/** One or two words that only name a whole field ("lasik", "الماء الأبيض") get its topics, not one answer. */
const BROAD = new Set('ليزر ليزك laser lasik قرنيه cornea عدسه عدسات lens lenses ساد cataract cataracts حقن ابر injection injections ابيض'.split(' '));
const FILLER = new Set('ماء مياه مويه ميه بيضا بيضاء عين eye eyes surgery operation عمليه info معلومات'.split(' '));
const broadOnly = (words) => words.length <= 2 && words.some((w) => BROAD.has(w)) && words.every((w) => BROAD.has(w) || FILLER.has(w));

/**
 * Entries that are easy to take for each other. `[id, other, cue]`: when the ranking picks `id` and the question
 * carries the cue of `other`, both are offered. Either way round, the runner-up of a pair needs a wider margin.
 */
const PAIRS = [
  ['cxl', 'corneal-transplant', /زراعه|ترقيع|استبدال|تبديل|transplant|replace|graft/],
  ['corneal-transplant', 'cxl', /تثبيت|تصليب|cross ?linking|cxl/],
  ['keratoconus', 'cxl', /يبطي|ابطا|يبطئ|يوقف|وقف|تقدم|تطور|علاج|يعالج|stop|slow|halt|worse|progress|treat/],
  ['laser-what', 'laser-types', /طرق|انواع|نوع|types|methods|kinds|options/],
  ['cataract-what', 'cataract-timing', /متي|امتي|ينضج|when|ripe|wait/],
];
const PAIR_MARGIN = 0.4;
/** A direct medical answer needs at least this score and this lead, whatever calibration picks. */
/** The share of the classifier's vote for "urgent" that keeps an unanswered message away from the menu. */
export const URGENT_LEAN = 0.15;
export const MEDICAL_FLOOR = { high: 0.85, margin: 0.35 };
/** How far a medical answer's text match may trail the best text match and still count as agreement. */
const AGREE = 0.15;

/**
 * A message that is plainly a question. The classifier alone does not escalate one: it cannot tell "why do my eyes
 * feel tired?" from a report. The urgent rules have run before it, and rules.js adds the urgent-care pointer.
 */
const QUESTION = /[?؟]\s*$|\s(?:ليش|ليه)\s*$|^\s*(?:هل|كيف|متى|متي|لماذا|ليش|ليه|كم|وش|ايش|is|are|can|could|do|does|will|would|should|why|how|what|when|where|which|who)(?=\s)/i;

// ---------- the gate of a direct answer ----------
// An answer is shown at once only when there is positive evidence that the message is a general information
// question. Everything else gets topics to choose from. Nothing here depends on the classifier.

/** Words any general question may use. Words about the subjects themselves come from the model's vocabulary. */
const PLAIN_WORDS = new Set(('ما هو هي هل في من علي الي عن مع كيف متي اين كم لماذا اي اللي الذي هذا هذه ذا ده دي دا يا او و ان ولا لا '
  + 'عندكم ممكن اريد اعرف لو سمحت معلومات شرح اشرح يعني بالضبط تقريبا عاده عموما بشكل عام يكون تكون يتم تتم يصير يحدث فيه فيها به لها له '
  + 'وقت ياخذ تاخذ يستغرق تستغرق الفرق بين قبل بعد اثناء خلال طريقه انواع الناس عمليه عيادتكم العياده '
  + 'a an the is are am be do does did to of for in on at with and or can could will would what where when how why which who please tell me '
  + 'about explain there this that these those it its some any i you your we know want like get info information clinic long take time usually '
  + 'normally happen work done kind type difference between mean during before after procedure treatment possible people someone give show')
  .split(' ').flatMap((w) => tokens(w)).map(stem));
/**
 * Everyday words that show a message was read, though no entry is about them. They do not open a direct answer (that
 * gate uses PLAIN_WORDS and the model's words only); they only keep a plain question from counting as garbled.
 */
const EVERYDAY = new Set(('symptoms symptom signs sign causes cause types type treatment painful pain hurt burn burning blurry blind blindness emergency cut blade seeing see goes go them actually very lift bend speaking yet than ever out '
  + 'off put year years difference between dangerous danger safe risky scared nervous afraid really just also still again more less much many old new '
  + 'first second after before during while being been have has had not no yes whether if so as but or because from by my mine her his their '
  + 'التي الذي الم وجع مثل وهل اذا هنا انا اختيار محتمله جوه بتعمل نضاره وما مش حاجه شي امراض تسبب يسبب نزيف ليل عامل المقصود مقصود بتتعمل بتاعه علاقه يهم '
  + 'تعور وانا تركيز خايف علامات طاريه فقدان بصر خطر خطير امن ولا بس لسه كمان برضو ايش ايه مين فيه عليه عليها منها معها لها حتي غير لكن ليس كل بعض '
  + 'دوام دوامكم اتدرب واتدرب ازاي فين وين واروح مترو اربعا معاه هاجي فاهم احرك بتاعي')
  .split(' ').flatMap((w) => tokens(w)).map(stem));
/** A question word, or a request to be told something. */
const GENERAL_QUESTION = /(?:^| )(?:(?:و)?(?:ما|هل|كيف|متي|اين|لماذا|كم|اي|لايه|اشرح|عرفني|معلومات|يعني)|what|how|where|when|which|why|who|is|are|do|does|can|could|will|explain|tell)(?= |$)/;
/** The message is about the sender or somebody of theirs, not about the subject in general. */
const ABOUT_SOMEONE = /(?:^| )(?:my|mine|our|im|ive|i am|i have|for me|عندي|عيني|عيوني|عينيا|نظري|بصري|انا|حالتي|عمري|لي|ولدي|بنتي|امي|ابوي|ابني|زوجي|زوجتي|ابويا|والدي|والدتي)(?= |$)/;

const content = (text) => tokens(text).filter((w) => !STOP.has(w));

const gramCache = new Map();
function grams(word) {
  let out = gramCache.get(word);
  if (out) return out;
  const t = `<${word}>`;
  out = new Set();
  for (let i = 0; i + 3 <= t.length; i++) out.add(t.slice(i, i + 3));
  // visitors' words are unbounded, the library's are not: keep the cache small
  if (gramCache.size < 2000) gramCache.set(word, out);
  return out;
}

/** 1 for the same word, a lower score for a close spelling (typos, plurals), else 0. */
function similarity(a, b) {
  if (a === b) return 1;
  if (a.length < 4 || b.length < 4) return 0;
  const x = grams(a);
  const y = grams(b);
  let shared = 0;
  for (const g of x) if (y.has(g)) shared++;
  const dice = (2 * shared) / (x.size + y.size);
  return dice >= 0.5 ? dice * 0.9 : 0;
}

/** Builds the text matcher over the titles and synonyms of the entries. */
function textMatcher(entries) {
  const docs = entries.map((e) => {
    const phrases = [e.title.ar, e.title.en, ...e.synonyms.ar, ...e.synonyms.en].map((p) => content(p)).filter((p) => p.length);
    return { words: [...new Set(phrases.flat())], phrases: phrases.map((p) => p.join(' ')), long: phrases.filter((p) => p.length > 1).map((p) => p.join(' ')) };
  });
  const df = new Map();
  for (const d of docs) for (const w of d.words) df.set(w, (df.get(w) || 0) + 1);
  const idf = (w) => Math.log(1 + docs.length / (1 + (df.get(w) || 0)));

  return (text) => {
    const q = content(text);
    if (!q.length) return docs.map(() => 0);
    const weights = q.map(idf);
    const total = weights.reduce((a, b) => a + b, 0);
    const joined = q.join(' ');
    return docs.map((d) => {
      let score = 0;
      q.forEach((w, i) => {
        let best = 0;
        for (const x of d.words) {
          const s = similarity(w, x);
          if (s > best) best = s;
          if (best === 1) break;
        }
        score += weights[i] * best;
      });
      score /= total;
      if (d.phrases.includes(joined) || d.long.some((p) => ` ${joined} `.includes(` ${p} `))) score = Math.max(score, 0.9);
      return score;
    });
  };
}

const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/** model.generated.js format -> dense weights. Each class: bias, scale, bitmap of non-zero buckets, int8 values. */
export function decodeModel(model) {
  const idf = Float64Array.from(bytes(model.idf), (v) => v * model.idfScale);
  const weights = model.weights.map(({ b, s, m, v }) => {
    const bitmap = bytes(m);
    const values = new Int8Array(bytes(v).buffer);
    const dense = new Float32Array(model.buckets);
    let next = 0;
    for (let i = 0; i < model.buckets; i++) if (bitmap[i >> 3] & (1 << (i & 7))) dense[i] = values[next++] * s;
    return { bias: b, dense };
  });
  return { classes: model.classes, idf, weights };
}

export function logits(decoded, text) {
  const [idx, val] = vector(text, decoded.idf);
  return decoded.weights.map(({ bias, dense }) => {
    let z = bias;
    for (let i = 0; i < idx.length; i++) z += dense[idx[i]] * val[i];
    return z;
  });
}

export function softmax(z, temperature = 1) {
  const max = Math.max(...z);
  const e = z.map((v) => Math.exp((v - max) / temperature));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}

/**
 * `entries` are the library entries a visitor can reach (liveEntries(flags)). `model` is null when the classifier
 * cannot be loaded. `probabilities`, `thresholds` and `fallbacks` let the trainer reuse the same decision code.
 * `fallbacks` names, for an entry hidden by a feature flag, the entry that takes its probability; without one the
 * probability goes to "off-topic", which ends in "contact us".
 */
export function createEngine({ model, entries, probabilities = null, thresholds = null, fallbacks = model?.fallbacks || {}, vocab = model?.vocab, words = model?.words }) {
  // no vocabulary, no direct answers
  const known = new Set((vocab || '').split(' ').filter(Boolean));
  const match = textMatcher(entries);
  const decoded = model && !probabilities ? decodeModel(model) : null;
  const predict = probabilities || (decoded ? (text) => new Map(softmax(logits(decoded, text), model.T).map((p, i) => [decoded.classes[i], p])) : null);
  const th = thresholds || (model ? model.thresholds : TEXT_ONLY);
  const byId = new Map(entries.map((e) => [e.id, e]));
  const names = new Set(entries.flatMap((e) => [e.title.ar, e.title.en, ...e.synonyms.ar, ...e.synonyms.en]).map((p) => tokens(p).join(' ')));
  // the simple search has no model: the library's own phrases stand in for its vocabulary
  const libraryWords = new Set([...names].flatMap((name) => name.split(' ')).map(stem));

  /** What the decision is made from. Separate from it, so the trainer computes this once per calibration line. */
  function features(text) {
    const s = normalize(text);
    if (!s) return null;
    const scores = match(text);
    const facet = FACETS.find(([, re]) => re.test(s))?.[0] || null;
    const asked = {
      facet,
      activities: ACTIVITIES.filter(([, re]) => re.test(s)).map(([name]) => name),
      broad: broadOnly(tokens(text)),
      text: s,
      unnamed: Boolean(facet) && !TOPIC_WORD.test(s),
      elsewhere: OTHER_HOSPITAL.test(s),
      anyChannel: CONTACT_ASK.test(s) && !CHANNEL.test(s),
      // a plain question names nobody: only such a question is kept from the classifier's "urgent"
      plain: QUESTION.test(String(text)) && (!ABOUT_SOMEONE.test(s) || /محاكي|المحاكاه|simulat/.test(s)),
      general: isGeneral(text, s),
      ...wordsOf(text),
      mixed: !ASKING.test(String(text)) && !names.has(tokens(text).join(' ')) && SUBJECTS.filter((re) => re.test(s)).length > 1,
      lensInEye: LENS_IN_EYE.test(s) && !LENS_KIND.test(s),
    };
    if (!predict) return { scores, prob: null, ...asked };
    const prob = new Map(predict(text));
    for (const [id, p] of [...prob]) {
      if (byId.has(id) || id === 'urgent' || id === 'off-topic' || REFUSE_CLASSES[id]) continue;
      const to = byId.has(fallbacks[id]) ? fallbacks[id] : 'off-topic';
      prob.set(to, (prob.get(to) || 0) + p);
      prob.delete(id);
    }
    return { scores, prob, ...asked };
  }

  /** Positive evidence that a message asks for general information. */
  function isGeneral(text, s) {
    const words = s.split(' ');
    if (words.length < 3 || /\d/.test(s) || ABOUT_SOMEONE.test(s)) return false;
    if (!GENERAL_QUESTION.test(s) && !names.has(tokens(text).join(' '))) return false;
    return known.size > 0 && tokens(text).map(stem).every((w) => PLAIN_WORDS.has(w) || known.has(w));
  }

  const other = new Set((words || '').split(' ').filter(Boolean));
  const vocabulary = [...(known.size ? known : libraryWords)];
  const isWord = (w) => PLAIN_WORDS.has(w) || EVERYDAY.has(w) || known.has(w) || other.has(w) || libraryWords.has(w)
    // a typo of one letter, or two swapped, in a word long enough to be recognised by the rest
    || (w.length >= 5 && vocabulary.some((v) => v[0] === w[0] && distance(w, v, 1) <= 1));

  /** Which words nobody wrote for the model or the library, and whether the message is exactly a topic's name. */
  function wordsOf(text) {
    const words = tokens(text);
    const unknown = words.filter((w) => !isWord(stem(w)));
    return { words: words.length, unknown, named: names.has(words.join(' ')) };
  }

  /** The result, and `read`: what rules.js needs to know about the words before letting a reply stand alone. */
  const rank = (text) => {
    const f = features(text);
    const read = f ? {
      general: f.general, named: f.named, words: f.words, unknown: f.unknown,
      // the classifier's character features stand up to typos: a lean towards "urgent" is a sign of its own
      leans: (f.prob?.get('urgent') || 0) >= URGENT_LEAN,
    } : {};
    return { ...decide(entries, f, th), read };
  };

  return { rank, features };
}

/** Confidence bands over the ranked entries. `f` comes from features(), `th` holds the thresholds. */
export function decide(entries, f, th) {
  if (!f) return { kind: 'contact' };
  return bands(entries, f, th);
}

function bands(entries, f, th) {
  if (!f) return { kind: 'contact' };
  const { scores, prob, facet } = f;
  if (prob) {
    let top = '';
    let p = -1;
    for (const [id, v] of prob) if (v > p) [top, p] = [id, v];
    if (top === 'urgent' && p >= th.urgent && !f.plain) return { kind: 'urgent', rule: 'classifier' };
    if (REFUSE_CLASSES[top] && p >= th.refuse) return { kind: 'refuse', category: REFUSE_CLASSES[top] };
    if (top === 'off-topic' && p >= th.offTopic) return { kind: 'contact' };
  }
  const ranked = entries
    .map((e, i) => ({ id: e.id, match: scores[i], score: prob ? CLASSIFIER_WEIGHT * (prob.get(e.id) || 0) + (1 - CLASSIFIER_WEIGHT) * scores[i] : scores[i] }))
    .sort((a, b) => b.score - a.score);
  const [first, second] = ranked;
  if (!first || first.score < th.low || first.score <= 0 || f.elsewhere) return { kind: 'contact' };
  const entry = (id) => entries.find((e) => e.id === id);
  const medical = entry(first.id).scope === 'medical';
  const covers = (id) => f.activities.some((a) => entry(id).activities?.includes(a));
  if (medical && f.activities.length && !covers(first.id)) {
    const covering = ranked.slice(0, 6).filter((c) => covers(c.id)).map((c) => c.id);
    return covering.length ? { kind: 'suggest', suggestions: covering.slice(0, 3), score: first.score } : { kind: 'contact' };
  }
  for (const [ambiguous, ids] of [[f.anyChannel, CONTACT_IDS], [f.lensInEye, LENS_IDS]]) {
    if (ambiguous && ids.includes(first.id) && ids.every(entry)) return { kind: 'suggest', suggestions: ids, score: first.score };
  }
  const pair = PAIRS.find(([id, other, cue]) => id === first.id && entry(other) && cue.test(f.text));
  if (pair) return { kind: 'suggest', suggestions: [pair[0], pair[1]], score: first.score };
  const offFacet = facet && !first.id.endsWith(`-${facet}`);
  // medical answers need a higher score and a clearer lead than clinic facts and page links, whatever the
  // calibration set would allow
  const high = medical ? Math.max(th.high, MEDICAL_FLOOR.high) : th.highOther ?? th.high;
  const margin = medical ? Math.max(th.margin, MEDICAL_FLOOR.margin) : th.marginOther ?? th.margin;
  const twin = PAIRS.some(([a, b]) => second && ((a === first.id && b === second.id) || (b === first.id && a === second.id)));
  // a medical answer needs the classifier and the text match to agree on it
  const agreed = !medical || (prob && first.match >= Math.max(...scores) - AGREE && entries.every((e) => (prob.get(e.id) || 0) <= (prob.get(first.id) || 0)));
  if (prob && f.general && !offFacet && !f.unnamed && !(medical && (f.mixed || f.broad)) && agreed && first.score >= high
    && first.score - (second?.score || 0) >= (twin ? Math.max(margin, PAIR_MARGIN) : margin) && first.match >= th.minText) {
    return { kind: 'answer', intent: first.id, score: first.score };
  }
  // entries of the asked facet come first among the best six
  const offered = offFacet ? ranked.slice(0, 6).sort((a, b) => Number(b.id.endsWith(`-${facet}`)) - Number(a.id.endsWith(`-${facet}`))) : ranked;
  const suggestions = offered.slice(0, 3).filter((c, i) => c.score > 0 && (i < 2 || c.score >= th.low / 2)).map((c) => c.id);
  return { kind: 'suggest', suggestions, score: first.score };
}
