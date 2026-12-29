// Draws the TEST-ONLY "photographs" (a flat colour and a number) with their captions and manifest.
// Run from the repository root: node tests/fixtures/media/generate.mjs
// Nothing here is a real photograph, and no real photograph may ever be put in this folder.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const DIR = 'tests/fixtures/media';
const hash = (data) => createHash('sha256').update(data).digest('hex');
const browser = await chromium.launch();
const page = await browser.newPage();

/** Keeps only the picture chunks of a WebP (the browser's encoder may add a colour profile). */
function strip(b) {
  const keep = [];
  for (let at = 12; at + 8 <= b.length;) {
    const kind = b.toString('ascii', at, at + 4);
    const end = at + 8 + b.readUInt32LE(at + 4) + (b.readUInt32LE(at + 4) & 1);
    if (kind === 'VP8 ' || kind === 'VP8L') keep.push(b.subarray(at, end));
    at = end;
  }
  const body = Buffer.concat([Buffer.from('WEBP'), ...keep]);
  const head = Buffer.alloc(8);
  head.write('RIFF');
  head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}

const photos = [];
for (const [n, colour, category] of [[91, '#1f5f8b', 'conferences'], [92, '#7a3e62', 'meetings']]) {
  const files = [];
  for (const [w, h] of [[480, 360], [960, 720]]) {
    const url = await page.evaluate(([w, h, colour, n]) => {
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const x = c.getContext('2d');
      x.fillStyle = colour; x.fillRect(0, 0, w, h);
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `bold ${h / 3}px sans-serif`; x.fillText(String(n), w / 2, h / 2);
      x.font = `${h / 12}px sans-serif`; x.fillText('TEST FIXTURE', w / 2, h * 0.82);
      return c.toDataURL('image/webp', 0.8);
    }, [w, h, colour, n]);
    const bytes = strip(Buffer.from(url.split(',')[1], 'base64'));
    const name = `fixture-photo-${n}-${w}.webp`;
    fs.writeFileSync(`${DIR}/files/${name}`, bytes);
    files.push({ name, width: w, height: h, sha256: hash(bytes) });
  }
  const text = JSON.stringify({
    category,
    title: { ar: `صورة اختبار ${n}`, en: `Test fixture ${n}` },
    caption: { ar: `مربع ملوّن للاختبار يحمل الرقم ${n}.`, en: `A flat colour test square with the number ${n}.` },
    alt: { ar: `مربع ملوّن عليه الرقم ${n}`, en: `A flat colour square showing the number ${n}` },
    year: null, event: null, location: null
  }, null, 2) + '\n';
  fs.writeFileSync(`${DIR}/files/cap-fixture-${n}.json`, text);
  photos.push({ id: `photo-${n}`, status: 'released', captionId: `cap-fixture-${n}`, captionSha256: hash(text), files,
    consentRef: `FIXTURE-CR-${n}`, facilityClearanceRef: `FIXTURE-FC-${n}`, privacyReviewedOn: '2000-01-01', releasedOn: '2000-01-01' });
}
fs.writeFileSync(`${DIR}/photo-publication.json`, JSON.stringify({ version: 1, photos }, null, 2) + '\n');
await browser.close();
