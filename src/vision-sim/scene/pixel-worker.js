// Vision simulator — picture worker (2026-12-03, PF-01). Makes the pure per-pixel pictures (pixels.js: sky, road,
// stucco, oak) off the page's main thread during the first build, while the page draws the lettered pictures and lays
// out the street. Same functions as on the page, so the bytes are the same. Bundled inline (no extra download).
import { PIXELS } from './pixels.js';

self.onmessage = (e) => {
  const { id, kind, w, h, args } = e.data || {};
  try {
    const it = PIXELS[kind](w, h, args);
    let r;
    while (!(r = it.next()).done);
    self.postMessage({ id, data: r.value }, [r.value.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message ? err.message : err) });
  }
};
