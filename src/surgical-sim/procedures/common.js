// Helpers shared by the procedure definitions: assembling a standard eye from the anatomical library, standard camera
// presets, stage helpers and the review-safe wording used in every simulator.
import { EYE, corneaAntZ, lensAntZ, POSTERIOR } from '../anatomy/geometry.js';

export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
/** Local progress of a sub-interval [a, b] of a stage, eased. */
export const span = (p, a, b) => ease(clamp01((p - a) / (b - a)));
export const mix = (a, b, t) => a + (b - a) * t;

/** Stage factory: { id, title:{ar,en}, text:{ar,en}, duration, camera, section? } */
export const stage = (id, duration, camera, title, text, extra = {}) => ({ id, duration, camera, title, text, ...extra });

// ---------------- Stage cameras (registry) ----------------
// Re-authored 2026-11-30 (owner feedback: the close-ups hid the anatomy around the subject; the cataract simulator is
// the benchmark). Every stage camera is a `shot`:
//   dir      viewing direction (camera position relative to the target; only the direction is used)
//   subject  points (mm, model coordinates) on the anatomy, implant or instrument the stage is about. The orbit camera
//            fits them exactly into the free part of the canvas (controls excluded) for its aspect and field of view
//            (core/orbit.js fitSubject), with `pad` of each half extent kept clear, so the same shot gives the same
//            composition on a desktop, an upright phone and a phone on its side.
//   target   look-at point (default: the middle of the subject's bounding box, on the section plane x = 0). The
//            target projects to the middle of the free area, so the subject is always CENTRED in it.
//   kind     'establishing' (default: the whole eye in section, centred with margins, as the cataract simulator's
//            first and last stages) or 'detail' (the anterior segment or the cornea centred, the rest of the globe
//            running off the far side of the frame, as the cataract simulator's close stages)
//   zoom     [min, max] zoom range relative to the fitted distance (default ZOOM in core/orbit.js)
// Subjects are built from the anatomical reference values in anatomy/geometry.js (never moved or rescaled for framing).
// Side / section shots (2026-12-03 framing pass, owner + orchestrator review of the contact sheets): a subject is the
// educational focus of the stage, and it is centred. The earlier "composition" that slid the look-at point into the
// globe (to fill the frame with the eye behind a corneal subject) pinned the cornea against the left edge and filled
// the frame with the inside of the globe; it is gone. Orientation is the cataract simulator's: camera on the cut side
// (+x), a little above and in front, so the cornea is on the left, superior is up and the cut exposes the interior.
// Per procedure / variant / stage list: docs/implementation/phase-2-final-closure/34_PER_STAGE_CAMERA_ACCEPTANCE_MATRIX.md.

export const ringPts = (r, z, n = 16, half = false) => Array.from({ length: n }, (_, k) => {
  const a = (k / n) * Math.PI * 2, x = r * Math.cos(a);
  return [half ? Math.min(0, x) : x, r * Math.sin(a), z];
});
/** Section shots: the cut removes x > 0, so a point there is represented by its place on the cut face. */
export const halfOf = (pts) => pts.map(([x, y, z]) => [Math.min(0, x), y, z]);
const sphere = (c, R, n = 60) => Array.from({ length: n }, (_, k) => {
  const y = 1 - (2 * (k + 0.5)) / n, rr = Math.sqrt(1 - y * y), a = k * 2.399963;
  return [c[0] + R * rr * Math.cos(a), c[1] + R * y, c[2] + R * rr * Math.sin(a)];
});
const LIMBUS_Z = EYE.limbusZ, APEX_Z = EYE.corneaApexZ, LENS_BACK_Z = EYE.lensEqZ - EYE.lensPostT;

