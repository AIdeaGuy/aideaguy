{
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const num = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2).replace(/\.?0+$/, "") + "M" : n >= 1e4 ? Math.round(n / 1e3) + "K" : Number(n).toLocaleString("en-US");
const mid = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const clock = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const HOW = { t: "Transcript read.", f: "Caption read and a few frames seen.", l: "From a published list, video not watched." };
const ALL = Object.keys(F);

/* ---------- state ---------- */
let a = {};              // current answers
let planId = "";         // id of the saved plan these answers belong to
let db = null, videos = [], mine = [], stars = [], me = {}, hide = [], undo = null, nextHole = "", dirty = false, touched = false;

const hookById = id => BANK.find(h => h.id === id) || mine.find(h => h.id === id);
function starter(type) {
  const s = START[type] || START.explain, r = {};
  for (const k in s) r[k] = k[0] === "h" ? hookById(s[k]).t : F[k].o[s[k]][0];
  r.h1id = s.h1; r.h2id = s.h2; r.h3id = s.h3;
  return r;
}
function defaults() {
  const r = { type: "explain", secs: 75, topic: "", gate: [], care: [], loops: {} };
  for (const k of ALL) r[k] = F[k].o ? F[k].o[0][0] : "";
  return { ...r, ...starter("explain") };
}

/* Plans saved before a question existed open with that answer blank, never with a made-up one. */
function load(x) {
  const r = { ...defaults(), ...structuredClone(x) };
  for (const k of ALL) if (!(k in x)) r[k] = "";
  return r;
}

/* ---------- fields: built once, then only patched ---------- */
for (const s of ["f-type", "a-ty"]) for (const k in TYPES) $(s).append(new Option(TYPES[k], k));
$("b-type").append(new Option("Any kind", ""));
for (const k in TYPES) $("b-type").append(new Option(TYPES[k], k));
for (const k in KINDS) $("a-k").append(new Option(KINDS[k], k));

for (const q of QS) {
  const d = el("details", { className: "q", id: "q-" + q.id });
  d.append(el("summary", {}, el("h3", { textContent: q.q }), el("span", { id: "s-" + q.id })));
  for (const k of q.f) {
    const box = el("textarea", { id: "f-" + k, rows: 1 });
    box.oninput = () => { a[k] = box.value; if (F[k].slot && !box.value.trim()) a[k + "id"] = ""; changed(); };
    const pick = el("select", { id: "p-" + k });
    pick.setAttribute("aria-label", "Swap: " + F[k].l);
    pick.onchange = () => {
      const o = pick.selectedOptions[0]; if (!o || !pick.value) return;
      a[k] = o.dataset.t; if (F[k].slot) a[k + "id"] = o.dataset.id || "";
      box.value = a[k]; pick.value = ""; changed();
    };
    const lab = el("label", { htmlFor: "f-" + k, textContent: F[k].l });
    d.append(el("div", { className: "fld" }, lab, box, pick, F[k].slot ? el("p", { className: "ev", id: "e-" + k }) : null));
  }
  $("qs").append(d);
}
GATE.forEach((t, i) => {
  const c = el("input", { type: "checkbox", id: "g-" + i });
  c.onchange = () => { a.gate = GATE.map((_, j) => $("g-" + j).checked ? j : -1).filter(j => j >= 0); changed(); };
  $("gate").append(el("label", { htmlFor: "g-" + i }, c, el("span", { textContent: t })));
});
CARE.forEach((t, i) => {
  const c = el("input", { type: "checkbox", id: "c-" + i });
  c.onchange = () => { a.care = CARE.map((_, j) => $("c-" + j).checked ? j : -1).filter(j => j >= 0); a.careFor = [a.h1, a.tip]; changed(); };
  $(i < 3 ? "care-a" : "care-b").append(el("label", { htmlFor: "c-" + i }, c, el("span", { textContent: t })));
});
$("care-h").onclick = () => show("h1"); $("care-t").onclick = () => show("tip");
$("f-topic").oninput = e => { a.topic = e.target.value; changed(); };
$("f-type").onchange = e => { a.type = e.target.value; menus(); changed(); };
$("f-secs").oninput = e => { const n = +e.target.value; if (n >= 8 && n <= 180) { a.secs = n; changed(); } };

function used(k) { // answers from saved plans, newest first
  const out = [];
  for (const v of videos) { const t = v.a?.[k]; if (t && !out.some(o => o.t === t)) out.push({ t, id: v.a[k + "id"] || "", from: v.title }); }
  return out.slice(0, 4);
}
function menus() {
  for (const k of ALL) {
    const p = $("p-" + k); p.textContent = "";
    p.append(new Option("Swap this answer", ""));
    let n = 0;
    const group = (label, items) => {
      if (!items.length) return;
      const g = el("optgroup", { label });
      for (const it of items) { const o = new Option(it.show || it.t, String(++n)); o.dataset.t = it.t; o.dataset.id = it.id || ""; g.append(o); }
      p.append(g);
    };
    const last = used(k);
    group("Last used", last.slice(0, 1).map(x => ({ ...x, show: x.t + " (" + x.from + ")" })));
    group("From your earlier plans", last.slice(1).map(x => ({ ...x, show: x.t + " (" + x.from + ")" })));
    if (F[k].slot) {
      const fit = [...mine, ...BANK].filter(h => h.slot.includes(F[k].slot));
      const here = fit.filter(h => h.ty.includes(a.type));
      const line = h => ({ t: h.t, id: h.id, show: h.t + (h.v ? " (" + num(h.v) + " views)" : "") });
      const by = (x, y) => (y.v || 0) - (x.v || 0);
      const sting = h => k !== "h1" || h.k === "threat" || h.k === "cost";
      group(k === "h1" ? "A threat, with outside numbers" : "Fits this kind, with outside numbers", here.filter(h => h.v && sting(h)).sort(by).map(line));
      group("Fits this kind, no numbers yet", here.filter(h => !h.v).map(line));
      if (k === "h1") group("Not negative, with outside numbers", here.filter(h => h.v && !sting(h)).sort(by).map(line));
      group("From other kinds of video", fit.filter(h => !h.ty.includes(a.type)).sort(by).slice(0, 12).map(line));
    } else {
      const o = F[k].o, pre = START[a.type]?.[k];
      if (pre != null) group("Fits this kind of video", [{ t: o[pre][0] }]);
      const rest = o.filter((_, i) => i !== pre);
      group("Seen in videos that did well", rest.filter(x => x[1] === "w").map(x => ({ t: x[0] })));
      group("More to try", rest.filter(x => x[1] === "y").map(x => ({ t: x[0] })));
      group("Ideas to test", rest.filter(x => x[1] === "i").map(x => ({ t: x[0] })));
    }
  }
}
function fill() { // push state into the controls
  $("f-topic").value = a.topic || ""; $("f-type").value = a.type; $("f-secs").value = a.secs;
  for (const k of ALL) $("f-" + k).value = a[k] || "";
  GATE.forEach((_, i) => { $("g-" + i).checked = (a.gate || []).includes(i); });
  menus(); paint();
}

