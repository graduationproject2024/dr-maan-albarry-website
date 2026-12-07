// Vision simulator — ambient scene motion (Lens Lab V3, 2026-12-07). Pure functions of ONE scene clock `t` (seconds):
// no three.js, no DOM, no Math.random, no Date. Every pose in the picture is a function of `t` alone, so
//  - the two halves of a lens comparison show the same moment (they are drawn from the same source layers, posed once);
//  - the same `t` always gives the same picture (tests freeze the clock at a chosen time);
//  - pausing simply stops `t`.
// Motion lives inside the depth layers and never moves a layer, a reading target (phone, laptop lid, road sign) or the
// camera: what each layer's blur means (optics/model.js) is unchanged. See docs/implementation/
// premium-medical-experience-v3/18_LENS_LAB_OPTICAL_INTEGRITY.md.
import { seeded } from './pixels.js';

/** Motion frame rate (frames of scene time per second). Lighter on phones; the optics never depend on it. */
export const MOTION_FPS = { full: 30, lite: 20 };
/** Longest step of the clock between two drawn frames (a slow frame or a return from another tab never jumps). */
export const MAX_STEP_S = 0.1;

// ---------- traffic ----------
/**
 * The street meets a side street beyond the pedestrian crossing (JUNCTION, z metres; street.js leaves the gap in both
 * rows of buildings). The viewer's terrace is at the closed end of the street, so traffic never comes near the viewer:
 * cars come in from the side street on the right, turn into the street and drive away; oncoming cars turn off into the
 * side street on the left. Both ends of every route are out of sight (behind a corner building, or far in the haze).
 */
export const JUNCTION = Object.freeze({ near: -31.5, far: -40, laneZ: -37.5, turnR: 3.5 });
/** One-way lanes (x, metres; road centre 0.6) and their speed (m/s): one speed per lane, so cars never run into each other. */
export const LANES = Object.freeze([
  Object.freeze({ dir: -1, x: 2.12, speed: 9.0 }), // drives away; ≈ 32 km/h, an ordinary town street
  Object.freeze({ dir: 1, x: -0.92, speed: 10.0 }), // comes towards the viewer, turns off; ≈ 36 km/h
]);
const FAR_Z = -276, SIDE_X = 16;

/** A route: straight, quarter turn, straight. Returns { length, at(s) → { x, z, fx, fz } } (f = unit heading). */
function route(lane) {
  const R = JUNCTION.turnR, zs = JUNCTION.laneZ, arc = (Math.PI / 2) * R;
  if (lane.dir < 0) { // from the right side street (heading −x), right turn, then away along the street (heading −z)
    const a = SIDE_X - (lane.x + R), c = (zs - R) - FAR_Z;
    return {
      length: a + arc + c,
      at(s) {
        if (s < a) return { x: SIDE_X - s, z: zs, fx: -1, fz: 0 };
        if (s < a + arc) { const u = (s - a) / R; return { x: lane.x + R - R * Math.sin(u), z: zs - R + R * Math.cos(u), fx: -Math.cos(u), fz: -Math.sin(u) }; }
        return { x: lane.x, z: zs - R - (s - a - arc), fx: 0, fz: -1 };
      },
    };
  }
  // oncoming: along the street towards the viewer (heading +z), right turn into the left side street (heading −x)
  const a = (zs - R) - FAR_Z, c = (lane.x - R) + SIDE_X;
  return {
    length: a + arc + c,
    at(s) {
      if (s < a) return { x: lane.x, z: FAR_Z + s, fx: 0, fz: 1 };
      if (s < a + arc) { const u = (s - a) / R; return { x: lane.x - R + R * Math.cos(u), z: zs - R + R * Math.sin(u), fx: -Math.sin(u), fz: Math.cos(u) }; }
      return { x: lane.x - R - (s - a - arc), z: zs, fx: -1, fz: 0 };
    },
  };
}
const ROUTES = LANES.map(route);

/**
 * Moving cars: lane, distance along the lane's route at t = 0 (as a fraction of the route), body (0 sedan, 1 hatchback,
 * 2 SUV) and paint (scenes.js palette). Evenly spread, so the street always has some traffic in both directions.
 */
export const MOVING_CARS = Object.freeze([
  { lane: 0, at0: 0.09, body: 0, paint: 0 },
  { lane: 0, at0: 0.34, body: 2, paint: 2 },
  { lane: 0, at0: 0.6, body: 0, paint: 5 },
  { lane: 0, at0: 0.83, body: 1, paint: 6 },
  { lane: 1, at0: 0.93, body: 1, paint: 1 },
  { lane: 1, at0: 0.7, body: 0, paint: 3 },
  { lane: 1, at0: 0.45, body: 2, paint: 7 },
  { lane: 1, at0: 0.2, body: 0, paint: 4 },
].map(Object.freeze));

const wrap = (v, lo, hi) => { const L = hi - lo; return lo + ((((v - lo) % L) + L) % L); };

