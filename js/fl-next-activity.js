/* 🧪 NEXT ACTIVITY on the dashboard, under the day cards (as in the Case Management course: js/cm-next-activity.js)
   A row right under the Day cards holds one button that opens the trainee's next unfinished practical activity: the first,
   in the course's order (Day 1 first, each day's modules in order), that has never been run:
     · a simulator in a tools module (🧰 Know Your Tools, 💻 Legal VA App Simulators): opens it, as its row does;
     · a day's 🧪 Practice Lab (a practice sim of several activities, not the Knowledge Check): opens it, as 🧪 Practice does.
   Run means a result is saved (progress.practice["tool-<sim>"] or progress.practice[<lab id>]), whatever its score.
   With every activity run, or for a trainer, the row is not shown.
   Adds; changes no route, key, score or existing button. index.html's viewDashboard places FLNext.row(). */
(function(){
"use strict";
const E = (t) => window.esc(t == null ? "" : String(t));
const saved = (k) => { const p = (((window.state || {}).progress || {}).practice) || {}; return !!(p[k] && typeof p[k].best === "number"); };
const isLab = (m) => { const s = (window.CS_PRACTICE || {})[m.sim || m.id]; return !!(m.kind === "practice" && s && (s.scenarios || []).length > 1); };

/* the next unfinished activity: { day, mod, sim, title }, or null when every one has been run */
function next(){
  for(const d of ((window.LN_COURSE || {}).days || [])) for(const m of d.modules){
    if(m.kind === "tools" && window.FLTools){
      const t = FLTools.list(m).find((x) => !saved("tool-" + x.id));
      if(t) return { day: d.day, mod: m.id, sim: t.id, title: t.title };
    }else if(isLab(m) && !saved(m.id)){
      return { day: d.day, mod: m.id, sim: null, title: m.title.replace(/^Practice Lab:\s*/, "Practice Lab: ") };
    }
  }
  return null;
}
function go(){
  const n = next(); if(!n) return;
  window.openModule(n.day, n.mod);
  if(n.sim && window.FLTools) FLTools.open(n.sim);
}
function row(){
  const st = window.state || {};
  if(st.isAdmin || !st.progress) return "";
  const n = next(); if(!n) return "";
  return `<div class="fl-next-foot"><button type="button" class="dash-resume-btn fl-next-btn" onclick="FLNext.go()" title="Open your next unfinished practical activity">🧪 Next activity<span>Day ${n.day}: ${E(n.title)}</span></button></div>`;
}
window.FLNext = { next, go, row };
})();