/* ---------- the timeline ---------- */
function beats() {
  const T = a.secs, e1 = Math.min(4, T * .12), e2 = Math.min(11, T * .22), e3 = Math.min(18, T * .32), m = T - e3;
  return [
    ["Hook 1: the threat", "h1", 0, e1], ["Hook 2: the cost", "h2", e1, e2], ["Hook 3: the payoff", "h3", e2, e3],
    ["What it is", "about", e3, e3 + m * .2], ["The obstacle", "obstacle", e3 + m * .2, e3 + m * .36],
    ["The turn", "turn", e3 + m * .36, e3 + m * .54], ["The reveal", "reveal", e3 + m * .54, e3 + m * .8],
    ["The ask", "cta", e3 + m * .8, T]
  ].map(([n, k, s, e]) => ({ n, k, t: a[k] || "", s, e }));
}
const now = B => { const at = Math.min(+$("scrub").value, a.secs); return at >= a.secs ? B[B.length - 1] : B[Math.max(0, B.findIndex(b => at < b.e))]; };
function deck() {
  const B = beats(), T = a.secs, r = $("scrub"); r.max = T;
  const at = Math.min(+r.value, T), b = now(B);
  $("rt").textContent = clock(at); $("rn").textContent = b.n; if ($("rx").value !== b.t) $("rx").value = b.t;
  r.setAttribute("aria-valuetext", clock(at) + ", " + b.n);
  $("rql").textContent = b.k === "h1" ? "The big question, open until the reveal" : b.k === "cta" ? "Left open for the next video" : "Leaves them asking";
  const q = a.loops?.[b.k] || ""; if ($("rq").value !== q) $("rq").value = q; $("rq").placeholder = "Like: " + ASKS[b.k];
  const open = B.slice(0, 7), left = open.filter(x => a.loops?.[x.k]?.trim()).length, end = B[6].s;
  $("arc").style.width = end / T * 100 + "%"; $("arc").className = a.loops?.h1?.trim() ? "on" : "";
  $("loops").textContent = left === 7 ? "Every beat leaves a question" : left + " of 7 beats leave a question";
  $("segs").replaceChildren(...B.map(x => { const s = el("i", { className: (x === b ? "on" : "") + (a.loops?.[x.k]?.trim() ? " asks" : "") }); s.style.flex = (x.e - x.s) + " 1 0"; return s; }));
  const marks = T >= 40 ? [0, 7, Math.round(T / 2), T] : [0, Math.round(T / 2), T];
  $("ticks").replaceChildren(...marks.map((m, j) => { const s = el("span", { className: "tick" + (j === marks.length - 1 ? " end" : ""), textContent: clock(m) }); s.style.left = m / T * 100 + "%"; return s; }));
}
$("scrub").oninput = deck;
const hop = d => { const B = beats(), i = B.indexOf(now(B)), n = B[(i + d + B.length) % B.length]; $("scrub").value = Math.ceil(n.s); deck(); };
$("nextbeat").onclick = () => hop(1); $("prevbeat").onclick = () => hop(-1);
// The words on the timeline are the same answer as in the questions below, so both change together.
$("rx").oninput = () => { const k = now(beats()).k, t = $("rx").value; $("f-" + k).value = a[k] = t; if (F[k].slot && !t.trim()) a[k + "id"] = ""; changed(); };

$("rq").oninput = () => { a.loops = { ...a.loops, [now(beats()).k]: $("rq").value }; changed(); };
// Open the question that holds an answer and put the cursor in it.
function show(k) { const q = QS.find(q => q.f.includes(k)); $("q-" + q.id).open = true; const f = $("f-" + k); f.scrollIntoView({ block: "center" }); f.focus({ preventScroll: true }); }

/* ---------- the brief ---------- */
const evidence = k => {
  const h = hookById(a[k + "id"]);
  if (!h) return "your own line, no numbers yet";
  return (a[k] !== h.t ? "built from a hook with " : "") + (h.v ? num(h.v) + " views for " + (h.para ? h.ex : "\"" + (h.ex || h.t) + "\"") + " (" + h.by + (h.d ? ", " + h.d : "") + ")" : "no numbers yet. " + h.by);
};
function brief() {
  const L = [];
  L.push("VIDEO BRIEF: " + (a.topic || "untitled"), TYPES[a.type] + ", about " + a.secs + " seconds", "");
  L.push("Who it's for: " + a.who, "What's bugging them: " + a.pain, "What it's about: " + a.about, "Timing: " + a.timing, "Goal: " + a.goal, "The comment we want: " + a.comment, "It worked if: " + a.pass, "");
  L.push("OPENING");
  for (const [k, n] of [["h1", "Hook 1"], ["h2", "Hook 2"], ["h3", "Hook 3"]]) L.push(n + ": " + a[k], "   Evidence: " + evidence(k));
  L.push("Proof hook 1 is true: " + a.h1src, "First frame, sound off: " + a.frame, "");
  L.push("STORY", "Obstacle: " + a.obstacle, "Turn: " + a.turn, "Reveal: " + a.reveal, "Proof on screen: " + a.proof, "");
  L.push("SETTING", "Place: " + a.place, "Prop: " + a.prop, "Clothes: " + a.wear, "Who's in it: " + a.cast, "");
  const asks = beats().filter(b => a.loops?.[b.k]?.trim());
  if (asks.length) L.push("QUESTIONS THAT KEEP PEOPLE WATCHING", ...asks.map(b => (b.k === "h1" ? "Big question, answered at the reveal" : b.k === "cta" ? "Left for the next video" : "After " + b.n.split(":")[0].toLowerCase()) + ": " + a.loops[b.k].trim()), "");
  L.push("ENDING", "So what, they can: " + a.tip, "The ask: " + a.cta, "Last second: " + a.last, "");
  L.push("DETAILS");
  for (const k of ["truth", "share", "feel", "format", "words", "reuse", "label"]) L.push(F[k].l + ": " + a[k]);
  L.push("", "YOUR JOB", "Write the script from this brief, read-aloud, in plain words that sound like the person filming it. Follow the order: hook 1, hook 2, hook 3, what it is, obstacle, turn, reveal, ask. Work backward from the comment we want. Each beat answers the question before it and leaves the next one open. Don't answer the big question until the reveal. Use the place, prop, clothes and people in the setting. Never pass off a staged scene as real. Say what the thing is before saying what we did with it. Then give a shot list where each shot shows what is being said at that moment, with a change of shot about every 3 seconds. Fear can open the video but never close it. Check every fact against its source and list anything you can't confirm. Give me two other versions of hook 1 to test.");
  return L.join("\n");
}
function paint() {
  for (const q of QS) $("s-" + q.id).textContent = q.f.map(k => a[k]).filter(Boolean).slice(0, 2).join(" · ") || "Not answered yet";
  $("s-stop").textContent = a.h1 || "Not answered yet";
  for (const k of ["h1", "h2", "h3"]) { const h = hookById(a[k + "id"]), e = $("e-" + k); e.replaceChildren(el("b", { textContent: h?.v ? "Outside number: " : "Untested: " }), evidence(k) + (h?.note ? " " + h.note : "")); }
  const holes = ALL.filter(k => !a[k] || /\[[^\]]+\]/.test(a[k]));
  const first = QS.find(q => q.f.some(k => holes.includes(k)));
  nextHole = first ? first.f.find(k => holes.includes(k)) : "";
  for (const q of QS) { const n = q.f.filter(k => holes.includes(k)).length, s = $("q-" + q.id).firstChild; s.dataset.n = n ? n + (n === 1 ? " blank" : " blanks") : "Change"; s.classList.toggle("gap", !!n); }
  $("blanks").textContent = holes.length ? holes.length + (holes.length === 1 ? " blank" : " blanks") + " left" : "Every question is answered";
  $("copy1").textContent = holes.length ? "Fill next blank" : "Copy the brief";
  // A tick belongs to the words it was given to. Change the words and it clears.
  const [h, t] = a.careFor || []; a.care = (a.care || []).filter(i => i < 3 ? h === a.h1 : t === a.tip);
  CARE.forEach((_, i) => { $("c-" + i).checked = a.care.includes(i); });
  $("care-h").textContent = a.h1 || "Write hook 1"; $("care-t").textContent = a.tip || "Write the takeaway";
  const c = a.care.length, worn = WORN.some(r => r.test((a.h1 || "").trim()));
  $("care-n").textContent = c === 4 ? "Yes, film it" : c + " of 4"; $("care-n").classList.toggle("on", c === 4);
  $("worn").hidden = !worn;
  $("out").textContent = brief();
  const g = (a.gate || []).length;
  $("gatehead").textContent = !g ? "Story check before you film" : "Story check: " + g + " of " + GATE.length + ", " + (g >= GATE.length - 1 ? "film it" : g >= GATE.length * .7 ? "fix the gaps first" : "rewrite it");
  deck();
}
const copy = btn => navigator.clipboard.writeText(brief()).then(() => { const t = btn.textContent; btn.textContent = "Copied"; setTimeout(() => { btn.textContent = t; }, 1600); })
  .catch(() => { $("note").textContent = "Copying was blocked. Press and hold the brief below to copy it."; });