/** Reusable subjects (point sets). Sizes are the model's anatomy; the extra millimetres are the orienting surroundings. */
export const SUBJECT = {
  /** Whole globe: sclera sphere and the corneal apex. */
  globe: [...sphere([0, 0, EYE.scleraCenterZ], EYE.scleraR), [0, 0, APEX_Z + 0.1]],
  /** Anterior segment: cornea (apex to limbus), iris, ciliary body, the whole crystalline lens and a band of sclera. */
  anteriorSegment: [[0, 0, APEX_Z + 0.15], ...ringPts(6.6, LIMBUS_Z, 16), ...ringPts(7.0, -2.2, 16), [0, 0, LENS_BACK_Z - 0.3]],
  /** Front of the eye seen from in front: the limbus with a ring of sclera around it (cataract simulator stage 2). */
  frontOfEye: [...ringPts(8.4, LIMBUS_Z - 0.6, 24), [0, 0, APEX_Z]],
  /** Cornea with its limbus and the iris plane behind it. */
  cornea: [[0, 0, APEX_Z + 0.15], ...ringPts(6.1, LIMBUS_Z, 16), ...ringPts(5.5, -0.4, 12)],
  /**
   * Treated corneal zone (detail): 4.7 mm from the centre on every side, front surface to back, and the apex. Covers a
   * LASIK flap (4.3), the PRK surface zone (4.0), the SMILE lenticule and opening (< 3.8) and a graft (3.75).
   */
  cornealZone: [[0, 0, APEX_Z + 0.15], ...ringPts(4.7, corneaAntZ(4.7) + 0.1, 16), ...ringPts(4.7, corneaAntZ(4.7) - 0.75, 16)],
  /** Back of the eye: vitreous cavity, retina and macula, from the lens back to the posterior pole. */
  posterior: [...sphere([0, 0, EYE.scleraCenterZ], EYE.scleraR).filter((p) => p[2] < EYE.lensEqZ), ...ringPts(EYE.scleraR * 0.97, EYE.lensEqZ - 1, 16)],
  /** Posterior half of the globe: the retina from the equator to the posterior pole, with the macula in the middle. */
  posteriorHalf: [...sphere([0, 0, EYE.scleraCenterZ], EYE.scleraR, 120).filter((p) => p[2] <= EYE.scleraCenterZ), ...ringPts(EYE.scleraR, EYE.scleraCenterZ, 24), [0, 0, POSTERIOR.poleZ - EYE.scleraT]]
};
export const bboxCentre = (pts) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  return lo.map((v, k) => (v + hi[k]) / 2);
};
/** Build a stage camera preset from a direction and a subject (see above). */
/**
 * Safe margins (share of each free half extent kept clear around the subject): establishing shots 8 %, detail shots
 * 12 %, 18 % for the treated corneal zone (thin-layer stages: closer than the dome, with some white of the eye left
 * around it), and 25 % for a whole corneal dome seen in section — the cornea then fills about 70 % of the frame height with
 * the white of the eye around it, the scale of the cataract simulator's close stages (limbus ~60 % of the height),
 * instead of a dome from edge to edge with the inside of the globe filling the rest.
 */
export const PAD = { establishing: 0.08, detail: 0.12, zone: 0.18, dome: 0.25 };
export function shot({ dir, subject, target, kind = 'establishing', pad = kind === 'detail' ? PAD.detail : PAD.establishing, zoom, label, why }) {
  // default look-at point: the middle of the subject, on the plane of the cross-section (x = 0)
  const t = target || [0, ...bboxCentre(subject).slice(1)];
  const len = Math.hypot(...dir);
  const pos = dir.map((v, k) => t[k] + (v / len) * 40);
  return { pos, target: t, subject, pad, kind, ...(zoom ? { zoom } : {}), ...(label ? { label } : {}), ...(why ? { why } : {}) };
}

// Standard directions: side section (the cataract simulator's establishing view: camera on the cut side, in front and
// above — cataract stage 1 is azimuth 1.0 rad, polar 1.32 rad), the detail view of the anterior segment / cornea in
// section, front, and a three-quarter view. The detail view looks from further in front (about 50 degrees off the
// axis, on the cut side): the white of the eye on the far half frames the cornea and iris, the cut face still shows
// the profile (layers, cone, implant, chamber), and the inside of the globe recedes behind them instead of filling the
// frame as a red disc (it did when the cut face was seen square on: 2026-12-03 review of the contact sheets).
export const DIR = {
  sectionOblique: [0.82, 0.26, 0.5],
  detail: [0.64, 0.2, 0.74],
  section: [0.95, 0.12, 0.22],
  front: [0.0004, 0.03, 1],
  threeQuarter: [0.42, 0.3, 0.86]
};

export const CAMERAS = {
  full: shot({ dir: [0.5, 0.3, 0.81], subject: SUBJECT.globe, label: { ar: 'العين كاملة', en: 'Whole eye' } }),
  anterior: shot({ dir: DIR.threeQuarter, subject: SUBJECT.frontOfEye, label: { ar: 'مقدمة العين', en: 'Front of the eye' } }),
  section: shot({ dir: DIR.sectionOblique, subject: halfOf(SUBJECT.globe), label: { ar: 'مقطع جانبي', en: 'Side section' } }),
  anteriorSection: shot({ dir: DIR.detail, kind: 'detail', subject: halfOf(SUBJECT.anteriorSegment), label: { ar: 'مقطع لمقدمة العين', en: 'Front section' } }),
  cornea: shot({ dir: DIR.threeQuarter, subject: SUBJECT.cornea, label: { ar: 'القرنية عن قرب', en: 'Cornea close-up' } }),
  posterior: shot({ dir: DIR.sectionOblique, subject: halfOf(SUBJECT.posterior), label: { ar: 'خلف العين', en: 'Back of the eye' } }),
  front: shot({ dir: DIR.front, subject: SUBJECT.frontOfEye, label: { ar: 'من الأمام', en: 'Front view' } })
};

