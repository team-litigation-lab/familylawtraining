// 🎮 Know Your Tools (View 2) and its simulators (View 4): each opens from its row in the task sequence, fits one screen
// without scrolling at 1366×768, 1440×900 and 1280×720, scores 100 when worked right and 0 when left empty, saves its best score, and shows on the Scorecard's 🧰 Tools tab.
// Usage: node .github/scripts/sims.cjs http://localhost:8787/ [screenshot-dir]   (server.mjs with PORTAL_SSO_SECRET=ci-portal)
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const assert = require('node:assert');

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
const fill = (p, k, v) => p.fill(`.tsim [data-k="${k}"]`, v);
const choose = (p, k, v) => p.selectOption(`.tsim [data-k="${k}"]`, v);
const tab = (p, label) => p.click(`.ts-tabs button:has-text("${label}")`);

// the right work for each simulator
const SOLVE = {
  async clientfile(p){
    await fill(p, 'mname', 'In re Marriage of Pierce'); await fill(p, 'caseno', '26STFL04812'); await choose(p, 'court', 'LASC · Stanley Mosk Courthouse');
    await fill(p, 'client', 'Lauren Pierce'); await choose(p, 'role', 'Petitioner'); await fill(p, 'other', 'Daniel Pierce'); await fill(p, 'oc', 'Atty. Marcus Lee');
    await fill(p, 'dom', '04/22/2016'); await fill(p, 'dos', '9/30/2026');
    await tab(p, 'Trust Ledger');
    for (const [d, t, a] of [['11/24/2026', 'Deposit', '5,000'], ['12/01/2026', 'Payment from trust', '$3800']]) {
      await fill(p, 'ldate', d); await choose(p, 'ltype', t); await fill(p, 'ldesc', 'x'); await fill(p, 'lamt', a); await p.click('.tsim button:has-text("Add entry")');
    }
    assert.match(await p.textContent('.ts-table tbody'), /\$1,200\.00/, 'the ledger runs its balance');
    await p.check('.tsim [data-k="replenish"]');
    await tab(p, 'Notes'); await choose(p, 'ncat', 'Billing / trust'); await fill(p, 'note', 'Paid Invoice #1042 ($3,800) from trust; balance $1,200. Sent the replenishment request to bring trust to $5,000.');
  },
  async famcode(p){
    await p.fill('.tsim [data-k="q"]', 'residency'); await p.click('.ts-res:has-text("2320")'); assert.match(await p.textContent('.ts-doc'), /six months/);
    const a = ['2320', '2339', '770', '§3044', '4055', '2104']; for (let i = 0; i < a.length; i++) await fill(p, 'a' + i, a[i]);
  },
  async forms(p){
    for (const f of ['FL-100', 'FL-110', 'FL-105']) await p.check(`.ts-form:has(b:text-is("${f}")) input`);
    await tab(p, 'Packet 2'); for (const f of ['FL-140', 'FL-150', 'FL-142', 'FL-141']) await p.check(`.ts-form:has(b:text-is("${f}")) input`);
    await tab(p, 'Fill FL-100'); await fill(p, 'pet', 'Lauren Pierce'); await fill(p, 'resp', 'Daniel Pierce'); await fill(p, 'fdom', '04/22/2016'); await fill(p, 'fdos', '09/30/2026');
    await fill(p, 'ly', '10'); await fill(p, 'lm', '5'); await choose(p, 'ground', { index: 1 }); await choose(p, 'pos', 'FL-115');
  },
  async deadlines(p){
    const want = ['2026-12-09', '2027-01-04', '2027-02-08', '2027-02-19', '2027-05-10'], MONTHS = ['2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05'];
    for (let i = 0; i < want.length; i++) {
      await p.click(`.ts-dlb >> nth=${i}`);
      const go = MONTHS.indexOf(want[i].slice(0, 7)), at = await p.evaluate(() => { const b = document.querySelector('.ts-cal-h b').textContent; return b; });
      const now = MONTHS.indexOf(new Date(Date.parse('1 ' + at)).toISOString().slice(0, 7)) ;
      for (let k = now; k < go; k++) await p.click('.ts-cal-h button >> nth=1');
      for (let k = now; k > go; k--) await p.click('.ts-cal-h button >> nth=0');
      await p.click(`.ts-day[onclick*="${want[i]}"]`);
    }
  },
  async support(p){
    await fill(p, 'kids', '2'); await fill(p, 'ts', '17%'); await fill(p, 'lw', '$6,500'); await fill(p, 'lr', '455'); await choose(p, 'lf', 'Head of household');
    await fill(p, 'dw', '10400'); await fill(p, 'db', '1,000.00'); await fill(p, 'dh', '420'); await choose(p, 'df', 'Single'); await choose(p, 'next', { index: 1 });
  },
  async lasc(p){
    await fill(p, 'cq', '26stfl04812'); await p.click('.tsim button:has-text("Search")'); assert.match(await p.textContent('.ts-doc'), /Dept\. 2/);
    await fill(p, 'hd', '03/04/2027'); await fill(p, 'dept', 'Dept. 2');
    await tab(p, 'Courthouses'); await choose(p, 'addr', 'Stanley Mosk Courthouse');
    await tab(p, 'eFiling'); for (const s of ['sign-off', 'Sign in to', 'Enter the case', 'Upload the PDF', 'Submit,', 'Save the conformed']) await p.click(`.ts-ob:has-text("${s}")`);
  },
  async selfhelp(p){
    const a = [1, 7, 2, 7, 3, 7]; for (let i = 0; i < a.length; i++) await choose(p, 'm' + i, { index: a[i] });
  }
};
// 💻 Legal VA App Simulators
const PIERCE = 'Pierce (26STFL04812)';
const APPS = {
  async inbox(p){
    const want = [[PIERCE, 'Court notice', 1], [PIERCE, 'Opposing counsel', 2], [PIERCE, 'Client', 3], ['Not a client matter', 'Phishing', 4],
      ['Castellanos (Dissolution)', 'Billing / trust', 5], [PIERCE, 'Court notice', 6]];
    for (let i = 0; i < want.length; i++) {
      await p.click(`.ts-mrow >> nth=${i}`);
      await choose(p, 'm' + i, want[i][0]); await choose(p, 'l' + i, want[i][1]); await choose(p, 'n' + i, { index: want[i][2] });
    }
  },
  async calendar(p){
    const ev = async (o) => {
      await fill(p, 'ev_title', o.t); await fill(p, 'ev_date', o.d); await choose(p, 'ev_time', o.time); await choose(p, 'ev_type', o.type); await fill(p, 'ev_loc', o.loc);
      for (const k of o.on) await p.check(`.tsim [data-k="${k}"]`);
      await p.click('.tsim button:has-text("Add event")');
    };
    await ev({ t: 'Pierce: RFO hearing', d: '03/04/2027', time: '8:30 AM', type: 'Hearing', loc: 'Dept. 2, Stanley Mosk', on: ['a_w', 'a_l', 'r_1w', 'r_1d'] });
    await ev({ t: 'Pierce: reply papers due', d: '2/25/2027', time: 'All day', type: 'Deadline', loc: '', on: ['a_w'] });
    await ev({ t: 'Pierce: CCRC', d: '02/10/2027', time: '9:00 AM', type: 'Appointment', loc: 'Family Court Services', on: ['a_w', 'a_l', 'r_1d'] });
    assert.strictEqual(await p.$$eval('.ts-table tbody tr', (r) => r.length), 3, 'three events on the calendar');
  },
  async efile(p){
    await choose(p, 'court', 'LASC · Family Law'); await fill(p, 'caseno', '26STFL04812'); await choose(p, 'ftype', 'Subsequent filing'); await choose(p, 'party', { index: 1 });
    await tab(p, 'Documents'); const r = ['Lead document', 'Attachment', 'Attachment', "Don't file", "Don't file"]; for (let i = 0; i < r.length; i++) await choose(p, 'd' + i, r[i]);
    await tab(p, 'Service'); await p.check('.tsim [data-k="es_m"]'); await p.check('.tsim [data-k="nt_w"]');
    await tab(p, 'Notifications'); await choose(p, 'rej', { index: 1 });
  },
  async esign(p){
    for (const [n, e, r] of [['Lauren Pierce', 'lauren.pierce@example.com', 'Needs to sign'], ['Atty. Elena Whitmore', 'ewhitmore@whitmorefamilylaw.example', 'Receives a copy']]) {
      await fill(p, 'rn', n); await fill(p, 're', e); await choose(p, 'rr', r); await p.click('.tsim button:has-text("+ Add")');
    }
    await choose(p, 'sA', 'Date signed'); await choose(p, 'sB', 'Full name'); await choose(p, 'sC', 'Signature');
    await fill(p, 'subj', 'Pierce: please sign your FL-150'); await choose(p, 'reply', { index: 1 });
  },
  async time(p){
    const rows = [[PIERCE, '0.3', 'Billable'], [PIERCE, '.4', 'Billable'], ['Firm / administrative', '0.1', 'Non-billable'], ['Castellanos (Dissolution)', '0.4', 'Billable'], [PIERCE, '0.2', 'Billable']];
    for (let i = 0; i < rows.length; i++) { await choose(p, 'tm' + i, rows[i][0]); await fill(p, 'th' + i, rows[i][1]); await choose(p, 'tb' + i, rows[i][2]); }
    await fill(p, 'tot', '1.3'); await fill(p, 'amt', '$162.50');
  },
  async serve(p){
    await fill(p, 'who', 'Daniel Pierce'); await fill(p, 'addr', '4410 Larkspur Lane, Glendale, CA 91206');
    await choose(p, 'server', 'Registered process server'); await choose(p, 'method', 'Personal service');
    for (const f of ['FL-100', 'FL-110', 'FL-105', 'FL-120']) await p.check(`.ts-form:has(b:text-is("${f}")) input`);
    await fill(p, 'notes', 'Home after 6:00 pm on weekdays. Do not serve him at the children\'s school.');
    await tab(p, 'Proof of service'); await fill(p, 'pdate', '11/09/2026'); await choose(p, 'pform', { index: 1 }); await fill(p, 'rdue', '12/09/2026');
  },
  async portal(p){ for (let i = 0; i < 6; i++) await choose(p, 'p' + i, { index: i + 1 }); },
  async vault(p){
    const v = [['Pleadings', '2026-11-02 FL-100 Petition - Lauren Pierce'], ['Financial', '2026-11-30 Pay stub - Lauren Pierce'], ['Pleadings', '2026-11-09 FL-115 Proof of Service - Daniel Pierce'],
      ['Correspondence', '2026-12-03 Email re proposed stipulation - Marcus Lee'], ['Court notices', '2026-12-04 Notice of Hearing - LASC'], ['Billing', '2026-12-01 Invoice 1042 - Lauren Pierce']];
    for (let i = 0; i < v.length; i++) { await choose(p, 'vf' + i, v[i][0]); await fill(p, 'vn' + i, v[i][1]); }
    await p.check('.tsim [data-k="redact"]');
  }
};
// each tools module: how to open it, its simulators' solvers, and its Scorecard tab
const MODULES = [
  { name: 'Know Your Tools', open: (p) => p.click('.kt-card .btn'), solve: SOLVE, tab: '🧰 Tools' },
  { name: 'Legal VA App Simulators', open: (p) => p.evaluate(() => window.openModule(1, 'd1-apps')), solve: APPS, tab: '💻 VA Apps' }
];

