// 🎯 Why this activity (js/fl-why.js): every practical has its rationale card, as in the CM course. Each Practice Lab
// activity (each day's lab sim, "<sim>#<activity>") and each simulator in a tools module ("tool-<sim>") needs why, risk
// and builds; no entry is left over for an activity that's gone. Usage: node .github/scripts/why.cjs
const assert = require('node:assert');
global.window = { CS_PRACTICE: {}, esc: (s) => String(s) };
require('../../js/cs-course.js'); require('../../js/fl-practice.js'); require('../../js/fl-why.js');
const W = window.FLWhy.WHY, want = [], fail = [];
for (const d of window.LN_COURSE.days) for (const m of d.modules) {
  if (m.kind === 'tools') for (const t of m.items || []) if (t.sim) want.push('tool-' + t.sim);
  const s = m.kind === 'practice' && window.CS_PRACTICE[m.sim];
  if (s && s.scenarios.length > 1) s.scenarios.forEach((_, i) => want.push(`${m.sim}#${i}`));
}
for (const k of want) { const w = W[k];
  if (!w) fail.push(`${k}: no Why this activity entry`);
  else for (const f of ['why', 'risk', 'builds']) if (!w[f] || String(w[f]).length < 20) fail.push(`${k}: "${f}" is missing or too short`); }
for (const k of Object.keys(W)) if (!want.includes(k)) fail.push(`${k}: an entry for an activity the course doesn't have`);
assert.ok(want.length >= 40, `expected every practical (found ${want.length})`);
if (fail.length) { console.error(fail.join('\n')); process.exit(1); }
console.log(`OK: all ${want.length} practical activities have their 🎯 Why this activity card.`);
