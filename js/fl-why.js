/* 🎯 WHY THIS ACTIVITY: the rationale card on every practical activity (as in the Case Management course: js/cm-activity-why.js)
   Every Practice Lab activity (each day's lab, keyed "<sim>#<activity index>") and every simulator in the tools modules
   (keyed "tool-<sim>") has three short lines here:
     why     why the firm does this work at all: what it protects, for the client or the case
     risk    what goes wrong in a real file when it is skipped or done loosely
     builds  the skill the trainee takes from it
   Where it shows: the Practice Lab (js/cs-practice.js), under the case file, before Your Move, open on the activity's
   first step and folded after; a simulator (js/fl-tools.js), in Your Case's column before What to do, folded to its
   🎯 title (a click opens it), so the column still fits one screen beside the app. .github/scripts/why.cjs fails when an activity has no entry. Presentation only: no key or score. */
(function(){
"use strict";
const E = (t) => window.esc(t == null ? "" : String(t));

const WHY = {
  // ---------- Day 1 · Practice Lab: The Castellanos File ----------
  "fl1-sim#0": {
    why: "The firm can't act for Ana until conflicts are cleared and the engagement is signed. Done in order, intake protects her and the firm's license.",
    risk: "A missed name in the conflict check can force the firm off the case mid-divorce, after Ana has shared everything.",
    builds: "Running a fixed intake sequence, and escalating fee and conflict questions instead of answering them."},
  "fl1-sim#1": {
    why: "The petition, the forms and every letter use the correct terms. A clean summary lets the attorney decide fast.",
    risk: "Wrong roles or fault-based grounds in a no-fault state put errors into a court filing, and retirement assets missed early go unprotected.",
    builds: "Classifying parties, grounds and assets accurately, and flagging what needs the attorney."},
  "fl1-sim#2": {
    why: "Temporary orders must be in place before the Emergency Protective Order runs out, so filing and service follow a strict order.",
    risk: "A missing form or late service leaves Ana and the children with no custody or support orders when the EPO ends.",
    builds: "Sequencing filing and service, and assembling a complete initial package."},
  "fl1-sim#3": {
    why: "Protective orders expire on fixed dates, and custody requests are argued by type. Tracking both keeps the attorney ahead of each deadline.",
    risk: "A lapsed order leaves the client unprotected, and a promise about outcomes can mislead her and expose the firm.",
    builds: "Tracking order deadlines, sorting legal and physical custody issues, and never predicting results."},
  "fl1-sim#4": {
    why: "Client money in trust is the firm's most regulated duty. An accurate ledger and timely replenishment keep the account compliant and the client informed.",
    risk: "A wrong balance or a missed replenishment can mean paying fees from money that isn't earned: a State Bar violation.",
    builds: "Running a trust balance to the cent and applying the engagement terms exactly."},
  // ---------- Day 2 · Practice Lab: The Delgado File ----------
  "fl2-sim#0": {
    why: "Knowing which source of law governs each issue tells the attorney where to look. A sensitive disclosure handled properly protects the client.",
    risk: "A safety disclosure that isn't flagged at once can leave a client in danger and the attorney unaware.",
    builds: "Sorting issues by source of law, and escalating safety information the same day."},
  "fl2-sim#1": {
    why: "Under the UCCJEA, the child's home state decides where custody is heard. The dates must be exact before the attorney picks a court.",
    risk: "A miscounted six months, or a short visit treated as a move, can send the case to the wrong state, or let Brandon file first in Utah.",
    builds: "Building an accurate jurisdiction timeline, and presenting facts without making the legal call."},
  "fl2-sim#2": {
    why: "Clients ask about support constantly. Correct agency names and enforcement tools help them, and the attorney answers the amount.",
    risk: "Quoting a support figure is unauthorized legal advice, and a wrong agency sends the client to the wrong office.",
    builds: "Answering factual questions precisely, and routing legal ones to the attorney."},
  "fl2-sim#3": {
    why: "Nothing is filed until the attorney approves it, and service must follow California's rules even when the other parent lives out of state.",
    risk: "Improper service, like emailing papers or the client serving them herself, makes every later order open to attack.",
    builds: "Preparing a filing package for review, and planning valid service and its deadlines."},
  "fl2-sim#4": {
    why: "Income discrepancies decide child support. Finding them in document review and supporting discovery and the hearing builds the attorney's case.",
    risk: "An income gap left unflagged means support is set on Brandon's understated figure.",
    builds: "Catching discrepancies across documents, and preparing for a hearing in the right order."},
  // ---------- Day 3 · Practice Lab: The Harmon File ----------
  "fl3-sim#0": {
    why: "A clear status note tells the attorney what kind of case it is, where it stands and when the marriage can end, before she calls the client.",
    risk: "Getting the six-month waiting period wrong sets false expectations, and handling a legal request yourself is unauthorized practice.",
    builds: "Classifying a case, computing its key date, and knowing what you may handle."},
  "fl3-sim#1": {
    why: "Guideline support runs on exact inputs. A checked worksheet lets the attorney run the figure with confidence.",
    risk: "A wrong income or a bonus mishandled changes the support figure, and the client lives with that order.",
    builds: "Identifying the factors that move support, and spotting a self-help modification."},
  "fl3-sim#2": {
    why: "Spousal support depends on statutory factors and the length of the marriage. Facts sorted by factor make the attorney's argument.",
    risk: "Mixing temporary and long-term support, or missing the cohabitation issue, weakens Marisol's request.",
    builds: "Organizing facts under legal factors, and flagging threats to the attorney."},
  "fl3-sim#3": {
    why: "Every debt must be classified before property can be divided. The schedule shapes the settlement proposal.",
    risk: "A misclassified student loan or a missed bankruptcy threat can leave Marisol paying debts that aren't hers.",
    builds: "Classifying debts under the community property rules, and flagging special rules."},
  "fl3-sim#4": {
    why: "An EPO lasts only days. Calendaring it the same day, and preparing the longer order, keeps the client protected.",
    risk: "An expiry date counted wrong can leave a gap in protection, the most dangerous time for a victim.",
    builds: "Computing protective-order deadlines, and outlining enforcement steps."},
  // ---------- Day 4 · Practice Lab: The Navarro File ----------
  "fl4-sim#0": {
    why: "Domestic violence intake is urgent: the forms of abuse and the EPO's end date decide what must be filed, and when.",
    risk: "Missing the EPO deadline or a form of abuse can leave Daniela without protection, or a request that leaves out key facts.",
    builds: "Screening for every form of abuse, and computing a protective-order timeline under pressure."},
  "fl4-sim#1": {
    why: "The DVRO request must be filed before the EPO expires, with every remedy the attorney wants and the evidence behind it.",
    risk: "A missing remedy or exhibit can mean an order that doesn't protect the children or the home.",
    builds: "Assembling a complete filing in order, and answering a client's 'Will I win?' properly."},
  "fl4-sim#2": {
    why: "Third parties contact the firm about clients' children. Sorting the law and the facts protects Daniela's parental rights.",
    risk: "A legal opinion sent to a non-client can waive positions and create a duty the firm never accepted.",
    builds: "Preparing an issues note, and never advising a non-client."},
  "fl4-sim#3": {
    why: "California doesn't recognize common-law marriage. The facts on title and taxes decide how the claim to the house is handled.",
    risk: "Answering opposing counsel's letter yourself, or misreading the relationship's legal status, can weaken Daniela's position on her home.",
    builds: "Separating legal status from property questions, and preparing background points for the attorney."},
  "fl4-sim#4": {
    why: "Truancy and child welfare matters run on their own process. Knowing it helps the attorney protect the children's and the family's rights.",
    risk: "Treating a DCFS contact as routine can leave the family unprepared for an investigation.",
    builds: "Classifying juvenile matters, and laying out the child welfare steps."},
  // ---------- Day 5 · Practice Lab: The Pham File ----------
  "fl5-sim#0": {
    why: "Ethics problems are easiest to fix at intake: conflicts flagged, confidences kept, and every statement documented.",
    risk: "Telling a client's friend how the case is going breaches confidentiality, and a missed prior consultation can disqualify the firm.",
    builds: "Spotting ethics issues, keeping confidences, and escalating to the attorney."},
  "fl5-sim#1": {
    why: "Opening papers must be California's forms and rules, and the response deadline must be right from day one.",
    risk: "Another state's forms, or a deadline that falls on a holiday, can lead to a rejected filing or a premature default.",
    builds: "Checking documents against California rules, and calendaring with court-day roll-forward."},
  "fl5-sim#2": {
    why: "The preliminary disclosure has a hard deadline and a required set of forms. The case can't proceed to judgment without it.",
    risk: "A late or incomplete disclosure invites sanctions and can set aside a judgment later.",
    builds: "Assembling a disclosure package in order, and using only court-approved support software."},
  "fl5-sim#3": {
    why: "Custody mediation shapes the outcome. Organized safety facts let the attorney decide whether to seek protection.",
    risk: "Advising Sofia on a restraining order is the attorney's call, and missing the mediation date can cost her a say.",
    builds: "Preparing a client for mediation, and organizing safety facts for the attorney."},
  "fl5-sim#4": {
    why: "Default rules, opposing counsel's requests and substitutions all change the calendar. Each has to be understood and tracked.",
    risk: "Granting an extension yourself, or missing a substitution, can derail the case or the attorney's strategy.",
    builds: "Explaining each court document's effect, and keeping the calendar current."},
  // ---------- Day 1 · 🧰 Know Your Tools ----------
  "tool-clientfile": {
    why: "The client file is the firm's single record of a matter: parties, dates and the trust money held for the client.",
    risk: "A wrong date of marriage or a ledger that doesn't balance flows into every form and every trust report.",
    builds: "Opening a matter accurately, and keeping a running trust balance."},
  "tool-famcode": {
    why: "Slides, letters and forms cite the Family Code. Finding the right section quickly lets the attorney check it.",
    risk: "Citing the wrong section puts an error in front of the attorney, the client or the court.",
    builds: "Searching the code, and matching each question to its governing section."},
  "tool-forms": {
    why: "Family law runs on Judicial Council forms. The right packet, current revision and a correct caption decide whether a filing is accepted.",
    risk: "A missing form or an outdated revision gets the filing rejected, and deadlines keep running.",
    builds: "Building form packets, and filling a caption from the case file."},
  "tool-deadlines": {
    why: "Every deadline is counted by rule, and weekends and court holidays move it. The calendar is the firm's safety net.",
    risk: "One miscounted deadline can mean a default, a lost hearing or a malpractice claim.",
    builds: "Counting calendar and court days, with holiday roll-forward."},
  "tool-support": {
    why: "Guideline support is only as good as its inputs. The legal assistant gathers them; the attorney runs the figure.",
    risk: "A wrong income, timeshare or filing status changes the support the client pays or receives for years.",
    builds: "Collecting support inputs exactly, and handing the calculation to the attorney."},
  "tool-lasc": {
    why: "The court's case access, courthouse details and e-filing steps are where a case is actually run.",
    risk: "The wrong department or courthouse, or a filing out of order, can mean a missed hearing or a rejected filing.",
    builds: "Looking up a case, and e-filing in the right order."},
  "tool-selfhelp": {
    why: "Court guides help clients understand the process. Sharing them is fine; advising them isn't.",
    risk: "Answering a legal question yourself is unauthorized practice of law.",
    builds: "Telling information from advice, and routing each message correctly."},
  // ---------- Day 1 · 💻 Legal VA App Simulators ----------
  "tool-inbox": {
    why: "Email is where court notices, opposing counsel and clients reach the firm. Filed to the right matter and acted on the same day, nothing is lost.",
    risk: "A court notice left in the inbox, or a phishing link clicked, can cost a hearing date or the firm's data.",
    builds: "Triage: filing, labeling and choosing the next step for every message."},
  "tool-calendar": {
    why: "The calendar is how the attorney and the client get to court. Each event needs the right type, attendees and reminders.",
    risk: "A deadline shared with the client, or opposing counsel invited to the firm's calendar, exposes the firm's work.",
    builds: "Calendaring a court notice completely, the same day it arrives."},
  "tool-efile": {
    why: "E-filing is the court's front door. The right case, document roles and service decide whether the filing is accepted.",
    risk: "Filing an unsigned declaration or the attorney's internal notes puts them in the public record.",
    builds: "Assembling an e-filing, and handling a rejection correctly."},
  "tool-esign": {
    why: "Declarations are signed under penalty of perjury. E-signature makes that fast, but only the declarant can sign.",
    risk: "Signing for a client, even with her permission, is forgery and can sink her credibility in court.",
    builds: "Setting up an envelope correctly, and refusing to sign for anyone."},
  "tool-time": {
    why: "Accurate time entries are how the firm is paid and how the client sees what was done.",
    risk: "Billing internal time, or rounding the wrong way, overcharges the client and draws a fee dispute.",
    builds: "Recording time in tenths to the right matter, and separating billable from non-billable."},
  "tool-serve": {
    why: "A case can't move until the other party is properly served, and proof of service starts the response clock.",
    risk: "Service by a party, or the wrong papers, makes service invalid, and every later default can be undone.",
    builds: "Setting up valid service, and recording proof and the response date."},
  "tool-portal": {
    why: "The portal is the client's line to the firm. Answering what you can, and routing the rest, keeps her informed and the advice with the attorney.",
    risk: "Sharing case details with a relative breaches confidentiality, and a safety message left waiting can put a client in danger.",
    builds: "Routing client messages: information, advice, confidentiality and safety."},
  "tool-vault": {
    why: "A well-kept document system lets anyone on the team find the right file in seconds.",
    risk: "Misfiled or misnamed documents get lost, and an unredacted Social Security number filed with the court is a privacy breach.",
    builds: "Filing and naming to a standard, and redacting before anything is shared."}
};

/* the card: open, or folded to its title (a click opens it) */
function card(key, open){
  const w = WHY[key]; if(!w) return "";
  // opened or folded, the page fits itself to the screen again (index.html fitScreen), so What to do stays in view
  return `<details class="fl-why"${open ? " open" : ""} ontoggle="if(typeof fitScreen==='function')fitScreen()"><summary><span aria-hidden="true">🎯</span> Why this activity</summary>
    <dl><dt>Why it matters</dt><dd>${E(w.why)}</dd><dt>If it's skipped</dt><dd>${E(w.risk)}</dd><dt>What it builds</dt><dd>${E(w.builds)}</dd></dl></details>`;
}
window.FLWhy = { WHY, card, has: (key) => !!WHY[key] };
})();
