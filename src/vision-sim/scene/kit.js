// Vision simulator scene kit: resource tracking, seeded randomness and procedural canvas textures.
// Everything the scene modules create goes through a kit, so one dispose() frees every geometry, material and texture
// (repeated mount / destroy and lighting / language rebuilds must not leak GPU memory). Deterministic: no Math.random,
// no time. Original procedural content only (no downloaded images or models).
import * as THREE from 'three';
import { seeded, valueNoise, fbm, fill, PIXELS } from './pixels.js';

export { seeded, valueNoise, fbm };

export const DEG = Math.PI / 180;

// Texture pictures are drawn on CPU-backed canvases (willReadFrequently). On the Pixel 10 (PowerVR D-Series, Chrome 152)
// GPU-backed 2D canvases made in quantity come out silently blank: no contextlost event, the upload works, the picture
// is empty (signs, screens and shop names showed black; doc 32). The canvas is only read once, by the texture upload.
export const PICTURE_2D = Object.freeze({ willReadFrequently: true });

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
 * Make the pictures and values listed by a prepare-mode kit (createKit(cache, { jobs })), giving the page back every
 * `budgetMs` (PF-01: the scene build used to be one task of several seconds on a phone). `pause()` resolves when the
 * next slice may run; `alive()` returning false abandons the work (simulator destroyed). Slicing never changes a
 * result: each picture or value is stored only when complete, exactly as the build itself would have made it.
 */
export async function runJobs(jobs, cache, { budgetMs = 24, pause, alive = () => true, compute = null } = {}) {
  // pictures the worker can make are all asked for at once, so it works while the page makes the others
  if (compute) for (const job of jobs) if (job.worker) job.pre = Promise.resolve(compute(job.worker)).catch(() => null);
  // the page makes its own pictures first and collects the worker's last, so neither waits for the other
  if (compute) jobs = [...jobs.filter((j) => !j.pre), ...jobs.filter((j) => j.pre)];
  let t0 = performance.now();
  const slice = async () => {
    if (performance.now() - t0 < budgetMs) return true;
    await pause();
    t0 = performance.now();
    return alive();
  };
  for (const job of jobs) {
    if (!(await slice())) return false;
    if (job.canvas) {
      if (CANVAS_CACHE.has(job.canvas)) continue;
      const c = document.createElement('canvas');
      c.width = job.w; c.height = job.h;
      const pre = job.pre ? await job.pre : null;
      if (!alive()) return false;
      const it = job.draw(c.getContext('2d', PICTURE_2D), job.w, job.h, c, pre || undefined);
      if (it && typeof it.next === 'function') {
        while (!it.next().done) if (!(await slice())) return false;
      }
      remember(job.canvas, c);
    } else if (job.cached && cache && !cache.has(job.cached)) {
      const it = job.make();
      let v = it;
      if (it && typeof it.next === 'function' && typeof it[Symbol.iterator] === 'function') {
        let r;
        while (!(r = it.next()).done) if (!(await slice())) { return false; }
        v = r.value;
      }
      // a rebuild during the slices (a tap on lighting or a scenario) may have made and stored it meanwhile: keep
      // that one (it is in use) and free this copy
      if (v && cache.has(job.cached)) { if (v !== cache.get(job.cached) && typeof v.dispose === 'function') v.dispose(); } else if (v) cache.set(job.cached, v);
    }
  }
  return true;
}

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

/** Run a draw / build step to the end: generator functions (sliceable work, see prepare jobs) are drained here. */
function finish(v) {
  if (v && typeof v.next === 'function' && typeof v[Symbol.iterator] === 'function') {
    let r;
    while (!(r = v.next()).done);
    return r.value;
  }
  return v;
}
function remember(key, c) {
  CANVAS_CACHE.set(key, c);
  if (CANVAS_CACHE.size > CANVAS_CACHE_MAX) CANVAS_CACHE.delete(CANVAS_CACHE.keys().next().value);
}

/**
 * cache: per-simulator texture cache (see above).
 * fontKey: which of the web fonts used by lettered pictures are loaded (scenes.js fontsKey()). Lettered pictures are
 * keyed by it, so a picture drawn with a fallback font is never reused once the real font is there, and the same
 * state always draws with the same fonts (the picture must not depend on when the fonts happened to arrive).
 * jobs (prepare mode, PF-01): instead of drawing, keyed pictures and cached values that do not exist yet are listed in
 * this array and nothing is returned; runJobs() then makes them in short slices before the scenes are built, so the
 * build that follows finds them ready. The pictures and values are exactly those the build would have made itself.
 */
export function createKit(cache = null, { fontKey = '', jobs = null } = {}) {
  const tex = [], geos = new Set(), mats = [], others = [];
  const listed = new Set();
  const kit = {
    /** Canvas texture drawn once. opts: { srgb = true, wrap = false, repeat: [u, v], aniso = 8, mips = true } */
    canvas(w, h, draw, opts = {}) {
      // a keyed picture is drawn once per page and reused by later rebuilds (lighting / language / resize)
      // pictures with lettering are keyed by the fonts they were drawn with (redrawn once the web fonts have arrived)
      const key = opts.key ? `${opts.key}|${w}x${h}|${opts.text ? fontKey : ''}` : null;
      if (jobs) {
        if (key && !CANVAS_CACHE.has(key) && !(cache && cache.has(`tex|${key}`)) && !listed.has(key)) { listed.add(key); jobs.push({ canvas: key, w, h, draw, worker: opts.worker || null }); }
        return null;
      }
      if (key && cache && cache.has(`tex|${key}`)) return cache.get(`tex|${key}`);
      let c = key ? CANVAS_CACHE.get(key) : null;
      if (!c) {
        c = document.createElement('canvas');
        c.width = w; c.height = h;
        finish(draw(c.getContext('2d', PICTURE_2D), w, h, c));
        if (key) remember(key, c);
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
    /** Value kept in the per-simulator cache (e.g. an environment map), made once by make() (may be a generator). */
    cached(key, make) {
      if (cache && cache.has(key)) return cache.get(key);
      if (jobs) {
        if (cache && !listed.has(key)) { listed.add(key); jobs.push({ cached: key, make }); }
        return null;
      }
      const v = finish(make());
      if (v && cache) cache.set(key, v); else if (v) others.push(v);
      return v;
    },
    /**
     * Texture from one of the pure per-pixel pictures (pixels.js PIXELS[kind]). The first build may have it made by the
     * picture worker (runJobs `compute`); the bytes are the same either way.
     */
    data(w, h, kind, args, opts = {}) {
      return kit.canvas(w, h, function* (x, W, H, c, pre) {
        const d = pre || (yield* PIXELS[kind](w, h, args));
        const img = x.createImageData(w, h);
        img.data.set(d);
        x.putImageData(img, 0, 0);
      }, { ...opts, worker: { kind, w, h, args } });
    },
    /** Per-pixel texture from fn(u, v) → [r, g, b, a] in 0…255 (u, v in [0, 1)). */
    pixels(w, h, fn, opts = {}) {
      return kit.canvas(w, h, function* (x) {
        const d = yield* fill(w, h, fn);
        const img = x.createImageData(w, h);
        img.data.set(d);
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