$("copy1").onclick = e => nextHole ? show(nextHole) : copy(e.currentTarget); $("copy2").onclick = e => copy(e.currentTarget);

/* ---------- saving: one write at a time, only on change ---------- */
let timer = 0, busy = false;
function changed() { dirty = touched = true; paint(); clearTimeout(timer); timer = setTimeout(push, 900); }
async function push() {
  if (!db || busy || !dirty) return;
  busy = true; dirty = false;
  try { await db.doc("state/draft").set({ a, planId, at: Date.now() }); $("saved").textContent = "Answers saved"; }
  catch (e) { dirty = true; $("saved").textContent = "Couldn't save just now. Copy the brief to be safe."; }
  busy = false;
  if (dirty) timer = setTimeout(push, 4000);
}
const keepUndo = () => { undo = JSON.stringify({ a, planId }); $("undo").hidden = false; };
$("undo").onclick = () => { if (!undo) return; const u = JSON.parse(undo); a = u.a; planId = u.planId; undo = null; $("undo").hidden = true; fill(); changed(); };
$("filltype").onclick = () => { keepUndo(); Object.assign(a, starter(a.type)); fill(); changed(); };
$("fresh").onclick = () => {
  keepUndo();
  const old = a, s = starter(old.type);
  // Audience, goal and habits carry over. Lines written for the last topic go back to their fill-in shape; the last version stays first in each drop-down.
  a = { ...old, topic: "", gate: [], about: F.about.o[0][0], h1src: F.h1src.o[1][0], obstacle: s.obstacle, turn: s.turn, reveal: s.reveal, proof: s.proof, frame: s.frame, truth: F.truth.o[0][0], tip: F.tip.o[0][0], reuse: F.reuse.o[0][0], loops: {}, care: [] };
  for (const k of ["place", "prop", "wear", "cast"]) a[k] = F[k].o[0][0];
  for (const k of ["h1", "h2", "h3"]) { const h = hookById(old[k + "id"]); a[k] = h ? h.t : s[k]; a[k + "id"] = h ? h.id : s[k + "id"]; }
  delete a.made; delete a.decisions; planId = ""; fill(); changed(); $("f-topic").focus();
};
$("keep").onclick = async () => {
  if (!db) { $("note").textContent = "Saving isn't available in this view. Copy the brief instead."; return; }
  if (!a.topic?.trim()) { $("note").textContent = "Give this video a short name first."; $("f-topic").focus(); return; }
  const id = planId || "p-" + Date.now(), had = videos.find(v => v.id === id), b = $("keep"); b.disabled = true;
  const { id: _, ...prev } = had || {};
  try {
    await db.doc("videos/" + id).set({ ...prev, title: a.topic.trim(), type: a.type, kind: hookById(a.h1id)?.k || prev.kind || "threat", hook: a.h1, form: a.type === "photo" ? "photo" : "video", a, planned: prev.planned || today(), at: Date.now() });
    planId = id; dirty = true; push(); $("note").textContent = "Saved. Next, open Publish to try five openings on strangers.";
  } catch (e) { $("note").textContent = "Couldn't save the plan. Copy the brief to be safe."; }
  b.disabled = false;
};

/* ---------- hook bank ---------- */
function useHook(h, slot) { keepUndo(); const k = "h" + slot; a[k] = h.t; a[k + "id"] = h.id; fill(); changed(); $("q-stop").open = true; location.hash = "plan"; }
function hookRow(h) {
  const b = el("b"); if (h.v != null && h.v !== "") b.append(num(h.v), el("small", { textContent: "views" + (h.x ? ", " + h.x + " times their usual" : h.f ? ", " + (h.v / h.f >= 10 ? Math.round(h.v / h.f) : (h.v / h.f).toFixed(1)) + " per follower" : "") })); else b.append(el("small", { textContent: "No number yet" }));
  const body = el("div", {}, el("h3", { textContent: h.t }));
  if (h.ex && h.ex !== h.t) body.append(el("p", { textContent: h.para ? "The video: " + h.ex : "Theirs: \"" + h.ex + "\"" }));
  body.append(el("p", { textContent: [KINDS[h.k], h.by, h.d, h.s ? h.s + " seconds" : ""].filter(Boolean).join(" · ") + (h.v && !h.own ? ". " + (HOW[h.how] || "Caption and counts read, not watched.") : "") }));
  if (h.ty?.length) body.append(el("p", { textContent: "Best for: " + h.ty.map(t => TYPES[t]).join(", ") }));
  if (h.note) body.append(el("p", { textContent: h.note }));
  if (h.own) { const d = el("button", { type: "button", className: "sm", textContent: "Remove" }); twice(d, () => db.doc("hooks/" + h.id).delete()); body.append(d); }
  const s = el("select"); s.setAttribute("aria-label", "Use this hook"); s.append(new Option("Use as", ""), new Option("Hook 1", 1), new Option("Hook 2", 2), new Option("Hook 3", 3));
  s.onchange = () => { if (s.value) useHook(h, s.value); };
  return el("div", { className: "hook" }, b, body, s);
}
const posted = () => videos.filter(v => v.views != null);
function bank() {
  const find = $("b-find").value.trim().toLowerCase(), ty = $("b-type").value, sl = +$("b-slot").value, so = $("b-sort").value;
  const ok = h => (!ty || h.ty.includes(ty)) && (!sl || h.slot.includes(sl)) && (!find || (h.t + " " + (h.ex || "") + " " + (h.by || "")).toLowerCase().includes(find));
  const score = h => so === "r" ? (h.f ? h.v / h.f : 0) : h.v;
  const every = [...mine, ...BANK];
  const out = every.filter(h => h.v && ok(h)).sort((x, y) => score(y) - score(x)), idea = every.filter(h => !h.v && ok(h));
  const own = posted().filter(v => v.hook).map(v => ({ id: "v-" + v.id, k: v.kind, slot: [1], t: v.hook, v: v.views, d: v.posted, ty: v.type ? [v.type] : [], by: "Your " + (v.form || "post") + (v.a ? "" : ", caption line"), how: "own" })).filter(ok).sort((x, y) => y.v - x.v);
  const g = (c, h, sub, list, none) => { const d = el("div", { className: "grp " + c }, el("div", {}, el("h2", { textContent: h }), el("span", { className: "mute", textContent: sub }))); if (list.length) d.append(...list.map(hookRow)); else d.append(el("p", { className: "mute", textContent: none, style: "padding:16px 0" })); return d; };
  const more = own.slice(0, 6);
  $("bank").replaceChildren(
    g("y", "Your own results", own.length ? own.length + " posts match, best six shown. Too small to call a winner." : "", more.map(h => ({ ...h, how: "own" })), db ? "Nothing here matches yet. Log a post in Results and it shows up." : "Your saved posts can't be reached in this view."),
    g("o", "Outside numbers", out.length + " hooks. The number is that video's, never a promise.", out, "No hook with a number matches. Try fewer filters."),
    g("i", "No numbers yet", idea.length + " hooks to test, all untested.", idea, "No untested hook matches. Try fewer filters."));
}
for (const i of ["b-find", "b-type", "b-slot", "b-sort"]) $(i).oninput = bank;
HOW.own = "Your account.";
$("addhook").onsubmit = async e => {
  e.preventDefault(); const t = $("a-t").value.trim(); if (!t) return;
  if (!db) { $("a-note").textContent = "Saving isn't available in this view."; return; }
  const k = $("a-k").value, v = $("a-v").value, slot = { cost: [2], payoff: [3], clock: [1, 3] }[k] || [1];
  try { await db.doc("hooks/h-" + Date.now()).set({ t, k, slot, ty: [$("a-ty").value], v: v ? +v : null, by: $("a-by").value.trim() || "Added by you", at: Date.now() }); e.target.reset(); $("a-note").textContent = "Added."; }
  catch (x) { $("a-note").textContent = "Couldn't save it. Your line is still here."; }
};
function twice(b, go) { const t = b.textContent; let armed = 0; b.onclick = async () => { if (!armed) { armed = setTimeout(() => { armed = 0; b.textContent = t; }, 4000); b.textContent = "Tap again to " + t.toLowerCase(); return; } clearTimeout(armed); armed = 0; b.disabled = true; try { await go(); } catch (e) { b.textContent = "Couldn't do that"; b.disabled = false; } }; }

