// Procedural instruments for the procedure simulators (surgery-v3, 2026-12). Every instrument is built in code from
// lathe profiles, extrusions and tubes (no downloaded models), at the scale of the eye it works on (millimetres, the
// anatomy of src/cataract-sim/anatomy.js), with the same metal / plastic family as the cataract simulator.
//
// Convention (the cataract simulator's, src/cataract-sim/instruments.js): an instrument's working tip is at its local
// origin and its shaft or body runs along local +Z (away from the eye); local +Y is its "up" side. `aim()` places an
// instrument with its tip at a point and its body pointing along a direction.
//
// Only instruments that a stage's own text already implies are drawn, and every one is generic: no brand, model, size
// chart or operative setting (22_SURGICAL_INSTRUMENT_REGISTRY.md). CATALOGUE holds each one's bilingual name and a
// one-line, patient-friendly purpose for the instrument inspector; both are pending the physician's review.
import * as THREE from 'three';
import { latheGeometry } from '../../cataract-sim/lathe.js';

const HALF_PI = Math.PI / 2;

/** Instrument materials. `clip`: the section plane, for the large devices drawn cut away with the eye. */
export function instrumentMaterials(clip = null) {
  // cut-away devices are seen from inside once the section removes their near half: both faces are drawn
  const c = clip ? { clippingPlanes: clip, side: THREE.DoubleSide } : {};
  const std = (o) => new THREE.MeshStandardMaterial({ ...c, ...o });
  const phys = (o) => new THREE.MeshPhysicalMaterial({ ...c, ...o });
  const basic = (o) => new THREE.MeshBasicMaterial({ ...c, ...o });
  return {
    steel: std({ color: 0xccd1d6, metalness: 1, roughness: 0.16, envMapIntensity: 1.6 }),
    satin: std({ color: 0xa9b0b7, metalness: 1, roughness: 0.4, envMapIntensity: 1.3 }),
    titanium: std({ color: 0xbdb7ac, metalness: 1, roughness: 0.3 }),
    handle: std({ color: 0x5f6f7c, metalness: 0.6, roughness: 0.35 }),
    accent: std({ color: 0x2f6f9e, roughness: 0.4 }),
    white: std({ color: 0xf1efe9, roughness: 0.42 }),
    rubber: std({ color: 0x353a40, roughness: 0.78 }),
    device: std({ side: THREE.DoubleSide, color: 0xe4e1da, roughness: 0.38, metalness: 0.05, ...c }),
    deviceDark: std({ side: THREE.DoubleSide, color: 0x2d3237, roughness: 0.42, metalness: 0.25, ...c }),
    clear: phys({ color: 0xe6f0f5, roughness: 0.18, transparent: true, opacity: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.08, depthWrite: false, side: THREE.DoubleSide }),
    glass: phys({ color: 0xd3ecf7, roughness: 0.04, transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, side: THREE.DoubleSide }),
    hub: phys({ color: 0xdfe8ec, roughness: 0.3, transparent: true, opacity: 0.82, clearcoat: 0.6 }),
    mark: basic({ color: 0x2b3440 }),
    uvGlow: basic({ color: 0x8b6cff }),
    laserGlow: basic({ color: 0x86d6ff }),
    liquid: phys({ color: 0xa9cfe8, roughness: 0.1, transparent: true, opacity: 0.45, depthWrite: false }),
    ribo: phys({ color: 0xf0c000, roughness: 0.12, transparent: true, opacity: 0.78, depthWrite: false }),
    suture: std({ color: 0x1d2633, roughness: 0.5 })
  };
}
export function disposeInstrumentMaterials(M) { for (const m of Object.values(M || {})) if (m && m.dispose) m.dispose(); }

const mesh = (g, m, order) => { const o = new THREE.Mesh(g, m); if (order !== undefined) o.renderOrder = order; return o; };
const lathe = (pts, m, seg = 32, order) => mesh(latheGeometry(pts, { segments: seg }), m, order);
const tube = (pts, r, m, seg = 48, radial = 10) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, radial, false), m);

