// Contact sheets for evidence screenshots: tiles the JPEGs of a folder whose names contain every given tag into one
// labelled JPEG (rows x columns in name order). Renders in headless Chromium (no image dependency).
// usage: node scripts/contact-sheet.mjs <dir> <out.jpg> <cols> <tileWidth> <tag[,tag…]> [exclude]
import { chromium } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const [dir, out, cols = '4', tileW = '340', tags = '', exclude = ''] = process.argv.slice(2);
if (!dir || !out) { console.error('usage: node scripts/contact-sheet.mjs <dir> <out.jpg> <cols> <tileWidth> <tags> [exclude]'); process.exit(2); }
const want = tags.split(',').filter(Boolean);
const files = readdirSync(dir).filter((f) => f.endsWith('.jpg') && !f.startsWith('_') && want.every((t) => f.includes(t)) && !(exclude && f.includes(exclude))).sort();
if (!files.length) { console.error('no matching files'); process.exit(1); }
const cells = files.map((f) => `<figure><img src="data:image/jpeg;base64,${readFileSync(join(dir, f)).toString('base64')}"><figcaption>${f.replace('.jpg', '')}</figcaption></figure>`).join('');
const html = `<!doctype html><style>body{margin:0;background:#222;font:12px system-ui;color:#eee}
.g{display:grid;grid-template-columns:repeat(${Number(cols)},${Number(tileW)}px);gap:6px;padding:6px}
figure{margin:0}img{width:100%;display:block}figcaption{padding:2px 0}</style><div class="g">${cells}</div>`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(cols) * (Number(tileW) + 6) + 6, height: 400 } });
await page.setContent(html);
await page.waitForFunction(() => [...document.images].every((i) => i.complete));
await page.locator('.g').screenshot({ path: out, type: 'jpeg', quality: 70 });
await browser.close();
console.log(`${out}: ${files.length} tiles`);
