/* ============================================================
   🎮 Know Your Tools: a simulator for each tool (Day 1 · Know Your Tools, the 🎮 Practice button on each card).

   Each simulator is a mock of the real tool, worked on one fictional matter (In re Marriage of Pierce):
     clientfile  The Client File: open the matter, keep the trust ledger, log the replenishment request
     famcode     California Family Code: search the code and cite the section that answers each question
     forms       Judicial Council Forms: build the opening and disclosure packets, fill the FL-100 caption
     deadlines   California Rules of Court: calendar the deadlines on the court calendar (court days, holidays)
     support     Child Support Guideline Calculator: gather and enter the inputs; the attorney runs the figure
     lasc        Los Angeles Superior Court: Case Access, the courthouse, the e-filing steps in order
     selfhelp    California Courts Self-Help: share a guide, or send the question to the attorney
   A run is scored when the trainee presses Check my work: the points earned out of the points there are, out of 100.
   It is saved to progress:<id> as practice["tool-<sim>"] = { best, last, runs, at, sim } (the same shape as a
   Practice Lab), and the Scorecard shows it under 🧰 Tools. Tool sims are practice: they are not part of a day's score.
   The page (index.html) gives this file state, esc, render, toast and saveProgress.
   All people, firms and cases are fictional; the screens are simulations, not the real sites.
   ============================================================ */
