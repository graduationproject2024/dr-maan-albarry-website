// Vision simulator — the three depth layers drawn with three.js (procedural: no image or model downloads).
//   distance     : a city street seen from a café terrace — shopfronts, flats with balconies and air-conditioning units,
//                  date palms, street lamps, cars, a signal-controlled crossing, an overhead direction sign (the far
//                  reading target, 15 m) and a hazy skyline (6 m and beyond in the optics model)
//   intermediate : a laptop on the café table with a cup beside it (65 cm — a desk screen or a car dashboard distance)
//   near         : a phone held in the hand (40 cm — the reading distance; it also stands in for a book page)
// All layers share ONE perspective camera, so angular sizes are physically consistent across layers and the optics
// model's blur angles convert to pixels through the same focal length. Everything is deterministic (seeded
// pseudo-random numbers); the ambient motion (Lens Lab V3) is a pure function of one scene clock (scene/motion.js,
// animate()). Composition and lighting live here; blur lives only in the optics model (optics/) and the pipeline.
//
// Lighting (2026-11-30 realism rebuild, docs/implementation/phase-2-final-closure/33_*.md): physically based
// materials lit by one procedural sky per lighting condition — the same sky is the dome seen behind the street and the
// prefiltered environment map behind every reflection — plus the sun (soft shadow maps) or, after dark, street lamps,
// lit windows and shopfronts. Albedos never change with the lighting; only the light does.
//
// buildScenes() returns `targets` (one invisible plane per layer around the object that the distance looks at:
// phone, laptop lid, road-sign panel). Their sizes and places are those of the earlier scenes, so the closer-view
// framing and the region-based tests keep measuring the same objects.
import * as THREE from 'three';
import { VIEWING } from './optics/params.js';
import { createKit, disposeTextureCache, retainCanvasCache, releaseCanvasCache, runJobs } from './scene/kit.js';
import { skyTexture, skyDome, environment } from './scene/sky.js';
import { buildStreet, prepareStreet } from './scene/street.js';
import { buildTable, prepareTable } from './scene/table.js';
import { buildPhone, preparePhone } from './scene/phone.js';
import { fontsKey, fontsComplete, loadSceneFonts } from './scene/fonts.js';
import PixelWorker from './scene/pixel-worker.js?worker&inline';

const COMMON = {
  walls: ['#ece3d2', '#dccbad', '#f3eee5', '#d2bf9f', '#e6d6ba', '#cfc7b9', '#c3ab8b', '#e9dccb'],
  fascia: ['#1f5c52', '#8a3b2a', '#1d3a5c', '#5b4a2a', '#2f2f33', '#6b2f4a'],
  awnings: ['#2f6f62', '#9c4b33', '#c79a3a', '#3d5a80'],
  cars: ['#e9e8e4', '#9da3a8', '#1f2328', '#2c4566', '#8e2a26', '#b9b09f', '#46564a', '#6f7c88'], // white, silver, black, blue, red, champagne, olive, blue-grey
  skin: '#dcaa8a',
  windowTints: ['#ffc978', '#ffe0b0', '#e9a95a', '#d6e2ff', '#ffcf8f'],
};

