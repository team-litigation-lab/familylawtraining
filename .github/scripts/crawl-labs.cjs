// 🧪 crawl-labs: the Practice Labs and the course navigation around them, end to end, as a trainee.
//  - Dashboard → 🧪 Next activity: points at the first unrun activity in course order after every run, and is gone once all are run;
//  - each day's Practice Lab, played twice: right answers (from CSPractice.sims(): ok options, field answers, number
//    answers, order items in order) must score 100; wrong answers must score what the rules give; the saved best/last/runs
//    (also after a reload), the Scorecard row, every 🎯 Why card, ← Back to Progress and ↻ Practice again;
//  - every Day 1–5, from its Day card (Start → Objectives → Start Day), its 🧪 Practice and ☰ Topics, the nav's 📚 Dashboard
//    and the previous day's Day Complete "Day N →": every step forward with Next and back with Previous, the Slide Map's
//    every entry, 📋 Objectives; on each step page errors, console errors, failed same-origin requests, broken images and
//    scrolling inside fit boxes;
//  - every a[href]: same-origin targets answer 200, external ones are https and open in a new tab (never fetched);
//  - at 390×844 no horizontal page scroll and no page errors on any step or lab step;
//  - the lab's 🤖 AI Coach against a stand-in Messages API: the button on each lab's final score, and the request lists
//    every step of that lab with its points and what was earned.
// Usage: node .github/scripts/crawl-labs.cjs [base-url] [screenshot-dir]
//   base-url: a running server.mjs with PORTAL_SSO_SECRET=ci-portal (default http://localhost:8831/).
//   It starts its own AI server on 8832 (ANTHROPIC_BASE_URL → a mock on 8833) and stops it at the end.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');

const BASE = process.argv[2] || 'http://localhost:8831/', SHOTS = process.argv[3] || '';
const ORIGIN = new URL(BASE).origin;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const T0 = Date.now(), el = () => `${Math.round((Date.now() - T0) / 1000)}s`;
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };
const settle = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
// before the crawler reloads a page, the page's own requests finish: the reload would cancel them (net::ERR_ABORTED) and they'd read
// as failures. With the routes below on, Playwright 1.66 fetches the logo again on each redraw while the image shows at once from
// memory, so checkStep's wait for images doesn't cover that fetch.
const quiet = async (p) => { const t = Date.now(); while (p.busy.size && Date.now() - t < 5000) await p.waitForTimeout(50); };
const scrolls = (p) => p.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollHeight > innerHeight + 2) out.push(`the page scrolls ${document.documentElement.scrollHeight - innerHeight}px`);
  document.querySelectorAll('main *').forEach((e) => { const c = getComputedStyle(e);
    if (/(auto|scroll)/.test(c.overflowY) && e.clientHeight > 0 && e.scrollHeight > e.clientHeight + 2) out.push(`.${String(e.className).split(' ')[0]} scrolls ${e.scrollHeight - e.clientHeight}px`); });
  return out;
});
const hscroll = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 ? `the page scrolls sideways ${document.documentElement.scrollWidth - innerWidth}px` : '');
const stepNo = async (p) => { const t = await p.textContent('.step-count').catch(() => ''); const m = t.match(/Step (\d+) of (\d+)/); return m ? [Number(m[1]), Number(m[2])] : [0, 0]; };

const fail = [], links = new Map(), narrowPanes = {};   // href → first place seen
let shotN = 0;
async function bad(p, where, msg) {
  let shot = '';
  if (SHOTS && p && shotN < 80) { shot = `${SHOTS}/f${String(++shotN).padStart(2, '0')}.png`; await p.screenshot({ path: shot }).catch(() => { shot = ''; }); }
  fail.push(`${where}: ${msg}${shot ? `  [${shot}]` : ''}`);
}

// ---------- the stand-in Messages API (as ai.cjs) and the AI server ----------
const COACH = { summary: 'A solid first run.', did_well: ['You read the case file.'], fix: [{ item: 'Step', why: 'It matters.', how: 'Do it this way.' }], next_time: ['Check twice.'] };
const seen = [];
const mock = http.createServer((req, res) => {
  const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => {
    const body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); seen.push({ path: req.url, body });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(COACH) }], usage: { input_tokens: 1, output_tokens: 1 } }));
  });
});
const startServer = (port, extra) => new Promise((ok, no) => {
  const s = spawn('node', ['.github/scripts/server.mjs', String(port)], { env: Object.assign({}, process.env, { PORTAL_SSO_SECRET: 'ci-portal', MASTER_ADMIN_PASSWORD: 'ci-admin' }, extra), stdio: ['ignore', 'pipe', 'inherit'] });
  s.stdout.on('data', (d) => { if (/listening/.test(d)) ok(s); }); s.on('exit', (c) => no(new Error('server exited ' + c)));
});