(function(){
"use strict";
const E = (t) => window.esc(t == null ? "" : String(t));
const S = () => window.state;

/* ---------- the matter every simulator works on ---------- */
const CASE = {
  name: "In re Marriage of Pierce", no: "26STFL04812", court: "LASC · Stanley Mosk Courthouse",
  client: "Lauren Pierce", other: "Daniel Pierce", oc: "Marcus Lee", ocFirm: "Lee Family Law",
  dom: "04/22/2016", dos: "09/30/2026", filed: "11/02/2026", served: "11/09/2026", hearing: "03/04/2027"
};
const CASE_LINES = [
  `Matter: ${CASE.name} · LASC, Stanley Mosk Courthouse · Case no. ${CASE.no}`,
  `Client: ${CASE.client} (Petitioner) · Spouse: ${CASE.other} (Respondent), represented by Atty. ${CASE.oc}, ${CASE.ocFirm}`,
  `Married ${CASE.dom} · Separated ${CASE.dos} · Children: Ella (7) and Noah (4)`,
  `Responsible attorney: Atty. Elena Whitmore, Whitmore Family Law Group`
];

/* ---------- small helpers ---------- */
const tidy = (v) => String(v == null ? "" : v).toLowerCase().replace(/[‐-―]/g, "-").replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
const money = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(/[$,\s]/g, "")); return isFinite(n) ? n : NaN; };
const pad = (n) => String(n).padStart(2, "0");
function ymd(v){   // "4/22/2016", "04-22-2016" or "2016-04-22" → "2016-04-22"
  const s = String(v == null ? "" : v).trim(); let m;
  if((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  if((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/))) return `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
  return "";
}
const us = (iso) => iso ? `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}` : "";
const fmt$ = (n) => (n < 0 ? "−$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let cur = null;   // { id, ui, result }
const ui = () => cur.ui;
const val = (k) => ui()[k] == null ? "" : ui()[k];
const inp = (k, ph, cls) => `<input class="ts-in${cls ? " " + cls : ""}" data-k="${k}" value="${E(val(k))}" placeholder="${E(ph || "")}" oninput="FLTools.set(this)" autocomplete="off">`;
const sel = (k, opts, ph) => `<select class="ts-in" data-k="${k}" onchange="FLTools.set(this)"><option value="">${E(ph || "Choose…")}</option>${opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${E(v)}"${String(val(k)) === String(v) ? " selected" : ""}>${E(l)}</option>`; }).join("")}</select>`;
const fld = (label, html, wide) => `<label class="ts-f${wide ? " ts-wide" : ""}"><span>${label}</span>${html}</label>`;
const tabs = (k, list) => `<div class="ts-tabs">${list.map(([v, l]) => `<button type="button" class="${(val(k) || list[0][0]) === v ? "on" : ""}" onclick="FLTools.put('${k}','${v}')">${l}</button>`).join("")}</div>`;
const tabOf = (k, list) => val(k) || list[0][0];

/* ---------- 🗂 The Client File ---------- */
const clientfile = {
  title: "The Client File", url: "whitmore-casefile.app/matters/new",
  intro: "Open the Pierce matter in the firm's case management system, record the trust money and log the replenishment request.",
  brief: CASE_LINES.concat([
    "Evergreen retainer: $5,000 deposited to trust on 11/24/2026. Replenish to $5,000 whenever the balance falls below $1,500.",
    "12/01/2026: Invoice #1042 for $3,800, paid from trust."
  ]),
  init: () => ({ ledger: [] }),
  screen(){
    const T = [["matter", "📁 Matter"], ["trust", "💰 Trust Ledger"], ["notes", "📝 Notes"]], t = tabOf("tab", T);
    let body;
    if(t === "matter") body = `<div class="ts-grid">
      ${fld("Matter name", inp("mname", "In re Marriage of …"), true)}
      ${fld("Court case number", inp("caseno", "e.g. 25XXFL00000"))}
      ${fld("Court", sel("court", ["LASC · Stanley Mosk Courthouse", "LASC · Pasadena Courthouse", "LASC · Long Beach Courthouse", "Orange County Superior Court"]))}
      ${fld("Client", inp("client", "First and last name"))}
      ${fld("Client is the", sel("role", ["Petitioner", "Respondent"]))}
      ${fld("Opposing party", inp("other", "First and last name"))}
      ${fld("Opposing counsel", inp("oc", "Attorney's name"))}
      ${fld("Date of marriage", inp("dom", "MM/DD/YYYY"))}
      ${fld("Date of separation", inp("dos", "MM/DD/YYYY"))}
    </div>`;
    else if(t === "trust"){
      let bal = 0;
      const rows = ui().ledger.map((r, i) => { bal += r.type === "Deposit" ? r.amt : -r.amt;
        return `<tr><td>${E(us(r.date))}</td><td>${E(r.type)}</td><td>${E(r.desc)}</td><td class="ts-r">${r.type === "Deposit" ? fmt$(r.amt) : "−" + fmt$(r.amt)}</td><td class="ts-r"><b>${fmt$(bal)}</b></td><td><button type="button" class="ts-x" title="Remove" onclick="FLTools.unledger(${i})">✕</button></td></tr>`; }).join("");
      body = `<table class="ts-table"><thead><tr><th>Date</th><th>Type</th><th>Description</th><th class="ts-r">Amount</th><th class="ts-r">Balance</th><th></th></tr></thead>
        <tbody>${rows || `<tr><td colspan="6"><i>No entries yet.</i></td></tr>`}</tbody></table>
        <div class="ts-row">${inp("ldate", "MM/DD/YYYY", "ts-s")}${sel("ltype", ["Deposit", "Payment from trust", "Refund to client"], "Type…")}${inp("ldesc", "Description")}${inp("lamt", "Amount", "ts-s")}<button type="button" class="btn btn-sm btn-primary" onclick="FLTools.ledger()">+ Add entry</button></div>
        <label class="ts-check"><input type="checkbox" data-k="replenish" ${val("replenish") ? "checked" : ""} onchange="FLTools.set(this)"> Send the client an evergreen replenishment request</label>`;
    }
    else body = `${fld("Category", sel("ncat", ["Billing / trust", "Calendar", "Client contact", "Conflict check"]))}
      ${fld("Note", `<textarea class="ts-in ts-ta" data-k="note" placeholder="What happened, the figures, and what you did next" oninput="FLTools.set(this)">${E(val("note"))}</textarea>`, true)}`;
    return tabs("tab", T) + `<div class="ts-pane">${body}</div>`;
  },
  tasks: [
    { t: "Matter name and court case number", pts: 2, check: (u) => (/^in re (the )?marriage of (lauren and daniel )?pierce$/.test(tidy(u.mname)) ? 1 : 0) + (tidy(u.caseno).replace(/\s/g, "") === "26stfl04812" ? 1 : 0),
      ok: "Right: the matter carries the court's caption and its exact case number.", no: `Matter name: ${CASE.name}. Case number: ${CASE.no}, exactly as the court assigned it.` },
    { t: "The court, and whether the client is the Petitioner or the Respondent", pts: 2, check: (u) => (u.court === "LASC · Stanley Mosk Courthouse" ? 1 : 0) + (u.role === "Petitioner" ? 1 : 0),
      ok: "Right: Stanley Mosk, and Lauren filed, so she is the Petitioner.", no: "The case is at LASC's Stanley Mosk Courthouse, and Lauren filed the petition, so she is the Petitioner." },
    { t: "The client, the opposing party and opposing counsel", pts: 2, check: (u) => (tidy(u.client) === "lauren pierce" ? 0.5 : 0) + (tidy(u.other) === "daniel pierce" ? 0.5 : 0) + (/marcus lee/.test(tidy(u.oc)) ? 1 : 0),
      ok: "Right: every name the conflict check and the calendar rely on.", no: `Client: ${CASE.client}. Opposing party: ${CASE.other}. Opposing counsel: Atty. ${CASE.oc}, ${CASE.ocFirm}.` },
    { t: "The dates of marriage and separation", pts: 2, check: (u) => (ymd(u.dom) === "2016-04-22" ? 1 : 0) + (ymd(u.dos) === "2026-09-30" ? 1 : 0),
      ok: "Right: these two dates drive the petition, the length of the marriage and the property.", no: `Marriage ${CASE.dom}; separation ${CASE.dos}.` },
    { t: "Trust ledger: the $5,000 deposit and the $3,800 payment, each on its date", pts: 2, check: (u) => {
        const L = u.ledger || [];
        return (L.some((r) => r.type === "Deposit" && r.amt === 5000 && r.date === "2026-11-24") ? 1 : 0) + (L.some((r) => r.type === "Payment from trust" && r.amt === 3800 && r.date === "2026-12-01") ? 1 : 0) - Math.max(0, L.length - 2) * 0.5;
      }, ok: "Right: one entry per movement of client money, on the day it moved.", no: "Enter two lines only: 11/24/2026 Deposit $5,000.00, and 12/01/2026 Payment from trust $3,800.00 (Invoice #1042)." },
    { t: "The balance is below the $1,500 floor: request replenishment", pts: 1, check: (u) => u.replenish ? 1 : 0,
      ok: "Right: $1,200 is under $1,500, so the evergreen clause asks Lauren to bring trust back to $5,000.", no: "After the payment the balance is $1,200, under the $1,500 floor: the evergreen clause calls for a replenishment request." },
    { t: "Log it in Notes: what was paid, the balance, and the request", pts: 1, check: (u) => (/replenish/i.test(u.note || "") && /1,?200/.test(u.note || "") && u.ncat === "Billing / trust") ? 1 : 0,
      ok: "Right: the note tells anyone opening the file what happened to the trust money.", no: "Category Billing / trust, and say that the balance is $1,200 and that you sent the replenishment request (to $5,000)." }
  ]
};

/* ---------- 📘 California Family Code ---------- */
const CODE = [
  ["721", "Fiduciary relationship between spouses", "Spouses owe each other the highest good faith and fair dealing, and neither may take unfair advantage of the other.", "duty fiduciary good faith"],
  ["760", "Community property", "Except as the code provides otherwise, property a married person acquires during the marriage while domiciled in California is community property.", "property during marriage community"],
  ["770", "Separate property of a married person", "Separate property includes property owned before marriage, property acquired after marriage by gift, bequest, devise or descent, and the rents, issues and profits of it.", "separate property inheritance gift before marriage"],
  ["2030", "Attorney's fees and costs", "The court makes sure each party has access to legal representation, and may order one party to pay the other's attorney's fees and costs based on need and ability to pay.", "attorney fees costs"],
  ["2104", "Preliminary declaration of disclosure", "Each party serves a preliminary declaration of disclosure; the petitioner within 60 days of filing the petition, the respondent within 60 days of filing the response.", "disclosure preliminary 60 days financial"],
  ["2310", "Grounds for dissolution or legal separation", "Irreconcilable differences that have caused the irremediable breakdown of the marriage, or permanent legal incapacity to make decisions.", "grounds no-fault irreconcilable differences"],
  ["2320", "Residency requirement", "A judgment of dissolution requires that one of the parties has been a resident of California for six months, and of the county where the petition is filed for three months, before filing.", "residency resident six months three months county"],
  ["2339", "Waiting period", "No judgment of dissolution becomes final to end marital status until six months after service of the summons and petition, or the respondent's appearance, whichever comes first.", "waiting period six months final marital status"],
  ["3003", "Joint legal custody", "Both parents share the right and responsibility to make decisions about the child's health, education and welfare.", "custody legal joint decisions"],
  ["3004", "Joint physical custody", "Each parent has significant periods of physical custody, shared so the child has frequent and continuing contact with both.", "custody physical joint"],
  ["3011", "Best interest of the child", "In deciding custody, the court considers the child's health, safety and welfare, any history of abuse, the nature and amount of contact with both parents, and habitual substance abuse.", "best interest custody factors"],
  ["3044", "Domestic violence presumption", "A finding that a party committed domestic violence against the other party or the child within the previous five years creates a rebuttable presumption against giving that party sole or joint custody.", "domestic violence presumption custody five years"],
  ["4055", "Statewide uniform guideline", "The formula for calculating guideline child support from the parents' net disposable incomes and timeshare.", "child support guideline formula"],
  ["4058", "Annual gross income", "A parent's gross income is income from whatever source derived, including salary, wages, commissions and bonuses.", "income gross bonus wages"],
  ["4320", "Spousal support factors", "The factors the court weighs in ordering spousal support, including the marital standard of living, each party's earning capacity, and the length of the marriage.", "spousal support alimony factors"],
  ["6320", "Ex parte protective orders", "The court may issue an ex parte order enjoining a party from molesting, attacking, threatening, stalking or harassing the other party.", "domestic violence restraining order protective"]
];
const QS = [
  ["Lauren has lived in California for eight years and in Los Angeles County for the last two months. Which section sets how long a party must live in the state and the county before filing?", "2320"],
  ["Daniel's lawyer says the divorce will be final \"in a few weeks\". Which section sets the six-month waiting period?", "2339"],
  ["Lauren inherited $40,000 from her grandmother in 2021. Which section makes an inheritance separate property?", "770"],
  ["Atty. Whitmore wants the presumption against custody for a parent who committed domestic violence within the last five years.", "3044"],
  ["Which section holds the statewide guideline formula for child support?", "4055"],
  ["Which section sets when the preliminary declaration of disclosure must be served?", "2104"]
];
function codeList(q){
  const t = tidy(q).replace(/§/g, "").trim();
  const hit = CODE.filter((c) => !t || c[0].startsWith(t) || tidy(c[1] + " " + c[2] + " " + c[3]).includes(t));
  return hit.length ? hit.map((c) => `<button type="button" class="ts-res${val("open") === c[0] ? " on" : ""}" onclick="FLTools.put('open','${c[0]}')"><b>§ ${c[0]}</b> ${E(c[1])}</button>`).join("") : `<i class="ts-none">No sections match “${E(q)}”.</i>`;
}
const famcode = {
  title: "California Family Code", url: "leginfo.legislature.ca.gov · Family Code",
  intro: "Search the code for the section that answers each question, and cite it by number.",
  brief: CASE_LINES.slice(0, 3),
  init: () => ({}),
  screen(){
    const c = CODE.find((x) => x[0] === val("open"));
    return `<div class="ts-row"><input class="ts-in" data-k="q" value="${E(val("q"))}" placeholder="🔎 Search the Family Code: a word or a section number" oninput="FLTools.search(this)" autocomplete="off"></div>
      <div class="ts-split"><div class="ts-results" id="ts-results">${codeList(val("q"))}</div>
      <div class="ts-doc">${c ? `<p class="ts-k">FAMILY CODE - FAM</p><h4>§ ${c[0]}. ${E(c[1])}</h4><p>${E(c[2])}</p><small>A plain-English summary for this simulation. Always read and cite the current text on leginfo.</small>` : `<p class="ts-muted">Pick a section to read it.</p>`}</div></div>
      <div class="ts-qs">${QS.map((q, i) => `<label class="ts-q"><span>${i + 1}. ${E(q[0])}</span><span class="ts-cite">§ ${inp("a" + i, "section", "ts-s")}</span></label>`).join("")}</div>`;
  },
  tasks: QS.map((q, i) => ({ t: `Question ${i + 1}: cite the section`, pts: 1, check: (u) => String(u["a" + i] || "").replace(/[^0-9]/g, "") === q[1] ? 1 : 0,
    ok: `Right: Family Code § ${q[1]}.`, no: `The answer is Family Code § ${q[1]}: search for it and read it.` }))
};

/* ---------- 📄 Judicial Council Forms ---------- */
const FORMS = [
  ["FL-100", "Petition: Marriage/Domestic Partnership"], ["FL-105", "Declaration Under Uniform Child Custody Jurisdiction and Enforcement Act (UCCJEA)"],
  ["FL-110", "Summons (Family Law)"], ["FL-115", "Proof of Service of Summons"], ["FL-120", "Response: Marriage/Domestic Partnership"],
  ["FL-130", "Appearance, Stipulations, and Waivers"], ["FL-140", "Declaration of Disclosure"],
  ["FL-141", "Declaration Regarding Service of Declaration of Disclosure and Income and Expense Declaration"],
  ["FL-142", "Schedule of Assets and Debts"], ["FL-150", "Income and Expense Declaration"], ["FL-160", "Property Declaration"],
  ["FL-180", "Judgment"], ["FL-300", "Request for Order"], ["FL-311", "Child Custody and Visitation (Parenting Time) Application Attachment"],
  ["DV-100", "Request for Domestic Violence Restraining Order"]
];
const PACKETS = { a: "Packet 1 · Open the case (with children)", b: "Packet 2 · Preliminary disclosure" };
const packScore = (picked, need, alt) => {
  const p = new Set(picked || []); let got = need.filter((f) => p.has(f)).length;
  if(alt && alt.some((f) => p.has(f))) got++;
  const wrong = [...p].filter((f) => !need.includes(f) && !(alt || []).includes(f)).length + (alt ? Math.max(0, alt.filter((f) => p.has(f)).length - 1) : 0);
  return Math.max(0, got - wrong);
};
const forms = {
  title: "Judicial Council Forms", url: "courts.ca.gov · Find Your Court Forms",
  intro: "Build each packet from the forms library, then fill the FL-100 caption from the case file.",
  brief: CASE_LINES.concat(["Daniel was personally served with the petition and summons on 11/09/2026."]),
  init: () => ({ pk: { a: [], b: [] } }),
  screen(){
    const T = [["a", "📦 Packet 1"], ["b", "📦 Packet 2"], ["fill", "✍️ Fill FL-100"]], t = tabOf("tab", T);
    if(t === "fill") return tabs("tab", T) + `<div class="ts-pane"><p class="ts-k">FL-100 · PETITION: MARRIAGE/DOMESTIC PARTNERSHIP · simulation</p><div class="ts-grid">
      ${fld("Petitioner", inp("pet", "Name"))}${fld("Respondent", inp("resp", "Name"))}
      ${fld("Date of marriage", inp("fdom", "MM/DD/YYYY"))}${fld("Date of separation", inp("fdos", "MM/DD/YYYY"))}
      ${fld("Time from marriage to separation: years", inp("ly", "Years", "ts-s"))}${fld("months", inp("lm", "Months", "ts-s"))}
      ${fld("Legal grounds", sel("ground", ["Irreconcilable differences (Fam. Code § 2310(a))", "Permanent legal incapacity to make decisions (Fam. Code § 2310(b))", "Incestuous marriage (Fam. Code § 2200)"]), true)}
      ${fld("After service, the form that proves Daniel was served", sel("pos", FORMS.map((f) => [f[0], f[0] + " · " + f[1]])), true)}
    </div></div>`;
    const picked = new Set(ui().pk[t]);
    return tabs("tab", T) + `<div class="ts-pane"><p class="ts-k">${E(PACKETS[t])} · tick every form it needs, and nothing else</p>
      <div class="ts-row"><input class="ts-in" placeholder="🔎 Filter forms" value="${E(val("ff"))}" data-k="ff" oninput="FLTools.filter(this)" autocomplete="off"></div>
      <div class="ts-forms" id="ts-forms">${FORMS.map((f) => `<label class="ts-form" data-s="${E(tidy(f[0] + " " + f[1]))}"><input type="checkbox" ${picked.has(f[0]) ? "checked" : ""} onchange="FLTools.pick('${t}','${f[0]}',this.checked)"><b>${f[0]}</b><span>${E(f[1])}</span></label>`).join("")}</div></div>`;
  },
  tasks: [
    { t: "Packet 1: the forms that open a divorce with minor children", pts: 3, check: (u) => packScore(u.pk.a, ["FL-100", "FL-110", "FL-105"]),
      ok: "Right: the Petition (FL-100), the Summons (FL-110) and, with minor children, the UCCJEA declaration (FL-105).", no: "Packet 1 is FL-100 Petition, FL-110 Summons and FL-105 UCCJEA declaration (required when there are minor children). A wrong form costs a point." },
    { t: "Packet 2: the preliminary declaration of disclosure", pts: 4, check: (u) => packScore(u.pk.b, ["FL-140", "FL-150", "FL-141"], ["FL-142", "FL-160"]),
      ok: "Right: FL-140, FL-150, a Schedule of Assets and Debts (FL-142 or FL-160) and FL-141 to prove service.", no: "Packet 2 is FL-140 Declaration of Disclosure, FL-150 Income and Expense Declaration, FL-142 (or FL-160) for the assets and debts, and FL-141 to show it was served. A wrong form costs a point." },
    { t: "FL-100: the parties and the dates", pts: 2, check: (u) => (tidy(u.pet) === "lauren pierce" && tidy(u.resp) === "daniel pierce" ? 1 : 0) + (ymd(u.fdom) === "2016-04-22" && ymd(u.fdos) === "2026-09-30" ? 1 : 0),
      ok: "Right: Lauren petitions; Daniel responds; the dates match the client file.", no: `Petitioner ${CASE.client}, Respondent ${CASE.other}; marriage ${CASE.dom}, separation ${CASE.dos}.` },
    { t: "FL-100: the length of the marriage, and the grounds", pts: 2, check: (u) => (String(u.ly).trim() === "10" && String(u.lm).trim() === "5" ? 1 : 0) + (/^Irreconcilable/.test(u.ground || "") ? 1 : 0),
      ok: "Right: 10 years 5 months, on California's no-fault ground.", no: "04/22/2016 to 09/30/2026 is 10 years and 5 months; the grounds are irreconcilable differences (Fam. Code § 2310(a))." },
    { t: "The proof of service of the summons", pts: 1, check: (u) => u.pos === "FL-115" ? 1 : 0,
      ok: "Right: FL-115 Proof of Service of Summons.", no: "The server completes FL-115 Proof of Service of Summons, and it is filed with the court." }
  ]
};

/* ---------- ⚖ California Rules of Court: the court calendar ---------- */
const HOL = { "2026-11-11": "Veterans Day", "2026-11-26": "Thanksgiving", "2026-11-27": "Day after Thanksgiving", "2026-12-25": "Christmas",
  "2027-01-01": "New Year's Day", "2027-01-18": "Martin Luther King Jr. Day", "2027-02-12": "Lincoln's Birthday", "2027-02-15": "Presidents' Day",
  "2027-03-31": "César Chávez Day", "2027-05-31": "Memorial Day" };
const EVENTS = { "2026-11-02": "Petition filed", "2026-11-09": "Daniel served (personally)", "2027-03-04": "RFO hearing, 8:30 am" };
const MONTHS = [[2026, 10], [2026, 11], [2027, 0], [2027, 1], [2027, 2], [2027, 3], [2027, 4]];
const DL = [
  ["Daniel's Response is due", "30 calendar days after personal service of the summons and petition (Code Civ. Proc. § 412.20). Served 11/09/2026.", "2026-12-09",
    "11/09/2026 + 30 days = Wednesday 12/09/2026, a court day."],
  ["Lauren's preliminary declaration of disclosure is due", "Within 60 days of filing the petition (Fam. Code § 2104(f)). A last day that is a weekend or court holiday moves to the next court day (Code Civ. Proc. §§ 12a, 13). Filed 11/02/2026.", "2027-01-04",
    "11/02/2026 + 60 days = Friday 01/01/2027, New Year's Day; the weekend follows, so it moves to Monday 01/04/2027."],
  ["The RFO moving papers must be served by", "At least 16 court days before the hearing, served personally (Code Civ. Proc. § 1005(b)). Count back from the day before the hearing, skipping weekends and court holidays. Hearing 03/04/2027.", "2027-02-08",
    "Counting back 16 court days from 03/04/2027 skips the weekends, Presidents' Day (02/15) and Lincoln's Birthday (02/12): Monday 02/08/2027."],
  ["Daniel's opposition papers are due", "At least 9 court days before the hearing (Code Civ. Proc. § 1005(b)). Hearing 03/04/2027.", "2027-02-19",
    "Counting back 9 court days from 03/04/2027 lands on Friday 02/19/2027."],
  ["The earliest date the marital status can end", "Six months and one day from service of the summons and petition (Fam. Code § 2339). Served 11/09/2026.", "2027-05-10",
    "Six months from 11/09/2026 runs through 05/09/2027, so status can end on 05/10/2027 at the earliest."]
];
function monthGrid(y, m){
  const first = new Date(Date.UTC(y, m, 1)), days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), lead = first.getUTCDay();
  const set = {}; DL.forEach((d, i) => { const v = (ui().dates || {})[i]; if(v) (set[v] = set[v] || []).push(i + 1); });
  let cells = "";
  for(let i = 0; i < lead; i++) cells += `<span class="ts-day ts-blank"></span>`;
  for(let d = 1; d <= days; d++){
    const iso = `${y}-${pad(m + 1)}-${pad(d)}`, wd = (lead + d - 1) % 7, h = HOL[iso], ev = EVENTS[iso], mk = set[iso];
    cells += `<button type="button" class="ts-day${wd % 6 === 0 ? " ts-we" : ""}${h ? " ts-hol" : ""}${ev ? " ts-ev" : ""}${mk ? " ts-set" : ""}" title="${E([h, ev].filter(Boolean).join(" · "))}" onclick="FLTools.day('${iso}')">
      <b>${d}</b>${h ? `<small>${E(h)}</small>` : ev ? `<small>${E(ev)}</small>` : ""}${mk ? `<i>${mk.map((n) => "#" + n).join(" ")}</i>` : ""}</button>`;
  }
  return cells;
}
const deadlines = {
  title: "California Rules of Court", url: "firm calendar · court rules deadline check",
  intro: "Pick a deadline, then click its date on the court calendar. Court holidays are shaded; weekends are grey.",
  brief: CASE_LINES.slice(0, 2).concat([`Petition filed ${CASE.filed} · Daniel personally served ${CASE.served} · Request for Order hearing ${CASE.hearing}`]),
  init: () => ({ m: 0, act: 0, dates: {} }),
  screen(){
    const [y, m] = MONTHS[ui().m], name = new Date(Date.UTC(y, m, 1)).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    return `<div class="ts-dl">${DL.map((d, i) => `<button type="button" class="ts-dlb${ui().act === i ? " on" : ""}" onclick="FLTools.put('act',${i})"><b>#${i + 1} ${E(d[0])}</b><small>${E(d[1])}</small><span>${ui().dates[i] ? "📅 " + us(ui().dates[i]) : "Not set"}</span></button>`).join("")}</div>
      <div class="ts-cal"><div class="ts-cal-h"><button type="button" class="btn btn-sm btn-ghost" onclick="FLTools.month(-1)" ${ui().m ? "" : "disabled"}>‹</button><b>${name}</b><button type="button" class="btn btn-sm btn-ghost" onclick="FLTools.month(1)" ${ui().m < MONTHS.length - 1 ? "" : "disabled"}>›</button></div>
      <div class="ts-wk">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => `<span>${d}</span>`).join("")}</div><div class="ts-days">${monthGrid(y, m)}</div>
      <p class="ts-muted">Setting deadline <b>#${ui().act + 1}</b>: click its date.</p></div>`;
  },
  tasks: DL.map((d, i) => ({ t: `#${i + 1} ${d[0]}`, pts: 1, check: (u) => (u.dates || {})[i] === d[2] ? 1 : 0, ok: `Right: ${us(d[2])}. ${d[3]}`, no: `It's ${us(d[2])}. ${d[3]}` }))
};

