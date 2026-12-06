// CSP script hashes in the built pages (2026-12-03).
// Every inline script must have its hash in that page's script-src, and nothing else may be listed: external scripts
// (<script src>) and JSON-LD need no hash. A literal backspace in prerender's regex once made it hash external scripts
// too (an empty-body hash in every CSP); this test keeps the list exact.
import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const hashOf = (body) => `'sha256-${createHash('sha256').update(body.replace(/\r\n?/g, '\n'), 'utf8').digest('base64')}'`;

test('every built page lists exactly the hashes of its own inline scripts, without unsafe-inline or unsafe-eval', () => {
  const pages = walk('dist').filter((f) => f.endsWith('.html'));
  let checked = 0;
  for (const f of pages) {
    const html = readFileSync(f, 'utf8');
    const csp = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/)?.[1];
    if (!csp) continue;
    checked++;
    const scriptSrc = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith('script-src')) || '';
    expect(scriptSrc, f).not.toMatch(/'unsafe-inline'|'unsafe-eval'/);
    const listed = new Set(scriptSrc.match(/'sha256-[^']+'/g) || []);
    const needed = new Set();
    // Case-insensitive, and any end-tag junk allowed (`</script >`, `</script foo>`): browsers accept both (CodeQL js/bad-tag-filter).
    for (const [, attrs, body] of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script[^>]*>/gi)) {
      if (/\bsrc=/i.test(attrs) || /application\/ld\+json/i.test(attrs)) continue;
      needed.add(hashOf(body));
    }
    expect([...listed].sort(), f).toEqual([...needed].sort());
  }
  expect(checked).toBeGreaterThan(30);
});
