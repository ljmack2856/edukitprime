/* Edullumia lesson plans, version 1.
   Loaded after js/scheme-builder.js and uses that file's globals (st, compute, lessonList, CONTENT, store, user ...).
   A lesson plan is made from one lesson of the scheme, so the two always agree.
   Kiswahili wording in LP_SW and in the default sentences below is my own and should be checked by a Kiswahili teacher. */
(function () {
  "use strict";

  const LP_PRICE = 30; // KSh. Must match what the payment Worker charges for a ".lp" scheme id (changed together with the Worker).
  const MAX_CHARS = 4000;
  const EDIT_FIELDS = ["where", "how", "intro", "steps", "conclusion", "extended", "resources", "notes"];

  const LP_EN = {
    title: "LESSON PLAN", school: "School and teacher", cls: "Class and learning area", when: "Date and time", wk: "Week and lesson",
    strand: "Strand", sub: "Sub-strand", slo: "Specific Learning Outcomes", stem: "By the end of the lesson, the learner should be able to:",
    kiq: "Key inquiry question(s)", cc: "Core competencies", val: "Values", pci: "Pertinent and contemporary issues",
    res: "Learning resources", as: "Assessment methods", org: "Organisation of learning", intro: "Introduction", dev: "Lesson Development",
    step: "Step", concl: "Conclusion", ext: "Extended activity", link: "Link to other learning areas", eval: "Teacher self-evaluation",
    evalHint: "What went well? What will I change next time? Which learners need more support?", min: "minutes", len: "Lesson length",
    lesson: "Lesson", of: "of", week: "Week", time: "Time", roll: "Roll", book: "Textbook and page numbers",
  };
  const LP_SW = {
    title: "MPANGO WA SOMO", school: "Shule na mwalimu", cls: "Gredi na somo", when: "Tarehe na wakati", wk: "Wiki na kipindi",
    strand: "Mada", sub: "Mada ndogo", slo: "Matokeo maalum yanayotarajiwa", stem: "Kufikia mwisho wa kipindi, mwanafunzi aweze:",
    kiq: "Maswali dadisi", cc: "Umilisi wa kimsingi", val: "Maadili", pci: "Masuala mtambuko",
    res: "Nyenzo", as: "Tathmini", org: "Shughuli za ujifunzaji", intro: "Dibaji", dev: "Mpangilio wa kazi",
    step: "Hatua ya", concl: "Tamati", ext: "Kazi ya ziada", link: "Uhusiano na masomo mengine", eval: "Makumbusho",
    evalHint: "Nini kilienda vizuri? Nitabadilisha nini wakati ujao? Ni wanafunzi gani wanahitaji msaada zaidi?", min: "dakika", len: "Muda wa kipindi",
    lesson: "Kipindi", of: "kati ya", week: "Wiki", time: "Wakati", roll: "Idadi", book: "Kitabu na kurasa",
  };
  const isSwahili = () => /kiswahili/i.test(BMETA.subject);
  const T = () => (isSwahili() ? LP_SW : LP_EN);

  // ---------- small text helpers ----------
  const stripLabel = (s) => String(s || "").replace(/^\s*(?:[a-z]\)|\d+\.)\s*/i, "").trim();
  const stripEnd = (s) => String(s || "").replace(/[\s,;.]+$/, "");
  const lcFirst = (s) => (/^[A-Z][a-z]{2,}\b/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
  const ucFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const AFFECT = /^(value|appreciate|enjoy|show|take pleasure|develop|respect|cherish|treasure|desire|express interest|have a)/i;
  const listOf = (sup, key) => {
    const v = sup && sup[key];
    if (!v) return [];
    if (Array.isArray(v.items) && v.items.length) return v.items.map(clean).filter(Boolean);
    const parts = String(v.text || "").split(/[\u2022\u25CF]/).map(clean).filter(Boolean);
    return parts.length ? parts : clean(v.text) ? [clean(v.text)] : [];
  };
  const longDate = (iso) =>
    iso ? new Date(toUTC(iso)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "";
  const levelMinutes = () => { const g = gradeNo(BMETA.grade); return g <= 3 ? 30 : g <= 6 ? 35 : 40; };
  const minutes = () => {
    const m = [30, 35, 40].includes(+st.lpMinutes) ? +st.lpMinutes : levelMinutes();
    return [5, m - 10, 5, m];
  };

  // ---------- where and how the lesson takes place ----------
  const PLACES = ["Classroom", "Outdoors (school field)", "Library", "Computer laboratory", "Science laboratory", "School garden"];
  const WAYS = ["Individual work", "Pair work", "Group work", "Class discussion", "Demonstration", "Role play", "Practical activity"];
  const SW_WORD = {
    "Classroom": "Darasani", "Outdoors (school field)": "Nje (uwanjani)", "Library": "Maktabani", "Computer laboratory": "Maabara ya kompyuta",
    "Science laboratory": "Maabara ya sayansi", "School garden": "Bustani ya shule", "Individual work": "Kazi ya kibinafsi",
    "Pair work": "Kazi ya wawili wawili", "Group work": "Kazi ya vikundi", "Class discussion": "Majadiliano ya darasa",
    "Demonstration": "Maonyesho", "Role play": "Igizo", "Practical activity": "Kazi ya vitendo",
  };
  const word = (x) => (isSwahili() && SW_WORD[x]) || x;
  const schemeWhere = () => st.lpWhere || "Classroom";
  const schemeHow = () => (Array.isArray(st.lpHow) ? st.lpHow : ["Group work", "Pair work", "Individual work"]);
  const picker = (pre, where, how) => {
    const custom = !PLACES.includes(where);
    const extra = how.filter((x) => !WAYS.includes(x)).join(", ");
    return (
      '<div data-pick="' + pre + '"><label>Where the lesson takes place<select id="' + pre + 'where">' +
      PLACES.map((x) => '<option value="' + esc(x) + '"' + (x === where ? " selected" : "") + ">" + esc(x) + "</option>").join("") +
      '<option value="__o"' + (custom ? " selected" : "") + ">Other...</option></select></label>" +
      '<input type="text" id="' + pre + 'whereo" maxlength="80" aria-label="Other place" placeholder="Type the place" value="' + esc(custom ? where : "") + '"' + (custom ? "" : " hidden") + ">" +
      '<fieldset><legend>How learners work (tick all that apply)</legend>' +
      WAYS.map((x) => '<label style="display:inline-block;margin-right:12px"><input type="checkbox" data-way="' + esc(x) + '"' + (how.includes(x) ? " checked" : "") + "> " + esc(x) + "</label>").join("") +
      '<input type="text" id="' + pre + 'howo" maxlength="120" aria-label="Other way of working" placeholder="Other (type your own)" value="' + esc(extra) + '"></fieldset></div>'
    );
  };
  const readPick = (pre) => {
    const sel = $(pre + "where").value, other = $(pre + "howo").value.trim();
    const how = [...document.querySelectorAll('[data-pick="' + pre + '"] [data-way]')].filter((c) => c.checked).map((c) => c.dataset.way);
    if (other) how.push(other);
    return { where: sel === "__o" ? $(pre + "whereo").value.trim() : sel, how };
  };
  const parseSteps = (text) => {
    const out = [];
    String(text || "").split(/\r?\n/).forEach((raw) => {
      const line = raw.trim();
      if (!line) return;
      const sub = line.match(/^[-\u2013\u2022]\s+(.*)$/);
      if (sub && out.length) out[out.length - 1].subs.push(sub[1]);
      else out.push({ text: line, subs: [] });
    });
    return out;
  };
  const stepsText = (steps) => steps.map((s) => [s.text, ...s.subs.map((x) => "- " + x)].join("\n")).join("\n");

  // ---------- making one lesson plan from one scheme lesson ----------
  const slotsOf = (c) => {
    const out = [];
    c.cal.weeks.forEach((wk, wi) => { let no = 0; wk.days.forEach((d) => { for (let k = 0; k < d.n; k++) out.push({ week: wi + 1, date: d.date, no: ++no }); }); });
    return out;
  };
  // "Respect: The learner ..." becomes "Respect"
  const shortName = (x) => { const m = String(x).match(/^(.{3,60}?)\s*(?::|\.\s|\s[-\u2013]\s|$)/); return m ? m[1].replace(/[.\s]+$/, "") : String(x); };
  const names = (a) => [...new Set(a.map(shortName))];
  const dash = (a) => a.filter(Boolean).map((x) => "- " + x).join("\n");

  function buildSteps(p) {
    const sw = isSwahili(), can = p.outcomes.filter((x) => !AFFECT.test(x));
    const first = can[0], next = can[1] || can[0], topic = "\u201C" + p.subName + "\u201D";
    const kicd = p.exps.map((e) => ({ text: ucFirst(stripEnd(e.t)) + ".", subs: (e.sub || []).map(stripLabel) }));
    const one = (text) => ({ text, subs: [] });
    const open = sw
      ? one("Kusikiliza maelezo na kutazama mfano wa mwalimu kuhusu " + topic + ".")
      : one(first ? "Watch and listen as the teacher explains and demonstrates how to " + lcFirst(first) + "." : "Listen as the teacher introduces the main ideas in " + topic + ".");
    const extra = sw
      ? [one("Kufanya zoezi kuhusu " + topic + " kwa kutumia nyenzo za somo."), one("Kuwasilisha kazi yao na kupokea maoni kutoka kwa wenzao na mwalimu."), one("Kuuliza na kujibu maswali kuhusu " + topic + ".")]
      : [one(next ? "Practise how to " + lcFirst(next) + ", using the learning resources." : "Carry out a short task on " + topic + " using the learning resources."),
         one("Share their work and give each other feedback."),
         one("Ask and answer questions on " + topic + " as the teacher clarifies difficult points.")];
    const out = [open, ...kicd], want = minutes()[3] > 30 ? 5 : 4;
    while (out.length < want && extra.length) out.push(extra.shift());
    return out;
  }
  function defaultsFor(p) {
    const sw = isSwahili(), q = p.kiq[0] ? "\u201C" + p.kiq[0] + "\u201D" : "", topic = "\u201C" + p.subName + "\u201D";
    const o = p.outcomes.find((x) => !AFFECT.test(x));
    const intro = sw
      ? dash([p.k === 1 ? "Tambulisha mada ndogo ya " + topic + "." : "Pitia kipindi kilichopita.", "Waongoze wanafunzi kusoma na kujadili maudhui yanayofaa kutoka kwa nyenzo za somo.", q && "Uliza swali dadisi: " + q])
      : dash([p.k === 1 ? "Introduce the sub strand " + topic + "." : "Review the previous lesson.", "Guide learners to read and discuss relevant content on " + topic + " from the learning resources.", q && "Ask the key inquiry question: " + q]);
    const concl = sw
      ? dash(["Fanya muhtasari wa hoja kuu kuhusu " + topic + ".", q ? "Wanafunzi wajibu swali: " + q : "Fanya zoezi fupi la mdomo.", "Waandae wanafunzi kwa kipindi kijacho."])
      : dash(["Summarise the key points and learning outcomes on " + topic + ".", q ? "Ask learners to answer in their own words: " + q : "Conduct a brief oral activity to reinforce the main points.", "Prepare learners for the next lesson with a preview of what is coming."]);
    const ext = sw
      ? dash(["Kazi za ziada zinaweza kuwa:", "Kufanya zoezi zaidi kuhusu " + topic + " nyumbani.", "Kutafuta habari zaidi na kuwasilisha katika kipindi kijacho."])
      : dash(["Grade-relevant extended activities may include:", o ? "Practising at home how to " + lcFirst(o) + "." : "Telling a family member one thing learnt about " + topic + ".", "Finding out more about " + topic + " and sharing it in the next lesson."]);
    const design = sw ? "Mtaala wa " + BMETA.subject + " " + BMETA.grade : BMETA.subject + " Curriculum Design " + BMETA.grade;
    const res = [design, ...String(p.genRes || "").split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map(ucFirst)];
    return { where: schemeWhere(), how: schemeHow().join(", "), intro, steps: stepsText(p.steps), conclusion: concl, extended: ext, resources: res.join("\n"), notes: "" };
  }
  function resolve(l, it, slot) {
    const cn = CONTENT[l.subStrandId];
    const rg = (n) => (n ? SE.splitRange(n, l.of, l.k) : [0, 0]);
    const part = (arr) => (cn && arr.length ? arr.slice(...rg(arr.length)) : []);
    const p = {
      l, key: l.lessonKey, k: l.k, of: l.of, week: slot.week, date: slot.date, no: slot.no, hasText: !!cn,
      strand: it.u.s, subCode: it.u.id, subName: it.u.n,
      outcomes: part(cn ? cn.outcomes : []).map(stripLabel).map(stripEnd),
      kiq: part(cn ? cn.qs : []).map(stripLabel),
      exps: part(cn ? cn.exps : []),
      cc: names(listOf(cn && cn.sup, "coreCompetencies")), val: names(listOf(cn && cn.sup, "values")), pci: names(listOf(cn && cn.sup, "pcis")),
      genRes: genRes(l),
    };
    p.steps = p.hasText ? buildSteps(p) : [];
    p.def = defaultsFor(p);
    const ed = PE[SE.editDocId(l.lessonKey)], f = (ed && ed.fields) || {};
    p.edited = !!ed; p.stale = !!(ed && ed.basis && ed.basis !== l.basis);
    ["where", "how", "intro", "conclusion", "extended", "resources", "notes"].forEach((k) => { p[k] = f[k] != null ? f[k] : p.def[k]; });
    p.stepsList = f.steps != null ? parseSteps(f.steps) : p.steps;
    p.ml = minutes();
    return p;
  }
  function plans() {
    const c = compute(), ls = lessonList(c), sl = slotsOf(c), out = [];
    c.a.items.forEach((it, i) => { if (it.u && ls[i]) out.push(resolve(ls[i], it, sl[i] || { week: 0, date: "" })); });
    return out;
  }

  // ---------- saved edits (a separate set from the scheme's own edits) ----------
  let PE = {}, PEid = "", lpPaid = false, PAIDid = "", lpAfter = null, lpTimer = 0;
  const PK = "ekp:p:";
  const planStore = {
    async load(id) {
      if (store.loadPlanEdits) return store.loadPlanEdits(id);
      const o = {}, pre = PK + id + ":";
      Store.keys(pre).forEach((k) => { try { o[k.slice(pre.length)] = JSON.parse(Store.get(k)); } catch (e) {} });
      return o;
    },
    async put(id, docId, e) { if (store.putPlanEdit) return store.putPlanEdit(id, docId, e); Store.set(PK + id + ":" + docId, JSON.stringify(e)); },
    async del(id, docId) { if (store.delPlanEdit) return store.delPlanEdit(id, docId); Store.del(PK + id + ":" + docId); },
  };
  async function ensureEdits() {
    if (PEid === st.id) return;
    try { PE = await planStore.load(st.id); } catch (e) { PE = {}; }
    PEid = st.id;
  }
  const devBypass = () => { try { return location.hostname === "127.0.0.1" && localStorage.getItem("ed-lp-test") === "1"; } catch (e) { return false; } };
  async function ensurePaid(force) {
    if (PAIDid === st.id && !force) return;
    lpPaid = devBypass();
    if (!lpPaid && user && store.kind === "cloud" && st.id) {
      try { lpPaid = !!(await payCall("/entitlement?schemeId=" + encodeURIComponent(st.id + ".lp"))).paid; } catch (e) {}
    }
    PAIDid = st.id;
  }

  // ---------- the preview page ----------
  const box = () => {
    let el = $("plans");
    if (!el) { el = document.createElement("div"); el.id = "plans"; el.hidden = true; $("scheme").after(el); }
    return el;
  };
  const hidePlans = () => { const el = $("plans"); if (el) el.hidden = true; };
  const ul = (a) => (a.length ? "<ul>" + a.map((x) => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "");
  const missing = '<span class="ph">Sign in to load the curriculum text.</span>';
  const HEAD_W = [1340, 1188, 3614, 1402, 1109, 1093], COMP_W = [2500, 3000, 4246];
  const numDate = (iso) => (iso ? new Date(toUTC(iso)).toLocaleDateString("en-GB", { timeZone: "UTC" }) : "");
  function layout(p) {
    const sw = isSwahili(), L = T(), lines = (s) => String(s || "").split(/\r?\n/).filter((x) => x.trim());
    const how = p.how.split(", ").filter(Boolean).map(word).join(", ");
    const out = [];
    const t = (text, bold) => out.push({ t: text, bold });
    const head = (text) => out.push({ t: text, bold: true, gap: true });
    const pair = (label, value) => out.push({ label, t: value, gap: true });
    out.push({ title: (L.week + " " + p.week + ": " + L.lesson + " " + p.no).toUpperCase() });
    out.push({ widths: HEAD_W, rows: [
      sw ? ["SHULE", "GREDI", "SOMO", "TAREHE", "WAKATI", "IDADI"] : ["SCHOOL", "LEVEL", "LEARNING AREA", "DATE", "TIME", "ROLL"],
      [st.school || "", String(st.cls).toUpperCase(), String(st.subject).toUpperCase(), numDate(p.date), "", ""],
    ] });
    pair(L.strand, p.strand);
    pair(sw ? "Mada ndogo" : "Sub Strand", p.subName);
    head(L.slo + ":");
    t("- " + L.stem, true);
    p.outcomes.forEach((x, i) => t(i + 1 + ". " + ucFirst(x)));
    head(sw ? "Maswali dadisi:" : "Key Inquiry Question(s):");
    p.kiq.forEach((x) => t("- " + x));
    out.push({ widths: COMP_W, comp: true, rows: [[L.cc, L.val, sw ? L.pci : "PCIs"], [p.cc, p.val, p.pci]] });
    head(sw ? "Nyenzo:" : "Learning Resources:");
    lines(p.resources).forEach((x) => t("- " + x.replace(/^-\s*/, "")));
    head(sw ? "Shughuli za ujifunzaji:" : "Organisation of Learning:");
    if (p.where) t("- " + (sw ? "Mahali: " : "Where: ") + word(p.where));
    if (how) t("- " + (sw ? "Mbinu: " : "How: ") + how);
    head(L.intro + " (" + p.ml[0] + " " + L.min + "):");
    lines(p.intro).forEach((x) => t(x));
    head(L.dev + " (" + p.ml[1] + " " + L.min + "):");
    t(sw ? "- Kwa kuzingatia shughuli za ujifunzaji, wanafunzi waongozwe:" : "- Based on the learning experiences, learners are guided to:");
    p.stepsList.forEach((s, i) => {
      out.push({ label: L.step + " " + (i + 1), t: s.text, gap: !i });
      s.subs.forEach((x) => t("- " + x));
    });
    head(L.concl + " (" + p.ml[2] + " " + L.min + "):");
    lines(p.conclusion).forEach((x) => t(x));
    head(sw ? "Kazi ya ziada:" : "Extended Activities:");
    lines(p.extended).forEach((x) => t(x));
    head((sw ? "Makumbusho" : "Teacher Self-Evaluation") + ":");
    lines(p.notes).forEach((x) => t(x));
    if (!p.notes) { t(" "); t(" "); }
    return out;
  }

  function planHTML(p, i) {
    const td = "border:1px solid currentColor;padding:4px 6px;vertical-align:top;text-align:left";
    const body = layout(p).map((b) => {
      if (b.title) return '<p style="margin:0 0 6px"><b>' + esc(b.title) + "</b></p>";
      if (b.rows) {
        const cell = (c) => (Array.isArray(c) ? '<ul style="margin:0;padding-left:18px">' + c.map((x) => "<li><b>" + esc(x) + "</b></li>").join("") + "</ul>" : "<b>" + esc(c) + "</b>");
        const total = b.widths.reduce((a, c) => a + c, 0);
        return '<table style="width:100%;border-collapse:collapse;margin:8px 0"><colgroup>' + b.widths.map((w) => '<col style="width:' + (w / total) * 100 + '%">').join("") + "</colgroup>" +
          b.rows.map((r) => "<tr>" + r.map((c) => '<td style="' + td + '">' + cell(c) + "</td>").join("") + "</tr>").join("") + "</table>";
      }
      const inner = (b.label ? "<b>" + esc(b.label) + ":</b> " : "") + (b.bold ? "<b>" + esc(b.t) + "</b>" : esc(b.t));
      return '<p style="margin:' + (b.gap ? "12px" : "0") + ' 0 0;min-height:1.4em">' + inner + "</p>";
    }).join("");
    const tag = p.stale ? "review: content changed" : p.edited ? "edited" : "";
    return '<article class="lp" id="lp-' + esc(p.key) + '" style="margin:0 0 32px' + (i ? ";break-before:page" : "") + '">' +
          '<div class="noprint" style="position:sticky;top:72px;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 0 10px;padding:8px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface)"><span><b>Week ' + p.week + " · Lesson " + p.no + "</b> " + (tag ? '<span class="chip">' + esc(tag) + "</span>" : "") + '</span><button class="main" data-lped="' + esc(p.key) + '">✎ Edit this lesson</button></div>' + body + "</article>";
  }
  function renderPlans() {
    const ps = plans(), L = T(), el = box();
    const top =
      '<div class="row noprint"><button id="lpback" type="button">Back to scheme</button>' +
      '<label>Jump to lesson<select id="lpjump"><option value="">Choose...</option>' + ps.map((p) => '<option value="' + esc(p.key) + '">Week ' + p.week + " \u00B7 Lesson " + p.no + " \u00B7 " + esc(p.subCode) + "</option>").join("") + "</select></label>" +
      '<label>' + esc(L.len) + ' (' + esc(L.min) + ')<select id="lpmin">' + [30, 35, 40].map((m) => '<option' + (m === minutes()[3] ? " selected" : "") + ">" + m + "</option>").join("") + "</select></label>" +
      '<span style="flex-basis:100%"></span><button type="button" data-save="savedPlans">' + (st.savedPlans ? "Saved ✓" : "Save") + '</button><button class="main" id="lpprint" type="button">Print or save as PDF</button><button id="lpdl" type="button">Download Word</button></div>' +
      (lpPaid ? "" : '<div class="warn noprint">Free preview: editing is free. Pay KSh ' + LP_PRICE + " to print or download the lesson plans without the watermark.</div>") +
      (ps.some((p) => !p.hasText) ? '<div class="warn noprint">The curriculum text is not loaded. Sign in to see the full lesson plans.</div>' : "") +
            '<div class="noprint" style="border:2px solid var(--accent);border-radius:14px;padding:14px;margin:12px 0"><b>First, choose where and how your lessons take place</b><p class="mut">This applies to every lesson. To change one lesson, use its Edit button.</p>' + picker("lp", schemeWhere(), schemeHow()) + "</div>" +
      '<p class="mut noprint">' + ps.length + " lesson plans, one for each lesson of your scheme. Use Edit on any lesson to change its wording. Revision and assessment lessons have no lesson plan.</p>";
    el.innerHTML = (lpPaid ? "" : WM) + '<section class="card lpwrap">' + top + ps.map(planHTML).join("") + '<p class="mut sm noprint">' + esc(srcNote()) + "</p></section>";
    el.hidden = false;
  }
  async function openPlans() {
    await Promise.all([ensureEdits(), ensurePaid()]);
    $("scheme").hidden = true; $("adjust").hidden = true; $("modal").hidden = true;
    renderPlans();
    window.scrollTo(0, 0);
  }
  function closePlans() { hidePlans(); $("scheme").hidden = false; renderScheme(); window.scrollTo(0, 0); }

  // ---------- editing one lesson plan ----------
  function openPlanEdit(key) {
    const p = plans().find((x) => x.key === key);
    if (!p) return;
    const L = T(), rows = { intro: 4, steps: 9, conclusion: 4, extended: 3, resources: 6, notes: 4 };
    const cur = { intro: p.intro, steps: p.stale || p.edited ? stepsText(p.stepsList) : p.def.steps, conclusion: p.conclusion, extended: p.extended, resources: p.resources, notes: p.notes };
    const lab = { intro: L.intro, steps: L.dev + " (one step on each line; start a line with - for a sub-point)", conclusion: L.concl, extended: L.ext, resources: L.res, notes: L.eval };
    $("modal").hidden = false;
    $("modal").innerHTML =
      '<div class="card wide"><h2>Edit lesson plan: ' + esc(p.subCode) + " \u00B7 lesson " + p.k + "</h2>" +
      (p.stale ? '<div class="warn">The scheme lesson changed since you last edited this plan. Your text is kept; check it still fits.</div>' : "") +
      picker("m", p.where, p.how.split(", ").filter(Boolean)) +
      EDIT_FIELDS.filter((f) => f !== "where" && f !== "how").map((f) => "<label>" + esc(lab[f]) + '<textarea data-lpf="' + f + '" rows="' + rows[f] + '" maxlength="' + MAX_CHARS + '">' + esc(cur[f] || "") + "</textarea></label>").join("") +
      '<div class="row"><button class="main" data-lpsv="' + esc(key) + '">Save</button><button data-lprg="' + esc(key) + '">Reset to generated</button><button id="ecancel">Cancel</button></div>' +
      '<p class="mut">Only the parts you change are saved. The rest keeps following your scheme.</p></div>';
  }
  async function savePlanEdit(key) {
    const p = plans().find((x) => x.key === key);
    if (!p) return;
    const fields = {};
    document.querySelectorAll("#modal [data-lpf]").forEach((a) => {
      const v = a.value.trim(), d = String(p.def[a.dataset.lpf] || "").trim();
      if (v !== d) fields[a.dataset.lpf] = v;
    });
    const pick = readPick("m"), how = pick.how.join(", ");
    if (pick.where !== p.def.where) fields.where = pick.where;
    if (how !== p.def.how) fields.how = how;
    const bad = Object.keys(fields).find((k) => fields[k].length > MAX_CHARS);
    if (bad) return planWarn("That text is too long (" + fields[bad].length + " characters; the limit is " + MAX_CHARS + ").");
    const did = SE.editDocId(key);
    try {
      if (!Object.keys(fields).length) { await planStore.del(st.id, did); delete PE[did]; }
      else {
        const e = { lessonKey: key, subStrandId: p.l.subStrandId, k: p.k, fields, basis: p.l.basis, source: "manual", style: null, editedAt: new Date().toISOString() };
        await planStore.put(st.id, did, e);
        PE[did] = e;
      }
    } catch (e) { return planWarn("Could not save (" + ((e && (e.code || e.message)) || "unknown error") + "). Your text is still in this box."); }
    $("modal").hidden = true;
    renderPlans();
    const el = document.getElementById("lp-" + key);
    if (el) el.scrollIntoView({ block: "center" });
  }
  function planWarn(msg) {
    let w = $("modal").querySelector(".warn.err");
    if (!w) { w = document.createElement("div"); w.className = "warn err"; $("modal").querySelector(".row").before(w); }
    w.textContent = msg;
  }
  async function resetPlanEdit(key) {
    const did = SE.editDocId(key);
    try { await planStore.del(st.id, did); } catch (e) {}
    delete PE[did];
    $("modal").hidden = true;
    renderPlans();
  }

  // ---------- payment for the lesson plans (the scheme's price is separate) ----------
  function payModal() {
    const can = !!user && store.kind === "cloud";
    let phone = "";
    try { phone = localStorage.getItem("ed-phone") || ""; } catch (e) {}
    $("modal").hidden = false;
    $("modal").innerHTML =
      '<div class="card"><h2>Download your lesson plans</h2><table><tr><td>' + esc(BMETA.grade) + " " + esc(BMETA.subject) + " lesson plans, Word and PDF, no watermark</td><td>KSh " + LP_PRICE + "</td></tr><tr><td><b>To pay now</b></td><td><b>KSh " + LP_PRICE + "</b></td></tr></table>" +
      (can
        ? '<label>M-Pesa number (Safaricom)<input type="tel" id="lpphone" inputmode="numeric" autocomplete="tel" placeholder="0712345678" value="' + esc(phone) + '"></label><div id="lppmsg" class="mut" role="status" aria-live="polite">You will get an M-Pesa prompt on this number. Enter your PIN to pay.</div><div class="row"><button class="main" id="lppay">Pay KSh ' + LP_PRICE + ' with M-Pesa</button><button id="lppc">Cancel</button></div>'
        : '<p class="mut">Please sign in to pay. Your payment is kept on your account, so you can download these lesson plans again on any device.</p><div class="row"><button class="main" data-fbsignin="1">Sign in</button><button id="lppc">Cancel</button></div>') +
      "</div>";
  }
  function paidNow() {
    clearTimeout(lpTimer);
    lpPaid = true; PAIDid = st.id;
    st.savedPlans = true; save();
    $("modal").hidden = true;
    renderPlans();
    const a = lpAfter; lpAfter = null;
    if (a === "dl") downloadPlans(); else if (a === "print") setTimeout(() => window.print(), 300);
  }
  async function startPay() {
    const msg = $("lppmsg"), btn = $("lppay"), phone = ($("lpphone") && $("lpphone").value.trim()) || "";
    if (!phone) { msg.textContent = "Enter your Safaricom number, for example 0712345678."; return; }
    btn.disabled = true; msg.textContent = "Sending the M-Pesa prompt...";
    try {
      try { localStorage.setItem("ed-phone", phone); } catch (e) {}
      const r = await payCall("/pay", { phone, bundleId: st.bundleId, schemeId: st.id + ".lp" });
      if (r.status === "paid") return paidNow();
      msg.textContent = "Check your phone and enter your M-Pesa PIN" + (r.amount ? " to pay KSh " + r.amount : "") + ". Waiting for confirmation...";
      poll(r.ref, Date.now());
    } catch (e) { msg.textContent = e.message; btn.disabled = false; }
  }
  function poll(ref, t0) {
    clearTimeout(lpTimer);
    lpTimer = setTimeout(async () => {
      const msg = $("lppmsg");
      if (!msg || $("modal").hidden) return;
      try {
        const r = await payCall("/status?ref=" + encodeURIComponent(ref));
        if (r.status === "paid") return paidNow();
        if (r.status === "failed") { msg.textContent = "The payment did not go through (cancelled, wrong PIN or not enough balance). You can try again."; $("lppay").disabled = false; return; }
        if (r.status === "expired" || Date.now() - t0 > 300000) {
          msg.innerHTML = 'We have not received confirmation yet. If you already paid, press "Check again". <button class="sm" id="lpchk" data-ref="' + esc(ref) + '">Check again</button>';
          $("lppay").disabled = false; return;
        }
      } catch (e) {}
      poll(ref, t0);
    }, 3000);
  }
  async function guarded(action) {
    await ensurePaid(true);
    if (lpPaid) { renderPlans(); return action === "print" ? window.print() : downloadPlans(); }
    lpAfter = action;
    payModal();
  }

  // ---------- the Word file ----------
  async function downloadPlans() {
    let X;
    try { X = await loadDocx(); } catch (e) { problem = "The Word library could not be loaded (check your connection)."; renderBar(); return; }
    const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, LevelFormat } = X;
    const run = (t, o = {}) => new TextRun({ text: String(t), font: o.font || "Arial", size: o.size || 22, bold: !!o.bold });
    const P = (runs, o = {}) => new Paragraph({ children: runs, spacing: { before: o.before || 0, after: o.after || 0 }, keepNext: !!o.keepNext, pageBreakBefore: !!o.brk, numbering: o.bullet ? { reference: "bul", level: 0 } : undefined });
    const serif = { font: "Times New Roman", size: 18, bold: true };
    const table = (b) => new Table({
      width: { size: 9746, type: WidthType.DXA }, columnWidths: b.widths,
      rows: b.rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => new TableCell({
        width: { size: b.widths[i], type: WidthType.DXA }, margins: { top: 40, bottom: 40, left: 90, right: 90 },
        children: Array.isArray(c) ? (c.length ? c.map((x) => P([run(x, serif)], { bullet: true })) : [P([])]) : [P([run(c, serif)])],
      })) })),
    });
    const kids = [];
    plans().forEach((p, i) => layout(p).forEach((b) => {
      if (b.title) kids.push(P([run(b.title, { bold: true })], { after: 120, keepNext: true, brk: i > 0 }));
      else if (b.rows) kids.push(P([], { before: 80 }), table(b));
      else kids.push(P([...(b.label ? [run(b.label + ": ", { bold: true })] : []), run(b.t, { bold: b.bold })], { before: b.gap ? 200 : 0, keepNext: b.bold && !b.label }));
    }));
    const doc = new Document({
      creator: "Edullumia", title: "Lesson plans",
      numbering: { config: [{ reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 260 } } } }] }] },
      sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1080, right: 1080 } } }, children: kids }],
    });
    const blob = await Packer.toBlob(doc), name = [st.cls, st.subject, st.term, st.year, "lesson-plans"].join("-").replace(/[^A-Za-z0-9]+/g, "-") + ".docx";
    if (window.__EKP_DOWNLOAD) return window.__EKP_DOWNLOAD(name, blob);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---------- wiring into the builder ----------
  SETTINGS.push("lpMinutes", "lpWhere", "lpHow");  // saved with the scheme's settings
  const baseScheme = renderScheme;
  renderScheme = function () {                     // add a "Lesson plans" button to the scheme preview
    baseScheme();
    const bar = $("scheme").querySelector(".row.noprint");
        if (!$("lpopen")) $("scheme").insertAdjacentHTML("afterbegin", '<div class="noprint" style="display:flex;gap:8px;margin:0 0 16px"><button type="button" class="main" style="flex:1;padding:14px" aria-current="page">Scheme of work</button><button type="button" id="lpopen" style="flex:1;padding:14px;border:2px solid var(--accent)">Lesson plans →</button></div>');
  };
  const baseAdjust = renderAdjust;
  renderAdjust = function () { hidePlans(); baseAdjust(); };   // leaving the preview always hides the lesson plans

  document.addEventListener("click", (e) => {
    const t = e.target, id = t.id, d = t.dataset;
    if (id === "lpopen") openPlans();
    else if (id === "lpback") closePlans();
    else if (d.lped) openPlanEdit(d.lped);
    else if (d.lpsv) savePlanEdit(d.lpsv);
    else if (d.lprg) resetPlanEdit(d.lprg);
    else if (id === "lpprint") guarded("print");
    else if (id === "lpdl") guarded("dl");
    else if (id === "lppay") startPay();
    else if (id === "lpchk") { $("lppmsg").textContent = "Checking..."; poll(d.ref, Date.now()); }
    else if (id === "lppc") { clearTimeout(lpTimer); lpAfter = null; $("modal").hidden = true; }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "lpjump" && t.value) { const el = document.getElementById("lp-" + t.value); if (el) el.scrollIntoView({ block: "start" }); t.value = ""; }
    else if (t.id === "lpmin") { st.lpMinutes = +t.value; renderPlans(); save(); }
    else if (t.closest && t.closest("[data-pick]")) {
      const pre = t.closest("[data-pick]").dataset.pick;
      $(pre + "whereo").hidden = $(pre + "where").value !== "__o";
      if (pre !== "lp") return;                     // the edit box is read when Save is pressed
      const v = readPick("lp");
      if (!v.where) return;                         // "Other" chosen, place not typed yet
      st.lpWhere = v.where; st.lpHow = v.how; renderPlans(); save();
    }
  });
})();
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-save]");
  if (!b) return;
  if (!user || store.kind !== "cloud") { asked = false; return askSignIn(); }
  st[b.dataset.save] = true; lastJson = ""; save();
  b.textContent = "Saving...";
  saveQ.then(() => { b.textContent = problem ? "Not saved, try again" : "Saved ✓"; });
});