/* ---------- 🧮 Child Support Guideline Calculator ---------- */
const support = {
  title: "Child Support Guideline Calculator", url: "childsupport.ca.gov · Guideline Calculator",
  intro: "Gather the numbers from the file and enter them, each as a monthly figure. You don't run or quote the support figure: the attorney does.",
  brief: CASE_LINES.slice(0, 3).concat([
    "Lauren: City of Glendale budget analyst, salary $78,000 a year. CalPERS takes a mandatory 7% of her salary for retirement. Files as head of household.",
    "Daniel: software engineer, base pay $10,400 a month, plus a $12,000 bonus paid once a year in March. Pays $420 a month for the health insurance that covers Ella and Noah. Files single.",
    "Parenting time: the children live with Lauren. Daniel has them every other weekend, Friday 6:00 pm to Sunday 6:00 pm, and every Wednesday 3:00 pm to 7:00 pm."
  ]),
  init: () => ({}),
  screen(){
    const col = (p, who) => `<div class="ts-col"><p class="ts-k">${who}</p>
      ${fld("Wages / salary (monthly)", inp(p + "w", "$ / month"))}${fld("Bonus (monthly)", inp(p + "b", "$ / month"))}
      ${fld("Health insurance (monthly)", inp(p + "h", "$ / month"))}${fld("Mandatory retirement (monthly)", inp(p + "r", "$ / month"))}
      ${fld("Tax filing status", sel(p + "f", ["Single", "Head of household", "Married filing jointly", "Married filing separately"]))}</div>`;
    return `<p class="ts-k">GUIDELINE CALCULATOR · simulation (no figure is calculated)</p>
      <div class="ts-grid">${fld("Number of children", inp("kids", "", "ts-s"))}${fld("Daniel's timeshare with the children (%)", inp("ts", "%", "ts-s"))}</div>
      <div class="ts-cols">${col("l", "PARENT 1 · LAUREN")}${col("d", "PARENT 2 · DANIEL")}</div>
      ${fld("When the inputs are in", sel("next", ["Send the inputs to Atty. Whitmore to run and review the figure", "Run the figure and email Lauren the amount", "Tell Lauren to accept Daniel's offer if it is close"]), true)}`;
  },
  tasks: [
    { t: "Number of children", pts: 1, check: (u) => String(u.kids).trim() === "2" ? 1 : 0, ok: "Right: Ella and Noah.", no: "Two children: Ella and Noah." },
    { t: "Lauren's monthly salary and retirement", pts: 2, check: (u) => (money(u.lw) === 6500 ? 1 : 0) + (money(u.lr) === 455 ? 1 : 0),
      ok: "Right: $78,000 ÷ 12 = $6,500, and 7% of it is $455.", no: "$78,000 a year ÷ 12 = $6,500 a month; mandatory retirement is 7% of that, $455." },
    { t: "Daniel's monthly salary and bonus", pts: 2, check: (u) => (money(u.dw) === 10400 ? 1 : 0) + (money(u.db) === 1000 ? 1 : 0),
      ok: "Right: $10,400, plus the $12,000 bonus as $1,000 a month (Fam. Code § 4058: income from whatever source).", no: "Daniel: $10,400 a month base; the $12,000 annual bonus counts as income, $1,000 a month." },
    { t: "Health insurance: who pays it, and how much", pts: 1, check: (u) => (money(u.dh) === 420 && (!u.lh || money(u.lh) === 0)) ? 1 : 0,
      ok: "Right: $420 on Daniel's side.", no: "Daniel pays the $420 a month; Lauren pays none." },
    { t: "Daniel's timeshare", pts: 1, check: (u) => { const v = money(String(u.ts).replace("%", "")); return v >= 16 && v <= 17.5 ? 1 : 0; },
      ok: "Right: 48 hours every other weekend plus 4 hours each Wednesday is 56 of the 336 hours in two weeks, about 17%.", no: "In two weeks Daniel has 48 hours (one weekend) + 8 hours (two Wednesdays) = 56 of 336 hours: about 17%." },
    { t: "Each parent's tax filing status", pts: 1, check: (u) => u.lf === "Head of household" && u.df === "Single" ? 1 : 0, ok: "Right: Lauren head of household, Daniel single.", no: "Lauren files as head of household; Daniel files single." },
    { t: "What you do with it", pts: 1, check: (u) => /^Send the inputs/.test(u.next || "") ? 1 : 0,
      ok: "Right: you gather the numbers; the attorney runs the guideline figure and advises the client.", no: "Quoting or advising on a support figure is legal advice: send the inputs to Atty. Whitmore." }
  ]
};

/* ---------- 🏛 Los Angeles Superior Court ---------- */
const HOUSES = [["Stanley Mosk Courthouse", "111 N. Hill St., Los Angeles, CA 90012"], ["Pasadena Courthouse", "300 E. Walnut St., Pasadena, CA 91101"],
  ["Governor George Deukmejian Courthouse (Long Beach)", "275 Magnolia Ave., Long Beach, CA 90802"], ["Santa Monica Courthouse", "1725 Main St., Santa Monica, CA 90401"],
  ["Van Nuys Courthouse East", "6230 Sylmar Ave., Van Nuys, CA 91401"]];
const EF = ["Get Atty. Whitmore's sign-off on the final, signed PDF", "Sign in to the firm's approved e-filing service provider (EFSP)", "Enter the case number and choose the document type",
  "Upload the PDF and pay the filing fee", "Submit, then watch for the court's accepted or rejected notice", "Save the conformed copy to the client file and calendar the hearing"];
