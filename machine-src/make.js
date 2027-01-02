{
/* The Make yours tab: study a video on this device, take three decisions, ask an AI the visitor chose, show the result. */
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const OR = "https://openrouter.ai", KEY = "vvm-openrouter", HOLD = "vvm-make", LAST = "vvm-last";
const box = (s, k, v) => { try { return v === undefined ? s.getItem(k) : v === null ? s.removeItem(k) : (s.setItem(k, v), true); } catch (e) { return null; } };
const clock = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
let job = { mode: "video", style: "clock", source: "me", type: "howto", secs: 45, story: "", who: "", cta: "", words: "", pace: null, sheet: "" };
let plan = null, running = null, studying = 0, claude = null;

/* ---------- 1. study the video, on this device ---------- */
const wait = (v, ev, ms) => new Promise((ok, no) => { const t = setTimeout(() => done(no, new Error("slow")), ms), a = () => done(ok), b = () => done(no, new Error("unreadable")); function done(f, x) { clearTimeout(t); v.removeEventListener(ev, a); v.removeEventListener("error", b); f(x); } v.addEventListener(ev, a); v.addEventListener("error", b); });
async function study(file) {
  const mine = ++studying, say = t => { if (mine === studying) $("m-say").textContent = t; };
  if (!file) return;
  if (!/^video\//.test(file.type) && !/\.(mp4|mov|webm|m4v)$/i.test(file.name)) return say("That isn't a video. Try an MP4, MOV or WebM file.");
  say("Opening the video"); $("m-stills").replaceChildren(); $("m-pace").textContent = ""; job.pace = null; job.sheet = ""; job.cuts = []; $("m-video").classList.remove("got"); model(); ready();
  const v = el("video", { muted: true, playsInline: true, preload: "auto" }), url = URL.createObjectURL(file);
  try {
    const open = wait(v, "loadeddata", 20000); v.src = url; v.load(); await open;
    let D = v.duration; if (!isFinite(D)) { const w = wait(v, "durationchange", 8000); v.currentTime = 1e7; await w; D = v.duration; }
    if (!v.videoWidth || !(D > 1)) throw new Error("unreadable");
    const T = Math.min(D, 180), n = Math.min(160, Math.max(24, Math.ceil(T * 4))), step = T / n, W = 24, H = 32;
    const small = el("canvas", { width: W, height: H }).getContext("2d", { willReadFrequently: true });
    const times = [0, 1, 3].filter(t => t < T * .5), rest = 12 - times.length, from = times[times.length - 1];
    for (let i = 1; i <= rest; i++) times.push(from + (T - .15 - from) * i / rest);
    const cw = v.videoWidth >= v.videoHeight ? 380 : 270, ch = Math.round(cw * v.videoHeight / v.videoWidth), bar = 30;
    const sheet = el("canvas", { width: cw * 4, height: (ch + bar) * 3 }), S = sheet.getContext("2d"); S.fillStyle = "#101113"; S.fillRect(0, 0, sheet.width, sheet.height);
    let last = null, next = 0; const at = [], diff = [], shown = [];
    for (let i = 0; i < n; i++) {
      if (mine !== studying) return;
      const t = Math.min(i * step, T - .05);
      if (Math.abs(v.currentTime - t) > .001) { const w = wait(v, "seeked", 6000); v.currentTime = t; await w; }
      small.drawImage(v, 0, 0, W, H); const px = small.getImageData(0, 0, W, H).data, g = new Float32Array(W * H * 3);
      for (let k = 0, m = 0; k < px.length; k += 4) { g[m++] = px[k]; g[m++] = px[k + 1]; g[m++] = px[k + 2]; }
      let d = 0; if (last) { for (let k = 0; k < g.length; k++) d += Math.abs(g[k] - last[k]); d /= g.length * 255; }
      last = g; at.push(t); diff.push(d);
      while (next < times.length && t + step / 2 >= times[next]) {
        const c = el("canvas", { width: cw, height: ch }); c.getContext("2d").drawImage(v, 0, 0, cw, ch);
        const x = next % 4 * cw, y = Math.floor(next / 4) * (ch + bar); S.drawImage(c, x, y + bar); S.fillStyle = "#fff"; S.font = "600 20px Arial"; S.fillText(t.toFixed(1) + " s", x + 8, y + 21); S.fillStyle = "#101113";
        shown.push([t, c]); next++;
      }
      if (i % 6 === 0) say("Studying it: " + Math.round(100 * i / n) + "%");
    }
    const cuts = findCuts(at, diff);
    job.pace = pacing(T, cuts); job.cuts = cuts; job.shape = v.videoWidth / v.videoHeight; job.sheet = sheet.toDataURL("image/jpeg", .72);
    stills(); say(D > 180 ? "Done. Only the first 3 minutes were studied." : "Done. The video itself stays on this device."); hold(); ready();
  } catch (e) {
    say(e.message === "slow" ? "The video took too long to read. Try a shorter copy." : "This browser can't read that video. iPhone videos often need the \"Most Compatible\" camera setting. An MP4 works best.");
  } finally { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(url); }
}
function stills() {
  const p = job.pace; if (!p) return;
  /* The sheet is a 4 by 3 grid with a 30px label strip above each still. */
  const cw = job.shape >= 1 ? 380 : 270, ch = Math.round(cw / (job.shape || .5625));
  $("m-stills").replaceChildren(...Array.from({ length: 12 }, (_, i) => { const f = el("figure", { role: "img", ariaLabel: "Still " + (i + 1) + " of 12" }); f.style.aspectRatio = cw + "/" + (ch + 30); f.style.backgroundImage = "url(" + job.sheet + ")"; f.style.backgroundPosition = i % 4 / 3 * 100 + "% " + Math.floor(i / 4) / 2 * 100 + "%"; return f; }));
  $("m-video").classList.add("got"); model();
}
function pace(p) {
  $("m-pace").textContent = p.secs + " seconds, about " + p.shots + (p.shots === 1 ? " shot" : " shots, a new one every " + p.each + " seconds") + ". " + (p.early ? p.early + (p.early === 1 ? " cut" : " cuts") + " in the first 3 seconds." : "No cut in the first 3 seconds.");
}
/* The model's timeline: real cuts when there's a video, the named beats when it's a style. */
function strip(box, parts) { box.replaceChildren(...parts.map(([n, size, t]) => { const i = el("i", { title: t, textContent: n }); i.style.flex = size + " 1 0"; return i; })); }
function model() {
  if (job.mode === "style") { const s = STYLES.find(x => x.id === job.style); strip($("m-model"), s.beats.map(b => ["", 1, b])); $("m-pace").textContent = s.beats.join(". ") + "."; return; }
  const p = job.pace; if (!p) { $("m-model").replaceChildren(); $("m-pace").textContent = "Every cut in your video shows up here."; return; }
  const at = [0, ...(job.cuts || []), p.secs]; strip($("m-model"), at.slice(1).map((t, i) => ["", Math.max(.2, t - at[i]), clock(at[i]) + " to " + clock(t)])); pace(p);
}
const drop = $("m-drop"), file = $("m-file");
file.onchange = () => { study(file.files[0]); file.value = ""; };
for (const ev of ["dragenter", "dragover"]) drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); });
for (const ev of ["dragleave", "drop"]) drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); });
drop.addEventListener("drop", e => study(e.dataTransfer.files[0]));
for (const ev of ["dragover", "drop"]) addEventListener(ev, e => e.preventDefault());

