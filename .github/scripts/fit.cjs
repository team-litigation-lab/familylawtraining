// Every step fits on one screen and fills it, and nothing scrolls (not the page, not a panel in it), as in the CM course (the stage takes the window's width and height): at 1366×768, 1920×1080 and 1280×720, each day's Objectives page
// ends with its Start bar inside the window, and every step of the day (the Training Agenda, each module, Day complete)
// ends with its Previous / Next bar inside the window. The deck and video frames are stubbed.
// Usage: node .github/scripts/fit.cjs http://localhost:8787/   (server.mjs with PORTAL_SSO_SECRET=ci-portal)
const { chromium } = require('playwright');
const crypto = require('node:crypto');

const BASE = process.argv[2] || 'http://localhost:8787/';
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };
// Nothing scrolls: not the page, and no panel inside it (a slide frame aside, which fits by its own rule).
const scrolls = (p) => p.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollHeight > innerHeight + 2) out.push(`the page scrolls ${document.documentElement.scrollHeight - innerHeight}px`);
  document.querySelectorAll('main *').forEach((e) => { const c = getComputedStyle(e);
    if (/(auto|scroll)/.test(c.overflowY) && e.clientHeight > 0 && e.scrollHeight > e.clientHeight + 2) out.push(`.${String(e.className).split(' ')[0]} scrolls ${e.scrollHeight - e.clientHeight}px`); });
  return out;
});
const settle = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const bottom = (p, sel) => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().bottom, sel);

(async () => {
  const browser = await chromium.launch();
  const fail = [];
  for (const vp of [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 1280, height: 720 }]) {
    const p = await browser.newPage({ viewport: vp });
    await p.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ first: 'Fit', last: 'Check' + vp.width, b: 'B100926', exp: Date.now() + 300000 })));
    await p.waitForSelector('.day-card');
    for (const n of await p.$$eval('.day-card', (els) => els.map((e) => e.id.replace('day-', '')))) {
      await p.click(`#day-${n} .module-start-btn`);
      await p.waitForSelector('.obj-list');
      if ((await bottom(p, '.stage-bar')) > vp.height) fail.push(`${vp.width}×${vp.height} Day ${n} Objectives: the Start bar is below the window`);
      await settle(p); for (const x of await scrolls(p)) fail.push(`${vp.width}×${vp.height} Day ${n} Objectives: ${x}`);
      await p.click('.stage-bar .btn-primary');
      await p.waitForSelector('.stage');
      const total = Number((await p.textContent('.step-count')).match(/of (\d+)/)[1]);
      for (let i = 1; i <= total; i++) {
        if ((await bottom(p, '.player-bar')) > vp.height) fail.push(`${vp.width}×${vp.height} Day ${n} step ${i}: the Previous / Next bar is below the window`);
        const fillW = await p.evaluate(() => document.querySelector('.stage').getBoundingClientRect().width / window.innerWidth);
        const gap = vp.height - (await bottom(p, '.player-bar'));
        if (fillW < 0.7) fail.push(`${vp.width}×${vp.height} Day ${n} step ${i}: the stage is only ${Math.round(fillW * 100)}% of the window's width`);
        if (gap > 70) fail.push(`${vp.width}×${vp.height} Day ${n} step ${i}: ${Math.round(gap)}px left empty under the player (it should fill the window)`);
        await settle(p); for (const x of await scrolls(p)) fail.push(`${vp.width}×${vp.height} Day ${n} step ${i}: ${x}`);
        if (i < total) await p.click('.next-btn');
      }
      await p.click('.nav button:has-text("Dashboard")');
      await p.waitForSelector('.day-card');
    }
    await settle(p); for (const x of await scrolls(p)) fail.push(`${vp.width}×${vp.height} Dashboard: ${x}`);
    await p.click('.nav button:has-text("Scorecard")'); await p.waitForSelector('.sc-card'); await settle(p);
    for (const x of await scrolls(p)) fail.push(`${vp.width}×${vp.height} Scorecard: ${x}`);
    await p.close();
  }
  await browser.close();
  if (fail.length) { console.error(fail.join('\n')); process.exit(1); }
  console.log('OK: every step fits on one screen, and nothing scrolls.');
})().catch((e) => { console.error(e); process.exit(1); });