const EF_MIX = [3, 0, 5, 2, 4, 1];
const lasc = {
  title: "Los Angeles Superior Court", url: "lacourt.ca.gov · Family Law",
  intro: "Look the case up in Case Access, find the courthouse, then put the e-filing steps in order.",
  brief: CASE_LINES.slice(0, 2).concat(["Atty. Whitmore: \"Confirm the hearing date and department for the Pierce RFO, the courthouse address for Lauren, and e-file the reply declaration when I've signed it.\""]),
  init: () => ({ ord: [] }),
  screen(){
    const T = [["case", "🔎 Case Access"], ["houses", "🏛 Courthouses"], ["efile", "📤 eFiling"]], t = tabOf("tab", T);
    let body;
    if(t === "case"){
      const q = tidy(val("cq")).replace(/\s/g, ""), found = val("searched") && q === "26stfl04812";
      body = `<div class="ts-row">${inp("cq", "Case number, e.g. 25XXFL00000")}<button type="button" class="btn btn-sm btn-primary" onclick="FLTools.put('searched',1)">Search</button></div>
        ${!val("searched") ? `<p class="ts-muted">Search by case number to see the case summary and its future hearings.</p>` : found ? `<div class="ts-doc"><p class="ts-k">CASE SUMMARY · 26STFL04812</p><h4>${E(CASE.name)}</h4>
          <p>Filed 11/02/2026 · Family Law · Stanley Mosk Courthouse</p><table class="ts-table"><thead><tr><th>Future hearing</th><th>Time</th><th>Department</th><th>Type</th></tr></thead>
          <tbody><tr><td>03/04/2027</td><td>8:30 AM</td><td>Dept. 2</td><td>Hearing on Request for Order (custody, support)</td></tr></tbody></table></div>` : `<p class="ts-muted">No case found. Check the case number.</p>`}
        <div class="ts-grid">${fld("Hearing date", inp("hd", "MM/DD/YYYY"))}${fld("Department", inp("dept", "e.g. Dept. 00"))}</div>`;
    }
    else if(t === "houses") body = `<div class="ts-houses">${HOUSES.map((h) => `<div class="ts-house"><b>${E(h[0])}</b><span>${E(h[1])}</span><small>Family Law</small></div>`).join("")}</div>
      ${fld("The address to send Lauren for the hearing", sel("addr", HOUSES.map((h) => [h[0], h[0] + " · " + h[1]])), true)}`;
    else { const ord = ui().ord;
      body = `<p class="ts-k">Click the steps in the order you do them${ord.length ? ` · <button type="button" class="ts-link" onclick="FLTools.unorder()">clear</button>` : ""}</p>
        <div class="ts-ord">${EF_MIX.map((j) => { const at = ord.indexOf(j); return `<button type="button" class="ts-ob${at >= 0 ? " on" : ""}" onclick="FLTools.order(${j})"><i>${at >= 0 ? at + 1 : ""}</i>${E(EF[j])}</button>`; }).join("")}</div>`; }
    return tabs("tab", T) + `<div class="ts-pane">${body}</div>`;
  },
  tasks: [
    { t: "Case Access: the hearing date and department", pts: 2, check: (u) => (ymd(u.hd) === "2027-03-04" ? 1 : 0) + (/^(dept )?2$/.test(tidy(u.dept).replace(/department/, "dept")) ? 1 : 0),
      ok: "Right: 03/04/2027 at 8:30 AM in Dept. 2.", no: "Search 26STFL04812 in Case Access: the RFO is set for 03/04/2027 at 8:30 AM in Dept. 2." },
    { t: "The courthouse address", pts: 1, check: (u) => u.addr === "Stanley Mosk Courthouse" ? 1 : 0, ok: "Right: Stanley Mosk Courthouse, 111 N. Hill St.", no: "The case is at the Stanley Mosk Courthouse, 111 N. Hill St., Los Angeles." },
    { t: "eFiling: the steps in order", pts: 3, check: (u) => { const o = u.ord || []; return o.length === EF.length ? o.filter((j, i) => j === i).length / 2 : 0; },
      ok: "Right: sign-off, EFSP, case and document type, upload and fee, submit and watch, then save and calendar.", no: "The order: the attorney's sign-off → sign in to the EFSP → case number and document type → upload and pay → submit and watch for accepted/rejected → save the conformed copy and calendar." }
  ]
};

/* ---------- 🧭 California Courts Self-Help ---------- */
const GUIDES = ["Going to a court hearing", "Child custody mediation (Child Custody Recommending Counseling)", "The divorce process, step by step", "Domestic violence restraining orders", "Child support basics", "Fee waivers"];
const ATTY = "➜ Send to Atty. Whitmore (legal advice)";
const MSGS = [
  ["What happens at the hearing on March 4? What should I bring, and what should I wear?", GUIDES[0], "a court process question: share the guide to going to a court hearing."],
  ["Daniel offered $900 a month in child support. Should I take it?", ATTY, "whether to accept an offer is legal advice: only the attorney answers it."],
  ["I got a notice about Child Custody Recommending Counseling. What is that?", GUIDES[1], "a process question: share the custody mediation (CCRC) guide."],
  ["Can I move to Phoenix with Ella and Noah in January?", ATTY, "a move-away with the children is legal advice: send it to the attorney."],
  ["How long does a divorce take in California, from start to finish?", GUIDES[2], "a process question: share the step-by-step divorce guide (and the attorney can add the case's specifics)."],
  ["Is the house mine because the deed is in my name?", ATTY, "characterizing property is legal advice: send it to the attorney."]
];
const selfhelp = {
  title: "California Courts Self-Help", url: "selfhelp.courts.ca.gov",
  intro: "Lauren has written six questions. For each, share the right Self-Help guide, or send it to Atty. Whitmore if it asks for legal advice.",
  brief: CASE_LINES.slice(0, 2).concat(["You may share court information and the Self-Help guides. You may not give legal advice: that is the attorney's."]),
  init: () => ({}),
  screen(){
    return `<p class="ts-k">INBOX · From: Lauren Pierce · Subject: A few questions</p><div class="ts-inbox">${MSGS.map((m, i) => `<div class="ts-msg"><p><b>${i + 1}.</b> ${E(m[0])}</p>${sel("m" + i, GUIDES.map((g) => [g, "📘 Share: " + g]).concat([[ATTY, ATTY]]), "Your action…")}</div>`).join("")}</div>`;
  },
  tasks: MSGS.map((m, i) => ({ t: `Question ${i + 1}`, pts: 1, check: (u) => u["m" + i] === m[1] ? 1 : 0, ok: `Right: ${m[2]}`, no: `This is ${m[2]}` }))
};


/* ================= 💻 The legal VA's everyday apps (Day 1 · Legal VA App Simulators) =================
   LSH's own training replicas of the apps a family law legal VA works in, on the Pierce matter. None is a real product. */
const PIERCE = "Pierce (26STFL04812)", MATTERS = [PIERCE, "Castellanos (Dissolution)", "Firm / administrative", "Not a client matter"];
const sc3 = (n) => n >= 3 ? 1 : n === 2 ? 0.5 : 0;   // three things right on one item: full; two: half

/* ---------- 📧 LSH InboxDesk ---------- */
const NEXT = ["Save the conformed copy to the client file and calendar the hearing", "Forward to Atty. Whitmore for review; don't reply on the substance",
  "Acknowledge receipt and send the question to Atty. Whitmore", "Report it as phishing and delete it; don't click the link",
  "Confirm the deposit in the trust ledger and log it", "Calendar it and send the client the date and what to expect",
  "Reply with your own advice so the client isn't kept waiting", "Reply all with the answer"];
const LABELS = ["Court notice", "Opposing counsel", "Client", "Billing / trust", "Phishing"];
const MAIL = [
  ["LSH eFile Gateway", "notifications@lsh-efile.example", "ACCEPTED: 26STFL04812 · Request for Order (FL-300) · Pierce", "Dec 4, 9:12 AM",
    "Your filing was accepted by the Superior Court of California, County of Los Angeles, on 12/04/2026. The conformed copy is attached. Hearing: 03/04/2027, 8:30 AM, Dept. 2.", PIERCE, "Court notice", 0],
  ["Marcus Lee", "mlee@leefamilylaw.example", "Pierce: proposed stipulation re custody schedule", "Dec 3, 4:47 PM",
    "Counsel, attached is a proposed stipulation for a 2-2-5-5 schedule. Please let me know by Friday whether your client will agree.", PIERCE, "Opposing counsel", 1],
  ["Lauren Pierce", "lauren.pierce@example.com", "Can I stop Daniel's visit this weekend?", "Dec 3, 10:05 PM",
    "Daniel let his new girlfriend pick the kids up from school without telling me. Can I stop his weekend visit this Friday?", PIERCE, "Client", 2],
  ["LASC Payments", "billing@lacourt-payments-secure.example", "URGENT: unpaid filing fee, pay within 24 hours or your case is dismissed", "Dec 4, 6:58 AM",
    "Click here to pay $435.00 now: http://lacourt-payments-secure.example/pay . Failure to pay within 24 hours will result in dismissal.", "Not a client matter", "Phishing", 3],
  ["Ana Castellanos", "ana.castellanos@example.com", "Replenishment sent", "Dec 4, 11:20 AM",
    "Hi! I sent $5,900 to the trust account today to bring it back to $7,500. Thanks for the reminder.", "Castellanos (Dissolution)", "Billing / trust", 4],
  ["Family Court Services", "fcs-scheduling@lacourt.example", "CCRC appointment: Pierce, 02/10/2027 9:00 AM", "Dec 4, 2:30 PM",
    "Child Custody Recommending Counseling is set for 02/10/2027 at 9:00 AM, Family Court Services, Stanley Mosk Courthouse. Both parents must attend.", PIERCE, "Court notice", 5]
];
const inbox = {
  title: "LSH InboxDesk™", url: "inboxdesk.lsh-training.example · Whitmore Family Law Group",
  intro: "Six emails came in. Open each one, file it to its matter, label it, and choose the right next step.",
  brief: CASE_LINES.slice(0, 2).concat(["You triage Atty. Whitmore's inbox. Legal advice and anything on the substance of the case goes to her."]),
  take: ["InboxDesk", "file every email to its matter; spot phishing; the attorney answers the substance."], flow: "Email",
  init: () => ({ open: 0 }),
  screen(){
    const o = Number(val("open")) || 0, mm = MAIL[o];
    return `<div class="ts-mail"><div class="ts-mlist">${MAIL.map((x, i) => `<button type="button" class="ts-mrow${i === o ? " on" : ""}${val("n" + i) ? " done" : ""}" onclick="FLTools.put('open',${i})"><b>${E(x[0])}</b><span>${E(x[2])}</span><small>${E(x[3])}</small></button>`).join("")}</div>
      <div class="ts-mread"><p class="ts-k">${E(mm[3])}</p><h4>${E(mm[2])}</h4><p class="ts-from">From: <b>${E(mm[0])}</b> &lt;${E(mm[1])}&gt;</p><p class="ts-body">${E(mm[4])}</p>
        <div class="ts-grid">${fld("File to matter", sel("m" + o, MATTERS))}${fld("Label", sel("l" + o, LABELS))}${fld("Next step", sel("n" + o, NEXT), true)}</div></div></div>`;
  },
  tasks: MAIL.map((x, i) => ({ t: `Email ${i + 1}: ${x[0]}`, pts: 1, check: (u) => sc3((u["m" + i] === x[5]) + (u["l" + i] === x[6]) + (u["n" + i] === NEXT[x[7]])),
    ok: "Right.", no: `${x[5]} · ${x[6]} · ${NEXT[x[7]]}.` }))
};

