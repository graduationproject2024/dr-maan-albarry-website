// Release state report (final stabilization, section 9.2). Run: `npm run release:check` (CI runs it on every build).
//
// A release has four separate states. Only the first can be decided by software:
//   1. Engineering readiness   — the CI checks (type check, build, gate tests). Automatic.
//   2. Visual QA readiness     — a person has looked at the pages. Recorded in release-status.json.
//   3. Medical content review  — Dr. Maan's decisions. Read from the content files and content/review-records.json;
//      NEVER set by this script or by CI.
//   4. Deployment authorization — the owner's instruction for this commit. Recorded in release-status.json.
//
// What this script enforces (exit code 1):
//   - no clinical item may claim approval without a named reviewer and a date (no fabricated approvals);
//   - an item whose content changed after its review (reApprovalNeeded) may not be marked approved;
//   - release-status.json may not claim medical review "complete" while any item is still pending or draft;
//   - content/review-records.json must be readable and consistent: known ids, kinds and statuses, one record per item,
//     no future date, no "approved" without a reviewer, a date and an evidence reference.
// A record covers one version of an item (scripts/review-versions.mjs). Record states: pending (none), lapsed (the item
// changed since), owner-reported (the owner's report; NOT an approval, the item stays pending), approved.
// What it only reports: the pending clinical queue, the model versions, and the two human states.
// Pending clinical items do NOT block a deployment by themselves: the site shows them as educational material
// "pending physician review", which is the owner's standing decision. They block any claim of clinical approval.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { listReviewItems } from './review-versions.mjs';

const root = process.cwd();
const imp = (rel) => import(pathToFileURL(path.join(root, rel)).href);
const problems = [];
const items = [];
const APPROVED = /^(approved|reviewed|validated|signed[- ]?off)$/i;
const isApproved = (s) => APPROVED.test(String(s || ''));

// the review records, checked against the current version of every item
const versions = await listReviewItems(root);
const byId = new Map(versions.map((v) => [v.id, v]));
const records = new Map();
const RECORD_STATUSES = ['owner-reported', 'approved'];
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());
const realDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const filled = (v) => typeof v === 'string' && v.trim() !== '';
// a formal approval names its reviewer and points at an entry of the private review register
const EVIDENCE_REF = /^REV-\d{4}-\d{3}$/;
const PLACEHOLDER = /^\W*(none|n\s*\/?\s*a|not (supplied|recorded|available)|unknown|pending|tbd|to be (confirmed|decided))\b/i;
const NOT_A_REVIEWER = /reported|owner/i;

function loadRecords() {
  const file = path.join(root, 'content/review-records.json');
  if (!fs.existsSync(file)) return; // no records: everything is pending
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) {
    problems.push(`content/review-records.json is not valid JSON: ${err.message}`);
    return;
  }
  if (data?.version !== 1 || !Array.isArray(data.records)) {
    problems.push('content/review-records.json must be { "version": 1, "records": [ … ] }');
    return;
  }
  const seen = new Set();
  for (const r of data.records) {
    const bad = (why) => problems.push(`review record ${r?.id ?? '(no id)'}: ${why}`);
    const item = byId.get(r?.id);
    if (!item) { bad('unknown id'); continue; }
    if (seen.has(r.id)) { bad('duplicate id'); records.delete(r.id); continue; }
    seen.add(r.id);
    const before = problems.length;
    if (r.kind !== item.kind) bad(`kind "${r.kind}" but the item is "${item.kind}"`);
    if (!RECORD_STATUSES.includes(r.status)) bad(`unknown status "${r.status}"`);
    if (!/^sha256:[0-9a-f]{64}$/.test(r.hash || '')) bad('hash must be "sha256:" and 64 hex digits');
    for (const k of ['reportedOn', 'reviewedOn']) {
      if (r[k] == null) continue;
      if (!realDate(r[k])) bad(`${k} "${r[k]}" is not a date (YYYY-MM-DD)`);
      else if (r[k] > today) bad(`${k} ${r[k]} is in the future`);
    }
    if (r.status === 'approved') {
      if (!(filled(r.reviewer) && filled(r.reviewedOn) && filled(r.evidenceRef))) bad('"approved" needs reviewer, reviewedOn and evidenceRef');
      else {
        if (PLACEHOLDER.test(r.reviewer) || NOT_A_REVIEWER.test(r.reviewer)) bad(`"approved" needs the reviewer's own name, not "${r.reviewer}"`);
        if (!EVIDENCE_REF.test(r.evidenceRef)) bad(`evidenceRef "${r.evidenceRef}" is not a review register reference (REV-YYYY-NNN)`);
      }
    }
    if (r.status === 'owner-reported') {
      if (!(filled(r.reviewer) && filled(r.reportedOn) && filled(r.source))) bad('"owner-reported" needs reviewer, reportedOn and source');
      if (r.reviewedOn !== null || r.evidenceRef !== null) bad('"owner-reported" must have reviewedOn: null and evidenceRef: null');
      // the owner's statement (27 Dec 2026) is about scientific text only
      if (item.kind !== 'text') bad('"owner-reported" covers text only');
    }
    if (problems.length === before) records.set(r.id, r); // a faulty record counts for nothing
  }
}
loadRecords();

/** The state of the record of one item: pending | lapsed | owner-reported | approved. */
function recordState(id) {
  if (!byId.has(id)) throw new Error(`release-check: no version is listed for ${id}`);
  const r = records.get(id);
  if (!r) return 'pending';
  return r.hash === byId.get(id).hash ? r.status : 'lapsed';
}

