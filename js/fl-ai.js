/* ============================================================
   🤖 AI Coach: Claude explains a scored practice run (the Worker's /api/ai/coach, worker-claude.js)

   A simulator (js/fl-tools.js) shows 🤖 AI Coach after ✓ Check my work; a Practice Lab (js/cs-practice.js) shows it
   on its final score. The button shows only when the Worker has ANTHROPIC_API_KEY (/api/ai/status sets
   <html data-ai="on">), so nothing changes on a Worker without it. The score is never touched: it comes from the
   course's fixed rules; the coach only explains it, in a dialog over the page (outside #app, so no layout moves).
   A run's review is kept for the page's life, so asking twice doesn't ask Claude twice.
   ============================================================ */
(function(){
  const E = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let asked = false;
  const done = {};   // a run's review: { coach, model } or { error }
  let showing = null;

  function signedIn(){ const s = window.state || {}; return !s.secure || !!(s.authToken || s.adminToken); }
  function status(){
    if(asked || typeof window.api !== "function" || !signedIn()) return;
    asked = true;
    window.api("/api/ai/status", {}).then((j) => { if(j && j.on) document.documentElement.setAttribute("data-ai", "on"); }, () => { asked = false; });
  }
  function btn(call){ status(); return `<button type="button" class="tl-btn fl-ai-btn" onclick="${call}" title="Claude reviews this run: what went well, what to fix and why">🤖 AI Coach</button>`; }

  function shell(){
    let d = document.getElementById("fl-ai-dlg");
    if(!d){
      d = document.createElement("div"); d.id = "fl-ai-dlg"; d.className = "fl-ai-dlg"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "AI Coach");
      d.addEventListener("click", (e) => { if(e.target === d) close(); });
      document.addEventListener("keydown", (e) => { if(e.key === "Escape" && d.classList.contains("on")) close(); });
      document.body.appendChild(d);
    }
    return d;
  }
  function body(key, title, score){
    const r = done[key];
    const head = `<div class="fl-ai-hd"><p class="fl-ai-k">🤖 AI COACH</p><h3>${E(title)} <span>${score}/100</span></h3><button type="button" class="fl-ai-x" onclick="FLAI.close()" aria-label="Close">✕</button></div>`;
    if(!r) return head + `<div class="fl-ai-wait"><i aria-hidden="true"></i>Claude is reviewing your run…</div>`;
    if(r.error) return head + `<p class="fl-ai-err">${E(r.error)}</p><div class="fl-ai-ft"><button type="button" class="tl-btn" onclick="FLAI.retry()">↻ Try again</button><button type="button" class="tl-btn fl-ai-ok" onclick="FLAI.close()">Close</button></div>`;
    const c = r.coach, li = (a) => a.map((x) => `<li>${E(x)}</li>`).join("");
    return head + `<div class="fl-ai-bd">
      <p class="fl-ai-sum">${E(c.summary)}</p>
      ${c.did_well.length ? `<p class="fl-ai-h ok">✓ What you did well</p><ul class="fl-ai-ul">${li(c.did_well)}</ul>` : ""}
      ${c.fix.length ? `<p class="fl-ai-h fix">✎ What to fix</p><ol class="fl-ai-fix">${c.fix.map((f) => `<li><b>${E(f.item)}</b><p><span>Why it matters:</span> ${E(f.why)}</p><p><span>Do this:</span> ${E(f.how)}</p></li>`).join("")}</ol>` : ""}
      ${c.next_time.length ? `<p class="fl-ai-h">➜ Next time</p><ul class="fl-ai-ul">${li(c.next_time)}</ul>` : ""}
      </div><div class="fl-ai-ft"><small>AI feedback can be wrong: your score and the course's answers come first, and legal questions go to the attorney.</small><button type="button" class="tl-btn fl-ai-ok" onclick="FLAI.close()">Got it</button></div>`;
  }
  function draw(){ if(!showing) return; const d = shell(); d.innerHTML = `<div class="fl-ai-card">${body(showing.key, showing.run.title, showing.run.score)}</div>`; d.classList.add("on"); }
  function ask(key, run){
    window.api("/api/ai/coach", run).then((j) => { done[key] = j && j.coach ? j : { error: "The AI Coach gave no answer. Try again." }; },
      (e) => { done[key] = { error: (e && e.message) || "The AI Coach couldn't be reached. Try again." }; })
      .then(() => { if(showing && showing.key === key) draw(); });
  }
  // run: { kind: "tool"|"lab", title, intro, brief[], score, tasks: [{ t, pts, got, no }], work }
  function open(id, run){
    if(!run || !run.tasks || !run.tasks.length) return;
    const key = id + "|" + JSON.stringify([run.score, run.tasks.map((t) => t.got), run.work]);
    showing = { key, run }; draw();
    if(!done[key]) ask(key, run);
  }
  function close(){ showing = null; const d = document.getElementById("fl-ai-dlg"); if(d){ d.classList.remove("on"); d.innerHTML = ""; } }
  function retry(){ if(!showing) return; delete done[showing.key]; draw(); ask(showing.key, showing.run); }

  window.FLAI = { btn, open, close, retry, status };
})();
