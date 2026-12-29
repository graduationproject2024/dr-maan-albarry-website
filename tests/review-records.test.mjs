// Review records (content/review-records.json) against the version of each item. Run: `npm run test:review`.
// Plain `node --test`, no browser. Each test works on a throw-away copy of the files the two scripts read.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { literalPairs, simulatorTexts } from '../scripts/review-versions.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = path.join(repo, 'scripts/release-check.mjs');
const VERSIONS = path.join(repo, 'scripts/review-versions.mjs');
const RECORDS = 'content/review-records.json';

// `npm run release:check` on 2026-12-27, before review records existed (commit e0871a2)
const BASELINE = { total: 39, pending: 39, groups: { 'Anatomical atlas': 27, 'Written content': 2, Simulators: 10 } };

function copy(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'review-records-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const rel of ['package.json', 'release-status.json', 'doctor-data.js', 'clinical-profile.js', 'feature-flags.js', 'src', 'content', 'public/images/procedures']) {
    fs.cpSync(path.join(repo, rel), path.join(dir, rel), { recursive: true });
  }
  fs.mkdirSync(path.join(dir, 'test-results'));
  return dir;
}
const run = (dir, script) => spawnSync(process.execPath, [script, '--json'], { cwd: dir, encoding: 'utf8', env: { ...process.env, GITHUB_STEP_SUMMARY: '' } });
function versions(dir) {
  const r = run(dir, VERSIONS);
  assert.equal(r.status, 0, r.stderr);
  return new Map(JSON.parse(r.stdout).map((i) => [i.id, i]));
}
function check(dir) {
  const r = run(dir, CHECK);
  const file = path.join(dir, 'test-results/release-state.json');
  assert.ok(fs.existsSync(file), r.stderr);
  const state = JSON.parse(fs.readFileSync(file, 'utf8'));
  // the number the gate itself prints, not one recounted here
  const printed = r.stdout.match(/\| Medical content review \| PENDING — (\d+) of (\d+) items not reviewed/);
  assert.ok(printed, r.stdout);
  return { ...state, status: r.status, printedPending: Number(printed[1]), printedTotal: Number(printed[2]), item: (key) => state.items.find((i) => i.key === key) };
}
const reported = (item, over = {}) => ({
  id: item.id, kind: item.kind, hash: item.hash, siteCommit: 'test', status: 'owner-reported', reviewer: 'Synthetic reviewer',
  reportedOn: '2026-12-27', reviewedOn: null, source: 'Synthetic test record', scope: 'test', evidenceRef: null, ...over
});
const approved = (item, over = {}) => reported(item, { status: 'approved', reviewedOn: '2026-12-27', evidenceRef: 'REV-2026-001', ...over });
const write = (dir, records) => fs.writeFileSync(path.join(dir, RECORDS), JSON.stringify({ version: 1, records }));
const textRecords = (dir) => [...versions(dir).values()].filter((i) => i.kind === 'text').map((i) => reported(i));
const edit = (dir, rel, change) => {
  const file = path.join(dir, rel);
  const before = fs.readFileSync(file, 'utf8');
  const after = change(before);
  assert.notEqual(after, before, `${rel}: the edit changed nothing`);
  fs.writeFileSync(file, after);
};
/** Change one letter of the first Arabic word of `field:` after `from`. */
const oneLetter = (from) => (source) => {
  const at = source.indexOf(from);
  assert.ok(at >= 0, `not found: ${from}`);
  const i = at + source.slice(at).search(/[ء-ي]/);
  return source.slice(0, i) + (source[i] === 'ب' ? 'ت' : 'ب') + source.slice(i + 1);
};
const pendingByGroup = (state, group) => state.items.filter((i) => i.group === group && i.status !== 'approved').length;

test('the committed records are valid, cover text only and invent no review date or evidence', (t) => {
  const dir = copy(t);
  const state = check(dir);
  assert.deepEqual(state.problems, []);
  assert.equal(state.status, 0);
  const { records } = JSON.parse(fs.readFileSync(path.join(repo, RECORDS), 'utf8'));
  // while no formal approval exists, the gate reports every item as not reviewed
  const approvals = records.filter((r) => r.status === 'approved').length;
  assert.equal(state.printedTotal, state.items.length);
  assert.equal(state.printedPending, state.items.length - approvals);
  const texts = [...versions(dir).values()].filter((i) => i.kind === 'text').map((i) => i.id);
  assert.deepEqual(records.map((r) => r.id).sort(), texts.sort());
  for (const r of records.filter((x) => x.status === 'owner-reported')) {
    assert.equal(r.reportedOn, '2026-12-27', r.id);
    assert.equal(r.reviewedOn, null, r.id);
    assert.equal(r.evidenceRef, null, r.id);
  }
});