const reported = new Set();
function record(group, id, status, { key, reviewer = null, reviewedOn = null, reApprovalNeeded = false } = {}) {
  reported.add(key);
  const state = recordState(key);
  if (isApproved(status)) {
    if (!reviewer || !reviewedOn) problems.push(`${group} / ${id}: marked "${status}" without a reviewer name and a date`);
    if (reApprovalNeeded) problems.push(`${group} / ${id}: marked "${status}" but its content changed after the review (reApprovalNeeded)`);
  }
  if (state === 'approved' && reApprovalNeeded) problems.push(`${group} / ${id}: an "approved" record, but the content is marked reApprovalNeeded`);
  // a lapsed record counts as not reviewed, whatever the content file says
  let shown = String(status || 'unknown');
  if (state === 'lapsed') shown = 'lapsed';
  else if (state === 'approved') shown = reApprovalNeeded ? shown : 'approved';
  else if (!isApproved(status) && state === 'owner-reported') shown = state;
  items.push({ group, id, key, status: shown, record: state, reviewer, reviewedOn, reApprovalNeeded });
}

// 1. anatomical atlas
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'public/images/procedures/manifest.json'), 'utf8'));
for (const a of manifest.assets) {
  // either field claiming approval counts as a claim
  const status = isApproved(a.approval) ? a.approval : a.reviewStatus;
  record('Anatomical atlas', a.assetId, status, { key: `atlas:${a.assetId}`, reviewer: a.reviewer || null, reviewedOn: a.reviewedOn || null, reApprovalNeeded: !!a.reApprovalNeeded });
}
// 2. written clinical content
for (const [name, rel, key] of [['Procedure pages (text)', 'src/procedures/content.js', 'text:procedures'], ['Lens Lab (text and levels)', 'src/lens-lab/content.js', 'text:lens-lab']]) {
  const mod = await imp(rel);
  const r = mod.REVIEW || {};
  record('Written content', name, r.status, { key, reviewer: r.reviewer, reviewedOn: r.reviewedOn });
}
// 3. simulators: no approval is stored in the content files; a record with the physician's evidence is the only way.
// Each model, the Light Journey drawing and the Lens Lab scenes is a medical representation that needs the physician's
// review (docs/implementation/phase-2-final-closure/14_CLINICAL_REVIEW_PACKAGE.md)
const simulators = ['model:vision-optics', 'model:cataract', ...versions.filter((v) => v.id.startsWith('model:ssim-')).map((v) => v.id), 'drawing:light-journey', 'scene:lens-lab'];
for (const key of simulators) {
  const suffix = key.startsWith('model:ssim-') ? ' (stages, framing, Before/After wording)' : '';
  record('Simulators', `${byId.get(key).label}${suffix}`, 'pending', { key });
}
// the rest of the scientific text on the site (and any version not reported above)
for (const v of versions.filter((x) => !reported.has(x.id))) record('Other scientific text', v.id, 'pending', { key: v.id });

// 4. the two human states
const statusPath = path.join(root, 'release-status.json');
const human = fs.existsSync(statusPath) ? JSON.parse(fs.readFileSync(statusPath, 'utf8')) : {};
const pending = items.filter((i) => !isApproved(i.status));
const claim = String(human.medicalReview?.status || 'pending');
if (/^(complete|approved)$/i.test(claim) && pending.length) problems.push(`release-status.json says the medical review is "${claim}" but ${pending.length} clinical items are still pending`);
if (/^(complete|approved)$/i.test(claim) && !(human.medicalReview?.reviewer && human.medicalReview?.date)) problems.push('release-status.json: a complete medical review needs the reviewer and the date');

const groups = [...new Set(items.map((i) => i.group))];
const lines = [];
lines.push('## Release state');
lines.push('');
lines.push('| State | Value | Decided by |');
lines.push('|---|---|---|');
lines.push(`| Engineering readiness | see the checks of this run | CI (automatic) |`);
lines.push(`| Visual QA readiness | ${human.visualQa?.status || 'not recorded'}${human.visualQa?.by ? ` — ${human.visualQa.by}, ${human.visualQa.date || ''}` : ''} | a person |`);
lines.push(`| Medical content review | ${pending.length ? `PENDING — ${pending.length} of ${items.length} items not reviewed` : 'all items reviewed'} | Dr. Maan only |`);
lines.push(`| Deployment authorization | ${human.deployment?.authorizedCommit ? `owner authorized ${human.deployment.authorizedCommit} on ${human.deployment.date || '?'}` : 'not recorded for this commit'} | the owner |`);
lines.push('');
lines.push('### Clinical review queue');
lines.push('');
lines.push('| Group | Items | Pending | Owner-reported | Lapsed | Changed since review |');
lines.push('|---|---|---|---|---|---|');
for (const g of groups) {
  const li = items.filter((i) => i.group === g);
  lines.push(`| ${g} | ${li.length} | ${li.filter((i) => !isApproved(i.status)).length} | ${li.filter((i) => i.record === 'owner-reported').length} | ${li.filter((i) => i.record === 'lapsed').length} | ${li.filter((i) => i.reApprovalNeeded).length} |`);
}
lines.push('');
lines.push('Owner-reported items are part of the pending count: the owner\'s report is not a signed review. Lapsed items changed after their record.');
lines.push('');
lines.push(problems.length ? `### Problems (${problems.length})\n\n${problems.map((p) => `- ${p}`).join('\n')}` : 'No approval is claimed without evidence.');
lines.push('');
lines.push('Passing automated tests is not medical approval. Pending items are published only as educational material marked "pending physician review".');
const report = lines.join('\n');
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
if (process.argv.includes('--json')) fs.writeFileSync(path.join(root, 'test-results', 'release-state.json'), JSON.stringify({ items, problems, human }, null, 1));
process.exit(problems.length ? 1 : 0);
