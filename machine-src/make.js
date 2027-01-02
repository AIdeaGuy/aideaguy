{
/* The Create tab: study a video on this device, take three decisions, ask an AI the visitor chose, show the result. */
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const OR = "https://openrouter.ai", KEY = "vvm-openrouter", HOLD = "vvm-make", LAST = "vvm-last";
const box = (s, k, v) => { try { return v === undefined ? s.getItem(k) : v === null ? s.removeItem(k) : (s.setItem(k, v), true); } catch (e) { return null; } };
const clock = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
let job = { mode: "mix", mix: "day", open: "o-clock7", twist: "fail", dream: "see", style: "clock", keep: "bigger", source: "life", inside: "", caps: "big", spot: "top", joint: "but", stakes: "auto", friction: "auto", lead: "ask", sound: "beat", end: "next", type: "series", secs: 30, story: "", who: "", cta: ENDINGS[1].cta, words: "", trend: "", pace: null, sheet: "", unread: false, link: null, useBook: true };
let book = {}, pair = {}, sent = null, plan = null, running = null, studying = 0, claude = null;

/* ---------- 1. study the video, on this device ---------- */
const wait = (v, ev, ms) => new Promise((ok, no) => { const t = setTimeout(() => done(no, new Error("slow")), ms), a = () => done(ok), b = () => done(no, new Error("unreadable")); function done(f, x) { clearTimeout(t); v.removeEventListener(ev, a); v.removeEventListener("error", b); f(x); } v.addEventListener(ev, a); v.addEventListener("error", b); });
async function study(file) {
  const mine = ++studying, say = t => { if (mine === studying) $("m-say").textContent = t; };
  if (!file) return;
  unlink();
  if (!/^video\//.test(file.type) && !/\.(mp4|mov|webm|m4v)$/i.test(file.name)) return say("That isn't a video. Try an MP4, MOV or WebM file.");
  say("Opening the video"); $("m-stills").replaceChildren(); $("m-pace").textContent = ""; job.pace = null; job.sheet = ""; job.cuts = []; job.unread = false; $("m-video").classList.remove("got"); model(); ready();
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
    job.unread = true; hold();
    say(e.message === "slow" ? "The video took too long to read. Try a shorter copy." : "This browser can't read that video. iPhone videos often need the \"Most Compatible\" camera setting. An MP4 works best.");
  } finally { v.removeAttribute("src"); v.load(); URL.revokeObjectURL(url); }
}
function stills() {
  const p = job.pace; if (!p) return;
  /* The sheet is a 4 by 3 grid with a 30px label strip above each still. */
  const cw = job.shape >= 1 ? 380 : 270, ch = Math.round(cw / (job.shape || .5625));
  $("m-stills").replaceChildren(...Array.from({ length: 12 }, (_, i) => { const f = el("figure", { role: "img", ariaLabel: "Still " + (i + 1) + " of 12" }); f.style.aspectRatio = cw + "/" + (ch + 30); f.style.backgroundImage = "url(" + job.sheet + ")"; f.style.backgroundPosition = i % 4 / 3 * 100 + "% " + Math.floor(i / 4) / 2 * 100 + "%"; return f; }));
  $("m-video").classList.add("got"); tidy(); model();
}
function pace(p) {
  $("m-pace").textContent = p.secs + " seconds, about " + p.shots + (p.shots === 1 ? " shot" : " shots, a new one every " + p.each + " seconds") + ". " + (p.early ? p.early + (p.early === 1 ? " cut" : " cuts") + " in the first 3 seconds." : "No cut in the first 3 seconds.");
}
/* The model's timeline: real cuts when there's a video, the named beats when it's a style. */
function strip(box, parts) { box.replaceChildren(...parts.map(([n, size, t]) => { const i = el("i", { title: t, textContent: n }); i.style.flex = size + " 1 0"; return i; })); }
function model() {
  if (job.mode === "mix") return;
  const p = job.pace; if (!p) { $("m-model").replaceChildren(); $("m-pace").textContent = ""; return; }
  const at = [0, ...(job.cuts || []), p.secs]; strip($("m-model"), at.slice(1).map((t, i) => ["", Math.max(.2, t - at[i]), clock(at[i]) + " to " + clock(t)])); pace(p);
}
const drop = $("m-drop"), file = $("m-file");
file.onchange = () => { study(file.files[0]); file.value = ""; };
for (const ev of ["dragenter", "dragover"]) drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add("over"); });
for (const ev of ["dragleave", "drop"]) drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove("over"); });
drop.addEventListener("drop", e => study(e.dataTransfer.files[0]));
for (const ev of ["dragover", "drop"]) addEventListener(ev, e => e.preventDefault());