/* ---------- results ---------- */
function bars(box, rows, unit) { const top = Math.max(...rows.map(r => r[1]), 1e-9); box.replaceChildren(...rows.map(r => { const i = el("i"); i.style.width = "calc((100% - 11.5em) * " + r[1] / top + ")"; return el("div", { className: "bar" }, el("span", { textContent: r[0] }), el("div", {}, i, el("span", { textContent: (r[1] >= 1000 ? num(r[1]) : String(+(+r[1]).toFixed(2))) + (unit === "%" || unit?.[0] === "%" ? "%" : "") }), el("em", { textContent: r[2] }))); })); }
/* Creators to compare with. Everything is measured against each account's own typical post. */
const rate = (P, k) => { const v = P.reduce((s, p) => s + p.v, 0), n = P.reduce((s, p) => s + (p[k] || 0), 0); return v ? 100 * n / v : 0; };
const times = n => (n >= 10 ? Math.round(n) : n.toFixed(1).replace(/\.0$/, "")) + "x";
function compare(P) {
  const meP = P.map(v => ({ v: v.views, l: v.likes, c: v.comments, sh: v.shares, k: v.kind }));
  const shown = stars.filter(c => !hide.includes(c.id));
  const all = [{ name: "You", followers: me.followers, posts: meP, me: 1 }, ...shown].filter(c => c.posts?.length).map(c => ({ ...c, mid: mid(c.posts.map(p => p.v)) || 1 }));
  $("vs").hidden = !stars.length;
  $("vs-pick").replaceChildren(...stars.map(c => { const b = el("button", { type: "button", className: "sm", textContent: c.name }); b.setAttribute("aria-pressed", String(!hide.includes(c.id))); b.onclick = () => { hide = hide.includes(c.id) ? hide.filter(x => x !== c.id) : [...hide, c.id]; try { localStorage.setItem("vvt-hide", JSON.stringify(hide)); } catch (e) {} compare(posted()); }; return b; }));
  const tr = (h, cells, t) => el("tr", {}, el("th", { textContent: h, scope: t === "th" ? "col" : "row" }), ...cells.map(c => el(t, { textContent: c })));
  const one = n => n >= 10 ? Math.round(n).toLocaleString("en-US") : n.toFixed(1);
  $("vs-head").replaceChildren(tr("", all.map(c => c.name), "th"));
  $("vs-body").replaceChildren(
    tr("Followers", all.map(c => c.followers ? num(c.followers) : "Unknown"), "td"),
    tr("Views on a typical post", all.map(c => num(Math.round(c.mid))), "td"),
    tr("Views for every 1,000 followers", all.map(c => c.followers ? one(c.mid / c.followers * 1000) : "Unknown"), "td"),
    tr("Best post against typical", all.map(c => times(Math.max(...c.posts.map(p => p.v)) / c.mid)), "td"),
    tr("Likes per 100 views", all.map(c => one(rate(c.posts, "l"))), "td"),
    tr("Comments per 100 views", all.map(c => rate(c.posts, "c").toFixed(2)), "td"),
    tr("Shares per 100 views", all.map(c => rate(c.posts, "sh").toFixed(2)), "td"));
  $("vs-note").textContent = shown.map(c => c.name + ": " + c.posts.length + " TikToks, read " + (c.pulled || "") + ". " + (c.note || "")).join(" ") + " Small accounts usually look strong on views per follower, because TikTok shows posts to strangers. ";
  const groups = Object.keys(KINDS).map(k => ({ k, r: all.map(c => { const v = c.posts.filter(p => p.k === k).map(p => p.v); return { c, n: v.length, x: v.length ? mid(v) / c.mid : 0 }; }).filter(r => r.n) })).filter(g => g.r.length);
  const score = g => { const r = g.r.filter(x => x.n >= 5); return r.length ? r.reduce((s, x) => s + x.x, 0) / r.length : -1; };
  groups.sort((x, y) => score(y) - score(x));
  const top = Math.max(1, ...groups.flatMap(g => g.r.map(r => r.x)));
  $("r-kinds").replaceChildren(...groups.map(g => el("div", {}, el("h4", { textContent: KINDS[g.k] }), ...g.r.map(r => { const i = el("i"); i.style.width = "calc((100% - 10.5em) * " + r.x / top + ")"; return el("div", { className: "bar" + (r.c.me ? " me" : "") }, el("span", { textContent: r.c.name }), el("div", {}, i, el("span", { textContent: times(r.x) }), el("em", { textContent: r.n + (r.n === 1 ? " post" : " posts") + (r.n < 5 ? ", too few" : "") }))); }))));
  $("vs-tops").replaceChildren(...all.filter(c => !c.me).map(c => el("div", {}, el("h3", { textContent: c.name + "'s breakout posts" }), el("ol", { className: "tops" }, ...[...c.posts].sort((x, y) => y.v - x.v).slice(0, 5).map(p => {
    const url = /^\d+$/.test(p.id) && /^[\w.]+$/.test(c.handle) ? "https://www.tiktok.com/@" + c.handle + "/video/" + p.id : "";
    return el("li", {}, el("b", { textContent: times(p.v / c.mid) }), url ? el("a", { href: url, textContent: p.t, target: "_blank", rel: "noopener" }) : el("span", { textContent: p.t }), el("span", { textContent: [num(p.v) + " views", KINDS[p.k], p.s + " seconds", num(p.sh) + " shares", num(p.sv) + " saves"].filter(Boolean).join(" · ") }));
  })))));
}
const openPosts = new Set();
function results() {
  const P = posted(), n = P.length;
  $("r-sum").textContent = n ? n + " posts, " + P.reduce((s, v) => s + v.views, 0).toLocaleString("en-US") + " views in all. A typical post gets " + Math.round(mid(P.map(v => v.views))) + ", and the best got " + Math.max(...P.map(v => v.views)).toLocaleString("en-US") + "." : db ? "No posts logged yet." : "Your posts can't be reached in this view.";
  compare(P);
  const by = (key, names) => { const m = {}; for (const v of P) (m[v[key]] ||= []).push(v.views); return Object.entries(m).filter(([k]) => names[k]).map(([k, l]) => [names[k], Math.round(mid(l)), l.length + (l.length === 1 ? " post" : " posts") + (l.length < 5 ? ", too few" : "")]).sort((x, y) => y[1] - x[1]); };
  bars($("r-form"), by("form", { photo: "Photo posts", video: "Videos" }));
  if ($("posts").contains(document.activeElement) && document.activeElement.matches("input,textarea,select")) return; // never rebuild under a focused field
  const top = Math.max(...P.map(v => v.views), 1);
  const list = [...videos.filter(v => v.views == null), ...P.sort((x, y) => String(y.posted || "").localeCompare(String(x.posted || "")))];
  $("posts").replaceChildren(...list.map(v => postRow(v, top)));
}
function postRow(v, top) {
  const i = el("i"); i.style.width = "calc((100% - 4em) * " + (v.views || 0) / top + ")";
  const d = el("details", { className: v.views == null ? "plan" : "", open: openPosts.has(v.id) });
  d.ontoggle = () => { d.open ? openPosts.add(v.id) : openPosts.delete(v.id); if (d.open && !d.dataset.b) { d.dataset.b = 1; d.append(editor(v)); } };
  d.append(el("summary", {}, el("span", {}, v.title, el("span", { className: "mute", textContent: " " + [v.posted, v.form, KINDS[v.kind]].filter(Boolean).join(" · "), style: "display:block" })), el("div", {}, i, el("span", { textContent: v.views == null ? "Not posted yet" : num(v.views) }))));
  if (d.open) { d.dataset.b = 1; d.append(editor(v)); }
  return d;
}
function editor(v) {
  const id = "r-" + v.id, get = k => $(id + "-" + k).value.trim();
  const inp = (k, l, type = "number") => el("div", { className: type === "area" ? "wide" : "" }, el("label", { htmlFor: id + "-" + k, textContent: l }), type === "area" ? el("textarea", { id: id + "-" + k, rows: 2, value: v[k] ?? "" }) : el("input", { id: id + "-" + k, type, min: 0, inputMode: type === "number" ? "decimal" : "", step: "any", value: v[k] ?? "" }));
  const sel = (k, l, opts) => { const s = el("select", { id: id + "-" + k }); for (const o in opts) s.append(new Option(opts[o], o)); s.value = v[k] || Object.keys(opts)[0]; return el("div", {}, el("label", { htmlFor: s.id, textContent: l }), s); };
  const say = el("span", { className: "mute", role: "status" }), save = el("button", { type: "button", className: "go", textContent: "Save numbers" }), del = el("button", { type: "button", className: "sm", textContent: "Delete" });
  save.onclick = async () => {
    const { id: _, ...prev } = v, r = { ...prev }; for (const k of ["title", "hook", "learned"]) r[k] = get(k) || prev[k] || "";
    for (const k of ["views", "likes", "comments", "shares", "follows", "watch"]) r[k] = get(k) === "" ? null : +get(k);
    r.posted = get("posted") || (r.views != null ? today() : null); r.kind = get("kind"); r.form = get("form"); r.type = get("type"); r.at = prev.at || Date.now();
    save.disabled = true; say.textContent = "";
    try { document.activeElement?.blur(); await db.doc("videos/" + v.id).set(r); say.textContent = "Saved."; } catch (e) { say.textContent = "Couldn't save. Your numbers are still here."; }
    save.disabled = false;
  };
  twice(del, () => db.doc("videos/" + v.id).delete());
  const kids = [inp("title", "Name", "text"), inp("posted", "Posted on", "date"), sel("form", "Format", { video: "Video", photo: "Photo post" }), sel("type", "Kind of video", TYPES), sel("kind", "How it opened", { "": "Not sure", ...KINDS }), inp("views", "Views"), inp("likes", "Likes"), inp("comments", "Comments"), inp("shares", "Shares"), inp("follows", "New followers"), inp("watch", "Average watch time, seconds"), inp("hook", "First line", "area"), inp("learned", "What we learned", "area")];
  const row = el("div", { className: "row wide" }, save);
  if (v.a) { const b = el("button", { type: "button", className: "sm", textContent: "Open this plan" }); b.onclick = () => { keepUndo(); a = load(v.a); planId = v.id; fill(); changed(); location.hash = "plan"; }; row.append(b); }
  row.append(del, say);
  return el("div", { className: "grid" }, ...kids, row);
}
$("newpost").onclick = async () => {
  if (!db) { $("r-sum").textContent = "Saving isn't available in this view."; return; }
  const id = "p-" + Date.now(); openPosts.add(id);
  try { await db.doc("videos/" + id).set({ title: "New post", form: "video", kind: "threat", type: "explain", hook: "", views: null, at: Date.now() }); } catch (e) { $("r-sum").textContent = "Couldn't add a post just now."; }
};