/** Ribbed grip (closed lathe profile along +Z): the cataract simulator's handle, shared look. */
export function ridged(r0, r1, z0, z1, ridges) {
  const pts = [[0, z0], [r0 * 0.6, z0], [r0, z0 + 0.6]];
  const step = (z1 - z0 - 1.2) / ridges;
  for (let i = 0; i < ridges; i++) {
    const z = z0 + 0.6 + i * step;
    pts.push([r1, z + step * 0.15], [r1, z + step * 0.6], [r0, z + step * 0.8]);
  }
  pts.push([r0, z1 - 0.4], [r0 * 0.7, z1], [0, z1]);
  return pts;
}

const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _h = new THREE.Vector3();
/** Place an instrument: tip at `tip`, body along `dirOut` (pointing away from the eye), `up` a hint for its +Y side. */
export function aim(obj, tip, dirOut, up = [0, 0, 1]) {
  obj.position.set(tip[0], tip[1], tip[2]);
  _z.set(dirOut[0], dirOut[1], dirOut[2]).normalize();
  _h.set(up[0], up[1], up[2]);
  if (Math.abs(_h.dot(_z)) > 0.98) _h.set(0, 1, 0);
  if (Math.abs(_h.dot(_z)) > 0.98) _h.set(1, 0, 0);
  _x.crossVectors(_h, _z).normalize();
  _y.crossVectors(_z, _x).normalize();
  _m.makeBasis(_x, _y, _z);
  obj.quaternion.setFromRotationMatrix(_m);
  return obj;
}
/** A point `d` mm along a unit direction from a base point. */
export const along = (p, dir, d) => [p[0] + dir[0] * d, p[1] + dir[1] * d, p[2] + dir[2] * d];
export const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

const group = (id) => { const g = new THREE.Group(); g.name = id; g.userData.instrument = id; return g; };

// ---------------- Lens injector with cartridge (IOL and ICL) ----------------
/** Folded lens in a cartridge: clear nozzle (~1.9 mm tip), loading chamber with wings, ribbed body, plunger. */
export function lensInjector(M, { load = 0xbcd8ff, id = 'iolInjector' } = {}) {
  const g = group(id);
  const b = 0.72, o = 0.95;
  g.add(lathe([[b, 3.5], [b, 0], [b, 0], [o, 0], [o, 0], [o, 3.5], [1.45, 7], [2.05, 8.6], [2.05, 16.5], [0, 16.5]], M.clear, 40, 12));
  const wings = new THREE.BoxGeometry(8.6, 0.5, 2.6); wings.translate(0, 0, 12.4);
  g.add(mesh(wings, M.clear, 12));
  g.add(lathe([[0, 16.2], [3.25, 16.2], [3.25, 18.6], [0, 18.6]], M.accent, 40));
  g.add(lathe(ridged(2.95, 3.1, 18.6, 60, 8), M.handle, 40));
  const rod = new THREE.CylinderGeometry(0.42, 0.42, 9, 14); rod.rotateX(HALF_PI); rod.translate(0, 0, 64.5);
  g.add(mesh(rod, M.white));
  g.add(lathe([[0, 69], [2.6, 69], [2.8, 69.6], [2.6, 70.3], [0, 70.3]], M.white, 32));
  // the folded lens inside the nozzle (its own material: the implant's colour)
  const rollMat = new THREE.MeshPhysicalMaterial({ color: load, roughness: 0.18, transparent: true, opacity: 0.85, clearcoat: 0.8 });
  const rg = new THREE.CylinderGeometry(0.5, 0.5, 3.2, 18); rg.rotateX(HALF_PI); rg.translate(0, 0, 2.4);
  const roll = mesh(rg, rollMat, 13); roll.name = 'roll';
  g.add(roll);
  return { object: g, roll, own: [rollMat] };
}

