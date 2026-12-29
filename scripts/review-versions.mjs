// Every reviewable item of the site with a stable id, a kind and the hash of its current version.
// Run: `node scripts/review-versions.mjs` (table) or `--json`. Used by scripts/release-check.mjs, which compares
// these hashes with content/review-records.json: a changed item no longer matches its record.
//
//   text     the exported data (or the bilingual {ar, en} strings) as sorted JSON, without REVIEW. Comments and code
//            layout do not change it.
//   model, drawing, scene
//            the listed source files, line ends set to LF (Windows and Linux agree).
//   atlas    the manifest entry without its review fields, plus the listed image files.
//
// Not versioned here (no record can cover them): copy written inline in main.js and in the viewers' UI modules.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const REVIEW_KINDS = ['text', 'model', 'drawing', 'scene', 'atlas'];

const lf = (s) => String(s).replace(/\r\n?/g, '\n');
const sha = (data) => `sha256:${crypto.createHash('sha256').update(data).digest('hex')}`;

/** Sorted-key plain copy. Functions keep their source (several strings are built by small functions). */
function canonical(v) {
  if (typeof v === 'string') return lf(v);
  if (typeof v === 'function') return lf(v.toString());
  if (v instanceof RegExp) return v.toString();
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonical(v[k])]));
  return v;
}
const hashData = (data) => sha(JSON.stringify(canonical(data)));

/** Every {ar, en} pair inside `v`, in order. For modules that mix wording with animation data. */
function bilingual(v, out = [], seen = new Set()) {
  if (!v || typeof v !== 'object' || seen.has(v)) return out;
  seen.add(v);
  if ('ar' in v && 'en' in v) out.push({ ar: v.ar, en: v.en });
  else for (const x of Object.values(v)) bilingual(x, out, seen);
  return out;
}

const withoutReview = (mod) => Object.fromEntries(Object.entries(mod).filter(([k]) => k !== 'REVIEW'));
const pick = (obj, keys) => Object.fromEntries(keys.map((k) => [k, obj[k]]));

const PROC_DIR = 'src/surgical-sim/procedures';

/**
 * The wording of one surgical simulator. Stages and the extra notes are built by functions, so they are called for
 * every technique variant, option choice and stage. tests/review-records.test.mjs checks no Arabic line is left out.
 */
export function simulatorTexts(def) {
  const out = bilingual({ ...def, stages: null, extra: null });
  const choices = (def.options || []).reduce(
    (combos, o) => combos.flatMap((c) => o.choices.map((ch) => ({ ...c, [o.id]: ch.id }))), [{}]);
  for (const variant of def.variants ? def.variants.map((v) => v.id) : [undefined]) {
    const stages = typeof def.stages === 'function' ? def.stages(variant) : def.stages;
    out.push(...bilingual(stages));
    if (typeof def.extra !== 'function') continue;
    for (const stage of stages) for (const options of choices) out.push(...bilingual(def.extra({ variant, options, stage })));
  }
  // the same line shown at several stages counts once
  return [...new Map(out.map((t) => [JSON.stringify(canonical(t)), t])).values()];
}

