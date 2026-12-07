// Vision simulator — distance layer (6 m and beyond): a city street seen from a café terrace.
// Physically based materials lit by the sun (soft shadow maps) and by the sky's environment map; aerial-perspective
// fog; mixed-use buildings with window frames, sills, air-conditioning units and balconies; shopfronts with lettered
// fascias and awnings; date palms, street lamps, parked and moving cars, a signal-controlled crossing, an overhead
// direction sign (the far reading target) and a hazy skyline. Night: lit windows and shops, lamp light on the
// pavement, car lamps. Every point light that can show a halo is returned to the pipeline (pipeline.js draws the halos
// and glare from the optics model; nothing here exaggerates them).
//
// Structure: layoutStreet() places everything once (seeded, independent of lighting and language) and merges static
// parts into a few large geometries per material; it is cached per simulator, so a lighting or language change only
// makes new materials and lights. buildStreet() dresses that layout for one lighting condition.
import * as THREE from 'three';
import { seeded, roundRect, mtx } from './kit.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PIXELS } from './pixels.js';
import { FAR_Z, JUNCTION, LANES, MOVING_CARS, PEOPLE, carAt, personAt, swayAt } from './motion.js';

export const EYE_HEIGHT = 1.25; // metres above the road (seated on a raised terrace)
const E = EYE_HEIGHT;
const ROAD = { left: -4.4, right: 5.6 }; // kerb lines (x); road centre 0.6
const FACADE = { left: -9.2, right: 9.6 };
const WALK_Y = -E + 0.15;
const FLOOR_H = 3.3, SHOP_H = 4.4, ROAD_LEN = 420;
const WIN = [{ w: 1.4, h: 1.8 }, { w: 1.1, h: 1.95 }, { w: 2.1, h: 1.7 }];
const N_SHOP = 6, N_WALL = 8, N_AWNING = 4, N_PAINT = 8;
/** Car bodies as scales of the sedan model (length, height, width): sedan, hatchback, SUV. */
const CAR_BODIES = [[1, 1, 1], [0.84, 1.02, 0.97], [1.04, 1.2, 1.07]];
const TOWER_TILE = { w: 48, h: 96 }; // metres of facade in one tower texture tile (24 floors of 4 m, 32 bays of 1.5 m)

/** Box with UVs in metres / tile, so one tiling texture keeps the same scale everywhere. */
function metricBoxGeo(w, h, d, tile) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k;
    uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile);
  }
  return g;
}
const boxGeo = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/**
 * Merge placed copies of geometries into one geometry: the result of
 *   mergeGeometries(list.map(([g, m]) => { const c = g.clone(); c.applyMatrix4(m); c.deleteAttribute('uv1'); return c; }), false)
 * value for value (the same vertex and normal transforms as BufferGeometry.applyMatrix4, the same order, the same index
 * type), without making a clone per copy (PF-01: thousands of window frames made the layout slow on phones).
 */
const _nm = new THREE.Matrix3();
function mergePlaced(list) {
  const g0 = list[0][0];
  const names = Object.keys(g0.attributes).filter((n) => n !== 'uv1');
  const indexed = g0.index !== null;
  let nv = 0, ni = 0;
  for (const [g] of list) {
    nv += g.attributes.position.count;
    if (indexed !== (g.index !== null) || names.some((n) => !g.attributes[n])) throw new Error('mergePlaced: geometries differ');
    if (indexed) ni += g.index.count;
  }
  const out = {};
  for (const n of names) out[n] = new Float32Array(nv * g0.attributes[n].itemSize);
  const index = indexed ? new Uint32Array(ni) : null;
  let v0 = 0, i0 = 0, needs32 = false;
  for (const [g, m] of list) {
    const count = g.attributes.position.count;
    const e = m.elements;
    for (const n of names) {
      const a = g.attributes[n], src = a.array, dst = out[n], size = a.itemSize;
      if (a.isInterleavedBufferAttribute || a.normalized) throw new Error('mergePlaced: unsupported attribute');
      if (n === 'position') {
        for (let k = 0; k < count; k++) {
          const x = src[k * 3], y = src[k * 3 + 1], z = src[k * 3 + 2], o = (v0 + k) * 3;
          const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
          dst[o] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
          dst[o + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
          dst[o + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
        }
      } else if (n === 'normal') {
        const q = _nm.getNormalMatrix(m).elements;
        for (let k = 0; k < count; k++) {
          const x = src[k * 3], y = src[k * 3 + 1], z = src[k * 3 + 2], o = (v0 + k) * 3;
          const nx = q[0] * x + q[3] * y + q[6] * z, ny = q[1] * x + q[4] * y + q[7] * z, nz = q[2] * x + q[5] * y + q[8] * z;
          const s = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          dst[o] = nx * s; dst[o + 1] = ny * s; dst[o + 2] = nz * s;
        }
      } else {
        dst.set(src.subarray(0, count * size), v0 * size);
      }
    }
    if (indexed) {
      const ix = g.index.array;
      for (let k = 0; k < ix.length; k++) { const v = ix[k] + v0; index[i0 + k] = v; if (v >= 65535) needs32 = true; }
      i0 += ix.length;
    }
    v0 += count;
  }
  const merged = new THREE.BufferGeometry();
  for (const n of names) merged.setAttribute(n, new THREE.BufferAttribute(out[n], g0.attributes[n].itemSize));
  if (indexed) merged.setIndex(new THREE.BufferAttribute(needs32 ? index : new Uint16Array(index), 1));
  return merged;
}
const plane = (w, h, us = 1, vs = 1) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * us, uv.getY(i) * vs); return g; };

/**
 * Static layout: merged geometries by part name, instance matrices, lamp and car positions. A generator: it pauses
 * after each building, so the first build can make it in short slices (kit.js runJobs); drained in one go otherwise.
 */