// ---------------- Blunt positioning instrument (ICL) ----------------
export function manipulator(M) {
  const g = group('manipulator');
  const paddle = new THREE.SphereGeometry(0.24, 18, 10); paddle.scale(1.15, 0.32, 1.6); paddle.translate(0, 0, 0.3);
  g.add(mesh(paddle, M.steel));
  g.add(tube([[0, 0, 0.5], [0, 0.06, 1.5], [0, 0.3, 3.4], [0, 0.52, 6.5], [0, 0.6, 12.5]], 0.14, M.steel, 40, 8));
  const neck = lathe([[0, 12.2], [0.15, 12.2], [0.2, 14], [0.62, 18], [0.62, 18.6], [0, 18.6]], M.steel, 20);
  neck.position.y = 0.6; g.add(neck);
  const h = lathe(ridged(1.55, 1.7, 18.6, 62, 14), M.satin, 28); h.position.y = 0.6; g.add(h);
  const ring = lathe([[1.6, 30], [1.78, 30], [1.78, 33], [1.6, 33]], M.accent, 28); ring.position.y = 0.6; g.add(ring);
  return { object: g };
}

// ---------------- Femtosecond laser interface (docking cone with a curved contact glass) ----------------
/** Origin: the centre of the contact glass where it meets the corneal apex; +Z: up the cone to the laser. rc: corneal radius. */
export function femtoInterface(M, rc = 7.8) {
  const g = group('femtoInterface');
  const sag = (r) => -(rc - Math.sqrt(rc * rc - r * r));
  const inner = [], outer = [];
  for (let k = 0; k <= 16; k++) { const r = 4.8 * (k / 16); inner.push([r, sag(r) + 0.004]); outer.push([r, sag(r) + 0.62]); }
  g.add(lathe([...inner, [4.8, sag(4.8) + 0.62], ...outer.reverse()], M.glass, 48, 46));
  // ring resting on the periphery of the cornea, then the cone that rises to the laser
  // the disposable part is clear plastic (so the eye stays visible through it), with a dark rim where it docks
  g.add(lathe([[4.75, sag(4.75) - 0.05], [6.0, sag(6.0) - 0.12], [6.5, sag(6.0) + 0.1], [6.5, 1.2], [5.3, 1.5], [4.85, 1.0], [4.75, sag(4.75) - 0.05]], M.clear, 64, 45));
  g.add(lathe([[6.45, sag(6.0) + 0.05], [6.62, sag(6.0) + 0.05], [6.62, sag(6.0) + 0.6], [6.45, sag(6.0) + 0.6]], M.deviceDark, 64));
  g.add(lathe([[5.2, 1.4], [8.6, 12.5], [8.9, 12.5], [5.5, 1.4], [5.2, 1.4]], M.clear, 64, 44));
  g.add(lathe([[8.5, 12.4], [10.2, 12.4], [10.2, 15.5], [8.5, 15.5], [8.5, 12.4]], M.device, 64));
  return { object: g };
}

// ---------------- Laser heads (excimer, UV light) ----------------
function head(M, id, glow, { r = 7.5, h = 13, ap = 2.4 } = {}) {
  const g = group(id);
  g.add(lathe([[0, 0.5], [ap, 0.5], [ap + 0.5, 0.25], [r - 0.8, 0.25], [r, 1.1], [r, h], [0, h]], M.device, 64));
  const lens = new THREE.CircleGeometry(ap, 40); lens.translate(0, 0, 0.45); lens.rotateX(Math.PI);
  g.add(mesh(lens, M.deviceDark));
  const ring = new THREE.TorusGeometry(ap + 0.2, 0.14, 8, 64); ring.translate(0, 0, 0.3);
  g.add(mesh(ring, glow));
  const band = lathe([[r + 0.02, 3.2], [r + 0.12, 3.2], [r + 0.12, 4.0], [r + 0.02, 4.0]], M.deviceDark, 64);
  g.add(band);
  return g;
}
export const excimerHead = (M) => ({ object: head(M, 'excimerHead', M.laserGlow) });
export const uvSource = (M) => ({ object: head(M, 'uvSource', M.uvGlow, { r: 6.5, h: 11, ap: 3.2 }) });