/* ---------- test rounds ----------
   Stored as: tests/{videoId} one per video, tries/{videoId}-{label} one per version, state/daily the last daily check,
   state/rules changed limits, state/ig the Instagram checklist. A daily run only fills in numbers; the next move is worked out here from logic.js. */
let tests = [], tries = [], rules = {}, daily = null, ig = {};
const typed = {}, openTries = new Set();
const R = () => ({ ...RULE0, ...rules });
const ofTest = id => tries.filter(t => t.videoId === id).sort((x, y) => x.label < y.label ? -1 : 1);
const when = t => new Date(t).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" });
const local = t => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const strip = ({ id, ...r }) => r;
const holes = s => /\[[^\]]+\]/.test(s || "");
const IG = [["pro", "It's a creator or business account"], ["open", "It's public"], ["f200", "It has at least 200 followers"], ["rec", "Account Status says it can be recommended"]];

function fivePicks(v) { // plan's own hook 1, then four different kinds of opening from the bank
  const type = v.a?.type || v.type, out = [{ opening: v.a?.h1 || v.hook || "", hookId: v.a?.h1id || "", kind: hookById(v.a?.h1id)?.k || v.kind || "threat" }];
  const pool = [...mine, ...BANK].filter(h => h.slot.includes(1) && h.ty.includes(type)).sort((x, y) => (y.v || 0) - (x.v || 0));
  for (const fresh of [true, false]) for (const h of pool) { if (out.length >= 5) break; if (out.some(o => o.hookId === h.id) || (fresh && out.some(o => o.kind === h.k))) continue; out.push({ opening: h.t, hookId: h.id, kind: h.k }); }
  return out;
}
async function save(path, data, say) { try { await db.doc(path).set(data); return true; } catch (e) { if (say) say.textContent = "Couldn't save. What you typed is still here."; return false; } }
const addTry = (id, data) => { const used = new Set(ofTest(id).map(t => t.label)), label = [...LETTERS].find(l => !used.has(l)); if (!label) return; openTries.add(id + "-" + label); return save("tries/" + id + "-" + label, { videoId: id, label, changed: "opening", opening: "", format: "", postedAt: null, views: null, skip: null, at: Date.now(), ...data }, $("t-note")); };
async function startTest(v) {
  if (!db) { $("t-note").textContent = "Saving isn't available in this view."; return; }
  const format = v.a?.format || "", picks = fivePicks(v);
  for (let i = 0; i < picks.length; i++) if (!await save("tries/" + v.id + "-" + LETTERS[i], { videoId: v.id, label: LETTERS[i], changed: "opening", ...picks[i], format, postedAt: null, views: null, skip: null, at: Date.now() }, $("t-note"))) return;
  await save("tests/" + v.id, { title: v.title, stage: "draft", channel: "ig", secs: v.a?.secs || null, at: Date.now() }, $("t-note"));
}
const setTest = (t, d) => save("tests/" + t.id, { ...strip(t), ...d }, $("t-note"));
const setTry = (t, d) => save("tries/" + t.id, { ...strip(t), ...d }, $("t-note"));

