// After the build: every page and element id the assistant links to exists in the prerendered HTML.
// A missing one fails the build with the chat flag on, and only warns with it off.
//   node scripts/assistant/check-dist.mjs [build folder, default dist]
// Checks the entries a visitor can reach with the build's flags.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { reachableEntries } from '../../src/assistant/reachable.js';
import { pathFor, sectionPage } from '../../site-routes.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/** Every place the window can link to: {id, page | slug, anchor}. */
export function targets(entries) {
  return [
    ...entries.flatMap((e) => [
      { id: e.id, ...e.source },
      ...(e.next && !e.next.external ? [{ id: `${e.id} (next step)`, ...e.next }] : []),
    ]),
    { id: 'urgent reply', page: 'education', anchor: 'red-flags' },
  ];
}

// this paragraph of the privacy page is only built when the assistant is
const CHAT_ONLY = ['privacy-assistant'];

export function checkDist(dist, entries, { chat = true } = {}) {
  const problems = [];
  const pages = new Map();
  for (const target of targets(entries).filter((t) => chat || !CHAT_ONLY.includes(t.anchor))) {
    if (target.page && target.page !== 'home' && !sectionPage(target.page)) {
      problems.push(`${target.id}: no page "${target.page}" in this build`);
      continue;
    }
    for (const lang of ['ar', 'en']) {
      const rel = `${pathFor(lang, target.slug || null, target.page || null)}index.html`;
      if (!pages.has(rel)) {
        const file = path.join(dist, rel);
        pages.set(rel, fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null);
      }
      const html = pages.get(rel);
      if (html === null) problems.push(`${target.id}: ${rel} is not in the build`);
      else if (!new RegExp(`\\sid=["']?${target.anchor}["'\\s>]`).test(html)) problems.push(`${target.id}: #${target.anchor} is not in ${rel}`);
    }
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const flagsFile = path.join(ROOT, 'feature-flags.js');
  const flags = fs.existsSync(flagsFile) ? (await import(pathToFileURL(flagsFile).href)).effectiveFlags() : {};
  const dist = path.resolve(process.argv[2] || process.env.OUT_DIR || 'dist');
  const entries = reachableEntries(flags);
  const problems = checkDist(dist, entries, { chat: Boolean(flags.chat) });
  console.log(`assistant links: ${targets(entries).length} targets in two languages, ${problems.length} missing`);
  for (const p of problems) console.log(`  ${p}`);
  process.exit(problems.length && flags.chat ? 1 : 0);
}