// ---------- a trainee's page, watched ----------
async function openPage(browser, vp, base, who) {
  const ctx = await browser.newContext({ viewport: vp }), p = await ctx.newPage();
  p.errs = []; p.cons = []; p.reqs = [];
  p.on('pageerror', (e) => p.errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') p.cons.push(m.text()); });
  const o = new URL(base).origin;
  p.on('response', (r) => { const u = r.url(); if (u.startsWith(o) && r.status() >= 400) p.reqs.push(`${r.status()} ${r.request().method()} ${u.slice(o.length)}`); });
  p.busy = new Set();   // same-origin requests still loading (see quiet)
  p.on('request', (r) => { if (r.url().startsWith(o)) p.busy.add(r); });
  p.on('requestfinished', (r) => p.busy.delete(r));
  p.on('requestfailed', (r) => { p.busy.delete(r); const u = r.url(); if (u.startsWith(o)) p.reqs.push(`failed (${(r.failure() || {}).errorText}) ${u.slice(o.length)}`); });
  await p.route(/canva\.com|drive\.google\.com|docs\.google\.com|youtube\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
  await p.goto(base + '?ticket=' + encodeURIComponent(ticket({ first: 'Crawl', last: who + '-' + Date.now(), b: 'B100926', exp: Date.now() + 600000 })));
  await p.waitForSelector('.day-card');
  return p;
}
// what happened on the page since the last look
async function drain(p, where) {
  const e = p.errs.splice(0), c = p.cons.splice(0), r = p.reqs.splice(0);
  if (e.length) await bad(p, where, `page error: ${[...new Set(e)].join(' | ')}`);
  if (c.length) await bad(p, where, `console error: ${[...new Set(c)].join(' | ')}`);
  if (r.length) await bad(p, where, `same-origin request failed: ${[...new Set(r)].join(' | ')}`);
}
// one look at the page: scrolling (or sideways scrolling on a phone), broken images (after they load) and its links
async function checkStep(p, where, vp, opts = {}) {
  const r = await p.evaluate(async ({ narrow, fit }) => {
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    const t = Date.now(); while ([...document.images].some((i) => !i.complete) && Date.now() - t < 6000) await new Promise((ok) => setTimeout(ok, 50));
    const out = [];
    if (narrow) { if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`the page scrolls sideways ${document.documentElement.scrollWidth - innerWidth}px`); }
    else if (fit) {
      if (document.documentElement.scrollHeight > innerHeight + 2) out.push(`the page scrolls ${document.documentElement.scrollHeight - innerHeight}px`);
      document.querySelectorAll('main *').forEach((e) => { const c = getComputedStyle(e);
        if (/(auto|scroll)/.test(c.overflowY) && e.clientHeight > 0 && e.scrollHeight > e.clientHeight + 2) out.push(`.${String(e.className).split(' ')[0]} scrolls ${e.scrollHeight - e.clientHeight}px`); });
    }
    const broken = [...document.images].filter((i) => i.getAttribute('src') && i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src'));
    const links = [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.href, target: a.target, viewer: a.classList.contains('viewer-link'), text: a.textContent.trim().slice(0, 40) }));
    return { out, broken, links };
  }, { narrow: vp.width < 600, fit: !opts.noFit });
  for (const x of r.out) await bad(p, where, x);
  if (r.broken.length) await bad(p, where, `broken image(s): ${r.broken.join(', ')}`);
  for (const l of r.links) if (!links.has(l.href)) links.set(l.href, Object.assign(l, { where }));
  await drain(p, where);
}
// the nav's 📚 Dashboard (on a phone, behind ☰ Menu); navTo(p, 'Scorecard') likewise
async function navTo(p, name) {
  const b = p.locator(`.nav button:has-text("${name}")`);
  if (!(await b.isVisible()) && await p.locator('.mobile-menu-btn').isVisible()) await p.click('.mobile-menu-btn');
  await b.click();
}
const dash = async (p) => { await navTo(p, 'Dashboard'); await p.waitForSelector('.day-card'); };

// ---------- the course, read from the page ----------
const courseOf = (p) => p.evaluate(() => window.LN_COURSE.days.map((d) => ({
  day: d.day, title: d.title, topics: d.topics.length, steps: stepsOf(d).length,
  map: stepsOf(d).map((s, i) => s.slide > 0 ? -1 : i).filter((i) => i >= 0),
  lab: (d.modules.find((m) => m.kind === 'practice' && (CSPractice.sims()[m.sim] || { scenarios: [] }).scenarios.length > 1) || {}).id || null,
  labTitle: (d.modules.find((m) => m.kind === 'practice' && (CSPractice.sims()[m.sim] || { scenarios: [] }).scenarios.length > 1) || {}).title || null,
  labStep: stepsOf(d).findIndex((s) => s.module && s.module.kind === 'practice' && (CSPractice.sims()[s.module.sim] || { scenarios: [] }).scenarios.length > 1)
})));
// the course's activities in order (tools-module simulators, then each day's lab), per the 🧪 Next activity spec
const activitiesOf = (p) => p.evaluate(() => { const out = [];
  for (const d of window.LN_COURSE.days) for (const m of d.modules) {
    if (m.kind === 'tools' && window.FLTools) for (const t of FLTools.list(m)) out.push({ key: 'tool-' + t.id, day: d.day, title: t.title, sim: t.id });
    else if (m.kind === 'practice' && (CSPractice.sims()[m.sim] || { scenarios: [] }).scenarios.length > 1) out.push({ key: m.id, day: d.day, title: m.title, lab: m.id });
  } return out; });
// a lab's steps, with what scores right and wrong
const labPlan = (p, id) => p.evaluate((id) => { const m = moduleById(id), sim = CSPractice.sims()[m.sim];
  return { title: sim.title, n: sim.scenarios.length, acts: sim.scenarios.map((s) => s.title), steps: CSPractice.steps(sim).map((x) => ({ si: x.si, st: x.st,
    selfOk: x.st.t === 'fields' ? x.st.fields.map((f) => CSPractice.fieldOk(f, f.answer)) : null })) }; }, id);
