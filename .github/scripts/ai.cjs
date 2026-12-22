// 🤖 The AI Coach end to end, against a stand-in for Claude's Messages API (no key, no cost):
//  - with no ANTHROPIC_API_KEY on the Worker the button never shows;
//  - with one, a simulator shows 🤖 AI Coach after ✓ Check my work, and a Practice Lab on its final score;
//  - the Worker's request: the model, low effort, a JSON-schema reply, server-side fallbacks, no prefill or sampling
//    parameters, the trainee's run inside <run>, and the key only in a header (x-api-key or Authorization);
//  - the dialog shows the coach's sections, and never changes the score; an error from Claude shows as plain words.
// Usage: node .github/scripts/ai.cjs [screenshot-dir]   (starts its own servers; run from the repository root)
const SHOTS = process.argv[2];
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const http = require('node:http');
const crypto = require('node:crypto');

const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };
const COACH = { summary: 'A solid first run.', did_well: ['You logged the trust deposit.'], fix: [{ item: 'Matter name', why: 'The caption must match the court.', how: 'Copy it from the filed petition.' }], next_time: ['Check the case number twice.'] };
const seen = []; let mode = 'ok';
const mock = http.createServer((req, res) => {
  const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => {
    const body = JSON.parse(Buffer.concat(chunks).toString() || '{}');
    seen.push({ path: req.url, key: req.headers['x-api-key'] || String(req.headers.authorization || '').replace(/^Bearer /, ''), beta: req.headers['anthropic-beta'], body });
    if (mode === 'busy') { res.writeHead(429, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ type: 'error', error: { type: 'rate_limit_error', message: 'slow down' } })); return; }
    const text = /ready/.test(JSON.stringify(body.messages)) && !body.output_config.format ? 'ready' : JSON.stringify(COACH);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: 'msg_1', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text }], usage: { input_tokens: 1, output_tokens: 1 } }));
  });
});
const start = (port, extra) => new Promise((ok) => {
  const s = spawn('node', ['.github/scripts/server.mjs', String(port)], { env: Object.assign({}, process.env, { PORTAL_SSO_SECRET: 'ci-portal', MASTER_ADMIN_PASSWORD: 'ci-admin' }, extra), stdio: ['ignore', 'pipe', 'inherit'] });
  s.stdout.on('data', (d) => { if (/listening/.test(d)) ok(s); });
});
const visible = (p, sel) => p.$eval(sel, (e) => getComputedStyle(e).display !== 'none').catch(() => false);

