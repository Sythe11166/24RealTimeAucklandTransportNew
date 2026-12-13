// Heartbeat for the data loop: node scripts/heartbeat.mjs valorant=ok news=fail ...
// Writes data/heartbeat.json so the iPad can tell when the loop has stopped.
// To keep commits down it only rewrites the file when a script's result changed or the last beat is 30+ min old.
import fs from 'node:fs';
const P='data/heartbeat.json',now=Date.now();
const res=Object.fromEntries(process.argv.slice(2).map(a=>a.split('=')).filter(x=>x.length===2));
let old={};try{old=JSON.parse(fs.readFileSync(P,'utf8'))}catch{}
const t0=Date.parse(old.t)||0,same=JSON.stringify(old.res||{})===JSON.stringify(res);
if(same&&now-t0<30*6e4){console.log('heartbeat: unchanged');process.exit(0)}
// per feed: last = the last failed pass, ok = the last good one, so the iPad can say "Valorant failing since 12:57pm" and ignore a single bad pass
const iso=new Date(now).toISOString(),last={...(old.last||{})},ok={...(old.ok||{})};
for(const[k,v]of Object.entries(res)){if(v==='fail')last[k]=iso;else ok[k]=iso}
fs.writeFileSync(P,JSON.stringify({t:iso,res,last,ok,run:process.env.GITHUB_RUN_ID||''})+'\n');
console.log('heartbeat:',JSON.stringify(res));
