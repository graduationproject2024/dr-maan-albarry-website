// Stops a build that would publish the wrong photograph (fail-closed). `npm run build` runs it twice:
//   node scripts/media/verify.mjs before   the manifest, the media source and public/
//   node scripts/media/verify.mjs after    the same, plus the built folder (OUT_DIR, default dist)
// Exit 0: nothing wrong. Exit 1: each problem is printed and the build stops. Exit 2: wrong usage.
// Test options: --manifest <file> --media <dir> --public <dir> --out <dir> --flag-on (checks as if newPhotos were on).
//
// It must not import gallery.js or released-photos.js: it has to report a broken media source, not crash on it.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { effectiveFlags } from '../../feature-flags.js';
import { inspectWebp } from './webp.mjs';

const COMMITTED_MANIFEST = 'content/photo-publication.json';
const SOURCES = {
  fixtures: { manifest: 'tests/fixtures/media/photo-publication.json', media: 'tests/fixtures/media/files' },
  restricted: { manifest: COMMITTED_MANIFEST, media: '.released-media' }
};
const STATUSES = ['held', 'released', 'withdrawn'];
const CATEGORIES = ['conferences', 'operating-room', 'meetings']; // GALLERY_CATEGORIES in gallery.js
const GALLERY_DIR = 'images/gallery';
const PUBLISHED_NAME = /^photo-\d{2}-(480|960|1440)\.webp$/;
const FIXTURE_NAME = /^fixture-photo-\d{2}-(480|960|1440)\.webp$/;
const MEDIA_IGNORED = ['.git', '.gitattributes', 'README.md']; // of the private repository's checkout
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');
/** Hash of a caption file's text; line ends do not count, so Windows and Linux agree. */
export const captionHash = (bytes) => sha256(bytes.toString('utf8').replace(/\r\n?/g, '\n'));

const filled = (v) => typeof v === 'string' && v.trim() !== '';
const bilingual = (v) => Boolean(v && filled(v.ar) && filled(v.en));
const walk = (dir) => (fs.existsSync(dir)
  ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))
  : []);

function readManifest(file, problems) {
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { problems.push(`${file}: cannot be read as JSON (${e.message})`); return []; }
  if (manifest.version !== 1 || !Array.isArray(manifest.photos)) { problems.push(`${file}: expected { "version": 1, "photos": [...] }`); return []; }
  const seen = new Set();
  for (const p of manifest.photos) {
    if (!/^photo-\d{2}$/.test(p.id)) problems.push(`${file}: invalid photo id "${p.id}"`);
    if (seen.has(p.id)) problems.push(`${file}: ${p.id} is listed twice`);
    seen.add(p.id);
    if (!STATUSES.includes(p.status)) problems.push(`${p.id}: unknown status "${p.status}" (held, released or withdrawn)`);
  }
  return manifest.photos;
}

/** The public record of a released photo: the references that must exist before it may be shown. */
function checkReferences(p, problems) {
  for (const key of ['consentRef', 'facilityClearanceRef']) if (!filled(p[key])) problems.push(`${p.id}: released without ${key}`);
  if (!DATE.test(p.privacyReviewedOn ?? '')) problems.push(`${p.id}: released without privacyReviewedOn (YYYY-MM-DD)`);
}

function checkFile(p, f, media, source, problems) {
  const pattern = source === 'fixtures' ? FIXTURE_NAME : PUBLISHED_NAME;
  if (!filled(f.name) || !pattern.test(f.name) || !f.name.includes(`${p.id}-`)) { problems.push(`${p.id}: file name "${f.name}" is not a published name of this photo`); return; }
  const file = path.join(media, f.name);
  if (!fs.existsSync(file)) { problems.push(`${p.id}: released file is missing: ${f.name}`); return; }
  const bytes = fs.readFileSync(file);
  if (sha256(bytes) !== f.sha256) problems.push(`${p.id}: hash differs for ${f.name}`);
  const info = inspectWebp(bytes);
  for (const problem of info.problems) problems.push(`${p.id}: ${f.name} ${problem}`);
  if (info.width !== f.width || info.height !== f.height) problems.push(`${p.id}: ${f.name} is ${info.width}x${info.height}, the manifest says ${f.width}x${f.height}`);
}

