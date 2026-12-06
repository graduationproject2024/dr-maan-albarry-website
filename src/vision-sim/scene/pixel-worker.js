// Vision simulator — picture worker (2026-12-03, PF-01). Makes the pure per-pixel pictures (pixels.js: sky, road,
// stucco, oak) off the page's main thread during the first build, while the page draws the lettered pictures and lays
// out the street. Same functions as on the page, so the bytes are the same. Bundled inline (no extra download).
import { PIXELS } from './pixels.js';

// A dedicated worker only receives messages from the page that created it, and their `origin` is empty. A message
// that names another origin did not come from that page and is dropped. The request is also checked: only a picture
// kind defined in pixels.js (not an inherited key) and whole sizes in a sane range; anything else is answered with an
// error, and the page then makes that picture itself.
const MAX_SIDE = 4096;
const validSide = (n) => Number.isInteger(n) && n > 0 && n <= MAX_SIDE;

self.onmessage = (e) => {
  if (e.origin && e.origin !== self.location.origin) return;
  const { id, kind, w, h, args } = e.data || {};
  try {
    if (!Object.hasOwn(PIXELS, kind) || !validSide(w) || !validSide(h)) throw new Error('pixel-worker: bad request');
    const it = PIXELS[kind](w, h, args);
    let r;
    while (!(r = it.next()).done);
    self.postMessage({ id, data: r.value }, [r.value.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message ? err.message : err) });
  }
};
