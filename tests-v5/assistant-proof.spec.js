// The zero-cost and privacy proof, and timing on a slowed processor. Writes
// docs/implementation/v5-launch/evidence/assistant/zero-cost-proof.json.
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import zlib from 'node:zlib';

const OUT = 'docs/implementation/v5-launch/evidence/assistant';
const PAGE = 'about/'; // a page without the map (the home and clinic pages embed Google Maps)
const QUESTIONS = [
  ['ar', 'مواعيد العيادة'], ['ar', 'وين العيادة'], ['ar', 'ابغى احجز موعد'], ['ar', 'وش انواع العدسات'], ['ar', 'كيف التعافي بعد الليزك'],
  ['ar', 'ما هي القرنية المخروطية'], ['ar', 'القرنية'], ['ar', 'كم سعر العملية'], ['ar', 'فقدت النظر فجأة'], ['ar', 'كيف الطقس اليوم'],
  ['en', 'clinic hours'], ['en', 'where is the clinic'], ['en', 'how do i book'], ['en', 'what is a cataract'], ['en', 'lasik recovery'],
  ['en', 'who is dr maan'], ['en', 'cornea'], ['en', 'do i have glaucoma'], ['en', 'bleach splashed in my eye'], ['en', 'tell me a joke'],
];

const report = {};
const quantile = (list, q) => { const s = [...list].sort((a, b) => a - b); return Math.round(s[Math.min(s.length - 1, Math.floor(q * s.length))]); };
const stats = (list) => ({ n: list.length, median: quantile(list, 0.5), p95: quantile(list, 0.95), max: quantile(list, 1) });

const snapshot = async (page, context) => ({
  ...(await page.evaluate(() => ({ localStorage: { ...localStorage }, sessionStorage: { ...sessionStorage }, documentCookie: document.cookie, url: location.href }))),
  cookies: await context.cookies(),
});

/** Submits a question and resolves with what was shown and the milliseconds it took, measured in the page. */
const askInPage = (page, question) => page.evaluate((q) => new Promise((resolve) => {
  const out = document.querySelector('.asst-out');
  const input = document.querySelector('#asst-q');
  const start = performance.now();
  const done = () => {
    const node = out.querySelector(':scope > section');
    if (!node) return false;
    resolve({ ms: performance.now() - start, shown: node.dataset.entry || node.dataset.reply || node.className, simple: node.textContent.includes('simpler mode') || node.textContent.includes('بشكل مبسّط') });
    return true;
  };
  out.replaceChildren();
  new MutationObserver((_, observer) => { if (done()) observer.disconnect(); }).observe(out, { childList: true });
  input.value = q;
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
}), question);

test.describe.configure({ mode: 'serial' });