/* The next move in words, and the one button that goes with it. */
function say(test) {
  const T = ofTest(test.id), day = tries.filter(t => Date.now() - ms(t.postedAt) < 24 * HOUR).length, m = move(test, T, rules, Date.now(), day), r = R(), t = m.t, V = t ? "version " + t.label : "";
  const numbers = () => { openTries.add(t.id); tests_(); setTimeout(() => $("x-" + t.id + "-" + (m.line ? "lineViews" : m.k === "graph" ? "dropAt" : m.k === "skip" ? "skip" : "views"))?.focus(), 30); };
  const other = /screen|voice/i.test(t?.format || "") ? "You to camera on your phone, one take" : "Voice over screen recording";
  switch (m.k) {
    case "draft": { const live = T.filter(x => !x.off), gap = live.filter(x => holes(x.opening) || !x.opening); return { m, rank: 3, head: "Check the openings, then start", why: gap.length ? (gap.length > 1 ? "Versions " : "Version ") + gap.map(x => x.label).join(", ") + (gap.length > 1 ? " still need their blanks filled in." : " still needs its blanks filled in.") : "It's a draft until you start it. Nothing gets posted from this page.", btn: gap.length || live.length < 2 ? null : ["Start testing", () => setTest(test, { stage: "testing" })] }; }
    case "read": return { m, rank: 0, head: "Put in the numbers for " + V, why: m.line ? "Its photo post has been up a day." : "It has been up for " + r.wait + " hours. Instagram has views and skip rate under View insights.", btn: ["Add numbers", numbers] };
    case "skip": return { m, rank: 0, head: "Add the skip rate for " + V, why: "Views alone can't tell a weak opening from a weak middle.", btn: ["Add skip rate", numbers] };
    case "post": return { m, rank: 1, head: m.line ? "Post line " + t.label + " as a TikTok photo" : "Post " + V + " as a trial reel", why: m.line ? "Just the words on a plain background. Keep the look the same for every line." : t.changed === "opening" ? "Film this opening fresh. Everything after it stays the same." : t.changed === "format" ? "Same words, filmed a different way." : "Same video with one fix.", btn: ["I posted it", () => setTry(t, m.line ? { linePostedAt: new Date().toISOString() } : { postedAt: new Date().toISOString() })] };
    case "wait": return { m, rank: 5, head: m.why === "cap" ? "Hold " + V + " until tomorrow" : m.why === "day" ? "Next up: " + V + ", " + when(m.until) : "Wait for " + V + ", ready " + when(m.until), why: m.why === "cap" ? r.perDay + " trials went up in the past day. Instagram caps trials and doesn't say the number." : m.why === "day" ? "One version a day keeps the results easy to read." : "Trials can start slowly, because they go to people who don't follow you." };
    case "more": return { m, rank: 2, head: "Film one more opening", why: "Fewer than two versions reached " + r.min + " views, so there's nothing fair to compare yet.", btn: ["Add an opening", () => addMore(test, 1)] };
    case "openings": return { m, rank: 2, head: "Write two new openings", why: "The best one, " + V + ", lost " + t.skip + "% of people in 3 seconds. " + (m.near ? "That's close. Keep its idea and sharpen the words." : "Try a different kind of hook."), btn: ["Add two openings", () => addMore(test, 2)] };
    case "format": return { m, rank: 2, head: "Film " + V + " in a different format", why: (m.tie ? "It's ahead of version " + m.second.label + ", but too close to call a winner. " : "It held the most people. ") + "Keep the words the same and change only how it looks.", btn: ["Add the format version", () => addTry(test.id, { changed: "format", from: t.label, opening: t.opening, hookId: t.hookId || "", kind: t.kind || "", format: other })] };
    case "graph": return { m, rank: 0, head: "Find where " + V + " loses people", why: "Open its graph in the Instagram app, find the steepest drop after the opening, and put in that second.", btn: ["Add the second", numbers] };
    case "edit": return { m, rank: 2, head: "Re-edit " + V + " at " + clock(t.dropAt), why: "Cut, tighten or add a turn just before the drop. Leave the rest alone.", btn: ["Add the new edit", () => addTry(test.id, { changed: "edit", from: t.label, opening: t.opening, hookId: t.hookId || "", kind: t.kind || "", format: t.format || "", change: "Fixed the drop at " + clock(t.dropAt) })] };
    case "ready": return { m, rank: 1, head: "Ready for the main feed: " + V, why: "The opening holds and the last edit stopped helping. Use Share to everyone on that trial. Posting a fresh copy can get less reach.", btn: ["I shared it", () => setTest(test, { stage: "shared", winner: t.label })] };
    case "park": return { m, rank: 2, head: "Park this video", why: m.why === "openings" ? "Ten openings and none held. The idea may be the problem, not the words." : "Too few people saw these to learn from.", btn: ["Park it", () => setTest(test, { stage: "parked" })] };
    case "pick": return { m, rank: 2, head: "Film lines " + t.label + " and " + m.second.label + " first", why: "They got the most views as photos. That shows interest in the line, not whether the video holds people.", btn: ["Move to trial reels", () => setTest(test, { channel: "ig" })] };
  }
  return { m, rank: 9, head: test.stage === "shared" ? "Shared with everyone" : "Parked", why: test.stage === "shared" ? "Log it in Results so the hook bank learns." : "Start it again any time.", btn: test.stage === "shared" ? null : ["Test it again", () => setTest(test, { stage: "testing" })] };
}
async function addMore(test, n) {
  const T = ofTest(test.id), v = videos.find(x => x.id === test.id) || test, type = v.a?.type || v.type, seen = T.map(t => t.hookId), kinds = T.map(t => t.kind);
  const pool = [...mine, ...BANK].filter(h => h.slot.includes(1) && !seen.includes(h.id)).sort((x, y) => (y.ty.includes(type) - x.ty.includes(type)) || (kinds.includes(x.k) - kinds.includes(y.k)) || (y.v || 0) - (x.v || 0));
  for (const h of pool.slice(0, n)) await addTry(test.id, { opening: h.t, hookId: h.id, kind: h.k, format: T[0]?.format || "" });
}
function tests_() {
  const live = tests.filter(t => t.stage !== "shared" && t.stage !== "parked"), rows = live.map(t => ({ t, s: say(t) })).sort((x, y) => x.s.rank - y.s.rank);
  const waiting = videos.filter(v => v.a && v.views == null && !tests.some(t => t.id === v.id));
  $("t-pick").replaceChildren(new Option(waiting.length ? "Pick a saved plan" : "No other saved plans", ""), ...waiting.map(v => new Option(v.title, v.id)));
  $("t-go").disabled = !waiting.length;
  $("t-today").replaceChildren(...(rows.length ? rows.map(({ t, s }) => el("li", {}, el("div", {}, el("span", { textContent: t.title + (t.stage === "draft" ? ", draft" : "") }), el("b", { textContent: s.head }), el("p", { textContent: s.why })), s.btn ? el("button", { type: "button", className: s.rank < 3 ? "go" : "", textContent: s.btn[0], onclick: async e => { e.currentTarget.disabled = true; await s.btn[1](); if (e.target.isConnected) e.target.disabled = false; } }) : null)) : [el("li", {}, el("div", {}, el("b", { textContent: db ? "No videos in testing" : "Your tests can't be reached in this view" }), el("p", { textContent: "Save a plan, then start its test round below." })))]));
  $("t-daily").textContent = daily?.at ? "Last daily check: " + when(daily.at) + ". " + (daily.note || "") : "Add the numbers by hand a day after you post.";
  $("t-ig").replaceChildren(...IG.map(([k, l]) => { const c = el("input", { type: "checkbox", id: "ig-" + k, checked: !!ig[k] }); c.onchange = () => { ig = { ...ig, [k]: c.checked }; if (db) save("state/ig", ig, $("t-note")); igHead(); }; return el("label", { htmlFor: c.id }, c, el("span", { textContent: l })); })); igHead();
  learn();
  const act = document.activeElement;
  if ($("t-list").contains(act) && act.matches("input,textarea,select")) return; // never rebuild under a focused field
  $("t-list").replaceChildren(...[...rows.map(r => r.t), ...tests.filter(t => !live.includes(t))].map(card));
}
const igHead = () => { const n = IG.filter(([k]) => ig[k]).length; $("t-ighead").textContent = n === IG.length ? "Instagram is ready for trials" : "Before the first trial reel: " + n + " of " + IG.length + " done"; };
function card(test) {
  const T = ofTest(test.id), line = test.channel === "line", r = R(), stage = { draft: "Draft", testing: "In testing", shared: "Shared with everyone", parked: "Parked" }[test.stage] || test.stage;
  const ch = el("select", { id: "ch-" + test.id }); ch.append(new Option("Instagram trial reels", "ig"), new Option("TikTok photo posts, lines only", "line")); ch.value = test.channel || "ig"; ch.onchange = () => { ch.blur(); setTest(test, { channel: ch.value }); };
  const add = el("button", { type: "button", className: "sm", textContent: "Add an opening" }); add.onclick = () => addMore(test, 1);
  const stop = el("button", { type: "button", className: "sm", textContent: test.stage === "testing" ? "Back to draft" : "Delete test" });
  if (test.stage === "testing") stop.onclick = () => setTest(test, { stage: "draft" }); else twice(stop, async () => { for (const t of T) await db.doc("tries/" + t.id).delete(); await db.doc("tests/" + test.id).delete(); });
  const topLine = Math.max(1, ...T.map(t => t.lineViews || 0));
  return el("article", { className: "test" },
    el("div", { className: "row thead" }, el("h3", { textContent: test.title }), el("span", { className: "chip" + (test.stage === "testing" ? " on" : ""), textContent: stage })),
    el("div", { className: "tset" }, el("label", { htmlFor: ch.id, textContent: "Where it's tested" }), ch),
    line ? el("p", { className: "mute", textContent: "Bars show views. Followers see these too, so look for a line that gets about double the others." }) : el("div", { className: "lad key" }, el("span", { textContent: "Left in the first 3 seconds" }), el("div", { className: "track" }, mark(r.good, "Under " + r.good + "% holds"), mark(r.bad, r.bad + "%"))),
    ...T.map(t => tryRow(t, test, line, r, topLine)),
    el("div", { className: "row", style: "margin-top:14px" }, add, stop));
}
const mark = (x, l) => { const s = el("s", { textContent: l || "" }); s.style.left = x + "%"; return s; };
const CHG = { opening: "New opening", format: "New format", edit: "New edit" };
function tryRow(t, test, line, r, topLine) {
  const v = verdict(t, r), i = el("i", { className: v }), n = line ? t.lineViews : t.skip; i.style.width = (has(n) ? line ? 100 * n / topLine : Math.min(100, n) : 0) + "%";
  const word = t.off ? "Skipped" : line ? has(n) ? num(n) + " views" : t.linePostedAt ? "Up, no numbers yet" : "Not posted" : has(n) ? n + "%, " + { few: "too few views", holds: "holds", close: "close", leaves: "too many leave" }[v] : t.postedAt ? "Up since " + when(t.postedAt) : "Not posted";
  const d = el("details", { className: "try" + (t.off ? " off" : ""), open: openTries.has(t.id) });
  const body = () => { if (!d.dataset.b) { d.dataset.b = 1; d.append(tryEdit(t, line)); } };
  d.append(el("summary", { className: "lad" }, el("span", {}, el("b", { textContent: t.label }), el("span", { textContent: t.opening || "No words yet" }), t.changed !== "opening" ? el("small", { textContent: CHG[t.changed] + " of " + (t.from || "?") + (t.change ? ": " + t.change : t.changed === "format" ? ": " + t.format : "") }) : null), el("div", {}, el("div", { className: "track" }, i, line ? null : mark(r.good), line ? null : mark(r.bad)), el("small", { textContent: word }))));
  d.ontoggle = () => { d.open ? openTries.add(t.id) : openTries.delete(t.id); if (d.open) body(); };
  if (d.open) body();
  return d;
}
function tryEdit(t, line) {
  const id = "x-" + t.id, D = typed[t.id] || {}, inputs = {};
  const keep = (k, e) => { inputs[k] = e; e.id = id + "-" + k; if (k in D) e.value = D[k]; e.addEventListener("input", () => { (typed[t.id] ||= {})[k] = e.value; }); return e; };
  const box = (k, l, e, wide) => el("div", { className: wide ? "wide" : "" }, el("label", { htmlFor: id + "-" + k, textContent: l }), keep(k, e));
  const n = (k, l) => box(k, l, el("input", { type: "number", min: 0, step: "any", inputMode: "decimal", value: t[k] ?? "" }));
  const swap = el("select"); swap.setAttribute("aria-label", "Swap this opening"); swap.append(new Option("Swap for one from the hook bank", ""));
  const fit = [...mine, ...BANK].filter(h => h.slot.includes(1)); for (const k in KINDS) { const g = el("optgroup", { label: KINDS[k] }); for (const h of fit.filter(h => h.k === k)) g.append(new Option(h.t + (h.v ? " (" + num(h.v) + " views)" : ""), h.id)); if (g.children.length) swap.append(g); }
  swap.onchange = () => { const h = hookById(swap.value); if (!h) return; inputs.opening.value = h.t; Object.assign(typed[t.id] ||= {}, { opening: h.t, hookId: h.id, kind: h.k }); swap.value = ""; };
  const note = el("span", { className: "mute", role: "status" }), go = el("button", { type: "button", className: "go", textContent: "Save version" }), off = el("button", { type: "button", className: "sm", textContent: t.off ? "Use it again" : "Skip this one" });
  const posted = line ? "linePostedAt" : "postedAt", at = el("input", { type: "datetime-local", value: t[posted] ? local(t[posted]) : "" });
  const nums = line ? ["lineViews", "lineLikes", "lineComments"] : ["views", "skip", "kept", "watch", "dropAt", "likes", "comments", "shares", "saves", "follows"];
  const L = { lineViews: "Views", lineLikes: "Likes", lineComments: "Comments", views: "Views", skip: "Skip rate, %", kept: "Average watched, %", watch: "Average watch, seconds", dropAt: "Steepest drop, at second", likes: "Likes", comments: "Comments", shares: "Shares", saves: "Saves", follows: "New followers" };
  go.onclick = async () => {
    const { id: _, ...prev } = tries.find(x => x.id === t.id) || t, out = { ...prev, opening: inputs.opening.value.trim(), format: inputs.format.value.trim(), [posted]: inputs[posted].value ? new Date(inputs[posted].value).toISOString() : null }, x = typed[t.id] || {};
    if (x.hookId) { out.hookId = x.hookId; out.kind = x.kind; }
    for (const k of nums) out[k] = inputs[k].value === "" ? null : +inputs[k].value;
    if (!line && out.skip > 100 || out.kept > 100) { note.textContent = "A percent can't be over 100."; return; }
    if (nums.some(k => out[k] !== (prev[k] ?? null))) { out.readAt = new Date().toISOString(); out.readBy = "you"; }
    if (has(out[nums[0]]) && !out[posted]) out[posted] = new Date(Date.now() - 24 * HOUR).toISOString();
    go.disabled = true; document.activeElement?.blur(); delete typed[t.id];
    if (await save("tries/" + t.id, out, note)) note.textContent = "Saved."; else typed[t.id] = x; go.disabled = false;
  };
  off.onclick = () => setTry(t, { off: !t.off });
  return el("div", { className: "grid" }, box("opening", "Opening words", el("textarea", { rows: 2, value: t.opening || "" }), 1), el("div", { className: "wide" }, swap), box("format", "How it's filmed", el("input", { value: t.format || "" }), 1), Object.assign(box(posted, "Posted", at), { className: "two2" }), ...nums.map(k => n(k, L[k])), t.readAt ? el("p", { className: "mute wide", textContent: "Numbers read " + when(t.readAt) + (t.readBy === "daily" ? " by the daily check" : "") }) : null, el("div", { className: "row wide" }, go, off, note));
}
function learn() { // what the tests say about each kind of opening
  const r = R(), T = tries.filter(t => t.changed === "opening" && isRead(t) && t.views >= r.min && KINDS[t.kind]), m = {};
  for (const t of T) (m[t.kind] ||= []).push(t.skip);
  const rows = Object.entries(m).map(([k, l]) => [KINDS[k], Math.round(mid(l)), l.length + (l.length === 1 ? " trial" : " trials") + (l.length < 5 ? ", too few" : "")]).sort((x, y) => x[1] - y[1]);
  $("t-learn").hidden = !rows.length; if (rows.length) bars($("t-kinds"), rows, "%");
}
for (const k of ["min", "good", "bad", "gain", "perVideo", "perDay"]) $("u-" + k).onchange = e => { const n = +e.target.value; if (e.target.value === "" || n < 0) { e.target.value = R()[k]; return; } rules = { ...rules, [k]: n }; if (db) save("state/rules", rules, $("t-note")); tests_(); };
const limits = () => { for (const k of ["min", "good", "bad", "gain", "perVideo", "perDay"]) if (document.activeElement !== $("u-" + k)) $("u-" + k).value = R()[k]; };
$("t-go").onclick = async e => { const v = videos.find(x => x.id === $("t-pick").value); if (!v) { $("t-note").textContent = "Pick a saved plan first."; return; } e.target.disabled = true; $("t-note").textContent = ""; await startTest(v); e.target.disabled = false; };
bars($("t-proof"), [["Under 55% left", 71, "10 of 14"], ["55 to 65%", 75, "21 of 28"], ["65 to 75%", 55, "17 of 31"], ["75% or more", 4, "1 of 26"]], "%");
setInterval(() => { if (!$("v-test").hidden) tests_(); }, 60000);