function checkCaption(p, media, problems) {
  if (!/^cap-[a-z0-9-]+$/.test(p.captionId ?? '')) { problems.push(`${p.id}: released without a caption (captionId)`); return; }
  const file = path.join(media, `${p.captionId}.json`);
  if (!fs.existsSync(file)) { problems.push(`${p.id}: released file is missing: ${p.captionId}.json`); return; }
  const bytes = fs.readFileSync(file);
  if (captionHash(bytes) !== p.captionSha256) problems.push(`${p.id}: hash differs for ${p.captionId}.json`);
  let text;
  try { text = JSON.parse(bytes.toString('utf8')); } catch { problems.push(`${p.id}: ${p.captionId}.json is not JSON`); return; }
  for (const key of ['title', 'caption']) if (!bilingual(text[key])) problems.push(`${p.id}: released without ${key} in both languages`);
  if (!bilingual(text.alt)) problems.push(`${p.id}: released without alt text in both languages`);
  if (!CATEGORIES.includes(text.category)) problems.push(`${p.id}: unknown category "${text.category}"`);
  if (text.category === 'operating-room' && text.patientPrivacyReviewed !== true) problems.push(`${p.id}: an operating-room photo needs patientPrivacyReviewed`);
  if (!(text.year == null || Number.isInteger(text.year))) problems.push(`${p.id}: year must be a number or null`);
  for (const key of ['event', 'location']) if (!(text[key] == null || bilingual(text[key]))) problems.push(`${p.id}: ${key} must be in both languages or null`);
}