/** Light only: every surface keeps its colour (albedo); the sky, sun, lamps and screens change. */
const PALETTE = {
  day: {
    ...COMMON,
    sky: ['#2f6db8', '#7fb0dc', '#d9e6ee'], groundEnv: '#a89a84', sunGlow: '#fff4dd', cloudColor: '#ffffff', clouds: 0.85, cloudSeed: 3,
    glow: 0.9, discRad: 0.012, discColor: '#fffaf0', discGain: 1.6, stars: false,
    sun: { color: '#fff1dc', intensity: 3.1, dir: [-0.42, 0.7, 0.58] },
    hemi: { sky: '#bdd5ee', ground: '#8f816e', intensity: 0.75 }, env: 0.55, skyGain: 1,
    fog: { color: '#c3d4e0', density: 0.0019 },
    windowsLit: false, windowGain: 1, shopGlow: 0.18, lampsOn: false, lampGain: 1, signalGain: 0.9, signGlow: 0.06,
    carLamp: { head: 0.85, tail: 0.5 },
    mid: { hemi: 0.75, key: 1.25, keyColor: '#fff3e2', keyDir: [-0.5, 1.0, 0.35], env: 0.7, lamp: 0, screenGlow: 0 },
    near: { hemi: 0.7, key: 1.4, keyColor: '#fff3e2', keyDir: [-0.6, 0.9, 0.7], env: 0.7, screenGlow: 0 },
    screen: 1.0,
  },
  dusk: {
    ...COMMON,
    sky: ['#1f2a57', '#7d5d86', '#f3a467'], groundEnv: '#3a302d', sunGlow: '#ffb070', cloudColor: '#e79a83', clouds: 0.6, cloudSeed: 5,
    glow: 1.1, discRad: 0.0, discColor: '#ffd0a0', discGain: 1, stars: false,
    sun: { color: '#ffae6e', intensity: 1.15, dir: [-0.62, 0.11, -0.78] },
    hemi: { sky: '#7c7ea8', ground: '#3f3430', intensity: 0.42 }, env: 0.45, skyGain: 1,
    fog: { color: '#8a7183', density: 0.0024 },
    windowsLit: true, windowGain: 0.9, shopGlow: 0.6, lampsOn: true, lampGain: 1.4, signalGain: 1.3, signGlow: 0.2,
    carLamp: { head: 1.6, tail: 1.3 },
    mid: { hemi: 0.45, key: 0.55, keyColor: '#ffbf8a', keyDir: [-0.6, 0.5, -0.6], env: 0.5, lamp: 1.6, screenGlow: 0.015 },
    near: { hemi: 0.42, key: 0.6, keyColor: '#ffc290', keyDir: [-0.6, 0.6, 0.4], env: 0.5, screenGlow: 0.004 },
    screen: 0.88,
  },
  night: {
    ...COMMON,
    sky: ['#03060e', '#0a1226', '#1e2538'], groundEnv: '#16120f', sunGlow: '#9fb4d8', cloudColor: '#2a3045', clouds: 0.35, cloudSeed: 9,
    glow: 0.05, discRad: 0.0045, discColor: '#e8ecf4', discGain: 1.2, stars: true,
    sun: { color: '#9fb4d8', intensity: 0.08, dir: [0.42, 0.62, -0.66] },
    hemi: { sky: '#2a3552', ground: '#16110d', intensity: 0.16 }, env: 0.3, skyGain: 1,
    fog: { color: '#141a28', density: 0.0026 },
    windowsLit: true, windowGain: 1.0, shopGlow: 0.9, lampsOn: true, lampGain: 1.9, signalGain: 1.6, signGlow: 0.32,
    carLamp: { head: 2.2, tail: 1.7 },
    mid: { hemi: 0.16, key: 0.18, keyColor: '#ffc78f', keyDir: [-0.4, 1.0, -0.3], env: 0.3, lamp: 2.6, screenGlow: 0.03 },
    near: { hemi: 0.18, key: 0.35, keyColor: '#ffc690', keyDir: [-0.5, 0.8, 0.2], env: 0.3, screenGlow: 0.008 },
    screen: 0.72,
  },
};