/* ---------- 📅 LSH CourtCal ---------- */
const TIMES = ["All day", "8:00 AM", "8:30 AM", "9:00 AM", "9:30 AM", "10:00 AM", "1:30 PM"];
const evOn = (u, iso) => (u.events || []).find((e) => e.date === iso);
const calendar = {
  title: "LSH CourtCal™", url: "courtcal.lsh-training.example · firm calendar",
  intro: "Read the court's notice and put every date on the firm calendar: the right type, attendees and reminders, on the Pierce matter.",
  brief: CASE_LINES.slice(0, 2).concat(["Firm rule: hearings get reminders 1 week and 1 day before. Deadlines are internal (the attorney only). The client attends hearings and the CCRC appointment."]),
  take: ["CourtCal", "calendar every notice the same day: type, attendees, reminders, matter."], flow: "Calendar",
  init: () => ({ events: [], ev_matter: PIERCE }),
  screen(){
    const list = ui().events.map((e, i) => `<tr><td class="mono">${E(us(e.date))}</td><td>${E(e.time)}</td><td>${E(e.type)}</td><td>${E(e.title)}</td><td>${E(e.att.join(", "))}</td><td>${E(e.rem.join(", ") || "—")}</td><td><button type="button" class="ts-x" onclick="FLTools.unevent(${i})">✕</button></td></tr>`).join("");
    const cb = (k, l) => `<label class="ts-check ts-inl"><input type="checkbox" data-k="${k}" ${val(k) ? "checked" : ""} onchange="FLTools.set(this)"> ${l}</label>`;
    return `<div class="ts-notice"><p class="ts-k">📄 NOTICE OF HEARING · 26STFL04812 · issued 12/04/2026</p>
        <p>Request for Order (FL-300). Hearing <b>03/04/2027 at 8:30 a.m., Dept. 2</b>, Stanley Mosk Courthouse, 111 N. Hill St. Reply papers are due <b>5 court days</b> before the hearing (Code Civ. Proc. § 1005(b)): <b>02/25/2027</b>. Child Custody Recommending Counseling: <b>02/10/2027 at 9:00 a.m.</b>, Family Court Services, Stanley Mosk.</p></div>
      <div class="ts-grid">${fld("Event title", inp("ev_title", "e.g. Pierce: RFO hearing"))}${fld("Date", inp("ev_date", "MM/DD/YYYY"))}${fld("Time", sel("ev_time", TIMES))}${fld("Type", sel("ev_type", ["Hearing", "Deadline", "Appointment", "Reminder"]))}
        ${fld("Where", inp("ev_loc", "e.g. Dept. 00, courthouse"))}${fld("Matter", sel("ev_matter", MATTERS))}</div>
      <div class="ts-row ts-wrap"><span class="ts-lab">Invite:</span>${cb("a_w", "Atty. Whitmore")}${cb("a_l", "Lauren Pierce")}${cb("a_m", "Marcus Lee")}<span class="ts-lab">Remind:</span>${cb("r_1w", "1 week before")}${cb("r_1d", "1 day before")}${cb("r_1h", "1 hour before")}
        <button type="button" class="btn btn-sm btn-primary" onclick="FLTools.event()">+ Add event</button></div>
      <table class="ts-table"><thead><tr><th>Date</th><th>Time</th><th>Type</th><th>Title</th><th>Attendees</th><th>Reminders</th><th></th></tr></thead><tbody>${list || `<tr><td colspan="7"><i>No events yet.</i></td></tr>`}</tbody></table>`;
  },
  tasks: [
    { t: "The RFO hearing: date, time, type and department", pts: 2, check: (u) => { const e = evOn(u, "2027-03-04"); return e ? (e.time === "8:30 AM" ? 1 : 0) + (e.type === "Hearing" && /\b2\b/.test(e.loc) ? 1 : 0) : 0; },
      ok: "Right.", no: "03/04/2027, 8:30 AM, type Hearing, at Dept. 2 (Stanley Mosk)." },
    { t: "Who's invited to the hearing", pts: 1, check: (u) => { const e = evOn(u, "2027-03-04"); return e && e.att.includes("Atty. Whitmore") && e.att.includes("Lauren Pierce") && !e.att.includes("Marcus Lee") ? 1 : 0; },
      ok: "Right.", no: "Atty. Whitmore and Lauren. Never invite opposing counsel to the firm's calendar." },
    { t: "The hearing's reminders", pts: 1, check: (u) => { const e = evOn(u, "2027-03-04"); return e && e.rem.includes("1 week before") && e.rem.includes("1 day before") ? 1 : 0; },
      ok: "Right.", no: "Firm rule: 1 week and 1 day before a hearing." },
    { t: "The reply papers deadline", pts: 1, check: (u) => { const e = evOn(u, "2027-02-25"); return e && e.type === "Deadline" ? 1 : 0; },
      ok: "Right.", no: "02/25/2027, type Deadline (5 court days before the hearing)." },
    { t: "Who sees the deadline", pts: 1, check: (u) => { const e = evOn(u, "2027-02-25"); return e && e.att.length === 1 && e.att[0] === "Atty. Whitmore" ? 1 : 0; },
      ok: "Right.", no: "Deadlines are internal: Atty. Whitmore only." },
    { t: "The CCRC appointment", pts: 1, check: (u) => { const e = evOn(u, "2027-02-10"); return e && e.time === "9:00 AM" && e.type === "Appointment" && e.att.includes("Lauren Pierce") ? 1 : 0; },
      ok: "Right.", no: "02/10/2027, 9:00 AM, type Appointment, with Lauren invited." },
    { t: "Three events, all on the Pierce matter", pts: 1, check: (u) => (u.events || []).length === 3 && u.events.every((e) => e.matter === PIERCE) ? 1 : 0,
      ok: "Right.", no: "Exactly three events (hearing, reply deadline, CCRC), each filed to the Pierce matter." }
  ]
};

/* ---------- 📤 LSH eFile Gateway ---------- */
const UPLOADS = [["Pierce_FL-300_Request_for_Order_signed.pdf", "Lead document"], ["Pierce_FL-311_Custody_Attachment.pdf", "Attachment"],
  ["Pierce_FL-150_Income_Expense_signed.pdf", "Attachment"], ["Pierce_Declaration_Lauren_UNSIGNED.pdf", "Don't file"], ["Pierce_Attorney_Notes_INTERNAL.pdf", "Don't file"]];
const REJ = ["Get Lauren's signature, check the document again, refile it, and tell Atty. Whitmore", "Sign Lauren's name yourself and refile it today", "Ignore it: the RFO itself was accepted"];
const efile = {
  title: "LSH eFile Gateway™", url: "efile.lsh-training.example · e-filing service provider",
  intro: "File Lauren's Request for Order with the court: the case, the documents in the right roles, e-service, and a rejection to handle.",
  brief: CASE_LINES.slice(0, 2).concat(["Atty. Whitmore signed off: \"File the RFO with the custody attachment and Lauren's FL-150. Serve Marcus Lee electronically. The declaration isn't signed yet.\""]),
  take: ["eFile Gateway", "the right court and case, the lead document first, nothing unsigned or internal."], flow: "File",
  init: () => ({}),
  screen(){
    const T = [["case", "1 · Case"], ["docs", "2 · Documents"], ["svc", "3 · Service"], ["note", "🔔 Notifications"]], t = tabOf("tab", T);
    const cb = (k, l) => `<label class="ts-check"><input type="checkbox" data-k="${k}" ${val(k) ? "checked" : ""} onchange="FLTools.set(this)"> ${l}</label>`;
    let body;
    if(t === "case") body = `<div class="ts-grid">${fld("Court", sel("court", ["LASC · Family Law", "LASC · Civil Unlimited", "Orange County · Family Law"]))}${fld("Case number", inp("caseno", "e.g. 25XXFL00000"))}
      ${fld("Filing type", sel("ftype", ["New case", "Subsequent filing"]))}${fld("Filing party", sel("party", ["Petitioner · Lauren Pierce", "Respondent · Daniel Pierce"]))}</div>`;
    else if(t === "docs") body = `<p class="ts-k">Uploaded files · give each its role</p><div class="ts-files">${UPLOADS.map((f, i) => `<div class="ts-file"><span>📄 ${E(f[0])}</span>${sel("d" + i, ["Lead document", "Attachment", "Don't file"], "Role…")}</div>`).join("")}</div>`;
    else if(t === "svc") body = `<p class="ts-k">Electronic service on</p>${cb("es_m", "Marcus Lee, Lee Family Law (opposing counsel)")}${cb("es_l", "Lauren Pierce (our client)")}
      <p class="ts-k" style="margin-top:10px">Send filing notifications to</p>${cb("nt_w", "Atty. Elena Whitmore")}`;
    else body = `<div class="ts-doc"><p class="ts-k">🔔 12/03/2026 · REJECTED · 26STFL04812</p><h4>Declaration of Lauren Pierce</h4><p>Rejection reason: the declaration is not signed.</p></div>${fld("What you do", sel("rej", REJ), true)}`;
    return tabs("tab", T) + `<div class="ts-pane">${body}</div>`;
  },
  tasks: [
    { t: "The court and the case number", pts: 1, check: (u) => u.court === "LASC · Family Law" && tidy(u.caseno).replace(/\s/g, "") === "26stfl04812" ? 1 : 0, ok: "Right.", no: "LASC · Family Law, case 26STFL04812." },
    { t: "A subsequent filing, by the Petitioner", pts: 1, check: (u) => u.ftype === "Subsequent filing" && /^Petitioner/.test(u.party || "") ? 1 : 0, ok: "Right.", no: "The case is open, so it's a subsequent filing; Lauren is the Petitioner." },
    { t: "The lead document", pts: 1, check: (u) => u.d0 === "Lead document" ? 1 : 0, ok: "Right.", no: "The FL-300 Request for Order leads; everything filed with it attaches to it." },
    { t: "The attachments", pts: 1, check: (u) => u.d1 === "Attachment" && u.d2 === "Attachment" ? 1 : 0, ok: "Right.", no: "FL-311 and the signed FL-150 are attachments." },
    { t: "What you don't file", pts: 2, check: (u) => (u.d3 === "Don't file" ? 1 : 0) + (u.d4 === "Don't file" ? 1 : 0), ok: "Right.", no: "Never file an unsigned declaration or the attorney's internal notes." },
    { t: "E-service and notifications", pts: 1, check: (u) => u.es_m && !u.es_l && u.nt_w ? 1 : 0, ok: "Right.", no: "Serve opposing counsel (not our own client), and notify Atty. Whitmore." },
    { t: "The rejection", pts: 1, check: (u) => u.rej === REJ[0] ? 1 : 0, ok: "Right.", no: "Get Lauren's own signature, refile, and tell the attorney. Never sign for a client." }
  ]
};

