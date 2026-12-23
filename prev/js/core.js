/* the previous version (owner, 16 Dec 2026): Settings › Diagnostics › "Go back to the previous version" keeps the iPad on the copy
   in prev/ (the release before 16 Dec evening) until "use the newest" is tapped there. Checked first, before anything else runs. */
try{if(localStorage.getItem('glVer')==='prev'&&!/\/prev\//.test(location.pathname))location.replace('prev/')}catch(e){}
/* ---------- core helpers (formatters are created once: Intl construction is expensive) ---------- */
const TZ='Pacific/Auckland',$=id=>document.getElementById(id),arr=x=>x==null?[]:Array.isArray(x)?x:[x],REDUCE=matchMedia('(prefers-reduced-motion:reduce)').matches;
const F1=new Intl.DateTimeFormat('en-NZ',{timeZone:TZ,hourCycle:'h12',year:'numeric',month:'2-digit',day:'2-digit',hour:'numeric',minute:'2-digit',second:'2-digit'}),F2=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}),F3=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),F4=new Intl.DateTimeFormat('en-NZ',{timeZone:TZ,hour:'numeric',minute:'2-digit'}),F5=new Intl.DateTimeFormat('en-CA',{timeZone:TZ}),F6=new Intl.DateTimeFormat('en-NZ',{timeZone:TZ,weekday:'short',hour:'numeric',minute:'2-digit'});
const prt=(F,d)=>Object.fromEntries(F.formatToParts(d||new Date()).map(x=>[x.type,x.value]));
const aklParts=()=>prt(F1),nowMin=()=>{const p=prt(F2);return (+p.hour%24)*60+ +p.minute+ +p.second/60};
/* links from outside data may only be normal web addresses (blocks javascript: and data: tricks) */
const safeUrl=u=>/^https?:\/\//i.test(String(u||'').trim())?String(u).trim():'#';
const hmt=t=>F4.format(new Date(t*1000)).replace(/\s/g,'').toLowerCase();
const fmtM=t=>{const h=Math.floor(t/60);return (h%12||12)+':'+String(Math.round(t%60)).padStart(2,'0')+(h<12?'am':'pm')};
const dur=m=>{m=Math.max(0,Math.round(m));return m>=60?Math.floor(m/60)+'h '+(m%60)+'m':m+'m'};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const LS={g(k,d=''){try{return localStorage.getItem(k)??d}catch(e){return d}},s(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
/* Silas has moved off the iPad: clear anything it saved here (its PC link code, Spotify tokens, reminders) */
try{Object.keys(localStorage).filter(k=>k.startsWith('as_')||k==='n_silas').forEach(k=>localStorage.removeItem(k))}catch(e){}
/* glanceos.json: public, non-secret defaults (stop, routes, walk, flags). Your own Settings always win; keys never live there */
const GOS={stop:'',routes:'24R,24B',walk:'4',offline:true,flags:{}};
/* NZ public holidays plus Auckland Anniversary, as observed (Mondayised). Worked out, not fetched: a day off counts as a home day.
   Matariki dates come from the Te Kāhui o Matariki Public Holiday Act schedule. */
const MATARIKI={2026:'07-10',2027:'06-25',2028:'07-14',2029:'07-06',2030:'06-21',2031:'07-11',2032:'07-02',2033:'06-24',2034:'07-07',2035:'06-29',2036:'07-18',2037:'07-10',2038:'06-25'};
const HOL={};
function nzHolidays(y){if(HOL[y])return HOL[y];const S=new Set(),N=new Map(),d=(m,dd)=>new Date(Date.UTC(y,m-1,dd)),k=t=>t.toISOString().slice(0,10),add=(t,n)=>new Date(t.getTime()+n*864e5),dow=t=>t.getUTCDay(),
    A=(t,n)=>{const x=k(t);S.add(x);if(!N.has(x))N.set(x,n)};                     /* each day off with its name (Day off card, 20 Dec 2026) */
  const mon=t=>dow(t)===6?add(t,2):dow(t)===0?add(t,1):t;                       /* Waitangi, Anzac: a weekend day moves to Monday */
  const pair=(a,b,na,nb)=>{const D=dow(a);                                       /* Christmas + Boxing, 1 + 2 January */
    if(D===6){A(add(a,2),na);A(add(b,2),nb)}else if(D===5){A(a,na);A(add(b,2),nb)}else if(D===0){A(add(a,2),na);A(b,nb)}else{A(a,na);A(b,nb)}};
  pair(d(1,1),d(1,2),"New Year's Day","Day after New Year's Day");pair(d(12,25),d(12,26),'Christmas Day','Boxing Day');A(mon(d(2,6)),'Waitangi Day');A(mon(d(4,25)),'Anzac Day');
  const a=y%19,b=Math.floor(y/100),c=y%100,e=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,i=Math.floor(c/4),l=(32+2*(b%4)+2*i-e-c%4)%7,m=Math.floor((a+11*e+22*l)/451),
    em=Math.floor((e+l-7*m+114)/31),ed=(e+l-7*m+114)%31+1,easter=d(em,ed);A(add(easter,-2),'Good Friday');A(add(easter,1),'Easter Monday');   /* Good Friday, Easter Monday */
  const nth=(mo,n)=>{let t=d(mo,1);while(dow(t)!==1)t=add(t,1);return add(t,7*(n-1))};A(nth(6,1),"King's Birthday");A(nth(10,4),'Labour Day');   /* King's Birthday, Labour Day */
  const j=d(1,29),off=[1,0,-1,-2,-3,3,2][dow(j)];A(add(j,off),'Auckland Anniversary Day');                                         /* Auckland Anniversary: the Monday nearest 29 January */
  if(MATARIKI[y])A(new Date(y+'-'+MATARIKI[y]+'T00:00:00Z'),'Matariki');HOLN[y]=N;return HOL[y]=S}
const HOLN={},holName=ds=>{nzHolidays(+ds.slice(0,4));return (HOLN[+ds.slice(0,4)]||new Map()).get(ds)||'Public holiday'};
const isHoliday=ds=>nzHolidays(+ds.slice(0,4)).has(ds);
/* where the data loop's files live: on GitHub Pages, the repo's "data" branch (read straight from GitHub, so the data loop never
   commits to the main branch); anywhere else (tests, a local copy), the data/ folder next to the page */
const DATA=/\.github\.io$/.test(location.hostname)?'https://raw.githubusercontent.com/'+location.hostname.split('.')[0]+'/'+location.pathname.split('/')[1]+'/data/data/':'data/';
const dataUrl=p=>typeof p==='string'&&p.startsWith('data/')?DATA+p.slice(5):p;
const flag=k=>!!(GOS.flags&&GOS.flags[k]);
if(!LS.g('stop')&&GOS.stop)LS.s('stop',GOS.stop);   /* your stop lives only on this iPad (Settings › Bus); the public settings file no longer carries it */
const cfg=()=>({at:LS.g('at'),fh:LS.g('fh'),walk:LS.g('walk',GOS.walk),stop:LS.g('stop',GOS.stop),routes:LS.g('routes',GOS.routes)});
const SRC={weather:{n:'Weather'},bus:{n:'Bus times'},stocks:{n:'Stocks'},news:{n:'News'},valorant:{n:'Valorant data'},loop:{n:'Data loop'}};
const srcOk=k=>{const x=SRC[k];x.ok=Date.now();x.bad=0;x.msg='';if(STL[k])setTimeout(staleTick,0)},srcBad=(k,m)=>{const x=SRC[k];if(!x.bad)x.bad=Date.now();x.msg=m};
/* stale: failing for 15+ minutes, or last good data older than it should be (bus only while the bus card is in use) */
const MAXAGE={weather:36*6e4,bus:5*6e4,news:50*6e4,valorant:25*6e4};
const staleSrc=()=>Object.entries(SRC).filter(([k,x])=>(x.bad&&Date.now()-x.bad>=9e5)||(x.ok&&MAXAGE[k]&&Date.now()-x.ok>MAXAGE[k]&&!(k==='bus'&&(DM.on||!cfg().at)))).map(([k,x])=>({...x,k,age:x.ok?Math.round((Date.now()-x.ok)/6e4):null}));
/* stale state (Cycle 6, user picked option B): a card whose data is older than it should be fades its numbers a little (class .stale)
   and says "· as of 4:12pm" in its own sub line. Minutes per source; Valorant allows 10 while a match is live; stocks only count in market hours. */
const STALE={weather:60,news:180,stocks:20,valorant:45,bus:10},STSEC={weather:'wx',news:'nw',stocks:'tsk',valorant:'vg',bus:'bus'},STL={};
function dataAt(k){try{return k==='weather'?SRC.weather.ok:k==='news'?SRC.news.ok:k==='stocks'?LSTK:k==='valorant'?VAL.upd:k==='bus'?BUS.at:0}catch(e){return 0}}
function staleAt(k){const t=dataAt(k);if(!t)return 0;
  if(k==='stocks'&&!IS.mk.open)return 0;if(k==='bus'&&(typeof DM!=='undefined'&&DM.on||!cfg().at))return 0;
  const lim=k==='valorant'&&typeof VAL!=='undefined'&&VAL.liveAll&&VAL.liveAll.length?10:STALE[k];return Date.now()-t>lim*6e4?t:0}
const asOfT=k=>{const t=staleAt(k);return t?'as of '+hmt(t/1000):''},asOf=k=>{const s=asOfT(k);return s?'<span class="asof"> · '+s+'</span>':''};
/* once a minute (and after each good fetch): only a card whose stale state flipped is redrawn */
function staleTick(){for(const k in STALE){const s=!!staleAt(k);if(s===!!STL[k])continue;STL[k]=s;const el=$(STSEC[k]);if(el)el.classList.toggle('stale',s);D['stale: '+k]=s?asOfT(k):'no';
  try{if(k==='weather'&&IS.W){setItems('wx',wxPages());paint('wx')}else if(k==='news'){newsRender();if(RT.nw&&RT.nw.items.length)paint('nw')}else if(k==='stocks')tlStock();else if(k==='valorant'){if(RT.vg&&RT.vg.items.length)paint('vg')}else if(k==='bus')busDraw()}catch(e){logErr('Stale',e)}}}
const DPR={k:'',force:0,n:0,t:0};
const IS={W:null,svc:[],next:null,qs:[],qerr:'',mk:{open:false,txt:'US market'},alerts:[],news:[]},D={};
/* ---------- error boundary: a failing widget is logged to Diagnostics and never takes the rest of the page with it ---------- */
const ERRS=[];
/* measure what 100vh, the safe areas and the window really are, and use 100vh only when it's the known
   status-bar-sized shortfall (never more than 64px, so it can't push the island off screen like a guess could) */
const STANDALONE=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
function vhFit(){try{const p=document.createElement('div');p.style.cssText='position:fixed;top:0;left:0;width:0;height:100vh;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden;box-sizing:content-box';document.body.appendChild(p);
  const vh=p.clientHeight-(parseFloat(getComputedStyle(p).paddingTop)||0)-(parseFloat(getComputedStyle(p).paddingBottom)||0),st=parseFloat(getComputedStyle(p).paddingTop)||0,sb=parseFloat(getComputedStyle(p).paddingBottom)||0;p.remove();
  /* settle, never flip-flop: once the fix is on for this orientation it stays on (filling the gap can itself make iPadOS
     report a different height, which used to switch it off and on again), and nothing is touched unless the number changes */
  const gap=Math.round(vh-innerHeight),ori=innerWidth>innerHeight?'l':'p',R=vhFit.r||(vhFit.r={});if(R.ori!==ori){R.ori=ori;R.on=false;R.h=0}
  const on=STANDALONE&&(R.on||(gap>2&&gap<=64)),h=Math.round(on?Math.max(vh,R.h||0):innerHeight);R.on=on;
  if(on&&R.h&&Math.abs(h-R.h)<=2)return;R.h=on?h:0;const el=document.documentElement;el.classList.toggle('vhfit',on);if(el.style.getPropertyValue('--vhfit')!==h+'px')el.style.setProperty('--vhfit',h+'px');
  D['screen fit']=(STANDALONE?'Home Screen app':'Safari')+' · window '+innerWidth+'×'+innerHeight+' · 100vh '+Math.round(vh)+' · screen '+screen.width+'×'+screen.height+' · safe area top '+st+' bottom '+sb+' · '+(on?'filled '+gap+'px gap':gap>64?'gap '+gap+'px too big, left alone':'no gap')}catch(e){}}
vhFit();[60,250,700,1500,3000,6000].forEach(t=>setTimeout(vhFit,t));   /* iPadOS reports the wrong height for a moment after launch */
addEventListener('pageshow',()=>{vhFit();setTimeout(vhFit,400)});document.addEventListener('visibilitychange',()=>{if(!document.hidden){vhFit();setTimeout(vhFit,500)}});
addEventListener('orientationchange',()=>setTimeout(vhFit,350));
function logErr(w,e){try{const m=String((e&&e.message)||e||'Unknown error').slice(0,160),loc=String((e&&e.stack)||'').split('\n').find(l=>/:\d+:\d+/.test(l))||'';ERRS.unshift({t:Date.now(),w,m,loc:loc.trim().replace(/^.*\//,'').slice(-40)});ERRS.length=Math.min(ERRS.length,30);D['error · '+w]=m;isoon()}catch(_){}}
/* Heat check (owner, 14 Dec 2026; Settings › Diagnostics): how much work the dashboard itself does each minute, the longest stall
   (catches heavy drawing too), animations that run forever (they keep the screen redrawing) and whether the sound engine is awake.
   The cost is two clock reads per job and one small summary a minute; an hourly log of the last 24 hours is kept for mornings. */
const HEAT={cur:{w:0,by:{},lag:0},last:null,ring:[],in:0,lb:0,hr:null,log:(()=>{try{return JSON.parse(localStorage.getItem('heat')||'[]')}catch(e){return []}})()};
const pnow=()=>(self.performance&&performance.now)?performance.now():Date.now();
function heatAdd(w,d,top){if(top)HEAT.cur.w+=d;HEAT.cur.by[w]=(HEAT.cur.by[w]||0)+d}
const safe=(w,f)=>{const t0=pnow(),top=!HEAT.in;HEAT.in++;try{return f()}catch(e){logErr(w,e)}finally{HEAT.in--;heatAdd(w,pnow()-t0,top)}};
/* one calm empty state for everything that's loading, missing a key, unavailable or simply has nothing to show */
const ESI={key:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2"/></svg>',
  load:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5" opacity=".3"/><path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5"/></svg>',
  off:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.3 1.3A3.8 3.8 0 0 1 17 18.5z"/><path d="M12 10.5v3.5M12 16.3v.2"/></svg>',
  quiet:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5.5 12.5 4 4 9-9"/></svg>'};
const ES=(k,t,sub)=>'<div class="es es-'+k+'"><i>'+ESI[k]+'</i><b>'+esc(t)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div>';
const down=(box,w)=>{const b=box&&$(box);if(b&&!b.children.length)b.innerHTML='<div class="wdn"><b>'+w+' unavailable</b><small>Details in Diagnostics</small></div>'};
const guard=(w,f,box)=>function(){try{const r=f.apply(this,arguments);return r&&typeof r.then==='function'?r.catch(e=>{logErr(w,e);down(box,w)}):r}catch(e){logErr(w,e);down(box,w)}};
/* no request may hang forever: anything without its own deadline gives up after 20 s, so a stuck connection can't freeze a card */
{const F=window.fetch.bind(window);window.fetch=(u,o)=>{o=o||{};if(o.signal||typeof AbortController!=='function')return F(u,o);const c=new AbortController(),t=setTimeout(()=>c.abort(),2e4);return F(u,{...o,signal:c.signal}).finally(()=>clearTimeout(t))}}
/* an image that fails to load never shows the browser's broken-picture icon: team logos fall back to the VCT mark (kept on this site), anything else just hides */
document.addEventListener('error',e=>{const t=e.target;if(!t||t.tagName!=='IMG')return;
  /* a team logo that won't load: try the data loop's own cleaned copy, then the team's initials badge */
  if(t.classList.contains('tb')&&t.dataset.n&&typeof VAL!=='undefined'){const n=t.dataset.n,c=VAL.lc&&VAL.lc[n];
    if(c&&c.f&&!t.dataset.lc){t.dataset.lc=1;t.src=c.f;return}
    if(typeof badge==='function'){const k=[...t.classList].filter(x=>!/^(tb|ev|fbk|big)$/.test(x)).join(' ');t.outerHTML=badge(n,'',k,'',t.classList.contains('big'));D['logos that fell back']=(D['logos that fell back']|0)+1;return}}
  if(t.classList.contains('tb')&&!t.dataset.fb){t.dataset.fb=1;t.classList.remove('ev');t.classList.add('fbk');t.src='icons/vct-mark.png';return}t.style.visibility='hidden';D['images that failed']=(D['images that failed']|0)+1},true);
addEventListener('error',e=>logErr('Page',e.error||e.message));addEventListener('unhandledrejection',e=>logErr('Background task',e.reason));
let BUSY=0,LR=0,isoQ=0;const _fetch=window.fetch.bind(window);
const isoon=()=>{if(!isoQ)isoQ=requestAnimationFrame(()=>{isoQ=0;updRefresh()})};
window.fetch=(...a)=>{BUSY++;isoon();return _fetch(...a).then(r=>{if(r.ok)LR=Date.now();netSet(true);return r},e=>{if(e instanceof TypeError)netProbe();throw e}).finally(()=>{BUSY--;isoon()})};
/* ---------- connection health: a failed request triggers one tiny check of this page's own address (no CORS, no third party).
   Only when that also fails is the connection marked down; while down it re-checks every 30 s. Nothing runs while all is well. ---------- */
const NET={up:true,since:0,drops:[],pr:0,t:0};
function netSet(up){if(up===NET.up)return;NET.up=up;const n=Date.now();
  if(!up){NET.since=n;NET.drops.unshift({t:n});NET.drops.length=Math.min(NET.drops.length,12);clearInterval(NET.t);NET.t=setInterval(netProbe,3e4)}
  else{clearInterval(NET.t);const d=NET.drops[0];if(d&&!d.e)d.e=n;
    if(n-NET.since>45e3){setTimeout(()=>{weather();buses();news();valData()},800)}}   /* back online after a real drop: refresh everything once */
  D.connection=(up?'online':'offline since '+hmt(n/1000))+(NET.drops.length?' · '+NET.drops.length+' drop'+(NET.drops.length>1?'s':'')+' this session, last '+hmt(NET.drops[0].t/1000)+(NET.drops[0].e?' for '+dur((NET.drops[0].e-NET.drops[0].t)/6e4):''):'');
  isoon()}
function netProbe(){if(NET.pr)return;NET.pr=1;
  if(navigator.onLine===false){NET.pr=0;netSet(false);return}
  _fetch(location.pathname+'?ping='+Date.now(),{method:'HEAD',cache:'no-store'}).then(()=>netSet(true),()=>netSet(false)).finally(()=>{NET.pr=0})}
addEventListener('offline',()=>netSet(false));addEventListener('online',netProbe);

/* ---------- rotators (with slide transitions) + auto-fit ---------- */
function fitBox(id,max,min=10){max*=SK;min*=SK;const b=$(id),l=b.lastElementChild,f=l&&l.querySelector('.fit');if(!f)return;let s=max;f.style.fontSize=s+'px';while(s>min&&f.scrollHeight>b.clientHeight+1){s-=1;f.style.fontSize=s+'px'}}
const SK=1,setK=()=>{};
const RT={};
const fitOf=k=>RT[k].o.fit*(k==='nw'&&LS.g('cardq','1')==='0'?1.4:1);   /* news gets bigger text when it also has the quote's space */
/* bus rows always fit: pills that don't fit on the one line are left out whole (never cut), then a two-line destination
   drops to one, then the row's text steps down until everything is inside. Runs after every draw and whenever a row changes size. */
function clkFit(){const t=$('tclk'),m=t&&t.querySelector('.tckm');if(!m||!m.clientHeight)return;let k=1;t.style.setProperty('--ck',1);
  const over=()=>m.scrollHeight>m.clientHeight||$('dt').scrollHeight>$('dt').clientHeight+1||[...$('dt').children].some(e=>e.scrollWidth>e.clientWidth+1);
  while(over()&&k>.6){k-=.04;t.style.setProperty('--ck',k.toFixed(2))}}
function svFit(){document.querySelectorAll('#bl .svi').forEach(v=>{v.classList.remove('h1');v.querySelectorAll('.saw.gone').forEach(e=>e.classList.remove('gone'));v.style.setProperty('--k',1);
  const pls=v.querySelector('.pls'),P=pls?[...pls.children]:[];P.forEach(p=>p.classList.remove('gone'));
  const fits=()=>{const r=v.getBoundingClientRect(),cs=getComputedStyle(v),pb=parseFloat(cs.paddingBottom)||0,pr=parseFloat(cs.paddingRight)||0;return [...v.querySelectorAll('.sv1,.pls,.pls>*:not(.gone),.mn2,.saw,.hs')].every(e=>{const q=e.getBoundingClientRect();return !q.height||(q.bottom<=r.bottom-pb*.6+.5&&q.right<=r.right-pr*.5+.5)})};
  const wrapped=()=>P.some(p=>p.offsetTop>P[0].offsetTop+2||p.getBoundingClientRect().right>pls.getBoundingClientRect().right+1);
  const prune=()=>{if(!P.length)return;pls.classList.remove('short');if(wrapped())pls.classList.add('short');const top=P[0].offsetTop;   /* first the scheduled time goes, then whole pills from the end */for(let i=P.length-1;i>0;i--)if(P[i].offsetTop>top+2||P[i].getBoundingClientRect().right>pls.getBoundingClientRect().right+1)P[i].classList.add('gone')};
  prune();if(fits())return;v.classList.add('h1');prune();let k=1;while(!fits()&&k>.62){k-=.05;v.style.setProperty('--k',k.toFixed(2));P.forEach(p=>p.classList.remove('gone'));prune()}
  /* last resorts, in order: pills go one at a time from the end (seats, then late, then the disruption dot), then the "stops away" line; only then is it an error */
  for(let i=P.length-1;i>=0&&!fits();i--)P[i].classList.add('gone');if(!fits()){const sw=v.querySelector('.saw');if(sw)sw.classList.add('gone')}
  if(!fits())logErr('Bus card','a row still overflows at '+v.clientWidth+'×'+v.clientHeight)})}
const svRO=typeof ResizeObserver==='function'?new ResizeObserver(()=>{clearTimeout(svRO.t);svRO.t=setTimeout(()=>safe('Bus fit',svFit),60)}):null;
/* no "…" anywhere (owner, 16 Dec 2026): text that a card would cut with an ellipsis or a line limit steps down a pixel at a
   time until it fits whole. Floor: 15px (or 72% for big text); text already under 17px goes no lower than 88% of its size
   (dock tiles keep their sizes, see the Quality pass). Runs on a page change, a resize and once a minute for the dock. */
function noCut(root){if(!root||!root.querySelectorAll)return;for(const e of root.querySelectorAll('*')){
  if(!e.offsetParent||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;const s=getComputedStyle(e);
  if(!(s.textOverflow==='ellipsis'||(s.webkitLineClamp&&s.webkitLineClamp!=='none')))continue;
  if(e.dataset.nc){e.style.fontSize=e.dataset.nc==='-'?'':e.dataset.nc;e.style.webkitLineClamp=''}const one=!(s.webkitLineClamp&&s.webkitLineClamp!=='none'),over=()=>e.scrollWidth>e.clientWidth+1||(!one&&e.scrollHeight>e.clientHeight+2);   /* one-line text: only its width counts (a tight line height isn't a cut) */if(!over())continue;
  if(!e.dataset.nc)e.dataset.nc=e.style.fontSize||'-';let f=parseFloat(getComputedStyle(e).fontSize);const lo=f>=17?Math.max(15,f*.72):f*.88;let k=0;
  while(over()&&f>lo&&k++<40){f=Math.max(lo,f-1);e.style.fontSize=f+'px'}
  /* still cut at the floor: a line-limited text gets up to three more lines, as many as its card has room for */
  const n=parseInt(s.webkitLineClamp,10),c=e.closest('.stc,.tl,section');if(over()&&n&&c&&c.scrollHeight<=c.clientHeight+1){let m=n;while(over()&&m<n+3){const h0=e.clientHeight;e.style.webkitLineClamp=String(m+1);if(c.scrollHeight>c.clientHeight+1||e.clientHeight<h0+parseFloat(getComputedStyle(e).fontSize)*.8){e.style.webkitLineClamp=m>n?String(m):'';break}m++}}}}
const noCutAll=()=>safe('Fit',()=>noCut(document.querySelector('main')));
/* problem log (owner, 16 Dec 2026): every 10 minutes the page looks for text still cut with "…" or anything spilling past its card,
   and keeps the last 20 finds (with the time and the card) in LS 'fitlog' for Diagnostics and the copied report */
const FITN={wx:'Weather',bus:'Bus',vg:'Valorant',nw:'News',tmo:'Stack',q:'Quote',tlv:'Leave now tile',tsk:'Stocks tile',thm:'Humidity tile',trn:'Rain tile',tsn:'Sun tile',tclk:'Clock tile'};
/* a card mid-animation (a stack swap, a glide, a tile change) is moved and scaled for a moment: measuring it then reports
   text "spilling" that is fine once it settles (found by the self-test, 20 Dec 2026), so busy cards are skipped */
const cardBusy=c=>{try{return c.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect&&a.effect.getTiming().iterations!==Infinity)}catch(e){return false}};
function fitWatch(){if(document.hidden||(typeof DM!=='undefined'&&DM.on))return;const out=[];
  document.querySelectorAll('main>section,#ft>.tl,#ft>.tck').forEach(c=>{if(!c.offsetParent||cardBusy(c))return;const R=c.getBoundingClientRect(),nm=FITN[c.id]||c.id||'card';
    c.querySelectorAll('*').forEach(e=>{if(!e.offsetParent||e.closest('.out,.fi.out'))return;const s=getComputedStyle(e);if(s.visibility==='hidden'||+s.opacity<.05)return;
      const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
      if(own&&(s.textOverflow==='ellipsis'||(s.webkitLineClamp&&s.webkitLineClamp!=='none'))&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2))out.push(nm+': cut "'+e.textContent.trim().slice(0,40)+'"');
      else if(own){const q=e.getBoundingClientRect();if(q.width>0&&(q.right>R.right+2||q.bottom>R.bottom+2||q.left<R.left-2))out.push(nm+': spills "'+e.textContent.trim().slice(0,40)+'"')}})});
  if(!out.length)return;let L=[];try{L=JSON.parse(LS.g('fitlog','[]'))||[]}catch(e){}const now=Date.now();
  [...new Set(out)].slice(0,5).forEach(w=>{if(!L.some(x=>x.w===w&&now-x.t<36e5*6))L.push({t:now,w})});LS.s('fitlog',JSON.stringify(L.slice(-20)))}
const refitAll=()=>{safe('Bus fit',svFit);safe('Clock fit',clkFit);['nw'].forEach(k=>{const r=RT[k];if(r&&r.o.fit)fitBox(r.box,fitOf(k))});fitBox('qb',26);setTimeout(noCutAll,60)};
/* how long each card shows a page: Settings > Widgets can change it (seconds, saved as rs_<card>) */
const rms=(key,d)=>{const s=+LS.g('rs_'+key,'');return s>=3&&s<=120?s*1000:d};
/* every card shares one once-a-second check (one timer instead of one per card); a page moves on once it has been up for its time */
/* one heartbeat for the whole page: card rotation each second, and every repeating job (data refreshes, the bus countdown,
   Spotify, the stack) hangs off it instead of keeping a timer of its own, so the iPad wakes up once a second at most */
/* each repeating job gets a plain name once, for the heat check's "Busiest" line (owner: "timer 40 ms" said nothing) */
const EVN=[['weather()','Weather'],['stocks(','Stocks'],['news()','News'],['spPoll','Spotify'],['skSwap','Dock tiles'],['busDraw','Bus countdown'],['netCheck','Network watch'],['sysBeat','Data loop check'],['verGo','Update check'],['verCheck','Update check'],['staleTick','Stale check'],['heatRoll','Heat check'],["'rld'",'4am reload'],['WD.forEach','Card watchdog'],['ytLoad','Smart stack'],['vgSec','Valorant countdown']];
const evName=f=>{const t=String(f);const m=EVN.find(([k])=>t.includes(k));return m?m[1]:f.name||'Other'};
const EV=[],every=(ms,f)=>{EV.push({ms,f,n:evName(f),nx:Date.now()+ms})};
function beat(){const t0=pnow();if(HEAT.lb)HEAT.cur.lag=Math.max(HEAT.cur.lag,t0-HEAT.lb-1000);HEAT.lb=t0;HEAT.in++;
  try{rotTick();const n=Date.now();for(const e of EV)if(n>=e.nx){e.nx=n+e.ms;const t1=pnow();try{e.f()}catch(x){logErr(e.n,x)}HEAT.cur.by[e.n]=(HEAT.cur.by[e.n]||0)+pnow()-t1}}
  finally{HEAT.in--;heatAdd('heartbeat',pnow()-t0,!HEAT.in)}}
/* once a minute: close the minute's numbers; once an hour: keep a summary (24 hours, saved so it survives the 4am reload) */
function heatRoll(){const c=HEAT.cur;let an=[];try{an=document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getTiming().iterations===Infinity).map(a=>a.animationName||'animation')}catch(e){}
  const au=typeof RS!=='undefined'&&RS.ctx?RS.ctx.state:'none',m={t:Date.now(),w:Math.round(c.w),lag:Math.round(Math.max(0,c.lag)),an:an.length,ann:[...new Set(an)].slice(0,3),au,
    top:Object.entries(c.by).filter(([k,v])=>k!=='heartbeat'&&v>=1).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>[k,Math.round(v)])};
  HEAT.last=m;HEAT.ring.push(m);if(HEAT.ring.length>60)HEAT.ring.shift();HEAT.cur={w:0,by:{},lag:0};
  const p=prt(F2),hk=p.hour%24,h=HEAT.hr;
  if(h&&h.k!==hk){HEAT.log.push({t:h.t,w:Math.round(h.w/h.n),mx:h.mx,lag:h.lag,an:h.an,au:h.au});while(HEAT.log.length>24)HEAT.log.shift();try{localStorage.setItem('heat',JSON.stringify(HEAT.log))}catch(e){}HEAT.hr=null}
  const r=HEAT.hr||(HEAT.hr={k:hk,t:m.t,w:0,n:0,mx:0,lag:0,an:0,au:0});r.w+=m.w;r.n++;r.mx=Math.max(r.mx,m.w);r.lag=Math.max(r.lag,m.lag);r.an=Math.max(r.an,m.an);if(au==='running')r.au++}
every(6e4,heatRoll);
setInterval(beat,1000);
function rotor(key,box,dots,render,ms,o){RT[key]={i:0,items:[],box,dots,render,o:o||{},ms};if(o&&o.tr)$(box).classList.add(o.tr)}
function rotTick(){if(document.hidden||DM.on)return;for(const key in RT){if((key==='nw'&&TK.on)||(key==='tmo'&&!$('tmo').offsetParent))continue;
  const R=RT[key];if(R.items.length<2)continue;const b0=rms(key,R.ms),base=(R.o.len&&R.o.len(R.items[R.i],b0))||Math.max(b0,R.o.dwell?R.o.dwell(R.items[R.i]):0),calm=Date.now()-(R.chg||0)>base*R.items.length?2:1,need=base*calm;   /* nothing new for a full round: each page stays twice as long */if(Date.now()-(R.at||0)<need-400)continue;
  safe(key==='vg'?'Valorant':key==='nw'?'News':'Page',()=>step(key,1))}}
function setItems(key,items,quiet){const r=RT[key],s=JSON.stringify(items);if(r.s===s)return;r.chg=Date.now();const same=r.items.length===items.length;
  if(quiet&&same&&r.items[r.i]&&items[r.i]&&r.items[r.i].t===items[r.i].t){const f=[...$(r.box).children].filter(o=>o.classList.contains('fi')&&!o.classList.contains('out')).pop();if(f){r.s=s;r.items=items;f.classList.add('q');const h=r.render(items[r.i],r.i,items.length);if(r.o.morph)r.o.morph(f,h);else f.innerHTML=h;mv(f,key+'|'+r.i+'|'+(items[r.i].t||''));return}}
  r.s=s;r.items=items;r.i=same?Math.min(r.i,items.length-1):0;paint(key)}
function step(key,d){const r=RT[key];if(r.items.length>1){const w=d>0&&r.i+d>=r.items.length;r.i=(r.i+d+r.items.length)%r.items.length;
  /* a new round of the stack: YouTube's two-video window moves on (home.js) */
  if(w&&key==='tmo'&&typeof YTR!=='undefined'){YTR.rd++;const it=stItems();if(it.length){r.items=it;r.s=JSON.stringify(it);r.i=Math.min(r.i,it.length-1)}}
  paint(key)}}
function swapIn(boxId,html){const box=$(boxId);[...box.children].forEach(o=>{if(!o.classList.contains('fi'))return;if(o.classList.contains('out'))o.remove();else{o.classList.add('out');setTimeout(()=>o.remove(),1100)}});const n=document.createElement('div');n.className='fi';n.innerHTML=html;box.appendChild(n);return n}
function paint(key){
  const r=RT[key],it=r.items[r.i];if(it===undefined)return;const box=$(r.box);r.at=Date.now();
  [...box.children].forEach(o=>{if(!o.classList.contains('fi'))return;if(o.classList.contains('out'))o.remove();else{o.classList.add('out');setTimeout(()=>o.remove(),1100)}});
  const n=document.createElement('div');n.className='fi';n.innerHTML=r.render(it,r.i,r.items.length);if(r.o.tr==='tr-stack')stkCard(n,r);box.appendChild(n);mv(n,key+'|'+r.i+'|'+(it&&it.t||''));
  $(r.dots).innerHTML=r.items.length>1?r.items.map((_,k)=>'<i'+(k===r.i?' class="on"':'')+'></i>').join(''):'';
  if(r.o.fit)fitBox(r.box,fitOf(key));
  if(r.o.show)safe('Page',()=>r.o.show(it));
  requestAnimationFrame(()=>safe('Fit',()=>noCut(n)));setTimeout(()=>safe('Fit',()=>noCut(n)),600);
}

/* Smart stack motion (owner picked A, 19 Dec 2026; research and boards on the canvas "Smart stack · motion"). Each stack page is a
   card of its own: it carries its own background, so the whole card moves. A change is a scroll, like iOS: the new card rises from
   below the frame while the old one rises out, shrinking to 90% and fading (Apple's neighbouring widgets sit at 0.9 scale). One
   curve for both, Apple's non-bouncy spring shape as a cubic-bezier (Safari runs those on the graphics chip; its linear() springs
   fall back to the main thread). Vertical page dots show for 1.6 s at the right edge, then fade. Only transform and opacity move. */
function stkCard(n,r){const s=$(r.box).closest('section');if(!s)return;const st=s.style,sp=s.dataset.pg==='sp',a=(sp?st.getPropertyValue('--spb'):st.getPropertyValue('--t1')).trim(),
    b=(sp?st.getPropertyValue('--spb'):st.getPropertyValue('--t2')).trim();if(a)n.style.background='linear-gradient(145deg,'+a+','+(b||a)+')';
  /* a page of another colour: the card's separation from the sky is worked out again for it now, not at the next sky update a
     minute later (a white page after a dark one sat under the dark page's grey wash; found 20 Dec 2026) */
  if(a&&s._sep!==a){s._sep=a;if(typeof sepCards==='function')setTimeout(()=>safe('Card separation',sepCards),1050)}   /* after the glass swap (980 ms): measured mid-swap it read the glass, not the card */
  /* glass swap (owner, 19 Dec 2026, like iOS's Smart Stack): the card steps back a little, showing a glass outline in its slot (the
     dock's own glass, no blur filter), the next card scrolls in, then it grows back to fill the slot and the glass is gone */
  /* from one new video to the next: the card stays put and its thumbnail stack deals the next video forward (the front one lifts
     away, the one behind steps up); everything else is a normal stack change */
  const p=r.lastIt,it=r.items[r.i],box=$(r.box),deal=!!(p&&it&&p.t==='yt'&&it.t==='yt'&&(p.g||'main')===(it.g||'main')&&p.i!==it.i&&mvOk());r.lastIt=it;
  box.classList.toggle('ytdeal',deal);   /* stays until the next change: taking it off early would restart the cards' animations */
  if(!deal&&s.classList.contains('gl')&&mvOk()&&r.at0){const h=s.clientHeight||200;s.style.setProperty('--ss',Math.max(.9,Math.min(.95,1-16/h)).toFixed(3));
    s.classList.add('sg');clearTimeout(s._sg);s._sg=setTimeout(()=>s.classList.remove('sg'),980)}r.at0=1;
  /* page dots like iOS: one per page, the current one always in the middle; the column slides as the page changes and the
     dots fade and shrink with distance, so up to five show and none leaves a hole */
  let d=s.querySelector('.stkd');if(!d){d=document.createElement('div');d.className='stkd';d.setAttribute('aria-hidden','true');d.innerHTML='<div class="stkr"></div>';s.appendChild(d)}
  const R=d.firstChild,L=r.items.length;if(L<2){d.classList.remove('show');R.innerHTML='';return}
  if(R.children.length!==L){R.style.transition='none';R.innerHTML='<i></i>'.repeat(L);void R.offsetWidth;R.style.transition=''}
  [...R.children].forEach((e,k)=>{const q=Math.abs(k-r.i);e.className=q===0?'on':q===1?'n1':q===2?'n2':'nx'});R.style.transform='translateY('+(-r.i*12)+'px)';
  d.classList.add('show');clearTimeout(d._t);d._t=setTimeout(()=>d.classList.remove('show'),2400)}

/* ---------- Motion (owner, 19 Dec 2026: every motion plan, in eco, smart about heat) ----------
   One rule set for the whole page: a change moves once and stops, only transform and opacity move (Safari runs those on the
   graphics chip), springs are written as cubic-bezier, nothing moves on the night screen, in quiet hours, with the page hidden or
   with Reduce Motion on. mv(root,scope) runs after anything is drawn:
   - numbers marked data-rk roll: only the digits that changed move, up when the number rises and down when it falls (iOS numeric text)
   - things marked data-pop give one small pop the moment they appear (Go, a cancelled bus, a live match), then sit still */
const MV={rk:{},pop:{}},RMQ=matchMedia('(prefers-reduced-motion: reduce)');
const mvOk=()=>!document.hidden&&!RMQ.matches&&!(typeof DM!=='undefined'&&DM.on)&&!(typeof quietNow==='function'&&quietNow());
function roll(el,v,o){v=String(v);if(o==null)o=el.dataset.rv;el.dataset.rv=v;if(o==null||o===v||!mvOk()||!el.isConnected){if(el.textContent!==v&&!el.children.length)el.textContent=v;return}
  const a=parseFloat(o.replace(/[^\d.-]/g,'')),b=parseFloat(v.replace(/[^\d.-]/g,'')),dn=!el.dataset.up&&isFinite(a)&&isFinite(b)&&b<a,   /* the clock always rolls up (59 -> 00 is later, not less) */
    
    R=(x,y)=>'<span class="rl'+(dn?' dn':'')+'"><span class="r0">'+esc(x)+'</span><span class="r1">'+esc(y)+'</span></span>';
  /* same length: only the digits that changed move; 10 -> 9 or 12 -> 1: the whole number rolls as one */
  el.innerHTML=o.length===v.length?[...v].map((c,i)=>c===o[i]?esc(c):R(o[i],c)).join(''):R(o,v);
  clearTimeout(el._rt);el._rt=setTimeout(()=>{if(el.dataset.rv===v&&el.isConnected){el.textContent=v;   /* the settled number can be wider than mid-roll: a focus card refits once it lands */
    requestAnimationFrame(()=>{if(el.closest('.wb')&&typeof wbFit==='function')safe('Focus fit',wbFit);else if(el.closest('#bl'))safe('Bus fit',svFit);
      else if(el.closest('#tlv')&&typeof lvFit==='function')safe('Leave fit',lvFit);else{const c=el.closest('.stc,.tl,section');if(c)noCut(c)}})}},700)}   /* same for the bus card, Leave now and the rest */
function mv(root,scope){if(!root||!root.querySelectorAll)return;scope=scope||root.id||'x';
  root.querySelectorAll('[data-rk]').forEach(e=>{if(e.children.length)return;const k=scope+'/'+e.dataset.rk,v=e.textContent,o=MV.rk[k];MV.rk[k]=v;if(o!=null&&o!==v)roll(e,v,o);else e.dataset.rv=v});
  const P=MV.pop[scope]||new Set(),N=new Set();root.querySelectorAll('[data-pop]').forEach(e=>{const k=e.dataset.pop;N.add(k);if(!P.has(k)&&mvOk()){e.classList.remove('pop1');void e.offsetWidth;e.classList.add('pop1')}});MV.pop[scope]=N}
/* a layout change (the Now lead swapping, the stack opening or closing, the quote card going) glides: each card that moves
   travels from where it was to where it lands on the spring, and its contents fade back in as it settles (no stretched text) */
function glide(fn){const S=[...document.querySelectorAll('#app>section')].filter(e=>e.offsetParent);if(!mvOk()||!S.length||!document.body.animate){fn();return}
  const A=new Map(S.map(e=>[e,e.getBoundingClientRect()]));fn();
  S.forEach(e=>{const a=A.get(e),b=e.getBoundingClientRect();if(!b.width||!b.height||!e.offsetParent)return;
    const dx=a.left-b.left,dy=a.top-b.top,sx=a.width/b.width,sy=a.height/b.height;if(Math.abs(dx)<2&&Math.abs(dy)<2&&Math.abs(sx-1)<.01&&Math.abs(sy-1)<.01)return;
    try{e.animate([{transformOrigin:'0 0',transform:'translate('+dx+'px,'+dy+'px) scale('+sx+','+sy+')'},{transformOrigin:'0 0',transform:'none'}],{duration:620,easing:'cubic-bezier(.32,.72,0,1)'});
      [...e.children].forEach(c=>c.animate([{opacity:0},{opacity:0,offset:.45},{opacity:1}],{duration:620,easing:'ease-out'}))}catch(x){}})}

/* ---------- quotes with meaning ---------- */
const Q=[["We suffer more often in imagination than in reality.","Seneca","Most of what we dread never happens. Worry rehearses pain in advance, so meet each problem when it actually arrives."],["The unexamined life is not worth living.","Socrates","A life on autopilot misses its point. Question your habits, beliefs and choices so you live on purpose."],["What stands in the way becomes the way.","Marcus Aurelius","Obstacles aren’t detours from the path, they are the path. Treat each setback as material to work with."],["It is not that we have a short time to live, but that we waste much of it.","Seneca","Life is long enough if used well. The real loss is the hours we hand to distraction and delay."],["Nothing endures but change.","Heraclitus","Everything is in motion, so clinging to how things were causes suffering. Adapting is the only stable strategy."],["He who has a why to live can bear almost any how.","Friedrich Nietzsche","A strong purpose makes hardship bearable. Know what you’re living for and the difficulty weighs less."],["Man is condemned to be free.","Jean-Paul Sartre","You can’t escape choosing, so you own the consequences. Even not choosing is a choice."],["The only thing I know is that I know nothing.","Socrates","Wisdom starts with admitting the limits of what you know. Humility keeps you curious and teachable."],["Happiness depends upon ourselves.","Aristotle","Contentment comes from how we act and think, not from luck. Cultivate good habits and character."],["We are what we repeatedly do. Excellence, then, is not an act, but a habit.","Will Durant, on Aristotle","Greatness is built from small daily practices, not one heroic moment. Your routines shape who you become."],["Man is the measure of all things.","Protagoras","Truth and value are judged from human experience and perspective. It invites us to take other viewpoints seriously."],["Wonder is the feeling of a philosopher, and philosophy begins in wonder.","Plato","Curiosity is where deep thinking starts. Stay amazed by ordinary things and the questions keep coming."],["Life must be understood backwards, but it must be lived forwards.","Søren Kierkegaard","Only in hindsight does the pattern make sense, yet you must decide before you know. Act despite uncertainty."],["People are disturbed not by things, but by the views they take of them.","Epictetus","It’s our judgement of events, not the events, that upsets us. Change the interpretation and the distress shrinks."],["The soul becomes dyed with the colour of its thoughts.","Marcus Aurelius","What you repeatedly think shapes your character. Guard your thinking like you’d guard your diet."],["When we are no longer able to change a situation, we are challenged to change ourselves.","Viktor Frankl","Some circumstances can’t be fixed, but our response always can. Growth often begins where control ends."],["I think, therefore I am.","René Descartes","Even if everything else can be doubted, the act of doubting proves a thinker exists. It’s a foundation for certainty."],["Whereof one cannot speak, thereof one must be silent.","Ludwig Wittgenstein","Some things lie beyond what words can clearly say. Be honest about where language and knowledge stop."],["The limits of my language mean the limits of my world.","Ludwig Wittgenstein","What we can name shapes what we can think. A richer vocabulary widens how much of life you can perceive."],["He who fights with monsters should be careful lest he thereby become a monster.","Friedrich Nietzsche","Long battles with something ugly can change you. Watch that fighting an enemy doesn’t make you resemble them."],["It is not the man who has too little, but the man who craves more, that is poor.","Seneca","Wealth is about wanting, not having. Endless desire leaves you poor at any income."],["Waste no more time arguing about what a good man should be. Be one.","Marcus Aurelius","Stop debating virtue and practise it. Character shows in actions, not opinions."],["Freedom is secured not by the fulfilling of one’s desires, but by the removal of desire.","Epictetus","Chasing every want makes you its servant. Wanting less is a faster route to being free."],["Hope is a good breakfast, but it is a bad supper.","Francis Bacon","Optimism fuels a start but can’t sustain the finish. Pair hope with plans and results."],["Attention is the rarest and purest form of generosity.","Simone Weil","Truly focusing on someone, without fixing or judging, is a real gift. Presence costs more than money."],["One must imagine Sisyphus happy.","Albert Camus","Even endless, repetitive effort can hold meaning if you embrace it. Find purpose in the doing, not only the outcome."],["The journey of a thousand miles begins with a single step.","Laozi","Big goals feel overwhelming until you start. Begin with the next small, concrete action."],["Knowing others is intelligence; knowing yourself is true wisdom.","Laozi","Understanding people is clever, but understanding your own motives is deeper. Self-knowledge guides every other decision."],["Real knowledge is to know the extent of one’s ignorance.","Confucius","Knowing what you don’t know marks a true expert. It prevents overconfidence and invites learning."],["Do not weep; do not wax indignant. Understand.","Baruch Spinoza","Rather than react with anger or grief, look for causes. Understanding brings calm and better responses."],["All of humanity’s problems stem from man’s inability to sit quietly in a room alone.","Blaise Pascal","We chase distraction to avoid our own thoughts. Learning to be still can solve more than constant busyness."],["You could leave life right now. Let that determine what you do and say and think.","Marcus Aurelius","Remembering life is finite sharpens priorities. Act today as though it counts, because it does."],["Do not spoil what you have by desiring what you have not.","Epicurus","Dwelling on what’s missing dulls what’s already good. Practise gratitude for what you have now."],["Dare to know! Have the courage to use your own understanding.","Immanuel Kant","Don’t outsource your thinking to authorities or the crowd. Reason for yourself, even when it’s uncomfortable."]];
let qKey=null,qOff=0;
const qCur=()=>{const p=aklParts(),day=Math.floor(Date.UTC(+p.year,+p.month-1,+p.day)/864e5),slot=day*8+Math.floor(nowMin()/180);return Q[(((slot+qOff)*7)%Q.length+Q.length)%Q.length]};
function quote(force){
  const p=aklParts(),day=Math.floor(Date.UTC(+p.year,+p.month-1,+p.day)/864e5),slot=day*8+Math.floor(nowMin()/180),k=slot+'|'+qOff;
  if(k===qKey&&!force)return;qKey=k;
  const q=Q[(((slot+qOff)*7)%Q.length+Q.length)%Q.length];
  $('qb').classList.add('tr-rise');swapIn('qb','<div class="fit"><p class="qt">“'+esc(q[0])+'”</p><div class="qa">'+esc(q[1])+'</div><p class="qm"><b>Meaning</b>'+esc(q[2])+'</p></div>');fitBox('qb',26);
}