/* ---------- choices ---------- */
function mode(m) { job.mode = m; for (const b of $("m-mode").children) b.setAttribute("aria-pressed", String(b.dataset.m === m)); $("m-video").hidden = m !== "video"; $("m-style").hidden = m !== "style"; $("m-said").hidden = m !== "video"; model(); hold(); ready(); }
for (const b of $("m-mode").children) b.onclick = () => mode(b.dataset.m);
$("m-style").replaceChildren(...STYLES.map(s => { const b = el("button", { type: "button" }, el("b", { textContent: s.n }), el("span", { textContent: s.d })); b.dataset.s = s.id; b.onclick = () => { job.style = s.id; job.type = s.type; pick(); model(); hold(); ready(); }; return b; }));
function pick() { for (const b of $("m-style").children) b.setAttribute("aria-pressed", String(b.dataset.s === job.style)); $("m-type").value = job.type; }
for (const k in TYPES) $("m-type").append(new Option(TYPES[k], k));
for (const k in SOURCES) $("m-source").append(new Option(SOURCES[k], k));
$("m-ideas").replaceChildren(...IDEAS.map(i => { const b = el("button", { type: "button", className: "sm", textContent: i.n }); b.onclick = () => {
  if (job.story.trim() && !IDEAS.some(x => x.story === job.story)) { $("m-need").textContent = "Your own story is already in the box. Clear it first to use an idea."; $("m-idea-h").textContent = "Your own story is already there. Clear the box to use one of these."; return; }
  job.story = i.story; job.type = i.type; $("m-story").value = i.story; pick(); hold(); ready(); $("m-idea-h").textContent = "Now fill in the [brackets] with what really happened."; $("m-story").focus(); }; return b; }));
