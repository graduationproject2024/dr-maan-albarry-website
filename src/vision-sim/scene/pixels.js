// Vision simulator — per-pixel procedural pictures (sky, road, stucco, oak) and the noise they are made from.
// Pure code (no three.js, no DOM), so the same functions run on the page and in the picture worker (pixel-worker.js):
// a picture made in either place is the same, byte for byte. Each picture is a generator that pauses every few rows
// (kit.js runJobs slices the work on the page) and returns RGBA bytes. Deterministic: seeded, no time.
// 2026-12-03 (PF-01): moved here from kit.js / sky.js / street.js / table.js without changing a value.

/** Deterministic pseudo-random numbers in [0, 1) (LCG). */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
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

/**
 * Fractal (multi-octave) tileable noise in [0, 1].
 * Power-of-two periods (every period used by the scenes) take an inlined path with bit-mask wrapping: the same lattice
 * values and the same arithmetic in the same order as valueNoise(), so the result is bit-identical, but several times
 * faster (PF-01: the per-pixel textures were the largest part of the scene build on a phone).
 */
export function fbm(seed, period, octaves = 4) {
  if (period > 0 && (period & (period - 1)) === 0) {
    const G = [], M = [], S = [];
    for (let k = 0; k < octaves; k++) {
      const p = period << k, r = seeded(seed + k * 101), g = new Float64Array(p * p);
      for (let i = 0; i < g.length; i++) g[i] = Math.fround(r()); // the Float32Array values of valueNoise()
      G.push(g); M.push(p - 1); S.push(Math.log2(p));
    }
    return (x, y) => {
      let v = 0, a = 0.5, f = 1, n = 0;
      for (let k = 0; k < octaves; k++) {
        const g = G[k], m = M[k], s = S[k];
        const X = x * f, Y = y * f;
        const i = Math.floor(X), j = Math.floor(Y), tx = X - i, ty = Y - j;
        const fx = tx * tx * (3 - 2 * tx), fy = ty * ty * (3 - 2 * ty);
        const i0 = i & m, i1 = (i + 1) & m, r0 = (j & m) << s, r1 = ((j + 1) & m) << s;
        const A = g[r0 + i0], B = g[r0 + i1], C = g[r1 + i0], D = g[r1 + i1];
        v += a * (A + (B - A) * fx + (C - A) * fy + (A - B - C + D) * fx * fy); n += a; a *= 0.5; f *= 2;
      }
      return v / n;
    };
  }
  const ns = Array.from({ length: octaves }, (_, k) => valueNoise(seed + k * 101, period << k));
  return (x, y) => {
    let v = 0, a = 0.5, f = 1, n = 0;
    for (let k = 0; k < octaves; k++) { v += a * ns[k](x * f, y * f); n += a; a *= 0.5; f *= 2; }
    return v / n;
  };
}

/** RGBA bytes from fn(u, v, out, i, j) → out = [r, g, b, a] in 0…255 (stored as a canvas stores them: clamped, rounded). */
export function* fill(w, h, fn) {
  const d = new Uint8ClampedArray(w * h * 4);
  const out = [0, 0, 0, 255];
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      out[3] = 255;
      fn(i / w, j / h, out, i, j);
      const k = (j * w + i) * 4;
      d[k] = out[0]; d[k + 1] = out[1]; d[k + 2] = out[2]; d[k + 3] = out[3];
    }
    if ((j & 7) === 7) yield;
  }
  return d;
}

/** Lime-washed stucco, 3 m per picture. */
function stucco(w, h) {
  const stuccoN = fbm(11, 8, 5);
  return fill(w, h, (u, v, o) => {
    const nz = stuccoN(u * 8, v * 8);
    const g = 236 + (nz - 0.5) * 34 - 10 * Math.max(0, Math.sin(u * 60 + nz * 4)) * (1 - v);
    o[0] = g; o[1] = g; o[2] = g - 2;
  });
}

/** 10 m × 20 m of road: parking-strip edges, double centre line, bay ticks, worn tyre tracks, aggregate speckle. */
function road(w, h) {
  const asphaltN = fbm(23, 16, 5);
  const ar = seeded(5), speck = new Float32Array(w * h);
  for (let k = 0; k < speck.length; k++) speck[k] = ar();
  return fill(w, h, (u, v, o, i, j) => {
    const xm = u * 10, zm = v * 20;
    let g = 0.36 + (asphaltN(u * 16, v * 32) - 0.5) * 0.12;
    const s = speck[j * w + i];
    if (s > 0.93) g += (s - 0.93) * 3.2; else if (s < 0.05) g -= 0.08;
    for (const c of [3.6, 6.2]) { const t = Math.abs(xm - c); if (t < 1.1 && Math.abs(t - 0.8) < 0.32) g -= 0.035; }
    g -= 0.05 * Math.max(0, 1 - Math.min(xm, 10 - xm) / 2.2);
    let paint = 0;
    const wear = 0.75 + 0.25 * asphaltN(u * 64 + 3, v * 64);
    if (Math.abs(xm - 2.05) < 0.06 || Math.abs(xm - 7.95) < 0.06) paint = 0.85 * wear;
    if (Math.abs(Math.abs(xm - 5) - 0.12) < 0.06) paint = wear;
    if ((Math.abs(xm - 0.1) < 0.05 || Math.abs(xm - 9.9) < 0.05) && (zm % 6) < 0.12) paint = 0.6;
    const base = g * 0.55;
    const c = paint ? base + (0.88 - base) * paint : base;
    o[0] = o[1] = Math.max(0, Math.min(255, c * 255)); o[2] = Math.max(0, Math.min(255, c * 255 + 2));
  });
}