test('one changed letter of a covered text lapses its record and no other', (t) => {
  const dir = copy(t);
  write(dir, textRecords(dir));
  for (const [id, rel, from] of [
    ['text:procedures', 'src/procedures/content.js', "'cataract-surgery'"],
    ['text:site-education', 'src/site/content.js', 'const RESULT_BLOCKS'], // not exported: reached through the questionnaire
    ['text:ssim-iol', 'src/surgical-sim/procedures/iol.js', "id: 'macula'"] // a label drawn on the model
  ]) {
    const original = fs.readFileSync(path.join(dir, rel), 'utf8');
    edit(dir, rel, oneLetter(from));
    const state = check(dir);
    assert.deepEqual(state.items.filter((i) => i.record === 'lapsed' && i.key.startsWith('text:')).map((i) => i.key), [id]);
    assert.equal(state.item(id).status, 'lapsed');
    assert.equal(state.status, 0, 'a lapsed record is pending work, not a broken release');
    fs.writeFileSync(path.join(dir, rel), original);
  }
});

test('a comment-only change does not lapse a text record', (t) => {
  const dir = copy(t);
  write(dir, textRecords(dir));
  for (const rel of ['src/procedures/content.js', 'src/lens-lab/content.js', 'src/site/content.js', 'doctor-data.js', 'src/surgical-sim/procedures/iol.js']) {
    edit(dir, rel, (s) => `// a new comment\n${s}\n/* another */\n`);
  }
  const state = check(dir);
  assert.deepEqual(state.items.filter((i) => i.record === 'lapsed').map((i) => i.key), []);
});

test('line ends do not change any hash', (t) => {
  const dir = copy(t);
  const recode = (eol) => {
    for (const root of ['src', 'public/images/procedures', 'doctor-data.js', 'clinical-profile.js']) {
      const full = path.join(dir, root);
      const files = fs.statSync(full).isDirectory() ? fs.readdirSync(full, { recursive: true }).map((f) => path.join(full, f)) : [full];
      for (const f of files.filter((x) => /\.(js|json|css)$/.test(x))) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\r\n?/g, '\n').replace(/\n/g, eol));
    }
  };
  const hashes = () => Object.fromEntries([...versions(dir).values()].map((i) => [i.id, i.hash]));
  recode('\n');
  const unix = hashes();
  recode('\r\n');
  assert.deepEqual(hashes(), unix);
  assert.ok(unix['model:cataract'] && unix['model:vision-optics']);
});

test('a changed model source lapses its approval', (t) => {
  const dir = copy(t);
  write(dir, [approved(versions(dir).get('model:cataract'))]);
  assert.equal(check(dir).item('model:cataract').status, 'approved');
  edit(dir, 'src/cataract-sim/optics.js', (s) => `${s}\nexport const CHANGED = 1;\n`);
  assert.equal(check(dir).item('model:cataract').status, 'lapsed');
});

test('a record approval needs reviewer, review date and evidence', (t) => {
  const dir = copy(t);
  const item = versions(dir).get('text:procedures');
  write(dir, [approved(item)]);
  const ok = check(dir);
  assert.equal(ok.status, 0);
  assert.equal(ok.item(item.id).status, 'approved');
  for (const missing of ['reviewer', 'reviewedOn', 'evidenceRef']) {
    write(dir, [approved(item, { [missing]: null })]);
    const state = check(dir);
    assert.equal(state.status, 1, missing);
    assert.match(state.problems.join('\n'), /needs reviewer, reviewedOn and evidenceRef/);
    assert.notEqual(state.item(item.id).status, 'approved', missing);
  }
});

test('a placeholder or an owner report cannot pass as a formal approval', (t) => {
  const dir = copy(t);
  const item = versions(dir).get('text:procedures');
  for (const [field, value] of [
    ['reviewer', 'Dr. Maan Albarry (as reported by the owner)'], ['reviewer', '(as reported by the owner)'], ['reviewer', 'Owner'],
    ['reviewer', 'TBD'], ['reviewer', 'not supplied'],
    ...['None supplied', 'none', 'n/a', 'N/A', 'not supplied', 'pending', 'tbd', 'SYNTHETIC-1', 'REV-26-1', 'rev-2026-001', 'REV-2026-001 (pending)'].map((v) => ['evidenceRef', v])
  ]) {
    write(dir, [approved(item, { [field]: value })]);
    const state = check(dir);
    assert.equal(state.status, 1, `${field}: ${value}`);
    assert.notEqual(state.item(item.id).status, 'approved', `${field}: ${value}`);
  }
});

test('an owner report carries no review date and no evidence', (t) => {
  const dir = copy(t);
  const item = versions(dir).get('text:procedures');
  for (const over of [{ reviewedOn: '2026-12-27' }, { evidenceRef: 'REV-2026-001' }, { reviewedOn: '' }, { evidenceRef: '' }, { evidenceRef: undefined }]) {
    write(dir, [reported(item, over)]);
    const state = check(dir);
    assert.equal(state.status, 1, JSON.stringify(over));
    assert.match(state.problems.join('\n'), /must have reviewedOn: null and evidenceRef: null/);
  }
});

