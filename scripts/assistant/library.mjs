// Build check of the answer library: no answer may lose its source, and no medical answer may be shown unless the
// review record of its text matches the text as it is today.
//   node scripts/assistant/library.mjs          warns while the chat flag is off, fails while it is on
//   node scripts/assistant/library.mjs --chat   fails on any finding
// Test builds may set ALLOW_LAPSED_REVIEW=1: lapsed records are then printed as warnings. Nothing else is let
// through, and a deployment (DEPLOY=1) refuses the switch.
// Review records: content/review-records.json. Current hashes: scripts/review-versions.mjs (listReviewItems).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LIBRARY, TOPICS } from '../../content/assistant/library.js';
import { MODULES, follow, resolveAnswer, plainText } from '../../src/assistant/resolve.js';
import { sectionPage } from '../../site-routes.js';
import { releaseProblem } from './release-proof.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
/** ref alias -> the review item that covers the module's text. */
export const TEXT_IDS = { P: 'text:procedures', S: 'text:site-education', L: 'text:lens-lab', D: 'text:doctor-data' };
const COUNTS = ['owner-reported', 'approved'];
/** Claims that no source supports, so no answer may carry them. */
const FORBIDDEN = [/25[,.]?000/, /٢٥[٬,.]?٠٠٠/, /first president/i, /أول رئيس/];
const SCOPES = ['medical', 'operational', 'navigation'];
const LANGS = ['ar', 'en'];

/** True when the ref passes through a fact marked "pending" (not yet verified by its owner). */
function pending(ref, lang, modules) {
  const steps = ref.split('#')[1].split(/\.(?![^[]*\])/);
  for (let n = 1; n <= steps.length; n++) {
    const prefix = `${ref.split('#')[0]}#${steps.slice(0, n).join('.')}`;
    if (steps.slice(0, n).includes('*')) break;
    if (follow(prefix, lang, modules)?.status === 'pending') return true;
  }
  return false;
}

/**
 * Findings for a library. `records` is the parsed review-records.json or null; `items` is what listReviewItems()
 * returns or null. Returns a list of sentences; empty means the library may ship.
 */
export function checkLibrary({ library = LIBRARY, modules = MODULES, records, items } = {}) {
  const problems = [];
  const ids = new Set();
  const covered = new Map();

  const coverage = (alias) => {
    const id = TEXT_IDS[alias];
    if (!id) return `no review item is named for "${alias}"`;
    if (!records) return 'content/review-records.json is missing';
    if (!items) return 'the current text hashes cannot be computed (scripts/review-versions.mjs is missing)';
    const record = records.records.find((r) => r.id === id);
    if (!record) return `no review record for ${id}`;
    if (!COUNTS.includes(record.status)) return `the review record of ${id} is "${record.status}"`;
    const item = items.find((i) => i.id === id);
    if (!item) return `${id} is not a known review item`;
    return record.hash === item.hash ? null : `${id} changed after its review record (lapsed)`;
  };

  for (const entry of library) {
    const say = (text) => problems.push(`${entry.id}: ${text}`);
    if (ids.has(entry.id)) say('duplicate id');
    ids.add(entry.id);
    if (!TOPICS.some((t) => t.id === entry.topic)) say(`unknown topic "${entry.topic}"`);
    if (!SCOPES.includes(entry.scope)) say(`unknown scope "${entry.scope}"`);
    if (!Number.isInteger(entry.revision) || entry.revision < 1) say('no revision');
    for (const lang of LANGS) {
      if (!entry.title?.[lang]?.trim()) say(`no ${lang} title`);
      if (!entry.synonyms?.[lang]?.length) say(`no ${lang} synonyms`);
    }
    if (!entry.source?.anchor || !(entry.source.page || entry.source.slug)) say('no source page and anchor');
    else if (entry.source.slug && !modules.D.PROCEDURES.some((p) => p.slug === entry.source.slug)) say(`unknown procedure "${entry.source.slug}"`);
    else if (entry.source.page && entry.source.page !== 'home' && !entry.needsFlag && !sectionPage(entry.source.page)) say(`unknown page "${entry.source.page}"`);
    if (entry.fallback && !library.some((e) => e.id === entry.fallback)) say(`unknown fallback "${entry.fallback}"`);
    if (!entry.answer?.length) { say('no answer'); continue; }

    for (const part of entry.answer) {
      if (entry.scope === 'medical' && !part.ref) say('a medical answer may only point at published text');
      if (part.text && entry.scope !== 'navigation') say('written text is allowed in navigation answers only');
    }
    for (const lang of LANGS) {
      try {
        const blocks = resolveAnswer(entry, lang, modules);
        if (blocks.some((b) => !plainText([b]).trim())) say(`empty ${lang} answer`);
        const all = plainText(blocks);
        for (const claim of FORBIDDEN) if (claim.test(all)) say(`${lang} answer carries an unsupported claim (${claim})`);
        entry.answer.forEach((part, i) => {
          if (part.probe && lang === 'en' && !plainText([blocks[i]]).includes(part.probe)) say(`${part.ref} no longer contains "${part.probe}"`);
          if (part.ref && /\.\d+(\.|$)/.test(part.ref) && !part.probe) say(`${part.ref} picks by position and needs a probe`);
          if (part.ref && entry.scope === 'operational' && pending(part.ref, lang, modules)) say(`${part.ref} is a pending fact`);
        });
      } catch (err) {
        say(`source lost: ${err.message}`);
      }
    }
    if (entry.scope === 'medical') {
      for (const alias of new Set(entry.answer.filter((p) => p.ref).map((p) => p.ref.split('#')[0]))) {
        if (!covered.has(alias)) covered.set(alias, coverage(alias));
        if (covered.get(alias)) say(covered.get(alias));
      }
    }
  }
  return problems;
}

