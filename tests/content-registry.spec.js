// Protected doctor content: every fact the registry marks `public` must stay in
// doctor-data.js and on the rendered page (AR + EN); every `internal` fact must
// never reach the built output. Guards against silent deletion or rewording.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { DOCTOR, PROCEDURES } from '../doctor-data.js';
import { timelineItems } from '../clinical-profile.js';

const registry = JSON.parse(fs.readFileSync(path.resolve('content/internal-registry.json'), 'utf8'));
const byId = id => registry.facts.find(f => f.id === id);
const stat = DOCTOR.credibility.statistics.find(s => s.id === 'surgeries-25000');
const role = id => DOCTOR.professional.roles.find(r => r.id === id);
const qual = id => DOCTOR.professional.qualifications.find(q => q.id === id);

/** What each public registry fact must look like, in both languages, on the page. */
const RENDERED = {
  'experience-since-1998': { ar: ['1998'], en: ['1998'] },
  'surgeries-25000': { ar: [stat.value, stat.label.ar], en: [stat.value, stat.label.en] },
  'role-chief-of-staff': { ar: [role('magrabi-chief').shortAr], en: [role('magrabi-chief').shortEn] },
  'role-sscc-first-president': { ar: [role('sscc-president').shortAr], en: [role('sscc-president').shortEn] },
  'role-taibah-chair': { ar: ['جامعة طيبة'], en: ['Taibah'] },
  'role-sos-rep': { ar: [role('sos-rep').ar], en: [role('sos-rep').en] },
  'role-redsea-cofounder': { ar: [role('redsea').ar], en: [role('redsea').en] },
  'qual-frcs': { ar: ['FRCS'], en: ['FRCS'] },
  'qual-saudi-board': { ar: [qual('saudi-board').ar], en: [qual('saudi-board').en] },
  'qual-ico-2002': { ar: ['ICO'], en: ['ICO'] },
  'qual-ksu-fellowship-2004': { ar: [qual('ksu-fellowship-2004').ar], en: [qual('ksu-fellowship-2004').en] },
  'qual-kkesh-fellowship-2005': { ar: [qual('kkesh-fellowship-2005').ar], en: [qual('kkesh-fellowship-2005').en] },
  'rank-associate-professor': { ar: [DOCTOR.professional.academicRank.ar], en: [DOCTOR.professional.academicRank.en] },
  'contact-clinic-direct': { ar: [DOCTOR.contact.clinicDirect.display], en: [DOCTOR.contact.clinicDirect.display] },
  'contact-magrabi-callcenter': { ar: [DOCTOR.contact.callCenter.display], en: [DOCTOR.contact.callCenter.display] },
  'clinic-hours': { ar: [DOCTOR.clinic.workingHours.ar], en: [DOCTOR.clinic.workingHours.en] },
  // Procedure scope (clinical visual reconstruction): every procedure is named on the homepage gallery.
  ...Object.fromEntries(PROCEDURES.map(p => [`procedure-${p.slug}`, { ar: [p.name.ar], en: [p.name.en] }]))
};

