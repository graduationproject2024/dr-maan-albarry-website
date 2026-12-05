// Gallery and Videos: the first card image is the LCP element (PF-02, 2026-12-03). It is high priority and never lazy,
// every other card image is lazy, and the head preloads exactly that image: the same URL, srcset and sizes, otherwise
// the browser downloads it twice (preload + img) or preloads the wrong picture. Checked on the built pages (dist/).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const PAGES = ['dist/gallery/index.html', 'dist/en/gallery/index.html', 'dist/videos/index.html', 'dist/en/videos/index.html'];
const attr = (tag, n) => (tag.match(new RegExp(`\\s${n}="([^"]*)"`)) || [])[1] ?? null;

for (const file of PAGES) {
  test(`${file}: the head preloads the first card image, which is high priority; the other card images are lazy`, () => {
    const html = readFileSync(file, 'utf8');
    const head = html.slice(0, html.indexOf('</head>'));
    const preloads = [...head.matchAll(/<link rel="preload" as="image"[^>]*>/g)].map((m) => m[0]);
    expect(preloads, 'exactly one image preload').toHaveLength(1);
    const grid = (html.match(/<ul class="(?:gal-grid|vid-grid)">[\s\S]*?<\/ul>/) || [])[0];
    expect(grid, 'the card grid is prerendered').toBeTruthy();
    const imgs = [...grid.matchAll(/<img[^>]*>/g)].map((m) => m[0]);
    expect(imgs.length).toBeGreaterThan(1);
    const [lead, ...rest] = imgs;
    expect(attr(lead, 'fetchpriority')).toBe('high');
    expect(attr(lead, 'loading')).toBeNull();
    for (const img of rest) { expect(attr(img, 'loading')).toBe('lazy'); expect(attr(img, 'fetchpriority')).toBeNull(); }
    const p = preloads[0];
    expect(attr(p, 'href')).toBe(attr(lead, 'src'));
    expect(attr(p, 'imagesrcset')).toBe(attr(lead, 'srcset'));
    if (attr(lead, 'srcset')) expect(attr(p, 'imagesizes')).toBe(attr(lead, 'sizes'));
    expect(attr(p, 'fetchpriority')).toBe('high');
  });
}
