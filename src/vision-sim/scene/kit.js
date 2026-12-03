// Vision simulator scene kit: resource tracking, seeded randomness and procedural canvas textures.
// Everything the scene modules create goes through a kit, so one dispose() frees every geometry, material and texture
// (repeated mount / destroy and lighting / language rebuilds must not leak GPU memory). Deterministic: no Math.random,
// no time. Original procedural content only (no downloaded images or models).
import * as THREE from 'three';

export const DEG = Math.PI / 180;

/** Deterministic pseudo-random numbers in [0, 1) (LCG). */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Rounded-rectangle path on a 2D canvas context. */
export function roundRect(x, X, Y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  x.beginPath();
  x.moveTo(X + rr, Y); x.lineTo(X + w - rr, Y); x.quadraticCurveTo(X + w, Y, X + w, Y + rr);
  x.lineTo(X + w, Y + h - rr); x.quadraticCurveTo(X + w, Y + h, X + w - rr, Y + h);
  x.lineTo(X + rr, Y + h); x.quadraticCurveTo(X, Y + h, X, Y + h - rr);
  x.lineTo(X, Y + rr); x.quadraticCurveTo(X, Y, X + rr, Y); x.closePath();
}

/** Rounded-rectangle THREE.Shape centred on the origin. */
export function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Smooth 2D value noise on a periodic lattice (tileable), deterministic per seed. */
export function valueNoise(seed, period) {
  const r = seeded(seed);
  const g = new Float32Array(period * period);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const at = (i, j) => g[((j % period + period) % period) * period + ((i % period + period) % period)];
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

/** Fractal (multi-octave) tileable noise in [0, 1]. */
export function fbm(seed, period, octaves = 4) {
  const ns = Array.from({ length: octaves }, (_, k) => valueNoise(seed + k * 101, period << k));
  return (x, y) => {
    let v = 0, a = 0.5, f = 1, n = 0;
    for (let k = 0; k < octaves; k++) { v += a * ns[k](x * f, y * f); n += a; a *= 0.5; f *= 2; }
    return v / n;
  };
}

/**
 * Static procedural pictures, drawn once and shared by every simulator on the page while at least one is mounted
 * (retainCanvasCache / releaseCanvasCache). Bounded: the oldest picture is dropped past CANVAS_CACHE_MAX entries.
 */
const CANVAS_CACHE = new Map();
const CANVAS_CACHE_MAX = 96;
let canvasCacheUsers = 0;
export function retainCanvasCache() { canvasCacheUsers++; }
/** The last simulator on the page has gone: free the cached pictures (they are rebuilt on the next mount). */
export function releaseCanvasCache() {
  canvasCacheUsers = Math.max(0, canvasCacheUsers - 1);
  if (!canvasCacheUsers) CANVAS_CACHE.clear();
}
export const canvasCacheSize = () => CANVAS_CACHE.size;

/**
 * A per-simulator texture cache (Map) keeps keyed textures, their repeat clones and the environment maps alive across
 * rebuilds (lighting, language, resize), so a rebuild re-uploads nothing it already has. Its owner disposes it with
 * disposeTextureCache() when the simulator is destroyed or its WebGL context is lost.
 */
export function disposeTextureCache(cache) {
  if (!cache) return;
  for (const t of cache.values()) { try { t.dispose(); } catch { /* ignore */ } }
  cache.clear();
}

/**
 * cache: per-simulator texture cache (see above).
 * fontKey: which of the web fonts used by lettered pictures are loaded (scenes.js fontsKey()). Lettered pictures are
 * keyed by it, so a picture drawn with a fallback font is never reused once the real font is there, and the same
 * state always draws with the same fonts (the picture must not depend on when the fonts happened to arrive).
 */
export function createKit(cache = null, { fontKey = '' } = {}) {
  const tex = [], geos = new Set(), mats = [], others = [];
  const kit = {
    /** Canvas texture drawn once. opts: { srgb = true, wrap = false, repeat: [u, v], aniso = 8, mips = true } */
    canvas(w, h, draw, opts = {}) {
      // a keyed picture is drawn once per page and reused by later rebuilds (lighting / language / resize)
      // pictures with lettering are keyed by the fonts they were drawn with (redrawn once the web fonts have arrived)
      const key = opts.key ? `${opts.key}|${w}x${h}|${opts.text ? fontKey : ''}` : null;
      if (key && cache && cache.has(`tex|${key}`)) return cache.get(`tex|${key}`);
      let c = key ? CANVAS_CACHE.get(key) : null;
      if (!c) {
        c = document.createElement('canvas');
        c.width = w; c.height = h;
        draw(c.getContext('2d'), w, h, c);
        if (key) {
          CANVAS_CACHE.set(key, c);
          if (CANVAS_CACHE.size > CANVAS_CACHE_MAX) CANVAS_CACHE.delete(CANVAS_CACHE.keys().next().value);
        }
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      t.anisotropy = opts.aniso ?? 8;
      if (opts.wrap || opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
      if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
      if (opts.mips === false) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
      if (key && cache) { t.userData.cacheKey = key; cache.set(`tex|${key}`, t); } else tex.push(t);
      return t;
    },
    /** Value kept in the per-simulator cache (e.g. an environment map), made once by make(). */
    cached(key, make) {
      if (cache && cache.has(key)) return cache.get(key);
      const v = make();
      if (v && cache) cache.set(key, v); else if (v) others.push(v);
      return v;
    },
    /** Per-pixel texture from fn(u, v) → [r, g, b, a] in 0…255 (u, v in [0, 1)). */
    pixels(w, h, fn, opts = {}) {
      return kit.canvas(w, h, (x) => {
        const img = x.createImageData(w, h);
        const d = img.data;
        const out = [0, 0, 0, 255];
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          out[3] = 255;
          fn(i / w, j / h, out, i, j);
          const k = (j * w + i) * 4;
          d[k] = out[0]; d[k + 1] = out[1]; d[k + 2] = out[2]; d[k + 3] = out[3];
        }
        x.putImageData(img, 0, 0);
      }, opts);
    },
    clone(t, repeat) {
      const ck = t.userData.cacheKey && cache ? `clone|${t.userData.cacheKey}|${repeat ? repeat.map((n) => n.toFixed(3)).join(',') : ''}` : null;
      if (ck && cache.has(ck)) return cache.get(ck);
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      if (repeat) c.repeat.set(repeat[0], repeat[1]);
      c.needsUpdate = true;
      if (ck) cache.set(ck, c); else tex.push(c);
      return c;
    },
    track(o) { others.push(o); return o; },
    geo(g) { geos.add(g); return g; },
    mat(m) { mats.push(m); return m; },
    std(o) { return kit.mat(new THREE.MeshStandardMaterial(o)); },
    phys(o) { return kit.mat(new THREE.MeshPhysicalMaterial(o)); },
    basic(o) { return kit.mat(new THREE.MeshBasicMaterial(o)); },
    mesh(g, m, { cast = false, receive = false, shared = false } = {}) {
      if (!shared) geos.add(g); // shared geometries belong to the cache (see cached())
      const o = new THREE.Mesh(g, m);
      o.castShadow = cast; o.receiveShadow = receive;
      return o;
    },
    /** InstancedMesh from a list of Matrix4 (and optional colours). */
    instances(g, m, matrices, { cast = false, receive = false, colors = null } = {}) {
      geos.add(g);
      const im = new THREE.InstancedMesh(g, m, Math.max(1, matrices.length));
      matrices.forEach((mx, i) => im.setMatrixAt(i, mx));
      im.count = matrices.length;
      if (colors) colors.forEach((c, i) => im.setColorAt(i, c));
      im.castShadow = cast; im.receiveShadow = receive;
      im.computeBoundingSphere();
      others.push(im);
      return im;
    },
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of tex) t.dispose();
      for (const o of others) if (o && typeof o.dispose === 'function') o.dispose();
      geos.clear(); mats.length = tex.length = others.length = 0;
    },
    get counts() { return { geometries: geos.size, materials: mats.length, textures: tex.length }; },
  };
  return kit;
}

/** Matrix from position, Euler rotation (x, y, z) and scale. */
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
export function mtx(px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_p.set(px, py, pz), _q, _s.set(sx, sy, sz));
}