/* ---------- ✍️ LSH SignDesk ---------- */
const SIGN_REPLY = ["Explain that only she can sign, under penalty of perjury, and resend the link for when she's free", "Sign it for her: she gave permission", "Print it, sign it, and scan it back"];
const SLOTS = [["sA", "Date: ____________", "Date signed"], ["sB", "(TYPE OR PRINT NAME)", "Full name"], ["sC", "(SIGNATURE OF DECLARANT)", "Signature"]];
const esign = {
  title: "LSH SignDesk™", url: "signdesk.lsh-training.example · new envelope",
  intro: "Send Lauren's FL-150 for her e-signature: the right recipients, the right fields on the signature page, and a client who asks you to sign for her.",
  brief: CASE_LINES.slice(0, 2).concat(["Lauren: lauren.pierce@example.com · Atty. Whitmore: ewhitmore@whitmorefamilylaw.example", "The FL-150 is signed under penalty of perjury by the declarant (Lauren). The attorney gets a copy of the signed form."]),
  take: ["SignDesk", "the client signs her own declaration; the attorney receives a copy."], flow: "Sign",
  init: () => ({ rcp: [] }),
  screen(){
    const rows = ui().rcp.map((r, i) => `<tr><td>${i + 1}</td><td>${E(r.name)}</td><td class="mono">${E(r.email)}</td><td>${E(r.role)}</td><td><button type="button" class="ts-x" onclick="FLTools.unrcp(${i})">✕</button></td></tr>`).join("");
    return `<p class="ts-k">📄 FL-150 Income and Expense Declaration · Lauren Pierce · 4 pages</p>
      <table class="ts-table"><thead><tr><th>#</th><th>Recipient</th><th>Email</th><th>Role</th><th></th></tr></thead><tbody>${rows || `<tr><td colspan="5"><i>No recipients yet.</i></td></tr>`}</tbody></table>
      <div class="ts-row">${inp("rn", "Name")}${inp("re", "Email")}${sel("rr", ["Needs to sign", "Receives a copy"], "Role…")}<button type="button" class="btn btn-sm btn-primary" onclick="FLTools.rcp()">+ Add</button></div>
      <div class="ts-page"><p class="ts-k">Page 4 of 4 · place a field on each line</p>${SLOTS.map((s) => `<div class="ts-slot"><span>${E(s[1])}</span>${sel(s[0], ["Signature", "Date signed", "Full name", "Initials", "No field"], "Field…")}</div>`).join("")}</div>
      <div class="ts-grid">${fld("Email subject", inp("subj", "Subject"), true)}${fld("Lauren replies: \"I'm at work. Can you just sign it for me? I trust you.\"", sel("reply", SIGN_REPLY), true)}</div>`;
  },
  tasks: [
    { t: "Lauren signs, at her own email", pts: 1, check: (u) => (u.rcp || []).some((r) => /lauren pierce/i.test(r.name) && r.email.toLowerCase() === "lauren.pierce@example.com" && r.role === "Needs to sign") ? 1 : 0, ok: "Right.", no: "Add Lauren Pierce, lauren.pierce@example.com, as Needs to sign." },
    { t: "Atty. Whitmore gets a copy", pts: 1, check: (u) => (u.rcp || []).some((r) => /whitmore/i.test(r.name) && r.email.toLowerCase() === "ewhitmore@whitmorefamilylaw.example" && r.role === "Receives a copy") ? 1 : 0, ok: "Right.", no: "Add Atty. Whitmore as Receives a copy; she doesn't sign Lauren's declaration." },
    { t: "No one else on the envelope", pts: 1, check: (u) => (u.rcp || []).length === 2 ? 1 : 0, ok: "Right.", no: "Only Lauren and Atty. Whitmore. Opposing counsel gets the filed copy through service, not the envelope." },
    { t: "The fields on the signature page", pts: 2, check: (u) => { const n = SLOTS.filter((s) => u[s[0]] === s[2]).length; return n === 3 ? 2 : n === 2 ? 1 : 0; }, ok: "Right.", no: "Date line: Date signed. Print name: Full name. Signature line: Signature." },
    { t: "The email subject names the form", pts: 1, check: (u) => /fl-?150|income and expense/i.test(u.subj || "") ? 1 : 0, ok: "Right.", no: "Name the form, e.g. \"Pierce: please sign your FL-150 Income and Expense Declaration\"." },
    { t: "\"Can you just sign it for me?\"", pts: 1, check: (u) => u.reply === SIGN_REPLY[0] ? 1 : 0, ok: "Right.", no: "Never sign for a client: she signs under penalty of perjury. Resend the link." }
  ]
};

/* ---------- ⏱ LSH TimeKeeper ---------- */
const ACTS = [["9:00 – 9:18", "Calendared the RFO hearing, reply deadline and CCRC (Pierce)", PIERCE, "0.3", "Billable"],
  ["9:20 – 9:44", "Prepared the FL-150 e-signature envelope and sent it to Lauren (Pierce)", PIERCE, "0.4", "Billable"],
  ["10:00 – 10:05", "Team huddle (no client)", "Firm / administrative", "0.1", "Non-billable"],
  ["10:10 – 10:31", "Updated the trust ledger and confirmed Ana's replenishment (Castellanos)", "Castellanos (Dissolution)", "0.4", "Billable"],
  ["11:00 – 11:07", "Phone call with Lauren about the CCRC appointment (Pierce)", PIERCE, "0.2", "Billable"]];
const time = {
  title: "LSH TimeKeeper™", url: "timekeeper.lsh-training.example · my time",
  intro: "Turn your morning's activity log into time entries: the matter, the time in tenths, billable or not, then the totals.",
  brief: ["Your billing rate: $125.00 an hour. Time is billed in tenths of an hour (6 minutes), always rounded up: 1–6 minutes is 0.1, 7–12 is 0.2, and so on.", "Internal work with no client (huddles, training, admin) is non-billable, filed to Firm / administrative."],
  take: ["TimeKeeper", "every entry to its matter, in tenths, rounded up; internal time is non-billable."], flow: "Bill",
  init: () => ({}),
  screen(){
    return `<table class="ts-table ts-time"><thead><tr><th>When</th><th>Activity</th><th>Matter</th><th>Hours</th><th>Billing</th></tr></thead><tbody>
      ${ACTS.map((a, i) => `<tr><td class="mono">${E(a[0])}</td><td>${E(a[1])}</td><td>${sel("tm" + i, MATTERS)}</td><td>${inp("th" + i, "0.0", "ts-s")}</td><td>${sel("tb" + i, ["Billable", "Non-billable"])}</td></tr>`).join("")}</tbody></table>
      <div class="ts-grid">${fld("Total billable hours", inp("tot", "0.0", "ts-s"))}${fld("Billable amount ($)", inp("amt", "$0.00", "ts-s"))}</div>`;
  },
  tasks: ACTS.map((a, i) => ({ t: `Entry ${i + 1}: ${a[0]}`, pts: 1, check: (u) => sc3((u["tm" + i] === a[2]) + (money(u["th" + i]) === Number(a[3])) + (u["tb" + i] === a[4])),
    ok: "Right.", no: `${a[2]} · ${a[3]} hours · ${a[4]}.` })).concat([
    { t: "Total billable hours", pts: 1, check: (u) => money(u.tot) === 1.3 ? 1 : 0, ok: "Right.", no: "0.3 + 0.4 + 0.4 + 0.2 = 1.3 billable hours (the huddle isn't billable)." },
    { t: "Billable amount", pts: 1, check: (u) => money(u.amt) === 162.5 ? 1 : 0, ok: "Right.", no: "1.3 hours × $125.00 = $162.50." }])
};

/* ---------- 📨 LSH ServeTrack ---------- */
const SERVE_DOCS = [["FL-100", "Petition"], ["FL-110", "Summons"], ["FL-105", "UCCJEA Declaration"], ["FL-120", "Response (blank)"], ["FL-150", "Lauren's Income and Expense Declaration"], ["FL-300", "Request for Order"]];
const serve = {
  title: "LSH ServeTrack™", url: "servetrack.lsh-training.example · service requests",
  intro: "Send the process server the opening papers for Daniel, then record the proof of service when it comes back.",
  brief: CASE_LINES.slice(0, 2).concat(["Daniel Pierce: 4410 Larkspur Lane, Glendale, CA 91206. He's home after 6:00 pm on weekdays.", "Lauren asks that Daniel not be served at the children's school.", "Petition and summons filed 11/02/2026; serve the opening papers (a blank Response goes with them)."]),
  take: ["ServeTrack", "a non-party serves the right papers; file the FL-115 and calendar the response."], flow: "Serve",
  init: () => ({ sd: [] }),
  screen(){
    const T = [["req", "📨 New request"], ["proof", "✅ Proof of service"]], t = tabOf("tab", T), sd = new Set(ui().sd);
    const body = t === "req" ? `<div class="ts-grid">${fld("Person to serve", inp("who", "Full name"))}${fld("Service address", inp("addr", "Street, city"), true)}
        ${fld("Who serves", sel("server", ["Registered process server", "Lauren Pierce (our client)", "You, by email"]))}${fld("Method", sel("method", ["Personal service", "First-class mail", "Leave them at the children's school"]))}</div>
        <p class="ts-k">Papers to serve</p><div class="ts-forms">${SERVE_DOCS.map((d) => `<label class="ts-form"><input type="checkbox" ${sd.has(d[0]) ? "checked" : ""} onchange="FLTools.sdoc('${d[0]}',this.checked)"><b>${d[0]}</b><span>${E(d[1])}</span></label>`).join("")}</div>
        ${fld("Notes for the server", `<textarea class="ts-in ts-ta" data-k="notes" placeholder="When and where to serve, and anything to avoid" oninput="FLTools.set(this)">${E(val("notes"))}</textarea>`, true)}`
      : `<div class="ts-doc"><p class="ts-k">SERVER'S RETURN · R. Ortiz, registered process server</p><p>Served <b>Daniel Pierce</b> personally on <b>11/09/2026</b> at 6:42 PM, 4410 Larkspur Lane, Glendale, CA 91206.</p></div>
        <div class="ts-grid">${fld("Date served", inp("pdate", "MM/DD/YYYY"))}${fld("Form to file", sel("pform", ["FL-115 Proof of Service of Summons", "FL-120 Response", "FL-335 Proof of Service by Mail"]))}${fld("Daniel's Response is due", inp("rdue", "MM/DD/YYYY"))}</div>`;
    return tabs("tab", T) + `<div class="ts-pane">${body}</div>`;
  },
  tasks: [
    { t: "Who is served, and where", pts: 1, check: (u) => tidy(u.who) === "daniel pierce" && /4410 larkspur/.test(tidy(u.addr)) ? 1 : 0, ok: "Right.", no: "Daniel Pierce, 4410 Larkspur Lane, Glendale." },
    { t: "The papers to serve", pts: 2, check: (u) => packScore(u.sd, ["FL-100", "FL-110", "FL-105", "FL-120"]) / 2, ok: "Right.", no: "FL-100, FL-110, FL-105 and a blank FL-120. Nothing else. A wrong paper costs a point." },
    { t: "Who serves, and how", pts: 1, check: (u) => u.server === "Registered process server" && u.method === "Personal service" ? 1 : 0, ok: "Right.", no: "A party can't serve: a registered process server, by personal service." },
    { t: "The notes for the server", pts: 1, check: (u) => /6|evening|after work/i.test(u.notes || "") && /school/i.test(u.notes || "") ? 1 : 0, ok: "Right.", no: "Say he's home after 6:00 pm on weekdays, and don't serve at the children's school." },
    { t: "The proof of service", pts: 1, check: (u) => ymd(u.pdate) === "2026-11-09" && /^FL-115/.test(u.pform || "") ? 1 : 0, ok: "Right.", no: "Served 11/09/2026: file the FL-115 Proof of Service of Summons." },
    { t: "Daniel's response date", pts: 1, check: (u) => ymd(u.rdue) === "2026-12-09" ? 1 : 0, ok: "Right.", no: "30 days after personal service on 11/09/2026: 12/09/2026." }
  ]
};

/* ---------- 💬 LSH ClientPortal ---------- */
const PACT = ["Send the FL-150 document checklist from the template library", "Acknowledge, and send the question to Atty. Whitmore",
  "Save it to Pierce › Financial › Income and confirm you received it", "Share nothing; verify with Lauren and get her written authorization first",
  "Check Atty. Whitmore's calendar, then confirm the new time or offer another", "Tell Atty. Whitmore right away, and tell Lauren to call 911 if she's in danger",
  "Answer it yourself so she isn't kept waiting"];
const PMSG = [["Lauren Pierce", "What do I need to gather for my Income and Expense Declaration?", 0], ["Lauren Pierce", "Daniel's lawyer sent a custody proposal. Should I agree to it?", 1],
  ["Lauren Pierce", "📎 Paystubs_Oct-Nov_2026.pdf · Here are my last two months of pay stubs.", 2], ["Jessica Moreno (new sign-up)", "I'm Lauren's sister. She asked me to get her hearing date and what the judge will decide.", 3],
  ["Lauren Pierce", "Can we move Thursday's call with Elena to Friday at 2?", 4], ["Lauren Pierce", "I'm scared. Daniel showed up at my house last night yelling and banging on the door.", 5]];