const TEXT = {
  ar: {
    signTop: 'وسط المدينة', signBottom: '٣ كم',
    url: 'madina-weekly.example', site: 'أسبوعية المدينة', nav: ['الطقس', 'الفعاليات', 'الأسواق'],
    headline: ['عطلة نهاية الأسبوع', 'في البلدة القديمة'],
    paragraph: ['أسواق وموسيقى وأمسيات', 'طويلة على الواجهة البحرية.'],
    sub: 'ماذا تفعل يوم الجمعة؟',
    more: ['يفتح السوق القديم الساعة ٩ صباحاً يومي الجمعة والسبت.', 'جولات مشي مجانية تنطلق من برج الساعة كل ساعة.'],
    phoneTime: '٩:٤١', contact: 'سارة', online: 'متصلة الآن', today: 'اليوم', compose: 'رسالة',
    chat: [[false, 'هل ما زلنا على موعد القهوة اليوم؟'], [true, 'نعم! أراكِ الساعة ٥:٣٠ في المقهى على الزاوية.'], [false, 'رائع، سأحجز طاولة في الخارج.'], [true, 'ممتاز، سأحضر معي الكتاب الذي حدثتكِ عنه.'], [false, 'شكراً! لا تتأخر، المقهى يزدحم بعد السادسة.']],
    shops: ['صيدلية', 'مخبز', 'بصريات', 'مقهى', 'زهور', 'كتب'],
    dir: 'rtl', font: '"VSim Arabic", "IBM Plex Sans Arabic", "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif',
  },
  en: {
    signTop: 'City Centre', signBottom: '3 km',
    url: 'cityweekly.example', site: 'City Weekly', nav: ['Weather', 'Events', 'Markets'],
    headline: ['A weekend in', 'the old town'],
    paragraph: ['Markets, music and long', 'evenings by the water.'],
    sub: 'What to do on Friday',
    more: ['The old market opens at 9 am on Friday and Saturday.', 'Free walking tours leave from the clock tower every hour.'],
    phoneTime: '9:41', contact: 'Sara', online: 'online', today: 'Today', compose: 'Message',
    chat: [[false, 'Are we still on for coffee today?'], [true, 'Yes! See you at 5:30 at the corner café.'], [false, "Great, I'll book a table outside."], [true, "Perfect. I'll bring the book I told you about."], [false, 'Thanks! Come early, it gets busy after six.']],
    shops: ['Pharmacy', 'Bakery', 'Optician', 'Café', 'Flowers', 'Books'],
    dir: 'ltr', font: '"VSim Sans", "IBM Plex Sans", "Segoe UI", system-ui, sans-serif',
  },
};

export { fontsKey, fontsComplete, loadSceneFonts };
export { retainCanvasCache, releaseCanvasCache };

export function createCamera(aspect) {
  const cam = new THREE.PerspectiveCamera(VIEWING.vFovDeg, aspect, 0.05, 1200);
  cam.position.set(0, 0, 0);
  cam.lookAt(0, 0, -1);
  return cam;
}

/**
 * Make, in short slices, everything slow that buildScenes() would make for the same arguments (procedural pictures,
 * the street layout, the sky's environment map), so the build that follows is quick and the page stays responsive
 * (PF-01, 2026-12-03). The finished pictures and values are the ones the build would have made itself; nothing about
 * the picture depends on how the work was sliced. Resolves false when abandoned (alive() returned false).
 * pause(): resolves when the next slice may run (the caller yields to the page there).
 */
export async function prepareScenes({ lighting = 'day', lang = 'en', renderer = null, cache = null, fontKey = fontsKey(lang), detail = 'full', pause, alive = () => true, budgetMs = 24 }) {
  if (!cache) return true;
  const P = PALETTE[lighting] || PALETTE.day;
  const T = TEXT[lang] || TEXT.en;
  const L = lighting in PALETTE ? lighting : 'day';
  const jobs = [];
  const kit = createKit(cache, { fontKey, jobs });
  const opts = { lighting, lang, detail };
  skyTexture(kit, P, { w: 1024, h: 512, key: `sky|${L}` });
  prepareStreet(kit, P, T, opts);
  prepareTable(kit, P, T, opts);
  preparePhone(kit, P, T, opts);
  const pool = jobs.some((j) => j.worker) ? pixelWorker() : null;
  let done;
  try { done = await runJobs(jobs, cache, { budgetMs, pause, alive, compute: pool && pool.compute }); } finally { if (pool) pool.close(); }
  if (!done) return false;
  if (!renderer || cache.has(`env|${L}`)) return true;
  // the environment map is prefiltered on the GPU from the sky picture, in a slice of its own
  await pause();
  if (!alive()) return false;
  const k2 = createKit(cache, { fontKey });
  environment(k2, renderer, skyTexture(k2, P, { w: 1024, h: 512, key: `sky|${L}` }), L);
  return true;
}

/**
 * The picture worker for one first build: compute({ kind, w, h, args }) → Promise of RGBA bytes, or null on any failure
 * (the page then makes that picture itself, with the same functions, so the picture is the same). No worker
 * (unsupported, blocked): null. A watchdog gives up on a worker that stops answering: while a picture is awaited and
 * nothing has come back for WORKER_WATCHDOG_MS, the worker is terminated and every waiting picture falls back to the
 * page (review 2026-12-05: a worker that never replied left the loading note up for good).
 */
