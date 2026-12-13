/* GlanceOS Pocket (remote.html + css/pocket.css): a glance of your day on your phone, plus the rain and the iPad's switches.
   The key and channel come in the link after "#" (never sent to any server) and are remembered on this phone.
   Everything goes through ntfy.sh, sealed with that key and bound to its direction and channel, like the iPad.
   The day comes from the iPad: it answers "ping" with a snapshot (pocketSnap in media.js), so no key ever leaves it. */
const $=id=>document.getElementById(id);
const P=new URLSearchParams(location.hash.slice(1));if(P.get('t')&&P.get('k')){try{localStorage.setItem('rmt',P.get('t'));localStorage.setItem('rmk',P.get('k'))}catch(e){}}
const T=P.get('t')||localStorage.getItem('rmt'),K=P.get('k')||localStorage.getItem('rmk');
const b64u={e:b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),d:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0))};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let key=null,S=null,PK=null,seen=0,lastS=0,wait=0,lastPing=0,noPk=0;
const NAMES={muffled:'Muffled',roof:'Tin roof',steady:'Steady',window:'Window'},VOLS=['Very quiet','Quiet','Soft','Medium'];
async function k(){if(!key)key=await crypto.subtle.importKey('raw',b64u.d(K),'AES-GCM',false,['encrypt','decrypt']);return key}
const aad=kind=>new TextEncoder().encode('glanceos/'+kind+'/v2/'+T);
async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad('cmd')},await k(),new TextEncoder().encode(JSON.stringify(o)));return b64u.e(iv)+'.'+b64u.e(ct)}
async function open_(s){const p=s.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u.d(p[0]),additionalData:aad('status')},await k(),b64u.d(p[1]))))}

