// Vision simulator — the lettering's font faces (road sign, laptop page, phone chat).
// A small module of its own (2026-12-03, PF-01): the simulator entry starts loading these faces at once, while the
// 3D code is still downloading, instead of waiting for them after the download. scenes.js re-exports it.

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