(async () => {
  const browser = await chromium.launch(), fail = [];
  for (const vp of [{ width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1280, height: 720 }]) {
    const p = await browser.newPage({ viewport: vp }), errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'stub' }));
    await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ first: 'Sim', last: 'Check' + vp.width + '-' + Date.now(), b: 'B100926', exp: Date.now() + 300000 })));
    await p.waitForSelector('.day-card');
    // 🧪 Next activity under the Day cards (the CM course's dashboard footer): a new trainee's is the first simulator
    if (!/Next activity\s*Day 1: The Client File/.test(await p.textContent('.fl-next-btn').catch(() => ''))) fail.push(`${vp.width}×${vp.height} 🧪 Next activity doesn't name Day 1's first simulator`);
    else { await p.click('.fl-next-btn'); await p.waitForSelector('.tsim[data-sim="clientfile"]'); }
    for (const M of MODULES) {
    await p.click('.nav button:has-text("Dashboard")'); await p.waitForSelector('.day-card');
    await M.open(p); await p.waitForSelector('.ktv');
    await settle(p); for (const x of await scrolls(p)) fail.push(`${vp.width}×${vp.height} ${M.name} overview: ${x}`);
    if (SHOTS && vp.width === 1366) await p.screenshot({ path: `${SHOTS}/ktv-${M.tab.slice(-4).trim()}.png` });
    const sims = await p.$$eval('.ktv-row[onclick^="FLTools.open"]', (bs) => bs.map((b) => b.getAttribute('onclick').match(/'(\w+)'/)[1]));
    assert.deepStrictEqual(sims.sort(), Object.keys(M.solve).sort(), `every ${M.name} row has its simulator`);
    const SOLVE = M.solve;
    for (const id of Object.keys(SOLVE)) {
      const tag = `${vp.width}×${vp.height} ${id}`;
      await p.click(`.ktv-row[onclick="FLTools.open('${id}')"]`); await p.waitForSelector('.tsim');
      await p.click('.tsim button:has-text("Check my work")');
      if (!/This run <b>0<\/b>/.test(await p.innerHTML('.tsim-best'))) fail.push(`${tag}: an empty run should score 0`);
      await settle(p); for (const x of await scrolls(p)) fail.push(`${tag} (every task missed, all the feedback shown): ${x}`);
      if (SHOTS && vp.width === 1366) await p.screenshot({ path: `${SHOTS}/sim-${id}-empty.png` });
      await p.click('.tsim button:has-text("Start over")');
      await SOLVE[id](p);
      await settle(p); for (const x of await scrolls(p)) fail.push(`${tag} (worked): ${x}`);
      if (SHOTS && vp.width === 1366) await p.screenshot({ path: `${SHOTS}/sim-${id}.png` });
      await p.click('.tsim button:has-text("Check my work")');
      const best = await p.innerHTML('.tsim-best'), missed = await p.$$eval('.tsim-tasks li:not(.ok) b', (b) => b.map((x) => x.textContent));
      if (!/This run <b>100<\/b>/.test(best)) fail.push(`${tag}: the right work scored ${best.replace(/<[^>]+>/g, '')}; missed: ${missed.join(' | ')}`);
      await settle(p); for (const x of await scrolls(p)) fail.push(`${tag} (checked): ${x}`);
      if (SHOTS && vp.width === 1366) await p.screenshot({ path: `${SHOTS}/sim-${id}-checked.png` });
      await p.click('.tl-actions .tl-back'); await p.waitForSelector('.ktv');
      if (!(await p.textContent(`.ktv-row[onclick="FLTools.open('${id}')"]`)).includes('100')) fail.push(`${tag}: the card doesn't show the best score`);
    }
    await p.click('.nav button:has-text("Scorecard")'); await p.waitForSelector('.sc-card');
    await p.click(`.sc-ttab:has-text("${M.tab}")`); await p.waitForSelector('.sc-st-t tbody .sc-act');
    const rows = await p.$$eval('.sc-st-t tbody .sc-act .sc-spill', (s) => s.map((x) => x.textContent));
    const n = Object.keys(SOLVE).length;
    if (rows.length !== n || rows.some((r) => r !== '100')) fail.push(`${vp.width}×${vp.height} Scorecard ${M.tab}: ${rows.join(',')}`);
    if (SHOTS && vp.width === 1366) await p.screenshot({ path: `${SHOTS}/sim-scorecard-${n}.png` });
    }
    // with every simulator run, 🧪 Next activity moves on to Day 1's Practice Lab
    await p.click('.nav button:has-text("Dashboard")'); await p.waitForSelector('.day-card');
    const nx = await p.textContent('.fl-next-btn').catch(() => '');
    if (!/Day 1: Practice Lab: The Castellanos File/.test(nx)) fail.push(`${vp.width}×${vp.height} 🧪 Next activity after every simulator: "${nx}"`);
    else { await p.click('.fl-next-btn'); await p.waitForSelector('.pl'); }
    if (errs.length) fail.push(`${vp.width}×${vp.height} page errors: ${errs.join(' | ')}`);
    await p.close();
  }
  await browser.close();
  if (fail.length) { console.error(fail.join('\n')); process.exit(1); }
  console.log('OK: each Know Your Tools and VA App simulator fits one screen, scores 100 when worked right, and shows on the Scorecard.');
})().catch((e) => { console.error(e); process.exit(1); });