const FIELDS = { story: "m-story", type: "m-type", source: "m-source", secs: "m-secs", who: "m-who", cta: "m-cta", words: "m-words" };
for (const k in FIELDS) $(FIELDS[k]).addEventListener("input", e => { job[k] = k === "secs" ? Math.min(180, Math.max(8, +e.target.value || 45)) : e.target.value; hold(); ready(); });
function paint() { for (const k in FIELDS) $(FIELDS[k]).value = job[k]; pick(); mode(job.mode); if (job.pace) { stills(); $("m-say").textContent = "Your video is still here."; } }
/* The OpenRouter sign-in leaves this page, so the stills and answers wait in this tab. */
let t0 = 0; function hold() { clearTimeout(t0); t0 = setTimeout(keep, 300); }
function keep() { box(sessionStorage, HOLD, JSON.stringify(job)); }
function missing() {
  if (job.mode === "video" && !job.pace) return ["Drop in a video first, or pick a style", "m-drop"];
  if (job.story.trim().length < 15) return ["Decision 1: say what your video is about", "m-story"];
  if (IDEAS.some(i => i.story === job.story)) return ["Decision 1: fill in the [brackets] with what really happened", "m-story"];
  if (!job.who.trim()) return ["Decision 3: say who it's for", "m-who"];
  if (!job.cta.trim()) return ["Decision 3: say what they should do next", "m-cta"];
  return null;
}
function ready() { const m = missing(), d = [job.story.trim().length >= 15 && !IDEAS.some(i => i.story === job.story), true, !!(job.who.trim() && job.cta.trim())]; ["m-d1", "m-d2", "m-d3"].forEach((id, i) => $(id).classList.toggle("done", d[i])); $("m-need").textContent = m ? m[0] : "Ready when you are"; }
const stop = () => { const m = missing(); if (!m) return false; $("m-need").textContent = m[0]; const f = $(m[1]); f.scrollIntoView({ block: "center" }); (f.matches("textarea,input") ? f : file).focus({ preventScroll: true }); return true; };
const full = () => ({ ...job, typeName: TYPES[job.type] });