// ---------------- Flap spatula (LASIK) ----------------
export function flapSpatula(M) {
  const g = group('flapSpatula');
  const s = new THREE.Shape();
  s.moveTo(-0.55, 0.6); s.quadraticCurveTo(-0.6, 0, 0, 0); s.quadraticCurveTo(0.6, 0, 0.55, 0.6);
  s.lineTo(0.32, 3.6); s.lineTo(-0.32, 3.6); s.closePath();
  const blade = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2, curveSegments: 10 });
  blade.translate(0, 0, -0.025); blade.rotateX(HALF_PI); blade.computeVertexNormals();
  g.add(mesh(blade, M.steel));
  g.add(tube([[0, 0, 3.4], [0, 0.05, 5], [0, 0.35, 8], [0, 0.6, 12.5]], 0.17, M.steel, 32, 8));
  const neck = lathe([[0, 12.2], [0.18, 12.2], [0.24, 14], [0.62, 18], [0, 18]], M.steel, 20); neck.position.y = 0.6; g.add(neck);
  const h = lathe(ridged(1.5, 1.65, 18, 60, 14), M.satin, 28); h.position.y = 0.6; g.add(h);
  return { object: g };
}

// ---------------- Micro-forceps (SMILE) ----------------
export function microForceps(M) {
  const g = group('microForceps');
  const arms = [];
  for (const sgn of [-1, 1]) {
    const arm = new THREE.Group();
    arm.add(tube([[sgn * 0.05, 0, 0], [sgn * 0.06, 0.12, 0.6], [sgn * 0.1, 0.3, 2.5], [sgn * 0.22, 0.38, 8], [sgn * 0.5, 0.36, 16]], 0.07, M.steel, 56, 8));
    const pad = new THREE.SphereGeometry(0.08, 12, 8); pad.scale(1, 0.55, 1.6); pad.translate(sgn * 0.05, 0, 0.05);
    arm.add(mesh(pad, M.steel));
    arm.userData.sgn = sgn;
    g.add(arm); arms.push(arm);
  }
  const h = lathe(ridged(1.45, 1.6, 16, 60, 14), M.satin, 28); h.position.y = 0.36; g.add(h);
  return {
    object: g,
    /** 0 closed (tips together), 1 open */
    setOpen(k) { for (const a of arms) a.rotation.y = a.userData.sgn * 0.05 * k; }
  };
}

// ---------------- Drop bottle and riboflavin dropper ----------------
export function dropBottle(M) {
  const g = group('dropBottle');
  g.add(lathe([[0, 0], [0.32, 0], [0.42, 0.5], [0.8, 2.2], [1.5, 3.4], [2.3, 4.6], [2.5, 6.6], [4.6, 7.4], [5.0, 8.4], [0, 8.4]], M.white, 40));
  g.add(lathe([[0, 8.4], [5.0, 8.4], [5.4, 9.4], [5.4, 30], [4.8, 31.2], [0, 31.2]], M.white, 48));
  g.add(lathe([[5.42, 13], [5.5, 13], [5.5, 23], [5.42, 23]], M.accent, 48));
  return { object: g };
}
export function riboDropper(M) {
  const g = group('riboDropper');
  g.add(lathe([[0, 0], [0.3, 0], [0.38, 0.4], [0.62, 2.6], [1.4, 4.2], [2.9, 5.6], [3.0, 26], [2.6, 27], [0, 27]], M.clear, 40, 12));
  g.add(lathe([[0, 2.4], [0.4, 2.4], [1.2, 4.2], [2.6, 5.8], [2.65, 18], [0, 18]], M.ribo, 32, 11));
  g.add(lathe([[0, 26.5], [2.2, 26.5], [2.4, 27.2], [2.4, 31], [0, 31]], M.white, 32));
  return { object: g };
}

// ---------------- Trephine (round blade, PK / DALK) ----------------
/** Origin: centre of the cutting edge; +Z up the handle. radius: blade radius (mm). */
export function trephine(M, radius) {
  const g = group('trephine');
  const R = radius;
  g.add(lathe([[R - 0.02, 0], [R + 0.03, 0.3], [R + 0.06, 2.4], [R + 0.22, 2.8], [R - 0.14, 2.8], [R - 0.06, 0.4], [R - 0.02, 0]], M.steel, 96));
  g.add(lathe([[R - 0.14, 2.8], [R + 0.35, 2.8], [R + 0.35, 4.2], [2.6, 7.2], [2.4, 7.2], [R - 0.14, 3.6], [R - 0.14, 2.8]], M.clear, 64, 12));
  g.add(lathe(ridged(2.4, 2.55, 7.2, 34, 9), M.handle, 40));
  return { object: g };
}