function* layoutStreet() {
  // the same box (same sizes) is made once and placed many times: merging only reads it (mergePlaced)
  const memo = new Map();
  const keep = (k, make) => { let g = memo.get(k); if (!g) memo.set(k, (g = make())); return g; };
  const box = (...a) => keep(`b${a.join()}`, () => boxGeo(...a));
  const metricBox = (...a) => keep(`m${a.join()}`, () => metricBoxGeo(...a));
  const rnd = seeded(20261130);
  const parts = new Map(); // name → [geometry, placement] (placed and merged at the end, see mergePlaced)
  const add = (name, g, m) => { if (!parts.has(name)) parts.set(name, []); parts.get(name).push([g, m]); };
  const inst = {}; // name → Matrix4[]
  const put = (name, m) => { (inst[name] ||= []).push(m); };
  const windows = []; // { m: Matrix4, r, tint } candidates for lit windows

  // ground, road, pavements, kerbs, crossing
  add('ground', plane(2400, 2400), mtx(0, -E - 0.03, -900, -Math.PI / 2));
  add('road', plane(ROAD.right - ROAD.left, ROAD_LEN, 1, ROAD_LEN / 20), mtx((ROAD.left + ROAD.right) / 2, -E, -ROAD_LEN / 2 + 2, -Math.PI / 2));
  // pavements and kerbs stop at the side street (motion.js JUNCTION), which crosses the street beyond the zebra crossing
  const runs = [[2, JUNCTION.near], [JUNCTION.far, 2 - ROAD_LEN]];
  for (const [za, zb] of runs) {
    const len = za - zb, zc = (za + zb) / 2;
    for (const [x0, x1] of [[FACADE.left, ROAD.left], [ROAD.right, FACADE.right]]) add('walk', plane(x1 - x0, len, (x1 - x0) / 2, len / 2), mtx((x0 + x1) / 2, WALK_Y, zc, -Math.PI / 2));
    for (const x of [ROAD.left - 0.08, ROAD.right + 0.08]) add('kerb', metricBox(0.16, 0.16, len, 3), mtx(x, -E + 0.08, zc));
  }
  {
    const zc = (JUNCTION.near + JUNCTION.far) / 2, d = JUNCTION.near - JUNCTION.far;
    add('sideRoad', plane(26, d, 13, d / 2), mtx(ROAD.left - 13, -E + 0.002, zc, -Math.PI / 2));
    add('sideRoad', plane(26, d, 13, d / 2), mtx(ROAD.right + 13, -E + 0.002, zc, -Math.PI / 2));
  }
  for (let x = ROAD.left + 0.6; x < ROAD.right - 0.4; x += 1.0) add('zebra', plane(0.5, 3.4), mtx(x, -E + 0.004, -30, -Math.PI / 2));
  add('zebra', plane(3.3, 0.35), mtx(2.0, -E + 0.004, -27.6, -Math.PI / 2));

  // buildings
  const frameGeo = WIN.map(({ w, h }) => [
    box(w + 0.3, 0.14, 0.18, 0, h / 2 + 0.07, 0.09), box(w + 0.38, 0.08, 0.28, 0, -h / 2 - 0.04, 0.14),
    box(0.12, h, 0.16, -w / 2 - 0.06, 0, 0.08), box(0.12, h, 0.16, w / 2 + 0.06, 0, 0.08),
    box(0.05, h, 0.06, 0, 0, 0.03), box(w, 0.05, 0.06, 0, h * 0.22, 0.03),
  ]);
  const awning = () => { const g = new THREE.PlaneGeometry(1, 1.4, 1, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, 0.12 * Math.sin((y / 1.4 + 0.5) * Math.PI)); } g.computeVertexNormals(); return g; };
  let shopIx = 0;
  for (const side of [-1, 1]) {
    const fx = side < 0 ? FACADE.left : FACADE.right;
    const n = -side; // the facade faces the street: outward normal along +x on the left, −x on the right
    const rotY = n > 0 ? Math.PI / 2 : -Math.PI / 2;
    let z = side < 0 ? -8 : -5;
    while (z > -250) {
      let W = 10 + Math.floor(rnd() * 8);
      // the side street leaves a gap in both rows of buildings
      if (z <= JUNCTION.near && z > JUNCTION.far) z = JUNCTION.far;
      else if (z > JUNCTION.near && z - W < JUNCTION.near) { if (z - JUNCTION.near >= 6) W = z - JUNCTION.near; else z = JUNCTION.far; }
      const floors = 3 + Math.floor(rnd() * 4);
      const style = Math.floor(rnd() * 3);
      const H = SHOP_H + floors * FLOOR_H + 0.7, D = 14, cz = z - W / 2;
      add(`wall${Math.floor(rnd() * N_WALL)}`, metricBox(D, H, W, 3), mtx(fx - n * D / 2, -E + H / 2, cz));
      for (const [y, hh, dd] of [[-E + SHOP_H + 0.1, 0.28, 0.32], [-E + H - 0.2, 0.4, 0.45]]) add('trim', metricBox(dd * 2, hh, W + 0.1, 3), mtx(fx, y, cz));
      const win = WIN[style];
      const bays = Math.max(2, Math.floor((W - 1.4) / (win.w + 1.6)));
      const bayW = (W - 1.4) / bays;
      for (let f = 0; f < floors; f++) for (let b = 0; b < bays; b++) {
        const wz = z - 0.7 - bayW * (b + 0.5), wy = -E + SHOP_H + f * FLOOR_H + 1.75;
        for (const g of frameGeo[style]) add('trim', g, mtx(fx, wy, wz, 0, rotY, 0));
        put('glass', mtx(fx + n * 0.012, wy, wz, 0, rotY, 0, win.w, win.h, 1));
        windows.push({ m: mtx(fx + n * 0.016, wy - 0.1, wz, 0, rotY, 0, win.w * 0.96, win.h * 0.78, 1), r: rnd(), tint: Math.floor(rnd() * 5) });
        if (style === 2 && f > 0) {
          add('trim', metricBox(win.w + 1.0, 0.16, 1, 3), mtx(fx + n * 0.55, wy - win.h / 2 - 0.12, wz, 0, rotY, 0));
          add('rail', box(win.w + 1.0, 0.95, 0.05), mtx(fx + n * 1.04, wy - win.h / 2 + 0.38, wz, 0, rotY, 0));
        } else if (rnd() < 0.32) add('ac', box(0.86, 0.56, 0.32), mtx(fx + n * 0.18, wy - win.h / 2 - 0.55, wz + (rnd() - 0.5) * 0.4, 0, rotY, 0));
      }
      // ground-floor shop: glazing, lettered fascia, piers, perhaps an awning; perhaps a water tank on the roof
      const sw = W - 1.0;
      // the window shows the shop inside at its real size (one picture per ~4.5 m, a different part for each shop), a
      // few shops are shut behind a roller shutter, and mullions and a door break the glazing into bays
      const shut = rnd() < 0.22;
      const sg = plane(sw, 3.0, sw / 4.5, 1), su = rnd();
      for (let k = 0; k < sg.attributes.uv.count; k++) sg.attributes.uv.setX(k, sg.attributes.uv.getX(k) + su);
      add(shut ? 'shutter' : `shop${shopIx % 3}`, sg, mtx(fx + n * 0.01, WALK_Y + 1.75, cz, 0, rotY, 0));
      if (!shut) {
        const nb = Math.max(2, Math.round(sw / (2.2 + rnd() * 1.4))), door = Math.floor(rnd() * nb);
        for (let k = 1; k < nb; k++) add('trim', box(0.09, 3.0, 0.12), mtx(fx + n * 0.05, WALK_Y + 1.75, cz - sw / 2 + (k * sw) / nb, 0, rotY, 0));
        add('trim', box(sw, 0.07, 0.12), mtx(fx + n * 0.05, WALK_Y + 2.55, cz, 0, rotY, 0)); // transom
        add('doorway', plane(Math.min(1.6, sw / nb - 0.3), 2.3), mtx(fx + n * 0.03, WALK_Y + 1.15, cz - sw / 2 + ((door + 0.5) * sw) / nb, 0, rotY, 0));
      }
      add('trim', metricBox(0.24, 0.8, sw, 3), mtx(fx + n * 0.12, WALK_Y + 3.65, cz));
      add(`fascia${shopIx % N_SHOP}`, plane(sw, 0.8), mtx(fx + n * 0.241, WALK_Y + 3.65, cz, 0, rotY, 0));
      for (const e of [-1, 1]) add('trim', metricBox(0.4, SHOP_H, 0.5, 3), mtx(fx + n * 0.1, -E + SHOP_H / 2, cz + e * (W / 2 - 0.25)));
      if (rnd() < 0.55) {
        const m = mtx(fx + n * 0.75, WALK_Y + 3.05, cz, 0, rotY, 0).multiply(new THREE.Matrix4().makeRotationX(-1.05)).multiply(new THREE.Matrix4().makeScale(sw * 0.92, 1, 1));
        add(`awning${shopIx % N_AWNING}`, awning(), m);
      }
      if (rnd() < 0.5) add('tank', new THREE.CylinderGeometry(0.7, 0.7, 1.5, 18), mtx(fx - n * (1.6 + rnd() * 2), -E + H + 0.75, cz + (rnd() - 0.5) * W * 0.5));
      shopIx++;
      z -= W + (rnd() < 0.18 ? 7 + rnd() * 4 : 0.2); // the odd side street opens the view
      yield;
    }
  }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; const h = 14 + rnd() * 22; put('back', mtx(s * (32 + rnd() * 20), -E + h / 2, -20 - i * 11 - rnd() * 6, 0, 0, 0, 22, h, 14)); }
  // skyline towers: real-size UVs (TOWER_TILE metres per texture tile) and a different part of the facade texture for
  // each, so a short tower and a tall one have floors of the same height and no two show the same window pattern
  for (let i = 0; i < 34; i++) {
    const h = 40 + rnd() * 150, wd = 18 + rnd() * 26, x = -160 + rnd() * 320, z = -420 - rnd() * 280, ry = rnd() * 0.6;
    const g = new THREE.BoxGeometry(wd, h, wd);
    const uv = g.attributes.uv, du = rnd(), dv = Math.floor(rnd() * 24) / 24;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, du + uv.getX(k) * wd / TOWER_TILE.w + (Math.floor(k / 4) % 2) * 0.37, dv + uv.getY(k) * h / TOWER_TILE.h);
    add('tower', g, mtx(x, -E + h / 2, z, 0, ry, 0));
  }

  yield;
  // date palms. Every frond keeps its crown point and palm number, so the fronds can sway about the crown (motion.js).
  const sway = { frond: [], dead: [] };
  let palmNo = 0;
  const palm = (x, z, h, seed) => {
    const k = palmNo++;
    const r = seeded(seed);
    // each trunk leans a little its own way and each crown has its own size and number of fronds
    const tm = mtx(x, WALK_Y + h / 2, z, (r() - 0.5) * 0.09, r() * 6, (r() - 0.5) * 0.09, 1, h, 1);
    put('trunk', tm);
    const tp = new THREE.Vector3(0, 0.5, 0).applyMatrix4(tm), crown = 0.82 + r() * 0.3, nf = 16 + Math.floor(r() * 8);
    const S = new THREE.Matrix4().makeScale(crown, crown, crown);
    for (let i = 0; i < nf; i++) {
      const m = new THREE.Matrix4().makeRotationY((i / nf) * Math.PI * 2 + r() * 0.5)
        .multiply(new THREE.Matrix4().makeRotationZ(-0.15 + r() * 0.6 - (i % 3) * 0.12)).multiply(new THREE.Matrix4().makeRotationX((r() - 0.5) * 0.6)).multiply(S);
      m.setPosition(tp.x, tp.y, tp.z); put('frond', m);
      sway.frond.push({ k, j: i, p: tp.clone() });
    }
    for (let i = 0, nd = 3 + Math.floor(r() * 5); i < nd; i++) {
      const m = new THREE.Matrix4().makeRotationY(i * 1.3 + r()).multiply(new THREE.Matrix4().makeRotationZ(-1.05 - r() * 0.3));
      m.setPosition(tp.x, tp.y - 0.3, tp.z); put('dead', m.scale(new THREE.Vector3(0.7, 0.7, 0.7)));
      sway.dead.push({ k, j: i + 40, p: tp.clone() });
    }
  };
  const pr = seeded(4242);
  for (let i = 0; i < 9; i++) {
    const gap = i > 0 && pr() < 0.12; // the odd missing tree
    // (no palm in the mouth of the side street)
    const clear = (z) => z > JUNCTION.near + 1.5 || z < JUNCTION.far - 1.5;
    const zl = -22 - i * 24 + (pr() - 0.5) * 6, xl = -5.3 + (pr() - 0.5) * 0.3, hl = 5.9 + pr() * 2.2;
    if (!gap && clear(zl)) palm(xl, zl, hl, 100 + i);
    const xr = 6.6 + (pr() - 0.5) * 0.3, zr = -11 - i * 24 + (pr() - 0.5) * 6, hr = 6.0 + pr() * 2.3;
    if (clear(zr)) palm(xr, zr, hr, 200 + i);
  }

  yield;
  // street lamps
  const lamps = [];
  for (let i = 0; i < 9; i++) { lamps.push({ x: -4.85, z: -10 - i * 24, s: 1 }); lamps.push({ x: 6.05, z: -22 - i * 24, s: -1 }); }
  const arm = (s) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.9, 0), new THREE.Vector3(s * 1.7, 1.0, 0)), 12, 0.05, 6);
  for (const L of lamps) {
    add('pole', new THREE.CylinderGeometry(0.065, 0.11, 7.6, 12), mtx(L.x, WALK_Y + 3.8, L.z));
    add('pole', arm(L.s), mtx(L.x, WALK_Y + 7.6, L.z));
    add('lampHead', box(0.7, 0.12, 0.32), mtx(L.x + L.s * 1.75, WALK_Y + 8.55, L.z));
    add('lampLens', box(0.62, 0.02, 0.26), mtx(L.x + L.s * 1.75, WALK_Y + 8.48, L.z));
    L.head = new THREE.Vector3(L.x + L.s * 1.75, WALK_Y + 8.46, L.z);
  }

  // traffic signal at the crossing
  const sx = ROAD.right + 0.45;
  add('pole', new THREE.CylinderGeometry(0.07, 0.08, 3.4, 10), mtx(sx, WALK_Y + 1.7, -28.4));
  add('signalBox', box(0.32, 0.95, 0.24), mtx(sx, WALK_Y + 3.2, -28.2));
  add('signalOff', new THREE.CircleGeometry(0.09, 16), mtx(sx, WALK_Y + 3.48, -28.07));
  add('signalOff', new THREE.CircleGeometry(0.09, 16), mtx(sx, WALK_Y + 3.2, -28.07));
  add('signalGo', new THREE.CircleGeometry(0.09, 16), mtx(sx, WALK_Y + 2.92, -28.07));
  const signal = new THREE.Vector3(sx, WALK_Y + 2.92, -28.05);

  // cars (sedans): extruded side profile with bevelled edges, glasshouse, roof, lamps, wheels, contact shadow
  const body = new THREE.Shape();
  body.moveTo(-2.3, 0.36); body.lineTo(-2.33, 0.64); body.quadraticCurveTo(-2.33, 0.93, -2.05, 0.96);
  body.lineTo(-1.32, 0.99); body.lineTo(1.02, 0.97); body.lineTo(2.02, 0.83); body.quadraticCurveTo(2.33, 0.79, 2.34, 0.6);
  body.lineTo(2.31, 0.33); body.quadraticCurveTo(2.29, 0.2, 2.1, 0.2); body.lineTo(1.88, 0.2);
  body.absarc(1.45, 0.24, 0.43, 0, Math.PI, false); body.lineTo(-1.02, 0.2);
  body.absarc(-1.45, 0.24, 0.43, 0, Math.PI, false); body.lineTo(-2.1, 0.2); body.quadraticCurveTo(-2.3, 0.2, -2.3, 0.36);
  const gh = new THREE.Shape();
  gh.moveTo(-1.34, 0.96); gh.lineTo(-0.72, 1.39); gh.quadraticCurveTo(-0.6, 1.43, -0.4, 1.43); gh.lineTo(0.2, 1.43); gh.quadraticCurveTo(0.36, 1.42, 0.44, 1.37); gh.lineTo(1.04, 0.96);
  const roof = new THREE.Shape();
  roof.moveTo(-0.66, 1.41); roof.quadraticCurveTo(-0.58, 1.455, -0.4, 1.455); roof.lineTo(0.2, 1.455); roof.quadraticCurveTo(0.34, 1.45, 0.4, 1.41);
  const ext = (shape, width, bevel) => { const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -(width - bevel * 2) / 2); g.clearGroups(); return g; };
  const carGeo = { body: ext(body, 1.8, 0.07), gh: ext(gh, 1.52, 0.05), roof: ext(roof, 1.46, 0.02) };
  const car = (x, z, paint, dir, [sl, sh, sw] = [1, 1, 1]) => { // parked cars (still); dir −1: front towards −z
    const m = mtx(x, -E, z, 0, dir < 0 ? Math.PI / 2 : -Math.PI / 2, 0, sl, sh, sw);
    add(`paint${paint}`, carGeo.body, m);
    add(`paint${paint}`, carGeo.roof, m);
    add('carGlass', carGeo.gh, m);
    for (const s of [-1, 1]) {
      add('headLamp', box(0.08, 0.13, 0.34, 2.3, 0.66, s * 0.62), m);
      add('tailLamp', box(0.08, 0.13, 0.34, -2.32, 0.78, s * 0.64), m);
    }
    for (const [wx, wz] of [[1.45, 0.8], [-1.45, 0.8], [1.45, -0.8], [-1.45, -0.8]]) {
      const p = new THREE.Vector3(wx, 0.33, wz).applyMatrix4(m);
      put('tyre', mtx(p.x, p.y, p.z, 0, 0, Math.PI / 2)); // the axle runs across the car (world x)
      put('rim', mtx(p.x + Math.sign(p.x - x) * 0.01, p.y, p.z, 0, 0, Math.PI / 2));
    }
    put('blob', mtx(x, -E + 0.012, z, -Math.PI / 2, 0, 0, 2.3 * sw, 5.0 * sl, 1));
  };
  car(4.55, -49, 4, -1, CAR_BODIES[1]); car(4.6, -62, 0, -1, CAR_BODIES[2]); car(-3.35, -47, 3, -1, CAR_BODIES[0]); car(-3.3, -72, 1, -1, CAR_BODIES[1]); car(4.55, -96, 2, -1, CAR_BODIES[2]);
  // the moving cars (motion.js) share one car model, drawn as instances and posed every motion frame
  const I4 = new THREE.Matrix4();
  const one = (g) => mergePlaced([[g, I4]]);
  const wheelsOf = (r, w, off) => mergePlaced([[1.45, 0.8], [-1.45, 0.8], [1.45, -0.8], [-1.45, -0.8]].map(([wx, wz]) => [keep(`w${r}`, () => new THREE.CylinderGeometry(r, r, w, 22)), mtx(wx, 0.33, wz + Math.sign(wz) * off, Math.PI / 2, 0, 0)]));
  const carModel = {
    paint: mergePlaced([[carGeo.body, I4], [carGeo.roof, I4]]),
    glass: one(carGeo.gh),
    head: mergePlaced([-1, 1].map((s) => [box(0.08, 0.13, 0.34, 2.3, 0.66, s * 0.62), I4])),
    tail: mergePlaced([-1, 1].map((s) => [box(0.08, 0.13, 0.34, -2.32, 0.78, s * 0.64), I4])),
    tyres: wheelsOf(0.33, 0.23, 0),
    rims: wheelsOf(0.2, 0.24, 0.01),
  };

  yield;
  // people (motion.js PEOPLE): one set of body-part shapes, posed every motion frame (see posePeople in buildStreet)
  const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg);
  const figure = {
    // ellipsoids (head, hair, head cover, hands): unit sphere scaled per part
    round: new THREE.SphereGeometry(1, 14, 10),
    // limbs and neck: a capsule 1 long (end to end) and 1 thick, hanging down from its joint at the origin
    limb: new THREE.CapsuleGeometry(0.5, 1, 4, 10).scale(1, 0.5, 1).translate(0, -0.5, 0),
    // torso, hip to shoulder line (unit height), shaped by a lathe: hips, waist, chest, shoulders, rounded top
    torso: lathe([[0, 0], [0.84, 0], [0.86, 0.12], [0.78, 0.42], [0.9, 0.72], [0.98, 0.86], [0.86, 0.96], [0.5, 1], [0, 1]]),
    // a long robe (thobe or abaya), shoulders to ankles (unit height), flaring a little towards the hem
    robe: lathe([[0, 1], [0.5, 1], [0.86, 0.97], [0.98, 0.86], [0.92, 0.6], [0.98, 0.3], [1.12, 0], [0, 0]]),
    // the back drape of a head cover (ghutra / scarf), from the crown down to the shoulders
    drape: lathe([[0.95, 1], [1.05, 0.55], [1.25, 0]], 14),
    // shoe: a small rounded box, toe towards −z
    foot: new RoundedBoxGeometry(1, 1, 1, 2, 0.3),
  };

  // the cafe terrace ends in a planter with a low hedge, between the table and the street (about 4 m from the eye)
  add('planter', metricBox(16, 0.5, 0.5, 3), mtx(0.6, -E + 0.25, -3.9));
  add('planterCap', box(16.1, 0.05, 0.58), mtx(0.6, -E + 0.52, -3.9));
  const hedge = new THREE.PlaneGeometry(16, 0.48, 64, 1);
  {
    const p = hedge.attributes.position, uv = hedge.attributes.uv, hn = seeded(77);
    for (let k = 0; k < p.count; k++) { p.setZ(k, (hn() - 0.5) * 0.1); uv.setX(k, uv.getX(k) * 8); }
    hedge.computeVertexNormals();
  }
  add('hedge', hedge, mtx(0.6, -E + 0.74, -3.78));
  add('hedge', hedge, mtx(0.6, -E + 0.72, -3.98));

  yield;
  const merged = new Map();
  const used = new Set();
  for (const [name, list] of parts) { merged.set(name, mergePlaced(list)); for (const [g] of list) used.add(g); yield; }
  for (const g of used) g.dispose();
  return {
    merged, inst, windows, lamps, signal, sway, carModel, figure,
    dispose() {
      for (const g of merged.values()) g.dispose();
      merged.clear();
      for (const g of [...Object.values(carModel), ...Object.values(figure)]) g.dispose();
    },
  };
}