/* ---------- little helpers ---------- */
let tt=0;function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2200)}
const say=t=>{$('st').textContent=t};
const ago=t=>{if(!t)return'';const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':Math.round(m/60)+' h ago'};
const fmtT=t=>{const d=new Date(t);const h=d.getHours(),m=d.getMinutes();return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?'am':'pm')};
const fmtM=m=>{m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mm=m%60;return (h%12||12)+(mm?':'+String(mm).padStart(2,'0'):'')+(h<12?'am':'pm')};
const nowM=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const LIDS={Rubbish:'#d7332f',Recycling:'#f3c300','Food scraps':'#8cc83c',Garden:'#2f8a45'};
const okImg=u=>typeof u==='string'&&(/^https:\/\/raw\.githubusercontent\.com\//.test(u)||/^data\/[\w\/.-]+$/.test(u));
const ini=n=>String(n||'?').replace(/[^\p{L}\p{N} ]/gu,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
const BUS='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.2 2.5h9.6a3.4 3.4 0 0 1 3.4 3.4v9.4a3 3 0 0 1-1.6 2.7v1.6a1.2 1.2 0 0 1-1.2 1.2h-.8a1.2 1.2 0 0 1-1.2-1.2V18.4H8.6v1.2a1.2 1.2 0 0 1-1.2 1.2h-.8a1.2 1.2 0 0 1-1.2-1.2V18a3 3 0 0 1-1.6-2.7V5.9a3.4 3.4 0 0 1 3.4-3.4zM6.6 7v4.4h10.8V7zm1.2 7.1a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4zm8.4 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>';
const HOME='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.2 2.8 11h2.7v9h5v-5.5h3V20h5v-9h2.7z"/></svg>';
const CHEV='<svg class="chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5 6.5 7l-5 5.5"/></svg>';
/* weather glyphs, after the iPad's set: sun disc, one cloud, blue streaks, orange only for thunder */
const CL='M12.5 30a6.5 6.5 0 0 1-.6-13A8.5 8.5 0 0 1 28.1 15.5 6 6 0 0 1 28.5 30z';
const WG={sun:'<circle cx="20" cy="20" r="11" fill="#ffd9a6" opacity=".28"/><circle cx="20" cy="20" r="7.5" fill="#ffd9a6"/>',
  moon:'<path d="M27 25.5A10 10 0 0 1 16.5 11 10 10 0 1 0 27 25.5z" fill="#e2e8f5"/>',
  part:'<circle cx="15" cy="14" r="6.5" fill="#ffd9a6"/><path d="'+CL+'" fill="#fff" transform="translate(3 3)"/>',
  partn:'<path d="M21 18A7.5 7.5 0 0 1 12.5 8 7.5 7.5 0 1 0 21 18z" fill="#e2e8f5"/><path d="'+CL+'" fill="#fff" transform="translate(3 3)"/>',
  cloud:'<path d="'+CL+'" fill="#fff"/>',fog:'<path d="'+CL+'" fill="#dfe6ef" transform="translate(0 -4)"/><path d="M10 31h20M13 35h14" stroke="#dfe6ef" stroke-width="2.4" stroke-linecap="round"/>',
  rain:'<path d="'+CL+'" fill="#fff" transform="translate(0 -5)"/><path d="M14 29l-1.6 4.5M20 29l-1.6 4.5M26 29l-1.6 4.5" stroke="#6aa6e6" stroke-width="2.8" stroke-linecap="round"/>',
  snow:'<path d="'+CL+'" fill="#fff" transform="translate(0 -5)"/><circle cx="14" cy="31" r="1.8" fill="#fff"/><circle cx="20" cy="34" r="1.8" fill="#fff"/><circle cx="26" cy="31" r="1.8" fill="#fff"/>',
  storm:'<path d="'+CL+'" fill="#c9d3ea" transform="translate(0 -5)"/><path d="M21 26l-4 6h4.5l-2.5 5.5" fill="none" stroke="#ff8a00" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'};
const wi=(kd,d,c,lt)=>{const g=kd==='sun'?(d?'sun':'moon'):kd==='part'?(d?'part':'partn'):WG[kd]?kd:'cloud';let v=WG[g];if(lt)v=v.replace(/fill="#fff"/g,'fill="#c6d3e6"').replace(/#ffd9a6/g,'#ffb35c');return '<svg class="'+(c||'')+'" viewBox="0 0 40 40" aria-hidden="true">'+v+'</svg>'};
/* each widget its own look, like the iPad's dock: weather follows the sky, coming home and the next bus are white tiles,
   tomorrow is dusk, sunrise and sunset are warm, feels like is a dark gauge, bins show the bins */
const wxc=w=>!w.d?'wx-n':w.k==='sun'||w.k==='part'?'wx-s':w.k==='rain'||w.k==='snow'?'wx-r':w.k==='storm'?'wx-t':'wx-c';
const uvc=u=>u>=8?'#ff453a':u>=6?'#ff9f0a':u>=3?'#ffd60a':'#30d158';

/* ---------- the relay ---------- */
async function send(c,v){if(Date.now()<wait){toast('The relay is busy, try again in a minute');return false}
  const n=b64u.e(crypto.getRandomValues(new Uint8Array(9)));if(c==='ping')lastPing=Date.now();connUi();
  try{const r=await fetch('https://ntfy.sh/'+T,{method:'POST',body:'c:'+await seal({c,v,t:Date.now(),n})});
    if(r.status===429){wait=Date.now()+6e4;toast('The relay is busy, try again in a minute');return false}
    if(!r.ok){toast('The relay said no ('+r.status+')');return false}return true}
  catch(e){toast('Couldn’t reach the relay');return false}}
let es=null,since=0;
async function handle(m){try{if(m.event!=='message'||!String(m.message).startsWith('s:')||String(m.message).length>8192)return;since=Math.max(since,m.time||0);
  const o=await open_(m.message.slice(2));if(o.t<seen)return;seen=o.t;
  if(o.pk){PK=o.pk;noPk=0;try{localStorage.setItem('pkpk',JSON.stringify(PK))}catch(e){}}else if(lastPing&&Date.now()-lastPing<15e3)noPk++;   /* answered without a day: the iPad is running an older GlanceOS */
  S=o;lastS=Date.now();show();renderToday()}catch(e){}}
function connect(){try{es&&es.close()}catch(e){}
  es=new EventSource('https://ntfy.sh/'+T+'/sse?since='+(since?since+1:Math.floor(Date.now()/1000)-15));   /* catches an answer that lands while the stream is still opening */
  es.onopen=()=>{if(Date.now()-lastPing>1e4)maybePing(true)};
  es.onerror=()=>{connUi();if(es.readyState===2)setTimeout(connect,3000)};
  es.onmessage=ev=>{try{handle(JSON.parse(ev.data))}catch(e){}}}
/* phones drop live connections when they sleep, so while there's no live connection we also ask the relay directly */
async function poll(){if(document.hidden||Date.now()<wait)return;if(es&&es.readyState===1)return;
  try{const r=await fetch('https://ntfy.sh/'+T+'/json?poll=1&since='+(since?since+1:'2m'));if(r.status===429)wait=Date.now()+6e4;else if(r.ok)for(const l of (await r.text()).split('\n'))if(l.trim())await handle(JSON.parse(l))}catch(e){}
  if(!es||es.readyState===2)connect()}
/* a fresh day from the iPad: on open, on coming back, and every 90 s while Today is on screen (never more than every 45 s) */
function maybePing(force){if(document.hidden||!T||!K)return;const on=$('p-today').classList.contains('on');
  if(force||(on&&(!PK||Date.now()-PK.at>9e4)&&Date.now()-lastPing>45e3))send('ping')}

/* ---------- header ---------- */
const DL=new Intl.DateTimeFormat('en-NZ',{weekday:'long',day:'numeric',month:'long'});
function greet(){const m=nowM();return m<300?'Good night':m<720?'Good morning':m<1020?'Good afternoon':'Good evening'}
function connUi(){const c=$('conn'),fresh=lastS&&Date.now()-lastS<3*6e4,asking=!fresh&&(!lastS||Date.now()-lastPing<2e4);
  c.className='conn'+(fresh?' ok':asking?' wait':'');$('connT').textContent=fresh?'iPad':asking?'Connecting':'iPad '+ago(lastS);
  const d=$('devdot');if(d)d.className='dot'+(fresh?' ok':'')}

/* ---------- Today: the hero is whatever matters now (the iPad's Now engine, in your pocket) ---------- */
function heroPick(p){const now=Date.now()/1000,b=p.bus&&p.bus.n,k=p.k,com=!p.hd&&!p.nb;
  const cx=(p.cx||[]).find(x=>x.a>now-60&&x.a<now+5400);if(cx&&com&&(k==='wake'||k==='sun'))return['alert',cx];
  if(p.vg&&p.vg.k==='live')return['live'];
  if(b&&com&&(k==='wake'||k==='sun')&&b.e>now)return['leave'];
  if(p.tom&&(k==='wind'||k==='eve'))return['tom'];
  return p.w?['wx']:['none']}
function wxTheme(w,sun){const m=nowM(),ss=sun&&sun[1];if(ss&&Math.abs(m-ss)<50&&w.d)return' dusk';
  if(!w.d)return' night';return w.k==='sun'||w.k==='part'?'':' grey'}
const hrs=H=>'<div class="h-hrs">'+H.map(x=>'<div><em>'+esc(x.l)+'</em>'+wi(x.k,x.d)+'<b class="tn">'+x.t+'°</b><i>'+(x.p>=30?x.p+'%':'')+'</i></div>').join('')+'</div>';
function heroHtml(p,pick){const now=Date.now(),w=p.w,b=p.bus&&p.bus.n,wm=(p.bus&&p.bus.wm)||0;
  if(pick[0]==='alert'){const x=pick[1];return '<article class="hero alert"><div class="h-ey"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.4v.1"/></svg>Heads up</div>'+
    '<div class="h-txt" style="margin-top:12px">The '+fmtT(x.a*1000)+' '+esc(x.r)+' is cancelled</div>'+
    (b&&b.e*1000>now?'<div class="h-sub">Next is the '+fmtT(b.e*1000)+' '+esc(b.r)+': leave in '+Math.max(0,Math.floor((b.e*1000-now)/6e4)-wm)+' min</div>':'<div class="h-sub">Check the AT app for another way in.</div>')+'</article>'}
  if(pick[0]==='live'){const v=p.vg;return '<article class="hero live"><div class="h-ey"><span class="lvd"></span><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Live · '+(v.bo?esc((v.mn?v.mn+' · ':'')+'Bo1, rounds'):esc(v.ev))+'</span></div>'+
    '<div class="vs"><div class="tm">'+logo(v.la,v.a)+'<b>'+esc(v.a)+'</b></div><div class="sc tn">'+esc(v.sa)+'<i>–</i>'+esc(v.sb)+'</div><div class="tm">'+logo(v.lb,v.b)+'<b>'+esc(v.b)+'</b></div></div></article>'}
  if(pick[0]==='leave'){const mins=Math.floor((b.e*1000-now)/6e4),lv=mins-wm,go=lv<=0,aw=b.aw!=null&&b.aw>=0?b.aw:null,fr=aw==null?0:Math.max(.06,Math.min(.94,1-aw/20));
    const st=b.lv?(b.lt>=60?Math.round(b.lt/60)+' min late':'On time'):'Timetable';
    return '<article class="hero"><div class="h-top"><span class="rtp">'+esc(b.r)+'</span><div class="h-dst"><b>'+esc(b.of?'To '+b.of:'Your bus')+'</b><span>'+esc(p.bus.st||'Your stop')+' · '+fmtT(b.e*1000)+'</span></div></div>'+
      '<div class="h-row"><div><span class="h-lab">'+(go?'Leave now':'Leave in')+'</span><div class="h-big tn">'+(go?'Go':lv+'<small>min</small>')+'</div></div>'+
      '<div class="h-side"><b class="tn">'+fmtT((b.e-wm*60)*1000)+'</b><span>'+st+'</span></div></div>'+
      (aw!=null?'<div class="jr"><div class="tr"></div><div class="fl" style="width:'+(fr*100)+'%"></div><div class="bu'+(lv<=2?' now':'')+'" style="left:'+(fr*100)+'%">'+BUS+'</div><div class="pin"></div></div>'+
        '<div class="jr-l"><span>'+(aw===0?'At your stop':aw+(aw===1?' stop away':' stops away'))+'</span><span>'+(b.o?'Off <b class="tn">'+fmtT(b.o*1000)+'</b>':'')+'</span></div>':
        (b.o?'<div class="chips"><span class="chip">Off '+fmtT(b.o*1000)+' · '+b.on+' stops</span></div>':''))+'</article>'}
  if(pick[0]==='tom'){const t=p.tom,tw=p.tw,bins=p.bins&&p.bins.w==='tonight'?p.bins.n:null;
    return '<article class="hero night"><div class="h-ey"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.2A8 8 0 0 1 9.8 4a8 8 0 1 0 10.2 10.2z"/></svg>Tomorrow</div>'+
      '<div class="h-row" style="margin-top:10px"><div><span class="h-lab">Leave at</span><div class="h-big tn" style="font-size:72px">'+fmtM(t.l).replace(/(am|pm)$/,'<small>$1</small>')+'</div></div>'+(tw?wi(tw.k,1,'h-ic'):'')+'</div>'+
      '<div class="h-sub">For the '+fmtM(t.m)+' '+esc(t.r)+(tw?' · '+tw.hi+'°, '+esc(tw.x.charAt(0).toLowerCase()+tw.x.slice(1)):'')+'</div>'+
      (bins?'<div class="chips"><span class="chip">Bins out tonight · '+esc(bins.join(', '))+'</span></div>':'')+'</article>'}
  if(pick[0]==='wx'){const H=(w.h||[]).slice(1,7);
    return '<article class="hero'+wxTheme(w,p.sun)+'"><div class="h-ey">Weather</div>'+
      '<div class="h-row" style="margin-top:2px"><div><div class="h-big thin tn">'+w.t+'°</div><div class="h-sub" style="margin-top:6px">'+esc(w.l)+'</div></div>'+wi(w.k,w.d,'h-ic')+'</div>'+
      '<div class="h-sub" style="font-weight:500;color:var(--mut2);margin-top:2px">H '+w.hi+'°  L '+w.lo+'°'+(w.nx?' · '+esc(w.nx):'')+'</div>'+(H.length?hrs(H):'')+'</article>'}
  return '<article class="hero night"><div class="h-ey">Today</div><div class="h-txt" style="margin-top:12px">'+esc(DL.format(new Date()))+'</div><div class="h-sub" style="color:var(--mut2);font-weight:500">Your iPad is still fetching the forecast.</div></article>'}
function logo(u,n){return '<span class="lg">'+(okImg(u)?'<img src="'+esc(u)+'" alt="" decoding="async" data-n="'+esc(ini(n))+'">':'<span>'+esc(ini(n))+'</span>')+'</span>'}
/* widgets: the iPad's dock tiles, as iOS widgets. Three that fit the moment, then the rain */
function tiles(p,pick){const out=[],w=p.w,now=Date.now()/1000,m=nowM(),hp=pick[0];
  const add=h=>{if(h&&out.length<3)out.push(h)};
  if(w&&hp!=='wx')add('<div class="w '+wxc(w)+'"><div class="t">Weather</div>'+wi(w.k,w.d,'ic')+'<div class="v tn">'+w.t+'°</div><div class="s"><b>'+esc(w.l)+'</b><span>'+esc(w.nx||('H '+w.hi+'° · L '+w.lo+'°'))+'</span></div></div>');
  if(p.home)add('<div class="w lt"><div class="t">'+HOME+'Coming home</div>'+wi(p.home.k,1,'ic',1)+'<div class="v tn">'+p.home.t+'°</div><div class="s"><b>'+esc(p.home.at)+'</b><span>'+(p.home.p>=60?'Rain likely, take a jacket':p.home.p>=30?'Chance of showers':'Dry')+'</span></div></div>');
  if(p.bins&&!(hp==='tom'&&p.bins.w==='tonight'))add('<div class="w bins"><div class="t">Bins '+(p.bins.w==='tonight'?'tonight':'today')+'</div><div class="bdots">'+p.bins.n.map(n=>'<i style="--lid:'+(LIDS[n]||'#888')+'"></i>').join('')+'</div><div class="s"><b>'+esc(p.bins.n.join(' and '))+'</b><span>'+(p.bins.w==='tonight'?'Out before bed':'Out this morning')+'</span></div></div>');
  const b=p.bus&&p.bus.n;if(b&&hp!=='leave'&&hp!=='alert'&&!p.nb&&!p.hd&&/^(day|home|sun)$/.test(p.k)&&b.e>now){const mn=Math.floor((b.e-now)/60);
    add('<div class="w lt"><div class="t">'+BUS.replace('<svg','<svg style="width:16px;height:16px"')+'Next bus</div><div class="v tn">'+mn+'<small>min</small></div><div class="s"><b><i class="rtc">'+esc(b.r)+'</i> at '+fmtT(b.e*1000)+'</b><span>'+esc(p.bus.st||'')+'</span></div></div>')}
  if(p.tw&&hp!=='tom')add('<div class="w tom"><div class="t">Tomorrow</div>'+wi(p.tw.k,1,'ic')+'<div class="v tn">'+p.tw.hi+'°<small> '+p.tw.lo+'°</small></div><div class="s"><b>'+esc(p.tw.x)+'</b><span>'+(p.tom?'Leave at '+fmtM(p.tom.l):'No commute')+'</span></div></div>');
  if(p.sun){const up=m<p.sun[0]||m>p.sun[1]+30;add('<div class="w sun"><div class="t">'+(up?'Sunrise':'Sunset')+'</div><div class="v sm tn">'+fmtM(up?p.sun[0]:p.sun[1])+'</div><div class="s"><b>'+(up?'Sunset '+fmtM(p.sun[1]):'Sunrise was '+fmtM(p.sun[0]))+'</b><span>'+Math.round((p.sun[1]-p.sun[0])/6)/10+' h of daylight</span></div></div>')}
  if(w)add('<div class="w air"><div class="t">Feels like</div><div class="v tn">'+w.fl+'°</div>'+(w.uv!=null?'<div class="uvb"><i style="left:'+Math.min(100,w.uv/11*100)+'%;background:'+uvc(w.uv)+'"></i></div>':'')+'<div class="s"><b>UV '+(w.uv!=null?w.uv+(w.uv>=8?', very high':w.uv>=6?', high':w.uv>=3?', moderate':', low'):'–')+'</b><span>Wind '+w.wind+' km/h</span></div></div>');
  const on=!!(S&&S.p);out.push('<div class="w rain"><div class="t">Rain sound</div><div class="v sm">'+esc(NAMES[S&&S.ty]||'Muffled')+'</div><div class="s"><b>'+(on?'Playing':'Paused')+'</b><span>'+(S&&S.end&&on?'Stops at '+fmtT(S.end):VOLS[+((S&&S.v)||1)]||'Quiet')+'</span></div><button class="pb'+(on?' on':'')+'" type="button" data-act="rain" aria-label="'+(on?'Pause':'Play')+' rain"><svg class="i-pl" viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg><svg class="i-pa" viewBox="0 0 24 24"><rect x="6.2" y="5" width="4" height="14" rx="1.3" fill="currentColor"/><rect x="13.8" y="5" width="4" height="14" rx="1.3" fill="currentColor"/></svg></button></div>');
  return out.join('')}
const vgWhen=ts=>{if(!ts)return'Soon';const d=new Date(ts),td=new Date(),tm=new Date(Date.now()+864e5),same=(a,b)=>a.toDateString()===b.toDateString();
  return (same(d,td)?'Today':same(d,tm)?'Tomorrow':new Intl.DateTimeFormat('en-NZ',{weekday:'short'}).format(d))+' '+fmtT(ts)};
function moreHtml(p,pick){let h='';const w=p.w;
  if(w&&pick[0]!=='wx'&&(w.h||[]).length>1)h+='<h3 class="sh">Next hours</h3><div class="card">'+hrs(w.h.slice(1,7)).replace('class="h-hrs"','class="h-hrs" style="margin:0;padding:16px 10px 14px;box-shadow:none"')+'</div>';
  if(p.nt){/* "Your routes": the iPad's network watch, in its own look (AT yellow roundel, AT-blue route chip, a tag for the kind of change) */
    const NI={cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
      detour:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 20v-7.5A4.5 4.5 0 0 1 10.5 8H18"/><path d="M14.5 4.5 18 8l-3.5 3.5"/></svg>',
      stop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 11v10"/><rect x="6.5" y="2.5" width="11" height="8.5" rx="2.5"/><path d="M4 15.5 9 20.5M9 15.5 4 20.5"/></svg>',
      warn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.4v.1"/></svg>'};
    const ic=x=>{const t=x.kd||x.tag;return x.k==='tt'?NI.cal:t==='Detour'?NI.detour:t==='Stop closed'?NI.stop:NI.warn},
      ti=x=>esc(x.ti||x.t||'').replace(/\b(\d{1,3}[A-Z]{1,2})\b/g,'<i class="nrt">$1</i>');
    h+='<h3 class="sh">Your routes<small>Next 7 days</small></h3>'+(p.nt.length?'<div class="card nw">'+p.nt.map(x=>'<div class="ln"><span class="nrd'+(x.k==='al'?' al':'')+'">'+(x.k==='al'?ic(x):BUS)+'</span><div class="x"><b>'+ti(x)+'</b>'+
        '<div class="nr2">'+(x.tag?'<span class="ntag '+x.k+'">'+ic(x)+esc(x.tag)+'</span>':'')+(x.x?'<span class="nx">'+esc(x.x)+'</span>':'')+'</div></div>'+
        (x.n?'<span class="ncal '+x.k+(String(x.n).includes('–')?' rg':'')+'"><i>'+esc(x.b||'')+'</i><b>'+esc(x.n)+'</b><small>'+esc(x.tm||x.m||'')+'</small></span>':'<span class="nwhen">'+esc(x.w||'')+'</span>')+'</div>').join('')+'</div>':
      '<div class="card"><div class="ln"><span class="nrd ok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><div class="x"><b>No changes coming</b><span>Usual timetable all week</span></div></div></div>')}
  if(p.vg&&pick[0]!=='live'){const v=p.vg;
    h+='<h3 class="sh">Your team<small>'+(v.k==='next'?'Next match':'Last match')+'</small></h3><div class="card"><div class="vs" style="margin:0;padding:18px 16px 6px">'+
      '<div class="tm">'+logo(v.la,v.a)+'<b>'+esc(v.a)+'</b></div><div style="text-align:center;flex:none">'+(v.k==='next'?'<div style="font:700 20px var(--fd)">'+esc(vgWhen(v.ts))+'</div>':'<div class="sc tn">'+esc(v.sa)+'<i>–</i>'+esc(v.sb)+'</div><div style="font:600 13px var(--ft);color:var(--mut);margin-top:4px">'+(v.bo?esc((v.mn?v.mn+' · ':'')+'Bo1'):'Final')+'</div>')+'</div><div class="tm">'+logo(v.lb,v.b)+'<b>'+esc(v.b)+'</b></div></div>'+
      '<div style="padding:6px 16px 16px;text-align:center;font:500 13.5px var(--ft);color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(v.ev)+'</div></div>'}
  if(p.mk&&p.mk.q&&p.mk.q.length)h+='<h3 class="sh">Markets<small>US market '+(p.mk.o?'open':'closed')+'</small></h3><div class="card mk'+(p.mk.q.reduce((a,q)=>a+(+q.dp||0),0)<0?' dn':'')+'">'+p.mk.q.map(q=>'<div class="ln"><span class="tk">'+esc(q.s)+'</span><div class="x"><b>'+esc(q.s==='VOO'?'S&P 500':q.s==='VEU'?'World ex-US':q.s)+'</b><span>'+esc(q.s)+' · ETF</span></div><div class="r tn">$'+(+q.c).toFixed(2)+'<span class="'+(q.dp>=0?'up':'dn')+'">'+(q.dp>=0?'+':'')+(+q.dp).toFixed(2)+'%</span></div></div>').join('')+'</div>';
  if(p.nw&&p.nw.length)h+='<h3 class="sh">News<small>RNZ</small></h3><div class="card">'+p.nw.map(n=>{const in_='<div class="x"><b class="cl">'+esc(n.t)+'</b>'+(n.c?'<span>'+esc(n.c.charAt(0).toUpperCase()+n.c.slice(1))+'</span>':'')+'</div>';
    return /^https:\/\/www\.rnz\.co\.nz\//.test(n.l||'')?'<a class="ln press" href="'+esc(n.l)+'" target="_blank" rel="noopener noreferrer">'+in_+CHEV+'</a>':'<div class="ln">'+in_+'</div>'}).join('')+'</div>';
  return h}
let TH='';
function renderToday(){connUi();$('greet').textContent=greet();$('dl').textContent=DL.format(new Date());if(!$('p-today').classList.contains('on')&&TH)return;
  const p=PK;let h;
  const OLD='<article class="hero night"><div class="h-ey">Your iPad</div><div class="h-txt" style="margin-top:12px">Needs one quick reload</div><div class="h-sub" style="color:var(--mut2);font-weight:500">It’s connected but still running an older GlanceOS that doesn’t send Today yet. Reload GlanceOS on the iPad once; from now on it updates itself within about 20 minutes.</div></article>';
  if(!p&&noPk&&S)h=OLD+'\u0001\u0001\u0001Connected to your iPad';
  else if(p&&p.err&&!p.w&&!p.bus)h='<article class="hero night"><div class="h-ey">Your iPad</div><div class="h-txt" style="margin-top:12px">Couldn’t put today together</div><div class="h-sub" style="color:var(--mut2);font-weight:500">Pocket will ask again shortly. If it keeps happening, reload GlanceOS on the iPad.</div></article>\u0001\u0001\u0001Error: '+String(p.err);
  else if(!p)h='<div class="sk"></div>\u0001<div class="sk s"></div><div class="sk s"></div><div class="sk s"></div><div class="sk s"></div>\u0001\u0001Asking your iPad for today…';
  else{const pick=heroPick(p);h=heroHtml(p,pick)+'\u0001'+tiles(p,pick)+'\u0001'+moreHtml(p,pick)+'\u0001'+(p.need==='key'?'Add the AT key on the iPad to see buses · ':p.need==='stop'?'Add your stop on the iPad to see buses · ':'')+'From your iPad · '+ago(p.at)}
  if(h===TH)return;TH=h;let [a,b2,c,d]=h.split('\u0001');
  /* the iPad's answer is old (Cycle 6): the hero's eyebrow and every section heading say "as of 4:12pm" in orange, the widgets fade a little */
  const old=p&&p.at&&!p.err&&Date.now()-p.at>10*6e4,as='as of '+(p&&p.at?fmtT(p.at):'');
  if(old){const i=a.indexOf('class="h-ey"');if(i>=0){const j=a.indexOf('</div>',i);a=a.slice(0,j)+'<span class="asof">· '+as+'</span>'+a.slice(j)}
    c=c.replace(/<h3 class="sh">(.*?)<\/h3>/g,(m,x)=>'<h3 class="sh">'+(x.includes('<small>')?x.replace('</small>',' · <span class="asof">'+as+'</span></small>'):x+'<small><span class="asof">'+as+'</span></small>')+'</h3>')}
  $('grid').classList.toggle('old',!!old);$('hero').innerHTML=a;$('grid').innerHTML=b2;$('more').innerHTML=c;$('foot').textContent=d}
/* a team logo that fails to load becomes its initials */
document.addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.dataset.n){const s=document.createElement('span');s.textContent=i.dataset.n;i.replaceWith(s)}},true);

/* ---------- Rain + iPad ---------- */
function show(){if(!S)return;const on=!!S.p;
  $('player').classList.toggle('on',on);$('pp').classList.toggle('on',on);$('pp').setAttribute('aria-label',on?'Pause rain':'Play rain');
  $('fab').classList.toggle('on',on);$('fab').setAttribute('aria-label',on?'Pause rain':'Play rain');
  $('rstate').textContent=on?'Playing on your iPad':'Paused';$('rt').textContent=NAMES[S.ty]||'Rain';
  const lf=S.end?Math.round((S.end-Date.now())/6e4):null;
  $('rsub').textContent=S.lock&&!on?'Tap the iPad once so it can play sound':S.end?(on?(lf>0?'Stops at '+fmtT(S.end)+(lf<120?' · '+lf+' min left':''):'Stopping'):'Will stop at '+fmtT(S.end)):'Plays through your iPad’s speaker';
  document.querySelectorAll('#ty button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.ty));document.querySelectorAll('#vo button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.v));
  $('ent').textContent=S.end?fmtT(S.end):'Set time';
  $('nt').classList.toggle('on',!!S.night);$('hdy').classList.toggle('on',!!S.hd);
  say('Connected · '+(S.up?'its data updated '+ago(S.up):'listening'))}

/* ---------- tabs, scrolling ---------- */
function tab(p){document.querySelectorAll('.tb button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));
  document.querySelectorAll('.pg').forEach(s=>s.classList.toggle('on',s.id==='p-'+p));$('barT').textContent=$('p-'+p).dataset.t;
  try{localStorage.setItem('pktab',p)}catch(e){}window.scrollTo(0,0);$('tabs').classList.remove('min');if(p==='today'){TH='';renderToday();maybePing()}}
document.querySelector('.tb').addEventListener('click',e=>{const b=e.target.closest('button');if(b)tab(b.dataset.p)});
let sy=0,sq=0;addEventListener('scroll',()=>{if(sq)return;sq=requestAnimationFrame(()=>{sq=0;const y=scrollY,d=y-sy;
  $('bar').classList.toggle('on',y>58);if(y<80||d<-8)$('tabs').classList.remove('min');else if(d>8)$('tabs').classList.add('min');if(Math.abs(d)>8)sy=y})},{passive:true});

/* ---------- start ---------- */
(()=>{const b=$('boot');if(!b)return;const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;   /* the sunrise: about a second, then out of the way */
  setTimeout(()=>{b.classList.add('out');setTimeout(()=>b.remove(),650)},rm?150:950)})();
$('dl').textContent=DL.format(new Date());$('greet').textContent=greet();
if(!T||!K||!crypto.subtle){
  $('p-today').innerHTML='<div class="pair"><img src="icons/glance-180.png" alt=""><h2>Pair with your iPad</h2><p>Pocket is a glance of your day, straight from GlanceOS on your iPad, with the rain and night screen in reach.</p><ol><li>On the iPad, open Settings › Night screen.</li><li>Turn on GlanceOS Pocket and scan the code with this phone’s camera.</li><li>In Safari, tap Share › Add to Home Screen.</li></ol></div>';
  $('tabs').hidden=true}
else{
  try{const c=JSON.parse(localStorage.getItem('pkpk')||'null');if(c&&c.v===2&&Date.now()-c.at<6*36e5)PK=c}catch(e){}   /* the last day, while a fresh one is on its way */
  renderToday();
  const t0=localStorage.getItem('pktab');if(t0&&t0!=='today'&&$('p-'+t0))tab(t0);
  send('ping');connect();setInterval(poll,15000);   /* ask first, listen at the same moment: the answer is usually back within a couple of seconds */
  setTimeout(()=>{if(!S){say('No answer yet. Check GlanceOS is open on the iPad with Pocket turned on.');poll()}},9000);
  setTimeout(()=>{if(!S&&Date.now()>=wait)send('ping')},20000);
  const rain=async()=>{const on=!!(S&&S.p);if(S){S.p=!on;show();TH='';renderToday()}if(await send(on?'pause':'play'))toast(on?'Rain paused':'Rain on')};
  $('fab').onclick=rain;$('pp').onclick=rain;$('grid').addEventListener('click',e=>{if(e.target.closest('[data-act=rain]'))rain()});
  $('rs').onclick=async()=>{if(await send('restart'))toast('Rain restarted')};
  $('rf').onclick=async()=>{$('rfm').textContent='Asking…';if(await send('refresh'))toast('Refreshing the iPad');setTimeout(()=>{$('rfm').textContent=''},3000)};
  $('nt').onclick=async()=>{const on=$('nt').classList.contains('on');$('nt').classList.toggle('on',!on);if(await send('night',on?'off':'on'))toast(on?'Night screen off':'Night screen on')};
  $('hdy').onclick=async()=>{const on=$('hdy').classList.contains('on');$('hdy').classList.toggle('on',!on);if(await send('home',on?'off':'on'))toast(on?'Commute back on for today':'Home today: no commute');setTimeout(()=>send('ping'),1500)};
  $('en').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v==='t'){const i=$('ent2');try{i.showPicker?i.showPicker():i.click()}catch(x){i.click()}return}document.querySelectorAll('#en button').forEach(x=>x.classList.toggle('on',x===b));send('end',b.dataset.v)};
  $('ent2').onchange=()=>{const v=$('ent2').value;if(v){document.querySelectorAll('#en button').forEach(x=>x.classList.toggle('on',x.id==='ent'));send('end',v)}};
  $('ty').onclick=e=>{const b=e.target.closest('button');if(b){document.querySelectorAll('#ty button').forEach(x=>x.classList.toggle('on',x===b));$('rt').textContent=NAMES[b.dataset.v];send('type',b.dataset.v)}};
  $('vo').onclick=e=>{const b=e.target.closest('button');if(b){document.querySelectorAll('#vo button').forEach(x=>x.classList.toggle('on',x===b));send('vol',b.dataset.v)}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!es||es.readyState===2)connect();maybePing(Date.now()-lastS>6e4);TH='';renderToday()}});
  setInterval(()=>{if(document.hidden)return;if(S)show();renderToday();maybePing()},15000);   /* minutes move on their own; only changed parts redraw */
}
