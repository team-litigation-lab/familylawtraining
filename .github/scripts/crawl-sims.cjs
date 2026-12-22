// 🕷 Crawl the 15 tool and app simulators (js/fl-tools.js: Day 1's d1-tools and d1-apps) wider than sims.cjs / ai.cjs:
//  - at 1366×768, 1440×900 and 1280×720: every control in each simulator (its screen, the activity list, 💡 Tips,
//    📁 Your Case, 🎯 Why this activity) is clicked, filled, chosen or toggled with seeded random input, while page errors,
//    console errors, failed same-origin requests and actions that throw are recorded against the control;
//  - ✓ Check my work on an empty run and after the random run: the score shows, agrees with the per-task points,
//    nothing scrolls, and the Scorecard tab and the activity list carry each simulator's best;
//  - ↺ Start over brings back the opening screen; ← Back to Progress returns to the module; Next activity → walks the
//    module and the last one's ✓ Finish closes it; every <a href> is a working same-origin link or a well-formed
//    https link that opens in a new tab with rel=noopener (external sites are not fetched);
//  - at 390×844: no sideways page scroll and no page errors in any simulator;
//  - 🤖 AI Coach: hidden on a Worker with no ANTHROPIC_API_KEY; with one (a stand-in Messages API), shown after a check
//    in every simulator, its dialog renders, closes with Escape, ✕ and Got it, and leaves the score alone.
// Usage: node .github/scripts/crawl-sims.cjs [screenshot-dir] [seed]   (starts its own servers on 8821, 8822 and 8823; run from the repository root)
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');

const SHOTS = process.argv[2] || '', SEED = Number(process.argv[3]) || (Date.now() % 1e9);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const PORT_OFF = 8821, PORT_ON = 8822, PORT_MOCK = 8823;
const DESKTOP = [{ width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1280, height: 720 }], PHONE = { width: 390, height: 844 };
const MODS = ['d1-tools', 'd1-apps'];