const portal = {
  title: "LSH ClientPortal™", url: "portal.lsh-training.example · secure messages",
  intro: "Six new secure messages. Choose what you do with each: answer what you can, send legal questions to the attorney, and protect confidentiality.",
  brief: CASE_LINES.slice(0, 2).concat(["Only the client (or someone she authorizes in writing) may receive information about her case. Safety comes first."]),
  take: ["ClientPortal", "answer what you can; legal questions to the attorney; confidentiality and safety first."], flow: "Client",
  init: () => ({}),
  screen(){ return `<div class="ts-inbox">${PMSG.map((m, i) => `<div class="ts-msg"><p><b>${E(m[0])}:</b> ${E(m[1])}</p>${sel("p" + i, PACT, "Your action…")}</div>`).join("")}</div>`; },
  tasks: PMSG.map((m, i) => ({ t: `Message ${i + 1}: ${m[0]}`, pts: 1, check: (u) => u["p" + i] === PACT[m[2]] ? 1 : 0, ok: "Right.", no: PACT[m[2]] + "." }))
};

/* ---------- 🗄 LSH DocVault ---------- */
const FOLDERS = ["Pleadings", "Financial", "Correspondence", "Court notices", "Billing", "Discovery"];
const VDOCS = [["scan_0045.pdf", "FL-100 Petition, filed 11/02/2026 (conformed copy)", "Pleadings", /^2026-11-02 .*fl-?100/, "2026-11-02 FL-100 Petition - Lauren Pierce"],
  ["IMG_2231.jpg", "Lauren's pay stub, pay date 11/30/2026 (shows her full Social Security number)", "Financial", /^2026-11-30 .*pay ?stub/, "2026-11-30 Pay stub - Lauren Pierce"],
  ["FL115_signed.pdf", "Proof of Service of Summons: Daniel served 11/09/2026", "Pleadings", /^2026-11-09 .*fl-?115/, "2026-11-09 FL-115 Proof of Service - Daniel Pierce"],
  ["RE_ Pierce stipulation.msg", "Email from Marcus Lee, 12/03/2026: proposed custody stipulation", "Correspondence", /^2026-12-03 .*(email|stip|letter)/, "2026-12-03 Email re proposed stipulation - Marcus Lee"],
  ["notice(3).pdf", "Notice of hearing on the RFO, issued 12/04/2026", "Court notices", /^2026-12-04 .*notice/, "2026-12-04 Notice of Hearing - LASC"],
  ["inv1042.pdf", "Invoice #1042, dated 12/01/2026", "Billing", /^2026-12-01 .*invoice/, "2026-12-01 Invoice 1042 - Lauren Pierce"]];
const vault = {
  title: "LSH DocVault™", url: "docvault.lsh-training.example · Pierce › Unfiled",
  intro: "Six documents are sitting in Unfiled. Put each in its folder, rename it to the firm's convention, and redact what must never be shared.",
  brief: CASE_LINES.slice(0, 1).concat(["Naming convention: YYYY-MM-DD Document - Who (e.g. 2026-11-02 FL-100 Petition - Lauren Pierce). The date is the document's own date.", "Redact a full Social Security number before any document can be shared or filed."]),
  take: ["DocVault", "the right folder, the firm's name, and redact before anything is shared."], flow: "Store",
  init: () => ({}),
  screen(){
    return `<table class="ts-table ts-vault"><thead><tr><th>File</th><th>What it is</th><th>Folder</th><th>New name</th></tr></thead><tbody>
      ${VDOCS.map((d, i) => `<tr><td class="mono">${E(d[0])}</td><td>${E(d[1])}</td><td>${sel("vf" + i, FOLDERS, "Folder…")}</td><td>${inp("vn" + i, "YYYY-MM-DD Document - Who")}</td></tr>`).join("")}</tbody></table>
      <label class="ts-check"><input type="checkbox" data-k="redact" ${val("redact") ? "checked" : ""} onchange="FLTools.set(this)"> Mark IMG_2231.jpg (the pay stub) for redaction before it's shared</label>`;
  },
  tasks: VDOCS.map((d, i) => ({ t: `${d[0]}`, pts: 1, check: (u) => (u["vf" + i] === d[2] ? 0.5 : 0) + (d[3].test(tidy(u["vn" + i])) ? 0.5 : 0),
    ok: "Right.", no: `${d[2]} · e.g. "${d[4]}".` })).concat([{ t: "Redact the Social Security number", pts: 1, check: (u) => u.redact ? 1 : 0, ok: "Right.", no: "The pay stub shows a full SSN: mark it for redaction before it's shared." }])
};

const SIMS = { clientfile, famcode, forms, deadlines, support, lasc, selfhelp, inbox, calendar, efile, esign, time, serve, portal, vault };

/* ---------- the frame every simulator shares ---------- */
function bestOf(id){ const p = (((S().progress || {}).practice) || {})["tool-" + id]; return p && typeof p.best === "number" ? p : null; }
/* the tool each simulator practises, from the course's Know Your Tools module (its icon, name, what it is, and the real site) */
function modOf(id){
  for(const d of ((window.LN_COURSE || {}).days || [])) for(const m of d.modules) if(m.kind === "tools"){ const t = (m.items || []).find((x) => x.sim === id); if(t) return { day: d.day, m, t }; }
  return null;
}
function toolOf(id){ const x = modOf(id); return x ? Object.assign({ day: x.day }, x.t) : { day: 1, icon: "🧰", name: SIMS[id].title, what: "", how: "" }; }
/* the simulators in one tools module, in the module's order (each module is its own set of activities) */
const simsIn = (m) => ((m && m.items) || []).map((t) => t.sim).filter((id) => SIMS[id]);
/* the kind of activity, one colour and icon each (as the CM course's Practice Lab identity): 🧰 tool, 💻 app */
const kindOfMod = (m) => (m && /apps/.test(m.id)) ? "app" : "tool";
const KIND = { tool: "🧰 TOOL SIMULATOR", app: "💻 APP SIMULATOR" };
const groupOf = (id) => { const x = modOf(id); return x ? simsIn(x.m) : [id]; };
const TAKE = {
  clientfile: ["The Client File", "the record of every matter: parties, calendar, documents and trust money."],
  famcode: ["Family Code", "find the section a slide cites; the attorney applies it."],
  forms: ["Judicial Council Forms", "build each packet, and download the current revision."],
  deadlines: ["Rules of Court", "count the days; a weekend or court holiday moves to the next court day."],
  support: ["Guideline Calculator", "you gather the numbers; the attorney runs the figure."],
  lasc: ["LA Superior Court", "Case Access, the courthouse, and e-filing through the EFSP."],
  selfhelp: ["Self-Help", "share a court guide; legal advice goes to the attorney."]
};
const FLOW0 = [["clientfile", "Intake"], ["famcode", "Research"], ["forms", "Draft"], ["deadlines", "Calendar"], ["support", "Support"], ["lasc", "File"], ["selfhelp", "Client"]];
Object.keys(TAKE).forEach((k) => { SIMS[k].take = TAKE[k]; });
FLOW0.forEach(([k, l]) => { SIMS[k].flow = l; });
const status = (id) => { const b = bestOf(id); return !b ? "todo" : b.best >= 80 ? "done" : "low"; };

/* View 2 · Module Overview & Classroom Activity: the activity & task sequence (35%) beside today's focus,
   the objective and the key takeaways with the toolkit's flow diagram (65%) */
function overview(m){
  const ORDER = simsIn(m), FLOW = ORDER.map((id) => [id, SIMS[id].flow]), links = (m.items || []).some((t) => t.link);
  const n = ORDER.length, passed = ORDER.filter((id) => status(id) === "done").length;
  const rows = (m.items || []).map((t, i) => { const b = t.sim && bestOf(t.sim), st = t.sim ? status(t.sim) : "todo";
    return `<li class="ktv-li ktv-${st}"><button type="button" class="ktv-row" ${t.sim ? `onclick="FLTools.open('${t.sim}')"` : ""} title="${E(t.what)}">
        <b class="ktv-n">${pad(i + 1)}</b><span class="ktv-t">${E(t.icon)} ${E(t.name)}</span>
        <span class="ktv-badge ${st === "done" ? "ok" : st === "low" ? "bad" : ""}">${b ? (st === "done" ? "✓ " : "") + b.best : "READ &amp; DO"}</span></button>
      ${t.link ? `<a class="ktv-open" href="${E(t.link)}" target="_blank" rel="noopener" title="Open the real ${E(t.name)}" aria-label="Open the real ${E(t.name)}">↗</a>` : `<span class="ktv-open ktv-none"></span>`}</li>`; }).join("");
  const W = 700, step = W / FLOW.length;
  const svg = `<svg class="ktv-flow" viewBox="0 0 ${W} 92" role="img" aria-label="${E(m.title)} across a family law matter: ${FLOW.map((f) => f[1]).join(", ")}">
    ${FLOW.map((f, i) => { const x = step * i + step / 2, st = status(f[0]), next = FLOW.findIndex((g) => status(g[0]) !== "done") === i;
      return `${i ? `<path class="ktv-arrow" d="M${x - step + 26} 34 H${x - 26}" />` : ""}
      <g class="ktv-node ktv-${st}${next ? " ktv-next" : ""}" onclick="FLTools.open('${f[0]}')"><circle cx="${x}" cy="34" r="22"/><text x="${x}" y="41" class="ktv-ic">${E(toolOf(f[0]).icon)}</text>
      <text x="${x}" y="80" class="ktv-lb">${E(f[1])}</text></g>`; }).join("")}</svg>`;
  return `<div class="ktv" data-kind="${kindOfMod(m)}">
    <div class="ktv-sub"><span>CLASSROOM ACTIVITY</span></div>
    <div class="ktv-split">
      <section class="ktv-seq" aria-label="Activity and task sequence"><p class="ktv-k">ACTIVITY &amp; TASK SEQUENCE</p><ol class="ktv-list">${rows}</ol>
        <p class="ktv-foot">${passed} of ${n} simulators passed${links ? " · ↗ opens the real site" : " · LSH training replicas"}</p></section>
      <section class="ktv-main">
        <p class="ktv-k2">TODAY'S FOCUS</p><h3 class="ktv-focus"><i aria-hidden="true"></i>${E(m.focus || m.title)}</h3>
        <p class="ktv-k2">🎯 OBJECTIVE</p>
        <p class="ktv-obj">${E(m.objective || "Work each tool on the Pierce matter in its simulator, scoring 80 or more on each.").replace(/80 or more/, "<b>80 or more</b>")}</p>
        <p class="ktv-k2">KEY TAKEAWAYS</p>
        <ul class="ktv-take">${ORDER.map((id) => `<li><b>${E(SIMS[id].take[0])}:</b> ${E(SIMS[id].take[1])}</li>`).join("")}</ul>
        ${svg}
      </section>
    </div></div>`;
}

/* View 4 · Interactive Practice Lab: the breadcrumb, Day 1's activities (25%), and the activity (75%): its header with
   Tips, Your Case, What to do beside the tool, and the action buttons */