// a literal { ar: '…', en: '…' } pair: the labels drawn on the model are written inside build()
const LITERAL_PAIR = /\{\s*ar:\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1\s*,\s*en:\s*(['"`])((?:\\.|(?!\3)[^\\])*)\3\s*\}/g;
export const literalPairs = (source) => [...lf(source).matchAll(LITERAL_PAIR)].map((m) => ({ ar: m[2], en: m[4] }));

/** The questionnaire's result blocks are not exported: collect what every combination of answers shows. */
function questionnaireTexts({ QUESTIONNAIRE, questionnaireResult }) {
  const found = new Map();
  for (const lang of ['ar', 'en']) {
    const sizes = QUESTIONNAIRE[lang].map((q) => q.options.length);
    const walk = (answers) => {
      if (answers.length === sizes.length) {
        for (const block of questionnaireResult(answers, lang)) found.set(`${lang}:${block.id}`, block);
        return;
      }
      for (let i = 0; i < sizes[answers.length]; i++) walk([...answers, i]);
    };
    walk([]);
  }
  return Object.fromEntries(found);
}

const TEXT_ITEMS = [
  ['text:procedures', 'src/procedures/content.js', withoutReview],
  ['text:lens-lab', 'src/lens-lab/content.js', withoutReview],
  ['text:site-education', 'src/site/content.js', (m) => ({ ...m, questionnaireResults: questionnaireTexts(m) })],
  ['text:doctor-data', 'doctor-data.js', (m) => pick(m, ['PROCEDURE_GROUPS', 'PROCEDURES', 'FAQ'])],
  ['text:clinical-profile', 'clinical-profile.js', (m) => ({
    DEVICES: m.DEVICES,
    ACHIEVEMENTS: m.ACHIEVEMENTS.filter((a) => a.display !== 'internal' && a.public).map((a) => pick(a, ['id', 'year', 'public'])),
    PUBLICATIONS: m.verifiedPublications()
  })],
  ['text:research', 'src/professional/research.js', (m) => pick(m, ['RESEARCH_CATEGORIES', 'RESEARCH'])],
  ['text:videos', 'src/professional/videos.js', (m) => m.VIDEOS.map((v) => pick(v, ['id', 'youtubeTitle', 'title', 'summary']))],
  ['text:light-journey', 'src/light-journey/content.js', withoutReview],
  ['text:vision-sim', 'src/vision-sim/i18n.js', withoutReview],
  ['text:cataract-sim', 'src/cataract-sim/stages.js', (m) => ({ SOURCES: m.SOURCES, wording: bilingual([m.STAGES, m.STRUCTURES]) })],
  ['text:procedure-compare', `${PROC_DIR}/compare.js`, (m) => bilingual(m.COMPARE)]
];

const CATARACT_FILES = ['anatomy', 'constraints', 'eye-model', 'instruments', 'lathe', 'materials', 'optics', 'stages', 'surgery']
  .map((f) => `src/cataract-sim/${f}.js`);
// what every procedure simulator is built from, besides its own file
const SURGICAL_SHARED = [
  `${PROC_DIR}/common.js`, `${PROC_DIR}/compare.js`,
  ...['build', 'geometry', 'instruments', 'materials'].map((f) => `src/surgical-sim/anatomy/${f}.js`),
  'src/cataract-sim/anatomy.js', 'src/cataract-sim/lathe.js', 'src/cataract-sim/materials.js'
];

const jsIn = (root, dir) => fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith('.js')).sort().map((f) => `${dir}/${f}`);

/** @returns {Promise<{id: string, kind: string, hash: string, files: string[], label: string}[]>} */
export async function listReviewItems(root = process.cwd()) {
  const items = [];
  const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
  const read = (rel) => fs.readFileSync(path.join(root, rel));
  const add = (id, kind, hash, files, label = id) => items.push({ id, kind, hash, files, label });
  const addSources = (id, kind, files, label) => add(id, kind, hashData(files.map((f) => [f, lf(read(f).toString('utf8'))])), files, label);

  for (const [id, rel, data] of TEXT_ITEMS) add(id, 'text', hashData(data(await imp(rel))), [rel]);

  const procedures = jsIn(root, PROC_DIR).filter((f) => !/\/(common|compare)\.js$/.test(f));
  for (const rel of procedures) {
    const def = (await imp(rel)).default;
    if (!def?.modelId) throw new Error(`${rel}: no modelId, so it cannot be versioned`);
    const labels = literalPairs(read(rel).toString('utf8'));
    add(`text:${def.modelId}`, 'text', hashData({ wording: simulatorTexts(def), labels }), [rel]);
    addSources(`model:${def.modelId}`, 'model', [rel, ...SURGICAL_SHARED], `${def.modelId} ${def.version}`);
  }

  const { VISION_MODEL_VERSION } = await imp('src/vision-sim/optics/params.js');
  addSources('model:vision-optics', 'model',
    [...jsIn(root, 'src/vision-sim/optics'), 'src/vision-sim/pipeline.js'], `Vision simulator optics model ${VISION_MODEL_VERSION}`);
  const csim = (read('src/cataract-sim/anatomy.js').toString('utf8').match(/MODEL_VERSION = '([^']+)'/) || [])[1] || 'unknown';
  addSources('model:cataract', 'model', CATARACT_FILES, `Cataract 3D anatomy and stages ${csim}`);
  addSources('drawing:light-journey', 'drawing', ['src/light-journey/diagram.js'], 'Light Journey drawing and light path (src/light-journey)');
  addSources('scene:lens-lab', 'scene',
    ['src/vision-sim/scenes.js', 'src/vision-sim/presets.js', ...jsIn(root, 'src/vision-sim/scene')], 'Lens Lab street scenes and distance presets (src/vision-sim/scenes*.js)');

  const manifest = JSON.parse(read('public/images/procedures/manifest.json').toString('utf8'));
  const reviewFields = ['reviewStatus', 'reviewer', 'reviewedOn', 'approval', 'reApprovalNeeded', 'essentialLabelsReview'];
  for (const asset of manifest.assets) {
    const entry = Object.fromEntries(Object.entries(asset).filter(([k]) => !reviewFields.includes(k)));
    const files = (asset.files || []).map((f) => `public/${f.file}`);
    add(`atlas:${asset.assetId}`, 'atlas', hashData({ entry, images: files.map((f) => [f, sha(read(f))]) }), files, asset.assetId);
  }
  return items;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const items = await listReviewItems();
  if (process.argv.includes('--json')) console.log(JSON.stringify(items.map(({ id, kind, hash, files }) => ({ id, kind, hash, files })), null, 1));
  else for (const i of items) console.log(`${i.kind.padEnd(8)}${i.hash.slice(0, 19)}  ${i.id}`);
}
