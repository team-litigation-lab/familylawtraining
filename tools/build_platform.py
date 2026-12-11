#!/usr/bin/env python3
"""Build the course for the LSH platform engine from content/dayN.json.

content/dayN.json is the one place each day is written (slides, sections, objectives, legal updates,
Practice Lab, Knowledge Check). This script writes what the site loads:

  decks/fl-dayN/NN.webp, text.json, notes.json, deck.json   the lesson deck (1280x720, from assets/slides/dayN,
                                                            which already carry the legal-review corrections)
  handouts/fl-dayN.pdf                                      the full deck as a PDF handout
  js/cs-course.js                                           days, objectives, topics and modules (LN_COURSE)
  js/fl-practice.js                                         each day's Practice Lab and Knowledge Check (CS_PRACTICE)

then runs decks/build_decks.py (js/cs-decks.js).

Usage: python3 tools/build_platform.py [--no-images]
"""
import json, pathlib, re, subprocess, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
NO_IMAGES = "--no-images" in sys.argv

COURSE = {
    "title": "Family Law Training",
    "track": "Family Law Track",
    "headline": "Family Law Professional Training Workshop",
    "role": "Family Law Legal Assistant",
    "strapline": "Five days for family law legal assistants: the lesson deck, a Practice Lab on a live client file, and a Knowledge Check that opens the next day.",
}
# The Day card's short theme and icon, per day.
THEME = {
    1: ("Foundations, Terms, Process & Retainers", "⚖️"),
    2: ("Sources of Law & Handling Cases", "📚"),
    3: ("Divorce, Support & Court Proceedings", "👨‍👩‍👧"),
    4: ("Protective Orders, Grandparents, Surrogacy & Juvenile", "🛡️"),
    5: ("Ethics, Roles & Common Documents", "🗂️"),
}


def deck_title(n):
    return f"Family Law Training · Day {n}"


def load_days():
    days = []
    for f in sorted((ROOT / "content").glob("day*.json"), key=lambda p: int(p.stem[3:])):
        days.append(json.loads(f.read_text(encoding="utf-8")))
    return days


def notes_for(d, s, sec):
    """The presenter's speaker note for a slide: what to say, from the slide's own text."""
    text = s["text"].strip()
    if s["n"] == 1:
        return f"Welcome to Day {d['day']} of the Family Law training: {d['title']}. {d['subtitle']}"
    lead = f"{sec}: " if sec and sec.lower() not in s["title"].lower() else ""
    return f"{lead}{text}"


def lesson_slides(d):
    """The deck the trainee steps through: the closing "Thank You" slide is left out (the day goes on to its Practice Lab and
    Knowledge Check, so the day isn't finished there). It stays in the full-deck PDF handout."""
    sl = d["slides"]
    return sl[:-1] if sl and re.match(r"\s*thank you\b", sl[-1]["title"], re.I) else sl