// ---------------- Needle holder with a curved needle and suture (PK / DALK) ----------------
export function needleHolder(M) {
  const g = group('needleHolder');
  for (const sgn of [-1, 1]) {
    g.add(tube([[sgn * 0.04, 0, -0.1], [sgn * 0.05, 0.06, 0.8], [sgn * 0.12, 0.2, 3], [sgn * 0.3, 0.3, 8.5], [sgn * 0.7, 0.34, 17]], 0.12, M.steel, 48, 8));
  }
  const h = lathe(ridged(1.7, 1.85, 17, 62, 13), M.satin, 28); h.position.y = 0.34; g.add(h);
  // curved needle (half circle) held at its middle across the jaws, with the suture trailing from its back end
  const needle = new THREE.Group(); needle.name = 'needle';
  const arc = new THREE.TorusGeometry(0.9, 0.045, 6, 32, Math.PI); arc.rotateY(HALF_PI); arc.translate(0, -0.9, 0);
  needle.add(mesh(arc, M.steel));
  needle.add(tube([[0, -1.8, 0], [0, -2.4, 0.5], [0, -2.7, 2], [0.4, -2.2, 4.5], [0.9, -1.4, 7]], 0.03, M.suture, 40, 5));
  needle.rotation.z = 0.25;
  g.add(needle);
  return { object: g, needle };
}

// ---------------- Donor-layer injector (endothelial transplant) ----------------
export function graftInjector(M, graftColor = 0xd7a35a) {
  const g = group('graftInjector');
  g.add(lathe([[0.62, 2.4], [0.62, 0], [0.62, 0], [0.82, 0], [0.82, 0], [0.82, 2.6], [1.5, 5.2], [1.5, 33], [0, 33]], M.glass, 40, 12));
  g.add(lathe([[0, 22], [1.38, 22], [1.38, 24], [0, 24]], M.rubber, 32));
  const rod = new THREE.CylinderGeometry(0.36, 0.36, 18, 12); rod.rotateX(HALF_PI); rod.translate(0, 0, 33);
  g.add(mesh(rod, M.white));
  g.add(lathe([[0, 42], [2.2, 42], [2.4, 42.6], [2.2, 43.2], [0, 43.2]], M.white, 32));
  const scrollMat = new THREE.MeshStandardMaterial({ color: graftColor, roughness: 0.55, side: THREE.DoubleSide });
  const sg = new THREE.CylinderGeometry(0.45, 0.45, 3.2, 24, 1, true, 0, Math.PI * 1.75); sg.rotateX(HALF_PI); sg.translate(0, 0, 2.1);
  const scroll = mesh(sg, scrollMat, 13); scroll.name = 'scroll';
  g.add(scroll);
  return { object: g, scroll, own: [scrollMat] };
}

