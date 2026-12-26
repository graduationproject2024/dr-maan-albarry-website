// Lens Lab V4: heights of the workbench parts against the room between the site header and the booking bar.
//   PW_PORT=4681 node tests/measure-lens-lab-v4.mjs [scale%]
import { chromium } from '@playwright/test';
const port = Number(process.env.PW_PORT || 4681);
const scale = Number(process.argv[2] || 100);
const args = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : [];
const browser = await chromium.launch({ args });
const out = [];
for (const [w, h] of [[320, 640], [360, 800], [390, 844], [768, 1024], [1366, 768], [667, 375], [568, 320], [844, 390]]) {
  for (const lang of ['en', 'ar']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 1000, hasTouch: w < 1000, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    if (scale !== 100) await page.addInitScript((t) => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${t}%`; }); }, scale);
    await page.goto(`http://localhost:${port}/${lang === 'en' ? 'en/' : ''}lens-lab/`);
    await page.locator('#simulator-host').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('#simulator-host canvas'), null, { timeout: 45000 });
    await page.waitForTimeout(600);
    await page.evaluate(() => { const b = document.querySelector('#simulator-host .vsim-bench'); scrollTo(0, b.getBoundingClientRect().top + scrollY - document.getElementById('site-header').offsetHeight); });
    await page.waitForTimeout(400);
    out.push(await page.evaluate(([w, h, lang]) => {
      const q = (s) => document.querySelector(`#simulator-host ${s}`);
      const hh = (s) => { const e = q(s); return e ? Math.round(e.getBoundingClientRect().height) : null; };
      const header = document.getElementById('site-header').getBoundingClientRect().bottom;
      const bar = document.querySelector('.booking-bar');
      const barTop = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : innerHeight;
      const parts = ['.vsim-viewport', '.vsim-field-presets', '.vsim-field-lens', '.vsim-field-light', '.vsim-bench-actions'].map(q);
      const fit = parts.every((e) => e.getBoundingClientRect().top >= header - 1 && e.getBoundingClientRect().bottom <= barTop + 1);
      const sticky = q('.vsim-bench').hasAttribute('data-sticky');
      const small = [...document.querySelectorAll('#simulator-host .vsim-bench .vsim-seg-btn, #simulator-host .vsim-action, #simulator-host .vsim-expand, #simulator-host .vsim-motion, #simulator-host .vsim-tour')].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((b) => b.width < 44 || b.height < 44).length;
      return { size: `${w}x${h}`, lang, room: Math.round(barTop - header), viewer: hh('.vsim-viewport'), strip: hh('.vsim-disclaimer'), presets: hh('.vsim-field-presets'), lens: hh('.vsim-field-lens'), light: hh('.vsim-field-light'), actions: hh('.vsim-bench-actions'), side: hh('.vsim-bench-controls'), fit, sticky, small, sw: document.documentElement.scrollWidth - innerWidth };
    }, [w, h, lang]));
    await ctx.close();
  }
}
await browser.close();
console.table(out);