(async () => {
  const fail = [];
  await new Promise((ok) => mock.listen(8811, ok));
  const off = await start(8812, {}), on = await start(8813, { ANTHROPIC_API_KEY: 'sk-ant-test-not-real', ANTHROPIC_BASE_URL: 'http://localhost:8811' });
  const browser = await chromium.launch();
  try {
    for (const [base, has] of [['http://localhost:8812/', false], ['http://localhost:8813/', true]]) {
      const p = await browser.newPage({ viewport: { width: 1366, height: 768 } }), errs = [];
      p.on('pageerror', (e) => errs.push(e.message));
      await p.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
      await p.goto(base + '?ticket=' + encodeURIComponent(ticket({ first: 'Ai', last: 'Check' + Date.now() + (has ? 'On' : 'Off'), b: 'B100926', exp: Date.now() + 300000 })));
      await p.waitForSelector('.day-card');
      // the Client File simulator: check it, then the coach
      await p.evaluate(() => { openModule(1, 'd1-tools'); FLTools.open('clientfile'); });
      await p.waitForSelector('.tsim[data-sim=clientfile]');
      await p.click('.tl-actions .tl-gold');
      await p.waitForTimeout(400);
      const shown = await visible(p, '.tl-actions .fl-ai-btn');
      if (shown !== has) { fail.push(`${has ? 'with' : 'without'} a key: the simulator's 🤖 AI Coach is ${shown ? 'shown' : 'hidden'}`); }
      if (has && shown) {
        const score = await p.textContent('.tsim-best');
        await p.click('.tl-actions .fl-ai-btn');
        await p.waitForSelector('.fl-ai-sum', { timeout: 15000 }).catch(() => fail.push('the coach never answered'));
        if (SHOTS) await p.screenshot({ path: `${SHOTS}/ai-coach.png` });
        const txt = await p.textContent('.fl-ai-card');
        for (const w of ['A solid first run.', 'You logged the trust deposit.', 'Matter name', 'Copy it from the filed petition.', 'Check the case number twice.']) if (!txt.includes(w)) fail.push(`the coach's dialog lacks "${w}"`);
        await p.click('.fl-ai-ok');
        if (await visible(p, '#fl-ai-dlg')) fail.push("Got it doesn't close the dialog");
        if ((await p.textContent('.tsim-best')) !== score) fail.push('the score changed after the coach');
        const n = seen.length; await p.click('.tl-actions .fl-ai-btn'); await p.waitForSelector('.fl-ai-sum');
        if (seen.length !== n) fail.push('the same run asked Claude twice'); await p.keyboard.press('Escape');
        // the Worker's request to Claude
        const q = seen[0];
        if (!q) fail.push('the Worker never called Claude');
        else {
          if (q.path !== '/v1/messages?beta=true' && q.path !== '/v1/messages') fail.push(`the Worker called ${q.path}`);
          if (q.key !== 'sk-ant-test-not-real') fail.push('the key was not sent in a header');
          if (q.body.model !== 'claude-opus-5-6') fail.push(`model ${q.body.model}`);
          if (!q.body.output_config || q.body.output_config.effort !== 'low' || !q.body.output_config.format || q.body.output_config.format.type !== 'json_schema') fail.push('no low effort / JSON schema');
          if (q.body.fallbacks !== 'default' || !/server-side-fallback-2026-07-01/.test(q.beta || '')) fail.push('no server-side fallbacks');
          for (const k of ['temperature', 'top_p', 'top_k', 'thinking']) if (k in q.body) fail.push(`the request sends ${k}`);
          if (q.body.messages.length !== 1 || q.body.messages[0].role !== 'user' || !/<run>[\s\S]*Matter name and court case number[\s\S]*<\/run>/.test(q.body.messages[0].content)) fail.push("the run isn't in the user message");
          if (JSON.stringify(q.body).includes('sk-ant-test-not-real')) fail.push('the key is in the request body');
        }
        // an error from Claude: plain words, and ↻ Try again
        mode = 'busy'; await p.evaluate(() => FLTools.put('note', 'a different run')); await p.click('.tl-actions .tl-gold'); await p.click('.tl-actions .fl-ai-btn');
        await p.waitForSelector('.fl-ai-err', { timeout: 15000 }).catch(() => fail.push('a 429 shows no error'));
        if (!/busy/i.test(await p.textContent('.fl-ai-card').catch(() => ''))) fail.push('the 429 is not explained');
        mode = 'ok'; await p.click('.fl-ai-ft button:has-text("Try again")'); await p.waitForSelector('.fl-ai-sum', { timeout: 15000 }).catch(() => fail.push('Try again did not recover'));
        await p.keyboard.press('Escape');
        // nothing the page sees carries the key
        const leak = await p.evaluate(() => fetch('/api/ai/status', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (state.authToken || '') }, body: '{}' }).then((r) => r.text()));
        if (leak.includes('sk-ant')) fail.push('/api/ai/status returns the key');
        const ver = await p.evaluate(() => fetch('/api/version').then((r) => r.text()));
        if (!/AI Coach \(Claude\): on, claude-opus-5-6/.test(ver) || ver.includes('sk-ant')) fail.push(`/api/version: ${ver}`);
      }
      // Day 1's Practice Lab, played to the end: the coach on the final score
      await p.evaluate(() => { const d = dayByNum(1), st = stepsOf(d), k = st.findIndex((s) => s.module && s.module.id === 'd1-sim'); state.dayNum = 1; state.view = 'player'; state.step = k; render(); });
      await p.waitForSelector('.pl'); await p.click('.pl button:has-text("Start the practice")');
      for (let k = 0; k < 60 && !(await p.locator('.px-done').count()); k++) {
        if (await p.locator('.px-next button').count()) { await p.click('.px-next button'); continue; }
        const ins = p.locator('.pl-move input:not([disabled])');
        if (await ins.count()) { for (let i = 0; i < await ins.count(); i++) await ins.nth(i).fill('1'); await p.click('.pl-move button:has-text("Check")'); }
        else await p.locator('.pl-move .px-opt:not([disabled])').first().click();
      }
      const labShown = await visible(p, '.px-done .fl-ai-btn');
      if (SHOTS && has) await p.screenshot({ path: `${SHOTS}/ai-lab-done.png` });
      if (labShown !== has) fail.push(`${has ? 'with' : 'without'} a key: the lab's 🤖 AI Coach is ${labShown ? 'shown' : 'hidden'}`);
      if (has && labShown) {
        const n = seen.length; await p.click('.px-done .fl-ai-btn');
        await p.waitForSelector('.fl-ai-sum', { timeout: 15000 }).catch(() => fail.push("the lab's coach never answered"));
        const q = seen[n]; if (!q || !/"kind": "Practice Lab"/.test(q.body.messages[0].content)) fail.push("the lab's run wasn't sent as a Practice Lab");
      }
      for (const e of errs) fail.push(`page error: ${e}`);
      await p.close();
    }
  } finally { await browser.close(); off.kill(); on.kill(); mock.close(); }
  if (fail.length) { console.error('AI Coach: ' + fail.length + ' problem(s)\n - ' + fail.join('\n - ')); process.exit(1); }
  console.log('AI Coach: OK (hidden without a key; simulator and Practice Lab coaching; the request; errors; no key leaks)');
})();