test.describe('Protected doctor content registry', () => {
  test('every public registry fact has a rendering contract and correct data', () => {
    const pub = registry.facts.filter(f => f.display === 'public').map(f => f.id).sort();
    expect(pub).toEqual(Object.keys(RENDERED).sort());
    expect(DOCTOR.professional.experienceSince).toBe(byId('experience-since-1998').expect);
    expect(stat.value).toBe(byId('surgeries-25000').expect);
    expect(byId('cases-15000').display).toBe('internal'); // superseded: one count only on the site
    expect(DOCTOR.contact.clinicDirect.tel).toBe(byId('contact-clinic-direct').expect);
    for (const f of registry.facts.filter(f => f.source === 'doctor' && f.status !== 'superseded')) expect(f.status, f.id).toBe('confirmed');
  });

  test('procedure scope: registry and doctor-data agree on the 7 procedures and their provenance', () => {
    const slugs = ['cataract-surgery', 'lens-implants', 'laser-vision-correction', 'icl', 'keratoconus-cxl', 'corneal-transplant', 'intravitreal-injections'];
    expect(PROCEDURES.map(p => p.slug)).toEqual(slugs);
    for (const p of PROCEDURES) {
      const f = byId(`procedure-${p.slug}`);
      expect(f, p.slug).toBeTruthy();
      expect(f.source).toBe(p.source);
      expect(f.status).toBe(p.status);
      expect(f.ar).toBe(p.name.ar);
      expect(f.en).toBe(p.name.en);
      expect(f.history.length).toBeGreaterThan(0);
    }
    // Magrabi-published scope vs owner-confirmed scope (2026-11-01)
    expect(PROCEDURES.filter(p => p.source === 'magrabi').map(p => p.slug)).toEqual(['cataract-surgery', 'lens-implants', 'laser-vision-correction', 'keratoconus-cxl']);
    for (const p of PROCEDURES.filter(p => p.source === 'owner')) { expect(p.status).toBe('confirmed'); expect(p.confirmedOn).toBe('2026-11-01'); }
  });

  // The page is written by Node and drawn again by the visitor's browser: with a rule that says "x first" both ways round,
  // Firefox put equal years in another order than the page it was given (2026-12-27).
  test('the timeline order is one clear rule, so every browser gives the same order', () => {
    const sort = Array.prototype.sort;
    let rule = null;
    Array.prototype.sort = function (f) { rule = f; return sort.call(this, f); };
    let items;
    try { items = timelineItems(); } finally { Array.prototype.sort = sort; }
    expect(items.length).toBeGreaterThan(5);
    expect(items.some((x, i) => i && x.from === items[i - 1].from), 'some years are equal').toBe(true);
    for (const x of items) for (const y of items) expect(Math.sign(rule(x, y)) + Math.sign(rule(y, x)), `${x.id} and ${y.id}`).toBe(0);
    const ordered = items.map((x) => x.id);
    expect(items.slice().sort(rule).map((x) => x.id)).toEqual(ordered);
  });

  test('25,000+ is labelled as surgical operations over his career, owner-supplied', () => {
    expect(stat.source).toBe('owner-2026-11-23');
    expect(stat.label.ar).toMatch(/عملية جراحية/);
    expect(stat.label.en).toMatch(/surgical operations/i);
    expect(`${stat.label.ar} ${stat.label.en}`).not.toMatch(/success|نجاح|patients|مريض|عملية ناجحة/i);
  });

  for (const lang of ['ar', 'en']) {
    test(`all public facts are rendered on the page — ${lang}`, async ({ page }) => {
      await page.addInitScript(l => { try { localStorage.setItem('lang', l); } catch (e) { /* ignore */ } }, lang);
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
      for (const [id, want] of Object.entries(RENDERED)) {
        for (const s of want[lang]) expect(text, `${id} (${lang}) missing: ${s}`).toContain(s.replace(/\s+/g, ' '));
      }
      // direct line offered for calls and WhatsApp
      await expect(page.locator(`a[href="tel:${DOCTOR.contact.clinicDirect.tel}"]`).first()).toBeAttached();
      await expect(page.locator(`a[href*="wa.me/${DOCTOR.contact.whatsapp.number}"]`).first()).toBeAttached();
    });
  }

  test('internal-only facts never reach the built output', () => {
    const internal = registry.facts.filter(f => f.display === 'internal' && f.forbiddenPattern);
    expect(internal.length).toBeGreaterThan(0);
    const files = [];
    (function walk(d) {
      for (const f of fs.readdirSync(d)) {
        const p = path.join(d, f);
        if (fs.statSync(p).isDirectory()) walk(p);
        else if (/\.(html|js|txt|xml|css|json)$/.test(f)) files.push(p);
      }
    })(path.resolve('dist'));
    for (const fact of internal) {
      const re = new RegExp(fact.forbiddenPattern, 'i');
      for (const f of files) expect(fs.readFileSync(f, 'utf8'), `${fact.id} in ${f}`).not.toMatch(re);
    }
    for (const f of files) expect(fs.readFileSync(f, 'utf8'), f).not.toContain('internal-registry');
  });
});