/**
 * Textures that do not depend on lighting (cached per page and per simulator). detail 'lite' (phones, see scenes.js)
 * draws the large per-pixel ground textures at half size: a phone shows the street at about half a desktop's pixels.
 */
function textures(kit, detail = 'full') {
  const half = detail === 'lite' ? 2 : 1;
  const stucco = kit.data(256, 256, 'stucco', null, { wrap: true, key: 'stucco' });
  const road = kit.data(512 / half, 1024 / half, 'road', null, { wrap: true, aniso: 16, key: 'road' });
  const PG = { seed: 31, period: 8, octaves: 4, sx: 8, sy: 8, base: 0.9, amp: 0.18 };
  const pavers = kit.canvas(512 / half, 512 / half, function* (x, w, h, c, pre) { // interlocking concrete pavers, 2 m × 2 m
    const pr = seeded(8), q = w / 512;
    x.fillStyle = '#8f8a82'; x.fillRect(0, 0, w, h);
    const pw = w / 10, ph = h / 20;
    for (let r = 0; r < 20; r++) for (let c = -1; c < 11; c++) {
      const t = 196 + Math.floor(pr() * 26) - 13;
      x.fillStyle = `rgb(${t},${t - 4},${t - 11})`;
      x.fillRect(c * pw + (r % 2) * pw / 2 + 1.5 * q, r * ph + 1.5 * q, pw - 3 * q, ph - 3 * q);
    }
    const F = pre || (yield* PIXELS.grain(w, h, PG));
    const img = x.getImageData(0, 0, w, h);
    for (let k = 0; k < img.data.length; k += 4) { const f = F[k / 4]; img.data[k] *= f; img.data[k + 1] *= f; img.data[k + 2] *= f; }
    x.putImageData(img, 0, 0);
  }, { wrap: true, aniso: 16, key: 'pavers', worker: { kind: 'grain', w: 512 / half, h: 512 / half, args: PG } });
  const interiors = [0, 1, 2].map((k) => kit.canvas(512, 256, (x, w, h) => {
    const r = seeded(70 + k);
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f4e4c6'); g.addColorStop(1, '#6b5a48');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let s = 0; s < 4; s++) { // shelves with goods
      const y = 40 + s * 52;
      x.fillStyle = 'rgba(60,45,35,0.8)'; x.fillRect(0, y + 34, w, 6);
      for (let px = 6; px < w - 10; px += 12 + r() * 18) { const hue = [28, 35, 200, 12, 45, 150][Math.floor(r() * 6)]; x.fillStyle = `hsl(${hue},${10 + r() * 18}%,${30 + r() * 22}%)`; const gh = 10 + r() * 16; x.fillRect(px, y + 34 - gh, 7 + r() * 8, gh); }
    }
    for (let l = 0; l < 4; l++) { const lx = 60 + l * 120; const lg = x.createRadialGradient(lx, 8, 0, lx, 8, 60); lg.addColorStop(0, 'rgba(255,250,235,0.9)'); lg.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = lg; x.fillRect(lx - 60, 0, 120, 70); }
    x.fillStyle = 'rgba(30,25,20,0.55)'; x.fillRect(w * 0.42, h * 0.35, w * 0.16, h * 0.65); // a doorway / counter
  }, { key: `interior${k}`, wrap: true }));
  const trunk = kit.canvas(128, 512, (x, w, h) => {
    x.fillStyle = '#7a6448'; x.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) { // old leaf bases: a criss-cross of stubs
      for (let i = -1; i < 9; i++) { const ox = ((y / 12) % 2) * 8 + i * 16; x.fillStyle = (i + y) % 3 ? '#8b7253' : '#6a553b'; x.beginPath(); x.moveTo(ox, y); x.lineTo(ox + 8, y + 12); x.lineTo(ox + 16, y); x.closePath(); x.fill(); }
      x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(0, y + 10, w, 2);
    }
  }, { key: 'trunk', repeat: [2, 5] });
  const frond = kit.canvas(512, 128, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const r = seeded(41);
    x.lineCap = 'round';
    for (let i = 10; i < w - 8; i += 5) {
      const len = (h / 2 - 4) * Math.sin(Math.min(1, (i / w) * 1.25) * Math.PI * 0.92) + 4;
      const tone = 0.75 + r() * 0.35;
      x.strokeStyle = `rgb(${Math.floor(84 * tone)},${Math.floor(112 * tone)},${Math.floor(58 * tone)})`; x.lineWidth = 2.6;
      x.beginPath(); x.moveTo(i, h / 2); x.lineTo(i + 10, h / 2 - len); x.stroke();
      x.beginPath(); x.moveTo(i, h / 2); x.lineTo(i + 10, h / 2 + len); x.stroke();
    }
    x.strokeStyle = '#8c8a52'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  }, { key: 'frond' });
  const blob = kit.canvas(128, 256, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, h / 2); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, { key: 'blob' });
  const pool = kit.canvas(128, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,214,160,1)'); g.addColorStop(0.5, 'rgba(255,200,140,0.35)'); g.addColorStop(1, 'rgba(255,190,130,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, { key: 'pool' });
  const shutter = kit.canvas(256, 256, (x, w, h) => { // a roller shutter: galvanised slats, a little grime towards the foot
    const sr = seeded(19);
    for (let y = 0; y < h; y += 8) { const t = 168 + Math.floor(sr() * 18); x.fillStyle = `rgb(${t},${t + 2},${t + 4})`; x.fillRect(0, y, w, 6); x.fillStyle = 'rgba(40,44,48,0.55)'; x.fillRect(0, y + 6, w, 2); }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,50,40,0.25)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  }, { key: 'shutter', wrap: true });
  const hedge = kit.canvas(512, 128, function* (x, w, h) { // clipped hedge, 2 m per picture: small dense leaves, an uneven top edge (alpha)
    x.clearRect(0, 0, w, h);
    const lr = seeded(23);
    for (let i = 0; i < 9000; i++) {
      const px = lr() * w, top = 16 + 9 * Math.sin(px * 0.049) + 6 * Math.sin(px * 0.137 + 1.7), py = top + Math.pow(lr(), 0.8) * (h - top);
      const t = 0.5 + lr() * 0.65 - 0.25 * (py / h);
      x.fillStyle = `rgb(${Math.round(58 * t)},${Math.round(96 * t)},${Math.round(42 * t)})`;
      x.beginPath(); x.ellipse(px, py, 1.4 + lr() * 2, 1 + lr() * 1.4, lr() * 3, 0, Math.PI * 2); x.fill();
      if ((i & 511) === 511) yield;
    }
  }, { key: 'hedge2', wrap: true });
  return { stucco, road, pavers, interiors, trunk, frond, blob, pool, shutter, hedge };
}