export const WORKER_WATCHDOG_MS = 3000;
function pixelWorker() {
  let w;
  try { w = new PixelWorker(); } catch { return null; }
  const waiting = new Map();
  let next = 0, dead = false, timer = null;
  const stopTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const give = (id, data) => { const r = waiting.get(id); if (r) { waiting.delete(id); r(data); } };
  const failAll = () => { for (const r of waiting.values()) r(null); waiting.clear(); };
  const kill = () => {
    if (dead) return;
    dead = true; stopTimer(); failAll();
    try { w.terminate(); } catch { /* already gone */ }
  };
  const arm = () => { stopTimer(); if (!dead && waiting.size) timer = setTimeout(kill, WORKER_WATCHDOG_MS); };
  w.onmessage = (e) => { const { id, data } = e.data || {}; give(id, data || null); arm(); };
  w.onerror = kill;
  w.onmessageerror = kill;
  return {
    compute(spec) {
      if (dead) return Promise.resolve(null);
      return new Promise((resolve) => {
        const id = next++;
        waiting.set(id, resolve);
        try { w.postMessage({ id, ...spec }); } catch { kill(); return; }
        if (!timer) arm();
      });
    },
    close() { kill(); },
  };
}

/**
 * Build the three layer scenes for a lighting condition and language.
 * renderer (optional): used once to prefilter the sky into the environment map (without it, materials are lit by
 * the sun / lamps and the sky light only).
 * cache (optional Map): textures and environment maps kept across rebuilds; free it with disposeCache(cache).
 * fontKey (optional): fontsKey(lang) at build time (lettered pictures are cached under it).
 * detail: 'full' (default) or 'lite' (phones: the large per-pixel ground and table textures at half size). Chosen once
 * per simulator from the device class, so a given device always draws the same picture.
 * Returns { scenes: {distance, intermediate, near}, targets, lights: [{position, color, intensity, coreDeg}], fontKey, dispose }.
 */
export function buildScenes({ lighting = 'day', lang = 'en', aspect = 1.6, renderer = null, cache = null, fontKey = fontsKey(lang), detail = 'full' }) {
  const P = PALETTE[lighting] || PALETTE.day;
  const T = TEXT[lang] || TEXT.en;
  const kit = createKit(cache, { fontKey });
  const L = lighting in PALETTE ? lighting : 'day';
  const sky = skyTexture(kit, P, { w: 1024, h: 512, key: `sky|${L}` });
  const env = environment(kit, renderer, sky, L);
  const opts = { lighting, lang, aspect, detail };
  const far = buildStreet(kit, P, T, opts);
  far.scene.add(skyDome(kit, sky, P.skyGain));
  const mid = buildTable(kit, P, T, opts);
  const near = buildPhone(kit, P, T, opts);
  for (const [s, k] of [[far.scene, P.env], [mid.scene, P.mid.env], [near.scene, P.near.env]]) {
    s.background = null;
    s.environment = env;
    s.environmentIntensity = k;
  }
  const moved = { distance: true, intermediate: false, near: false }; // reused: animate() allocates nothing
  return {
    scenes: { distance: far.scene, intermediate: mid.scene, near: near.scene },
    targets: { distance: far.target, intermediate: mid.target, near: near.target },
    lights: far.lights,
    fontKey,
    /**
     * Pose the scene for scene time t (seconds; motion.js). Returns which layers look different from before: the street
     * moves continuously, the phone's conversation changes in steps, the laptop does not change.
     */
    animate(t) {
      far.animate(t);
      moved.near = near.animate(t);
      return moved;
    },
    dispose() {
      // shadow-casting lights own a shadow-map render target each: free it with the scene (it is not a kit resource)
      for (const sc of [far.scene, mid.scene, near.scene]) sc.traverse((o) => { if (o.isLight && typeof o.dispose === 'function') o.dispose(); });
      kit.dispose();
    },
    get counts() { return kit.counts; },
  };
}

/** Free a texture cache given to buildScenes (simulator destroyed, or its WebGL context lost). */
export const disposeCache = disposeTextureCache;
