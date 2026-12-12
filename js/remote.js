/* phone remote (remote.html): moved out of the page so the page can forbid inline scripts */
/* the key and channel come in the link after "#" (never sent to any server) and are remembered on this phone */
const $=id=>document.getElementById(id);
const P=new URLSearchParams(location.hash.slice(1));if(P.get('t')&&P.get('k')){try{localStorage.setItem('rmt',P.get('t'));localStorage.setItem('rmk',P.get('k'))}catch(e){}}
const T=P.get('t')||localStorage.getItem('rmt'),K=P.get('k')||localStorage.getItem('rmk');
const b64u={e:b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),d:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0))};
let key=null,S=null,seen=0;
const NAMES={muffled:'Muffled',roof:'Tin roof',steady:'Steady',window:'Window'};
async function k(){if(!key)key=await crypto.subtle.importKey('raw',b64u.d(K),'AES-GCM',false,['encrypt','decrypt']);return key}
const aad=kind=>new TextEncoder().encode('glanceos/'+kind+'/v2/'+T);   /* bound to direction and channel, like the iPad */
async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad('cmd')},await k(),new TextEncoder().encode(JSON.stringify(o)));return b64u.e(iv)+'.'+b64u.e(ct)}
async function open_(s){const p=s.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u.d(p[0]),additionalData:aad('status')},await k(),b64u.d(p[1]))))}
let wait=0;
async function send(c,v){if(Date.now()<wait){$('st').innerHTML='<span class="err">The free relay is limiting requests. Try again in a minute.</span>';return}
  const n=b64u.e(crypto.getRandomValues(new Uint8Array(9)));$('dot').className='dot wait';
  try{const r=await fetch('https://ntfy.sh/'+T,{method:'POST',body:'c:'+await seal({c,v,t:Date.now(),n})});
    if(r.status===429){wait=Date.now()+6e4;$('st').innerHTML='<span class="err">The free relay is limiting requests. Try again in a minute.</span>'}
    else if(!r.ok)$('st').innerHTML='<span class="err">The relay said no ('+r.status+'). Try again shortly.</span>'}
  catch(e){$('st').innerHTML='<span class="err">Couldn’t reach the relay. Check your connection.</span>'}}
const ago=t=>{if(!t)return'';const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m+' min ago'};
const fmtT=t=>new Date(t).toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit'}).replace(' ','').toLowerCase();
function show(){if(!S)return;$('dot').className='dot ok';
  $('pp').classList.toggle('on',S.p);$('pp').setAttribute('aria-label',S.p?'Pause rain':'Play rain');
  document.querySelectorAll('#ty button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.ty));document.querySelectorAll('#vo button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.v));
  $('nt').classList.toggle('on',!!S.night);$('ntl').textContent=S.night?'Night on':'Night screen';
  $('rt').textContent=S.p?'Playing':'Paused';
  const lf=S.end?Math.round((S.end-Date.now())/6e4):null;
  $('rsub').textContent=NAMES[S.ty]+(S.end?(S.p?(lf>0?' · stops at '+fmtT(S.end)+(lf<120?' ('+lf+' min)':''):' · stopping'):' · would stop at '+fmtT(S.end)):'');
  $('ent').textContent=S.end?fmtT(S.end):'At…';
  $('st').innerHTML=S.lock&&!S.p?'<span class="err">Tap the iPad once so it can play sound.</span>':'<b>Connected</b>'+(S.up?' · data '+ago(S.up):'')}
let es=null,since=0,lastS=0,pollT=0;
async function handle(m){try{if(m.event!=='message'||!String(m.message).startsWith('s:')||String(m.message).length>4096)return;since=Math.max(since,m.time||0);const o=await open_(m.message.slice(2));if(o.t<seen)return;seen=o.t;S=o;lastS=Date.now();show()}catch(e){}}
function connect(){try{es&&es.close()}catch(e){}
  es=new EventSource('https://ntfy.sh/'+T+'/sse');
  es.onopen=()=>{send('ping')};
  es.onerror=()=>{if(!S)$('st').textContent='Connecting to your iPad…';if(es.readyState===2)setTimeout(connect,3000)};
  es.onmessage=ev=>{try{handle(JSON.parse(ev.data))}catch(e){}}}
/* backup check: phones drop live connections when they sleep, so while there's no fresh answer we also ask the relay directly */
async function poll(){if(document.hidden||Date.now()<wait)return;if(es&&es.readyState===1)return;   /* only while the live connection is down */
  try{const r=await fetch('https://ntfy.sh/'+T+'/json?poll=1&since='+(since?since+1:'2m'));if(r.status===429)wait=Date.now()+6e4;else if(r.ok)for(const l of (await r.text()).split('\n'))if(l.trim())await handle(JSON.parse(l))}catch(e){}
  if(!es||es.readyState===2)connect()}
if(!T||!K||!crypto.subtle){$('st').innerHTML='<span class="err">Open the link from your iPad: Settings → Night screen → Control from your phone.</span>';document.querySelectorAll('button').forEach(b=>b.disabled=true)}
else{
  connect();setInterval(poll,15000);
  setTimeout(()=>{if(!S){$('st').textContent='No answer yet. The iPad listens from 7pm until morning, with GlanceOS open on it.';poll()}},8000);
  setTimeout(()=>{if(!S&&Date.now()>=wait)send('ping')},20000);   /* one more ask, in case the first went out before the iPad was listening */
  $('pp').onclick=()=>{const on=$('pp').classList.contains('on');$('pp').classList.toggle('on',!on);send(on?'pause':'play')};
  $('rs').onclick=()=>send('restart');
  $('rf').onclick=()=>{$('st').textContent='Refreshing…';send('refresh')};
  $('nt').onclick=()=>{const on=$('nt').classList.contains('on');$('nt').classList.toggle('on',!on);send('night',on?'off':'on')};
  $('en').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v==='t'){const i=$('ent2');try{i.showPicker?i.showPicker():i.click()}catch(x){i.click()}return}document.querySelectorAll('#en button').forEach(x=>x.classList.toggle('on',x===b));send('end',b.dataset.v)};
  $('ent2').onchange=()=>{const v=$('ent2').value;if(v){document.querySelectorAll('#en button').forEach(x=>x.classList.toggle('on',x.id==='ent'));send('end',v)}};
  $('ty').onclick=e=>{const b=e.target.closest('button');if(b){document.querySelectorAll('#ty button').forEach(x=>x.classList.toggle('on',x===b));send('type',b.dataset.v)}};
  $('vo').onclick=e=>{const b=e.target.closest('button');if(b){document.querySelectorAll('#vo button').forEach(x=>x.classList.toggle('on',x===b));send('vol',b.dataset.v)}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!es||es.readyState===2)connect();else if(Date.now()-lastS>6e4)send('ping')}});
  setInterval(()=>{if(S)show()},3e4);
}