/**
 * Where car `i` is at time t: position (x, z), heading (fx, fz) and yaw (radians about +y that turns the car model,
 * built facing +x, to its heading), and whether it belongs to the oncoming lane (its head lamps face the viewer).
 */
export function carAt(i, t) {
  const c = MOVING_CARS[i], lane = LANES[c.lane], r = ROUTES[c.lane];
  const p = r.at(wrap(c.at0 * r.length + lane.speed * t, 0, r.length));
  return { x: p.x, z: p.z, fx: p.fx, fz: p.fz, yaw: Math.atan2(-p.fz, p.fx), oncoming: lane.dir > 0 };
}

// ---------- people ----------
/**
 * Pavement lanes (x, metres; facades at −9.2 and 9.6, kerbs at −4.4 and 5.6). Walkers keep to the right-hand side of
 * the pavement for their direction and every lane has one walking speed, so nobody walks through anybody else; people
 * standing still are close to the shopfronts.
 */
const WALK = {
  left: { away: -6.7, toward: -7.6, stand: -8.5 },
  right: { away: 8.0, toward: 7.0, stand: 8.9 },
};
const LANE_SPEED = { away: 1.3, toward: 1.42 }; // m/s, ordinary walking
/** People loop over this stretch of pavement (z, metres): from outside the field of view to deep in the haze. */
export const WALK_LOOP = Object.freeze({ near: -8, far: -150 });

/**
 * The people on the pavements (seeded, fixed): stature (m), clothing, lane and walking rhythm. Statures span ordinary
 * adult heights (about 1.55–1.88 m); street.js builds every figure from standard figure-drawing proportions of the
 * stature (head about 1/7.5 of it), not from measurements of anyone.
 */
export const PEOPLE = Object.freeze((() => {
  const r = seeded(7031);
  const list = [];
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 'right' : 'left';
    const u = r();
    const kind = u < 0.27 ? 'stand' : u < 0.64 ? 'away' : 'toward';
    const x = WALK[side][kind] + (r() - 0.5) * 0.24;
    let z0 = WALK_LOOP.near - 4 - i * 6.1 - r() * 4;
    if (kind === 'stand' && z0 < JUNCTION.near + 1 && z0 > JUNCTION.far - 1) z0 -= 10; // nobody stands in the side street
    list.push(Object.freeze({
      x, z0, kind,
      speed: kind === 'stand' ? 0 : LANE_SPEED[kind],
      dir: kind === 'toward' ? 1 : -1,
      heading: kind === 'stand' ? r() * Math.PI * 2 : kind === 'toward' ? Math.PI : 0,
      height: 1.55 + r() * 0.33,
      robe: r() < 0.4, // a long robe (thobe or abaya), or trousers and a shirt
      cadence: 1.7 + r() * 0.3, // steps per second
      phase: r(), cloth: Math.floor(r() * 256), skin: Math.floor(r() * 3), hair: Math.floor(r() * 3),
    }));
  }
  return list;
})());

/**
 * Pose of person `i` at time t: position, heading (radians about +y; 0 faces −z, away from the viewer), stride phase
 * (0…1 for two steps) and swing (1 walking, 0 standing). People standing still shift their weight a little (sway, m).
 */
export function personAt(i, t) {
  const p = PEOPLE[i];
  if (!p.speed) return { x: p.x, z: p.z0, heading: p.heading, phase: 0, swing: 0, sway: 0.02 * Math.sin(2 * Math.PI * (t / 6.5 + p.phase)) };
  const z = wrap(p.z0 + p.dir * p.speed * t, WALK_LOOP.far, WALK_LOOP.near);
  const phase = ((((t * p.cadence) / 2 + p.phase) % 1) + 1) % 1;
  return { x: p.x, z, heading: p.heading, phase, swing: 1, sway: 0 };
}

// ---------- trees ----------
/** Palm-frond sway angle (radians) for palm `k`, frond `j` at time t: a slow gust plus a little flutter (a few degrees). */
export function swayAt(k, j, t) {
  const a = 2 * Math.PI * (t / 4.6 + k * 0.137);
  const b = 2 * Math.PI * (t / 1.9 + j * 0.311 + k * 0.05);
  return 0.034 * Math.sin(a) + 0.012 * Math.sin(b);
}

// ---------- screens ----------
/** Phone conversation cycle (seconds): the contact types, a new message arrives, stays, then the cycle starts again. */
export const CHAT = Object.freeze({ cycle: 24, typingFrom: 5, arrives: 8.5, clearsAt: 22.5, dotStep: 0.4 });
/**
 * What the bottom of the phone's conversation shows at time t: 0 nothing new, 1…3 the "typing" bubble with one of three
 * dot phases, 4 the new message. Discrete: the phone layer is drawn again only when this number changes.
 */
export function chatState(t) {
  const c = ((t % CHAT.cycle) + CHAT.cycle) % CHAT.cycle;
  if (c >= CHAT.typingFrom && c < CHAT.arrives) return 1 + (Math.floor((c - CHAT.typingFrom) / CHAT.dotStep) % 3);
  if (c >= CHAT.arrives && c < CHAT.clearsAt) return 4;
  return 0;
}
