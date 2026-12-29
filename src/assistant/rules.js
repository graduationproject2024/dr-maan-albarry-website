// The rule layers that run before any ranking: urgent first, then refusals. Kept apart from engine.js so the worker,
// which only ranks, does not carry them.
import { urgentRule, signs } from './urgent.js';
import { cueIntent } from './intents.js';
import { refusal } from './refuse.js';
import { isReadable } from './fuzzy.js';
import { normalize } from './normalize.js';
import { isArabiziWord } from './arabizi.js';

export function ruleResult(text) {
  const rule = urgentRule(text);
  if (rule) return { kind: 'urgent', rule };
  const category = refusal(text);
  if (category) return { kind: 'refuse', category };
  const intent = cueIntent(text);
  return intent ? { kind: 'answer', intent } : null;
}

// refusals about money, papers and errands: an eye or operation word in them does not by itself call for the advice
const ERRANDS = new Set(['override', 'price', 'insurance', 'records', 'availability', 'action', 'private', 'personal']);

// a question, wherever its question word stands
const ASKS = /(?:^| )(?:(?:و)?(?:ما|هل|كيف|متي|اين|لماذا|كم|اي|وش|ينفع|اقدر)|what|how|when|where|which|why|who|is|are|do|does|can|could|will)(?= |$)/;

/** Much of the message is in words nobody wrote for the assistant, even after repairing typos. */
export function isGarbled(read) {
  const unknown = (read.unknown || []).filter((word) => !isReadable(word) && !isArabiziWord(word)).length;
  return { unknown, garbled: unknown > 0 && (unknown >= read.words * 0.5 || (unknown >= 2 && unknown >= read.words * 0.3)) };
}

/**
 * The second and third tiers. `result` is what the rules or the ranking would reply; `read` is what the ranking made
 * of the words. A reply stands alone only when the message shows no sign of trouble, or is positively a general
 * question. Otherwise it becomes "urgent-first": the full urgent-care advice, then what would have been offered (an
 * answer is only offered as a topic to choose).
 */
export function settle(text, result, read = {}) {
  if (result.kind === 'urgent') return result;
  const s = signs(text);
  const { unknown, garbled } = isGarbled(read);
  const wordsKnown = !garbled && !s.runTogether;
  // Positively general: every word read, nothing about the sender or new, and either exactly the name of a topic, or a
  // question (or a short phrase) that names something the site covers. Without this a reply may not stand alone.
  const mostlyKnown = unknown === 0 || (unknown === 1 && read.words >= 7);
  const quiet = !s.symptom && !s.weak && !s.person && mostlyKnown;
  // (a sign of change is let past only in a question put about a condition or an operation)
  const general = wordsKnown && !s.own && !s.recent && (!s.weak || (s.general && !cueIntent(text))) && ((read.named && !s.symptom) || (s.subject
    && (read.general || (s.general && mostlyKnown) || (quiet && ASKS.test(normalize(text)))
      || (quiet && unknown === 0 && !s.sight && !s.postOp && read.words <= 6))));
  if (general) return result;
  const refused = result.kind === 'refuse';
  const why = (s.symptom && 'symptom') || ((s.weak || s.recent) && 'weak') || (s.postOp && 'after-operation') || (s.runTogether && 'run-together')
    || (garbled && 'garbled') || (read.leans && 'classifier')
    || (refused && !ERRANDS.has(result.category) && (s.eye || s.sight || s.pain || s.operation) && 'eye-word')
    || (refused && s.person && (s.eye || s.sight || s.body) && 'body')
    // a menu or a hand-off for a message that was not positively understood, or an answer to one read only in part
    || (!refused && (result.kind !== 'answer' || unknown > read.words * 0.2) && 'not-understood');
  if (!why) return result;
  return { kind: 'urgent-first', why, then: result.kind === 'answer' ? { kind: 'suggest', suggestions: [result.intent] } : result };
}

/** The whole flow as the visitor gets it: the urgent rules; then the other rules or the ranking; then the tiers. */
export function answerWith(engine, text) {
  const fixed = ruleResult(text);
  if (fixed?.kind === 'urgent') return fixed;
  const { read, ...ranked } = engine.rank(text);
  return settle(text, fixed || ranked, read);
}
