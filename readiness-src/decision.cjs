'use strict';
const normalizeProfile=typeof require==='function'?require('./profile.cjs').normalize:normalize;
const SOURCES={
 qwen:'https://huggingface.co/Qwen/Qwen3.5-2B',
 qwen4b:'https://huggingface.co/Qwen/Qwen3.5-4B',
 gemma:'https://huggingface.co/google/gemma-4-E2B-it',
 ollama:'https://docs.ollama.com/quickstart',
 llamaCpp:'https://github.com/ggml-org/llama.cpp',
 cloud:'https://developers.cloudflare.com/workers-ai/platform/pricing/',
 gpu:'https://www.runpod.io/pricing',
 mac:'https://www.apple.com/shop/buy-mac/mac-mini',
 refurb:'https://www.apple.com/shop/refurbished/mac',
 whisper:'https://github.com/ggml-org/whisper.cpp',
 localai:'https://localai.io/docs/administration/worker-pool/',
 prima:'https://arxiv.org/abs/2504.08791',
 memory:'https://developer.mozilla.org/en-US/docs/Web/API/Navigator/deviceMemory',
 cores:'https://developer.mozilla.org/en-US/docs/Web/API/Navigator/hardwareConcurrency'
};
const GOALS={
 admin:{label:'Email, calendar & everyday tasks',first:'Use a fictional inbox and ask AI to label and draft three messages. Check every label and draft.',limit:'A text model cannot read or send email, book meetings, or access accounts by itself. Connectors, narrow permissions and human approval are separate.'},
 study:{label:'Private documents & learning',first:'Summarize one non-sensitive document and verify the summary against the source.',limit:'Private document search requires local indexing and retrieval. A local model can still invent claims.'},
 code:{label:'Coding & building agents',first:'Use a tiny public project; ask the model for a test and run it.',limit:'A small model can explain snippets or draft tests; complex repos and autonomous edits need stronger models, sandboxing and real tests.'},
 media:{label:'Social media, images & video',first:'Draft a short caption and storyboard; check the claims and tone.',limit:'Text models draft scripts, captions and storyboards. Image/video rendering and transcription are separate workloads, with different hardware/software needs.'},
 train:{label:'Learn to train or fine-tune AI',first:'Try a small public dataset and compare held-out accuracy before and after a change.',limit:'Inference is not training. Full training takes much more compute; small fine-tunes depend on model, method, GPU/VRAM, OS and driver.'},
 always:{label:'Always-on personal AI assistant',first:'Run a synthetic scheduled reminder and verify it survives restart without duplicate actions.',limit:'A local model does not make an always-on assistant. A durable scheduler, private remote access, storage, backups, permission gates and verified tool actions are separate.'}
};
const enumValue=(v,vals,d)=>vals.includes(v)?v:d;
function decision({goal,comfort,priority,cloud,budget,diy,devices}){
 goal=enumValue(goal,Object.keys(GOALS),'admin');
 comfort=enumValue(comfort,['simple','guided','builder'],'simple');
 priority=enumValue(priority,['cheap','private','speed','easy'],'cheap');
 cloud=enumValue(cloud,['none','paygo','open'],'none');
 budget=enumValue(budget,['zero','small','flex'],'zero');
 diy=enumValue(diy,['no','guided','yes'],'no');
 if(priority==='private')cloud='none';
 const rows=Array.isArray(devices)?devices.slice(0,20).map(d=>({...normalizeProfile(d),supported:d.supported==='yes'?'yes':d.supported==='no'?'no':'unknown',deviceType:d.deviceType==='phone'?'phone':'computer'})):[];
 const actual=rows.some(d=>d.source!=='example')?rows.filter(d=>d.source!=='example'):rows;
 const offline=actual.filter(d=>d.source!=='browser-estimate'&&d.deviceType!=='phone'&&d.supported==='yes'&&d.ramGiB>=8&&d.diskFreeGiB>=12&&['x64','arm64','unknown'].includes(d.arch));
 const pending=actual.filter(d=>d.source!=='browser-estimate'&&d.deviceType!=='phone'&&d.supported!=='no'&&d.ramGiB>=8&&(d.diskFreeGiB===null||d.diskFreeGiB>=12));
 const best=offline.sort((a,b)=>b.ramGiB-a.ramGiB)[0];
 const knownLimited=actual.some(d=>d.deviceType!=='phone'&&d.source!=='browser-estimate'&&((d.ramGiB!==null&&d.ramGiB<8)||(d.diskFreeGiB!==null&&d.diskFreeGiB<12)));
 const unknown=actual.some(d=>d.source==='browser-estimate'||d.ramGiB===null||d.diskFreeGiB===null||d.supported==='unknown');
 const unpatched=actual.some(d=>d.supported==='no');
 const model=best&&best.ramGiB>=16?'Qwen3.5 4B (about 3.3 GB download) or Gemma 4 E2B, 4-bit variants': 'Qwen3.5 2B (about 2.7 GB download)';
 const phoneOnly=actual.length&&actual.every(d=>d.deviceType==='phone');
 const first=GOALS[goal].first,limit=GOALS[goal].limit;
 const computers=actual.filter(d=>d.deviceType!=='phone');
 const securityFirst=computers.some(d=>d.supported==='no')&&!computers.some(d=>d.source!=='browser-estimate'&&d.supported==='yes');
 const candidates=[];
 const add=(id,title,cost,effort,privacy,why,next,link,score)=>candidates.push({id,title,cost,effort,privacy,why,next,link,score});
 if(securityFirst){
   add('security','First, check whether it can still get security updates','$0 in many cases','Low','Local',
     'At least one computer no longer gets security updates, and no other computer is confirmed to receive them. We do not suggest installing a model until security support is confirmed.',
     'On a Mac or other system, check for system updates first. On Windows 10 (version 22H2), look for “Enroll now” under Settings → Update & Security → Windows Update. Extended Security Updates run to October 12, 2027, at no extra cost if you sync your PC settings. Once enrolled, change your answer to “Yes” and run this check again. Otherwise keep private files off it.',
     'https://www.microsoft.com/en-us/windows/extended-security-updates',120);
 } else if(best){
   add('local','Use the computer you already own','$0 additional hardware; electricity','Low–medium','Local if the runtime and tools stay offline',
      (best.source==='example'?'The fictional example clears our conservative trial screen. In a real device, try ':'Your reported specs clear our conservative trial screen. Start with ')+model+'. This is not a compatibility test. '+limit,first+' Check available RAM, disk, CPU/driver support and speed before using real data.',comfort==='builder'?SOURCES.llamaCpp:SOURCES.ollama,priority==='cheap'||priority==='private'?100:80);
 } else if(pending.length){
   add('conditional','Try local AI after two quick checks','$0 additional hardware; electricity','Low–medium','Local if the runtime stays offline',
       'Your reported memory is promising for a small local-model trial. Security updates or free space are not confirmed. This does not mean your device is unsuitable. '+limit,
       'Check that your OS still receives security updates and there is sufficient free storage (our initial screen uses 12 GiB). Then check runtime compatibility and try Qwen3.5 2B in a compatible format using a fictional task. Do not install until the checks pass.',SOURCES.ollama,priority==='private'||priority==='cheap'?100:80);
 }else{
   add('check',phoneOnly?'Start with your phone, without buying a PC':'Find your best $0 starting point','$0','Low','Local','You do not need to know your specs yet. A small local model may be possible; a weak or unsupported device may instead support simpler tasks. '+limit,
       phoneOnly?'For offline AI, check whether your exact phone and OS support a reputable local app before installing. Desktop-model fit rules do not apply to phones. Use the practice task below or an eligible cloud route only if you allowed cloud.':'On Windows open Settings → System → About and Storage; on a Mac use About This Mac and Storage. If a supported computer has at least 8 GiB RAM and 12 GiB free, consider a small 2B model trial after checking runtime compatibility. Otherwise skip installation and use the practice task below.',null,99);
 }
 if(cloud!=='none'&&!securityFirst){
   add('api',budget==='zero'?'Try an eligible free cloud option':cloud==='paygo'?'Try usage-based cloud AI':'Try a hosted AI service',budget==='zero'?'$0 only within eligible free allowance; never enable paid billing':cloud==='paygo'?'Usage-based; verify quotas and billing':'Free tiers or subscriptions; terms vary','Low','Provider processes the prompts',
       'Works without buying a GPU. A normal virtual machine can run lightweight CPU tasks; hosted inference provides GPU/model access. '+limit,
       budget==='zero'?'Use an eligible free allowance without payment or billing upgrades; otherwise skip. Do not send private material.':'Try the same synthetic task on an eligible free tier or capped pay-as-you-go account; do not send private material. Confirm current pricing and retention.',SOURCES.cloud,priority==='easy'||priority==='speed'?110:85);
   if(['media','train','code'].includes(goal)&&comfort!=='simple'&&budget!=='zero'){
     add('rent','Rent a GPU for short experiments','Hourly/second billing + storage/egress','High','Remote host; avoid private inputs','A short GPU rental may beat a hardware purchase for occasional rendering or fine-tuning. It requires compatible software, not just a VM.',
       'Price a short experiment with a hard budget; terminate compute and check persistent storage charges. Compare measured job cost with local alternatives.',SOURCES.gpu,priority==='speed'?102:65);
   }
 }
 if(knownLimited&&budget!=='zero'){
   add('upgrade','Check one targeted upgrade','Part price unknown until model is identified',diy==='no'?'Ask a technician':'Medium','Local','RAM or disk might be limiting a small-model trial. More disk capacity alone does not increase GPU memory or model speed.',
       'Check motherboard/laptop model, RAM generation and slots, SSD interface, availability, installed OS and power; only then fetch exact compatible offers.',null,priority==='cheap'||priority==='private'?95:60);
 }
 if(!securityFirst&&computers.filter(d=>d.source!=='browser-estimate').length>1&&comfort!=='simple'){
   add('workers','Give each old machine a specialist job','$0 new equipment if suitable; energy varies','Medium–high','Local if all nodes trusted',
       'Use verified, supported machines for separate jobs such as retrieval, tests, transcription or receipts. Do not add RAM across machines as if it were one computer.',
       'Benchmark a single machine first, then parallel independent jobs. Only test model sharding over a private network if needed.',SOURCES.localai,priority==='cheap'||priority==='private'?88:65);
 }
 if(budget==='flex'){
   add('new','Compare a refurbished or newer machine','Get a live quote; no recommendation to buy yet','Low–medium','Local if configured locally','Apple Silicon unified memory may suit privacy and ease; a supported used GPU PC may suit DIY and upgradeability. Match the tested workload, not model marketing.',
       'Compare verified capacity, memory bandwidth, actual model throughput, energy, warranty and supported software against upgrading or renting.',comfort==='simple'?SOURCES.mac:SOURCES.refurb,priority==='speed'&&cloud==='none'?90:52);
 }
 if(comfort==='builder'&&diy==='yes'&&budget!=='zero'){
   add('build','Build with compatible parts first','Only buy verified missing parts','High','Local','Reuse case, drives and GPU only if compatible. A CPU/RAM/GPU/PSU combination needs physical and software checks.',
       'Inventory exact board, socket, RAM type, PSU connectors/capacity, case clearance, graphics driver and cooling. Never mix modular PSU cables.',null,priority==='private'?87:58);
 }
 if(unpatched) {
   add('reuse','Repurpose or retire equipment','$0 additional equipment; possible resale value','Low–medium','Do not put secrets on unsupported systems',
       'An unsupported or inefficient device may be more useful as isolated encrypted backup, offline lab, resale, donation or responsible recycling.',
       'Check health, operating-system support and energy use; preserve and securely wipe data before transfer or recycling.',null,unpatched?94:75);
 }
 // A useful no-spend route exists even with no confirmed hardware. Distinct from model fit.
 add('practice','Try a useful task before buying anything','$0 new hardware','Low','Local: use synthetic or non-sensitive material',
     'Test the work itself first. Start manually or use an already-working, authorized local tool; no model installation or cloud service required. '+limit,
     first+' Write down whether the result is correct and how long it takes.',null,best?73:86);
 if(!securityFirst&&(best||pending.length)){
   add('tune','Get more from the device you already own','$0 new hardware; electricity','Low–medium','Local',
     'Use shorter inputs, close unused apps, choose a smaller compatible model and compare results against the same task. This is a test plan, not a speed claim.', 'After OS, storage and runtime checks pass, compare a short task in two configurations. Keep the one with better verified accuracy and acceptable latency.',null,78);
 }else{
   add('borrow','Check a second device or borrow a supported computer','$0 if already available','Low','Local only on a trusted, owner-approved device',
     'An old laptop, desktop, or another device may have more suitable memory or software. We cannot assume its capabilities without the details.', 'Add another device or check a borrowed computer with permission. Keep sensitive data off untrusted machines; do the first trial on fictional input.',null,75);
 }
 candidates.sort((a,b)=>b.score-a.score);
 const options=candidates.slice(0,3);
 if(!options.some(x=>['local','conditional','check','practice','tune','borrow'].includes(x.id))){
   const free=candidates.find(x=>['local','conditional','check','practice','tune','borrow'].includes(x.id));
   if(free)options[options.length-1]=free;
 }
 return {goal:GOALS[goal].label,first,limit,priority,cloud,budget,comfort,diy,devices:rows,best:best||null,unknown,unpatched,options,alternatives:candidates.filter(c=>!options.includes(c)),evidence:'RULE-BASED PLAN • NOT BENCHMARKED',
  sources:[SOURCES.qwen,SOURCES.qwen4b,SOURCES.gemma,SOURCES.ollama,SOURCES.cloud,SOURCES.gpu,SOURCES.mac,SOURCES.memory]};
}
function monthlyEnergy(watts,hoursPerDay,rate){
 if([watts,hoursPerDay,rate].some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0)||hoursPerDay>24)throw Error('Enter valid watts, hours (0–24), and electricity rate.');
 return Math.round(watts/1000*hoursPerDay*30*rate*100)/100;
}
if(typeof module!=='undefined'&&module.exports)module.exports={decision,monthlyEnergy,GOALS,SOURCES};