/* ---------- 2. the visitor's own AI ---------- */
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rand = n => b64(crypto.getRandomValues(new Uint8Array(n)));
async function connect() {
  keep();
  const verifier = rand(48), state = rand(16), challenge = b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  if (!box(sessionStorage, "vvm-pkce", JSON.stringify({ verifier, state }))) { $("m-ai").textContent = "Your browser is blocking storage, so connecting won't work here. Use the copy button."; return; }
  location.href = OR + "/auth?" + new URLSearchParams({ callback_url: location.origin + location.pathname, code_challenge: challenge, code_challenge_method: "S256", state, key_label: "Viral Video Machine" });
}
async function comeBack() {
  const q = new URLSearchParams(location.search), code = q.get("code"); if (!code) return;
  const was = JSON.parse(box(sessionStorage, "vvm-pkce") || "null"); box(sessionStorage, "vvm-pkce", null);
  history.replaceState(null, "", location.pathname + "#make");
  if (!was || q.get("state") !== was.state) { $("m-ai").textContent = "That sign-in didn't start here, so it was ignored. Try connecting again."; return; }
  $("m-ai").textContent = "Finishing the connection";
  try {
    const r = await fetch(OR + "/api/v1/auth/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, code_verifier: was.verifier, code_challenge_method: "S256" }) });
    const d = await r.json(); if (!r.ok || !d.key) throw 0; box(localStorage, KEY, d.key); link();
  } catch (e) { $("m-ai").textContent = "OpenRouter didn't finish the connection. Try again."; }
}
function link() {
  const on = !!box(localStorage, KEY);
  $("m-connect").textContent = on ? "Disconnect" : "Connect OpenRouter, free"; $("m-go").hidden = !on && !claude;
  $("m-connect").className = on || claude ? "sm" : "go";
  $("s-ai").className = "ai" + (on || claude ? " on" : ""); $("s-ai").lastElementChild.textContent = claude ? "Using your Claude" : on ? "OpenRouter connected" : "AI not connected";
  $("m-ai").textContent = claude ? "Preview: using your own Claude plan." : on ? "Connected to your OpenRouter account. Only free models are used." : "A free OpenRouter account gives you 50 free requests a day.";
}
$("m-connect").onclick = () => { if (box(localStorage, KEY)) { box(localStorage, KEY, null); link(); $("m-ai").textContent = "Disconnected here. To cancel the key for good, delete it in your OpenRouter settings."; } else connect(); };
const WHY = { 401: "Your OpenRouter connection has expired. Disconnect, then connect again.", 402: "OpenRouter says this account needs credit. Free models shouldn't, so try again or use the copy button.", 404: "No free model would take this. In OpenRouter, open Settings, then Privacy, and allow free models. They may train on what you send.", 413: "That was too big to send. Try a shorter video.", 429: "The free models are busy or you've used today's free requests. Wait a minute, or use the copy button." };
async function openrouter(text, image, signal) {
  const m = await fetch(OR + "/api/v1/models", { signal }).then(r => r.json()), models = freeModels(m.data, !!image);
  if (!models.length) throw new Error("No free model is available right now. Use the copy button instead.");
  const r = await fetch(OR + "/api/v1/chat/completions", { method: "POST", signal, headers: { Authorization: "Bearer " + box(localStorage, KEY), "Content-Type": "application/json", "X-Title": "Viral Video Machine" },
    body: JSON.stringify({ models, max_tokens: 6000, temperature: .7, messages: [{ role: "user", content: image ? [{ type: "text", text }, { type: "image_url", image_url: { url: image } }] : text }] }) });
  const d = await r.json().catch(() => ({})), code = r.ok ? d.error?.code : r.status;
  if (code) throw new Error(WHY[code] || "OpenRouter had a problem. Try again in a minute.");
  return { text: d.choices?.[0]?.message?.content || "", by: d.model || models[0] };
}
async function viaClaude(text, image, signal) {
  const images = image && (await claude.limits()).images ? [blob(image)] : undefined;
  const r = await claude(text, { signal, images }); return { text: r.text, by: "Claude" };
}
const blob = u => { const s = atob(u.split(",")[1]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: "image/jpeg" }); };
$("m-go").onclick = async () => {
  if (running) { running.abort(); return; }
  if (stop()) return;
  const sheet = job.mode === "video" ? job.sheet : "", text = prompt(full(), sheet ? "sheet" : "style"), c = running = new AbortController(), began = Date.now();
  const tick = setInterval(() => { $("m-need").textContent = "Writing your version, " + Math.round((Date.now() - began) / 1000) + " seconds"; }, 1000), limit = setTimeout(() => c.abort("slow"), 180000);
  $("m-go").textContent = "Stop"; $("m-need").textContent = "Writing your version";
  let end = "Done. It's below.";
  try { const r = await (claude ? viaClaude : openrouter)(text, sheet, c.signal); show(parse(r.text), r.by); }
  catch (e) { end = c.signal.aborted ? c.signal.reason === "slow" ? "That took over 3 minutes, so it was stopped. Try again." : "Stopped." : e instanceof TypeError ? "Couldn't reach OpenRouter. Check your connection." : e.message || "That didn't work. Try again."; }
  clearInterval(tick); clearTimeout(limit); running = null; $("m-go").textContent = "Make it mine"; $("m-need").textContent = end;
};
const say = (b, t) => { const was = b.dataset.t ||= b.textContent; b.textContent = t; setTimeout(() => { b.textContent = was; }, 1800); };
$("m-copy").onclick = e => {
  if (stop()) return; const b = e.currentTarget, t = prompt(full(), job.mode === "video" ? "video" : "style");
  navigator.clipboard.writeText(t).then(() => { say(b, "Copied"); $("m-paste").open = true; $("m-need").textContent = job.mode === "video" ? "Paste it into your AI and attach the same video. Gemini can watch video. If yours can't, attach screenshots." : "Paste it into your AI, then bring the answer back here."; })
    .catch(() => { $("m-paste").open = true; $("m-back").value = t; $("m-need").textContent = "Copying was blocked. The prompt is in the box below to copy by hand."; });
};
$("m-use").onclick = () => { try { show(parse($("m-back").value), "your AI"); $("m-need").textContent = "Done. It's below."; $("m-back").value = ""; } catch (e) { $("m-need").textContent = e.message + " Copy the whole answer, brackets included."; } };