/** Oiled oak with grain (the café table). */
function oak(w, h) {
  const grainN = fbm(51, 8, 4);
  const pr = seeded(3);
  const plankTone = [0, 1, 2, 3].map(() => (pr() - 0.5) * 0.08);
  return fill(w, h, (u, v, o) => {
    const n = grainN(u * 2, v * 8);
    const ring = 0.5 + 0.5 * Math.sin((v * 46 + n * 9 + Math.sin(u * 7) * 0.6) * Math.PI);
    const t = 0.86 + 0.1 * ring + plankTone[Math.floor(v * 4)] - ((v * 4) % 1 < 0.006 ? 0.35 : 0);
    o[0] = 176 * t; o[1] = 132 * t; o[2] = 92 * t;
  });
}

const toSRGB = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const byte = (c) => Math.round(255 * Math.min(1, toSRGB(Math.max(0, c))));

/**
 * The smooth sky (equirectangular; three.js convention: u = atan2(d.z, d.x) / 2π + 0.5, v = asin(d.y) / π + 0.5,
 * row 0 = zenith). S: linear colours and numbers worked out by sky.js (skyParams). Row and column terms are worked out
 * once per row / column and colours are mixed in scalars: the same expressions in the same order as the per-pixel
 * version, so every pixel keeps its value.
 */
function* sky(w, h, S) {
  const { sun, zen, mid, hor, gnd, glowC, cloudC, disc } = S;
  const horDim = hor.map((x) => x * 0.7);
  const cloud = fbm(S.cloudSeed, 8, 5);
  const d = new Uint8ClampedArray(w * h * 4);
  const cosPhi = new Float64Array(w), sinPhi = new Float64Array(w);
  for (let i = 0; i < w; i++) { const phi = (i / w - 0.5) * Math.PI * 2; cosPhi[i] = Math.cos(phi); sinPhi[i] = Math.sin(phi); }
  const clamp01 = (t) => Math.max(0, Math.min(1, t));
  const discR = disc[0] * S.discGain, discG = disc[1] * S.discGain, discB = disc[2] * S.discGain;
  for (let j = 0; j < h; j++) {
    if ((j & 7) === 7) yield;
    const el = (0.5 - (j + 0.5) / h) * Math.PI;
    const ce = Math.cos(el), dy = Math.sin(el);
    // the sky gradient (above the horizon) or the ground (below) for this row: mix(a, b, t) with t clamped to [0, 1]
    let r0, g0, b0, cv = 0, fade = 0;
    if (el >= 0) {
      const t = Math.pow(el / (Math.PI / 2), 0.55);
      const [A, B, kk] = t < 0.35 ? [hor, mid, clamp01(t / 0.35)] : [mid, zen, clamp01((t - 0.35) / 0.65)];
      r0 = A[0] + (B[0] - A[0]) * kk; g0 = A[1] + (B[1] - A[1]) * kk; b0 = A[2] + (B[2] - A[2]) * kk;
      cv = 0.9 / Math.max(0.08, Math.tan(el + 0.06));
      fade = Math.min(1, el * 9);
    } else {
      const kk = clamp01(-el * 6); // below the horizon: ground and building fronts, seen only in reflections
      r0 = horDim[0] + (gnd[0] - horDim[0]) * kk; g0 = horDim[1] + (gnd[1] - horDim[1]) * kk; b0 = horDim[2] + (gnd[2] - horDim[2]) * kk;
    }
    for (let i = 0; i < w; i++) {
      const u = i / w;
      const dx = ce * cosPhi[i], dz = ce * sinPhi[i];
      let cr = r0, cg = g0, cb = b0;
      if (el >= 0) {
        // clouds: soft fractal noise, flattened towards the horizon
        const cu = u * 8;
        let k = cloud(cu, cv) - (1 - S.clouds * 0.55);
        k = Math.max(0, Math.min(1, k * 2.6)) * fade;
        if (k > 0) { const kk = clamp01(k * 0.85); cr = cr + (cloudC[0] - cr) * kk; cg = cg + (cloudC[1] - cg) * kk; cb = cb + (cloudC[2] - cb) * kk; }
      }
      const cosA = dx * sun[0] + dy * sun[1] + dz * sun[2];
      const ang = Math.acos(Math.max(-1, Math.min(1, cosA)));
      if (el > -0.05) {
        const g = S.glow * (Math.exp(-ang * ang / 0.02) * 0.8 + Math.exp(-ang * ang / 0.35) * 0.35);
        cr = cr + glowC[0] * g; cg = cg + glowC[1] * g; cb = cb + glowC[2] * g;
      }
      if (ang < S.discRad) { cr = discR; cg = discG; cb = discB; }
      const k = (j * w + i) * 4;
      d[k] = byte(cr); d[k + 1] = byte(cg); d[k + 2] = byte(cb); d[k + 3] = 255;
    }
  }
  return d;
}

/**
 * Per-pixel brightness factors base + amp × fbm(seed, period, octaves) over the picture (sx, sy noise cells across it),
 * row by row; a picture drawn on a canvas is then multiplied by them (concrete pavers, the road sign's paint).
 */
function* grain(w, h, { seed, period, octaves, sx, sy, base, amp }) {
  const nn = fbm(seed, period, octaves);
  const F = new Float64Array(w * h);
  for (let p = 0; p < F.length; p++) {
    F[p] = base + amp * nn((p % w) / w * sx, Math.floor(p / w) / h * sy);
    if ((p & 4095) === 4095) yield;
  }
  return F;
}

/** kind → (w, h, args) → generator of RGBA bytes (grain: factors). The worker and the page call the same functions. */
export const PIXELS = { stucco, road, oak, sky, grain };