/** Anatomical label anchors (mm). */
export const ANCHOR = {
  cornea: [0, 4.2, corneaAntZ(4.2) + 0.15],
  iris: [0, -4.6, 0.25],
  lens: [0, 2.4, lensAntZ(2.4) - 0.6],
  capsule: [0, -EYE.lensEqR, EYE.lensEqZ],
  sclera: [0, 11.2, EYE.scleraCenterZ + 2.5],
  retina: [0, -7.4, EYE.scleraCenterZ - 8.3],
  macula: [0, 0, POSTERIOR.poleZ + 0.5],
  vitreous: [0, 3.2, EYE.scleraCenterZ - 2],
  chamber: [0, 1.2, (EYE.corneaPostApexZ + EYE.lensAntApexZ) / 2 + 0.3]
};

/**
 * Standard eye from the shared library. parts: sclera, cornea, iris, lens, capsule, ciliary, posterior (each optional).
 * Returns { root, parts, cornea, iris, lens, capsule, ciliary, posterior }.
 */
export function standardEye({ THREE, lib, mats }, want = {}) {
  const root = new THREE.Group();
  const parts = {};
  const out = { root, parts };
  if (want.sclera !== false) { out.sclera = lib.buildSclera(mats); parts.sclera = out.sclera.object; root.add(out.sclera.object); }
  if (want.posterior) { out.posterior = lib.buildPosterior(mats); parts.posterior = out.posterior.object; parts.retina = out.posterior.retina.object; parts.vitreous = out.posterior.vitreous.object; parts.macula = out.posterior.macula; root.add(out.posterior.object); }
  if (want.ciliary !== false) { out.ciliary = lib.buildCiliary(mats); parts.ciliary = out.ciliary.object; root.add(out.ciliary.object); }
  if (want.lens !== false) { out.lens = lib.buildLens(mats); parts.lens = out.lens.object; root.add(out.lens.object); }
  if (want.capsule) { out.capsule = lib.buildCapsule(mats, 0); parts.capsule = out.capsule.object; root.add(out.capsule.object); }
  if (want.iris !== false) { out.iris = lib.buildIris(mats, EYE.pupilNormal, undefined); parts.iris = out.iris.object; root.add(out.iris.object); }
  if (want.cornea !== false) { out.cornea = lib.buildCornea(mats, want.corneaState, want.corneaExtra || {}); parts.cornea = out.cornea.object; root.add(out.cornea.object); }
  return out;
}

// ---------------- Instruments (surgery-v3) ----------------
/**
 * Instruments of one model: add(id) builds a catalogue instrument (anatomy/instruments.js), adds it to the scene hidden
 * and records it, so the engine can report which ones are on screen and the inspector can list them.
 */
export function toolkit(lib, mats, root) {
  const map = {}, own = [];
  return {
    map,
    add(id) { const t = lib.buildInstrument(id, mats); root.add(t.object); map[id] = t; if (t.own) own.push(...t.own); return t; },
    hideAll() { for (const t of Object.values(map)) t.object.visible = false; },
    dispose() { for (const m of own) m.dispose(); }
  };
}
/**
 * Distance (mm) an instrument is drawn back along its own axis at local progress p: it arrives over [a0, a1] and
 * leaves over [b0, b1], starting and ending `far` mm out (outside the frame), so it never appears or vanishes in view.
 */
export const travel = (p, a0, a1, b0, b1, far = 40) => far * (1 - span(p, a0, a1)) + far * span(p, b0, b1);

export const NOTE = {
  ar: 'نموذج تعليمي توضيحي مبسّط، وليس تخطيطاً لعمليتك. المراحل مأخوذة من صفحة الإجراء على هذا الموقع؛ النموذج الجديد بانتظار المراجعة الطبية من د. معن البري.',
  en: 'A simplified educational model, not a plan of your operation. The stages follow this procedure’s page on this site; the new model is awaiting medical review by Dr. Maan Al Barry.'
};

export const COMMON_SIMPLIFICATIONS = [
  { ar: 'المقاسات قيم مرجعية نموذجية لعين بالغة، وليست قياسات أي مريض.', en: 'Dimensions are typical adult reference values, not anyone’s measurements.' },
  { ar: 'بعض الطبقات الرقيقة مكبّرة لتظهر بوضوح، ويُشار إلى ذلك في الوصف.', en: 'Some very thin layers are drawn thicker so they can be seen.' },
  { ar: 'الأدوات المرسومة عامة ومبسطة، وتظهر فقط حيث يذكرها نص المرحلة؛ لا تُعرض الإعدادات الجراحية، وتختلف الأدوات الفعلية بحسب الجرّاح والحالة.', en: 'The instruments drawn are generic and simplified, and appear only where the stage text implies them; no settings are shown, and the actual instruments differ between surgeons and cases.' }
];
