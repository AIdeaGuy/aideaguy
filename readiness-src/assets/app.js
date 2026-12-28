/* AIdeaGuy Free AI Readiness Check — draft. All logic runs locally. No network calls. */
(function () {
  "use strict";

  // No automatic telemetry or session logging. Feedback is copied only on request.
  function logEvent() {}
  /* ---------------- state ---------------- */
  var state = {
    goal: null, budget: "zero", hands: "click", privacy: "nocloud",
    devices: [{ type: null }],
    model: "", ram: "", vram: "", browserEst: null, scan: null,
    hook: null, startedAt: null
  };

  var GOALS = { everyday: "Everyday tasks", private: "Private documents", social: "Social content", coding: "Coding", learning: "Learning", always: "My personal AI assistant" };
  var BUDGETS = { zero: "Spend nothing", small: "Small upgrade OK", open: "Open to buying new" };
  var HANDS = { click: "Just tell me what to click", install: "I'll install an app", tinker: "Fine with settings or hardware" };
  var PRIV = { cloud_ok: "Cloud is fine", nosub: "Cloud OK, no subscription", nocloud: "No cloud, keep data on device" };

  var DEVICES = [
    { id: "laptop_basic", name: "Basic or older laptop", note: "Everyday laptop, no gaming graphics", kind: "laptop" },
    { id: "laptop_modern", name: "Newer everyday laptop", note: "Bought in the last few years", kind: "laptop" },
    { id: "laptop_gaming", name: "Gaming laptop", note: "Has a separate graphics card", kind: "laptop" },
    { id: "desktop", name: "Desktop PC", note: "Tower, no gaming graphics card", kind: "desktop" },
    { id: "desktop_gpu", name: "Desktop with a graphics card", note: "Gaming or creator desktop", kind: "desktop" },
    { id: "mac_intel", name: "Older Mac (Intel)", note: "Mac from before Apple's own chips", kind: "mac" },
    { id: "mac_silicon", name: "Mac with Apple silicon", note: "M1 or newer", kind: "mac", unified: true },
    { id: "phone", name: "Phone or tablet only", note: "No computer available", kind: "phone" },
    { id: "unknown", name: "I don't know", note: "That's fine. No specs assumed", kind: "unknown" }
  ];
  function devInfo(id) { for (var i = 0; i < DEVICES.length; i++) if (DEVICES[i].id === id) return DEVICES[i]; return null; }

  function badge(kind) {
    var map={estimated:["b-estimated","Estimated fit"],unchecked:["b-unchecked","Not checked"],reported:["b-reported","Reported by you"],rough:["b-rough","Rough browser estimate"],scan:["b-reported","Local scan (not attested)"]};
    var m=map[kind]||map.unchecked;return '<span class="badge '+m[0]+'">'+m[1]+"</span>";
  }
  function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function readNumber(id){var v=document.getElementById(id).value;return v===""?null:Number(v);}
  function formProfiles(){
    var rows=state.devices.map(function(d,i){
      var main=i===0;var info=devInfo(d.type||(main?"unknown":null));
      if(!info)return null;
      // An unanswered category is not evidence of an additional device.
      if((!d.type||d.type==="unknown")&&(!main||!state.model&&!readNumber("ramSel")&&readNumber("diskSel")===null&&!readNumber("vramSel")&&document.getElementById("updatesSel").value!=="no"))return null;
      return {schema:"trustshell.hardware.v0",source:"manual",os:info.kind==="mac"?"darwin":"other",arch:info.unified?"arm64":"unknown",cpu:main?state.model:"",logicalCores:null,ramGiB:main?readNumber("ramSel"):null,diskFreeGiB:main?readNumber("diskSel"):null,gpus:main&&readNumber("vramSel")?[{model:"",vramGiB:readNumber("vramSel")}]:[],supported:main?document.getElementById("updatesSel").value:"unknown",deviceType:info.kind==="phone"?"phone":"computer",label:info.name};
    }).filter(Boolean);
    if(state.scan)rows.push({...state.scan,supported:document.getElementById("scanUpdates").value,deviceType:"computer",label:"Imported local scan"});
    return rows;
  }
  function decide(){
    var map={everyday:"admin",private:"study",social:"media",coding:"code",learning:"train",always:"always"};
    var input={goal:map[state.goal]||"admin",budget:({zero:"zero",small:"small",open:"flex"})[state.budget]||"zero",comfort:({click:"simple",install:"guided",tinker:"builder"})[state.hands]||"simple",priority:state.privacy==="nocloud"?"private":state.hands==="click"?"easy":"cheap",cloud:({nocloud:"none",nosub:"paygo",cloud_ok:"open"})[state.privacy]||"none",diy:document.getElementById("diySel").value,devices:formProfiles()};
    var plan=decision(input);
    var cards=plan.options.map(function(o,i){
      var isConditional=["conditional","check","upgrade","new","build","rent","workers","borrow","tune","local"].includes(o.id);
      return {id:o.id,key:i===0?"BEST FIRST MOVE":o.id==="practice"?"$0 START":"OPTION "+(i+1),title:o.title,cost:o.cost,effort:o.effort,privacy:o.privacy,status:isConditional?"slow":"ok",statusText:isConditional?"Conditional: verify first":o.id==="practice"?"Useful starting task (not full automation)":"Available to explore; limits apply",next:o.next,known:o.why,unverified:"Device compatibility, performance and actual task success have not been tested.",link:o.link};
    });
    return {plan:plan,cards:cards,best:0,profiles:input.devices,verdict:"Your first move: "+cards[0].title+". We have not benchmarked this device. "+(plan.unknown?"Some details are unknown; the plan explains how to check them.":"Try a fictional task before trusting a model with real data."),warn:!plan.best};
  }

  /* ---------------- rendering devices ---------------- */
  var devicesEl = document.getElementById("devices");
  function renderDevices() {
    devicesEl.innerHTML = "";
    state.devices.forEach(function (d, i) {
      var wrap = document.createElement("fieldset");
      wrap.className = "device q";
      var head = '<div class="device-head"><legend class="device-title">' + (i === 0 ? "MAIN DEVICE" : "DEVICE " + (i + 1)) + '</legend>' + (i > 0 ? '<button type="button" class="iconbtn" data-remove="' + i + '" aria-label="Remove device ' + (i + 1) + '">✕</button>' : "") + "</div>";
      var grid = '<div class="device-grid">' + DEVICES.map(function (x) {
        return '<label class="dev"><input type="radio" name="dev' + i + '" value="' + x.id + '"' + (d.type === x.id ? " checked" : "") + '><span><b>' + esc(x.name) + "</b><small>" + esc(x.note) + "</small></span></label>";
      }).join("") + "</div>";
      wrap.innerHTML = head + grid;
      devicesEl.appendChild(wrap);
    });
  }
  devicesEl.addEventListener("change", function (e) {
    var m = /^dev(\d+)$/.exec(e.target.name || "");
    if (m) { state.devices[+m[1]].type = e.target.value; document.getElementById("s2hint").textContent = ""; }
  });
  devicesEl.addEventListener("click", function (e) {
    var b = e.target.closest("[data-remove]");
    if (b) { state.devices.splice(+b.getAttribute("data-remove"), 1); renderDevices(); }
  });
  document.getElementById("addDevice").addEventListener("click", function () {
    if (state.devices.length >= 4) return;
    state.devices.push({ type: null }); renderDevices();
    var radios = devicesEl.querySelectorAll('input[name="dev' + (state.devices.length - 1) + '"]');
    if (radios[0]) radios[0].focus();
  });

  /* ---------------- step 1 inputs ---------------- */
  function updatePreferenceSummary(){
    document.getElementById("prefSummary").textContent=[BUDGETS[state.budget],HANDS[state.hands],PRIV[state.privacy]].join(" · ");
  }
  document.getElementById("step1").addEventListener("change", function (e) {
    if (["goal", "budget", "hands", "privacy"].indexOf(e.target.name) >= 0) {
      state[e.target.name] = e.target.value;
      updatePreferenceSummary();
      document.getElementById("s1hint").textContent = "";
      if (!state.startedAt) { state.startedAt = Date.now(); logEvent("start"); }
    }
  });

  ["modelName", "ramSel", "vramSel"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", function (e) {
      if (id === "modelName") state.model = e.target.value.trim();
      if (id === "ramSel") state.ram = e.target.value;
      if (id === "vramSel") state.vram = e.target.value;
    });
  });
  document.getElementById("modelName").addEventListener("input", function (e) { state.model = e.target.value.trim(); });

  document.getElementById("browserEst").addEventListener("click", function () {
    var mem = navigator.deviceMemory, cores = navigator.hardwareConcurrency;
    var out = [];
    if (mem) out.push("memory hint: about " + mem + " GiB (browsers may round or cap this)");
    if (cores) out.push("processor threads reported: " + cores);
    state.browserEst = { mem: mem || null, cores: cores || null };
    var el = document.getElementById("browserEstOut");
    el.innerHTML = (out.length ? esc(out.join(" · ")+" — Not a hardware scan. Not used to determine model fit.") : "This browser didn't share hardware hints.") + " " + badge("rough");
    /* Browser clues are informational only and never passed to the decision engine. */
    logEvent("browser_estimate");
  });

  /* ---------------- navigation ---------------- */
  function showStep(n, focus) {
    [1, 2, 3].forEach(function (i) { document.getElementById("step" + i).hidden = i !== n; });
    document.querySelectorAll(".steps li").forEach(function (li) {
      var s = +li.getAttribute("data-step");
      li.classList.toggle("is-current", s === n);
      li.classList.toggle("is-done", s < n);
      if (s === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    document.getElementById("stepsFill").style.width = (n * 33.33) + "%";
    document.getElementById("hero").hidden = n === 3;
    if (n === 3) renderResult();
    if (focus !== false) {
      var h = document.getElementById("s" + n + "h");
      if (h) h.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }

  document.addEventListener("click", function (e) {
    var nx = e.target.closest("[data-next]");
    if (nx) {
      var to = +nx.getAttribute("data-next");
      if (to === 2) {
        var missing = [];
        if (!state.goal) missing.push("your goal");
        if (!state.budget) missing.push("spending");
        if (!state.hands) missing.push("hands-on level");
        if (!state.privacy) missing.push("where your data may go");
        if (missing.length) { document.getElementById("s1hint").textContent = "Please choose: " + missing.join(", ") + "."; return; }
        logEvent("step1_done", { goal: state.goal, budget: state.budget, hands: state.hands, privacy: state.privacy });
      }
      if (to === 3) {
        if (!state.devices[0].type) state.devices[0].type="unknown";
        state.devices = state.devices.filter(function (d, i) { return i === 0 || d.type; });
        logEvent("step2_done", { devices: state.devices.map(function (d) { return d.type; }), ram: state.ram || null });
      }
      showStep(to);
    }
    var bk = e.target.closest("[data-back]");
    if (bk) showStep(+bk.getAttribute("data-back"));
  });

  /* ---------------- result rendering ---------------- */
  var lastResult = null;
  function meter(status) {
    var n = status === "ok" ? 3 : status === "slow" ? 2 : 1;
    var cls = status === "ok" ? "" : status === "slow" ? "slow" : "no";
    return '<span class="meter ' + cls + '" aria-hidden="true">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? "on" : "") + '"></i>'; }).join("") + "</span>";
  }
  function tag(card, isBest) {
    if (isBest) return "";
    if (card.status === "no") return '<span class="tag tag-no">WON\'T DO THE JOB</span>';
        return "";
  }
  function cardHtml(c, isBest, idx) {
    return '<article class="card' + (isBest ? " is-best" : "") + '" aria-labelledby="ct' + idx + '">' +
      '<div class="card-top"><span class="card-k">' + esc(c.key) + "</span>" + tag(c, isBest) + "</div>" +
      '<h3 id="ct' + idx + '">' + esc(c.title) + "</h3>" +
      '<div class="status"><span>' + esc(c.statusText) + '</span></div>' +
      '<div class="next"><span class="k">Next step</span><p>' + esc(c.next) + "</p></div>" +
      '<dl class="specs"><div><span class="k">Approx. cost</span><dd>' + esc(c.cost) + '</dd></div><div><span class="k">Effort</span><dd>' + esc(c.effort) + '</dd></div><div style="grid-column:1/-1"><span class="k">Privacy</span><dd>' + esc(c.privacy) + "</dd></div></dl>" +
      '<div class="kv">' + badge("estimated") + " " + esc(c.known) + "<br>" + badge("unchecked") + " " + esc(c.unverified) + "</div>" + (c.link ? '<p class="src"><a target="_blank" rel="noopener noreferrer" href="'+esc(c.link)+'">Official reference ↗</a></p>' : "") +
      "</article>";
  }

  function renderResult(){
    var r=decide();lastResult=r;
    document.getElementById("readout").innerHTML=ro("Goal",GOALS[state.goal])+ro("Spending",BUDGETS[state.budget])+ro("Data",PRIV[state.privacy])+ro("Devices reported",r.profiles.length+" (details below)",true);
    var v=document.getElementById("verdict");v.className="verdict"+(r.warn?" warn":"");v.innerHTML="<b>Bottom line:</b> "+esc(r.verdict);
    document.getElementById("cards").innerHTML=r.cards.map((c,i)=>cardHtml(c,i===0,i)).join("");
    var rows=r.cards.concat(r.plan.alternatives.map(o=>({title:o.title,statusText:"Alternative; verify first",cost:o.cost,effort:o.effort,privacy:o.privacy})));
    document.getElementById("matrix").innerHTML="<thead><tr><th>Option</th><th>Status</th><th>Approx. cost</th><th>Effort</th><th>Privacy</th></tr></thead><tbody>"+rows.map(c=>'<tr><th scope="row">'+esc(c.title)+'</th><td>'+esc(c.statusText)+'</td><td>'+esc(c.cost)+'</td><td>'+esc(c.effort)+'</td><td>'+esc(c.privacy)+'</td></tr>').join("")+"</tbody>";
    var evidence=r.profiles.map(p=>'<li class="hw">'+badge(p.source==="local-scan"?"scan":"reported")+'<span>'+esc(p.label+(p.cpu?" · "+p.cpu:"")+" · RAM: "+(p.ramGiB??"unknown")+" GiB · disk: "+(p.diskFreeGiB??"unknown")+" GiB · security updates: "+p.supported)+"</span></li>").join("");
    document.getElementById("evidenceList").innerHTML=evidence+'<li>'+badge("unchecked")+'<span>Browser clues never decide hardware fit. Exact driver, OS support, speed and quality must be checked before installation or spending.</span></li><li>'+badge("estimated")+'<span>'+esc(r.plan.limit)+'</span></li><li><span class="badge b-reported">TRY FIRST</span><span>'+esc(r.plan.first)+'</span></li>';
    renderProof(); updatePrintHw();
  }
  function ro(k,val,hw){return '<div class="ro'+(hw?" hw":"")+'"><div class="k">'+esc(k)+'</div><div class="v">'+esc(val)+'</div></div>';}
  var PROOF=[
    ["Qwen3.5 2B","Small model candidate, not a guarantee of reliable automation. Apache-2.0.",SOURCES.qwen],
    ["Qwen3.5 4B","Next size up for chat, writing and code. Apache-2.0.",SOURCES.qwen4b],
    ["Gemma 4 E2B","Small model from Google. Tools need separate permissions. Apache-2.0.",SOURCES.gemma],
    ["Local inference setup","Check runtime compatibility, actual memory headroom, context and OS support.",SOURCES.ollama],
    ["Cloud usage pricing","Free allowances and paid models vary. Cloud input is disclosed to a provider.",SOURCES.cloud],
    ["GPU rental pricing","Compare short jobs plus storage and idle costs only if cloud is allowed.",SOURCES.gpu],
    ["Browser limitations","Approximate, rounded or capped RAM; not a full device scan.",SOURCES.memory],
    ["Independent worker approach","Several devices can serve separate jobs. No assumption that pooled memory acts as one machine.",SOURCES.localai]
  ];
  function renderProof(){document.getElementById("proofGrid").innerHTML=PROOF.filter(x=>!(state.privacy==="nocloud"&&[SOURCES.cloud,SOURCES.gpu].includes(x[2]))&&!(state.budget==="zero"&&x[2]===SOURCES.gpu)).map(x=>'<div class="proof-item">'+badge("unchecked")+'<h4>'+esc(x[0])+'</h4><p>'+esc(x[1])+'</p><p class="src"><a href="'+esc(x[2])+'" rel="noopener noreferrer" target="_blank">Official source ↗</a></p></div>').join("");}

  /* ---------------- report text, print, share ---------------- */
  function reportText(includeHw){
    var r=lastResult;if(!r)return "";
    var L=["AIdeaGuy Free AI Readiness Check (early preview)","Goal: "+GOALS[state.goal]+" | Spending: "+BUDGETS[state.budget]+" | Data: "+PRIV[state.privacy],r.verdict];
    if(includeHw)r.profiles.forEach(p=>L.push("Device: "+p.label+" "+p.cpu+" | "+(p.ramGiB??"unknown")+" GiB RAM | "+(p.diskFreeGiB??"unknown")+" GiB free | security updates "+p.supported));
    r.cards.forEach((c,i)=>L.push("",(i+1)+". "+c.title+" — "+c.statusText,"Next step: "+c.next,"Cost: "+c.cost+" | Effort: "+c.effort+" | Privacy: "+c.privacy,"Estimated / not checked: "+c.unverified,c.link||""));
    L.push("Try first: "+r.plan.first,"Limits: "+r.plan.limit,"No device benchmark. Sources reviewed Dec 27, 2026. No affiliate links.");
    return L.join("\n");
  }
  function updatePrintHw(){
    var inc=document.getElementById("includeHw").checked;
    var el=document.getElementById("printHwVisible");el.textContent=inc?"Hardware details included by choice.":"Hardware details excluded by default.";
    document.body.classList.toggle("hide-hw-print",!inc);
  }
  document.getElementById("includeHw").addEventListener("change", updatePrintHw);
  document.getElementById("printBtn").addEventListener("click", function () { logEvent("print", { hw: document.getElementById("includeHw").checked }); window.print(); });
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    return new Promise(function (res, rej) {
      var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? res() : rej(); } catch (e) { rej(e); } document.body.removeChild(ta);
    });
  }
  document.getElementById("copyBtn").addEventListener("click", function () {
    var inc = document.getElementById("includeHw").checked;
    copyText(reportText(inc)).then(function () { document.getElementById("shareOut").textContent = "Report copied" + (inc ? " with hardware details." : " without hardware details."); },
      function () { document.getElementById("shareOut").textContent = "Copy didn't work in this browser. Use Print instead."; });
    logEvent("copy", { hw: inc });
  });
  document.getElementById("shareBtn").addEventListener("click", function () {
    var inc = document.getElementById("includeHw").checked;
    var t = reportText(inc);
    logEvent("share", { hw: inc });
    if (navigator.share) {
      navigator.share({ title: "My AI Readiness Check", text: t }).catch(function () {});
    } else {
      copyText(t).then(function () { document.getElementById("shareOut").textContent = "Sharing isn't available here, so the report was copied" + (inc ? " with" : " without") + " hardware details."; },
        function () { document.getElementById("shareOut").textContent = "Sharing isn't available here. Use Print instead."; });
    }
  });
  document.getElementById("restartBtn").addEventListener("click", function () {
    lastResult=null; state.goal = null; state.budget="zero"; state.hands="click"; state.privacy="nocloud";
    state.devices = [{ type: null }]; state.model = ""; state.ram = ""; state.vram = ""; state.browserEst = null; state.scan=null; state.startedAt = null;
    document.querySelectorAll("input[type=radio]").forEach(function (i) { i.checked = i.name!=="goal"&&i.value===state[i.name]; });
    document.getElementById("prefs").open=false; updatePreferenceSummary();
    ["modelName","ramSel","vramSel","diskSel","scanImport"].forEach(id=>document.getElementById(id).value="");["updatesSel","scanUpdates"].forEach(id=>document.getElementById(id).value="unknown");document.getElementById("diySel").value="no";document.getElementById("scanOut").textContent="";document.getElementById("includeHw").checked=false;document.getElementById("fbOut").textContent="";document.getElementById("paiMore").hidden=true;document.getElementById("paiBtn").setAttribute("aria-expanded","false");
    document.getElementById("browserEstOut").textContent = "";
    renderDevices(); showStep(1);
  });

  /* ---------------- feedback (local only) ---------------- */
  function fbVals() {
    var a = document.querySelector("input[name=fb_clear]:checked"), b = document.querySelector("input[name=fb_better]:checked");
    return { clear_next_step: a ? a.value : null, better_than_chatbot: b ? b.value : null };
  }
  document.getElementById("fbSave").addEventListener("click", function () {
    var f = fbVals(); logEvent("feedback", f);
    document.getElementById("fbOut").textContent = "Kept in this tab only. Copy feedback if you choose to share.";
  });
  document.getElementById("fbCopy").addEventListener("click", function () {
    var f = fbVals();
    var t = "AI Readiness Check feedback\nSource tag: " + (state.hook || "none") + "\nClear next step unaided: " + (f.clear_next_step || "no answer") + "\nMore useful than a generic chatbot: " + (f.better_than_chatbot || "no answer");
    copyText(t).then(function () { document.getElementById("fbOut").textContent = "Feedback copied. Nothing was sent; share it only if you choose to."; }, function () { document.getElementById("fbOut").textContent = "Copy didn't work in this browser."; });
  });

  /* ---------------- email (only what the person types) ---------------- */
  document.getElementById("leadForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var btn = document.getElementById("leadBtn"), msg = document.getElementById("leadMsg");
    btn.disabled = true;
    fetch("https://repid-engine-production.up.railway.app/api/v1/subscribe", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: document.getElementById("leadEmail").value.trim(), source: "aideaguy", ref_code: "my-computer" + (state.hook ? ":" + state.hook : "") }) })
      .then(function (r) { if (!r.ok && r.status !== 409) throw 0; msg.textContent = "Thanks. You're on the list."; })
      .catch(function () { btn.disabled = false; msg.textContent = "That didn't go through. Check your connection and try again."; });
  });

  /* ---------------- PAI ---------------- */
  document.getElementById("paiBtn").addEventListener("click", function () {
    var m = document.getElementById("paiMore"); m.hidden = !m.hidden;
    this.setAttribute("aria-expanded", String(!m.hidden));
    logEvent("pai_more");
  });

  /* ---------------- dialogs ---------------- */
  function openDlg(id) { var d = document.getElementById(id); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); }
  document.getElementById("howBtn").addEventListener("click", function () { openDlg("howDlg"); });
  document.querySelectorAll("[data-open-how]").forEach(function (b) { b.addEventListener("click", function () { openDlg("howDlg"); }); });
  document.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", function () { b.closest("dialog").close(); }); });
  // Optional tag stays in this tab; no persistent storage or telemetry.
  try {state.hook=(new URLSearchParams(location.search).get("hook")||"").replace(/[^a-zA-Z0-9_-]/g,"").slice(0,40)||null;}catch{}
  document.getElementById("hookOut").textContent=state.hook?"Optional source tag: "+state.hook+" (tab only)":"No tracking";
  document.getElementById("scanImport").addEventListener("change",async function(e){
    var f=e.target.files[0];if(!f)return;
    try{if(f.size>65536)throw Error("File too large (64 KiB limit).");var raw=JSON.parse((await f.text()).replace(/^\uFEFF/,""));
      if(raw.source!=="local-scan")throw Error("Choose a local scan profile from scan-device.mjs.");
      state.scan=normalize(raw);document.getElementById("scanUpdates").value="unknown";document.getElementById("scanOut").textContent="Imported a separate device: "+(state.scan.ramGiB??"unknown")+" GiB RAM; "+(state.scan.diskFreeGiB??"unknown")+" GiB free disk. Local scan, not attested. Confirm security updates if known.";
    }catch(err){document.getElementById("scanOut").textContent="Import not accepted: "+err.message;}finally{e.target.value="";}
  });
  document.getElementById("clearScan").onclick=function(){state.scan=null;document.getElementById("scanUpdates").value="unknown";document.getElementById("scanOut").textContent="Imported profile cleared.";};
  /* ---------------- cursor + field animation ---------------- */
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(pointer: fine)").matches;
  var motion=!reduce&&fine; document.getElementById("motionBtn").onclick=function(){motion=!motion&&!reduce;document.documentElement.classList.toggle("has-cursor",motion&&fine);this.textContent=motion?"Pause background motion":"Enable background motion";};
  if (fine && !reduce) {
    document.documentElement.classList.add("has-cursor");
    var cur = document.getElementById("cursor"), label = document.getElementById("cursorLabel");
    var tx = -100, ty = -100, rx = -100, ry = -100, shown = false;
    window.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!shown) { shown = true; rx = tx; ry = ty; }
      cur.style.transform = "translate(" + tx + "px," + ty + "px)";
      var t = e.target.closest && e.target.closest("button, a, label, summary, select, input");
      cur.classList.toggle("is-hover", !!t);
      label.textContent = t ? (t.tagName === "A" ? "OPEN" : t.tagName === "LABEL" ? "SELECT" : t.tagName === "SUMMARY" ? "EXPAND" : "") : "";
    }, { passive: true });
    window.addEventListener("mousedown", function () { cur.classList.add("is-down"); });
    window.addEventListener("mouseup", function () { cur.classList.remove("is-down"); });
    document.addEventListener("mouseleave", function () { cur.style.opacity = "0"; });
    document.addEventListener("mouseenter", function () { cur.style.opacity = "1"; });
    (function ring() {
      if(!motion||document.hidden){setTimeout(ring,500);return;} rx += (tx - rx) * 0.18; ry += (ty - ry) * 0.18;
      var ringEl = cur.firstElementChild; ringEl.style.transform = "translate(" + (rx - tx) + "px," + (ry - ty) + "px)";
      requestAnimationFrame(ring);
    })();
    // spotlight on option cards
    document.addEventListener("mousemove", function (e) {
      var box = e.target.closest && e.target.closest(".opt-box");
      if (box) { var r = box.getBoundingClientRect(); box.style.setProperty("--mx", (e.clientX - r.left) + "px"); box.style.setProperty("--my", (e.clientY - r.top) + "px"); }
    }, { passive: true });
  }

  (function field() {
    var c = document.getElementById("field"), ctx = c.getContext("2d");
    if(!ctx)return; var pts = [], W = 0, H = 0, mx = -999, my = -999, dpr = 1;
    function resize() {
      W = window.innerWidth; H = window.innerHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(35, Math.round(W * H / 50000));
      pts = [];
      for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .18, vy: (Math.random() - .5) * .18 });
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 130) { ctx.strokeStyle = "rgba(200,240,74," + (0.07 * (1 - d / 130)).toFixed(3) + ")"; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
        var dmx = p.x - mx, dmy = p.y - my, dm = Math.sqrt(dmx * dmx + dmy * dmy);
        if (dm < 160) { ctx.strokeStyle = "rgba(200,240,74," + (0.22 * (1 - dm / 160)).toFixed(3) + ")"; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mx, my); ctx.stroke(); }
        ctx.fillStyle = "rgba(220,230,220,.28)"; ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
    }
    function tick() {
      if(!motion||document.hidden){setTimeout(tick,500);return;}
      for (var i = 0; i < pts.length; i++) { var p = pts[i]; p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
      draw(); setTimeout(tick,80);
    }
    resize(); window.addEventListener("resize", function () { resize(); if (reduce) draw(); });
    window.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    if (reduce) draw(); else tick();
  })();

  renderDevices(); updatePreferenceSummary();
  showStep(1, false);

  // expose for testing
  window.__airc = { decide: decide, state: state };
})();