/** Every problem of this build, and the file names it publishes. */
export function checkMedia({ stage = 'before', env = process.env, flagOn, manifest, media, publicDir = 'public', out = env.OUT_DIR || 'dist' } = {}) {
  const problems = [];
  const notes = [];
  const source = env.MEDIA_SOURCE || '';
  const deploy = env.DEPLOY === '1';
  if (source && !Object.hasOwn(SOURCES, source)) return { problems: [`MEDIA_SOURCE="${source}" is unknown (unset, fixtures or restricted)`], notes };
  if (source === 'restricted' && !deploy) problems.push('MEDIA_SOURCE=restricted is allowed only in a deployment (DEPLOY=1)');
  if (source === 'fixtures' && deploy) problems.push('MEDIA_SOURCE=fixtures is refused in a deployment (DEPLOY=1)');
  if (problems.length) return { problems, notes };

  const on = flagOn ?? effectiveFlags(env).newPhotos;
  const manifestFile = manifest || (source ? SOURCES[source].manifest : COMMITTED_MANIFEST);
  const mediaDir = media || (source ? SOURCES[source].media : '');
  const photos = readManifest(manifestFile, problems);
  // held and withdrawn photos of the repository's own manifest stay out of every build, the test one included
  const all = manifestFile === COMMITTED_MANIFEST ? photos : [...photos, ...readManifest(COMMITTED_MANIFEST, problems)];
  const blocked = all.filter((p) => p.status !== 'released');
  const released = photos.filter((p) => p.status === 'released');
  for (const p of released) checkReferences(p, problems);
  if (on && !released.length) notes.push('newPhotos is on and no photo is released: the build has no new photos');
  if (on && released.length && deploy && source !== 'restricted') problems.push('a photo is released but MEDIA_SOURCE=restricted is not set: its files are missing');
  if (on && released.length && !source && !deploy) notes.push('photos are released but MEDIA_SOURCE is unset: this build has no new photos');

  const listed = new Map(); // name -> expected sha256 of every released image
  if (source) {
    for (const p of released) {
      if (!Array.isArray(p.files) || p.files.length < 2) { problems.push(`${p.id}: released needs at least two image sizes in "files"`); continue; }
      for (const f of p.files) { checkFile(p, f, mediaDir, source, problems); listed.set(f.name, f.sha256); }
      checkCaption(p, mediaDir, problems);
    }
    const expected = new Set([...listed.keys(), ...released.map((p) => `${p.captionId}.json`)]);
    if (released.length && !fs.existsSync(mediaDir)) problems.push(`released file is missing: the media folder ${mediaDir} does not exist`);
    for (const e of fs.existsSync(mediaDir) ? fs.readdirSync(mediaDir) : []) {
      if (!expected.has(e) && !MEDIA_IGNORED.includes(e)) problems.push(`the media folder holds a file that is not listed as released: ${e}`);
    }
  }
  const publishes = on && source ? listed : new Map();

  const heldIn = (root) => {
    const names = new Set(blocked.flatMap((p) => (p.files || []).map((f) => f.name)));
    for (const file of walk(root)) {
      const base = path.basename(file);
      const p = blocked.find((x) => base.includes(x.id));
      if (p || names.has(base)) problems.push(`a file of a ${p ? p.status : 'held or withdrawn'} photo is in ${root}: ${base}`);
    }
  };
  const namesIn = (root, allowed) => {
    for (const file of walk(path.join(root, GALLERY_DIR))) {
      const base = path.basename(file);
      if (!PUBLISHED_NAME.test(base) && !allowed.has(base)) problems.push(`original or source-style file name in ${root}/${GALLERY_DIR}: ${base}`);
    }
  };
  heldIn(publicDir);
  namesIn(publicDir, new Set());

  if (stage === 'after') {
    if (!fs.existsSync(path.join(out, GALLERY_DIR))) problems.push(`the built gallery folder is missing: ${out}/${GALLERY_DIR}`);
    heldIn(out);
    namesIn(out, new Set(publishes.keys()));
    for (const [name, hash] of publishes) {
      const file = path.join(out, GALLERY_DIR, name);
      if (!fs.existsSync(file)) problems.push(`released file is missing from the build: ${name}`);
      else if (sha256(fs.readFileSync(file)) !== hash) problems.push(`hash differs in the build for ${name}`);
    }
    const tracked = new Set(walk(path.join(publicDir, GALLERY_DIR)).map((f) => path.basename(f)));
    for (const file of walk(path.join(out, GALLERY_DIR))) {
      const base = path.basename(file);
      if (!tracked.has(base) && !publishes.has(base)) problems.push(`the built gallery holds a file that is not listed as released: ${base}`);
    }
  }
  return { problems, notes, publishes: [...publishes.keys()], mediaDir };
}

function main(argv) {
  const [stage, ...rest] = argv;
  const options = { stage };
  const names = { '--manifest': 'manifest', '--media': 'media', '--public': 'publicDir', '--out': 'out' };
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--flag-on') options.flagOn = true;
    else if (names[rest[i]] && rest[i + 1]) options[names[rest[i]]] = rest[++i];
    else return usage();
  }
  if (stage !== 'before' && stage !== 'after') return usage();
  const { problems, notes, publishes = [] } = checkMedia(options);
  for (const note of notes) console.log(`media: ${note}`);
  if (problems.length) {
    console.error(`media check (${stage}) failed:\n${[...new Set(problems)].map((p) => `  - ${p}`).join('\n')}`);
    return 1;
  }
  console.log(`media check (${stage}): ok, ${publishes.length} released image file(s)`);
  return 0;
}
function usage() {
  console.error('usage: node scripts/media/verify.mjs before|after [--manifest f] [--media d] [--public d] [--out d] [--flag-on]');
  return 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) process.exitCode = main(process.argv.slice(2));