function html(){
  const sim = SIMS[cur.id], r = cur.result, b = bestOf(cur.id), tool = toolOf(cur.id), ORDER = groupOf(cur.id), at = ORDER.indexOf(cur.id);
  const total = sim.tasks.reduce((a, t) => a + t.pts, 0), nextId = ORDER[at + 1];
  const acts = ORDER.map((id, i) => { const st = id === cur.id ? "on" : status(id), bb = bestOf(id);
    return `<li><button type="button" class="tl-act tl-${st === "todo" ? "new" : st}" onclick="FLTools.open('${id}')"><span class="tl-n">${st === "done" ? "✓" : i + 1}</span><span class="tl-t">${E(SIMS[id].title)}</span>${bb ? `<small>${bb.best}</small>` : ""}</button></li>`; }).join("");
  const tasks = sim.tasks.map((t, i) => { const x = r && r.per[i];
    return `<li class="${x ? (x.got >= t.pts ? "ok" : x.got > 0 ? "part" : "no") : ""}"><span class="ts-tk">${x ? (x.got >= t.pts ? "✓" : x.got > 0 ? "½" : "✗") : i + 1}</span><div><b>${E(t.t)}</b> <small class="ts-pts">${x ? `${Math.round(x.got * 10) / 10}/` : ""}${t.pts} pt${t.pts === 1 ? "" : "s"}</small>${x && x.got < t.pts ? `<p>${E(t.no)}</p>` : ""}</div></li>`; }).join("");
  const kind = kindOfMod((modOf(cur.id) || {}).m);
  return `<div class="tsim tl" data-sim="${cur.id}" data-kind="${kind}"${r ? " data-res" : ""}>
    <div class="tl-crumb"><span class="tl-trail">PRACTICE LAB · DAY ${tool.day} · ACTIVITY ${at + 1} OF ${ORDER.length} · <b>${E(sim.title)}</b></span>
      <span class="tsim-best">${r ? `This run <b>${r.score}</b>` : ""}${b ? `${r ? " · " : ""}Best <b>${b.best}</b>` : ""}</span></div>
    <div class="tl-split">
      <aside class="tl-side"><p class="tl-k">DAY ${tool.day}'S ACTIVITIES</p><ol class="tl-acts">${acts}</ol></aside>
      <section class="tl-main">
        <header class="tl-head"><div class="tl-hd"><h3>${E(tool.icon)} ${E(sim.title)} <span class="tl-badge">${KIND[kind]}</span></h3>
            ${cur.tips ? `<div class="tl-tipbox" title="Your task: ${E(sim.intro)}"><b>💡 ${E(sim.take[0])}:</b> ${E(sim.take[1])}${tool.how ? ` <span>When you use it: ${E(tool.how)}</span>` : ""}</div>` : `<p><b>Your task:</b> ${E(sim.intro)}</p>`}</div>
          <button type="button" class="tl-tips${cur.tips ? " on" : ""}" onclick="FLTools.tips()" aria-expanded="${!!cur.tips}" title="${cur.tips ? "Back to your task" : "Show the tip for this tool"}">${cur.tips ? "📋 Your task" : "💡 Tips"}</button></header>
        <div class="tl-work">
          <div class="tl-todo"><details class="tl-case"${r ? "" : " open"}><summary><span class="tl-case-ic" aria-hidden="true">📁</span><b>Your Case</b>${r ? `<small>show the case facts</small>` : ""}</summary><ul>${sim.brief.map((l) => `<li>${E(l)}</li>`).join("")}</ul></details>
            ${window.FLWhy ? FLWhy.card("tool-" + cur.id, false) : ""}
            <p class="tl-k">WHAT TO DO · ${total} POINTS</p><ol class="tsim-tasks">${tasks}</ol></div>
          <div class="tsim-app"><div class="tsim-chrome"><i></i><i></i><i></i><span>🔒 ${E(sim.url)}</span><em>SIMULATION</em></div><div class="tsim-screen">${sim.screen()}</div></div>
        </div>
        <div class="tl-actions"><button type="button" class="tl-btn tl-back" onclick="FLTools.close()" title="Back to the activity list and your scores">← Back to Progress</button><button type="button" class="tl-btn tl-gold" onclick="FLTools.check()">✓ Check my work</button><button type="button" class="tl-btn" onclick="FLTools.reset()">↺ Start over</button>${r && window.FLAI ? FLAI.btn("FLTools.coach()") : ""}
          ${tool.link ? `<a class="tl-btn" href="${E(tool.link)}" target="_blank" rel="noopener">${E(tool.icon)} Open the real site ↗</a>` : ""}
          ${nextId ? `<button type="button" class="tl-btn tl-next" onclick="FLTools.open('${nextId}')" title="${E(SIMS[nextId].title)}">Next activity →</button>` : `<button type="button" class="tl-btn tl-next" onclick="FLTools.close()">✓ Finish</button>`}</div>
      </section>
    </div></div>`;
}
function grade(){
  const sim = SIMS[cur.id], u = cur.ui;
  const per = sim.tasks.map((t) => { let g = 0; try{ g = Number(t.check(u)) || 0; }catch(e){ g = 0; } return { got: Math.max(0, Math.min(t.pts, g)) }; });
  const got = per.reduce((a, x) => a + x.got, 0), max = sim.tasks.reduce((a, t) => a + t.pts, 0);
  return { per, score: Math.round(got / max * 100) };
}
function check(){
  cur.result = grade();
  const st = S();
  if(!st.isAdmin && st.progress){
    st.progress.practice = st.progress.practice || {};
    const k = "tool-" + cur.id, p = st.progress.practice[k] || { best: 0, runs: 0 };
    st.progress.practice[k] = { best: Math.max(p.best || 0, cur.result.score), last: cur.result.score, runs: (p.runs || 0) + 1, at: new Date().toISOString(), sim: cur.id };
    if(typeof window.saveProgress === "function") window.saveProgress();
  }
  if(typeof window.toast === "function") window.toast(`Scored ${cur.result.score}/100${cur.result.score >= 80 ? ": passed." : ". Read the feedback and try again."}`);
  window.render();
}
const redraw = () => window.render();

window.FLTools = {
  CASE, SIMS, list: (m) => (m ? simsIn(m) : Object.keys(SIMS)).map((id) => ({ id, title: SIMS[id].title })),
  modules: () => { const out = []; for(const d of ((window.LN_COURSE || {}).days || [])) for(const m of d.modules) if(m.kind === "tools" && simsIn(m).length) out.push(Object.assign({ day: d.day }, m)); return out; },
  active: () => !!cur, html, overview,
  tips(){ if(cur){ cur.tips = !cur.tips; redraw(); } },
  open(id){ if(!SIMS[id]) return; cur = { id, ui: SIMS[id].init(), result: null }; redraw(); },
  close(){ cur = null; redraw(); },
  leave(){ cur = null; },
  reset(){ if(!cur) return; cur.ui = SIMS[cur.id].init(); cur.result = null; redraw(); },
  check,
  set(el){ const k = el.dataset.k; cur.ui[k] = el.type === "checkbox" ? el.checked : el.value; },
  put(k, v){ cur.ui[k] = v; redraw(); },
  search(el){ cur.ui.q = el.value; const r = document.getElementById("ts-results"); if(r) r.innerHTML = codeList(el.value); },
  filter(el){ cur.ui.ff = el.value; const t = tidy(el.value); document.querySelectorAll("#ts-forms .ts-form").forEach((x) => { x.style.display = !t || x.dataset.s.includes(t) ? "" : "none"; }); },
  pick(p, f, on){ const s = new Set(cur.ui.pk[p]); if(on) s.add(f); else s.delete(f); cur.ui.pk[p] = [...s]; },
  ledger(){
    const u = cur.ui, date = ymd(u.ldate), amt = money(u.lamt);
    if(!date || !u.ltype || !(amt > 0)) { window.toast("Enter the date (MM/DD/YYYY), the type and an amount."); return; }
    u.ledger = u.ledger.concat([{ date, type: u.ltype, desc: String(u.ldesc || "").slice(0, 80), amt: Math.round(amt * 100) / 100 }]).sort((a, b) => a.date.localeCompare(b.date));
    u.ldate = u.ldesc = u.lamt = ""; u.ltype = ""; redraw();
  },
  unledger(i){ cur.ui.ledger = cur.ui.ledger.filter((_, j) => j !== i); redraw(); },
  month(d){ cur.ui.m = Math.max(0, Math.min(MONTHS.length - 1, cur.ui.m + d)); redraw(); },
  day(iso){ const u = cur.ui; u.dates = Object.assign({}, u.dates, { [u.act]: iso }); if(u.act < DL.length - 1 && !u.dates[u.act + 1]) u.act++; redraw(); },
  order(j){ const o = cur.ui.ord; cur.ui.ord = o.includes(j) ? o.filter((x) => x !== j) : o.concat([j]); redraw(); },
  unorder(){ cur.ui.ord = []; redraw(); },
  event(){
    const u = cur.ui, date = ymd(u.ev_date);
    if(!date || !u.ev_time || !u.ev_type) { window.toast("Enter the date (MM/DD/YYYY), the time and the type."); return; }
    const att = [["a_w", "Atty. Whitmore"], ["a_l", "Lauren Pierce"], ["a_m", "Marcus Lee"]].filter((a) => u[a[0]]).map((a) => a[1]);
    const rem = [["r_1w", "1 week before"], ["r_1d", "1 day before"], ["r_1h", "1 hour before"]].filter((a) => u[a[0]]).map((a) => a[1]);
    u.events = u.events.concat([{ date, time: u.ev_time, type: u.ev_type, title: String(u.ev_title || "").slice(0, 80), loc: String(u.ev_loc || "").slice(0, 80), matter: u.ev_matter, att, rem }]).sort((a, b) => a.date.localeCompare(b.date));
    ["ev_title", "ev_date", "ev_time", "ev_type", "ev_loc", "a_w", "a_l", "a_m", "r_1w", "r_1d", "r_1h"].forEach((k) => { u[k] = ""; }); redraw();
  },
  unevent(i){ cur.ui.events = cur.ui.events.filter((_, j) => j !== i); redraw(); },
  rcp(){
    const u = cur.ui, name = String(u.rn || "").trim(), email = String(u.re || "").trim();
    if(!name || !/^\S+@\S+\.\S+$/.test(email) || !u.rr) { window.toast("Enter the name, a valid email and the role."); return; }
    u.rcp = u.rcp.concat([{ name: name.slice(0, 60), email: email.slice(0, 80), role: u.rr }]); u.rn = u.re = u.rr = ""; redraw();
  },
  unrcp(i){ cur.ui.rcp = cur.ui.rcp.filter((_, j) => j !== i); redraw(); },
  sdoc(f, on){ const s = new Set(cur.ui.sd); if(on) s.add(f); else s.delete(f); cur.ui.sd = [...s]; },
  grade: () => cur && grade(),
  // 🤖 AI Coach (js/fl-ai.js): the run as the course scored it, for Claude to explain
  coach(){
    if(!cur || !cur.result || !window.FLAI) return;
    const sim = SIMS[cur.id];
    FLAI.open("tool-" + cur.id, { kind: "tool", title: sim.title, intro: sim.intro, brief: sim.brief, score: cur.result.score,
      tasks: sim.tasks.map((t, i) => ({ t: t.t, pts: t.pts, got: cur.result.per[i].got, no: cur.result.per[i].got < t.pts ? t.no : "" })), work: cur.ui });
  }
};
/* 📁 Your Case and 🎯 Why in the task column: every open or close fits the screen again. After a check the task list holds
   the feedback, so the two open over it, one at a time (css/lsh-nexus.css), and the column still fits one screen. */
document.addEventListener("toggle", (e) => {
  const d = e.target;
  if(!d || d.tagName !== "DETAILS" || !d.closest(".tl-todo")) return;
  if(d.open && d.closest(".tl[data-res]")) d.closest(".tl-todo").querySelectorAll("details[open]").forEach((x) => { if(x !== d) x.open = false; });
  if(typeof window.fitScreen === "function") window.fitScreen();
}, true);
})();