/* ---------- 3. the result ---------- */
function script(p) { return p.shots.map(s => s.say).filter(Boolean).join("\n"); }
function sheetText(p) { return [p.title, "", "SCRIPT", script(p), "", "SHOTS", ...p.shots.map(s => clock(s.from) + " to " + clock(s.to) + "  SHOW: " + s.show + (s.text ? "  ON SCREEN: " + s.text : "") + (s.say ? "  SAY: " + s.say : "")), "", "OPENINGS TO TEST", ...p.openings.map((o, i) => i + 1 + ". " + o), "", "CHECK BEFORE FILMING", ...(p.check.length ? p.check : ["Nothing listed. Check every fact yourself."])].join("\n"); }
function show(p, by, quiet) {
  plan = p; box(localStorage, LAST, JSON.stringify({ p, by }));
  $("m-out").hidden = false; $("m-title").textContent = p.title || "Your version"; $("m-by").textContent = "Written by " + by + ". Check it before you film.";
  const end = Math.max(...p.shots.map(s => s.to), 1);
  $("m-line").replaceChildren(...p.shots.map(s => { const i = el("i", { title: clock(s.from) + " " + s.show }); i.style.flex = Math.max(.5, s.to - s.from) + " 1 0"; return i; }));
  $("m-len").textContent = p.shots.length + " shots in " + Math.round(end) + " seconds";
  const fill = t => el("span", {}, ...String(t).split(/(\[[^\]]+\])/).map(x => /^\[/.test(x) ? el("mark", { textContent: x }) : x));
  $("m-shots").replaceChildren(...p.shots.map(s => el("li", {}, el("b", { textContent: clock(s.from) }), el("div", {}, s.say ? el("p", { className: "say" }, fill(s.say)) : null, el("p", { className: "mute" }, fill(s.show)), s.text ? el("p", { className: "mute" }, "On screen: ", fill(s.text)) : null))));
  const list = (id, l) => { $(id).replaceChildren(...l.map(x => el("li", {}, fill(x)))); $(id).parentElement.hidden = !l.length; };
  list("m-why", p.why); list("m-open", p.openings); list("m-check", p.check);
  const same = job.words ? copied(job.words, script(p) + "\n" + p.openings.join("\n")) : [];
  $("m-same").hidden = !job.words; $("m-same").className = same.length ? "warnl" : "mute";
  $("m-same").textContent = same.length ? "Too close to the original. Reword: \"" + same.slice(0, 3).join("\", \"") + "\"" : "No run of 6 words matches the original you pasted.";
  if (!quiet) $("m-out").scrollIntoView({ block: "start" });
}
const fields = p => ({ topic: p.title, type: job.type, secs: Math.min(180, Math.max(8, Math.round(Math.max(...p.shots.map(s => s.to)) || job.secs))), who: job.who, h1: p.hook1, h2: p.hook2, h3: p.hook3, about: p.about, obstacle: p.obstacle, turn: p.turn, reveal: p.reveal, proof: p.proof, frame: p.frame, tip: p.tip, cta: p.ask || job.cta, format: SOURCES[job.source],
  made: { shots: p.shots, openings: p.openings, check: p.check }, decisions: { story: job.story, video: TYPES[job.type] + ", " + SOURCES[job.source], audience: job.who + " / " + job.cta } });
$("m-plan").onclick = () => window.VVMPlan.open(fields(plan));
$("m-all").onclick = e => navigator.clipboard.writeText(sheetText(plan)).then(() => say($("m-all"), "Copied")).catch(() => say($("m-all"), "Copying was blocked"));

/* ---------- backup, because browsers clear saved data ---------- */
$("b-save").onclick = () => {
  const s = window.VVMStore; if (!s) return; const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(s.dump(), null, 1)], { type: "application/json" })), download: "viral-video-machine-backup.json" });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $("b-note").textContent = "Backup saved to your downloads.";
};
$("b-load").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const n = window.VVMStore.restore(JSON.parse(await f.text())); $("b-note").textContent = n + " items loaded. Reloading"; setTimeout(() => location.reload(), 700); } catch (x) { $("b-note").textContent = x instanceof SyntaxError ? "That file isn't a backup from this page." : x.message; } };

/* ---------- start ---------- */
try { const s = JSON.parse(box(sessionStorage, HOLD) || "null"); if (s) job = { ...job, ...s }; } catch (e) {}
paint(); link(); comeBack();
try { const l = JSON.parse(box(localStorage, LAST) || "null"); if (l?.p?.shots) show(l.p, l.by, true); } catch (e) {}
window.claude?.use?.("sample").then(s => { if (s) { claude = s; link(); } }).catch(() => {});
}
