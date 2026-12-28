'use strict';
// Deterministic estimates. Never asserts a driver, model, or cluster is compatible.
const number = (v,max) => typeof v === 'number' && Number.isFinite(v) && v>0 && v<=max ? v : null;
const label = (v) => typeof v==='string' ? v.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,100) : '';
function normalize(p) {
  if(!p||typeof p!=='object'||Array.isArray(p)||p.schema!=='trustshell.hardware.v0') throw Error('Not a hardware profile from scan-device.mjs.');
  return {schema:'trustshell.hardware.v0',source:['local-scan','manual','browser-estimate','example'].includes(p.source)?p.source:'manual',
    os:['win32','linux','darwin','other'].includes(p.os)?p.os:'other',
    arch:['x64','arm64','arm','ia32'].includes(p.arch)?p.arch:'unknown',cpu:label(p.cpu),
    logicalCores:number(p.logicalCores,4096),ramGiB:number(p.ramGiB,16384),
    diskFreeGiB:p.diskFreeGiB===0?0:number(p.diskFreeGiB,1048576),gpus:Array.isArray(p.gpus)?p.gpus.slice(0,8).filter(x=>x&&typeof x==='object').map(x=>({model:label(x.model),vramGiB:number(x.vramGiB,1024)})):[]};
}
function recommend(raw){
  const p=normalize(raw), ram=p.ramGiB, disk=p.diskFreeGiB;
  const notes=['Check OS security updates, health, driver support and model license before installing.'];
  const gpu=p.gpus.reduce((m,g)=>Math.max(m,g.vramGiB||0),0); // do not add memory across cards
  let title='Inventory first', role='Controller, backup or lightweight worker candidate', model='No local-model size recommendation yet';
  if(ram!==null&&disk!==null&&disk>=5){
    if(ram>=16){title='Local AI candidate';role='Private retrieval, summaries and verification';model='Start with a small 3B–7B 4-bit model; verify actual fit and speed.';}
    else if(ram>=8){title='Small-model candidate';role='Redaction, classification, lightweight extraction';model='Try a 1B–3B 4-bit model with short context after checking available RAM.';}
    else {title='Support node candidate';role='Queues, deterministic checks or backup';model='Prefer non-LLM jobs, or a tiny model only after a fit test.';}
  } else if(disk!==null&&disk<5){title='Free-space check first';notes.push('Less than 5 GiB free on the reported location. Do not download models here.');}
  if(disk===null)notes.push('Disk space unknown; check the intended model drive.');
  if(!ram)notes.push('RAM unknown. No model-fit claim.');
  if(p.source==='browser-estimate'){title='Browser estimate only';model='Confirm actual RAM and disk before considering model downloads.';notes.push('Browser clues may be capped or rounded; not a full scan.');}
  if(gpu>=4)notes.push('A reported GPU has at least 4 GiB VRAM: investigate compatible acceleration. VRAM alone does not prove driver support or fit.');
  else if(p.gpus.length)notes.push('GPU acceleration not verified; check exact models and supported drivers.');
  if(p.source==='example')notes.push('Synthetic example, not measured hardware.');
  notes.push('Use wired Ethernet for shared-model experiments; slow nodes can reduce throughput. Compare against one machine.');
  notes.push('Keep private context local; cloud fallback is opt-in and receives only approved fragments.');
  return {profile:p,title,role,model,notes};
}
function group(profiles){
  if(!Array.isArray(profiles)||!profiles.length)throw Error('Add a device first.');
  const devices=profiles.slice(0,20).map(recommend);
  return {devices,plan:devices.length>1?'Run independent specialist jobs first. Test model sharding only when a suitable model cannot fit one device; measure network and power overhead.':'Measure one machine first. Add a worker only when it improves verified useful work per dollar or watt-hour.',status:'ESTIMATE_ONLY'};
}
if(typeof module!=='undefined')module.exports={normalize,recommend,group};
