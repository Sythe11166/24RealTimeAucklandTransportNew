// The loop's readers must be able to say they failed (30 Dec 2026). Here: videos, with a pretend YouTube. News is in general.py, Valorant throws by itself.
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'../..'),bad=[];
const run=(name,how)=>{const d=fs.mkdtempSync(path.join(os.tmpdir(),'yt-'));fs.mkdirSync(d+'/data');fs.writeFileSync(d+'/data/yt-channels.json','["@a","@b"]');
  const v={id:'known1',t:'Kept',ch:'A',av:'',ts:Date.now()-864e5,th:'x',g:'main'};fs.writeFileSync(d+'/data/yt.json',JSON.stringify({at:0,ch:{'@a':{id:'UC'+'a'.repeat(22),n:'A',av:''},'@b':{id:'UC'+'b'.repeat(22),n:'B',av:''}},v:[v]}));
  const stub=d+'/stub.mjs';fs.writeFileSync(stub,`globalThis.fetch=async u=>{u=String(u);const how=${JSON.stringify(how)},b=u.includes('b'.repeat(22));if(how==='refused'||(how==='one'&&b))return new Response('',{status:503});if(how==='down')throw new Error('down');return new Response(u.includes('feeds')?'<feed></feed>':'',{status:u.includes('playlist')?404:200})}`);
  const r=spawnSync(process.execPath,['--import',stub,root+'/scripts/yt.mjs','--force'],{cwd:d,encoding:'utf8',env:{...process.env,YT_MARK:d+'/mark'}}),again=spawnSync(process.execPath,['--import',stub,root+'/scripts/yt.mjs'],{cwd:d,encoding:'utf8',env:{...process.env,YT_MARK:d+'/mark'}}).status,j=JSON.parse(fs.readFileSync(d+'/data/yt.json','utf8'));return{again,code:r.status,left:j.v.length,out:r.stdout+r.stderr}};
const want=(n,g,e)=>{const ok=JSON.stringify(g)===JSON.stringify(e);console.log(ok?'ok  ':'BAD ',n,JSON.stringify(g));if(!ok)bad.push(n)};
const f=h=>{const r=run('',h);return[r.code,r.left]};
want('every channel refused: a failed pass, known videos kept',f('refused'),[1,1]);
want('and the quiet quarter of an hour after it still says failed',[run('','refused').again,run('','empty').again],[1,0]);
want('YouTube unreachable: the same',f('down'),[1,1]);
want('one channel refused: quiet',f('one')[0],0);
want('answers with nothing new: fine',f('empty')[0],0);
console.log(bad.length?'feeds FAILED':'feeds ok');process.exit(bad.length?1:0);
