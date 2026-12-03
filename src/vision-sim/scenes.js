// Vision simulator — the three depth layers drawn with three.js (procedural: no image or model downloads).
//   distance     : a city street seen from a café terrace — shopfronts, flats with balconies and air-conditioning units,
//                  date palms, street lamps, cars, a signal-controlled crossing, an overhead direction sign (the far
//                  reading target, 15 m) and a hazy skyline (6 m and beyond in the optics model)
//   intermediate : a laptop on the café table with a cup beside it (65 cm — a desk screen or a car dashboard distance)
//   near         : a phone held in the hand (40 cm — the reading distance; it also stands in for a book page)
// All layers share ONE perspective camera, so angular sizes are physically consistent across layers and the optics
// model's blur angles convert to pixels through the same focal length. Everything is deterministic (seeded
// pseudo-random numbers, no time-based animation). Composition and lighting live here; blur lives only in the optics
// model (optics/) and the pipeline (pipeline.js).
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
import { createKit, disposeTextureCache, retainCanvasCache, releaseCanvasCache } from './scene/kit.js';
import { skyTexture, skyDome, environment } from './scene/sky.js';
import { buildStreet } from './scene/street.js';
import { buildTable } from './scene/table.js';
import { buildPhone } from './scene/phone.js';

const COMMON = {
  walls: ['#ece3d2', '#dccbad', '#f3eee5', '#d2bf9f', '#e6d6ba', '#cfc7b9', '#c3ab8b', '#e9dccb'],
  fascia: ['#1f5c52', '#8a3b2a', '#1d3a5c', '#5b4a2a', '#2f2f33', '#6b2f4a'],
  awnings: ['#2f6f62', '#9c4b33', '#c79a3a', '#3d5a80'],
  cars: ['#e9e8e4', '#9da3a8', '#1f2328', '#2c4566', '#8e2a26'],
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

/**
 * The lettering's own font faces: the site's IBM Plex files (same URLs, so the browser's cache serves them), declared
 * again under scene-only names. The page's @font-face rules use font-display: optional, so a page face that arrives
 * late is never used for that page view — and a canvas would then draw a fallback font, picked by download timing.
 * These faces are loaded explicitly and the scenes are cached by whether they have loaded (fontsKey), so the same
 * state always draws the same picture.
 */
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const ARABIC = 'U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC';
const FACE_FILES = {
  en: [['VSim Sans', 'plex-sans-400.woff2', '400 500', LATIN], ['VSim Sans', 'plex-sans-600.woff2', '600 700', LATIN]],
  ar: [['VSim Arabic', 'plex-arabic-400.woff2', '400 500', ARABIC], ['VSim Arabic', 'plex-arabic-600.woff2', '600 700', ARABIC]],
};
const faces = {};
function sceneFaces(lang) {
  const l = lang in FACE_FILES ? lang : 'en';
  if (faces[l]) return faces[l];
  if (typeof document === 'undefined' || !document.fonts || typeof FontFace !== 'function') return (faces[l] = []);
  faces[l] = FACE_FILES[l].map(([family, file, weight, unicodeRange]) => {
    try {
      const f = new FontFace(family, `url(${new URL(`fonts/${file}`, document.baseURI).href})`, { weight, unicodeRange, display: 'block' });
      document.fonts.add(f);
      return f;
    } catch { return null; }
  }).filter(Boolean);
  return faces[l];
}
/** Which of the lettering's faces have loaded, as a short key ('11' = all of them). Lettered pictures are cached by it. */
export function fontsKey(lang) {
  return sceneFaces(lang).map((f) => (f.status === 'loaded' ? '1' : '0')).join('');
}
export const fontsComplete = (key) => !key.includes('0');
/** Load the lettering's faces (a face is only fetched when asked for). Never rejects. */
export function loadSceneFonts(lang) {
  return Promise.all(sceneFaces(lang).map((f) => f.load().catch(() => null))).then(() => undefined);
}
export { retainCanvasCache, releaseCanvasCache };

export function createCamera(aspect) {
  const cam = new THREE.PerspectiveCamera(VIEWING.vFovDeg, aspect, 0.05, 1200);
  cam.position.set(0, 0, 0);
  cam.lookAt(0, 0, -1);
  return cam;
}

/**
 * Build the three layer scenes for a lighting condition and language.
 * renderer (optional): used once to prefilter the sky into the environment map (without it, materials are lit by
 * the sun / lamps and the sky light only).
 * cache (optional Map): textures and environment maps kept across rebuilds; free it with disposeCache(cache).
 * fontKey (optional): fontsKey(lang) at build time (lettered pictures are cached under it).
 * Returns { scenes: {distance, intermediate, near}, targets, lights: [{position, color, intensity, coreDeg}], fontKey, dispose }.
 */
export function buildScenes({ lighting = 'day', lang = 'en', aspect = 1.6, renderer = null, cache = null, fontKey = fontsKey(lang) }) {
  const P = PALETTE[lighting] || PALETTE.day;
  const T = TEXT[lang] || TEXT.en;
  const kit = createKit(cache, { fontKey });
  const L = lighting in PALETTE ? lighting : 'day';
  const sky = skyTexture(kit, P, { w: 1024, h: 512, key: `sky|${L}` });
  const env = environment(kit, renderer, sky, L);
  const opts = { lighting, lang, aspect };
  const far = buildStreet(kit, P, T, opts);
  far.scene.add(skyDome(kit, sky, P.skyGain));
  const mid = buildTable(kit, P, T, opts);
  const near = buildPhone(kit, P, T, opts);
  for (const [s, k] of [[far.scene, P.env], [mid.scene, P.mid.env], [near.scene, P.near.env]]) {
    s.background = null;
    s.environment = env;
    s.environmentIntensity = k;
  }
  return {
    scenes: { distance: far.scene, intermediate: mid.scene, near: near.scene },
    targets: { distance: far.target, intermediate: mid.target, near: near.target },
    lights: far.lights,
    fontKey,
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
