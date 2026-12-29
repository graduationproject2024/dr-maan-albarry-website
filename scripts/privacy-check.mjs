// Build check (npm run build): direct booking and clinic updates collect personal data, so neither may go on before the
// owner has decided the facts its privacy text needs (PRIVACY_FACTS in src/site/privacy.js). No fact, no build.
//
// Tests that build with those flags on and no facts set ALLOW_MISSING_PRIVACY_FACTS=1. The two texts are then left out
// of the pages. A deployment (DEPLOY=1) refuses that switch.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { PRIVACY_FACTS, FACTS_NEEDED } from '../src/site/privacy.js';

const filled = (v) => Boolean(v && typeof v.ar === 'string' && v.ar.trim() && typeof v.en === 'string' && v.en.trim());

/** One line per fact that a flag in `flags` needs and that is not filled in both languages. */
export function privacyProblems(flags, facts = PRIVACY_FACTS) {
  return Object.entries(FACTS_NEEDED).filter(([flag]) => flags[flag])
    .flatMap(([flag, names]) => names.filter(n => !filled(facts[n])).map(n => `${flag} is on, but PRIVACY_FACTS.${n} is not decided`));
}

/** The flags of this build. Without feature-flags.js the site has no such features. */
async function buildFlags() {
  const file = new URL('../feature-flags.js', import.meta.url);
  return fs.existsSync(file) ? (await import(file)).effectiveFlags() : {};
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const problems = privacyProblems(await buildFlags());
  const allowed = process.env.ALLOW_MISSING_PRIVACY_FACTS === '1' && process.env.DEPLOY !== '1';
  for (const p of problems) console[allowed ? 'warn' : 'error'](`privacy check: ${p}`);
  if (problems.length && !allowed) process.exit(1);
  console.log(`privacy check: ${problems.length ? 'missing facts allowed for this test build' : 'ok'}`);
}