/* ---------- a pasted link: shown with the site's own player, never downloaded ---------- */
const DO = {
  YouTube: ["Copy the prompt below and paste it into Gemini, which can read YouTube links.", "Using another AI? On YouTube, open the description, tap Show transcript, and paste the words in the box below."],
  TikTok: ["In TikTok, tap Share, then Save video.", "Add the saved video here to study every cut.", "No Save button? The creator turned it off. Type or paste what's said in the box below."],
  Instagram: ["In Instagram, tap Share, then Download.", "Add the saved video here to study every cut.", "No Download button? The creator turned it off. Type or paste what's said in the box below."]
};
function addLink(l) {
  studying++; Object.assign(job, { link: l, pace: null, sheet: "", cuts: [], unread: false }); $("m-url").value = ""; $("m-stills").replaceChildren(); $("m-video").classList.remove("got"); $("m-say").textContent = l.site + " link added"; if (job.mode !== "video") mode("video"); linked(); model(); hold(); ready();
}
function unlink() { job.link = null; linked(); }
function linked() {
  const l = job.link; $("m-link").hidden = !l; $("m-video").classList.toggle("haslink", !!l); $("m-player").replaceChildren(); tidy(); if (!l) return;
  const src = l.id && (l.site === "YouTube" ? "https://www.youtube-nocookie.com/embed/" + l.id : l.site === "TikTok" ? "https://www.tiktok.com/player/v1/" + l.id : "");
  $("m-player").append(src ? el("iframe", { src, title: l.site + " video", allow: "encrypted-media; picture-in-picture; fullscreen", referrerPolicy: "strict-origin-when-cross-origin" }) : el("a", { href: l.url, target: "_blank", rel: "noopener", textContent: "Open it on " + l.site }));
  $("m-player").className = l.site === "TikTok" && src ? "tall" : ""; $("m-saved").hidden = l.site === "YouTube";
  $("m-linkh").textContent = l.site === "YouTube" ? "Got it. Two ways to use it" : "Save it first to study every cut"; $("m-linkdo").replaceChildren(...DO[l.site].map(t => el("li", { textContent: t })));
}
$("m-unlink").onclick = () => { unlink(); $("m-say").textContent = ""; model(); hold(); ready(); $("m-url").focus(); };
$("m-url").oninput = e => { const t = e.target.value.trim(), l = videoLink(t); if (l) addLink(l); else $("m-say").textContent = t.length > 12 && /[./]/.test(t) ? "That doesn't look like a link to one TikTok, YouTube or Instagram video." : ""; };
/* Paste a video file or a link anywhere on the tab. */
addEventListener("paste", e => {
  if ($("v-make").hidden || e.target.closest?.("input,textarea")) return;
  const f = [...(e.clipboardData?.files || [])].find(x => /^video\//.test(x.type)), l = videoLink(e.clipboardData?.getData("text"));
  if (f) { mode("video"); study(f); } else if (l) addLink(l);
});
$("m-onlywords").onclick = () => { job.only = true; tidy(); $("m-words").focus(); };

/* ---------- the board: tap parts you recognize, hear them, see them play ---------- */
// The look comes right after the whole video, because it decides what the later steps show.
const PARTS = {
  mix: ["Whole video", "Tap one you'd stop scrolling for", () => MIXES, "Next: the look"],
  source: ["Look", "What should people see?", () => Object.keys(SOURCES).map(id => ({ id, n: LOOKS[id][0], d: LOOKS[id][1] })), "Next: the captions"],
  caps: ["Captions", "How much should they read?", () => options("caps", job), "Next: the opening"],
  open: ["Opening", "Which first line would make you stay?", () => options("open", job), "Next: leave it open"],
  twist: ["Left open", "What would you need to find out?", () => options("twist", job), "Next: what they get"],
  dream: ["What they get", "Why is it worth staying for?", () => options("dream", job), "Next: the story"],
  style: ["Story", "How should it unfold?", () => options("style", job), "Next: keep them there"],
  keep: ["The middle", "What keeps you there halfway through?", () => options("keep", job), "Next: the sound"],
  sound: ["Sound", "Tap one to hear it", () => options("sound", job), "Next: the ending"],
  end: ["Ending", "What should they do when it's over?", () => options("end", job), "Next: make it yours"]
};
const LOOKS = { me: ["You, straight to camera", ""], life: ["You, out and about", ""], faceless: ["Faceless", "You're never on screen"], pip: ["Picture in picture", "You, small, in the corner"], split: ["Split screen", "Two things at once"], frame: ["Frame in frame", "A picture inside the picture"], hybrid: ["Hybrid", "It cuts between two looks"], ai: ["An AI character", "Always labeled as AI"] };
const sceneOf = (source, inside) => { const f = follow({ source, inside }).find(x => x.k === "inside"); return scene(f ? source + "-" + f.pick.id : source); };
const seen = id => BANK.find(b => b.id === id), views = n => n >= 1e6 ? +(n / 1e6).toFixed(1) + "M" : Math.round(n / 1e3) + "K";
const part = (list, id) => list.find(x => x.id === id) || list[0];
const openT = () => seen(part(OPENS, job.open).id).t, parts = () => ({ open: { t: openT() }, twist: part(TWISTS, job.twist), dream: part(DREAMS, job.dream), keep: part(KEEPS, job.keep), sound: part(SOUNDS, job.sound), end: part(ENDINGS, job.end) });
const LAYER = ["open", "twist", "dream"], LAYERS = { open: [["open", "1. Stop them"], ["twist", "2. Leave it open"], ["dream", "3. What they get"]], style: [["style", "The story"], ["keep", "Halfway, keep them there"]], source: [["source", "The look"], ["caps", "Captions"]] }, top = k => LAYER.includes(k) ? "open" : k === "keep" ? "style" : k === "caps" ? "source" : k;
const FULL = ["open", "twist", "dream", "style", "keep", "source", "inside", "caps", "spot", "sound", "end"];
const art = (cls, html, ...kids) => { const a = el("span", { className: "art " + cls }); a.innerHTML = html || ""; a.append(...kids); return a; }; // html is only ever our own drawings
const scene = id => '<svg viewBox="0 0 90 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + SCENES[id] + "</svg>";
let tab = "mix";
function tile(k, x) {
  const b = el("button", { type: "button", className: "tile" }); b.dataset.id = x.id; let a, d = x.d;
  if (k === "mix") a = art("pic", sceneOf(x.source, x.inside), el("i", { textContent: x.c }));
  else if (k === "open") { const s = seen(x.id); a = art("line", "", el("i", { textContent: s.ex && !s.para ? "“" + s.ex + "”" : s.ex || s.t })); d = s.v ? "A real one got " + views(s.v) + " views" : "Our idea, not tested yet"; }
  else if (k === "twist" || k === "dream" || k === "keep") a = art("line", "", el("i", { textContent: x.ex }));
  else if (k === "style") a = art("beats", "", ...x.beats.map(t => el("i", { textContent: t })));
  else if (k === "source") a = art("pic", sceneOf(x.id, job.source === x.id ? job.inside : ""));
  else if (k === "caps") a = art("pic cap-" + x.id, sceneOf(job.source, job.inside), x.id === "none" ? "" : el("i", { textContent: { big: "WAIT", medium: "Wait for it", small: "And then I saw what was under it", tag: "My garage, 6 AM" }[x.id] }));
  else if (k === "sound") a = art("wave w-" + x.id, "", ...Array.from({ length: 13 }, () => el("i")));
  else a = art("line last", "", el("i", { textContent: x.cta }));
  b.append(a, el("b", { textContent: x.n }), d ? el("span", { textContent: d }) : ""); b.onclick = () => choose(k, x); return b;
}
const refit = () => { const m = settle(job).map(k => PARTS[k][0].toLowerCase()); $("b-swap").textContent = m.length ? "Changed to fit this look: " + m.join(", ") + "." : ""; };
function choose(k, x) {
  if (k === "mix") { for (const f of FULL) job[f] = x[f]; job.mix = x.id; } else { job[k] = x.id; job.mix = ""; }
  if (k === "mix" || k === "style") job.type = part(STYLES, job.style).type;
  if (k === "mix" || k === "end") { if (!job.cta.trim() || ENDINGS.some(e => e.cta === job.cta)) job.cta = part(ENDINGS, job.end).cta; }
  if (k === "source") job.inside = "";
  refit();
  if (k === "sound") playSound(x.id);
  paint(); tabOf(k).classList.add("done");
}
const tabOf = k => $("b-tabs").querySelector('[data-k="' + top(k) + '"]');
function board(fresh) {
  const now = { mix: job.mix ? part(MIXES, job.mix).n : "Your own mix", open: part(OPENS, job.open).n, twist: part(TWISTS, job.twist).n, dream: part(DREAMS, job.dream).n, style: part(STYLES, job.style).n, keep: part(KEEPS, job.keep).n, source: LOOKS[job.source][0], caps: part(CAPS, job.caps).n, sound: part(SOUNDS, job.sound).n, end: part(ENDINGS, job.end).n };
  for (const b of $("b-tabs").children) { const k = b.dataset.k; b.setAttribute("aria-pressed", String(b === tabOf(tab))); b.lastElementChild.textContent = now[k]; }
  const L = LAYERS[top(tab)]; $("b-layers").hidden = !L;
  if (L && $("b-layers").dataset.of !== top(tab)) { $("b-layers").dataset.of = top(tab); $("b-layers").setAttribute("aria-label", top(tab) === "open" ? "Three layers of the opening" : "The story and its middle"); $("b-layers").style.gridTemplateColumns = "repeat(" + L.length + ",minmax(0,1fr))"; $("b-layers").replaceChildren(...L.map(([k, t]) => { const b = el("button", { type: "button" }, el("small", { textContent: t }), el("b")); b.dataset.k = k; b.onclick = () => go(k); return b; })); }
  if (L) for (const b of $("b-layers").children) { b.setAttribute("aria-pressed", String(b.dataset.k === tab)); b.lastElementChild.textContent = now[b.dataset.k]; }
  if (fresh) { $("b-say").textContent = PARTS[tab][1]; $("b-next").textContent = PARTS[tab][3]; $("b-grid").replaceChildren(...PARTS[tab][2]().map(x => tile(tab, x))); $("b-grid").scrollLeft = 0; }
  for (const b of $("b-grid").children) b.setAttribute("aria-pressed", String(b.dataset.id === job[tab]));
  const F = follow(job), mine = F.filter(f => f.of === tab); $("b-more").hidden = !mine.length;
  $("b-more").replaceChildren(...mine.map(f => { const g = el("div", { role: "group", ariaLabel: f.ask }, el("b", { textContent: f.ask })), r = el("div", { className: "opts" }); g.append(r); r.append(...f.list.map(x => { const b = el("button", { type: "button", textContent: x.n }); b.dataset.f = f.k + "-" + x.id; b.setAttribute("aria-pressed", String(x === f.pick)); b.onclick = () => { job[f.k] = x.id; job.mix = ""; refit(); paint(); $("b-more").querySelector('[data-f="' + b.dataset.f + '"]')?.focus({ preventScroll: true }); }; return b; })); return g; }));
  if (tab === "source") for (const b of $("b-grid").children) b.querySelector("svg").outerHTML = sceneOf(b.dataset.id, b.dataset.id === job.source ? job.inside : "");
  const got = k => F.find(f => f.k === k)?.pick; now.source += got("inside") ? ", " + got("inside").n.toLowerCase() : ""; now.caps += got("spot") ? ", " + got("spot").n.toLowerCase() : "";
  $("b-cap").dataset.cap = job.caps; $("b-cap").dataset.spot = got("spot")?.id || "";
  $("b-scene").innerHTML = sceneOf(job.source, job.inside); $("b-list").replaceChildren(...["source", "open", "style", "sound", "end"].map(k => el("li", {}, el("span", { textContent: PARTS[k][0] }), " " + (k === "open" ? LAYER.map(l => now[l]).join(", then ") : k === "style" ? now.style + ". Halfway: " + now.keep : k === "source" ? now.source + ". Captions: " + now.caps.toLowerCase() : now[k]))));
  beat = 0; frame();
}
function go(k) { tab = k; $("b-swap").textContent = ""; board(true); }
$("b-tabs").append(...Object.entries(PARTS).filter(([k]) => top(k) === k).map(([k, p]) => { const b = el("button", { type: "button" }, el("small", { textContent: p[0] }), el("b")); b.dataset.k = k; b.onclick = () => go(k); return b; }));
$("b-skip").onclick = () => { $("m-story").scrollIntoView({ block: "center" }); $("m-story").focus({ preventScroll: true }); };
$("b-next").onclick = () => { const K = Object.keys(PARTS), i = K.indexOf(tab); tabOf(tab).classList.add("done"); if (i < K.length - 1) { go(K[i + 1]); tabOf(tab).scrollIntoView({ block: "nearest", inline: "center" }); } else { $("m-story").scrollIntoView({ block: "center" }); $("m-story").focus({ preventScroll: true }); } };
$("b-mix").onclick = () => { const r = l => l[Math.floor(Math.random() * l.length)]; job.source = r(Object.keys(SOURCES)); job.inside = r(INSIDE[job.source]?.[1] || [{ id: "" }]).id; for (const k of ["open", "twist", "dream", "style", "keep", "caps", "sound"]) job[k] = r(options(k, job)).id; job.spot = r(["top", "middle", "low"]);  job.mix = ""; choose("end", r(ENDINGS)); job.type = part(STYLES, job.style).type; paint(); };
$("b-hear").onclick = () => { playSound(job.sound); beat = 0; frame(); };
$("b-own").onclick = () => mode("video"); $("b-back").onclick = () => mode("mix");
/* The little phone plays the parts in order: opening, story beats, ending. */
let beat = 0; const calm = matchMedia("(prefers-reduced-motion: reduce)");
const reel = () => [openT(), part(TWISTS, job.twist).ex, part(DREAMS, job.dream).ex, ...(job.style === "chain" ? beatsOf(job).slice(1).map(b => b === "Ask again" ? part(KEEPS, job.keep).ex : b) : [...beatsOf(job).slice(1, 3), part(KEEPS, job.keep).ex, ...beatsOf(job).slice(3)]), part(ENDINGS, job.end).cta];
function frame() { const all = reel(); if (beat >= all.length) beat = 0; if ($("b-segs").children.length !== all.length) $("b-segs").replaceChildren(...all.map(() => el("i"))); $("b-cap").textContent = all[beat]; $("b-topic").textContent = missing() ? "" : job.story.trim().slice(0, 60); $("b-cap").className = beat === 0 ? "first" : ""; [...$("b-segs").children].forEach((s, i) => s.classList.toggle("on", i <= beat)); }
setInterval(() => { if (calm.matches || document.hidden || job.mode !== "mix" || $("v-make").hidden) return; beat = (beat + 1) % reel().length; frame(); }, 1700);

/* Show a control once it has something to do. */
function tidy() {
  const v = job.mode === "video"; $("b-board").hidden = $("b-pv").hidden = v; $("m-bar").hidden = $("m-video").hidden = !v; if (!v) $("m-said").hidden = true;
  const has = job.pace || job.link;
  $("m-said").hidden = !v || !(has || job.only || job.words); $("m-skip").hidden = !!has || !!job.only || !!job.words; $("m-tl").hidden = !v || !job.pace && !(plan && !plan.sample);
  $("m-model").parentElement.hidden = !job.pace;
  $("m-vsum").textContent = job.secs + " seconds, " + TYPES[job.type].toLowerCase();
  $("m-whotip").textContent = vague(job.who) ? "That's still a crowd. Tap what they're stuck on, or name one person you know" : ""; for (const b of $("m-stuck").children) b.setAttribute("aria-pressed", String(job.who.trim().endsWith(b.textContent)));
  const q = encodeURIComponent(job.story.trim().slice(0, 80)); $("m-look").children[0].firstElementChild.href = "https://www.tiktok.com/search?q=" + q; $("m-look").children[2].firstElementChild.href = "https://trends.google.com/trends/explore?gprop=youtube&q=" + q;
}

/* ---------- choices ---------- */
$("m-stuck").append(...STUCK.map(t => { const b = el("button", { type: "button", className: "sm", textContent: t }); b.onclick = () => { job.who = $("m-who").value = narrow(job.who || (job.useBook && book.who) || "", t); tidy(); hold(); ready(); }; return b; }));
$("m-look").append(...[["https://www.tiktok.com/search", "Your topic on TikTok", "what's already working"], ["https://www.tiktok.com/csi", "TikTok's Creator Search Insights", "sign in, then tap Content gap. On a phone, search that name in the app"], ["https://trends.google.com/trends/explore", "Google Trends for YouTube", "what's rising"]].map(([href, t, d]) => el("li", {}, el("a", { href, target: "_blank", rel: "noopener", textContent: t }), ": " + d)));
$("m-ask").onclick = () => navigator.clipboard.writeText(gap(missing() ? "" : job.story, job.who)).then(() => { say($("m-ask"), "Copied"); $("m-asknote").textContent = "Paste it into your AI, then bring its answer back here."; }).catch(() => say($("m-ask"), "Copying was blocked"));
function mode(m) { job.mode = m; playSound.stop(); tidy(); model(); hold(); ready(); }
for (const k in TYPES) $("m-type").append(new Option(TYPES[k], k));
for (const k in SOURCES) $("m-source").append(new Option(SOURCES[k], k));
$("m-ideas").replaceChildren(...IDEAS.map(i => { const b = el("button", { type: "button", className: "sm", textContent: i.n }); b.onclick = () => {
  if (job.story.trim() && !IDEAS.some(x => x.story === job.story)) { $("m-need").textContent = "Your own story is already in the box. Clear it first to use an idea."; $("m-idea-h").textContent = "Your own story is already there. Clear the box to use one of these."; return; }
  job.story = i.story; job.type = i.type; $("m-story").value = i.story; $("m-type").value = i.type; hold(); ready(); $("m-idea-h").textContent = "Now fill in the [brackets] with what really happened."; $("m-story").focus(); }; return b; }));
const FIELDS = { story: "m-story", type: "m-type", source: "m-source", secs: "m-secs", who: "m-who", cta: "m-cta", words: "m-words", trend: "m-trend" };
for (const k in FIELDS) $(FIELDS[k]).addEventListener("input", e => { job[k] = k === "secs" ? Math.min(180, Math.max(8, +e.target.value || 45)) : e.target.value;
  if (k === "story" && videoLink(job.story)) { addLink(videoLink(job.story)); job.story = e.target.value = ""; $("m-need").textContent = "Link added. Now say what your own video is about"; tidy(); return; }
  if (k === "source") { job.mix = ""; job.inside = ""; upgrade(job); board(tab === "source"); } if (k !== "words") tidy(); hold(); ready(); });
function paint() { for (const k in FIELDS) $(FIELDS[k]).value = job[k]; board(!$("b-grid").children.length); mode(job.mode); linked(); if (job.pace) { stills(); $("m-say").textContent = "Your video is still here."; } }
/* The OpenRouter sign-in leaves this page, so the stills and answers wait in this tab. */
let t0 = 0; function hold() { clearTimeout(t0); t0 = setTimeout(keep, 300); }
function keep() { box(sessionStorage, HOLD, JSON.stringify(job)); }
function missing() {
  if (job.story.trim().length < 3) return ["Last thing: say what it's about", "m-story"];
  if (IDEAS.some(i => i.story === job.story)) return ["Fill in the [brackets] with what really happened", "m-story"];
  return null;
}
function ready() { const m = missing(); $("m-d1").classList.toggle("done", !m); $("m-need").textContent = m ? m[0] : "Ready when you are"; }
const stop = () => { const m = missing(); if (!m) return false; $("m-need").textContent = m[0]; const f = $(m[1]); f.scrollIntoView({ block: "center" }); f.focus({ preventScroll: true }); return true; };
const noted = () => job.useBook && bookLines(book).length > 0;
const full = () => ({ ...job, parts: parts(), cta: job.cta.trim() || part(ENDINGS, job.end).cta, typeName: TYPES[job.type], book: noted() ? book : null, who: job.who.trim() || (noted() ? book.who : "") || "" });
const how = copying => job.mode === "mix" ? "mix" : job.pace ? copying ? "video" : "sheet" : job.link && copying ? "link" : copying && job.unread ? "video" : "idea";
const mark = () => ({ book: noted(), for: JSON.stringify([job.story.trim(), job.mode, job.open, job.twist, job.dream, job.who.trim(), job.trend.trim(), job.style, job.keep, job.source, job.caps, follow(job).map(f => f.pick.id), job.sound, job.end, job.type, job.cta.trim(), job.secs]) });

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
  $("m-connect").textContent = on ? "Disconnect OpenRouter" : "Skip the copying: connect OpenRouter, free"; $("m-go").hidden = !on && !claude;
  $("m-copy").className = on || claude ? "" : "go"; $("m-connect").hidden = !!claude;
  $("s-ai").className = "ai" + (on || claude ? " on" : ""); $("s-ai").lastElementChild.textContent = claude ? "Using your Claude" : on ? "OpenRouter connected" : "Works with any AI";
  $("m-ai").textContent = claude ? "Preview: using your own Claude plan." : on ? "Connected to your OpenRouter account. Only free models are used." : "OpenRouter is one account for many AIs. A free one gives you 50 free requests a day.";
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
$("m-go").onclick = () => { if (running) return running.abort(); if (!stop()) { if (job.mode === "video" && job.link && !job.words.trim()) { $("m-need").textContent = job.link.site === "YouTube" ? "Your connected AI can't open links. Paste the transcript, or copy the prompt into Gemini" : "Your connected AI can't open links. Add the saved video or paste what's said"; $("m-words").focus(); return; } const h = how(); run(prompt(full(), h), h === "sheet" ? job.sheet : "", mark()); } };
async function run(text, sheet, tag) {
  if (running) return;
  sent = tag; $("m-need").scrollIntoView({ block: "nearest" });
  const c = running = new AbortController(), began = Date.now();
  const tick = setInterval(() => { $("m-need").textContent = "Writing your version, " + Math.round((Date.now() - began) / 1000) + " seconds"; }, 1000), limit = setTimeout(() => c.abort("slow"), 180000);
  $("m-go").textContent = "Stop"; $("m-need").textContent = "Writing your version";
  let end = "Done. It's below.";
  try { const r = await (claude ? viaClaude : openrouter)(text, sheet, c.signal); show(parse(r.text), r.by, false, tag); }
  catch (e) { end = c.signal.aborted ? c.signal.reason === "slow" ? "That took over 3 minutes, so it was stopped. Try again." : "Stopped." : e instanceof TypeError ? "Couldn't reach OpenRouter. Check your connection." : e.message || "That didn't work. Try again."; }
  clearInterval(tick); clearTimeout(limit); running = null; $("m-go").textContent = "Make it mine"; $("m-need").textContent = end;
}
const say = (b, t) => { const was = b.dataset.t ||= b.textContent; b.textContent = t; setTimeout(() => { b.textContent = was; }, 1800); };
$("m-copy").onclick = e => {
  if (stop()) return; const h = how(true); copyOut(prompt(full(), h), h, mark());
};
function copyOut(t, h, tag) {
  const b = $("m-copy"); sent = tag; b.className = ""; $("m-next").hidden = false; $("m-also").textContent = h === "video" ? " and attach the same video. Gemini can watch video. If yours can't, attach screenshots" : h === "link" && !job.words ? job.link.site === "YouTube" ? ". Gemini can read YouTube links" : ". If it can't open the link, give it the saved video" : "";
  navigator.clipboard.writeText(t).then(() => { say(b, "Copied"); $("m-need").textContent = "Copied. Two quick steps left"; $("m-next").scrollIntoView({ block: "center" }); })
    .catch(() => { $("m-paste").open = true; $("m-back").value = t; $("m-need").textContent = "Copying was blocked. The prompt is in the box below to copy by hand."; });
}
$("m-pasteit").onclick = async () => {
  let t = ""; try { t = await navigator.clipboard.readText(); } catch (e) { $("m-paste").open = true; $("m-back").focus(); $("m-need").textContent = "Your browser won't let a button paste. Paste it in the box, then tap Use this answer"; return; }
  if (/^(You are a short-form video writer|Fix this short video plan)/.test(t.trim())) { $("m-need").textContent = "That's still the prompt. Copy your AI's answer first"; return; }
  $("m-back").value = t; $("m-use").onclick();
};
$("m-use").onclick = () => { try { show(parse($("m-back").value), "your AI", false, sent || mark()); $("m-next").hidden = true; $("m-paste").open = false; $("m-need").textContent = "Done. It's below."; $("m-back").value = ""; } catch (e) { $("m-paste").open = true; $("m-need").textContent = e.message + " Copy the whole answer, brackets included."; } };

/* ---------- 3. the result ---------- */
const script = spoken;
function sheetText(p) { return [p.title, "", "SCRIPT", script(p), "", "SHOTS", ...p.shots.map(s => clock(s.from) + " to " + clock(s.to) + "  SHOW: " + s.show + (s.text ? "  ON SCREEN: " + s.text : "") + (s.say ? "  SAY: " + s.say : "")), "", "OPENINGS TO TEST", ...p.openings.map((o, i) => i + 1 + ". " + o), "", "CHECK BEFORE FILMING", ...(p.check.length ? p.check : ["Nothing listed. Check every fact yourself."])].join("\n"); }
const gaps = t => el("span", {}, ...String(t).split(/(\[[^\]]+\])/).map(x => /^\[/.test(x) ? el("mark", { textContent: x }) : x));
function show(p, by, quiet, tag) {
  plan = p; const demo = !!p.sample;
  $("m-top").textContent = demo ? "An example. They picked Two things, one winner and typed car detailing" : "Your video is ready"; for (const id of ["m-plan", "m-script", "m-all", "m-diff"]) $(id).hidden = demo; $("m-mine").hidden = !demo;
  if (tag) { if (pair.for !== tag.for) pair = { for: tag.for }; pair[tag.book ? "own" : "bare"] = p; pair.last = tag.book ? "own" : "bare"; }
  if (!demo) box(localStorage, LAST, JSON.stringify({ p, by, pair })); tidy();
  $("m-out").hidden = false; $("m-title").textContent = p.title || "Your version"; $("m-by").textContent = demo ? "Claude wrote this one. Yours will use your own story." : "Written by " + by + ". Check it before you film.";
  const end = Math.max(...p.shots.map(s => s.to), 1);
  if (!demo) $("m-line").replaceChildren(...p.shots.map(s => { const i = el("i", { title: clock(s.from) + " " + s.show }); i.style.flex = Math.max(.5, s.to - s.from) + " 1 0"; return i; }));
  $("m-len").textContent = p.shots.length + " shots in " + Math.round(end) + " seconds";
  const all = p.openings.includes(p.hook1) ? p.openings : [p.hook1, ...p.openings], top = all.slice(0, 3);
  if (!top.includes(p.hook1)) top[2] = p.hook1;
  $("m-open").replaceChildren(...top.map((o, i) => { const kind = p.kinds?.[p.openings.indexOf(o)], r = el("input", { type: "radio", name: "m-o", checked: o === p.hook1 }); r.onchange = () => { const q = { ...reopen(p, o), done: false, openings: all, kinds: all.map(x => p.kinds?.[p.openings.indexOf(x)] || "") }; if (pair.last && !demo) pair[pair.last] = q; show(q, by, true); $("m-open").querySelector("input:checked")?.focus({ preventScroll: true }); }; return el("label", {}, r, el("span", {}, kind ? el("small", { textContent: kind }) : null, gaps(o))); }));
  $("m-more").textContent = all.length > 3 ? (all.length - 3) + " more to test go into Publish when you save the plan." : ""; 
  $("m-shots").replaceChildren(...p.shots.map(s => el("li", {}, el("b", { textContent: clock(s.from) + "–" + clock(s.to) }), el("div", {}, s.say ? el("p", { className: "say" }, gaps(s.say)) : null, el("p", { className: "mute" }, el("b", { textContent: "Show " }), gaps(s.show)), s.text ? el("p", { className: "mute" }, el("b", { textContent: "On screen " }), gaps(s.text)) : null))));
  const list = (id, l) => { $(id).replaceChildren(...l.map(x => el("li", {}, gaps(x)))); $(id).parentElement.hidden = !l.length; };
  $("m-stack").replaceChildren(...[["Then leave it open", p.hook2], ["Then what they get", p.hook3]].filter(x => x[1]).map(([n, t]) => el("li", {}, el("small", { textContent: n }), gaps(t))));
  $("m-loops").replaceChildren(...(p.loops || []).map(x => el("li", {}, gaps(x.q), el("small", { textContent: "Asked at " + clock(x.from) + ", answered at " + clock(x.to) })))); $("m-loops").parentElement.hidden = !p.loops?.length;
  list("m-hopes", p.comments || []); list("m-why", p.why); list("m-check", p.check);
  const R = review(p, demo ? { story: "", secs: 30 } : full(), WORN), bad = R.filter(x => x.ai);
  $("m-rev").replaceChildren(...[...R].sort((x, y) => x.ok - y.ok).map(x => el("li", { className: x.ok ? "ok" : "no" }, el("span", { className: "sr", textContent: x.ok ? "Good: " : "Fix: " }), x.t)));
  $("m-fix").hidden = !bad.length; $("m-fix").onclick = () => { const t = fixPrompt(p, bad, full()), tag = pair.last ? { for: pair.for, book: pair.last === "own" } : mark(); claude || box(localStorage, KEY) ? run(t, "", tag) : copyOut(t, "", tag); };
  $("m-plan").textContent = p.done ? "Open plan" : "Save and open plan";
  differ(); if (!quiet) $("m-out").scrollIntoView({ block: "start" });
}
/* Two real answers to the same three decisions, one with the Playbook and one without. Nothing here is staged. */
function differ() {
  const has = bookLines(book).length > 0, both = pair.own && pair.bare, next = pair.last === "own" ? "bare" : "own";
  $("m-two").hidden = !both; $("m-swap").hidden = both || !pair.last && has;
  $("m-swap").textContent = !has ? "Start my Playbook" : next === "own" ? "Now make it with my Playbook" : "Now make it without my Playbook";
  $("m-diffnote").textContent = both ? "Same parts and topic, asked twice." : !has ? "Tell your AI who you are and how you talk, then see the same video written for you." : "Ask for the same video again and compare the two side by side. It uses one more request.";
  const lines = p => p.shots.filter(s => s.say).slice(0, 4).map(s => el("p", {}, gaps(s.say)));
  if (both) { $("m-bare").replaceChildren(...lines(pair.bare)); $("m-own").replaceChildren(...lines(pair.own)); }
  const used = both && pair.own.used || []; $("m-used").replaceChildren(...used.map(x => el("li", { textContent: x })));
}
$("m-swap").onclick = () => { if (!bookLines(book).length) { location.hash = "playbook"; return; } job.useBook = pair.last !== "own"; usebook(); hold(); claude || box(localStorage, KEY) ? $("m-go").onclick() : $("m-copy").onclick(); };
const fields = p => ({ topic: p.title, type: job.type, secs: Math.min(180, Math.max(8, Math.round(Math.max(...p.shots.map(s => s.to)) || job.secs))), who: job.who, h1: p.hook1, h2: p.hook2, h3: p.hook3, about: p.about, obstacle: p.obstacle, turn: p.turn, reveal: p.reveal, proof: p.proof, frame: p.frame, tip: p.tip, cta: p.ask || job.cta, format: SOURCES[job.source],
  made: { shots: p.shots, openings: p.openings, check: p.check }, decisions: { story: job.story, video: TYPES[job.type] + ", " + SOURCES[job.source], audience: job.who + " / " + job.cta } });
$("m-plan").onclick = () => { if (plan.done) { location.hash = "plan"; return; } plan.done = true; $("m-plan").textContent = "Open plan"; window.VVMPlan.open(fields(plan)); window.VVMPlan.save(); };
$("m-script").onclick = () => navigator.clipboard.writeText(script(plan)).then(() => say($("m-script"), "Copied")).catch(() => say($("m-script"), "Copying was blocked"));
$("m-all").onclick = () => navigator.clipboard.writeText(sheetText(plan)).then(() => say($("m-all"), "Copied")).catch(() => say($("m-all"), "Copying was blocked"));

/* ---------- help ---------- */
/* The first screen shows a real piece of the finished example, so it can't drift from it. */
$("h-scene").innerHTML = scene("seat"); $("h-cap").textContent = EXAMPLE.shots[0].text;
$("h-shots").replaceChildren(...[0, 3, 4].map(i => EXAMPLE.shots[i]).map(s => el("li", {}, el("b", { textContent: "0:" + String(s.from).padStart(2, "0") }), el("div", {}, el("p", {}, el("span", { textContent: "Say" }), s.say), el("p", {}, el("span", { textContent: "Film" }), s.show)))));
$("m-ex").textContent = "See all " + EXAMPLE.shots.length + " shots and the script";
$("m-start").onsubmit = e => {
  e.preventDefault(); const t = $("m-into").value.trim();
  if (t) { $("m-story").value = t; $("m-story").dispatchEvent(new Event("input", { bubbles: true })); $("m-into").value = ""; }
  document.querySelector(".stage").scrollIntoView({ block: "start" }); (document.querySelector("#b-grid button") || $("b-next")).focus({ preventScroll: true });
};
$("m-ex").onclick = () => show({ ...EXAMPLE, sample: true }, "Claude");
$("m-mine").onclick = () => { $("m-out").hidden = true; plan = null; try { const l = JSON.parse(box(localStorage, LAST) || "null"); if (l?.p?.shots) show(l.p, l.by, true); } catch (e) {} tidy(); document.querySelector(".bench").scrollIntoView(); $("m-story").focus({ preventScroll: true }); };
$("m-niche").onclick = () => navigator.clipboard.writeText(niche(plan?.sample ? "" : job.story)).then(() => say($("m-niche"), "Copied")).catch(() => say($("m-niche"), "Copying was blocked"));
$("m-how").onclick = () => { $("how").showModal(); $("how-v").play().catch(() => {}); };
$("how-x").onclick = () => $("how").close(); $("how").onclose = () => $("how-v").pause(); $("how").onclick = e => { if (e.target === $("how")) $("how").close(); };

/* ---------- My Playbook ---------- */
const db = window.VVMStore; let t1 = 0;
function usebook() {
  const n = bookLines(book).length; $("m-usebook").checked = $("k-on").checked = job.useBook;
  $("m-book").firstElementChild.hidden = !n; $("m-book").firstElementChild.lastElementChild.textContent = "Use My Playbook, " + n + (n === 1 ? " note" : " notes");
  $("m-book").lastElementChild.textContent = n ? "See what's sent" : "Want it to sound like you? Start My Playbook";
  $("m-who").placeholder = job.useBook && book.who?.trim() ? "From My Playbook: " + book.who : "Leave it empty and your AI picks someone";
  $("k-list").replaceChildren(...bookLines(book).map(x => el("li", { textContent: x }))); $("k-none").hidden = n > 0;
  for (const id of ["k-copy", "k-save", "k-del"]) $(id).disabled = !n;
  ready(); if (plan) differ();
}
for (const id of ["m-usebook", "k-on"]) $(id).onchange = e => { job.useBook = e.target.checked; usebook(); hold(); };
$("k-fields").append(...Object.entries(BOOK).map(([k, [n, like]]) => { const t = el("textarea", { id: "k-" + k, rows: 1, maxLength: 400, placeholder: "Like: " + like }); t.oninput = () => { book[k] = t.value; usebook(); clearTimeout(t1); t1 = setTimeout(saveBook, 400); }; return el("div", {}, el("label", { htmlFor: "k-" + k, textContent: n }), t); }));
function saveBook() { if (!db) { $("k-note").textContent = "Your browser is blocking saving, so this lasts until you close the page."; return; } const any = bookLines(book).length; (any ? db.doc("state/playbook").set(book) : db.doc("state/playbook").delete()).then(() => { $("k-note").textContent = any ? "Saved in this browser" : ""; }).catch(() => { $("k-note").textContent = "Couldn't save. Export it to be safe."; }); }
$("k-copy").onclick = () => navigator.clipboard.writeText("About me, so your answers fit:\n" + bookLines(book).map(x => "- " + x).join("\n")).then(() => say($("k-copy"), "Copied")).catch(() => { $("k-note").textContent = "Copying was blocked. Select the list above instead."; });
$("k-save").onclick = () => { file_("my-playbook.json", { app: "viral-video-machine", v: 1, at: new Date().toISOString(), docs: { "state/playbook": book } }); $("k-note").textContent = "Saved to your downloads. Use Load a backup, below, to bring it back."; };
/* Two taps to delete, without a pop-up. */
$("k-del").onclick = () => { const b = $("k-del"); if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.textContent = "Tap again to delete"; setTimeout(() => { b.dataset.sure = ""; b.textContent = "Delete it all"; }, 4000); return; } b.dataset.sure = ""; b.textContent = "Delete it all"; clearTimeout(t1); book = {}; for (const k in BOOK) $("k-" + k).value = ""; pair.own = null; if (pair.last === "own") pair.last = null; try { const l = JSON.parse(box(localStorage, LAST) || "null"); if (l) box(localStorage, LAST, JSON.stringify({ ...l, pair })); } catch (e) {} saveBook(); usebook(); $("k-note").textContent = "Deleted from this browser."; };
function file_(name, data) { const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }

