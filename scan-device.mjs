#!/usr/bin/env node
// Read-only, dependency-free, no network. Inspect source before running.
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const gib = n => Math.round(Number(n)/2**30*10)/10;
const clean = s => typeof s === 'string' ? s.replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,100) : '';
const cmd = (file,args) => execFileSync(file,args,{encoding:'utf8',timeout:8000,maxBuffer:256*1024,windowsHide:true,stdio:['ignore','pipe','ignore']});
function graphics(){
  try {
    if(process.platform==='win32'){
      const ps=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
      const rows=JSON.parse(cmd(ps,['-NoLogo','-NoProfile','-NonInteractive','-Command','@(Get-CimInstance Win32_VideoController | Select-Object Name) | ConvertTo-Json -Compress']));
      return (Array.isArray(rows)?rows:[rows]).filter(Boolean).slice(0,8).map(g=>({model:clean(g.Name),vramGiB:null})); // AdapterRAM can overflow; never guess
    }
    if(process.platform==='darwin'){
      const a=JSON.parse(cmd('/usr/sbin/system_profiler',['SPDisplaysDataType','-json','-detailLevel','mini']));
      return (a.SPDisplaysDataType||[]).slice(0,8).map(g=>({model:clean(g.sppci_model||g._name),vramGiB:null}));
    }
    if(process.platform==='linux'){
      const a=fs.readdirSync('/sys/class/drm').filter(n=>/^card\d+$/.test(n));
      return a.slice(0,8).flatMap(n=>{try{const d='/sys/class/drm/'+n+'/device/';const vendor=fs.readFileSync(d+'vendor','utf8').trim(),id=fs.readFileSync(d+'device','utf8').trim();let vramGiB=null;try{const v=Number(fs.readFileSync(d+'mem_info_vram_total','utf8'));if(v>0&&Number.isFinite(v))vramGiB=gib(v);}catch{};return [{model:clean('PCI '+vendor+':'+id),vramGiB}];}catch{return []}});
    }
  }catch{} return [];
}
let diskFreeGiB=null; try{const d=fs.statfsSync(process.cwd());diskFreeGiB=gib(d.bavail*d.bsize)}catch{}
const cpus=os.cpus();
const profile={schema:'trustshell.hardware.v0',source:'local-scan',os:process.platform,arch:process.arch,cpu:clean(cpus[0]?.model),logicalCores:cpus.length||null,ramGiB:gib(os.totalmem()),diskFreeGiB,gpus:graphics()};
// No hostname, serial numbers, device identifiers, paths, IP, file listings, credentials, or process lists.
console.log(JSON.stringify(profile,null,2));