/** A record that exists and counted, whose text has changed since. */
export const isLapsed = (problem) => problem.endsWith('(lapsed)');

/** The findings that stop this build: none with the chat off; with it on, all but the lapses a test build allows. */
export function blocking({ chat, problems }, env = process.env) {
  if (!chat) return [];
  const allowLapsed = env.ALLOW_LAPSED_REVIEW === '1' && env.DEPLOY !== '1';
  return problems.filter((p) => !(allowLapsed && isLapsed(p)));
}

const load = async (root, rel) => (fs.existsSync(path.join(root, rel)) ? import(pathToFileURL(path.join(root, rel)).href) : null);

/** Reads the records, the current hashes and the chat flag of this checkout, then checks the library. */
export async function runCheck({ root = ROOT, chat = null } = {}) {
  const file = path.join(root, 'content/review-records.json');
  const records = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
  const versions = await load(root, 'scripts/review-versions.mjs');
  const flags = await load(root, 'feature-flags.js');
  const items = versions ? await versions.listReviewItems(root) : null;
  return { chat: chat ?? Boolean(flags?.effectiveFlags().chat), problems: checkLibrary({ records, items }) };
}

const report = ({ chat, problems }) => `assistant library: ${problems.length} finding(s), chat flag ${chat ? 'on' : 'off'}\n${problems.map((p) => `  ${p}`).join('\n')}`;

/**
 * For vite.config.js: stops a build with the chat on, warns otherwise. A deployment with the chat on is also stopped
 * unless an unseen evaluation set passed on this behaviour (release-proof.mjs).
 */
export const assistantLibraryCheck = ({ root = ROOT, env = process.env } = {}) => ({
  name: 'assistant-library-check',
  apply: 'build',
  async buildStart() {
    const result = await runCheck({ root });
    const unproven = releaseProblem({ root, chat: result.chat, env });
    if (unproven) this.error(unproven);
    if (!result.problems.length) return;
    if (blocking(result, env).length) this.error(report(result));
    else this.warn(report(result));
  },
});

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = await runCheck({ chat: process.argv.includes('--chat') ? true : null });
  console.log(report(result));
  process.exit(blocking(result).length ? 1 : 0);
}
