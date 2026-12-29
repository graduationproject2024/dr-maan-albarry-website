// scripts/media/verify.mjs stops every bad release (node --test; npm run test:media). Uses only drawn fixtures.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const FIX = 'tests/fixtures/media';
const sha = (d) => createHash('sha256').update(d).digest('hex');
const RESTRICTED = { MEDIA_SOURCE: 'restricted', DEPLOY: '1' };

/** A temporary release: manifest, media folder, public/ and a built folder, all valid until `change` breaks one. */
function release(t, { status = 'released', change = () => {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'media-verify-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const media = path.join(dir, 'media');
  const publicDir = path.join(dir, 'public');
  const out = path.join(dir, 'out');
  for (const d of [media, `${publicDir}/images/gallery`, `${out}/images/gallery`]) fs.mkdirSync(d, { recursive: true });
  const source = JSON.parse(fs.readFileSync(`${FIX}/photo-publication.json`, 'utf8')).photos[0];
  const entry = { ...source, status, files: source.files.map((f) => ({ ...f, name: f.name.replace('fixture-', '') })) };
  source.files.forEach((f, i) => fs.copyFileSync(`${FIX}/files/${f.name}`, path.join(media, entry.files[i].name)));
  fs.copyFileSync(`${FIX}/files/${source.captionId}.json`, path.join(media, `${source.captionId}.json`));
  const r = {
    dir, media, publicDir, out, entry,
    file: path.join(media, entry.files[1].name),
    captionFile: path.join(media, `${entry.captionId}.json`),
    built: (name) => path.join(out, 'images/gallery', name),
    build() { for (const f of entry.files) fs.copyFileSync(path.join(media, f.name), r.built(f.name)); },
    /** Edit the caption record and keep its hash correct, so only the edited field is wrong. */
    caption(edit) {
      const text = JSON.parse(fs.readFileSync(r.captionFile, 'utf8'));
      edit(text);
      fs.writeFileSync(r.captionFile, JSON.stringify(text));
      entry.captionSha256 = sha(JSON.stringify(text));
    },
    /** Replace the larger image and keep its hash correct. */
    image(bytes) { fs.writeFileSync(r.file, bytes); entry.files[1].sha256 = sha(bytes); }
  };
  change(r);
  r.manifest = path.join(dir, 'manifest.json');
  fs.writeFileSync(r.manifest, JSON.stringify({ version: 1, photos: [entry] }));
  return r;
}

function verify(r, { stage = 'before', env = RESTRICTED, args = ['--flag-on'] } = {}) {
  const clean = { ...process.env };
  for (const k of ['DEPLOY', 'MEDIA_SOURCE', 'SITE_FLAGS', 'SITE_BOOKING_URL', 'SITE_UPDATES_URL', 'OUT_DIR']) delete clean[k];
  const paths = r ? ['--manifest', r.manifest, '--media', r.media, '--public', r.publicDir, '--out', r.out] : [];
  const p = spawnSync(process.execPath, ['scripts/media/verify.mjs', stage, ...paths, ...args], { env: { ...clean, ...env }, encoding: 'utf8' });
  return { code: p.status, text: p.stdout + p.stderr };
}

function fails(result, message) {
  assert.equal(result.code, 1, result.text);
  assert.match(result.text, message);
}

/** A copy of a simple WebP with one more RIFF chunk. */
function withChunk(bytes, kind, data = Buffer.from('secret')) {
  const head = Buffer.alloc(8);
  head.write(kind, 'ascii');
  head.writeUInt32LE(data.length, 4);
  const out = Buffer.concat([bytes, head, data, Buffer.alloc(data.length & 1)]);
  out.writeUInt32LE(out.length - 8, 4);
  return out;
}

test('a complete release passes before and after the build', (t) => {
  const r = release(t);
  r.build();
  for (const stage of ['before', 'after']) {
    const got = verify(r, { stage });
    assert.equal(got.code, 0, got.text);
    assert.match(got.text, /ok, 2 released image file\(s\)/);
  }
});

test('fails: a released image is missing', (t) => fails(verify(release(t, { change: (r) => fs.rmSync(r.file) })), /released file is missing: photo-91-960\.webp/));
test('fails: the caption record is missing', (t) => fails(verify(release(t, { change: (r) => fs.rmSync(r.captionFile) })), /released file is missing: cap-fixture-91\.json/));
test('fails: an image hash differs', (t) => fails(verify(release(t, { change: (r) => { r.entry.files[1].sha256 = 'a'.repeat(64); } })), /hash differs for photo-91-960\.webp/));
test('fails: the caption hash differs', (t) => fails(verify(release(t, { change: (r) => fs.appendFileSync(r.captionFile, ' ') })), /hash differs for cap-fixture-91\.json/));

for (const [kind, name] of [['EXIF', 'EXIF'], ['XMP ', 'XMP'], ['ICCP', 'ICCP']]) {
  test(`fails: a file carries a ${name} chunk`, (t) => {
    const r = release(t, { change: (x) => x.image(withChunk(fs.readFileSync(x.file), kind)) });
    fails(verify(r), new RegExp(`photo-91-960\\.webp carries a ${name} chunk`));
  });
}
test('fails: data appended after the picture', (t) => {
  const r = release(t, { change: (x) => x.image(Buffer.concat([fs.readFileSync(x.file), Buffer.from('tail')])) });
  fails(verify(r), /RIFF size does not match/);
});

for (const key of ['consentRef', 'facilityClearanceRef', 'privacyReviewedOn']) {
  test(`fails: released without ${key}`, (t) => fails(verify(release(t, { change: (r) => { r.entry[key] = null; } })), new RegExp(`photo-91: released without ${key}`)));
}
for (const lang of ['ar', 'en']) {
  test(`fails: released without a ${lang} caption`, (t) => fails(verify(release(t, { change: (r) => r.caption((c) => { c.caption[lang] = ''; }) })), /released without caption in both languages/));
  test(`fails: released without ${lang} alt text`, (t) => fails(verify(release(t, { change: (r) => r.caption((c) => { delete c.alt[lang]; }) })), /released without alt text in both languages/));
}
test('fails: an operating-room photo without a patient privacy review', (t) => {
  const r = release(t, { change: (x) => x.caption((c) => { c.category = 'operating-room'; }) });
  fails(verify(r), /operating-room photo needs patientPrivacyReviewed/);
});

test('fails: the media folder holds a file that is not listed', (t) => {
  const r = release(t, { change: (x) => fs.writeFileSync(path.join(x.media, 'extra.webp'), 'x') });
  fails(verify(r), /not listed as released: extra\.webp/);
});

for (const name of ['16.jpeg', 'IMG_0001.webp', 'scan.jpg', 'scan.png', 'scan.heic']) {
  test(`fails: source-style file "${name}" in the built gallery folder`, (t) => {
    const r = release(t);
    r.build();
    fs.writeFileSync(r.built(name), 'x');
    fails(verify(r, { stage: 'after' }), new RegExp(`original or source-style file name in .*: ${name.replace('.', '\\.')}`));
  });
}
for (const status of ['held', 'withdrawn']) {
  test(`fails: a ${status} photo's file is in the output folder`, (t) => {
    const r = release(t, { status });
    r.build(); // the files of a photo that is no longer (or not yet) released
    fails(verify(r, { stage: 'after', env: {} }), new RegExp(`a file of a ${status} photo is in .*photo-91-`));
  });
}
test('fails: a file of a photo that the repository manifest does not release is in the output folder', (t) => {
  const r = release(t);
  r.build();
  // photo-17 if photo-16 is the one released today; the message names the status the register gives it
  const { photos } = JSON.parse(fs.readFileSync('content/photo-publication.json', 'utf8'));
  const kept = photos.find((p) => p.status !== 'released');
  if (!kept) return t.skip('both photos are released: the fixture cases above cover held and withdrawn files');
  fs.writeFileSync(r.built(`${kept.id}-960.webp`), 'x');
  fails(verify(r, { stage: 'after' }), new RegExp(`a file of a ${kept.status} photo is in .*${kept.id}-960\\.webp`));
});
test('fails: a released file is missing from the build, or differs there', (t) => {
  const r = release(t);
  r.build();
  fs.rmSync(r.built('photo-91-480.webp'));
  fs.appendFileSync(r.built('photo-91-960.webp'), 'x');
  const got = verify(r, { stage: 'after' });
  fails(got, /released file is missing from the build: photo-91-480\.webp/);
  assert.match(got.text, /hash differs in the build for photo-91-960\.webp/);
});

test('fails: MEDIA_SOURCE=restricted outside a deployment', (t) => fails(verify(release(t), { env: { MEDIA_SOURCE: 'restricted' } }), /restricted is allowed only in a deployment/));
test('fails: MEDIA_SOURCE=fixtures inside a deployment', (t) => fails(verify(release(t), { env: { MEDIA_SOURCE: 'fixtures', DEPLOY: '1' } }), /fixtures is refused in a deployment/));
test('fails: an unknown MEDIA_SOURCE', (t) => fails(verify(release(t), { env: { MEDIA_SOURCE: 'folder' } }), /MEDIA_SOURCE="folder" is unknown/));
test('fails: a deployment with a released photo and no media source', (t) => fails(verify(release(t), { env: { DEPLOY: '1' } }), /MEDIA_SOURCE=restricted is not set/));
test('fails: an unknown status', (t) => fails(verify(release(t, { status: 'public' })), /unknown status "public"/));

test('flag on and nothing released: a clear line, no new photos, no error', (t) => {
  const got = verify(release(t, { status: 'held', change: (r) => fs.readdirSync(r.media).forEach((f) => fs.rmSync(path.join(r.media, f))) }));
  assert.equal(got.code, 0, got.text);
  assert.match(got.text, /newPhotos is on and no photo is released: the build has no new photos/);
  assert.match(got.text, /ok, 0 released image file\(s\)/);
});

// Not pinned to "held": a release and a takedown both change the status, and a takedown must never be stopped by this
// file. What is pinned: the two entries and their references, that a held photo records nothing, that a released one
// records everything, and that the check passes on the register as it is.
test('the repository as committed: the register is consistent with each status, and the check passes', () => {
  const { photos } = JSON.parse(fs.readFileSync('content/photo-publication.json', 'utf8'));
  assert.deepEqual(photos.map((p) => [p.id, p.consentRef]), [['photo-16', 'CR-16'], ['photo-17', 'CR-17']]);
  const sha = /^[0-9a-f]{64}$/;
  for (const p of photos) {
    assert.ok(['held', 'released', 'withdrawn'].includes(p.status), `${p.id}: ${p.status}`);
    const recorded = [p.captionSha256, p.facilityClearanceRef, p.privacyReviewedOn, p.releasedOn, ...p.files.map((f) => f.sha256)];
    if (p.status === 'held') assert.deepEqual(recorded, [null, null, null, null, null, null], `${p.id} is held and records nothing`);
    if (p.status === 'released') {
      assert.ok(recorded.every((v) => typeof v === 'string' && v.length > 0), `${p.id} is released and records everything`);
      for (const v of [p.captionSha256, ...p.files.map((f) => f.sha256)]) assert.match(v, sha, p.id);
    }
  }
  const got = verify(null, { env: {}, args: [] });
  assert.equal(got.code, 0, got.text);
});

test('workflows: only the deployment may use the private photos, and only when one is released', () => {
  const read = (f) => fs.readFileSync(`.github/workflows/${f}`, 'utf8').replace(/\r\n/g, '\n');
  for (const f of ['verify.yml', 'ci.yml', 'full-regression.yml', 'security.yml']) assert.doesNotMatch(read(f), /restricted|MEDIA_DEPLOY_KEY|released-media/, f);
  const deploy = read('deploy.yml');
  assert.match(deploy, /if: steps\.media\.outputs\.released == 'true'\n\s+uses: actions\/checkout@[0-9a-f]{40}/);
  assert.match(deploy, /ssh-key: \$\{\{ secrets\.MEDIA_DEPLOY_KEY \}\}\n\s+path: \.released-media\n\s+persist-credentials: false/);
  assert.match(deploy, /MEDIA_SOURCE: \$\{\{ steps\.media\.outputs\.released == 'true' && 'restricted' \|\| '' \}\}/);
  assert.match(fs.readFileSync('.gitignore', 'utf8'), /^\.released-media\/$/m);
});