test('a record of the wrong kind or with a blank field exits 1', (t) => {
  const dir = copy(t);
  const item = versions(dir).get('text:procedures');
  write(dir, [approved(item, { kind: 'model' })]);
  const wrong = check(dir);
  assert.equal(wrong.status, 1);
  assert.match(wrong.problems.join('\n'), /kind "model" but the item is "text"/);
  for (const [make, fields] of [[approved, ['reviewer', 'reviewedOn', 'evidenceRef']], [reported, ['reviewer', 'reportedOn', 'source']]]) {
    for (const field of fields) {
      write(dir, [make(item, { [field]: '   ' })]);
      const state = check(dir);
      assert.equal(state.status, 1, `blank ${field}`);
      assert.equal(state.item(item.id).record, 'pending', `blank ${field}`);
    }
  }
});

test('an approved record cannot override reApprovalNeeded on an atlas image', (t) => {
  const dir = copy(t);
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'public/images/procedures/manifest.json'), 'utf8'));
  const flagged = manifest.assets.find((a) => a.reApprovalNeeded);
  assert.ok(flagged, 'the manifest has no flagged asset to test with');
  const key = `atlas:${flagged.assetId}`;
  write(dir, [approved(versions(dir).get(key))]);
  const state = check(dir);
  assert.equal(state.status, 1);
  assert.match(state.problems.join('\n'), /marked reApprovalNeeded/);
  assert.notEqual(state.item(key).status, 'approved');
});

test('owner-reported is not an approval and never lowers the pending count', (t) => {
  const dir = copy(t);
  write(dir, []);
  const without = check(dir);
  write(dir, textRecords(dir));
  const withRecords = check(dir);
  const pending = (s) => s.items.filter((i) => i.status !== 'approved').length;
  assert.equal(pending(withRecords), pending(without));
  for (const state of [without, withRecords]) {
    assert.equal(state.printedTotal, state.items.length);
    assert.equal(state.printedPending, state.items.length);
  }
  assert.ok(withRecords.items.length >= BASELINE.total);
  assert.ok(pending(withRecords) >= BASELINE.pending);
  for (const [group, n] of Object.entries(BASELINE.groups)) assert.ok(pendingByGroup(withRecords, group) >= n, group);
  assert.equal(withRecords.items.filter((i) => i.status === 'approved').length, 0);
  assert.equal(withRecords.item('text:procedures').status, 'owner-reported');

  // and the release state may still not be called complete
  const file = path.join(dir, 'release-status.json');
  const human = JSON.parse(fs.readFileSync(file, 'utf8'));
  human.medicalReview = { ...human.medicalReview, status: 'complete', reviewer: 'Synthetic', date: '2026-12-27' };
  fs.writeFileSync(file, JSON.stringify(human));
  assert.equal(check(dir).status, 1);
});

test('the old claim checks still hold', (t) => {
  const dir = copy(t);
  edit(dir, 'src/procedures/content.js', (s) => s.replace("status: 'draft', reviewer: null", "status: 'approved', reviewer: null"));
  const state = check(dir);
  assert.equal(state.status, 1);
  assert.match(state.problems.join('\n'), /without a reviewer name and a date/);
});

test('broken or inconsistent records exit 1', (t) => {
  const dir = copy(t);
  const all = versions(dir);
  const item = all.get('text:procedures');
  const fails = (label, pattern) => {
    const state = check(dir);
    assert.equal(state.status, 1, label);
    assert.match(state.problems.join('\n'), pattern, label);
    return state;
  };
  fs.writeFileSync(path.join(dir, RECORDS), '{ "version": 1, "records": [');
  fails('broken JSON', /not valid JSON/);
  write(dir, [reported(item, { id: 'text:nothing' })]);
  fails('unknown id', /unknown id/);
  write(dir, [reported(item), reported(item)]);
  assert.equal(fails('duplicate id', /duplicate id/).item(item.id).status, 'draft');
  write(dir, [reported(item, { status: 'signed' })]);
  fails('unknown status', /unknown status/);
  write(dir, [reported(item, { reportedOn: '2099-01-01' })]);
  fails('future report date', /in the future/);
  write(dir, [approved(item, { reviewedOn: '2099-01-01' })]);
  fails('future review date', /in the future/);
  write(dir, [reported(item, { reportedOn: '2026-02-31' })]);
  fails('impossible date', /is not a date/);
  write(dir, [reported(all.get('model:cataract'))]);
  fails('owner report on a model', /covers text only/);
});

test('every Arabic line of the surgical simulators is inside the hashed wording', async () => {
  const dir = path.join(repo, 'src/surgical-sim/procedures');
  for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'common.js' && f !== 'compare.js')) {
    const source = fs.readFileSync(path.join(dir, name), 'utf8');
    const def = (await import(pathToFileURL(path.join(dir, name)).href)).default;
    const hashed = JSON.stringify([simulatorTexts(def), literalPairs(source)]);
    const code = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    const lines = [...code.matchAll(/(['`])((?:\\.|(?!\1)[^\\\n])*)\1/g)].map((m) => m[2]).filter((s) => /[؀-ۿ]/.test(s) && !s.includes('${'));
    assert.deepEqual(lines.filter((s) => !hashed.includes(s)), [], name);
  }
});