/* ---------- backup, because browsers clear saved data ---------- */
$("b-save").onclick = () => {
  if (!db) return; file_("viral-video-machine-backup.json", db.dump()); $("b-note").textContent = "Backup saved to your downloads.";
};
$("b-load").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const n = window.VVMStore.restore(JSON.parse(await f.text())); $("b-note").textContent = n + " items loaded. Reloading"; setTimeout(() => location.reload(), 700); } catch (x) { $("b-note").textContent = x instanceof SyntaxError ? "That file isn't a backup from this page." : x.message; } };

/* ---------- start ---------- */
try { const s = JSON.parse(box(sessionStorage, HOLD) || "null"); if (s) job = upgrade({ ...job, ...s }); if (job.mode !== "video") job.mode = "mix"; } catch (e) {}
paint(); link(); comeBack(); usebook();
db?.doc("state/playbook").get().then(s => { if (!s.exists) return; for (const k in BOOK) if (typeof s.data()[k] === "string") $("k-" + k).value = book[k] = s.data()[k]; usebook(); });
try { const l = JSON.parse(box(localStorage, LAST) || "null"); if (l?.p?.shots) { pair = l.pair || {}; show(l.p, l.by, true); } } catch (e) {}
window.claude?.use?.("sample").then(s => { if (s) { claude = s; link(); } }).catch(() => {});
}