const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };
const settle = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const scrolls = (p) => p.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollHeight > innerHeight + 2) out.push(`the page scrolls ${document.documentElement.scrollHeight - innerHeight}px`);
  document.querySelectorAll('main *').forEach((e) => { const c = getComputedStyle(e);
    if (e.tagName !== 'TEXTAREA' && /(auto|scroll)/.test(c.overflowY) && e.clientHeight > 0 && e.scrollHeight > e.clientHeight + 2) out.push(`.${String(e.className).split(' ')[0]} scrolls ${e.scrollHeight - e.clientHeight}px`); });
  return out;
});
// a seeded random source, so a failing run can be replayed with its seed
let rs = SEED >>> 0;
const rnd = () => { rs = (rs + 0x6D2B79F5) >>> 0; let t = rs; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const VALUES = ['', '12/01/2026', '2026-11-24', '13/45/2026', '$1,234.50', '-5', '0', '3800', 'Lauren Pierce', 'In re Marriage of Pierce', '26STFL04812',
  'x'.repeat(300), 'Pierce — émigré 漢字 😀', '"><img src=x onerror="window.__xss=(window.__xss||0)+1">', "'); alert(1); ('", '   '];

// the stand-in for Claude's Messages API (as ai.cjs)
const COACH = { summary: 'A solid first run.', did_well: ['You logged the trust deposit.'], fix: [{ item: 'Matter name', why: 'The caption must match the court.', how: 'Copy it from the filed petition.' }], next_time: ['Check the case number twice.'] };
const seen = [];
const mock = http.createServer((req, res) => {
  const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => {
    let body = {}; try { body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch (e) { /* recorded below */ }
    seen.push({ path: req.url, body });
    const text = /ready/.test(JSON.stringify(body.messages)) && !(body.output_config || {}).format ? 'ready' : JSON.stringify(COACH);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', content: [{ type: 'text', text }], usage: { input_tokens: 1, output_tokens: 1 } }));
  });
});
const start = (port, extra) => new Promise((ok, no) => {
  const s = spawn('node', ['.github/scripts/server.mjs', String(port)], { env: Object.assign({}, process.env, { PORTAL_SSO_SECRET: 'ci-portal', MASTER_ADMIN_PASSWORD: 'ci-admin' }, extra), stdio: ['ignore', 'pipe', 'inherit'] });
  s.stdout.on('data', (d) => { if (/listening/.test(d)) ok(s); });
  s.on('exit', (c) => no(new Error(`server on ${port} exited ${c}`)));
});

const fail = [];
let shotN = 0;
async function shot(p, name) {
  if (!SHOTS) return '';
  const f = `${SHOTS}/${String(++shotN).padStart(3, '0')}-${name.replace(/[^\w.-]+/g, '_').slice(0, 90)}.png`;
  await p.screenshot({ path: f }).catch(() => {});
  return f;
}
async function bad(p, msg) { const f = await shot(p, msg); fail.push(msg + (f ? `  [${f}]` : '')); }

// one signed-in page that records page errors, console errors and failed same-origin requests against `ctx.at`
async function newPage(browser, base, vp, who) {
  const p = await browser.newPage({ viewport: vp }), ctx = { at: 'sign-in', errs: [] }, origin = new URL(base).origin;
  p.on('pageerror', (e) => ctx.errs.push(`${ctx.at}: page error: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error') ctx.errs.push(`${ctx.at}: console error: ${m.text()}`); });
  p.on('response', (r) => { const u = r.url(), s = r.status(); if (u.startsWith(origin) && (s < 200 || s >= 300) && s !== 304) ctx.errs.push(`${ctx.at}: ${r.request().method()} ${u.slice(origin.length)} → ${s}`); });
  p.on('requestfailed', (r) => { if (r.url().startsWith(origin)) ctx.errs.push(`${ctx.at}: ${r.method()} ${r.url().slice(origin.length)} failed: ${(r.failure() || {}).errorText}`); });
  await p.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
  await p.goto(base + '?ticket=' + encodeURIComponent(ticket({ first: 'Crawl', last: who + '-' + Date.now(), b: 'B100926', exp: Date.now() + 600000 })));
  await p.waitForSelector('.day-card');
  return { p, ctx };
}
const flushErrs = (ctx) => { for (const e of ctx.errs.splice(0)) fail.push(e); };
const openMod = async (p, id) => { await p.evaluate((id) => window.openModule(1, id), id); await p.waitForSelector('.ktv'); };
const simIds = (p) => p.$$eval('.ktv-row[onclick^="FLTools.open"]', (bs) => bs.map((b) => b.getAttribute('onclick').match(/'(\w+)'/)[1]));
// the screen's state: its markup without the inline zoom fitScreen() sets, and every control's value
const screenHtml = (p) => p.$eval('.tsim-screen', (e) => e.innerHTML.replace(/ style="[^"]*"/g, '') + '\n' +
  [...e.querySelectorAll('input, select, textarea')].map((c) => c.type === 'checkbox' ? c.checked : c.value).join('|'));
// put 💡 Tips, 📁 Your Case and 🎯 Why back the way a simulator opens them (Tips off, Your Case open before a check, Why folded)
const panelsDefault = (p) => p.evaluate(() => { if (document.querySelector('.tl-tips.on')) document.querySelector('.tl-tips').click();
  const r = /This run/.test(document.querySelector('.tsim-best').innerHTML), c = document.querySelector('.tl-case'), w = document.querySelector('.fl-why');
  if (c) c.open = !r; if (w) w.open = false; });
const bestHtml = (p) => p.innerHTML('.tsim-best');

// the score shown agrees with the per-task points, and every task is marked
async function checkScore(p, tag) {
  const r = await p.evaluate(() => {
    const best = document.querySelector('.tsim-best').innerHTML, m = best.match(/This run <b>(\d+)<\/b>/);
    const lis = [...document.querySelectorAll('.tsim-tasks > li')];
    const unmarked = lis.filter((l) => !/\b(ok|part|no)\b/.test(l.className)).length;
    let got = 0, max = 0;
    for (const l of lis) { const t = (l.querySelector('.ts-pts') || {}).textContent || ''; const x = t.match(/([\d.]+)\/(\d+(?:\.\d+)?) pt/); if (x) { got += +x[1]; max += +x[2]; } }
    const g = window.FLTools.grade();
    return { score: m ? +m[1] : null, unmarked, n: lis.length, got, max, grade: g && g.score };
  });
  if (r.score == null) { await bad(p, `${tag}: no "This run" score after ✓ Check my work`); return null; }
  if (r.score < 0 || r.score > 100) await bad(p, `${tag}: score ${r.score} is out of 0–100`);
  if (r.unmarked) await bad(p, `${tag}: ${r.unmarked} of ${r.n} tasks are not marked ✓/½/✗ after the check`);
  if (r.grade !== r.score) await bad(p, `${tag}: the page shows ${r.score} but FLTools.grade() gives ${r.grade}`);
  // the shown per-task points are rounded to 0.1, so allow 1 point of rounding
  if (r.max && Math.abs(Math.round(r.got / r.max * 100) - r.score) > 1) await bad(p, `${tag}: the tasks add to ${r.got}/${r.max} (${Math.round(r.got / r.max * 100)}) but the score is ${r.score}`);
  return r.score;
}
// nothing scrolls; when something does, say whether the page's own fitScreen() would have fitted it (it wasn't re-run) or can't (zoom at its floor)
async function fits(p, tag) {
  await settle(p); await p.waitForTimeout(60); await settle(p);
  const s = await scrolls(p); if (!s.length) return;
  const f = await shot(p, tag);
  const again = await p.evaluate(() => { if (typeof fitScreen !== 'function') return null; fitScreen(); return new Promise((r) => requestAnimationFrame(() => r())); }).then(() => scrolls(p));
  const z = await p.evaluate(() => [...document.querySelectorAll('main .tl-work > .tl-todo, main .tsim-screen')].map((e) => `${e.className.split(' ')[0]} zoom ${(e.firstElementChild && e.firstElementChild.style.zoom) || 1}`).join(', '));
  fail.push(`${tag}: ${s.join('; ')}${again.length ? ` (still after fitScreen(): ${again.join('; ')}; ${z})` : ' (fitScreen() fits it when called: the page did not re-fit)'}${f ? `  [${f}]` : ''}`);
}

// every clickable control in the simulator, once each (a family such as calendar days at most a few times)
async function crawlControls(p, ctx, tag) {
  const seenSig = new Set(), fam = {}, log = [];
  for (let step = 0; step < 140; step++) {
    const list = await p.evaluate(() => {
      const root = document.querySelector('.tsim'); if (!root) return [];
      const els = [...root.querySelectorAll('button, select, input, textarea, summary')].filter((e) => {
        if (e.closest('.tl-actions') || e.closest('.tl-acts')) return false;   // the action bar and the activity list have their own checks
        const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled;
      });
      return els.map((e, i) => {
        const oc = e.getAttribute('onclick') || e.getAttribute('onchange') || e.getAttribute('oninput') || '';
        const txt = (e.textContent || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        const sig = [e.tagName, e.type || '', e.dataset.k || '', oc, txt].join('|');
        const famK = e.tagName + '.' + String(e.className || '').split(' ')[0] + '.' + (oc.match(/FLTools\.(\w+)/) || [, ''])[1];
        return { i, sig, fam: famK, tab: !!e.closest('.ts-tabs'), tag: e.tagName, type: e.type || '', label: `${e.tagName.toLowerCase()}${e.dataset.k ? `[data-k=${e.dataset.k}]` : ''} "${txt}"` };
      });
    });
    const left = list.filter((c) => !seenSig.has(c.sig) && (fam[c.fam] || 0) < (/ts-day|ts-mrow|ts-res/.test(c.fam) ? 4 : 30));
    const c = left.find((x) => !x.tab) || left.find((x) => x.tab);
    if (!c) break;
    seenSig.add(c.sig); fam[c.fam] = (fam[c.fam] || 0) + 1;
    await p.evaluate((i) => { const root = document.querySelector('.tsim');
      const els = [...root.querySelectorAll('button, select, input, textarea, summary')].filter((e) => { if (e.closest('.tl-actions') || e.closest('.tl-acts')) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.disabled; });
      document.querySelectorAll('[data-crawl]').forEach((e) => e.removeAttribute('data-crawl')); els[i].setAttribute('data-crawl', '1'); }, c.i);
    const el = p.locator('[data-crawl="1"]');
    ctx.at = `${tag} ${c.label}`;
    try {
      if (c.tag === 'SELECT') { const n = await el.evaluate((s) => s.options.length); const k = Math.floor(rnd() * n); await el.selectOption({ index: k }, { timeout: 2000 }); log.push(`${c.label}=#${k}`); }
      else if (c.tag === 'TEXTAREA' || (c.tag === 'INPUT' && !/checkbox|radio|button|submit/.test(c.type))) { const v = pick(VALUES); await el.fill(v, { timeout: 2000 }); log.push(`${c.label}=${JSON.stringify(v.slice(0, 20))}`); }
      else { await el.click({ timeout: 2000 }); log.push(`click ${c.label}`); }
    } catch (e) { await bad(p, `${tag}: ${c.label} could not be used: ${String(e.message).split('\n')[0]}`); }
    await settle(p);
    if (await p.$('.tsim') == null) { await bad(p, `${tag}: ${c.label} left the simulator`); return log; }
  }
  const xss = await p.evaluate(() => window.__xss || 0);
  if (xss) await bad(p, `${tag}: typed markup ran as HTML (window.__xss=${xss})`);
  return log;
}

async function linkCheck(p, tag, seenLinks) {
  const links = await p.$$eval('.tsim a[href], .ktv a[href]', (as) => as.map((a) => ({ href: a.getAttribute('href'), abs: a.href, target: a.getAttribute('target'), rel: a.getAttribute('rel') || '', text: a.textContent.trim().slice(0, 40) })));
  const origin = new URL(p.url()).origin;
  for (const l of links) {
    const key = l.abs + '|' + l.target + '|' + l.rel; if (seenLinks.has(key)) continue; seenLinks.add(key);
    if (l.abs.startsWith(origin)) {
      const s = await p.request.get(l.abs).then((r) => r.status()).catch((e) => String(e.message).split('\n')[0]);
      if (s !== 200) fail.push(`${tag}: link "${l.text}" ${l.href} → ${s}`);
    } else {
      let u = null; try { u = new URL(l.href); } catch (e) { /* bad URL */ }
      if (!u || u.protocol !== 'https:' || !u.hostname.includes('.') || /\s/.test(l.href)) fail.push(`${tag}: link "${l.text}" is not a well-formed https URL: ${l.href}`);
      if (l.target !== '_blank') fail.push(`${tag}: external link "${l.text}" ${l.href} has target=${l.target}`);
      if (!/\bnoopener\b/.test(l.rel)) fail.push(`${tag}: external link "${l.text}" ${l.href} has rel="${l.rel}"`);
    }
  }
  return links.length;
}

// one desktop viewport on the Worker with no key: everything but the coach's dialog
async function desktop(browser, vp) {
  const V = `${vp.width}×${vp.height}`, { p, ctx } = await newPage(browser, `http://localhost:${PORT_OFF}/`, vp, 'D' + vp.width), best = {}, titles = {}, seenLinks = new Set();
  let nLinks = 0, nActs = 0;
  for (const mod of MODS) {
    ctx.at = `${V} ${mod} overview`;
    await openMod(p, mod);
    const ids = await simIds(p);
    if (ids.length !== (mod === 'd1-tools' ? 7 : 8)) fail.push(`${V} ${mod}: ${ids.length} simulators listed`);
    nLinks += await linkCheck(p, `${V} ${mod} overview`, seenLinks);
    await p.click(`.ktv-row[onclick="FLTools.open('${ids[0]}')"]`); await p.waitForSelector(`.tsim[data-sim="${ids[0]}"]`);
    // the activity list on the left: each entry opens its simulator and marks it in progress
    for (const id of ids) {
      ctx.at = `${V} ${mod} activity list → ${id}`;
      await p.click(`.tl-acts .tl-act[onclick="FLTools.open('${id}')"]`).catch((e) => fail.push(`${V} ${mod}: activity list entry ${id} can't be clicked: ${String(e.message).split('\n')[0]}`));
      const on = await p.evaluate(() => ({ sim: (document.querySelector('.tsim') || {}).dataset?.sim, on: [...document.querySelectorAll('.tl-act.tl-on')].map((b) => b.getAttribute('onclick')) }));
      if (on.sim !== id || on.on.length !== 1 || !on.on[0].includes(`'${id}'`)) await bad(p, `${V} ${mod}: the activity list's ${id} opened ${on.sim}, marked ${on.on.join(',')}`);
    }
    await p.click(`.tl-acts .tl-act[onclick="FLTools.open('${ids[0]}')"]`); await p.waitForSelector(`.tsim[data-sim="${ids[0]}"]`);
    for (let k = 0; k < ids.length; k++) {
      const id = ids[k], tag = `${V} ${id}`;
      ctx.at = `${tag} open`;
      titles[id] = (await p.textContent('.tl-trail')).split('·').pop().trim();
      const trail = await p.textContent('.tl-trail');
      if (!trail.includes(`ACTIVITY ${k + 1} OF ${ids.length}`)) await bad(p, `${tag}: the breadcrumb reads "${trail}"`);
      const screen0 = await screenHtml(p);
      nLinks += await linkCheck(p, tag, seenLinks);
      // an empty run
      ctx.at = `${tag} ✓ Check my work (empty)`;
      await p.click('.tl-actions .tl-gold');
      const s0 = await checkScore(p, `${tag} (empty run)`);
      if (s0 !== 0 && s0 != null) await bad(p, `${tag}: the empty run scored ${s0}`);
      best[id] = Math.max(best[id] || 0, s0 || 0);
      await fits(p, `${tag} (empty run checked)`);
      if (await p.$eval('.tl-actions .fl-ai-btn', (e) => getComputedStyle(e).display !== 'none').catch(() => false)) await bad(p, `${tag}: 🤖 AI Coach shows on a Worker with no key`);
      // with the feedback showing, open 💡 Tips, 📁 Your Case and 🎯 Why this activity one at a time, then all three
      ctx.at = `${tag} panels`;
      for (const [name, open] of [['💡 Tips', () => p.click('.tl-tips')], ['📁 Your Case', () => p.click('.tl-case > summary')], ['🎯 Why this activity', () => p.click('.fl-why > summary')]]) {
        await open(); await fits(p, `${tag} (empty run checked, ${name} opened)`); await panelsDefault(p);
      }
      await p.click('.tl-tips'); await p.evaluate(() => document.querySelectorAll('.tsim details').forEach((d) => { d.open = true; }));
      await fits(p, `${tag} (empty run checked, Tips + Your Case + Why all open)`);
      await panelsDefault(p);
      // ↺ Start over
      ctx.at = `${tag} ↺ Start over`;
      await p.click('.tl-actions button:has-text("Start over")');
      if (/This run/.test(await bestHtml(p))) await bad(p, `${tag}: ↺ Start over leaves "This run" up`);
      if (await p.$$eval('.tsim-tasks > li', (l) => l.filter((x) => /\b(ok|part|no)\b/.test(x.className)).length)) await bad(p, `${tag}: ↺ Start over leaves tasks marked`);
      if ((await screenHtml(p)) !== screen0) await bad(p, `${tag}: ↺ Start over after the empty run doesn't bring back the opening screen`);
      // every control, with random input
      const log = await crawlControls(p, ctx, tag); nActs += log.length;
      await panelsDefault(p);
      await fits(p, `${tag} (after random input: ${log.slice(-3).join(', ')})`);
      ctx.at = `${tag} ✓ Check my work (random)`;
      await p.click('.tl-actions .tl-gold');
      const s1 = await checkScore(p, `${tag} (random run)`);
      if (s1 != null) best[id] = Math.max(best[id], s1);
      await fits(p, `${tag} (random run checked)`);
      if (!new RegExp(`Best <b>${best[id]}</b>`).test(await bestHtml(p))) await bad(p, `${tag}: Best should read ${best[id]}: "${(await bestHtml(p)).replace(/<[^>]+>/g, '')}"`);
      const side = await p.textContent('.tl-act.tl-on small').catch(() => null);
      if (side !== String(best[id])) await bad(p, `${tag}: the activity list shows best "${side}", expected ${best[id]}`);
      ctx.at = `${tag} ↺ Start over (after random)`;
      await p.click('.tl-actions button:has-text("Start over")');
      const after = await screenHtml(p);
      if (after !== screen0) await bad(p, `${tag}: ↺ Start over after random input doesn't bring back the opening screen (${log.length} actions; last: ${log.slice(-4).join(', ')})`);
      if (/This run/.test(await bestHtml(p))) await bad(p, `${tag}: ↺ Start over leaves "This run" up`);
      // ← Back to Progress, then back in
      ctx.at = `${tag} ← Back to Progress`;
      await p.click('.tl-actions .tl-back');
      if (!(await p.waitForSelector('.ktv', { timeout: 3000 }).catch(() => null)) || await p.$('.tsim')) await bad(p, `${tag}: ← Back to Progress doesn't return to the module`);
      else {
        const badge = await p.textContent(`.ktv-row[onclick="FLTools.open('${id}')"] .ktv-badge`);
        if (!badge.includes(String(best[id]))) await bad(p, `${tag}: the module's row shows "${badge.trim()}", expected best ${best[id]}`);
        await p.click(`.ktv-row[onclick="FLTools.open('${id}')"]`); await p.waitForSelector(`.tsim[data-sim="${id}"]`);
      }
      // Next activity → / ✓ Finish
      ctx.at = `${tag} Next activity`;
      const nx = (await p.textContent('.tl-actions .tl-next')).trim();
      if (k < ids.length - 1) {
        if (!/Next activity/.test(nx)) await bad(p, `${tag}: the last button reads "${nx}", expected Next activity →`);
        await p.click('.tl-actions .tl-next');
        if (!(await p.waitForSelector(`.tsim[data-sim="${ids[k + 1]}"]`, { timeout: 3000 }).catch(() => null))) { await bad(p, `${tag}: Next activity → didn't open ${ids[k + 1]}`); await p.evaluate((i) => FLTools.open(i), ids[k + 1]); }
      } else {
        if (!/✓ Finish/.test(nx)) await bad(p, `${tag}: the last activity's button reads "${nx}", expected ✓ Finish`);
        await p.click('.tl-actions .tl-next');
        if (!(await p.waitForSelector('.ktv', { timeout: 3000 }).catch(() => null)) || await p.$('.tsim')) await bad(p, `${tag}: ✓ Finish doesn't close the simulator`);
      }
      flushErrs(ctx);
    }
  }
  // the Scorecard's 🧰 Tools and 💻 VA Apps tabs carry each best score
  ctx.at = `${V} Scorecard`;
  await p.click('.nav button:has-text("Scorecard")'); await p.waitForSelector('.sc-card');
  for (const [tabName, mod] of [['🧰 Tools', 'd1-tools'], ['💻 VA Apps', 'd1-apps']]) {
    await p.click(`.sc-ttab:has-text("${tabName}")`); await p.waitForSelector('.sc-st-t tbody .sc-act');
    const rows = await p.$$eval('.sc-st-t tbody .sc-act', (r) => r.map((x) => [((x.querySelector('th b') || {}).textContent || '').trim(), ((x.querySelector('.sc-spill') || {}).textContent || '').trim()]));
    const ids = Object.keys(best).filter((id) => (mod === 'd1-tools') === ['clientfile', 'famcode', 'forms', 'deadlines', 'support', 'lasc', 'selfhelp'].includes(id));
    for (const id of ids) {
      const row = rows.find((r) => r[0] === `${titles[id]} simulator`);
      if (!row) await bad(p, `${V} Scorecard ${tabName}: no row for "${titles[id]} simulator" (rows: ${rows.map((r) => r[0]).join(' | ')})`);
      else if (row[1] !== String(best[id])) await bad(p, `${V} Scorecard ${tabName}: ${id} shows ${row[1]}, expected best ${best[id]}`);
    }
    if (rows.length !== ids.length) await bad(p, `${V} Scorecard ${tabName}: ${rows.length} rows for ${ids.length} simulators`);
    await fits(p, `${V} Scorecard ${tabName}`);
  }
  flushErrs(ctx);
  await p.close();
  return { nLinks, nActs };
}

// the phone: no sideways scroll, no page errors
async function phone(browser) {
  const V = `${PHONE.width}×${PHONE.height}`, { p, ctx } = await newPage(browser, `http://localhost:${PORT_OFF}/`, PHONE, 'Phone');
  for (const mod of MODS) {
    ctx.at = `${V} ${mod} overview`; await openMod(p, mod);
    const ids = await simIds(p);
    for (const id of ids) {
      ctx.at = `${V} ${id}`;
      await p.evaluate((id) => FLTools.open(id), id); await p.waitForSelector(`.tsim[data-sim="${id}"]`);
      for (const when of ['open', 'checked']) {
        if (when === 'checked') await p.evaluate(() => FLTools.check());
        await settle(p);
        const w = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, wide: [...document.querySelectorAll('.tsim *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('[style*="overflow"]')).slice(0, 3).map((e) => e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0]) }));
        if (w.sw > w.iw + 1) await bad(p, `${V} ${id} (${when}): the page scrolls sideways ${w.sw - w.iw}px (wide: ${w.wide.join(', ')})`);
      }
      await p.evaluate(() => FLTools.close());
    }
  }
  flushErrs(ctx);
  await p.close();
}

// 🤖 the coach in every simulator, on the Worker with a key
async function coach(browser) {
  const V = '1366×768 (AI on)', { p, ctx } = await newPage(browser, `http://localhost:${PORT_ON}/`, DESKTOP[0], 'AI');
  let n = 0;
  for (const mod of MODS) {
    await openMod(p, mod);
    for (const id of await simIds(p)) {
      const tag = `${V} ${id}`; ctx.at = tag;
      await p.evaluate((id) => FLTools.open(id), id); await p.waitForSelector(`.tsim[data-sim="${id}"]`);
      if (await p.$('.tl-actions .fl-ai-btn')) await bad(p, `${tag}: 🤖 AI Coach is in the action bar before any check`);
      // a little work so the run isn't empty
      const sel = p.locator('.tsim-screen select').first(); if (await sel.count()) await sel.selectOption({ index: 1 }).catch(() => {});
      await p.click('.tl-actions .tl-gold');
      if (!(await p.waitForSelector('.tl-actions .fl-ai-btn', { state: 'visible', timeout: 5000 }).catch(() => null))) { await bad(p, `${tag}: 🤖 AI Coach isn't shown after ✓ Check my work`); continue; }
      const score = await bestHtml(p), before = seen.length;
      for (const how of ['Escape', '✕', 'Got it', 'backdrop']) {
        ctx.at = `${tag} coach, closed with ${how}`;
        await p.click('.tl-actions .fl-ai-btn');
        if (!(await p.waitForSelector('#fl-ai-dlg.on .fl-ai-sum', { timeout: 15000 }).catch(() => null))) { await bad(p, `${tag}: the coach's dialog never showed its review`); break; }
        const box = await p.$eval('#fl-ai-dlg .fl-ai-card', (c) => { const r = c.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, txt: c.textContent }; });
        if (box.t < 0 || box.l < 0 || box.b > 768 + 1 || box.r > 1366 + 1) await bad(p, `${tag}: the coach's card runs off the window (${JSON.stringify({ t: box.t, b: box.b, l: box.l, r: box.r })})`);
        for (const w of ['A solid first run.', 'Matter name', 'Got it']) if (!box.txt.includes(w)) await bad(p, `${tag}: the coach's dialog lacks "${w}"`);
        if (how === 'Escape') await p.keyboard.press('Escape');
        else if (how === '✕') await p.click('#fl-ai-dlg .fl-ai-x');
        else if (how === 'Got it') await p.click('#fl-ai-dlg .fl-ai-ok');
        else await p.mouse.click(5, 5);
        await settle(p);
        if (await p.$('#fl-ai-dlg.on')) await bad(p, `${tag}: ${how} doesn't close the coach's dialog`);
        if (!(await p.$(`.tsim[data-sim="${id}"]`))) { await bad(p, `${tag}: closing the coach with ${how} left the simulator`); break; }
        if ((await bestHtml(p)) !== score) await bad(p, `${tag}: the score changed after the coach (${how})`);
      }
      if (seen.length - before !== 1) fail.push(`${tag}: one run asked Claude ${seen.length - before} times`);
      const q = seen[seen.length - 1];
      if (q && !JSON.stringify(q.body.messages || '').includes(titles15[id] || id)) fail.push(`${tag}: the request to Claude doesn't name the simulator`);
      n++;
      flushErrs(ctx);
    }
  }
  if (SHOTS) { await p.click('.tl-actions .fl-ai-btn').catch(() => {}); await p.waitForSelector('#fl-ai-dlg.on .fl-ai-sum', { timeout: 5000 }).catch(() => {}); await shot(p, 'coach-sample'); await p.keyboard.press('Escape'); }
  flushErrs(ctx);
  await p.close();
  return n;
}
let titles15 = {};

(async () => {
  const t0 = Date.now(), procs = [];
  let browser;
  try {
    await new Promise((ok) => mock.listen(PORT_MOCK, ok));
    procs.push(await start(PORT_OFF, {}), await start(PORT_ON, { ANTHROPIC_API_KEY: 'sk-ant-test-not-real', ANTHROPIC_BASE_URL: `http://localhost:${PORT_MOCK}` }));
    browser = await chromium.launch();
    { const p = await browser.newPage(); await p.goto(`http://localhost:${PORT_OFF}/`); titles15 = await p.evaluate(() => Object.fromEntries(Object.entries(FLTools.SIMS).map(([k, v]) => [k, v.title]))).catch(() => ({})); await p.close(); }
    let links = 0, acts = 0;
    for (const vp of DESKTOP) { const r = await desktop(browser, vp); links += r.nLinks; acts += r.nActs; }
    await phone(browser);
    const coached = await coach(browser);
    const secs = Math.round((Date.now() - t0) / 1000);
    const what = `15 simulators at ${DESKTOP.map((v) => v.width + '×' + v.height).join(', ')} and ${PHONE.width}×${PHONE.height}; ${acts} control actions, ${links} links, the coach in ${coached} simulators (${seen.length} calls to the stand-in)`;
    if (fail.length) { console.error(`crawl-sims: ${fail.length} problem(s) (seed ${SEED}, ${secs}s; ${what})\n - ` + fail.join('\n - ')); process.exitCode = 1; }
    else console.log(`crawl-sims: OK (seed ${SEED}, ${secs}s): ${what}`);
  } catch (e) { console.error(`crawl-sims: the crawler itself failed (seed ${SEED}):`, e); if (fail.length) console.error(' - ' + fail.join('\n - ')); process.exitCode = 2; }
  finally { if (browser) await browser.close().catch(() => {}); for (const s of procs) s.kill(); mock.close(); }
})();