// ---------------- Syringe with a very fine needle (intravitreal injection) ----------------
/** Needle ~0.3 mm across (30-gauge class), ~12.7 mm long; 1 mL-class barrel. setPlunger(k): 0 full, 1 emptied. */
export function syringe(M) {
  const g = group('syringe');
  g.add(lathe([[0, 0], [0.04, 0.05], [0.155, 0.9], [0.155, 13.4], [0, 13.4]], M.steel, 16));
  g.add(lathe([[0.16, 12.6], [0.55, 12.6], [0.72, 13.8], [0.98, 15], [1.08, 19.4], [1.7, 19.6], [1.7, 20.3], [0, 20.3]], M.hub, 32, 12));
  const barrelPts = [[0.62, 20.3], [0.92, 20.3], [0.92, 22.2], [3.18, 22.7], [3.28, 23.3], [3.28, 52], [3.08, 52], [3.08, 23.5], [0.62, 22.6]];
  g.add(lathe(barrelPts, M.clear, 48, 14));
  for (let k = 0; k <= 10; k++) {
    const t = new THREE.TorusGeometry(3.29, k % 5 ? 0.012 : 0.02, 4, 48, k % 5 ? 0.9 : 1.6); t.rotateZ(-HALF_PI - (k % 5 ? 0.45 : 0.8)); t.translate(0, 0, 25 + k * 2);
    g.add(mesh(t, M.mark, 15));
  }
  const flange = new THREE.BoxGeometry(13, 0.9, 1.4); flange.translate(0, 0, 52.4);
  g.add(mesh(flange, M.white));
  const plunger = new THREE.Group(); plunger.name = 'plunger';
  plunger.add(lathe([[0, 0], [2.6, 0], [3.06, 0.3], [3.06, 0.8], [2.85, 1.05], [3.06, 1.3], [3.06, 1.9], [2.6, 2.2], [0, 2.2]], M.rubber, 32));
  for (const rz of [0, HALF_PI]) { const fin = new THREE.BoxGeometry(4.6, 0.7, 30); fin.translate(0, 0, 17.2); fin.rotateZ(rz); plunger.add(mesh(fin, M.white)); }
  plunger.add(lathe([[0, 32], [3.4, 32], [3.6, 32.7], [3.4, 33.4], [0, 33.4]], M.white, 32));
  g.add(plunger);
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(2.98, 2.98, 1, 32).rotateX(HALF_PI).translate(0, 0, 0.5), M.liquid);
  liquid.renderOrder = 13; g.add(liquid);
  const Z0 = 31, Z1 = 23.5;
  function setPlunger(k) {
    const z = Z0 + (Z1 - Z0) * Math.min(1, Math.max(0, k));
    plunger.position.z = z;
    liquid.position.z = 23.4; liquid.scale.z = Math.max(0.01, z - 23.4);
    liquid.visible = z - 23.4 > 0.05;
  }
  setPlunger(0);
  return { object: g, plunger, setPlunger };
}

