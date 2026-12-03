// Independent framing anchors for the procedure simulators' stage cameras (tests/surgical-sim.spec.js and
// scripts/camera-shots.mjs). These points come straight from the anatomical reference values (src/cataract-sim/anatomy.js,
// the same EYE the models are built from) — NOT from a camera's own `subject` list — so a camera that frames a badly
// chosen subject still fails: the stage's educational focus must sit in the middle of the free area, readable, and the
// rest of the globe must not push it to an edge.
//
// FOCUS maps every stage camera preset (procedure slug -> preset key) to what that stage is about:
//   globe          whole eye (establishing shot): corneal apex, posterior pole, top and bottom of the globe
//   anterior       anterior segment: corneal apex, limbus top / bottom, lens equator top / bottom, lens back
//   cornea         the cornea, limbus to limbus, apex and its back surface
//   centralCornea  the treated central zone (flap, surface layer, lenticule, graft): full thickness, centre and 4 mm out
//   graftLift      the graft zone and the room 4.5 mm in front where tissue is lifted out / the donor tissue arrives
//   posteriorPole  whole eye (as globe) and the posterior pole itself inside the central 60 % of the free area
//   front          front of the eye seen from in front: limbus all round and the corneal apex
//   injection      the injection: the whole eye (as globe) with the pars-plana entry point in the central 60 %
// A new stage camera must be added here (the spec fails on an unmapped preset).
import { EYE, corneaAntZ, corneaPostZ } from '../src/cataract-sim/anatomy.js';

const cz = EYE.scleraCenterZ, R = EYE.scleraR, L = EYE.corneaRadius;
const apex = [0, 0, EYE.corneaApexZ];
const limbusUp = [0, L, EYE.limbusZ], limbusDown = [0, -L, EYE.limbusZ];
const pole = [0, 0, cz - R], globeUp = [0, R, cz], globeDown = [0, -R, cz];
const lensUp = [0, EYE.lensEqR, EYE.lensEqZ], lensDown = [0, -EYE.lensEqR, EYE.lensEqZ], lensBack = [0, 0, EYE.lensEqZ - EYE.lensPostT];
// pars plana: 3.7 mm behind the limbus on the outer sclera, inferior (the illustrative entry site, geometry.js)
const ppZ = EYE.limbusZ - 3.7, entry = [0, -Math.sqrt(R * R - (ppZ - cz) ** 2), ppZ];

export const ANCHORS = {
  globe: [apex, pole, globeUp, globeDown],
  anterior: [apex, limbusUp, limbusDown, lensUp, lensDown, lensBack],
  cornea: [apex, limbusUp, limbusDown, [0, 0, EYE.corneaPostApexZ]],
  centralCornea: [apex, [0, 4, corneaAntZ(4)], [0, -4, corneaAntZ(4)], [0, 0, EYE.corneaPostApexZ], [0, 4, corneaPostZ(4)], [0, -4, corneaPostZ(4)]],
  // the graft zone and the room in front of it where the removed tissue is lifted out and the donor tissue arrives
  // (4.5 mm in front, corneal-transplant.js)
  graftLift: [apex, [0, 4, corneaAntZ(4)], [0, -4, corneaAntZ(4)], [0, 0, EYE.corneaPostApexZ], [0, 0, EYE.corneaApexZ + 4.5]],
  posteriorPole: [apex, pole, globeUp, globeDown],
  front: [apex, [L, 0, EYE.limbusZ], [-L, 0, EYE.limbusZ], limbusUp, limbusDown],
  injection: [apex, pole, globeUp, globeDown, entry]
};

export const FOCUS = {
  'lens-implants': { section: 'globe', front: 'front', anteriorSection: 'anterior', insert: 'anterior', lens: 'anterior', optics: 'globe', full: 'globe', anterior: 'front' },
  icl: { closeSection: 'anterior', anteriorSection: 'anterior', front: 'front', anterior: 'front', vault: 'anterior', full: 'globe', section: 'globe' },
  'laser-vision-correction': { closeup: 'cornea', lifted: 'cornea', bandage: 'cornea', layers: 'centralCornea', wide: 'centralCornea', anterior: 'front', full: 'globe' },
  'keratoconus-cxl': { closeSection: 'cornea', side: 'cornea', front: 'front', optics: 'globe', oblique: 'front', full: 'globe' },
  'corneal-transplant': { section: 'cornea', sectionLift: 'graftLift', layers: 'centralCornea', front: 'front', oblique: 'front', full: 'globe' },
  'intravitreal-injections': { posterior: 'globe', macula: 'posteriorPole', drops: 'globe', entry: 'injection', full: 'globe' }
};

/** Anchors that must also lie in the central 60 % of the free area (KEY_OFFSET from the middle). */
export const KEY = { posteriorPole: [pole], injection: [entry] };
export const KEY_OFFSET = 0.3;

/** Limits the checks use: the focus centre within 12 % of the free width / height of the middle (the rejected
 * 2026-11-30 framing, which slid the look-at point into the globe, put corneal subjects 14-19 % off), and readable. */
export const LIMITS = { offset: 0.12, fill: 0.33 };

/**
 * Pure check of projected anchors (CSS px) against the free area { l, r, t, b }: every anchor inside, the centre of
 * their bounding box near the middle, and the box filling a readable share. Returns { ok, offX, offY, fill, inside }.
 */
export function judge(pts, free, key = []) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const fw = free.r - free.l, fh = free.b - free.t;
  const bx = [Math.min(...xs), Math.max(...xs)], by = [Math.min(...ys), Math.max(...ys)];
  const offX = Math.abs((bx[0] + bx[1]) / 2 - (free.l + free.r) / 2) / fw;
  const offY = Math.abs((by[0] + by[1]) / 2 - (free.t + free.b) / 2) / fh;
  const fill = Math.max((bx[1] - bx[0]) / fw, (by[1] - by[0]) / fh);
  const inside = pts.every(([x, y, z]) => z < 1 && x >= free.l - 1 && x <= free.r + 1 && y >= free.t - 1 && y <= free.b + 1);
  const keyOk = key.every(([x, y]) => Math.abs(x - (free.l + free.r) / 2) <= KEY_OFFSET * fw && Math.abs(y - (free.t + free.b) / 2) <= KEY_OFFSET * fh);
  return { ok: inside && keyOk && offX <= LIMITS.offset && offY <= LIMITS.offset && fill >= LIMITS.fill, offX, offY, fill, inside, keyOk };
}
