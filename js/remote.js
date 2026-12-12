/* GlanceOS Pocket (remote.html): when to leave and your next buses, the rain, and the night screen, on your phone.
   The key and channel come in the link after "#" (never sent to any server) and are remembered on this phone.
   Everything goes through ntfy.sh, sealed with that key: bound to its direction and channel, like the iPad.
   Bus times come from the iPad (it answers "ping" with a snapshot), so the AT key never leaves the iPad. */
const $=id=>document.getElementById(id);
const P=new URLSearchParams(location.hash.slice(1));if(P.get('t')&&P.get('k')){try{localStorage.setItem('rmt',P.get('t'));localStorage.setItem('rmk',P.get('k'))}catch(e){}}
const T=P.get('t')||localStorage.getItem('rmt'),K=P.get('k')||localStorage.getItem('rmk');
const b64u={e:b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),d:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0))};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let key=null,S=null,PK=null,seen=0;
const NAMES={muffled:'Muffled',roof:'Tin roof',steady:'Steady',window:'Window'};
async function k(){if(!key)key=await crypto.subtle.importKey('raw',b64u.d(K),'AES-GCM',false,['encrypt','decrypt']);return key}
const aad=kind=>new TextEncoder().encode('glanceos/'+kind+'/v2/'+T);
async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad('cmd')},await k(),new TextEncoder().encode(JSON.stringify(o)));return b64u.e(iv)+'.'+b64u.e(ct)}
async function open_(s){const p=s.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u.d(p[0]),additionalData:aad('status')},await k(),b64u.d(p[1]))))}
let wait=0,lastPing=0;
const say=h=>{$('st').innerHTML=h};
async function send(c,v){if(Date.now()<wait){say('<span class="err">The free relay is limiting requests. Try again in a minute.</span>');return false}
  const n=b64u.e(crypto.getRandomValues(new Uint8Array(9)));if(c==='ping')lastPing=Date.now();connUi();
  try{const r=await fetch('https://ntfy.sh/'+T,{method:'POST',body:'c:'+await seal({c,v,t:Date.now(),n})});
    if(r.status===429){wait=Date.now()+6e4;say('<span class="err">The free relay is limiting requests. Try again in a minute.</span>');return false}
    if(!r.ok){say('<span class="err">The relay said no ('+r.status+'). Try again shortly.</span>');return false}return true}
  catch(e){say('<span class="err">Couldn’t reach the relay. Check your connection.</span>');return false}}
const ago=t=>{if(!t)return'';const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':Math.round(m/60)+' h ago'};
const fmtT=t=>{const d=new Date(t);let h=d.getHours(),m=d.getMinutes();return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?'am':'pm')};
const fmtM=m=>{const h=Math.floor(m/60)%24,mm=m%60;return (h%12||12)+':'+String(mm).padStart(2,'0')+(h<12?'am':'pm')};
let lastS=0;
/* ---------- header: date, title, connection ---------- */
const DL=new Intl.DateTimeFormat('en-NZ',{weekday:'long',day:'numeric',month:'long'});
function connUi(){const c=$('conn'),fresh=lastS&&Date.now()-lastS<3*6e4,asking=lastPing&&Date.now()-lastPing<2e4&&!fresh;
  c.className='conn'+(fresh?' ok':asking||!lastS?' wait':'');$('connT').textContent=fresh?'iPad':asking||!lastS?'Connecting':'iPad '+ago(lastS)}
/* ---------- tabs ---------- */
function tab(p){document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));
  document.querySelectorAll('.pg').forEach(s=>s.classList.toggle('on',s.id==='p-'+p));$('ttl').textContent=$('p-'+p).dataset.t;
  try{localStorage.setItem('pktab',p)}catch(e){}window.scrollTo(0,0);if(p==='now')maybePing()}