def write_deck(d):
    n = d["day"]
    deck = f"fl-day{n}"
    out = ROOT / "decks" / deck
    out.mkdir(parents=True, exist_ok=True)
    slides = lesson_slides(d)
    last = slides[-1]["n"]
    for x in d["slides"][len(slides):]:   # a left-out slide's image goes too
        (out / f"{x['n']:02d}.webp").unlink(missing_ok=True)
    if not NO_IMAGES:
        for old in out.glob("*.webp"):
            old.unlink()
        for s in slides:
            im = Image.open(ROOT / f"assets/slides/day{n}/{s['n']}.webp").convert("RGB").resize((1280, 720), Image.LANCZOS)
            im.save(out / f"{s['n']:02d}.webp", "WEBP", quality=86, method=6)
    sec_of = lambda k: next((x["title"] for x in d["sections"] if x["start"] <= k <= x["end"]), "")
    texts = [f"{s['title']}\n{s['text']}" for s in slides]
    notes = [notes_for(d, s, sec_of(s["n"])) for s in slides]
    spec = {
        "title": deck_title(n),
        "sections": [[x["start"], min(x["end"], last), x["title"]] for x in d["sections"] if x["start"] <= last],
        "sources": [{"src": deck, "n": s["n"]} for s in slides],
        "titles": [s["title"] for s in slides],
        "handouts": {deck: f"/handouts/{deck}.pdf"},
        "updates": slide_updates(d),
    }
    for k, u in spec["updates"].items():   # the presenter sees the change in the speaker's notes too
        notes[int(k) - 1] += f" [Updated {REVIEWED}: {u['title']}. {u['text']}]"
    (out / "text.json").write_text(json.dumps(texts, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "notes.json").write_text(json.dumps(notes, ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "deck.json").write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
    if not NO_IMAGES:
        pages = [Image.open(ROOT / f"assets/slides/day{n}/{s['n']}.webp").convert("RGB").resize((1280, 720), Image.LANCZOS) for s in d["slides"]]
        (ROOT / "handouts").mkdir(exist_ok=True)
        pages[0].save(ROOT / f"handouts/{deck}.pdf", "PDF", save_all=True, append_images=pages[1:], resolution=96, quality=72)
    return deck


# ---------- practice: the Practice Lab and the Knowledge Check, as CS_PRACTICE sims ----------
LETTERS = "ABCDEFGH"


def choice_step(q, options, answer, explanation, who=None, line=None):
    step = {"t": "choice", "q": q, "options": []}
    for i, o in enumerate(options):
        if i == answer:
            step["options"].append({"a": o, "ok": True, "fb": "Right. " + explanation})
        else:
            step["options"].append({"a": o, "fb": "Not quite. " + explanation})
    return step


def multi_step(t):
    """A select-all task, as one choice between sets of the options: the right set and three near misses."""
    opts, right = t["options"], sorted(t["answer"])
    allidx = list(range(len(opts)))
    wrong_out = [i for i in allidx if i not in right]
    cands = []
    for drop in right:                      # the right set missing one
        s = [i for i in right if i != drop]
        if s: cands.append(s)
    for add in wrong_out:                   # the right set plus a wrong one
        cands.append(sorted(right + [add]))
    if wrong_out and len(right) > 1:        # swap one
        cands.append(sorted([i for i in right if i != right[0]] + [wrong_out[0]]))
    if len(allidx) != len(right):
        cands.append(allidx)
    seen, picks = set(), []
    for c in cands:
        k = tuple(c)
        if k != tuple(right) and k not in seen:
            seen.add(k); picks.append(c)
    picks = picks[:3]
    sets = picks + [right]
    # a fixed, varied position for the right set
    pos = (sum(right) + len(opts)) % len(sets)
    sets.remove(right); sets.insert(pos, right)
    label = lambda s: " + ".join(opts[i] for i in s)
    return choice_step(t["prompt"] + " (Choose the option that lists all of them.)", [label(s) for s in sets], pos, t["explanation"])


def task_step(t):
    if t["type"] == "order":
        return {"t": "order", "q": t["prompt"], "items": t["items"]}
    if t["type"] == "multi":
        return multi_step(t)
    return choice_step(t["prompt"], t["options"], t["answer"], t["explanation"])


def exhibit_lines(ex):
    out = []
    for e in ex:
        out.append(f"📎 {e['label']}")
        out += [ln for ln in e["content"].splitlines() if ln.strip()]
    return out


def practice_for(d):
    n, lab = d["day"], d["practiceLab"]
    cf = lab["caseFile"]
    sim = {
        "title": lab["title"],
        "intro": f"{cf['summary']} Your role: {lab['role']}. Atty. Elena Whitmore supervises the file and makes every legal call.",
        "scenarios": [],
    }
    for a in lab["activities"]:
        sim["scenarios"].append({
            "title": a["title"],
            "brief": [a["brief"]] + exhibit_lines(a.get("exhibits", [])),
            "steps": [task_step(t) for t in a["tasks"]],
        })
    check = {
        "title": f"Day {n} Knowledge Check",
        "intro": f"Twenty questions on Day {n}: {d['title']}. Each answer gets feedback before the next question. Pass mark: 80.",
        "scenarios": [{
            "title": f"Day {n} · {d['title']}",
            "brief": ["Answer each question as you would on a live family law file at Whitmore Family Law Group."],
            "steps": [choice_step(q["q"], q["options"], q["answer"], q["explanation"]) for q in d["knowledgeCheck"]],
        }],
    }
    return {f"fl{n}-sim": sim, f"fl{n}-check": check}


REVIEWED = "December 3, 2026"
KIND = {"Outdated": "Rule updated", "Slide error": "Error corrected", "Clarification": "Context added"}


def slide_updates(d):
    """Each revised slide's legal update, shown on the slide itself in the deck (Updated badge)."""
    out = {}
    for u in d.get("updates", []):
        for n in u["slides"]:
            out.setdefault(str(n), {"kind": KIND.get(u["kind"], u["kind"]), "title": u["title"], "text": u["text"], "reviewed": REVIEWED,
                                    "sources": [{"t": x["label"], "u": x["url"]} for x in u.get("sources", []) if str(x.get("url", "")).startswith("https://")]})
    return out


def updates_guide(d):
    secs = [{"h": "Reviewed against current law",
             "p": "These slides were checked against the law as of December 2026 and corrected in the original deck design (only the wording changed). The deck you study already shows the corrected slides. Re-check the sources before each new cohort."}]
    kind = {"Outdated": "Rule updated", "Slide error": "Error corrected", "Clarification": "Context added"}
    for u in d.get("updates", []):
        sl = ", ".join(str(x) for x in u["slides"])
        g = {"h": f"{kind.get(u['kind'], u['kind'])} · {u['title']}", "p": f"Slide{'s' if len(u['slides']) > 1 else ''} {sl}. {u['text']}"}
        links = [{"t": x["label"], "u": x["url"]} for x in u.get("sources", []) if str(x.get("url", "")).startswith("https://")]
        if links: g["links"] = links
        secs.append(g)
    return secs


def objective(o):
    """ "You will be able to explain X." -> "Explain X" (the page already says "you'll be able to")."""
    o = re.sub(r"^(you will be able to|be able to)\s+", "", o.strip(), flags=re.I).rstrip(".")
    return o[:1].upper() + o[1:]


# 🧰 Know Your Tools: the dashboard bar (as in CM) opens this module, the first step of Day 1.
TOOLS = [
    {"icon": "🗂", "sim": "clientfile", "name": "The Client File (case management)",
     "what": "The firm's file of record for each matter: parties, opposing counsel, the court case number, the calendar, documents, notes and the trust ledger.",
     "how": "Every day. Each Practice Lab hands you a Whitmore Family Law Group client file to work from."},
    {"icon": "📘", "sim": "famcode", "name": "California Family Code",
     "what": "The statutes behind every family law case: marriage, dissolution, custody, support, property and domestic violence.",
     "how": "Days 1 to 5. Look up the section a slide cites; Atty. Whitmore applies it to the client.",
     "link": "https://leginfo.legislature.ca.gov/faces/codesTOCSelected.xhtml?tocCode=FAM"},
    {"icon": "📄", "sim": "forms", "name": "Judicial Council Forms",
     "what": "The mandatory and optional court forms: FL-100 Petition, FL-110 Summons, FL-140 and FL-150 disclosures, FL-300 Request for Order and more.",
     "how": "Days 2 to 5. Always download the current revision; the date is in the form's footer.",
     "link": "https://courts.ca.gov/forms-rules/court-forms"},
    {"icon": "⚖", "sim": "deadlines", "name": "California Rules of Court",
     "what": "The statewide court rules, including Title 5 (family and juvenile) on filing, service and hearings.",
     "how": "Whenever you calendar a deadline or prepare a filing.",
     "link": "https://courts.ca.gov/forms-rules/rules-court"},
    {"icon": "🧮", "sim": "support", "name": "Child Support Guideline Calculator",
     "what": "The state's official calculator for guideline child support, from each parent's income and timeshare.",
     "how": "Days 3 and 4. You gather the numbers; the attorney runs and reviews the figure.",
     "link": "https://childsupport.ca.gov/guideline-calculator/"},
    {"icon": "🏛", "sim": "lasc", "name": "Los Angeles Superior Court",
     "what": "The local court's family law pages, local rules, case access and e-filing.",
     "how": "Every filing and hearing date at the Stanley Mosk and district courthouses.",
     "link": "https://www.lacourt.ca.gov/"},
    {"icon": "🧭", "sim": "selfhelp", "name": "California Courts Self-Help",
     "what": "Plain-English guides to each family law process, useful for explaining steps (never advice) to clients.",
     "how": "When a client asks what happens next: share the guide, and send legal questions to Atty. Whitmore.",
     "link": "https://selfhelp.courts.ca.gov/"},
]


# The legal VA's everyday apps, each one an LSH simulator (js/fl-tools.js) worked on the Pierce matter. The apps are
# LSH's own training replicas: none of them is a real product.
APPS = [
    {"sim": "inbox", "icon": "📧", "name": "LSH InboxDesk™ (email)",
     "what": "The firm's email: court notices, opposing counsel, the client, billing and the occasional phishing email.",
     "how": "All day. Triage every email to its matter, label it, and take the right next step."},
    {"sim": "calendar", "icon": "📅", "name": "LSH CourtCal™ (calendar)",
     "what": "The firm calendar: hearings, deadlines and appointments, with attendees and reminders.",
     "how": "Whenever a notice arrives. Calendar it the same day, to the matter, with reminders."},
    {"sim": "efile", "icon": "📤", "name": "LSH eFile Gateway™ (e-filing)",
     "what": "The e-filing service provider (EFSP) that files the firm's papers with the court.",
     "how": "When Atty. Whitmore signs off. File the right documents, in the right order, and handle a rejection."},
    {"sim": "esign", "icon": "✍️", "name": "LSH SignDesk™ (e-signature)",
     "what": "The e-signature app: the client signs declarations from home, and the attorney gets a copy.",
     "how": "For every client declaration. The right signer, the right fields, and never a signature for the client."},
    {"sim": "time", "icon": "⏱", "name": "LSH TimeKeeper™ (time & billing)",
     "what": "Time entries in tenths of an hour, to the right matter, billable or not.",
     "how": "Every day, as you go. Six-minute increments, rounded up."},
    {"sim": "serve", "icon": "📨", "name": "LSH ServeTrack™ (service of process)",
     "what": "Service requests to the process server, and the proof of service when it comes back.",
     "how": "When a petition or order must be served. The right papers, the right person, then file the proof."},
    {"sim": "portal", "icon": "💬", "name": "LSH ClientPortal™ (secure messages)",
     "what": "Secure messages with clients: documents in, questions out, and who you may talk to.",
     "how": "Daily. Answer what you can, send legal questions to the attorney, and protect confidentiality."},
    {"sim": "vault", "icon": "🗄", "name": "LSH DocVault™ (document management)",
     "what": "The matter's documents: the right folder, the firm's naming convention, and redaction.",
     "how": "Every document that arrives. File it, name it, and redact before anything is shared."},
]


def course_day(d, deck):
    n = d["day"]
    theme, icon = THEME.get(n, (d["title"], "📘"))
    mods = [{"id": "d1-tools", "kind": "tools", "title": "Know Your Tools", "label": "Know Your Tools",
             "note": "Every tool the family law legal assistant uses. Open each one now, and keep them to hand every day.",
             "focus": "The family law legal assistant's toolkit", "tab": "🧰 Tools",
             "objective": "Know the seven tools you use every day, what each is for and when you reach for it. Then work each one on the Pierce matter in its simulator, scoring 80 or more on each.",
             "items": TOOLS},
            {"id": "d1-apps", "kind": "tools", "title": "Legal VA App Simulators", "label": "VA App Simulators",
             "note": "The apps a legal VA works in all day, as LSH training replicas, on the Pierce matter.",
             "focus": "The legal VA's everyday apps", "tab": "💻 VA Apps",
             "objective": "Work the eight apps a family law legal VA lives in: email, calendar, e-filing, e-signature, time, service, the client portal and the document vault. Each on the Pierce matter, scoring 80 or more on each.",
             "items": APPS}] if n == 1 else []
    mods += [
        {"id": f"d{n}-deck", "kind": "slides", "deck": deck, "title": deck_title(n), "slides": len(lesson_slides(d))},
    ]
    mods += [
        {"id": f"d{n}-sim", "kind": "practice", "sim": f"fl{n}-sim", "title": d["practiceLab"]["title"], "label": "Practice Lab",
         "note": f"Five activities on one client file at Whitmore Family Law Group, about 10 minutes each, scored out of 100."},
        {"id": f"d{n}-check", "kind": "practice", "sim": f"fl{n}-check", "title": "Knowledge Check", "label": "Knowledge Check",
         "note": "Twenty questions on today's lesson, scored out of 100, with feedback on every answer."},
        {"id": f"d{n}-handouts", "kind": "files", "title": "Handouts", "label": "Handouts",
         "note": "The full deck, to keep and read after the session.",
         "items": [{"title": deck_title(n), "link": f"/handouts/{deck}.pdf"}]},
    ]
    return {
        "day": n, "title": d["title"], "theme": theme, "icon": icon,
        "objectives": [objective(o) for o in d["learningOutcomes"]],
        "topics": [{"h": x["title"]} for x in d["sections"] if x["title"].strip().lower() not in ("overview", "wrap-up", "wrap up")],
        "modules": mods,
    }


HEAD = """/* ============================================================
   \U0001f4da The Family Law course, in the CM course's format:
   the dashboard's Day cards → a day's Objectives page (what the trainee
   will be able to do, and the day's outline) → the day's steps, one at a
   time: the Training Agenda, then each module, then Day complete.

   GENERATED by tools/build_platform.py from content/dayN.json. Edit the
   content there and rebuild; don't edit this file by hand.

   day        — the day's number. Progress is saved against it (the trainee
                record's dayProgress[<day>], which the Portal reads), so never
                renumber a day.
   modules    — kind "slides" (the lesson deck, js/cs-decks.js), "guide"
                (the day's Legal Updates), "practice" (the Practice Lab and the
                Knowledge Check, js/fl-practice.js) and "files" (handouts).
   ============================================================ */
"""


def main():
    days = load_days()
    if not days:
        sys.exit("no content/day*.json")
    course = dict(COURSE, days=[])
    practice = {}
    for d in days:
        deck = write_deck(d)
        course["days"].append(course_day(d, deck))
        practice.update(practice_for(d))
        print(f"day {d['day']}: {len(d['slides'])} slides, {len(d['practiceLab']['activities'])} activities, {len(d['knowledgeCheck'])} questions, {len(d.get('updates', []))} updates")
    tail = (ROOT / "tools/cs-course-tail.js").read_text(encoding="utf-8")
    (ROOT / "js/cs-course.js").write_text(HEAD + "window.LN_COURSE = " + json.dumps(course, ensure_ascii=False, indent=1) + ";\n\n" + tail, encoding="utf-8")
    (ROOT / "js/fl-practice.js").write_text(
        "/* GENERATED by tools/build_platform.py from content/dayN.json (practiceLab, knowledgeCheck). Do not edit by hand.\n"
        "   fl<N>-sim: Day N Practice Lab (five activities on one client file); fl<N>-check: Day N Knowledge Check (20 questions).\n"
        "   All clients, firms and cases are fictional. */\n"
        "Object.assign(window.CS_PRACTICE, " + json.dumps(practice, ensure_ascii=False, indent=1) + ");\n", encoding="utf-8")
    subprocess.run([sys.executable, str(ROOT / "decks/build_decks.py")], check=True)


if __name__ == "__main__":
    main()