/**
 * Office-tower facade, 48 m × 96 m per tile (24 floors × 32 bays), drawn by floor: glass bands between spandrels and
 * mullions. After dark, rooms are lit in runs along a floor (one tenant, one light switch), whole floors stay dark, and
 * every run has its own colour temperature and brightness, so the skyline never reads as a regular grid of dots.
 */
function towersTexture(kit, mode) {
  return kit.canvas(512, 1024, (x, w, h) => {
    const r = seeded(91);
    const floors = 24, bays = 32, fh = h / floors, bw = w / bays;
    const dark = mode !== 'day';
    x.fillStyle = dark ? '#000000' : '#7f8e9b'; x.fillRect(0, 0, w, h);
    for (let f = 0; f < floors; f++) {
      const y0 = f * fh, gy = y0 + fh * 0.18, gh = fh * 0.62; // the glass band of this floor (spandrel above and below)
      if (!dark) {
        const t = 0.92 + r() * 0.16;
        for (let b = 0; b < bays; b++) {
          const k = t * (0.94 + r() * 0.1) * (r() < 0.12 ? 1.18 : 1); // a few panes catch the sky
          x.fillStyle = `rgb(${Math.round(92 * k)},${Math.round(108 * k)},${Math.round(124 * k)})`;
          x.fillRect(b * bw + 1, gy, bw - 2, gh);
        }
        x.fillStyle = 'rgba(214,220,224,0.55)'; x.fillRect(0, y0 + fh * 0.84, w, fh * 0.06); // floor-edge cladding
        continue;
      }
      const floorLit = r(); // how busy this floor is: many are empty after hours
      const pOn = mode === 'night' ? (floorLit < 0.35 ? 0.04 : floorLit < 0.75 ? 0.3 : 0.65) : (floorLit < 0.5 ? 0.02 : 0.25);
      let on = r() < pOn, b = 0;
      while (b < bays) {
        const run = 1 + Math.floor(r() * (on ? 6 : 9));
        if (on) {
          const warm = r(), k = 0.45 + r() * 0.55;
          const c = warm < 0.55 ? [255, 214, 150] : warm < 0.85 ? [236, 236, 226] : [190, 214, 255];
          x.fillStyle = `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
          x.fillRect(b * bw + 1, gy + (r() < 0.3 ? gh * 0.35 : 0), run * bw - 2, gh * (0.65 + r() * 0.35));
          x.fillStyle = 'rgba(0,0,0,0.55)'; for (let m = 1; m < run; m++) x.fillRect((b + m) * bw - 1, gy, 2, gh); // mullions
        }
        b += run;
        on = r() < (on ? 0.35 : pOn);
      }
    }
  }, { key: `towers2|${mode}`, wrap: true });
}

function fasciaTexture(kit, P, T, i) {
  const name = T.shops[i % T.shops.length];
  return kit.canvas(1024, 128, (x, w, h) => {
    x.fillStyle = P.fascia[i % P.fascia.length]; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.08)'; x.fillRect(0, 0, w, h * 0.45);
    x.fillStyle = '#ffffff'; x.font = `700 70px ${T.font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = T.dir;
    x.fillText(name, w / 2, h * 0.54);
  }, { key: `fascia|${T.dir}|${name}|${i}`, text: true });
}

function signTexture(kit, T) {
  const SG = { seed: 61, period: 8, octaves: 3, sx: 16, sy: 6, base: 0.94, amp: 0.1 };
  return kit.canvas(1024, 360, function* (x, w, h, c, pre) {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#13824f'); g.addColorStop(1, '#0f6e43');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const F = pre || (yield* PIXELS.grain(w, h, SG));
    const img = x.getImageData(0, 0, w, h);
    for (let k = 0; k < img.data.length; k += 4) { const f = F[k / 4]; img.data[k] *= f; img.data[k + 1] *= f; img.data[k + 2] *= f; }
    x.putImageData(img, 0, 0);
    x.strokeStyle = '#f4f6f2'; x.lineWidth = 11; roundRect(x, 18, 18, w - 36, h - 36, 24); x.stroke();
    x.fillStyle = '#f4f6f2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = T.dir;
    x.font = `600 118px ${T.font}`; x.fillText(T.signTop, w * 0.57, h * 0.40);
    x.font = `500 66px ${T.font}`; x.fillText(T.signBottom, w * 0.57, h * 0.76);
    const ax = w * 0.12, ay = h * 0.5, u = h * 0.17;
    x.beginPath(); x.moveTo(ax, ay - u * 1.4); x.lineTo(ax + u, ay - u * 0.2); x.lineTo(ax + u * 0.36, ay - u * 0.2);
    x.lineTo(ax + u * 0.36, ay + u * 1.4); x.lineTo(ax - u * 0.36, ay + u * 1.4); x.lineTo(ax - u * 0.36, ay - u * 0.2); x.lineTo(ax - u, ay - u * 0.2); x.closePath(); x.fill();
  }, { key: `sign|${T.dir}|${T.signTop}`, text: true, worker: { kind: 'grain', w: 1024, h: 360, args: SG } });
}

const towerMode = (lighting) => (lighting === 'night' ? 'night' : lighting === 'dusk' ? 'dusk' : 'day');
const awningTexture = (kit, c) => kit.canvas(256, 64, (x, w, h) => { for (let k = 0; k < 16; k++) { x.fillStyle = k % 2 ? '#f3efe6' : c; x.fillRect((k * w) / 16, 0, w / 16 + 1, h); } x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, h - 10, w, 10); }, { key: `awning${c}` });

/** Prepare mode (kit with jobs): list the street's pictures and its layout, made in slices before the build. */
export function prepareStreet(kit, P, T, { lighting, detail }) {
  kit.cached('layout|street', layoutStreet);
  textures(kit, detail);
  towersTexture(kit, towerMode(lighting));
  for (let i = 0; i < N_SHOP; i++) fasciaTexture(kit, P, T, i);
  for (let i = 0; i < N_AWNING; i++) awningTexture(kit, P.awnings[i % P.awnings.length]);
  signTexture(kit, T);
}

export function buildStreet(kit, P, T, { lighting, detail }) {
  const night = lighting === 'night', dusk = lighting === 'dusk', dark = night || dusk;
  const scene = new THREE.Scene();
  const lights = []; // halo sources for the pipeline
  const L = kit.cached('layout|street', layoutStreet);
  const tx = textures(kit, detail);
  const std = (o) => kit.std(o);
  const col = (c) => new THREE.Color(c);

  // ---------- light: one rig for every lighting condition (so the shaders never change) ----------
  scene.add(new THREE.HemisphereLight(col(P.hemi.sky), col(P.hemi.ground), P.hemi.intensity));
  const sun = new THREE.DirectionalLight(col(P.sun.color), P.sun.intensity);
  sun.target.position.set(0.6, -E, -48);
  sun.position.copy(sun.target.position).addScaledVector(new THREE.Vector3(...P.sun.dir).normalize(), 120);
  sun.castShadow = true; // moonlight shadows are faint; casting in every condition keeps one shader set
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 62, bottom: -62, near: 20, far: 260 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  L.lamps.slice(0, 4).forEach((lp) => { // the nearest lamps really light the street (present, dark, by day)
    const pl = new THREE.PointLight(col('#ffcf96'), P.lampsOn ? (night ? 90 : 40) : 0, 26, 2);
    pl.position.copy(lp.head).y -= 0.16; scene.add(pl);
  });
  scene.fog = new THREE.FogExp2(col(P.fog.color), P.fog.density);

  // ---------- materials by part ----------
  const trim = std({ color: col('#efe9de'), map: tx.stucco, roughness: 0.85 });
  const towers = towersTexture(kit, towerMode(lighting));
  const M = {
    ground: std({ color: col('#b3a38a'), roughness: 1 }),
    road: std({ map: tx.road, roughness: 0.92 }),
    sideRoad: std({ color: col('#57585a'), map: tx.stucco, roughness: 0.95 }),
    walk: std({ map: tx.pavers, roughness: 0.88 }),
    kerb: std({ color: col('#cfcac0'), map: tx.stucco, roughness: 0.8 }),
    zebra: std({ color: col('#e9e7e0'), roughness: 0.75 }),
    trim,
    shutter: std({ map: tx.shutter, roughness: 0.55, metalness: 0.5 }),
    doorway: std({ color: col('#15191d'), roughness: 0.2, metalness: 0.2, emissive: col('#ffe2b8'), emissiveIntensity: dark ? 0.05 : 0 }),
    planter: std({ color: col('#bdb3a3'), map: tx.stucco, roughness: 0.9 }),
    planterCap: std({ color: col('#d8d0c2'), roughness: 0.7 }),
    hedge: std({ map: tx.hedge, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.85 }),
    tower: std({ color: col(dark ? '#3a4048' : '#c7cdd2'), map: towers, roughness: 0.35, metalness: 0.2, emissive: col('#ffffff'), emissiveMap: towers, emissiveIntensity: night ? 0.55 : dusk ? 0.3 : 0 }),
    rail: std({ color: col('#3b4046'), roughness: 0.5, metalness: 0.6 }),
    ac: std({ color: col('#d9dadb'), roughness: 0.55, metalness: 0.1 }),
    tank: std({ color: col('#e8eaea'), roughness: 0.4, metalness: 0.2 }),
    pole: std({ color: col('#5d646b'), roughness: 0.45, metalness: 0.7 }),
    lampHead: std({ color: col('#d6d8d6'), roughness: 0.3, metalness: 0.2 }),
    lampLens: P.lampsOn ? kit.basic({ color: new THREE.Color(P.lampGain, P.lampGain * 0.86, P.lampGain * 0.66) }) : std({ color: col('#e8e6df'), roughness: 0.2 }),
    signalBox: std({ color: col('#202326'), roughness: 0.6 }),
    signalOff: kit.basic({ color: col('#2a1a14') }),
    signalGo: kit.basic({ color: new THREE.Color(0.2 * P.signalGain, 1.0 * P.signalGain, 0.55 * P.signalGain) }),
    carGlass: std({ color: col('#0c1117'), roughness: 0.04, metalness: 0.3, envMapIntensity: 1.5 }),
    headLamp: kit.basic({ color: new THREE.Color(P.carLamp.head, P.carLamp.head, P.carLamp.head * 0.92) }),
    tailLamp: kit.basic({ color: new THREE.Color(P.carLamp.tail, P.carLamp.tail * 0.08, P.carLamp.tail * 0.06) }),
  };
  for (let i = 0; i < N_WALL; i++) M[`wall${i}`] = std({ color: col(P.walls[i % P.walls.length]), map: tx.stucco, roughness: 0.9 });
  for (let i = 0; i < 3; i++) M[`shop${i}`] = std({ color: col('#1d252c'), roughness: 0.05, emissive: col('#ffffff'), emissiveMap: tx.interiors[i], emissiveIntensity: P.shopGlow, envMapIntensity: 1.4 });
  for (let i = 0; i < N_SHOP; i++) { const t = fasciaTexture(kit, P, T, i); M[`fascia${i}`] = std({ map: t, roughness: 0.5, emissive: col('#ffffff'), emissiveMap: t, emissiveIntensity: dark ? (night ? 0.55 : 0.3) : 0.04 }); }
  for (let i = 0; i < N_AWNING; i++) {
    const c = P.awnings[i % P.awnings.length];
    const t = awningTexture(kit, c);
    M[`awning${i}`] = std({ map: t, roughness: 0.95, side: THREE.DoubleSide });
  }
  for (let i = 0; i < N_PAINT; i++) M[`paint${i}`] = std({ color: col(P.cars[i % P.cars.length]), roughness: 0.28, metalness: 0.55, envMapIntensity: 1.2 });
  const SHADOWS = { hedge: [0, 1], planter: [0, 1], planterCap: [0, 1], tower: [0, 0], ground: [0, 1], road: [0, 1], sideRoad: [0, 1], walk: [0, 1], zebra: [0, 1], kerb: [1, 1], signalOff: [0, 0], signalGo: [0, 0], lampLens: [0, 0], headLamp: [0, 0], tailLamp: [0, 0] };
  for (const [name, g] of L.merged) {
    const [cast, receive] = SHADOWS[name] || [1, 1];
    scene.add(kit.mesh(g, M[name], { cast: !!cast, receive: !!receive, shared: true }));
  }

  // ---------- instanced parts ----------
  const unit = kit.geo(new THREE.PlaneGeometry(1, 1));
  const I = (name, geo, mat, flags = {}) => { if (L.inst[name]) scene.add(kit.instances(geo, mat, L.inst[name], flags)); };
  I('glass', unit, std({ color: col('#2a3946'), roughness: 0.06, envMapIntensity: 1.6 }), { receive: true });
  const box1 = kit.geo(new THREE.BoxGeometry(1, 1, 1));
  I('back', box1, std({ color: col('#cfc6b6'), roughness: 0.9 }), { receive: true });
  I('trunk', kit.geo(new THREE.CylinderGeometry(0.2, 0.26, 1, 12, 1)), std({ map: tx.trunk, roughness: 0.95 }), { cast: true, receive: true });
  const frondGeo = (() => { // 3.4 m frond: rises from the crown then arches over; leaflets in a shallow V
    const g = new THREE.PlaneGeometry(3.4, 0.95, 14, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 1.7, y = p.getY(i); p.setXYZ(i, x, 0.55 * x - 0.24 * x * x + Math.abs(y) * 0.35, y); }
    g.computeVertexNormals();
    return kit.geo(g);
  })();
  const frondMat = std({ map: tx.frond, alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.75 });
  const deadMat = std({ map: tx.frond, color: col('#b88f5a'), alphaTest: 0.5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.95 });
  const fronds = L.inst.frond ? kit.instances(frondGeo, frondMat, L.inst.frond, { cast: true }) : null;
  const dead = L.inst.dead ? kit.instances(frondGeo, deadMat, L.inst.dead, { cast: true }) : null;
  for (const im of [fronds, dead]) if (im) scene.add(im);
  I('tyre', kit.geo(new THREE.CylinderGeometry(0.33, 0.33, 0.23, 22)), std({ color: col('#141516'), roughness: 0.85 }), { cast: true });
  I('rim', kit.geo(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 14)), std({ color: col('#b9bdc1'), roughness: 0.25, metalness: 0.9 }));
  I('blob', unit, kit.basic({ map: tx.blob, transparent: true, depthWrite: false, opacity: night ? 0.55 : 0.7 }));
  if (P.windowsLit) { // after dark some rooms are lit, each lamp a little different
    const lit = L.windows.filter((w) => w.r < (night ? 0.38 : 0.22));
    scene.add(kit.instances(unit, kit.basic({ color: new THREE.Color(P.windowGain, P.windowGain, P.windowGain) }), lit.map((w) => w.m), { colors: lit.map((w) => col(P.windowTints[w.tint])) }));
  }
  if (P.lampsOn) {
    const pools = L.lamps.slice(4).map((lp) => mtx(lp.head.x, -E + 0.02, lp.head.z, -Math.PI / 2, 0, 0, 9, 9, 1));
    scene.add(kit.instances(unit, kit.basic({ map: tx.pool, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: night ? 0.34 : 0.16 }), pools));
    for (const lp of L.lamps) lights.push({ position: lp.head.clone(), color: [1.0, 0.8, 0.55], intensity: night ? 1 : 0.55, coreDeg: 0.16 });
  }
  if (dark) lights.push({ position: L.signal.clone(), color: [0.25, 1, 0.6], intensity: night ? 0.7 : 0.4, coreDeg: 0.1 });

  // ---------- things that move (motion.js): cars, people, palm fronds; posed by animate(t) ----------
  // Moving parts never cast into the shadow maps (those are drawn once, for the still street); each has its own soft
  // contact shadow that moves with it. Their instances are re-posed every motion frame, so they are never culled.
  const moving = (geo, mat, count, colors = null) => {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, count));
    im.count = count; im.frustumCulled = false; im.receiveShadow = true;
    if (colors) colors.forEach((c, i) => im.setColorAt(i, c));
    kit.track(im); scene.add(im);
    return im;
  };
  const NC = MOVING_CARS.length;
  const car = {
    paint: moving(L.carModel.paint, std({ color: col('#ffffff'), roughness: 0.28, metalness: 0.55, envMapIntensity: 1.2 }), NC, MOVING_CARS.map((c) => col(P.cars[c.paint % P.cars.length]))),
    glass: moving(L.carModel.glass, M.carGlass, NC),
    head: moving(L.carModel.head, M.headLamp, NC),
    tail: moving(L.carModel.tail, M.tailLamp, NC),
    tyres: moving(L.carModel.tyres, std({ color: col('#141516'), roughness: 0.85 }), NC),
    rims: moving(L.carModel.rims, std({ color: col('#b9bdc1'), roughness: 0.25, metalness: 0.9 }), NC),
  };
  // Car lamps after dark: the lamps facing the viewer (head lamps of oncoming cars, tail lamps of cars driving away) are
  // halo sources for the optics, exactly like the still lamps; oncoming head lamps also light the road ahead of them.
  const ONCOMING = MOVING_CARS.map((c) => LANES[c.lane].dir > 0);
  const oncoming = (c) => ONCOMING[MOVING_CARS.indexOf(c)];
  const carLamps = [];
  if (dark) {
    MOVING_CARS.forEach((c, i) => {
      for (const s of [-1, 1]) {
        const lt = oncoming(c)
          ? { position: new THREE.Vector3(), color: [1, 0.97, 0.9], intensity: night ? 1.4 : 0.8, coreDeg: 0.22 }
          : { position: new THREE.Vector3(), color: [1, 0.12, 0.08], intensity: night ? 0.5 : 0.3, coreDeg: 0.14 };
        lights.push(lt); carLamps.push({ i, s, lt, full: lt.intensity, on: ONCOMING[i] });
      }
    });
  }
  const beams = dark ? moving(unit, kit.basic({ map: tx.pool, color: col('#fff4e2'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: night ? 0.3 : 0.12 }), MOVING_CARS.filter(oncoming).length) : null;
  if (beams) beams.receiveShadow = false;

  // people: every figure from the same few shapes, coloured per person (clothes, skin, hair)
  const SKIN = ['#c89a78', '#8d5f43', '#e0b79a'], HAIR = ['#1b1612', '#3a2a1e', '#5a5550'];
  const ROBES = ['#f1efe9', '#e9e3d6', '#1d1d22', '#26282e'], COVERS = ['#efeee9', '#f2efe6', '#1d1d22', '#26282e'];
  const SHIRTS = ['#e8e4dc', '#8a3b2a', '#2f5d7c', '#c9a46a', '#4b5a3b', '#7a7f86', '#d9d4ca'], TROUSERS = ['#2b2f38', '#5b5246', '#30425e', '#8a8170'], SHOES = ['#1a1a1c', '#6b5240'];
  const parts = { round: [], limb: [], torso: [], robe: [], drape: [], foot: [] }; // colours per instance, in pose order
  for (const p of PEOPLE) {
    const skin = col(SKIN[p.skin]), c = p.cloth;
    const robe = col(ROBES[c % 4]), cover = col(COVERS[c % 4]);
    const shirt = col(SHIRTS[c % 7]), trousers = col(TROUSERS[(c >> 3) % 4]), shoe = col(SHOES[(c >> 5) % 2]);
    const sleeve = p.robe ? robe : shirt;
    parts.round.push(skin, p.robe ? cover : col(HAIR[p.hair])); // head, hair or head cover
    parts.limb.push(skin); // neck
    for (let j = 0; j < 2; j++) { parts.limb.push(sleeve, sleeve); parts.round.push(skin); } // upper arm, forearm, hand
    if (p.robe) { parts.robe.push(robe); parts.drape.push(cover); } else parts.torso.push(shirt);
    for (let j = 0; j < 2; j++) { if (!p.robe) parts.limb.push(trousers, trousers); parts.foot.push(shoe); } // thigh, shin, shoe
  }
  const fig = {};
  for (const k of Object.keys(parts)) fig[k] = moving(L.figure[k], std({ color: col('#ffffff'), roughness: k === 'round' ? 0.7 : 0.88 }), parts[k].length, parts[k]);
  const blobs = moving(unit, kit.basic({ map: tx.blob, transparent: true, depthWrite: false, opacity: night ? 0.5 : 0.62 }), NC + PEOPLE.length);
  blobs.receiveShadow = false;

  const B = new THREE.Matrix4(), J = new THREE.Matrix4(), R = new THREE.Matrix4(), S = new THREE.Matrix4(), m = new THREE.Matrix4();
  const qy = new THREE.Quaternion(), qf = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const Y = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const idx = {};
  const set = (k, mm) => fig[k].setMatrixAt(idx[k]++, mm);
  // a limb hanging from joint (x, y, z) of the figure, swung forward by angle a (radians), length l, thickness d;
  // returns the far joint (y, z)
  // (the far joint goes into the scratch pair `jt`: posing allocates nothing per frame)
  const jt = [0, 0];
  const limb = (k, x, y, z, a, l, d) => {
    m.copy(B).multiply(J.makeTranslation(x, y, z)).multiply(R.makeRotationX(a)).multiply(S.makeScale(d, l, d)); set(k, m);
    jt[0] = y - l * Math.cos(a); jt[1] = z - l * Math.sin(a);
    return jt;
  };
  const blob = (n, x, y, z, sx, sz) => { m.compose(v.set(x, y, z), qf, sc.set(sx, sz, 1)); blobs.setMatrixAt(n, m); };
  // Proportions of a 1.75 m figure, scaled to each stature: hip joints 0.93 m, shoulders 1.43 m, head 0.22 m tall.
  const LEG = [0.44, 0.42];
  const SIDES = [-1, 1]; // left, right
  const FIG_KEYS = Object.keys(fig), CAR_KEYS = Object.keys(car);
  const q = {}, at = {}, th = [0, 0], kn = [0, 0];
  function posePeople(t) {
    for (let n = 0; n < FIG_KEYS.length; n++) idx[FIG_KEYS[n]] = 0;
    for (let i = 0; i < PEOPLE.length; i++) {
      const p = PEOPLE[i];
      personAt(i, t, q);
      const k = p.height / 1.75;
      const s = Math.sin(2 * Math.PI * q.phase), c = Math.cos(2 * Math.PI * q.phase), w = q.swing;
      th[0] = 0.42 * s * w; th[1] = -0.42 * s * w; // thighs (left, right)
      kn[0] = w * (0.08 + 0.55 * Math.max(0, c)); kn[1] = w * (0.08 + 0.55 * Math.max(0, -c)); // the swinging leg bends at the knee
      const ext0 = LEG[0] * Math.cos(th[0]) + LEG[1] * Math.cos(th[0] - kn[0]), ext1 = LEG[0] * Math.cos(th[1]) + LEG[1] * Math.cos(th[1] - kn[1]);
      const drop = LEG[0] + LEG[1] - Math.max(ext0, ext1); // the standing foot stays on the ground
      const ground = q.z < JUNCTION.near && q.z > JUNCTION.far ? -E : WALK_Y; // crossing the side street: road level
      B.compose(v.set(q.x + q.sway, ground - drop * k, q.z), qy.setFromAxisAngle(Y, q.heading), sc.set(k, k, k));
      m.copy(B).multiply(J.makeTranslation(0, 1.64, 0)).multiply(S.makeScale(0.078, 0.112, 0.095)); set('round', m); // head
      if (p.robe) m.copy(B).multiply(J.makeTranslation(0, 1.665, 0.008)).multiply(S.makeScale(0.094, 0.122, 0.106)); // head cover
      else m.copy(B).multiply(J.makeTranslation(0, 1.672, 0.012)).multiply(S.makeScale(0.082, 0.096, 0.098)); // hair
      set('round', m);
      limb('limb', 0, 1.57, 0.005, 0, 0.12, 0.1); // neck
      // arms swing against the legs; the elbow bends a little more on the forward swing
      for (let j = 0; j < 2; j++) {
        const sx = SIDES[j], fwd = j ? -s : s;
        const sh = -0.32 * fwd * w;
        limb('limb', sx * 0.19, 1.43, 0, sh, 0.29, 0.092);
        const ey = jt[0], ez = jt[1];
        const fa = sh + 0.18 + 0.22 * w * Math.max(0, -fwd);
        limb('limb', sx * 0.195, ey, ez, fa, 0.25, 0.076);
        const wy = jt[0], wz = jt[1];
        m.copy(B).multiply(J.makeTranslation(sx * 0.195, wy - 0.045 * Math.cos(fa), wz - 0.045 * Math.sin(fa))).multiply(R.makeRotationX(fa)).multiply(S.makeScale(0.038, 0.07, 0.03));
        set('round', m); // hand
      }
      if (p.robe) {
        m.copy(B).multiply(J.makeTranslation(0, 0.07, 0)).multiply(S.makeScale(0.2, 1.43, 0.135)); set('robe', m);
        m.copy(B).multiply(J.makeTranslation(0, 1.36, 0.03)).multiply(S.makeScale(0.1, 0.32, 0.098)); set('drape', m);
      } else {
        m.copy(B).multiply(J.makeTranslation(0, 0.86, 0)).multiply(S.makeScale(0.19, 0.64, 0.112)); set('torso', m);
      }
      // legs (under a robe only the shoes show) and shoes
      for (let j = 0; j < 2; j++) {
        const sx = SIDES[j], sa = th[j] - kn[j];
        let ay, az;
        if (!p.robe) {
          limb('limb', sx * 0.088, 0.93, 0, th[j], LEG[0], 0.14);
          limb('limb', sx * 0.09, jt[0], jt[1], sa, LEG[1], 0.106);
          ay = jt[0]; az = jt[1];
        } else {
          ay = 0.93 - LEG[0] * Math.cos(th[j]) - LEG[1] * Math.cos(sa);
          az = -LEG[0] * Math.sin(th[j]) - LEG[1] * Math.sin(sa);
        }
        const fa = Math.max(-0.35, Math.min(0.5, sa * 0.6));
        m.copy(B).multiply(J.makeTranslation(sx * 0.09, ay - 0.035, az)).multiply(R.makeRotationX(fa)).multiply(J.makeTranslation(0, 0, -0.06)).multiply(S.makeScale(0.096, 0.07, 0.25));
        set('foot', m);
      }
      blob(NC + i, q.x + q.sway, ground + 0.012, q.z, 0.75, 0.75);
    }
    for (let n = 0; n < FIG_KEYS.length; n++) fig[FIG_KEYS[n]].instanceMatrix.needsUpdate = true;
  }

  const carM = MOVING_CARS.map(() => new THREE.Matrix4()), qb = new THREE.Quaternion();
  // Lamp halos are drawn over the picture (no depth test), so a lamp is faded out where the car itself cannot be seen:
  // in the side street behind the corner buildings (the line from the viewer past the corner, CORNER_FADE m wide) and
  // over the last ROUTE_FADE m at the far end of a route, where cars appear and disappear in the haze.
  const CORNER_FADE = 1.2, ROUTE_FADE = 30;
  const lampVis = (x, z) => {
    let f = Math.min(1, Math.max(0, (z - FAR_Z) / ROUTE_FADE));
    if (z > JUNCTION.far && z < JUNCTION.near + 0.5) { // in the side street: hidden beyond the corner building's edge
      const edge = (x < 0 ? -FACADE.left : FACADE.right) * (-z / -JUNCTION.near);
      f *= Math.min(1, Math.max(0, (edge - Math.abs(x)) / CORNER_FADE));
    }
    return f;
  };
  function poseCars(t) {
    let beam = 0;
    for (let i = 0; i < NC; i++) {
      const c = MOVING_CARS[i], body = CAR_BODIES[c.body], sl = body[0], sh = body[1], sw = body[2];
      carAt(i, t, at);
      m.compose(v.set(at.x, -E, at.z), qy.setFromAxisAngle(Y, at.yaw), sc.set(sl, sh, sw));
      for (let n = 0; n < CAR_KEYS.length; n++) car[CAR_KEYS[n]].setMatrixAt(i, m);
      carM[i].copy(m);
      // contact shadow: 2.3 m x 5 m along the car's heading
      blobs.setMatrixAt(i, J.makeTranslation(at.x, -E + 0.012, at.z).multiply(R.makeRotationY(Math.atan2(-at.fx, -at.fz))).multiply(S.makeRotationX(-Math.PI / 2)).multiply(B.makeScale(2.3 * sw, 5.0 * sl, 1)));
      if (beams && at.oncoming) { // the lit patch of road ahead of an oncoming car, along its heading
        const ahead = 2.3 * sl + 6.5;
        m.compose(v.set(at.x + at.fx * ahead, -E + 0.016, at.z + at.fz * ahead), qb.setFromAxisAngle(Y, Math.atan2(-at.fx, -at.fz)).multiply(qf), sc.set(3.4, 11, 1));
        beams.setMatrixAt(beam++, m);
      }
    }
    for (let n = 0; n < CAR_KEYS.length; n++) car[CAR_KEYS[n]].instanceMatrix.needsUpdate = true;
    if (beams) beams.instanceMatrix.needsUpdate = true;
    // lamps facing the viewer: head lamps of oncoming cars, tail lamps of cars driving away (car model coordinates)
    for (let n = 0; n < carLamps.length; n++) {
      const cl = carLamps[n], lt = cl.lt;
      if (cl.on) lt.position.set(2.36, 0.66, cl.s * 0.62); else lt.position.set(-2.38, 0.78, cl.s * 0.64);
      lt.position.applyMatrix4(carM[cl.i]);
      lt.intensity = cl.full * lampVis(lt.position.x, lt.position.z);
    }
  }

  const SWAYING = [[fronds, L.inst.frond, L.sway.frond], [dead, L.inst.dead, L.sway.dead]].filter((g) => g[0]);
  function poseFronds(t) {
    for (let g = 0; g < SWAYING.length; g++) {
      const im = SWAYING[g][0], base = SWAYING[g][1], list = SWAYING[g][2];
      for (let n = 0; n < list.length; n++) {
        const f = list[n], a = swayAt(f.k, f.j, t);
        m.makeTranslation(f.p.x, f.p.y, f.p.z).multiply(R.makeRotationZ(a)).multiply(J.makeTranslation(-f.p.x, -f.p.y, -f.p.z)).multiply(base[n]);
        im.setMatrixAt(n, m);
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }
  /** Pose everything that moves for scene time t (seconds). Pure in t: the same t always gives the same pose. */
  function animate(t) {
    poseCars(t);
    posePeople(t);
    poseFronds(t);
    blobs.instanceMatrix.needsUpdate = true;
  }
  animate(0);

  // ---------- overhead direction sign: the far reading target (size and place as before) ----------
  const sign = new THREE.Group();
  const signTex = signTexture(kit, T);
  const panel = kit.mesh(new THREE.PlaneGeometry(4.6, 1.62), std({ map: signTex, roughness: 0.55, emissive: col('#ffffff'), emissiveMap: signTex, emissiveIntensity: P.signGlow, fog: false }));
  panel.position.set(2.2, 0, 0.18); sign.add(panel);
  const target = kit.mesh(new THREE.PlaneGeometry(4.6, 1.62), kit.basic({}));
  target.position.copy(panel.position); target.visible = false; sign.add(target);
  const galv = std({ color: col('#9aa1a6'), roughness: 0.42, metalness: 0.85 });
  const backPlate = kit.mesh(new THREE.BoxGeometry(4.66, 1.68, 0.06), galv, { cast: true }); backPlate.position.set(2.2, 0, 0.12); sign.add(backPlate);
  const POST_X = [-5.2, 6.0];
  for (const px of POST_X) {
    const p = kit.mesh(new THREE.CylinderGeometry(0.16, 0.18, 6.6, 14), galv, { cast: true }); p.position.set(px, -1.85, 0); sign.add(p);
    const base = kit.mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.25, 14), M.kerb, { cast: true, receive: true }); base.position.set(px, -5.0, 0); sign.add(base);
  }
  // a box truss behind the sign carries it between the posts
  const span = POST_X[1] - POST_X[0], mid = (POST_X[0] + POST_X[1]) / 2, TH = 1.1, step = 0.7;
  const chord = kit.geo(new THREE.CylinderGeometry(0.06, 0.06, span, 10));
  for (const y of [TH / 2, -TH / 2]) for (const zz of [-0.12, -0.7]) { const ch = kit.mesh(chord, galv, { cast: true }); ch.rotation.z = Math.PI / 2; ch.position.set(mid, y, zz); sign.add(ch); }
  const diag = [];
  for (let i = 0; i < Math.floor(span / step); i++) for (const zz of [-0.12, -0.7]) diag.push(mtx(POST_X[0] + step / 2 + i * step, 0, zz, 0, 0, (i % 2 ? 1 : -1) * Math.atan2(step, TH), 1, Math.hypot(step, TH), 1));
  sign.add(kit.instances(kit.geo(new THREE.CylinderGeometry(0.03, 0.03, 1, 6)), galv, diag, { cast: true }));
  sign.position.set(0.6, -E + 5.0, -15);
  scene.add(sign);

  return { scene, lights, target, animate };
}
