const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {decision,monthlyEnergy,GOALS}=require('./decision.cjs');
const device={schema:'trustshell.hardware.v0',source:'manual',os:'win32',arch:'x64',cpu:'fictional i7',ramGiB:16,diskFreeGiB:60,gpus:[],supported:'yes'};
const input={goal:'admin',comfort:'guided',priority:'cheap',cloud:'none',budget:'zero',devices:[device]};
const ids=d=>[...d.options,...d.alternatives].map(x=>x.id);
test('supported 16 GiB device suggests local first at zero spend',()=>assert.equal(decision(input).options[0].id,'local'));
test('low disk blocks local recommendation',()=>assert.ok(!ids(decision({...input,devices:[{...device,diskFreeGiB:1}]})).includes('local')));
test('zero disk blocks local recommendation',()=>assert.ok(!ids(decision({...input,devices:[{...device,diskFreeGiB:0}]})).includes('local')));
test('unknown update status blocks model suggestion',()=>assert.ok(!ids(decision({...input,devices:[{...device,supported:'unknown'}]})).includes('local')));
test('unsupported device suggests reuse, no inference',()=>{const d=decision({...input,devices:[{...device,supported:'no'}]});assert.ok(ids(d).includes('reuse'));assert.ok(!ids(d).includes('local'))});
test('browser hints never qualify',()=>assert.equal(decision({...input,devices:[{...device,source:'browser-estimate'}]}).options[0].id,'check'));
test('no hardware still yields useful general options',()=>assert.ok(decision({...input,devices:[]}).options.length>=2));
test('private preference forcibly excludes cloud',()=>{const d=decision({...input,priority:'private',cloud:'open',comfort:'builder',budget:'flex',goal:'train'});assert.equal(d.cloud,'none');assert.ok(!ids(d).some(x=>['api','rent'].includes(x)))});
test('zero hardware spend prevents upgrade, build, new and rental',()=>assert.ok(!ids(decision({...input,cloud:'open',comfort:'builder',goal:'train'})).some(x=>['upgrade','new','build','rent'].includes(x))));
test('zero budget cloud is free-only',()=>assert.match(decision({...input,cloud:'paygo'}).options.find(x=>x.id==='api').cost,/free allowance/));
test('no DIY for nontechnical user',()=>assert.ok(!ids(decision({...input,comfort:'simple',budget:'flex'})).includes('build')));
test('explicit flexible budget compares new machine',()=>assert.ok(ids(decision({...input,budget:'flex'})).includes('new')));
test('paygo + speed + media can compare rented GPU',()=>assert.ok(ids(decision({...input,budget:'small',cloud:'paygo',priority:'speed',goal:'media',comfort:'builder'})).includes('rent')));
test('several devices with guided comfort suggest job-level workers',()=>assert.ok(ids(decision({...input,devices:[device,device]})).includes('workers')));
test('small supported RAM yields lower model size',()=>assert.match(decision({...input,devices:[{...device,ramGiB:8}]}).options[0].why,/Qwen3.5 2B/));
test('example never overrides actual infeasible machine',()=>assert.ok(!ids(decision({...input,devices:[{...device,source:'example'},{...device,ramGiB:2}]})).includes('local')));
test('example explicitly labeled',()=>assert.match(decision({...input,devices:[{...device,source:'example'}]}).options[0].why,/fictional/));
test('unknown preferences safe defaults',()=>assert.equal(decision({goal:'invalid',cloud:'invalid',devices:[]}).cloud,'none'));
test('plan removes unrelated identifiers',()=>assert.ok(!JSON.stringify(decision({...input,devices:[{...device,serial:'CANARY'}]})).includes('CANARY')));
test('energy formula',()=>assert.equal(monthlyEnergy(30,24,.35),7.56));
test('invalid energy rejected',()=>assert.throws(()=>monthlyEnergy(30,25,.35)));
test('six work goals include limits and suggested first tasks',()=>{assert.equal(Object.keys(GOALS).length,6);for(const goal of Object.keys(GOALS)){const d=decision({...input,goal});assert.ok(d.first&&d.limit);assert.ok(d.options.length<=3)}});
test('exhaustive decision grid guards all cloud/budget combinations',()=>{let n=0;for(const goal of Object.keys(GOALS))for(const comfort of ['simple','guided','builder'])for(const priority of ['cheap','private','speed','easy'])for(const cloud of ['none','paygo','open'])for(const budget of ['zero','small','flex']){const d=decision({goal,comfort,priority,cloud,budget,devices:[device]});n++;assert.ok(d.options.length>=1&&d.options.length<=3);if(cloud==='none'||priority==='private')assert.ok(!ids(d).some(x=>['api','rent'].includes(x)));if(budget==='zero')assert.ok(!ids(d).some(x=>['new','build','upgrade','rent'].includes(x)));if(comfort==='simple')assert.ok(!ids(d).includes('build'));}assert.equal(n,648)});
test('HTML embeds scripts and CSP; all scripts parse',()=>{const html=fs.readFileSync('../my-computer.html','utf8');assert.match(html,/connect-src https:\/\/repid-engine-production\.up\.railway\.app;/);assert.ok(!/<script[^>]+src=/.test(html));for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1])});
test('technical skill alone never assumes willingness to assemble',()=>assert.ok(!ids(decision({...input,comfort:'builder',budget:'flex',diy:'no'})).includes('build')));
test('explicit skilled DIY preference allows build route',()=>assert.ok(ids(decision({...input,comfort:'builder',budget:'flex',diy:'yes'})).includes('build')));
test('unknown security updates yields a conditional local path, not retirement',()=>{const d=decision({...input,goal:'study',devices:[{...device,supported:'unknown'}]});assert.equal(d.options[0].id,'conditional');assert.ok(!ids(d).includes('reuse'));assert.match(d.options[0].next,/Do not install until the checks pass/)});
test('missing storage with adequate reported memory yields a conditional path',()=>assert.equal(decision({...input,devices:[{...device,diskFreeGiB:null}]}).options[0].id,'conditional'));
test('unknown equipment no artificial model fit, still three useful routes',()=>{const d=decision({...input,devices:[]});assert.equal(d.options.length,3);assert.ok(ids(d).includes('practice')&&ids(d).includes('borrow'));assert.ok(!ids(d).includes('local'));assert.ok(d.first)});
test('private docs on supported 16 GiB laptop returns three distinct no-spend routes',()=>{const d=decision({...input,goal:'study'});assert.equal(d.options.length,3);assert.equal(new Set(d.options.map(o=>o.id)).size,3);assert.ok(!ids(d).some(x=>['api','rent'].includes(x)))});
test('phone hardware never receives desktop local fit even with RAM',()=>{const d=decision({...input,devices:[{...device,deviceType:'phone'}]});assert.ok(!ids(d).includes('local')&&!ids(d).includes('conditional'));assert.match(d.options[0].title,/phone/)});
test('unsupported device alone eligible for retirement advice',()=>{const d=decision({...input,devices:[{...device,supported:'no'}]});assert.ok(ids(d).includes('reuse'));assert.ok(!ids(d).includes('local')&&!ids(d).includes('conditional'))});
test('a free actionable route always appears with top options and no spend violation',()=>{let n=0;for(const goal of Object.keys(GOALS))for(const comfort of ['simple','guided','builder'])for(const priority of ['cheap','private','speed','easy'])for(const cloud of ['none','paygo','open'])for(const budget of ['zero','small','flex'])for(const devices of [[],[{...device,supported:'unknown'}],[{...device,diskFreeGiB:0}],[{...device,supported:'no'}],[device]]){const d=decision({goal,comfort,priority,cloud,budget,devices});n++;assert.ok(d.options.length>=2&&d.options.length<=3);assert.ok(d.options.some(o=>['local','conditional','check','practice','tune','borrow'].includes(o.id)));if(cloud==='none'||priority==='private')assert.ok(!ids(d).some(x=>['api','rent'].includes(x)));if(budget==='zero')assert.ok(!ids(d).some(x=>['new','build','upgrade','rent'].includes(x)));}assert.equal(n,3240)});
test('no browser GPU/RAM inference, no localStorage, no external scripts',()=>{const app=fs.readFileSync('assets/app.js','utf8');const html=fs.readFileSync('../my-computer.html','utf8');assert.ok(!/localStorage|XMLHttpRequest/.test(app));assert.equal(app.match(/fetch\(/g).length,1);assert.match(app,/body: JSON\.stringify\(\{ email: [^\n]*source: "aideaguy", ref_code: "my-computer"/);assert.ok(!/<script[^>]+src=/.test(html));assert.ok(!/@font-face/.test(html));assert.match(html,/Not a hardware scan/);assert.match(html,/Not sure \(we will help you check\)/)});

test('unsupported computer leads with security and names no model',()=>{const d=decision({...input,priority:'easy',cloud:'open',devices:[{...device,supported:'no'}]});assert.equal(d.options[0].id,'security');assert.match(d.options[0].next,/October 12, 2027/);assert.ok(!/Qwen|Gemma|small local model/.test(d.options[0].why+d.options[0].next));assert.ok(!ids(d).includes('check')&&!ids(d).includes('api'))});
test('page makes no TrustShell claim and offers a place to follow',()=>{const html=fs.readFileSync('../my-computer.html','utf8');assert.ok(!/powered by TrustShell/i.test(html));assert.match(html,/linkedin\.com\/groups\/41401385/)});

test('a phone plus one computer is not two computer workers',()=>assert.ok(!ids(decision({...input,comfort:'guided',devices:[device,{...device,deviceType:'phone'}]})).includes('workers')));
test('browser clues do not count as a second computer',()=>assert.ok(!ids(decision({...input,comfort:'guided',devices:[device,{...device,source:'browser-estimate'}]})).includes('workers')));

test('unsupported computer leads with security even if imported and cloud or spend is allowed',()=>{
 const d=decision({...input,comfort:'builder',priority:'speed',cloud:'open',budget:'flex',devices:[{...device,source:'local-scan',supported:'no'}]});
 assert.equal(d.options[0].id,'security'); assert.ok(!ids(d).includes('local')&&!ids(d).includes('conditional')&&!ids(d).includes('api'));
});
test('low RAM stays below 4 GiB and does not qualify for local inference',()=>{
 const scanner=fs.readFileSync('../scan-device.mjs','utf8');
 const gibLine=scanner.match(/^const gib = (.*);$/m)[1];
 const gib=vm.runInNewContext(gibLine);
 assert.equal(gib(3.99*2**30),3.9);
 assert.equal(gib(2.5*2**30),2.5);
 assert.equal(gib(4*2**30),4);
 const r=decision({...input,devices:[{...device,source:'local-scan',ramGiB:3.9}]});
 assert.equal(r.devices[0].ramGiB,3.9);
 assert.ok(!ids(r).includes('local')&&!ids(r).includes('conditional'));
});
test('restart clears imported scan, both update selectors, stale result and resets safe defaults',()=>{
 const app=fs.readFileSync('assets/app.js','utf8');
 const start=app.indexOf('document.getElementById("restartBtn").addEventListener("click", function () {');
 assert.ok(start>=0);
 const end=app.indexOf('\n  });',start);
 const body=app.slice(start,end+6);
 const els=new Map();
 function get(id){if(!els.has(id))els.set(id,{value:'yes',checked:true,open:true,textContent:'old',setAttribute(){},addEventListener(n,fn){this.fn=fn}});return els.get(id)}
 const state={goal:'private',budget:'open',hands:'tinker',privacy:'cloud_ok',scan:{ramGiB:3.9},devices:[{type:'laptop_basic'}],browserEst:{mem:4}};
 const context=vm.createContext({state,lastResult:{profiles:[{}]},document:{getElementById:get,querySelectorAll:()=>[]},updatePreferenceSummary(){},renderDevices(){},showStep(){}});
 vm.runInContext(body,context); get('restartBtn').fn();
 assert.equal(state.scan,null); assert.equal(context.lastResult,null); assert.equal(get('scanImport').value,''); assert.equal(get('updatesSel').value,'unknown'); assert.equal(get('scanUpdates').value,'unknown'); assert.equal(state.privacy,'nocloud'); assert.equal(state.budget,'zero'); assert.equal(get('includeHw').checked,false);
});

test('formProfiles keeps an unknown or unselected main device marked unsupported, but not an empty placeholder',()=>{
 const app=fs.readFileSync('assets/app.js','utf8');
 const start=app.indexOf('function formProfiles(){');
 const end=app.indexOf('\n  function decide()',start);
 assert.ok(start>=0&&end>start);
 const body=app.slice(start,end);
 const fakeScan={...device,source:'local-scan',supported:'yes'};
 const fields={ramSel:'',diskSel:'',vramSel:'',updatesSel:'no',scanUpdates:'yes'};
 const state={devices:[{type:'unknown'}],model:'',scan:null};
 const context=vm.createContext({state,devInfo:type=>type==='unknown'?{kind:'unknown',name:"I don't know"}:null,document:{getElementById:id=>({value:fields[id]})},readNumber:id=>fields[id]===''?null:Number(fields[id])});
 const formProfiles=vm.runInContext(body+'\nformProfiles',context);
 for(const type of ['unknown',null]){
   state.devices=[{type}];
   fields.updatesSel='no';
   const rows=formProfiles();
   assert.equal(rows.length,1); assert.equal(rows[0].supported,'no');
   const result=decision({...input,devices:rows});
   assert.equal(result.options[0].id,'security');
   assert.ok(!ids(result).includes('local')&&!ids(result).includes('conditional'));
 }
 fields.updatesSel='unknown'; state.devices=[{type:'unknown'}]; state.scan=fakeScan;
 const rows=formProfiles(); assert.equal(rows.length,1); assert.equal(rows[0].source,'local-scan');
 assert.ok(!ids(decision({...input,devices:rows})).includes('workers'));
 state.scan=null; assert.equal(formProfiles().length,0);
});

test('mixed unsupported and unconfirmed computers prioritize security without hiding a separately supported computer',()=>{
 const app=fs.readFileSync('assets/app.js','utf8');
 const start=app.indexOf('function formProfiles(){'),end=app.indexOf('\n  function decide()',start);
 assert.ok(start>=0&&end>start);
 const fields={ramSel:'',diskSel:'',vramSel:'',updatesSel:'no',scanUpdates:'unknown'};
 const state={devices:[{type:'unknown'}],model:'',scan:{...device,source:'local-scan'}};
 const context=vm.createContext({state,devInfo:type=>({kind:type==='phone'?'phone':'unknown',name:type||"I don't know"}),document:{getElementById:id=>({value:fields[id]})},readNumber:id=>fields[id]===''?null:Number(fields[id])});
 const formProfiles=vm.runInContext(app.slice(start,end)+'\nformProfiles',context);
 function expectSecurity(rows){
   const d=decision({...input,comfort:'builder',budget:'flex',cloud:'open',devices:rows});
   assert.equal(d.options[0].id,'security');
   assert.ok(!ids(d).some(x=>['local','conditional','api','rent','tune','workers'].includes(x)));
   assert.match(d.options[0].why,/no other computer|none .* confirmed/i);
 }
 for(const type of ['unknown',null,'laptop_basic']){
   state.devices=[{type}]; fields.updatesSel='no'; fields.scanUpdates='unknown';
   expectSecurity(formProfiles());
 }
 fields.scanUpdates='yes';
 assert.equal(decision({...input,devices:formProfiles()}).options[0].id,'local');
 fields.updatesSel='unknown'; fields.scanUpdates='unknown'; state.devices=[{type:'unknown'}];
 assert.equal(decision({...input,devices:formProfiles()}).options[0].id,'conditional');
 fields.scanUpdates='no'; state.devices=[{type:'laptop_basic'}];
 expectSecurity(formProfiles());
 expectSecurity([{...device,supported:'no'},{...device,deviceType:'phone',supported:'yes'}]);
 expectSecurity([{...device,supported:'no'}]);
});