document.querySelector('.tabs nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)tab(b.dataset.p)});
/* ---------- Now ---------- */
const WXG={sun:'<circle cx="20" cy="20" r="7" fill="#ffd9a6"/><path d="M20 5v4M20 31v4M5 20h4M31 20h4M9.4 9.4l2.8 2.8M27.8 27.8l2.8 2.8M9.4 30.6l2.8-2.8M27.8 12.2l2.8-2.8" stroke="#ffd9a6" stroke-width="2.4" stroke-linecap="round"/>',
  moon:'<path d="M27 25.5A10 10 0 0 1 16.5 11 10 10 0 1 0 27 25.5z" fill="#c9d3ea"/>',
  cloud:'<path d="M12 29a6.5 6.5 0 0 1-.6-13A8.5 8.5 0 0 1 27.6 14.5 6 6 0 0 1 28 29z" fill="#dfe6ef"/>',
  rain:'<path d="M12 24a6.5 6.5 0 0 1-.6-13A8.5 8.5 0 0 1 27.6 9.5 6 6 0 0 1 28 24z" fill="#dfe6ef"/><path d="M14 28l-1.4 4M20 28l-1.4 4M26 28l-1.4 4" stroke="#3b82d6" stroke-width="2.6" stroke-linecap="round"/>',
  part:'<circle cx="15" cy="14" r="5.5" fill="#ffd9a6"/><path d="M15 3.5v2.6M4.5 14h2.6M7.6 6.6l1.8 1.8M22.4 6.6l-1.8 1.8" stroke="#ffd9a6" stroke-width="2.2" stroke-linecap="round"/><path d="M15 33a6 6 0 0 1-.5-12A8 8 0 0 1 29.6 19.6 5.6 5.6 0 0 1 30 33z" fill="#dfe6ef" stroke="#161d2e" stroke-width="2"/>',
  partn:'<path d="M20 17.5A7.5 7.5 0 0 1 12.5 7 7.5 7.5 0 1 0 20 17.5z" fill="#c9d3ea"/><path d="M15 33a6 6 0 0 1-.5-12A8 8 0 0 1 29.6 19.6 5.6 5.6 0 0 1 30 33z" fill="#dfe6ef" stroke="#161d2e" stroke-width="2"/>',
  storm:'<path d="M12 23a6.5 6.5 0 0 1-.6-13A8.5 8.5 0 0 1 27.6 8.5 6 6 0 0 1 28 23z" fill="#a9b6cf"/><path d="M21 24l-4 6h4l-2 5" fill="none" stroke="#ff8a00" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'};
const wxIcon=w=>{const k=w.k==='sun'?(w.d?'sun':'moon'):w.k==='part'?(w.d?'part':'partn'):w.k==='rain'?'rain':w.k==='storm'?'storm':'cloud';
  return '<svg viewBox="0 0 40 40" aria-hidden="true">'+WXG[k]+'</svg>'};
function busRows(){const p=PK,now=Date.now();return (p.L||[]).map(b=>({...b,m:Math.floor((b.e*1000-now)/6e4)})).filter(b=>b.m>=-1)}
function renderNow(){const p=PK;if(!p){connUi();return}
  const hero=$('hero'),hl=$('hlab'),hn=$('hnum'),hs=$('hsub'),htl=$('htl'),hch=$('hch'),list=$('list');
  if(p.need){hl.textContent='Your iPad';hn.className='hn txt';hn.textContent=p.need==='key'?'Needs its AT key':'Needs your stop';hs.textContent=p.need==='key'?'Add your free Auckland Transport key in Settings › Connections on the iPad.':'Add your stop in Settings › Bus on the iPad.';
    htl.innerHTML='';hch.innerHTML='';list.innerHTML='<div class="empty">No buses until the iPad is set up</div>';$('ban').hidden=true;$('tom').hidden=true;renderWx();fresh();return}
  const R=busRows(),wm=p.wm||0,i=R.findIndex(b=>b.m-wm>=0),c=i>=0?R[i]:null,n=c?R.slice(i+1).find(b=>b.r):null;
  /* hero: when to leave (or why not) */
  htl.innerHTML='';hch.innerHTML='';
  if(p.nb||p.hd){hl.textContent=p.hd?'Home today':'Weekend morning';hn.className='hn txt';hn.textContent=p.hd?'No commute':'No bus needed';
    hs.textContent=c?'Your next '+c.r+' is at '+fmtT(c.e*1000)+(c.h?' to '+c.h:''):'No buses in the next 2 hours'}
  else if(!c){hl.textContent='Next bus';hn.className='hn txt';hn.textContent=R.length?'Too late':'None soon';hs.textContent=R.length?'The '+R[0].r+' in '+Math.max(0,R[0].m)+' min is too close to catch':'No '+((p.L&&p.L[0]&&p.L[0].r)||'bus')+' in the next 2 hours'}
  else{const lv=c.m-wm,go=lv<=0;hl.textContent=go?'Leave now':'Leave in';hn.className='hn'+(lv<=2?' now':'');hn.innerHTML=go?'Go':lv+'<small>min</small>';
    hs.textContent='for the '+fmtT(c.e*1000)+' '+c.r+(c.h?' to '+c.h:'');
    const cols=[['<b>'+fmtT((c.e-wm*60)*1000)+'</b><span>Leave home</span>',''],['<b>'+fmtT(c.e*1000)+'</b><span>'+esc(p.st||'Your stop')+'</span>','on']];
    if(c.o)cols.push(['<b>'+fmtT(c.o*1000)+'</b><span>Off · '+c.on+' stops</span>','']);
    htl.innerHTML='<div class="tl" style="--n:'+cols.length+'">'+cols.map(x=>'<div class="'+x[1]+'">'+x[0]+'</div>').join('')+'</div>';
    const ch=[];if(c.lv)ch.push(c.lt>=60?Math.round(c.lt/60)+' min late':'Live · on time');else ch.push('Timetable');
    if(c.aw!=null&&c.aw>=0)ch.push(c.aw===0?'At your stop':c.aw+' stops away');if(n)ch.push('Then '+fmtT(n.e*1000)+' · '+n.r);
    hch.innerHTML=ch.map(t=>'<span class="chip">'+esc(t)+'</span>').join('')}
  /* a cancelled bus on your routes */
  const cx=(p.cx||[]).filter(x=>x.a*1000>Date.now()-6e4)[0];$('ban').hidden=!cx;
  if(cx)$('ban').innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.4v.1"/></svg>The '+fmtT(cx.a*1000)+' '+esc(cx.r)+' is cancelled';
  /* tomorrow (evenings) */
  const tm=p.tom&&(p.k==='wind'||p.k==='eve'||new Date().getHours()>=19);$('tom').hidden=!tm;
  if(tm)$('tom').innerHTML='<span class="ti"><svg viewBox="0 0 24 24" fill="#c9d3ea"><path d="M20 14.2A8 8 0 0 1 9.8 4a8 8 0 1 0 10.2 10.2z"/></svg></span><div><span>Tomorrow, leave at</span><b>'+fmtM(p.tom.l)+'</b><span>for the '+fmtM(p.tom.m)+' '+esc(p.tom.r)+'</span></div>';
  /* next buses */
  $('lsh').textContent=p.st?'Next buses · '+p.st:'Next buses';
  list.innerHTML=R.length?R.slice(0,5).map((b,j)=>{const late=b.lt>=60,st=b.lv?(late?'<span class="late">'+Math.round(b.lt/60)+' min late</span>':'On time'):'Timetable '+fmtT(b.s*1000||b.e*1000),lvb=b.lv?'<i class="lv"></i>':'',lb=b.m-wm;
    return '<div class="row'+(c&&b===c&&!p.nb&&!p.hd?' catch':'')+(lb<0?' gone':'')+'"><span class="rt">'+esc(b.r)+'</span><div class="rd"><b>'+esc(b.h||'Your bus')+'</b><span>'+lvb+st+(b.aw!=null&&b.aw>=0&&b.lv?' · '+(b.aw===0?'at your stop':b.aw+(b.aw===1?' stop':' stops')):'')+'</span></div>'+
      '<div class="rm"><b>'+(b.m<1?'Due':b.m)+'</b>'+(b.m<1?'':'<small>min</small>')+'<span>'+(lb<0?'too close':lb===0?'leave now':'leave '+fmtT((b.e-wm*60)*1000))+'</span></div></div>'}).join(''):'<div class="empty">No buses in the next 2 hours</div>';
  renderWx();fresh()}
function renderWx(){const w=PK&&PK.w;$('wx').hidden=!w;if(!w)return;
  $('wx').innerHTML=wxIcon(w)+'<b>'+w.t+'°</b><div><span>'+esc(w.l||'')+'</span><small>'+esc([w.nx,'H '+w.hi+'° · L '+w.lo+'°'].filter(Boolean).join(' · '))+'</small></div>'}
function fresh(){$('fresh').textContent=PK?'From your iPad · '+ago(PK.bt||PK.at):'';connUi()}
/* ask the iPad for a fresh snapshot: on open, when Pocket comes back, and every 90 s while the Now tab is on screen */
function maybePing(force){if(document.hidden||!T||!K)return;const now=$('p-now').classList.contains('on');
  if(force||(now&&(!PK||Date.now()-PK.at>9e4)&&Date.now()-lastPing>45e3))send('ping')}
/* ---------- Rain ---------- */
function show(){if(!S)return;
  $('pp').classList.toggle('on',S.p);$('pp').setAttribute('aria-label',S.p?'Pause rain':'Play rain');
  document.querySelectorAll('#ty button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.ty));document.querySelectorAll('#vo button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.v));
  $('nt').classList.toggle('on',!!S.night);$('ntl').textContent=S.night?'Night screen is on':'Night screen';
  $('rt').textContent=S.p?'Playing':'Paused';
  const lf=S.end?Math.round((S.end-Date.now())/6e4):null;
  $('rsub').textContent=NAMES[S.ty]+(S.end?(S.p?(lf>0?' · stops at '+fmtT(S.end)+(lf<120?' ('+lf+' min)':''):' · stopping'):' · would stop at '+fmtT(S.end)):'');
  $('ent').textContent=S.end?fmtT(S.end):'At…';
  say(S.lock&&!S.p?'<span class="err">Tap the iPad once so it can play sound.</span>':'<b>Connected</b>'+(S.up?' · iPad data '+ago(S.up):''))}
/* ---------- the relay ---------- */
let es=null,since=0;
async function handle(m){try{if(m.event!=='message'||!String(m.message).startsWith('s:')||String(m.message).length>8192)return;since=Math.max(since,m.time||0);
  const o=await open_(m.message.slice(2));if(o.t<seen)return;seen=o.t;if(o.pk){PK=o.pk;try{localStorage.setItem('pkpk',JSON.stringify(PK))}catch(e){}renderNow()}S=o;lastS=Date.now();show();connUi()}catch(e){}}
function connect(){try{es&&es.close()}catch(e){}
  es=new EventSource('https://ntfy.sh/'+T+'/sse');
  es.onopen=()=>{maybePing(true)};
  es.onerror=()=>{if(!S)say('Connecting to your iPad…');connUi();if(es.readyState===2)setTimeout(connect,3000)};
  es.onmessage=ev=>{try{handle(JSON.parse(ev.data))}catch(e){}}}
/* backup check: phones drop live connections when they sleep, so while there's no live connection we also ask the relay directly */
async function poll(){if(document.hidden||Date.now()<wait)return;if(es&&es.readyState===1)return;
  try{const r=await fetch('https://ntfy.sh/'+T+'/json?poll=1&since='+(since?since+1:'2m'));if(r.status===429)wait=Date.now()+6e4;else if(r.ok)for(const l of (await r.text()).split('\n'))if(l.trim())await handle(JSON.parse(l))}catch(e){}
  if(!es||es.readyState===2)connect()}
/* ---------- start ---------- */
$('dl').textContent=DL.format(new Date());
if(!T||!K||!crypto.subtle){
  document.querySelector('main').innerHTML='<div class="pair"><img src="icons/glance-180.png" alt=""><h2>Pair with your iPad</h2><p>Pocket shows when to leave, your next buses and the rain controls, straight from GlanceOS on your iPad.</p><ol><li>On the iPad, open Settings › Night screen.</li><li>Turn on GlanceOS Pocket and scan the code with this phone’s camera.</li><li>In Safari, tap Share › Add to Home Screen.</li></ol></div>';
  document.querySelector('.tabs').hidden=true;$('conn').hidden=true;$('ttl').textContent='Pocket'}
else{
  try{const c=JSON.parse(localStorage.getItem('pkpk')||'null');if(c&&Date.now()-c.at<6*36e5){PK=c;renderNow()}}catch(e){}   /* the last snapshot, while a fresh one is on its way */
  const t0=localStorage.getItem('pktab');if(t0&&t0!=='now'&&$('p-'+t0))tab(t0);
  connect();setInterval(poll,15000);
  setTimeout(()=>{if(!S){say('No answer yet. Check that GlanceOS is open on the iPad and Pocket is turned on there.');poll()}},9000);
  setTimeout(()=>{if(!S&&Date.now()>=wait)send('ping')},20000);
  $('rfp').onclick=()=>{$('fresh').textContent='Asking your iPad…';send('ping')};
  $('pp').onclick=()=>{const on=$('pp').classList.contains('on');$('pp').classList.toggle('on',!on);send(on?'pause':'play')};
  $('rs').onclick=()=>send('restart');
  $('rf').onclick=()=>{say('Refreshing the iPad’s data…');send('refresh')};
  $('nt').onclick=()=>{const on=$('nt').classList.contains('on');$('nt').classList.toggle('on',!on);send('night',on?'off':'on')};
  $('en').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v==='t'){const i=$('ent2');try{i.showPicker?i.showPicker():i.click()}catch(x){i.click()}return}document.querySelectorAll('#en button').forEach(x=>x.classList.toggle('on',x===b));send('end',b.dataset.v)};
  $('ent2').onchange=()=>{const v=$('ent2').value;if(v){document.querySelectorAll('#en button').forEach(x=>x.classList.toggle('on',x.id==='ent'));send('end',v)}};
  $('ty').onclick=e=>{const b=e.target.closest('button');if(b){document.querySelectorAll('#ty button').forEach(x=>x.classList.toggle('on',x===b));send('type',b.dataset.v)}};
  $('vo').onclick=e=>{const b=e.target.closest('button');if(b){document.querySelectorAll('#vo button').forEach(x=>x.classList.toggle('on',x===b));send('vol',b.dataset.v)}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){$('dl').textContent=DL.format(new Date());if(!es||es.readyState===2)connect();maybePing(Date.now()-lastS>6e4);renderNow()}});
  setInterval(()=>{if(document.hidden)return;if(S)show();renderNow();maybePing()},15000);   /* the countdown moves on its own; a fresh snapshot every 90 s while Now is open */
}