test.describe('Zero cost, private, and quick enough', () => {
  test.afterAll(() => {
    if (!report.proof) return;
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(`${OUT}/zero-cost-proof.json`, `${JSON.stringify({ recordedAt: new Date().toISOString(), build: 'every feature flag on, vite preview on localhost', ...report }, null, 1)}\n`);
  });

  for (const lang of ['ar', 'en']) {
    test(`twenty questions offline after one tap: no request, nothing stored (page in ${lang})`, async ({ page, context, baseURL }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const requests = [];
      const sockets = [];
      context.on('request', (r) => requests.push(r));
      page.on('websocket', (s) => sockets.push(s.url()));
      await page.goto(`/${lang === 'en' ? 'en/' : ''}${PAGE}`, { waitUntil: 'networkidle' });
      const settle = async () => {
        let count = -1;
        await expect.poll(async () => { const same = count === requests.length; count = requests.length; return same; }, { intervals: [1500] }).toBe(true);
      };
      await settle();
      const before = await snapshot(page, context);
      const beforeTap = requests.length;
      await page.locator('.asst-trigger').click();
      await expect(page.locator('#asst-q')).toBeFocused();
      await expect.poll(() => page.workers().length).toBe(1);
      await settle();

      const list = [];
      for (const [i, request] of requests.entries()) {
        const url = new URL(request.url());
        expect(url.origin, request.url()).toBe(new URL(baseURL).origin);
        expect(request.method()).toBe('GET');
        const response = await request.response();
        const body = response ? await response.body().catch(() => null) : null;
        list.push({ path: url.pathname, type: request.resourceType(), afterTap: i >= beforeTap, bytes: body?.length ?? null, gzipBytes: body ? zlib.gzipSync(body).length : null });
      }

      await context.setOffline(true);
      const offlineFrom = requests.length;
      const answers = [];
      for (const [qlang, question] of QUESTIONS) {
        const got = await askInPage(page, question);
        expect(got.simple, `${question}: the classifier answered, not the fallback`).toBe(false);
        answers.push({ lang: qlang, question, shown: got.shown, ms: Math.round(got.ms) });
      }
      await page.waitForTimeout(1500);
      const after = await snapshot(page, context);
      const during = requests.slice(offlineFrom).map((r) => r.url());

      expect(answers).toHaveLength(20);
      expect(answers.filter((a) => a.shown === 'asst-urgent-reply')).toHaveLength(2);
      expect(during).toEqual([]);
      expect(sockets).toEqual([]);
      expect(after).toEqual(before);
      expect(context.serviceWorkers()).toEqual([]);

      const tapped = list.filter((r) => r.afterTap);
      const sum = (key) => tapped.reduce((a, r) => a + (r[key] || 0), 0);
      (report.proof ||= {})[lang] = {
        page: `/${lang === 'en' ? 'en/' : ''}${PAGE}`,
        requestsBeforeOffline: list,
        counts: { beforeTap, afterTap: tapped.length, whileOffline: during.length, webSockets: sockets.length, questionsAnsweredOffline: answers.length },
        loadedAfterTap: { files: tapped.length, bytes: sum('bytes'), gzipBytes: sum('gzipBytes') },
        storageAndUrlBefore: before,
        storageAndUrlAfter: after,
        identical: JSON.stringify(before) === JSON.stringify(after),
        offlineAnswers: answers,
      };
      expect(sum('gzipBytes')).toBeLessThanOrEqual(180 * 1024);
    });
  }

  test('timing with the processor slowed four times', async ({ browser, baseURL }) => {
    test.setTimeout(150_000);
    const tapToPanel = [];
    const tapToFirstAnswer = [];
    const submitToAnswer = [];
    const firstSubmitToAnswer = []; // includes loading and decoding the model
    let workerSlowdown = null;
    for (let run = 0; run < 7; run++) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL }); // cold cache each time
      const page = await context.newPage();
      await page.goto(`/en/${PAGE}`, { waitUntil: 'networkidle' });
      const cdp = await context.newCDPSession(page);
      // does the slowdown reach worker threads? the same loop, in a worker, before and after
      const loop = () => page.evaluate(() => new Promise((resolve) => {
        const src = 'onmessage=()=>{const t=performance.now();let x=0;for(let i=0;i<3e7;i++)x+=Math.sqrt(i);postMessage([performance.now()-t,x])}';
        const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
        w.onmessage = (e) => { w.terminate(); resolve(e.data[0]); };
        w.postMessage(0);
      }));
      const fast = run === 0 ? await loop() : null;
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      if (run === 0) workerSlowdown = Number(((await loop()) / fast).toFixed(2));
      const panelMs = await page.evaluate(() => new Promise((resolve) => {
        const start = performance.now();
        const check = () => (document.querySelector('#asst-panel[open] #asst-q') ? resolve(performance.now() - start) : requestAnimationFrame(check));
        document.querySelector('.asst-trigger').click();
        check();
      }));
      const first = await askInPage(page, 'what are the clinic hours');
      tapToPanel.push(panelMs);
      tapToFirstAnswer.push(panelMs + first.ms);
      firstSubmitToAnswer.push(first.ms);
      for (const [, question] of QUESTIONS.slice(10, 16)) submitToAnswer.push((await askInPage(page, question)).ms);
      await context.close();
    }
    report.timingMs = {
      cpuThrottle: 4,
      workerThreadSlowdownMeasured: workerSlowdown,
      machine: `${os.cpus().length} threads, ${os.platform()}, shared with other builds while measuring`,
      network: 'localhost: download time is not included',
      tapToPanelReady: stats(tapToPanel),
      tapToFirstAnswer: stats(tapToFirstAnswer),
      firstSubmitToAnswer: stats(firstSubmitToAnswer),
      submitToAnswer: stats(submitToAnswer),
    };
    expect(submitToAnswer).toHaveLength(42);
  });
});