/* ---------- what works ---------- */
$("rules").append(...RULES.map(r => { const b = el("div"); bars(b, r.b, r.unit); return el("div", { className: "rule" }, el("h3", { textContent: r.h }), b, r.unit && r.unit !== "%" ? el("p", { className: "mute", textContent: "Measured in " + r.unit.replace(/^% of/, "share of") + "." }) : null, el("p", { textContent: r.p }), el("p", { className: "mute", textContent: r.s }), el("p", { className: "mute", textContent: "Where it's used: " + r.u })); }));

/* ---------- views ---------- */
const GROUPS = { make: [["make", "Make a video"], ["plan", "Detailed plan"], ["hooks", "Hook bank"]], test: [["test", "Test openings"]], results: [["results", "Your results"], ["works", "What works"]], playbook: [["playbook", "My Playbook"]] };
const VIEWS = Object.values(GROUPS).flat().map(x => x[0]);
function route() { const h = location.hash.slice(1), v = VIEWS.includes(h) ? h : "make"; for (const s of VIEWS) $("v-" + s).hidden = s !== v; const g = Object.keys(GROUPS).find(k => GROUPS[k].some(x => x[0] === v)), tabs = GROUPS[g];
  $("sub").hidden = tabs.length < 2; $("sub").firstElementChild.replaceChildren(...tabs.map(([id, n]) => el("a", { href: "#" + id, textContent: n })));
  for (const l of document.querySelectorAll(".side nav a,.sub a")) l.hash === "#" + (l.closest(".sub") ? v : g) ? l.setAttribute("aria-current", "page") : l.removeAttribute("aria-current"); if (h) scrollTo(0, 0); }