const worth = (st) => st.t === 'fields' ? st.fields.length : st.t === 'order' ? st.items.length : 1;
// earned for a "wrong" play: choice → a wrong option (0), fields → nonsense (0), number → far off (0), order → reversed
const wrongEarned = (st) => st.t === 'order' ? st.items.filter((_, j) => st.items.length - 1 - j === j).length : 0;

// a click, or the DOM's click when the element is covered or clipped (a phone's layout)
const clk = (l) => l.click({ timeout: 3000 }).catch(() => l.evaluate((e) => e.click()));
// plays the current step; mode 'right' | 'wrong' | 'mix' (mix: right on even steps)
async function answer(p, id, st, k, mode) {
  const right = mode === 'right' || (mode === 'mix' && k % 2 === 0);
  const mv = p.locator('.pl-move');
  if (st.t === 'choice') {
    const i = right ? st.options.findIndex((o) => o.ok) : st.options.findIndex((o) => !o.ok);
    await clk(mv.locator('.px-opt').nth(i));
  } else if (st.t === 'fields') {
    for (let i = 0; i < st.fields.length; i++) await p.fill(`#px-${id}-f${i}`, right ? st.fields[i].answer : 'qqq zzz');
    await clk(mv.locator('button:has-text("Check")'));
  } else if (st.t === 'number') {
    await p.fill(`#px-${id}-n`, String(right ? st.answer : st.answer + (st.tol || 0) + 9999));
    await clk(mv.locator('button:has-text("Check")'));
  } else if (st.t === 'order') {
    const seq = right ? st.items : st.items.slice().reverse();
    for (const t of seq) {   // the option whose text is exactly the item (another item may contain it)
      const opts = mv.locator('.px-opts .px-opt'), texts = await opts.allTextContents(), i = texts.indexOf(t);
      if (i < 0) { fail.push(`Day ? lab ${id} step ${k + 1}: the order item "${t}" has no button (${texts.join(' | ')})`); break; }
      await clk(opts.nth(i));
    }
  }
  return right ? worth(st) : wrongEarned(st);
}

// plays a lab from its start screen to its final score; returns { score, earned per step }
async function playLab(p, vp, d, plan, mode, opts = {}) {
  const tag = `${vp.width}×${vp.height} Day ${d.day} lab (${mode})`, id = d.lab, got = [];
  const start = p.locator('.pl button:has-text("Start the practice")');
  if (await start.count()) await clk(start);
  for (let k = 0; k < plan.steps.length; k++) {
    const where = `${tag} step ${k + 1}/${plan.steps.length}`, { st, si } = plan.steps[k];
    await p.waitForSelector('.pl-move', { timeout: 5000 }).catch(() => {});
    const w = await p.evaluate((id) => CSPractice.where(id), id);
    if (w.at !== k) { await bad(p, where, `the lab is at step ${w.at + 1}, expected ${k + 1}`); return null; }
    const chips = await p.textContent('.pl-chips').catch(() => '');
    if (!chips.includes(`Step ${k + 1} of ${plan.steps.length}`) || !chips.includes(`Activity ${si + 1} of ${plan.n}`)) await bad(p, where, `the chips say "${chips.trim()}"`);
    // 🎯 Why this activity: open on the activity's first step, folded after; a click opens it and it says why, risk and builds
    const first = k === 0 || plan.steps[k - 1].si !== si;
    const why = p.locator('.pl-case details.fl-why');
    if (!opts.light) {
      if (!(await why.count())) await bad(p, where, 'no 🎯 Why this activity card');
      else {
        const open = await why.evaluate((e) => e.open);
        if (first && !open) await bad(p, where, "the 🎯 Why card is folded on the activity's first step");
        if (!first && open) await bad(p, where, "the 🎯 Why card is open after the activity's first step");
        if (!open && (k === 1 || !first && plan.steps[k - 2] && plan.steps[k - 2].si !== si)) {   // the 2nd step of each activity: click it open
          await why.locator('summary').click(); await settle(p);
          if (!(await why.evaluate((e) => e.open))) await bad(p, where, "clicking the 🎯 Why card's title doesn't open it");
        }
        if (await why.evaluate((e) => e.open)) {
          const txt = (await why.innerText()).replace(/\s+/g, ' ');
          let vis = false;
          for (let t = 0; t < 10 && !vis; t++) { vis = await why.evaluate((e) => { const r = e.getBoundingClientRect(); return r.height > 30 && r.bottom <= innerHeight + 1; }); if (!vis) await p.waitForTimeout(100); }
          if (txt.length < 80) await bad(p, where, `the 🎯 Why card holds little text: "${txt}"`);
          if (!vis) await bad(p, where, 'the open 🎯 Why card is not inside the window');
        }
      }
    }
    if (opts.check) await opts.check(where, 'before');
    got.push(await answer(p, id, st, k, mode));
    await p.waitForSelector('.pl-move .px-next button', { timeout: 5000 }).catch(async () => { await bad(p, where, 'no "Next question →" after answering'); });
    if (opts.check) await opts.check(where, 'answered');
    const ok = await p.locator('.pl-move .px-fb.ok').count(), no = await p.locator('.pl-move .px-fb.bad, .pl-move .px-order li.bad').count();
    if (mode === 'right' && no) await bad(p, where, `a right answer (${st.t}) was marked wrong: ${(await p.locator('.pl-move .px-fb.bad').allTextContents()).join(' | ').slice(0, 300)}`);
    if (mode === 'wrong' && st.t !== 'order' && ok) await bad(p, where, `a wrong answer (${st.t}) was marked right`);
    if (vp.width < 600) {
      const lay = await p.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width) }; };
        return { next: r('.pl-move .px-next button'), move: r('.pl-move'), cse: r('.pl-case'), q: r('.pl-move .px-q'), vw: innerWidth }; });
      if (!lay.next || lay.next.l < 0 || lay.next.r > lay.vw) await bad(p, where, `"Next question →" is not inside the window (${JSON.stringify(lay.next)}, window ${lay.vw}px wide)`);
      if (lay.move && lay.move.w < 200 || lay.cse && lay.cse.w < 200 || lay.q && lay.q.w < 150) {   // one line per lab: the steps and the narrowest widths
        const n = narrowPanes[tag] || (narrowPanes[tag] = { steps: [], move: 1e9, cse: 1e9, q: 1e9 });
        if (!n.steps.length && SHOTS && shotN < 80) { n.shot = `${SHOTS}/f${String(++shotN).padStart(2, '0')}.png`; await p.screenshot({ path: n.shot }); }
        n.steps.push(k + 1); n.move = Math.min(n.move, lay.move ? lay.move.w : 1e9); n.cse = Math.min(n.cse, lay.cse ? lay.cse.w : 1e9); n.q = Math.min(n.q, lay.q ? lay.q.w : 1e9);
      }
      await p.$eval('.pl-move .px-next button', (b) => b.click()).catch(() => {});
    } else await p.click('.pl-move .px-next button').catch(() => {});
  }
  const nw = narrowPanes[tag]; if (nw) fail.push(`${tag}: on ${nw.steps.length} of ${plan.steps.length} steps (${nw.steps.join(',')}) the lab's panes are too narrow to read: Your Move down to ${nw.move}px, the case file down to ${nw.cse}px, the question down to ${nw.q}px wide in a ${vp.width}px window${nw.shot ? `  [${nw.shot}]` : ''}`);
  await p.waitForSelector('.px-done', { timeout: 5000 }).catch(async () => { await bad(p, tag, 'no final score after the last step'); });
  const h = await p.textContent('.px-done h3').catch(() => ''), m = h.match(/(\d+)\/100/);
  return { score: m ? Number(m[1]) : null, got };
}

