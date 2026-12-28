import fs from 'node:fs';
const read=n=>fs.readFileSync(new URL(n,import.meta.url),'utf8');
let html=read('template.html');
for(const [tag,path] of Object.entries({CSS:'assets/styles.css',PROFILE:'profile.cjs',DECISION:'decision.cjs',APP:'assets/app.js'}))html=html.replace('/* '+tag+' */',()=>read(path));
fs.writeFileSync(new URL('../my-computer.html',import.meta.url),html);