addEventListener("hashchange", route);

if (matchMedia("(min-width:861px)").matches) $("full").open = true;

/* ---------- start ---------- */
try { hide = JSON.parse(localStorage.getItem("vvt-hide") || "[]"); } catch (e) {}
window.claude?.hot?.snapshot?.(() => ({ a, planId, touched, typed }));
async function start(kept) {
  a = kept?.a ? load(kept.a) : defaults(); planId = kept?.planId || ""; touched = !!kept?.touched; Object.assign(typed, kept?.typed);
  fill(); bank(); results(); limits(); tests_(); route();
  db = window.VVMStore || null;
  if (!db) { $("saved").textContent = "Your browser is blocking saving. Copy the brief to keep it."; bank(); results(); tests_(); return; }
  const late = setTimeout(() => { $("saved").textContent = "Your saved answers are slow to load. You can start anyway."; }, 10000);
  const lost = () => { clearTimeout(late); $("saved").textContent = "Saved answers can't be reached right now."; };
  db.doc("state/draft").get().then(s => { clearTimeout(late); const d = s.exists ? s.data() : null; if (d?.a && !touched) { a = load(d.a); planId = d.planId || ""; fill(); } $("saved").textContent = d?.a ? "Filled in with your last answers, saved in this browser" : "Nothing saved yet, so these are starting answers"; if (touched) push(); }).catch(lost);
  db.collection("videos").onSnapshot(q => { videos = q.docs.map(d => ({ ...d.data(), id: d.id })).sort((x, y) => (y.at || 0) - (x.at || 0)); menus(); bank(); results(); tests_(); }, lost);
  db.collection("creators").onSnapshot(q => { stars = q.docs.map(d => ({ ...d.data(), id: d.id })).filter(c => Array.isArray(c.posts)).sort((x, y) => (x.order || 9) - (y.order || 9)); results(); }, () => {});
  const col = (name, set) => db.collection(name).onSnapshot(q => { set(q.docs.map(d => ({ ...d.data(), id: d.id }))); tests_(); }, lost);
  col("tests", l => { tests = l; }); col("tries", l => { tries = l; });
  const one = (name, set) => db.doc("state/" + name).onSnapshot(s => { if (s.exists) { set(s.data()); limits(); tests_(); } }, () => {});
  one("rules", d => { rules = d; }); one("daily", d => { daily = d; }); one("ig", d => { ig = d; });
  db.doc("state/me").get().then(s => { if (s.exists) { me = s.data(); results(); } }).catch(() => {});
  db.collection("hooks").onSnapshot(q => { mine = q.docs.map(d => ({ slot: [1], ty: [], ...d.data(), id: d.id, own: true })); menus(); bank(); paint(); }, lost);
}
/* The Create tab hands a finished draft over here, so there is one plan, not two. */
window.VVMPlan = {
  open(fields, go = true) {
    keepUndo();
    const next = { ...defaults(), ...Object.fromEntries(ALL.map(k => [k, ""])), loops: {}, care: [], gate: [] };
    for (const k in fields) if ((k in next || k === "made" || k === "decisions") && fields[k] != null) next[k] = fields[k];
    for (const k of ["h1", "h2", "h3"]) next[k + "id"] = "";
    a = next; planId = ""; fill(); changed(); if (go) location.hash = "plan";
  },
  save: () => $("keep").onclick()
};
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