// ---------------- Catalogue (instrument inspector) ----------------
// Names and purposes are generic and patient friendly; no settings, sizes or brands. Pending the physician's review
// (26_CLINICAL_REVIEW_PACKAGE.md).
export const CATALOGUE = {
  iolInjector: {
    name: { ar: 'حاقن العدسة مع الخرطوشة', en: 'Lens injector and cartridge' },
    purpose: { ar: 'يحمل العدسة الصناعية مطويةً ويُدخلها عبر الفتحة الصغيرة إلى داخل العين.', en: 'Holds the artificial lens folded and passes it into the eye through the small opening.' },
    build: (M) => lensInjector(M, { load: 0xbcd8ff, id: 'iolInjector' }), cut: false
  },
  iclInjector: {
    name: { ar: 'حاقن العدسة الداخلية مع الخرطوشة', en: 'ICL injector and cartridge' },
    purpose: { ar: 'يحمل العدسة الداخلية مطويةً ويُدخلها عبر الفتحة الصغيرة عند حافة القرنية.', en: 'Holds the implantable lens folded and passes it in through the small opening at the edge of the cornea.' },
    build: (M) => lensInjector(M, { load: 0xb7a3e0, id: 'iclInjector' }), cut: false
  },
  manipulator: {
    name: { ar: 'أداة دقيقة لضبط وضع العدسة', en: 'Lens positioning instrument' },
    purpose: { ar: 'أداة رفيعة ذات طرف أملس تساعد على توجيه العدسة برفق إلى مكانها خلف القزحية.', en: 'A fine instrument with a smooth tip that gently guides the lens into place behind the iris.' },
    build: (M) => manipulator(M), cut: true
  },
  femtoInterface: {
    name: { ar: 'واجهة ليزر الفيمتو ثانية', en: 'Femtosecond laser interface' },
    purpose: { ar: 'توضع على العين فتُبقيها ثابتة ومتمركزة بينما يعمل الليزر داخل القرنية.', en: 'Rests on the eye and keeps it steady and centred while the laser works inside the cornea.' },
    build: (M) => femtoInterface(M), cut: true
  },
  excimerHead: {
    name: { ar: 'رأس ليزر الإكسايمر', en: 'Excimer laser head' },
    purpose: { ar: 'يُطلق الأشعة التي تعيد تشكيل سطح القرنية؛ النقطة المتحركة رمزية وليست مسار المسح الفعلي.', en: 'Delivers the light that reshapes the cornea; the moving spot is symbolic, not the real scanning pattern.' },
    build: (M) => excimerHead(M), cut: true
  },
  flapSpatula: {
    name: { ar: 'ملعقة رفع الشريحة', en: 'Flap spatula' },
    purpose: { ar: 'شفرة ملساء غير حادة ترفع الشريحة ثم تعيدها إلى مكانها.', en: 'A smooth, blunt blade that lifts the flap and then lays it back.' },
    build: (M) => flapSpatula(M), cut: false
  },
  microForceps: {
    name: { ar: 'ملقط دقيق', en: 'Micro-forceps' },
    purpose: { ar: 'ملقط رفيع يمسك الجزء الرقيق من النسيج ويُخرجه عبر الفتحة الصغيرة.', en: 'Fine forceps that hold the thin piece of tissue and draw it out through the small opening.' },
    build: (M) => microForceps(M), cut: false
  },
  dropBottle: {
    name: { ar: 'قطّارة قطرات العين', en: 'Eye-drop bottle' },
    purpose: { ar: 'تضع القطرات المخدرة على سطح العين.', en: 'Places numbing drops on the surface of the eye.' },
    build: (M) => dropBottle(M), cut: false
  },
  riboDropper: {
    name: { ar: 'قطّارة الريبوفلافين', en: 'Riboflavin dropper' },
    purpose: { ar: 'تضع قطرات الريبوفلافين (فيتامين ب2) على القرنية.', en: 'Places riboflavin (vitamin B2) drops on the cornea.' },
    build: (M) => riboDropper(M), cut: false
  },
  uvSource: {
    name: { ar: 'مصدر الأشعة فوق البنفسجية', en: 'Ultraviolet light source' },
    purpose: { ar: 'يُسلّط أشعة فوق بنفسجية مضبوطة على القرنية بعد قطرات الريبوفلافين.', en: 'Shines controlled ultraviolet light on the cornea after the riboflavin drops.' },
    build: (M) => uvSource(M), cut: true
  },
  trephine: {
    name: { ar: 'المِثقب الدائري (التريفين)', en: 'Trephine (round blade)' },
    purpose: { ar: 'شفرة دائرية تحدد وتقطع جزءاً دائرياً من القرنية. المقاس المعروض توضيحي.', en: 'A round blade that marks and cuts a circular piece of cornea. The size shown is illustrative.' },
    build: (M) => trephine(M, 3.75), cut: true
  },
  needleHolder: {
    name: { ar: 'ماسك الإبرة مع إبرة الخياطة', en: 'Needle holder and curved needle' },
    purpose: { ar: 'يمسك الإبرة المنحنية الدقيقة التي تُوضع بها الغرز.', en: 'Holds the fine curved needle used to place the stitches.' },
    build: (M) => needleHolder(M), cut: false
  },
  graftInjector: {
    name: { ar: 'حاقن طبقة المتبرع', en: 'Donor-layer injector' },
    purpose: { ar: 'يُدخل الطبقة الداخلية الرقيقة من المتبرع ملفوفةً عبر فتحة صغيرة إلى داخل العين.', en: 'Carries the thin donor inner layer, rolled up, into the eye through a small opening.' },
    build: (M) => graftInjector(M), cut: false
  },
  syringe: {
    name: { ar: 'حقنة بإبرة دقيقة جداً', en: 'Syringe with a very fine needle' },
    purpose: { ar: 'تُوصل الدواء إلى الجسم الزجاجي عبر بياض العين.', en: 'Delivers the medicine into the vitreous through the white of the eye.' },
    build: (M) => syringe(M), cut: false
  }
};

/** Build a catalogue instrument with the right material set (cut-away devices use the clipped set). */
export function buildInstrument(id, mats) {
  const e = CATALOGUE[id];
  if (!e) throw new Error(`unknown instrument ${id}`);
  const r = e.build(e.cut ? mats.instCut : mats.inst);
  r.object.userData.instrument = id;
  r.object.visible = false;
  return r;
}
