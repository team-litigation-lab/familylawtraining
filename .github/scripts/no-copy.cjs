// 🛡 A trainee can't copy, print or screenshot the course (js/lsh-no-copy.js, wired by js/lsh-no-copy-wire.js), and a trainer can.
// Against .github/scripts/server.mjs started with MASTER_ADMIN_PASSWORD=ci-admin and PORTAL_SSO_SECRET=ci-portal: a trainee
// from the Portal gets the watermark with their name; copy, right-click and Ctrl+C on the lesson are stopped; a tool's answer
// box still takes typing and a paste; Sign out lifts it all. The admin signed in with the password has no watermark and can copy.
// Usage: node .github/scripts/no-copy.cjs http://localhost:8787/
const { chromium } = require('playwright');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const BASE = process.argv[2] || 'http://localhost:8787/';
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ticket = (t) => { const p = b64u(JSON.stringify(t)); return `${p}.${b64u(crypto.createHmac('sha256', 'portal-sso:ci-portal').update(p).digest())}`; };
// Dispatches a cancellable copy / contextmenu on the element; true when the page stopped it.
const stopped = (p, sel, type) => p.$eval(sel, (el, type) => {
  const e = type === 'contextmenu' ? new MouseEvent(type, { bubbles: true, cancelable: true }) : new ClipboardEvent(type, { bubbles: true, cancelable: true, clipboardData: new DataTransfer() });
  el.dispatchEvent(e); return e.defaultPrevented;
}, type);
const mark = (p) => p.evaluate(() => { const m = document.getElementById('lsh-no-copy-mark'); return m && m.isConnected ? decodeURIComponent(getComputedStyle(m).backgroundImage) : ''; });

// 🗂 the Lien Desk's Case File: is a document's ⬇ Download / Print button there to use? (a course document stays in the
// course: a trainee has none; a trainer does)
const deskPrint = async (p) => {
  await p.evaluate(() => { goto('desk'); LNDesk.tab('file'); });
  await p.waitForSelector('.ld-doc', { state: 'attached' });
  return p.evaluate(() => { const b = [...document.querySelectorAll('.ld-view-bar button')].find((x) => /Download \/ Print/.test(x.textContent)); return !!b && getComputedStyle(b).display !== 'none'; });
};

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
  await ctx.route(/canva\.com|drive\.google\.com|fonts\.(googleapis|gstatic)\.com|pages\.dev/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '' }));
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));

  // A trainee from the Portal.
  await p.goto(BASE + '?ticket=' + encodeURIComponent(ticket({ first: 'Grace', last: 'Hopper', b: 'B122826', exp: Date.now() + 5 * 60 * 1000 })));
  await p.waitForSelector('.day-card');
  await p.waitForFunction(() => document.getElementById('lsh-no-copy-mark'), null, { timeout: 5000 }).catch(() => assert.fail('a trainee gets the watermark'));
  assert.match(await mark(p), /Grace Hopper/, 'the watermark carries the trainee\'s name');
  assert.equal(await p.$eval('#lsh-no-copy-mark', (m) => getComputedStyle(m).pointerEvents), 'none', 'the watermark lets every click through');
  assert.ok(await stopped(p, '.day-card', 'copy'), 'copying the lesson is stopped');
  assert.ok(await stopped(p, '.day-card', 'contextmenu'), 'right-click on the lesson is stopped');
  await p.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  await p.keyboard.press('Control+A'); await p.keyboard.press('Control+C');
  assert.equal(await p.evaluate(() => String(getSelection())), '', 'Ctrl+A selects nothing on the lesson');
  assert.match(await p.textContent('#lsh-no-copy-toast'), /aren't allowed/, 'the trainee is told why');
  await p.keyboard.press('PrintScreen');
  assert.equal(await p.$eval('#lsh-no-copy-shade', (s) => s.style.display), 'block', 'Print Screen blanks the page');
  await p.emulateMedia({ media: 'print' });
  assert.equal(await p.$eval('#app', (a) => getComputedStyle(a).display), 'none', 'a printed page is blank');
  await p.emulateMedia({ media: 'screen' });

  // An answer box still takes typing, selecting and a paste.
  await p.evaluate(() => { state.dayNum = 1; state.step = 1; goto('player'); });
  await p.click('.ktv-row:has-text("Family Code")');
  const box = 'input.ts-in[data-k="q"]';
  await p.waitForSelector(box);
  await p.fill(box, '');
  await p.type(box, 'custody');
  assert.equal(await p.inputValue(box), 'custody', 'typing in an answer box works');
  assert.ok(!(await stopped(p, box, 'copy')), 'copying inside an answer box works');
  await p.evaluate(() => navigator.clipboard.writeText(' 3011'));
  await p.focus(box); await p.keyboard.press('End'); await p.keyboard.press('Control+V');
  assert.equal(await p.inputValue(box), 'custody 3011', 'pasting into an answer box works');
  await p.keyboard.press('Control+A');
  assert.equal(await p.$eval(box, (i) => i.selectionEnd - i.selectionStart), 'custody 3011'.length, 'selecting in an answer box works');

  // 🗂 a Lien Desk document has no ⬇ Download / Print for a trainee, and LNDesk.print() doesn't print it (no blank page)
  assert.equal(await deskPrint(p), false, 'a trainee sees no Download / Print on a Lien Desk document');
  assert.equal(await p.evaluate(() => { const w = document.querySelector('.ld-doc').contentWindow, p0 = w.print; let called = false;
    w.print = () => { called = true; }; LNDesk.print(); w.print = p0; return called; }), false, "LNDesk.print() doesn't print a course document for a trainee");

  // Sign out: the sign-in screen is unrestricted.
  await p.evaluate(() => logout());
  await p.waitForSelector('#gate-apass', { state: 'attached' });
  assert.equal(await mark(p), '', 'signing out takes the watermark away');

  // The admin: no watermark, and copying works.
  await p.goto(BASE);
  await p.waitForSelector('#gate-apass');
  await p.fill('#gate-apass', 'ci-admin');
  await p.click('#gate-box .go');
  await p.waitForSelector('.day-card');
  await p.waitForTimeout(200);
  assert.equal(await mark(p), '', 'an admin has no watermark');
  assert.ok(!(await stopped(p, '.day-card', 'copy')), 'an admin can copy');
  assert.ok(!(await stopped(p, '.day-card', 'contextmenu')), 'an admin can right-click');
  assert.ok(!(await p.evaluate(() => document.documentElement.classList.contains('lsh-no-copy'))), 'an admin can select text');

  assert.equal(await deskPrint(p), true, 'a trainer sees Download / Print on a Lien Desk document');
  assert.deepEqual(errors, [], 'no page errors');
  await browser.close();
  console.log('no-copy: a trainee is watermarked and can\'t copy, print or screenshot the lesson; answer boxes work; an admin is unrestricted');
})().catch((e) => { console.error(e); process.exit(1); });