// ---------- 1) 🧪 Next activity, and each day's lab played right then wrong ----------
async function labsAndNext(browser, vp, C, A) {
  const tag = `${vp.width}×${vp.height}`, p = await openPage(browser, vp, BASE, 'Labs' + vp.width);
  await checkStep(p, `${tag} Dashboard`, vp);
  const ran = new Set();
  for (let guard = 0; guard <= A.length + 1; guard++) {
    await dash(p);
    const want = A.find((a) => !ran.has(a.key)), btn = p.locator('.fl-next-btn');
    if (!want) { if (await btn.count()) await bad(p, `${tag} 🧪 Next activity`, `still shown after every activity was run: "${(await btn.innerText()).replace(/\s+/g, ' ')}"`); break; }
    const txt = (await btn.innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    const exp = `Day ${want.day}: ${want.title}`;
    if (!txt.includes(exp)) { await bad(p, `${tag} 🧪 Next activity (after ${ran.size} run)`, `says "${txt}", expected "${exp}"`); }
    if (!txt) { // drive it by hand so the rest still runs
      if (want.sim) await p.evaluate((w) => { openModule(w.day, 'd1-tools'); }, want); else await p.evaluate((w) => openModule(w.day, w.lab), want);
    } else await btn.click();
    if (want.sim) {
      if (!(await p.waitForSelector(`.tsim[data-sim="${want.sim}"]`, { timeout: 5000 }).catch(() => null))) { await bad(p, `${tag} 🧪 Next activity → ${want.title}`, `didn't open the ${want.sim} simulator`); await p.evaluate((s) => FLTools.open(s), want.sim).catch(() => {}); }
      await p.click('.tsim button:has-text("Check my work")').catch(async () => bad(p, `${tag} ${want.sim}`, 'no ✓ Check my work'));
      await drain(p, `${tag} simulator ${want.sim}`);
      ran.add(want.key); continue;
    }
    // a day's Practice Lab, opened by 🧪 Next activity
    const d = C.find((x) => x.day === want.day), lt = `${tag} Day ${d.day} lab`;
    if (!(await p.waitForSelector('.pl', { timeout: 5000 }).catch(() => null))) { await bad(p, lt, '🧪 Next activity did not open the Practice Lab'); await p.evaluate((d) => openModule(d.day, d.lab), d); await p.waitForSelector('.pl'); }
    const trail = await p.textContent('.pl-trail');
    if (!trail.includes(`DAY ${d.day}`)) await bad(p, lt, `the breadcrumb says "${trail}"`);
    const [sn] = await stepNo(p); if (sn !== d.labStep + 1) await bad(p, lt, `opened at step ${sn}, the lab is step ${d.labStep + 1}`);
    await checkStep(p, `${lt} start`, vp);
    const plan = await labPlan(p, d.lab);
    plan.steps.forEach((x, k) => { if (x.selfOk && x.selfOk.some((v) => !v)) fail.push(`${lt} step ${k + 1}: a field's own model answer fails its rule: ${x.st.fields.filter((_, i) => !x.selfOk[i]).map((f) => `"${f.label}" answer "${f.answer}" vs /${f.re}/`).join('; ')}`); });
    const check = async (where) => { await settle(p); for (const x of await scrolls(p)) await bad(p, where, x); await drain(p, where); };
    // the right answers: 100
    const r1 = await playLab(p, vp, d, plan, 'right', { check });
    await checkStep(p, `${lt} (right) final score`, vp);
    if (!r1 || r1.score !== 100) await bad(p, `${lt} (right)`, `the right answers scored ${r1 && r1.score}`);
    const chips = await p.textContent('.pl-chips');
    if (!/Final score: 100/.test(chips)) await bad(p, `${lt} (right)`, `the chips say "${chips.trim()}"`);
    const doneActs = await p.$$eval('.pl-act', (a) => a.map((x) => ({ done: x.classList.contains('pl-done'), lbl: x.querySelector('small').textContent })));
    if (doneActs.some((a) => !a.done || !/Done · 100\/100/.test(a.lbl))) await bad(p, `${lt} (right)`, `activities at the end: ${doneActs.map((a) => a.lbl).join(' | ')}`);
    ran.add(want.key);
    await p.waitForTimeout(900);   // saveProgress waits 600ms
    let sv = await p.evaluate((id) => (state.progress.practice || {})[id], d.lab);
    if (!sv || sv.best !== 100 || sv.last !== 100 || sv.runs !== 1) await bad(p, `${lt} (right)`, `saved progress ${JSON.stringify(sv)}, expected best 100, last 100, runs 1`);
    // ↻ Practice again resets the run
    await p.click('.px-done button:has-text("Practice again")');
    await p.waitForSelector('.pl-move', { timeout: 5000 }).catch(() => {});
    const w = await p.evaluate((id) => CSPractice.where(id), d.lab), ch2 = await p.textContent('.pl-chips').catch(() => '');
    const acts2 = await p.$$eval('.pl-act', (a) => a.map((x) => x.className.replace('pl-act ', '')));
    if (w.at !== 0 || !w.started || !/Step 1 of/.test(ch2) || !/Score so far: 0/.test(ch2) || acts2[0] !== 'pl-on' || acts2.slice(1).some((c) => c !== 'pl-todo') || await p.locator('.pl-move .px-fb').count())
      await bad(p, `${lt} ↻ Practice again`, `didn't reset: at ${w.at}, chips "${ch2.trim()}", activities ${acts2.join(',')}`);
    if (!/Best so far\s*100/.test(await p.textContent('.pl-crumb'))) await bad(p, `${lt} ↻ Practice again`, "the breadcrumb doesn't show Best so far 100");
    // the wrong answers: a low score, as the rules give it
    const total = plan.steps.reduce((a, x) => a + worth(x.st), 0), expW = Math.round(100 * plan.steps.reduce((a, x) => a + wrongEarned(x.st), 0) / total);
    const r2 = await playLab(p, vp, d, plan, 'wrong', { check, light: true });
    await checkStep(p, `${lt} (wrong) final score`, vp);
    if (!r2 || r2.score !== expW) await bad(p, `${lt} (wrong)`, `the wrong answers scored ${r2 && r2.score}, the rules give ${expW}`);
    if (r2 && r2.score >= 80) await bad(p, `${lt} (wrong)`, `the wrong answers scored ${r2.score}: not a low score`);
    const msg = await p.textContent('.px-done p');
    if (!/practice again: aim for 80/i.test(msg) || !/Your best: 100 \(2 runs\)/.test(msg.replace(/\s+/g, ' '))) await bad(p, `${lt} (wrong)`, `the final message says "${msg.trim()}"`);
    await p.waitForTimeout(900);
    sv = await p.evaluate((id) => (state.progress.practice || {})[id], d.lab);
    if (!sv || sv.best !== 100 || sv.last !== expW || sv.runs !== 2) await bad(p, `${lt} (wrong)`, `saved progress ${JSON.stringify(sv)}, expected best 100, last ${expW}, runs 2`);
    // ← Back to Progress: that day's page
    await p.click('.pl-back');
    if (!(await p.waitForSelector('.obj-list', { timeout: 5000 }).catch(() => null)) || !(await p.textContent('main')).includes(`Day ${d.day} of`)) await bad(p, `${lt} ← Back to Progress`, `didn't open Day ${d.day}: "${(await p.textContent('main').catch(() => '')).slice(0, 80)}"`);
    await drain(p, `${lt} ← Back to Progress`);
    // the Scorecard: the lab's row shows the best
    await navTo(p, 'Scorecard'); await p.waitForSelector('.sc-card');
    await p.click(`.sc-dtab:has(b:text-is("Day ${d.day}"))`); await settle(p);
    const row = p.locator('.sc-st-t tbody tr.sc-act', { has: p.locator(`th b:text-is("${d.labTitle}")`) });
    const spill = (await row.locator('.sc-spill').textContent().catch(() => '')).trim(), sub = await row.locator('th small').textContent().catch(() => '');
    if (spill !== '100' || !/best of 2 runs/.test(sub)) await bad(p, `${tag} Scorecard Day ${d.day}`, `the lab's row shows "${spill}" · "${sub}", expected 100 · best of 2 runs`);
    if (!/last run \d+/.test(await row.locator('.sc-w').textContent().catch(() => '')) ) await bad(p, `${tag} Scorecard Day ${d.day}`, "the row's Why doesn't give the last run");
    await checkStep(p, `${tag} Scorecard Day ${d.day}`, vp);
  }
  // the saved scores survive a reload (they come back from the server)
  await quiet(p); await p.reload(); await p.waitForSelector('.day-card', { timeout: 10000 }).catch(() => {});
  const after = await p.evaluate((ids) => ids.map((id) => ((window.state.progress || {}).practice || {})[id] || null), C.map((d) => d.lab)).catch(() => []);
  C.forEach((d, i) => { const s = after[i]; if (!s || s.best !== 100 || s.runs !== 2) fail.push(`${tag} after a reload: Day ${d.day}'s lab saved as ${JSON.stringify(s)}`); });
  if (await p.locator('.fl-next-btn').count()) await bad(p, `${tag} after a reload`, '🧪 Next activity is shown with every activity run');
  await checkStep(p, `${tag} Dashboard (all run)`, vp);
  await p.context().close();
}

// ---------- 2) every day, every step ----------
async function walkDays(browser, vp, C) {
  const tag = `${vp.width}×${vp.height}`, narrow = vp.width < 600, p = await openPage(browser, vp, BASE, 'Walk' + vp.width);
  for (const d of C) {
    const dt = `${tag} Day ${d.day}`;
    await dash(p);
    // ☰ Topics
    await p.click(`#day-${d.day} .module-topics-btn`);
    const nt = await p.locator('#overlay .topic-list li').count().catch(() => 0);
    if (nt !== d.topics) await bad(p, `${dt} ☰ Topics`, `${nt} topics listed, the day has ${d.topics}`);
    await checkStep(p, `${dt} ☰ Topics`, vp, { noFit: true });
    await p.click('#overlay .overlay-foot button');
    // 🧪 Practice on the Day card
    await p.click(`#day-${d.day} .ea-dv-btn`);
    if (!(await p.waitForSelector('.pl', { timeout: 5000 }).catch(() => null)) || !(await p.textContent('.pl-trail')).includes(`DAY ${d.day}`)) await bad(p, `${dt} Day card 🧪 Practice`, "doesn't open the day's Practice Lab");
    await checkStep(p, `${dt} Day card 🧪 Practice`, vp);
    // the Day card's Start → Objectives → Start Day
    await dash(p);
    await p.click(`#day-${d.day} .module-start-btn`);
    if (!(await p.waitForSelector('.obj-list', { timeout: 5000 }).catch(() => null)) || !(await p.textContent('main')).includes(`Day ${d.day} of`)) await bad(p, `${dt} Day card Start`, "doesn't open the day's Objectives");
    await checkStep(p, `${dt} Objectives`, vp);
    await p.click('.stage-bar .btn-primary'); await p.waitForSelector('.stage');
    let [i, n] = await stepNo(p);
    if (n !== d.steps) await bad(p, `${dt} player`, `Step x of ${n}, stepsOf gives ${d.steps}`);
    if (i !== 1) { await p.evaluate(() => stepTo(0)); [i] = await stepNo(p); }
    // forward with Next
    for (let k = 1; k <= d.steps; k++) {
      const where = `${dt} step ${k}/${d.steps}`;
      const [cur] = await stepNo(p);
      if (cur !== k) { await bad(p, where, `Next landed on step ${cur}`); await p.evaluate((k) => stepTo(k - 1), k); }
      const isLab = k === d.labStep + 1;
      await checkStep(p, where, vp);
      if (narrow && isLab) {   // 390×844: play the lab, no sideways scroll on any lab step
        const plan = await labPlan(p, d.lab);
        await playLab(p, vp, d, plan, 'mix', { light: true, check: async (w) => { const h = await hscroll(p); if (h) await bad(p, w, h); await drain(p, w); } });
        const h = await hscroll(p); if (h) await bad(p, `${dt} lab final score`, h);
        await drain(p, `${dt} lab final score`);
      }
      if (k < d.steps) await p.click('.player-bar .next-btn');
    }
    // the Day Complete step: Day N+1 → (the next day's Objectives), else Finish → the Dashboard
    const nxt = C.find((x) => x.day === d.day + 1);
    if (nxt) {
      await p.click(`.done-actions button:has-text("Day ${nxt.day} →")`).catch(async () => bad(p, `${dt} Day Complete`, `no "Day ${nxt.day} →" button`));
      if (!(await p.waitForSelector('.obj-list', { timeout: 5000 }).catch(() => null)) || !(await p.textContent('main')).includes(`Day ${nxt.day} of`)) await bad(p, `${dt} Day Complete → Day ${nxt.day}`, `doesn't open Day ${nxt.day}'s Objectives`);
      await drain(p, `${dt} Day Complete → Day ${nxt.day}`);
    } else {
      await p.click('.player-bar .next-btn');
      if (!(await p.waitForSelector('.day-card', { timeout: 5000 }).catch(() => null))) await bad(p, `${dt} Finish →`, "doesn't open the Dashboard");
    }
    const st = await p.evaluate((n) => { const x = state.trainee.dayProgress[n] || {}; return { done: !!x.done, mods: Object.keys(x.modules || {}).length }; }, d.day);
    if (!st.done) await bad(p, `${dt}`, `walking every step didn't mark the day done (${st.mods} modules recorded)`);
    // the nav: 📚 Dashboard → the Day card's Review → Objectives → Continue/Review lands in the player
    await dash(p);
    const lbl = (await p.textContent(`#day-${d.day} .module-start-btn`)).trim();
    if (lbl !== 'Review') await bad(p, `${dt} Day card`, `the button says "${lbl}" after the day was completed`);
    await p.click(`#day-${d.day} .module-start-btn`); await p.waitForSelector('.obj-list');
    await p.click('.stage-bar .btn-primary'); await p.waitForSelector('.stage');
    // back to the end, then Previous all the way to step 1
    await p.evaluate((n) => stepTo(n - 1), d.steps);
    for (let k = d.steps; k >= 1; k--) {
      const [cur] = await stepNo(p);
      if (cur !== k) { await bad(p, `${dt} Previous`, `landed on step ${cur}, expected ${k}`); break; }
      if (k > 1) await p.click('.player-bar button:has-text("Previous")');
    }
    if (!(await p.locator('.player-bar button:has-text("Previous")').isDisabled())) await bad(p, `${dt} step 1`, '← Previous is enabled on the first step');
    await drain(p, `${dt} Previous walk`);
    // the Slide Map: every entry, and where each goes
    await p.click('.player-bar button:has-text("Slide Map")');
    const nm = await p.locator('#overlay .map-list li button').count();
    if (nm !== d.map.length) await bad(p, `${dt} Slide Map`, `${nm} entries, expected ${d.map.length}`);
    await checkStep(p, `${dt} Slide Map`, vp, { noFit: true });
    for (let j = 0; j < Math.min(nm, d.map.length); j++) {
      if (j) await p.click('.player-bar button:has-text("Slide Map")');
      await p.locator('#overlay .map-list li button').nth(j).click();
      const [cur] = await stepNo(p);
      if (cur !== d.map[j] + 1) await bad(p, `${dt} Slide Map entry ${j + 1}`, `opened step ${cur}, expected ${d.map[j] + 1}`);
      await drain(p, `${dt} Slide Map entry ${j + 1}`);
    }
    // 📋 Objectives (css/cs-player.css hides it under 1100px wide)
    if (!(await p.locator('.player-bar .pb-obj').isVisible())) { if (vp.width >= 1100) await bad(p, `${dt} 📋 Objectives`, 'the button is hidden'); console.log(`  ${tag} Day ${d.day}: ${d.steps} steps walked (${el()})`); continue; }
    await p.click('.player-bar .pb-obj');
    if (!(await p.waitForSelector('.obj-list', { timeout: 5000 }).catch(() => null)) || !(await p.textContent('main')).includes(`Day ${d.day} of`)) await bad(p, `${dt} 📋 Objectives`, "doesn't open the day's Objectives");
    await drain(p, `${dt} 📋 Objectives`);
    console.log(`  ${tag} Day ${d.day}: ${d.steps} steps walked (${el()})`);
  }
  await dash(p); await checkStep(p, `${tag} Dashboard (days done)`, vp);
  await navTo(p, 'Scorecard'); await p.waitForSelector('.sc-card'); await checkStep(p, `${tag} Scorecard`, vp);
  await p.context().close();
}

// ---------- 3) every link ----------
async function checkLinks(browser) {
  const ctx = await browser.newContext(), seenTargets = new Map();
  for (const [href, l] of links) {
    const u = new URL(href);
    if (u.origin === ORIGIN) {
      const path = u.pathname + u.search;
      if (seenTargets.has(path)) continue;
      const r = await ctx.request.get(href, { maxRedirects: 0 }).catch((e) => ({ status: () => 0, e }));
      seenTargets.set(path, r.status()); console.log(`    ${r.status()} ${path}  (${l.where})`);
      if (r.status() !== 200) fail.push(`${l.where}: link "${l.text}" → ${path} answers ${r.status()}`);
      else if (/\.pdf$/i.test(u.pathname) && !/pdf/.test((r.headers() || {})['content-type'] || '')) fail.push(`${l.where}: link ${path} is not served as a PDF (${(r.headers() || {})['content-type']})`);
    } else {
      console.log(`    external ${href} target="${l.target}"${l.viewer ? ' viewer-link' : ''}  (${l.where})`);
      if (u.protocol !== 'https:' && !/^mailto:|^tel:/.test(href)) fail.push(`${l.where}: external link "${l.text}" is not https: ${href}`);
      // the top bar's 🎓 LSH Academy Index is the way back to the Portal: it opens in the same tab on purpose
      else if (u.protocol === 'https:' && l.target !== '_blank' && !l.viewer && !/LSH Academy Index/.test(l.text)) fail.push(`${l.where}: external link "${l.text}" (${href}) doesn't open in a new tab (target="${l.target}")`);
    }
  }
  await ctx.close();
  return seenTargets.size;
}

// ---------- 4) the 🤖 AI Coach on each lab's final score ----------
async function aiCoach(browser, C) {
  const vp = { width: 1366, height: 768 }, base = 'http://localhost:8832/', p = await openPage(browser, vp, base, 'Coach');
  for (const d of C) {
    const lt = `AI Coach Day ${d.day} lab`;
    await dash(p); await p.click(`#day-${d.day} .ea-dv-btn`); await p.waitForSelector('.pl');
    const plan = await labPlan(p, d.lab);
    const r = await playLab(p, vp, d, plan, 'mix', { light: true });
    await p.waitForTimeout(300);
    const btn = p.locator('.px-done .fl-ai-btn');
    if (!(await btn.isVisible().catch(() => false))) { await bad(p, lt, "🤖 AI Coach isn't shown on the final score"); continue; }
    const n0 = seen.length; await btn.click();
    if (!(await p.waitForSelector('.fl-ai-sum', { timeout: 15000 }).catch(() => null))) await bad(p, lt, `the coach never answered: ${(await p.textContent('#fl-ai-dlg').catch(() => '')).slice(0, 200)}`);
    const q = seen[n0];
    if (!q) { await bad(p, lt, 'the Worker never called the mock Messages API'); continue; }
    const content = (q.body.messages && q.body.messages[0] && q.body.messages[0].content) || '';
    let run = null; try { run = JSON.parse(content.match(/<run>\n([\s\S]*)\n<\/run>/)[1]); } catch (e) { await bad(p, lt, 'the request has no <run> JSON'); continue; }
    if (run.kind !== 'Practice Lab') fail.push(`${lt}: run.kind "${run.kind}"`);
    if (run.title !== plan.title) fail.push(`${lt}: run.title "${run.title}", the lab is "${plan.title}"`);
    if (r && run.score !== r.score) fail.push(`${lt}: run.score ${run.score}, the page showed ${r.score}`);
    if (run.tasks.length !== plan.steps.length) fail.push(`${lt}: the request lists ${run.tasks.length} tasks, the lab has ${plan.steps.length} steps`);
    plan.steps.forEach((x, k) => { const t = run.tasks[k]; if (!t) return;
      const want = `${plan.acts[x.si]}: ${x.st.q}`.slice(0, 300), right = k % 2 === 0, e = right ? worth(x.st) : wrongEarned(x.st);
      if (t.task !== want) fail.push(`${lt} step ${k + 1}: the request's task is "${t.task.slice(0, 120)}", expected "${want.slice(0, 120)}"`);
      if (t.points !== worth(x.st)) fail.push(`${lt} step ${k + 1}: ${t.points} points in the request, the step is worth ${worth(x.st)}`);
      if (t.earned !== e) fail.push(`${lt} step ${k + 1}: ${t.earned} earned in the request, the run earned ${e}`);
      if (t.earned < t.points && !t.expected) fail.push(`${lt} step ${k + 1}: a missed step has no expected answer in the request`);
    });
    let work = null; try { work = typeof run.work === 'string' ? JSON.parse(run.work) : run.work; } catch (e) { /* cut at 8000 characters */ }
    if (!Array.isArray(work) || work.length !== plan.steps.length || work.some((w) => !w)) fail.push(`${lt}: the request's work lists ${Array.isArray(work) ? work.filter(Boolean).length : 'no readable'} of ${plan.steps.length} answers (${String(run.work).length} characters)`);
    if (r && (await p.textContent('.px-done h3')).indexOf(`${r.score}/100`) < 0) await bad(p, lt, 'the final score changed after the coach');
    await p.keyboard.press('Escape');
    await drain(p, lt);
    console.log(`  AI Coach Day ${d.day}: ${run.tasks.length} tasks sent (${el()})`);
  }
  await p.context().close();
}

(async () => {
  const browser = await chromium.launch();
  let aiSrv = null;
  try {
    await new Promise((ok) => mock.listen(8833, ok));
    aiSrv = await startServer(8832, { ANTHROPIC_API_KEY: 'sk-ant-test-not-real', ANTHROPIC_BASE_URL: 'http://localhost:8833' });
    // the course, as the page has it
    const p0 = await openPage(browser, { width: 1366, height: 768 }, BASE, 'Read');
    const C = await courseOf(p0), A = await activitiesOf(p0);
    await p0.context().close();
    for (const d of C) if (!d.lab) fail.push(`Day ${d.day}: no Practice Lab`);
    console.log(`crawl-labs: ${C.length} days (${C.map((d) => d.steps).join('+')} steps), ${A.length} activities (${el()})`);
    await Promise.all([{ width: 1366, height: 768 }, { width: 1280, height: 720 }].map(async (vp) => {
      await labsAndNext(browser, vp, C, A); console.log(`  ${vp.width}×${vp.height} labs + 🧪 Next activity done (${el()})`);
      await walkDays(browser, vp, C);
    }).concat([walkDays(browser, { width: 390, height: 844 }, C), aiCoach(browser, C)]).map((t) => t.catch((e) => { fail.push(`crawler stopped a part: ${String(e && e.stack || e).split('\n').slice(0, 6).join(' ')}`); })));
    const nl = await checkLinks(browser); console.log(`  ${links.size} links, ${nl} same-origin targets fetched (${el()})`);
  } catch (e) { fail.push(`crawler stopped: ${e && e.stack || e}`); }
  finally { await browser.close(); if (aiSrv) aiSrv.kill(); mock.close(); }
  if (fail.length) { console.error(`crawl-labs: ${fail.length} problem(s) (${el()})\n - ` + fail.join('\n - ')); process.exit(1); }
  console.log(`crawl-labs: OK (${el()}): 5 labs right=100 and wrong=low at 1366×768 and 1280×720, saved and on the Scorecard; 🧪 Next activity in course order; every step of every day walked forward, back and by the Slide Map; ${links.size} links; 390×844 no sideways scroll; 🤖 AI Coach sends every step with its points.`);
})();
