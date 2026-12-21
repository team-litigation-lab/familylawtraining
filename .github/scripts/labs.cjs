// 🧪 Each day's Practice Lab in the LSH Practice Lab frame: the breadcrumb (PRACTICE LAB · DAY N ·
// ACTIVITY x OF y), Day N's Activities with each one's status, the lab's title and chips, the case file and Your Move.
// Plays every lab through every step at 1366×768, 1440×900 and 1280×720: nothing scrolls, the sidebar marks the
// activity in progress and the ones done, the chips count the steps, and ← Back to Progress, under the activity list (as in the CM course), opens that day.
// Usage: node .github/scripts/labs.cjs http://localhost:8787/ [screenshot-dir]   (server.mjs with PORTAL_SSO_SECRET=ci-portal)
const { chromium } = require('playwright');
const crypto = require('node:crypto');

const BASE = process.argv[2] || 'http://localhost:8787/', SHOTS = process.argv[3];
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };
const settle = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const scrolls = (p) => p.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollHeight > innerHeight + 2) out.push(`the page scrolls ${document.documentElement.scrollHeight - innerHeight}px`);
  document.querySelectorAll('main *').forEach((e) => { const c = getComputedStyle(e);
    if (/(auto|scroll)/.test(c.overflowY) && e.clientHeight > 0 && e.scrollHeight > e.clientHeight + 2) out.push(`.${String(e.className).split(' ')[0]} scrolls ${e.scrollHeight - e.clientHeight}px`); });
  return out;
});

(async () => {
  const browser = await chromium.launch(), fail = [];
  for (const vp of [{ width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1280, height: 720 }]) {
    const p = await browser.newPage({ viewport: vp }), errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ first: 'Lab', last: 'Check' + vp.width, b: 'B100926', exp: Date.now() + 300000 })));
    await p.waitForSelector('.day-card');
    const days = await p.evaluate(() => window.LN_COURSE.days.map((d) => d.day));
    // each Day card's 🧪 Practice opens that day's Practice Lab (not a slide of the day's deck)
    for (const n of days) {
      await p.click('.nav button:has-text("Dashboard")'); await p.waitForSelector('.day-card');
      await p.click(`#day-${n} .ea-dv-btn`);
      if (!(await p.waitForSelector('.pl', { timeout: 5000 }).catch(() => null)) || !(await p.textContent('.pl-trail')).includes(`DAY ${n}`)) fail.push(`${vp.width}×${vp.height} Day ${n}: 🧪 Practice on the Day card doesn't open the day's Practice Lab`);
    }
    for (const n of days) {
      const tag = `${vp.width}×${vp.height} Day ${n} lab`;
      const id = await p.evaluate((n) => { const d = dayByNum(n), st = stepsOf(d), k = st.findIndex((s) => s.module && s.module.kind === 'practice' && CSPractice.sims()[s.module.sim].scenarios.length > 1);
        state.dayNum = n; state.view = 'player'; state.step = k; render(); return st[k] && st[k].module.id; }, n);
      if (!id) { fail.push(`${tag}: no Practice Lab step`); continue; }
      await p.waitForSelector('.pl');
      await settle(p); for (const x of await scrolls(p)) fail.push(`${tag} (start): ${x}`);
      if ((await p.textContent('.pl-back')).trim() !== '← Back to Progress' || !(await p.$('.pl-side .pl-foot .pl-back'))) fail.push(`${tag}: ← Back to Progress isn't under the activity list`);
      await p.click('.pl button:has-text("Start the practice")');
      let k = 0;
      for (; k < 60; k++) {
        await settle(p);
        if (await p.locator('.px-done').count()) break;
        for (const x of await scrolls(p)) fail.push(`${tag} step ${k + 1}: ${x}`);
        const w = await p.evaluate((id) => CSPractice.where(id), id);
        const chips = await p.textContent('.pl-chips'), on = await p.$$eval('.pl-act.pl-on', (a) => a.length), trail = await p.textContent('.pl-trail');
        if (!chips.includes(`Step ${w.at + 1} of ${w.n}`)) fail.push(`${tag} step ${k + 1}: the chips say "${chips}"`);
        if (on !== 1) fail.push(`${tag} step ${k + 1}: ${on} activities marked in progress`);
        const si = await p.$$eval('.pl-act', (a) => a.findIndex((x) => x.classList.contains('pl-on')));
        if (!trail.includes(`ACTIVITY ${si + 1} OF`)) fail.push(`${tag} step ${k + 1}: the breadcrumb (${trail}) doesn't match activity ${si + 1}`);
        if (SHOTS && vp.width === 1366 && n === 3 && k === 0) await p.screenshot({ path: `${SHOTS}/lab-d3.png` });
        if (await p.locator('.px-next button').count()) { await p.click('.px-next button'); continue; }
        const ins = p.locator('.pl-move input:not([disabled])');
        if (await ins.count()) { for (let i = 0; i < await ins.count(); i++) await ins.nth(i).fill('1'); await p.click('.pl-move button:has-text("Check")'); }
        else await p.locator('.pl-move .px-opt:not([disabled])').first().click();
        await settle(p); for (const x of await scrolls(p)) fail.push(`${tag} step ${k + 1} (answered): ${x}`);
        if (SHOTS && vp.width === 1366 && n === 3 && k === 0) await p.screenshot({ path: `${SHOTS}/lab-d3-answered.png` });
      }
      await settle(p); for (const x of await scrolls(p)) fail.push(`${tag} (done): ${x}`);
      const done = await p.$$eval('.pl-act.pl-done', (a) => a.length), total = await p.$$eval('.pl-act', (a) => a.length);
      if (done !== total) fail.push(`${tag}: ${done} of ${total} activities marked done at the end`);
      if (SHOTS && vp.width === 1366 && n === 3) await p.screenshot({ path: `${SHOTS}/lab-d3-done.png` });
      await p.click('.pl-back'); await p.waitForSelector('.obj-list');
      const head = await p.textContent('main');
      if (!new RegExp(`Day ${n} of`).test(head)) fail.push(`${tag}: ← Back to Progress didn't open Day ${n}`);
    }
    if (errs.length) fail.push(`${vp.width}×${vp.height} page errors: ${errs.join(' | ')}`);
    await p.close();
  }
  await browser.close();
  if (fail.length) { console.error(fail.join('\n')); process.exit(1); }
  console.log("OK: each day's Practice Lab plays in the Practice Lab frame, fits one screen at every step, and links back to its day.");
})().catch((e) => { console.error(e); process.exit(1); });
