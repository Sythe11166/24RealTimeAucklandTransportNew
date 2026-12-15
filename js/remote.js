/* GlanceOS Pocket 2 (remote.html + css/pocket.css), rebuilt 13 Dec 2026 from the user's brief: something to check on the bus.
   Four tabs: Today (the weather for your trip home, your routes, your team, the top stories), News (RNZ and Auckland transport,
   read in a sheet), VCT (your team first, then live, upcoming, results, Valorant news) and Home (the rain and the iPad's switches).
   What it doesn't repeat: today's weather (the phone has a weather app) and bus times (the AT app, and Glance on the iPad).

   Where things come from:
   - News and Valorant: the dashboard's own public data files (the data loop's output on GitHub), so they work with the iPad asleep.
   - Weather: Open-Meteo, for the place the iPad forecasts (rounded to about 1 km), or central Auckland before pairing.
   - Your routes, bins, home time, your teams, the rain and the switches: the iPad, through the sealed relay below. The key and
     channel come in the link after "#" (never sent to any server) and are remembered on this phone. Every message is sealed
     with that key and bound to its direction and channel; no key ever leaves the iPad. */
const $=id=>document.getElementById(id);
const P=new URLSearchParams(location.hash.slice(1));if(P.get('t')&&P.get('k')){try{localStorage.setItem('rmt',P.get('t'));localStorage.setItem('rmk',P.get('k'))}catch(e){}}
const T=P.get('t')||localStorage.getItem('rmt'),K=P.get('k')||localStorage.getItem('rmk');
const PAIRED=!!(T&&K&&window.crypto&&crypto.subtle);
const b64u={e:b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),d:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0))};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let key=null,S=null,PK=null,seen=0,lastS=0,wait=0,lastPing=0,noPk=0;
async function k(){if(!key)key=await crypto.subtle.importKey('raw',b64u.d(K),'AES-GCM',false,['encrypt','decrypt']);return key}
const aad=kind=>new TextEncoder().encode('glanceos/'+kind+'/v2/'+T);
async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad('cmd')},await k(),new TextEncoder().encode(JSON.stringify(o)));return b64u.e(iv)+'.'+b64u.e(ct)}
async function open_(s){const p=s.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u.d(p[0]),additionalData:aad('status')},await k(),b64u.d(p[1]))))}

/* ---------- little helpers ---------- */
let tt=0;function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),2200)}
const LSg=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}},LSs=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const cacheGet=k=>{try{return JSON.parse(localStorage.getItem('p2:'+k)||'null')}catch(e){return null}},cacheSet=(k,v)=>{try{localStorage.setItem('p2:'+k,JSON.stringify({t:Date.now(),v}))}catch(e){}};
const safeUrl=u=>typeof u==='string'&&/^https:\/\/[^\s"'<>\\]+$/.test(u)&&u.length<900?u:'';
const ago=t=>{if(!t)return'';const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
/* Auckland's wall clock for any moment: {y,mo,d,h,mi,dow}, whatever zone the phone is set to */
const NZF=new Intl.DateTimeFormat('en-NZ',{timeZone:'Pacific/Auckland',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',weekday:'short'});
const nz=t=>{const o={};NZF.formatToParts(new Date(t)).forEach(p=>o[p.type]=p.value);return{y:+o.year,mo:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute,dow:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(o.weekday)}};
const fmtT=t=>{const {h,mi}=nz(t);return (h%12||12)+(mi?':'+String(mi).padStart(2,'0'):'')+(h<12?'am':'pm')};
const fmtM=m=>{m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mm=m%60;return (h%12||12)+(mm?':'+String(mm).padStart(2,'0'):'')+(h<12?'am':'pm')};
const hm=s=>{const m=/^(\d{1,2}):(\d\d)$/.exec(String(s||''));return m?+m[1]*60+ +m[2]:null};
const nowM=()=>{const n=nz(Date.now());return n.h*60+n.mi};
/* the moment it is "min" minutes after Auckland midnight, "day" days from today (a DST change that night can be an hour out) */
const nzAt=(day,min)=>{const n=Date.now(),z=nz(n);return n-((z.h*60+z.mi)*6e4+n%6e4)+day*864e5+min*6e4};
const DAY=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
/* days are Auckland days (NZDT/NZST), not UTC and not the phone's own zone setting */
const nzKey=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Pacific/Auckland'});
const sameDay=(a,b)=>nzKey(a)===nzKey(b);
const dayWord=ts=>sameDay(ts,Date.now())?'Today':sameDay(ts,Date.now()+864e5)?'Tomorrow':sameDay(ts,Date.now()-864e5)?'Yesterday':Math.abs(Date.now()-ts)<6*864e5?new Date(ts).toLocaleDateString('en-NZ',{weekday:'long',timeZone:'Pacific/Auckland'}):new Date(ts).toLocaleDateString('en-NZ',{weekday:'long',day:'numeric',month:'short',timeZone:'Pacific/Auckland'});
const shortDay=t=>{if(sameDay(t,Date.now()-864e5))return'Yesterday';const z=nz(t);return Math.abs(Date.now()-t)<6*864e5?['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][z.dow]+' '+z.d:z.d+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][z.mo-1]};
const ini=n=>String(n||'?').replace(/[^\p{L}\p{N} ]/gu,'').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
const I={   /* SF Symbols-like glyphs, drawn for Pocket */
  chev:'<svg class="chev" viewBox="0 0 8 14" aria-hidden="true"><path d="M1.5 1.5 6.5 7l-5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  out:'<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4.5h8.5V13M15.2 4.8 5 15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.9l10.8-6.8a1 1 0 0 0 0-1.8L9.5 4.3A1 1 0 0 0 8 5.2z"/></svg>',
  pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.4" height="15" rx="1.4"/><rect x="13.6" y="4.5" width="4.4" height="15" rx="1.4"/></svg>',
  again:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12a6.5 6.5 0 1 0 2-4.7" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M4 4.5v4.6h4.6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  timer:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 9.5v4.2l2.6 1.6M9.5 2.8h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  moon:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 15.2A8 8 0 0 1 8.8 4.5a8 8 0 1 0 10.7 10.7z"/></svg>',
  house:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.6 11a1 1 0 0 0 1.3 1.5l.6-.5V20a1.6 1.6 0 0 0 1.6 1.6h3.6v-5.3h4.6v5.3h3.6a1.6 1.6 0 0 0 1.6-1.6v-8l.6.5A1 1 0 0 0 21.4 11z"/></svg>',
  refresh:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12a7 7 0 1 1-2.1-5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M19.5 3.8v4.6h-4.6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  bin:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14l-1.2 12.4A2 2 0 0 1 15.8 21H8.2a2 2 0 0 1-2-1.6z"/><rect x="3.5" y="4" width="17" height="2.4" rx="1.2"/><rect x="9.5" y="2" width="5" height="2.4" rx="1"/></svg>',
  bus:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.2 2.5h9.6a3.4 3.4 0 0 1 3.4 3.4v9.4a3 3 0 0 1-1.2 2.4v1.8a1.5 1.5 0 0 1-3 0v-1.2H8v1.2a1.5 1.5 0 0 1-3 0v-1.8a3 3 0 0 1-1.2-2.4V5.9a3.4 3.4 0 0 1 3.4-3.4zM6.3 6.8v4.2h11.4V6.8zm1.6 7.4a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zm8.2 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/></svg>',
  warn:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3.6a2 2 0 0 1 3.4 0l8 13.8a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3z"/><rect x="11" y="8.2" width="2" height="6.4" rx="1" fill="#000"/><circle cx="12" cy="17.2" r="1.2" fill="#000"/></svg>',
  wind:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>',
  drop:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2s6.5 7 6.5 11.3a6.5 6.5 0 0 1-13 0C5.5 10.2 12 3.2 12 3.2z"/></svg>',
  sun:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.6"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  link:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'};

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
const wi=(kd,d,c)=>{const g=kd==='sun'?(d?'sun':'moon'):kd==='part'?(d?'part':'partn'):WG[kd]?kd:'cloud';return '<svg class="'+(c||'wi')+'" viewBox="0 0 40 40" aria-hidden="true">'+WG[g]+'</svg>'};
/* Open-Meteo's weather codes (WMO), in plain words */
const WMO=c=>c===0?['sun','Clear']:c===1?['sun','Mostly clear']:c===2?['part','Partly cloudy']:c===3?['cloud','Cloudy']:c===45||c===48?['fog','Foggy']:
  c>=51&&c<=55?['rain','Drizzle']:c===56||c===57?['rain','Freezing drizzle']:c===61?['rain','Light rain']:c===63?['rain','Rain']:c===65?['rain','Heavy rain']:c===66||c===67?['rain','Freezing rain']:
  c>=71&&c<=77?['snow','Snow']:c===80?['rain','Light showers']:c===81?['rain','Showers']:c===82?['rain','Heavy showers']:c===85||c===86?['snow','Snow showers']:c>=95?['storm','Thunderstorms']:['cloud','Cloudy'];

/* ---------- the relay (unchanged from Pocket 1: sealed, signed, one-off ids) ---------- */
async function send(c,v){if(!PAIRED)return false;if(Date.now()<wait){toast('The relay is busy, try again in a minute');return false}
  const n=b64u.e(crypto.getRandomValues(new Uint8Array(9)));if(c==='ping')lastPing=Date.now();
  try{const r=await fetch('https://ntfy.sh/'+T,{method:'POST',body:'c:'+await seal({c,v,t:Date.now(),n})});
    if(r.status===429){wait=Date.now()+6e4;toast('The relay is busy, try again in a minute');return false}
    if(!r.ok){toast('The relay said no ('+r.status+')');return false}return true}
  catch(e){toast('Couldn’t reach the relay');return false}}
let es=null,since=0;
async function handle(m){try{if(m.event!=='message'||!String(m.message).startsWith('s:')||String(m.message).length>8192)return;since=Math.max(since,m.time||0);
  const o=await open_(m.message.slice(2));if(o.t<seen)return;seen=o.t;
  if(o.pk){PK=o.pk;noPk=0;try{localStorage.setItem('pkpk',JSON.stringify(PK))}catch(e){}if(PK.p2&&PK.p2.loc)LSs('p2loc',JSON.stringify(PK.p2.loc));loadWx()}
  else if(lastPing&&Date.now()-lastPing<15e3)noPk++;   /* answered without a day: the iPad is running an older GlanceOS */
  S=o;lastS=Date.now();render()}catch(e){}}
function connect(){try{es&&es.close()}catch(e){}
  es=new EventSource('https://ntfy.sh/'+T+'/sse?since='+(since?since+1:Math.floor(Date.now()/1000)-15));   /* catches an answer that lands while the stream is still opening */
  es.onopen=()=>{if(Date.now()-lastPing>1e4)maybePing(true)};
  es.onerror=()=>{if(es.readyState===2)setTimeout(connect,3000)};
  es.onmessage=ev=>{try{handle(JSON.parse(ev.data))}catch(e){}}}
/* phones drop live connections when they sleep, so while there's no live connection we also ask the relay directly */
async function poll(){if(document.hidden||Date.now()<wait||!PAIRED)return;if(es&&es.readyState===1)return;
  try{const r=await fetch('https://ntfy.sh/'+T+'/json?poll=1&since='+(since?since+1:'2m'));if(r.status===429)wait=Date.now()+6e4;else if(r.ok)for(const l of (await r.text()).split('\n'))if(l.trim())await handle(JSON.parse(l))}catch(e){}
  if(!es||es.readyState===2)connect()}
/* a fresh word from the iPad: on open, on coming back, and every 2 minutes while Pocket is on screen */
function maybePing(force){if(document.hidden||!PAIRED)return;if(force||((!PK||Date.now()-PK.at>12e4)&&Date.now()-lastPing>6e4))send('ping')}

/* ---------- data Pocket fetches itself ---------- */
const RAW='https://raw.githubusercontent.com/Sythe11166/24RealTimeAucklandTransportNew/data/';   /* the data loop's public output */
const DATA=RAW+'data/';
const D={news:null,val:null,wx:null,at:{news:0,val:0,wx:0},err:{}};
async function getJ(u,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||12e3);try{const r=await fetch(u,{signal:c.signal,cache:'no-cache'});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}
const bucket=m=>Math.floor(Date.now()/(m*6e4));
async function loadNews(force){if(!force&&Date.now()-D.at.news<10*6e4)return;try{const j=await getJ(DATA+'newsimg.json?t='+bucket(5));if(j&&(j.rnz||j.tr)){D.news=j;D.at.news=Date.now();delete D.err.news;cacheSet('news',j)}}catch(e){D.err.news=1}render()}
/* the same clean-up the iPad does (15 Dec 2026): lists are lists of real matches, maps and players are objects */
function vClean(j){j=j&&typeof j==='object'?j:{};const O=x=>!!x&&typeof x==='object'&&!Array.isArray(x),N=x=>x==null||x===''||!isFinite(+x)?null:+x;
  ['live','upcoming','results','xl','xu','xr','fu','fr','news'].forEach(k=>{j[k]=Array.isArray(j[k])?j[k].filter(O):[]});
  ['live','upcoming','results','xl','xu','xr','fu','fr'].forEach(k=>{j[k]=j[k].filter(m=>typeof m.a==='string'&&typeof m.b==='string'&&m.a&&m.b).map(m=>({...m,ts:N(m.ts),sa:m.sa==null?'':String(m.sa),sb:m.sb==null?'':String(m.sb),ev:m.ev==null?'':String(m.ev),
    ...(m.mp!=null?{mp:(Array.isArray(m.mp)?m.mp:[]).filter(O).map(x=>({...x,n:String(x.n||''),a:N(x.a),b:N(x.b)}))}:{}),...(m.rd!=null&&!Array.isArray(m.rd)?{rd:[]}:{})}))});
  ['logos','colors','lc','teams'].forEach(k=>{if(!O(j[k]))j[k]={}});return j}
async function loadVal(force){const live=D.val&&(D.val.live||[]).length;if(!force&&Date.now()-D.at.val<(live?2:10)*6e4)return;
  try{const j=await getJ(DATA+'valorant.json?t='+bucket(live?1:5));if(j&&j.updated!==undefined){D.val=vClean(j);D.at.val=Date.now();delete D.err.val;cacheSet('val',j)}}catch(e){D.err.val=1}render()}
function wxLoc(){const p=PK&&PK.p2&&PK.p2.loc;if(Array.isArray(p)&&isFinite(p[0])&&isFinite(p[1]))return p;try{const c=JSON.parse(LSg('p2loc','null'));if(Array.isArray(c))return c}catch(e){}return[-36.85,174.76]}
async function loadWx(force){const L=wxLoc(),lk=L.join(',');if(!force&&D.wx&&D.wx.lk===lk&&Date.now()-D.at.wx<20*6e4)return;
  const u='https://api.open-meteo.com/v1/forecast?latitude='+(+L[0]).toFixed(2)+'&longitude='+(+L[1]).toFixed(2)+'&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,is_day&timezone=Pacific%2FAuckland&timeformat=unixtime&forecast_days=3';
  try{const j=await getJ(u);if(j&&j.hourly&&j.hourly.time){j.lk=lk;D.wx=j;D.at.wx=Date.now();delete D.err.wx;cacheSet('wx',j)}}catch(e){D.err.wx=1}render()}
function loadAll(force){loadNews(force);loadVal(force);loadWx(force)}

/* ---------- Today ---------- */
const greet=()=>{const m=nowM();return m<300?'Good night':m<720?'Good morning':m<1020?'Good afternoon':'Good evening'};
/* the hour rows Open-Meteo gave, as {at(ms), t, fl, p(%), mm, k, lab, d, wind} */
function wxRows(){const h=D.wx&&D.wx.hourly;if(!h)return[];return h.time.map((s,i)=>{const [k,lab]=WMO(h.weather_code[i]);return{at:typeof s==='number'?s*1000:Date.parse(s),   /* unix seconds: no time-zone guessing */
    t:Math.round(h.temperature_2m[i]),fl:Math.round(h.apparent_temperature[i]),p:h.precipitation_probability[i]||0,mm:h.precipitation[i]||0,k,lab,d:h.is_day[i]?1:0,wind:Math.round(h.wind_speed_10m[i]||0)}})}
/* which trip to forecast: a weekday's trip home until an hour after you leave work, then tomorrow's trip in (and home again),
   and on weekends or home days the next few hours */
function tripPlan(){const p2=(PK&&PK.p2)||{},ae=hm(p2.ae)||990,co=hm(p2.co)||390,dow=nz(Date.now()).dow,m=nowM(),hd=PK&&PK.hd&&PK.at&&sameDay(PK.at,Date.now());
  const at=(day,min)=>nzAt(day,min);
  if(dow>0&&dow<6&&!hd&&m<ae+60)return{k:'home',title:'Your way home',when:at(0,ae),from:at(0,Math.floor(ae/60)*60),n:4,sub:'Leaving work at '+fmtM(ae)};
  const tdow=(dow+1)%7;if(tdow>0&&tdow<6&&m>=ae+60)return{k:'work',title:'Tomorrow’s commute',when:at(1,co),from:at(1,Math.floor(co/60)*60),n:4,sub:'Heading out at '+fmtM(co),back:at(1,ae)};
  return{k:'out',title:'If you head out',when:Date.now(),from:Date.now(),n:5,sub:'The next few hours'}}
function advice(rows){const pm=Math.max(...rows.map(r=>r.p)),mm=rows.reduce((a,r)=>a+r.mm,0),w=Math.max(...rows.map(r=>r.wind)),fl=Math.min(...rows.map(r=>r.fl)),st=rows.some(r=>r.k==='storm');
  if(st)return['warn','Thunderstorms around. Take a jacket and stay under cover'];
  if(pm>=60||mm>=1)return['drop','Rain likely ('+pm+'%). Take a jacket'];
  if(pm>=30)return['drop','Might shower ('+pm+'%). A jacket’s worth it'];
  if(w>=40)return['wind','Windy, gusts around '+w+' km/h'];
  if(fl<=8)return['wind','Cold, feels like '+fl+'°. Wrap up'];
  return['sun','Dry the whole way'];}
function wxTone(r){return !r.d?'night':r.k==='sun'||r.k==='part'?'clear':r.k==='rain'||r.k==='snow'?'rain':r.k==='storm'?'storm':r.k==='fog'?'fog':'cloud'}
function tripCard(){const R=wxRows();if(!R.length)return D.err.wx?'<div class="card soft"><p class="muted">The forecast isn’t reachable right now. It’ll try again shortly.</p></div>':'<div class="card skel" style="height:236px"></div>';
  /* only a forecast that covers the hours we're describing: an old cached one, or a gap, says so rather than showing other hours */
  const pl=tripPlan(),i0=R.findIndex(r=>r.at>pl.from-36e5),rows=i0<0?[]:R.slice(i0,i0+pl.n);
  if(!rows.length||rows[0].at-pl.from>36e5||rows.length<Math.min(3,pl.n)){if(Date.now()-(D.wxTry||0)>6e4){D.wxTry=Date.now();loadWx(true)}return '<div class="card soft"><p class="muted">Updating the forecast for '+esc(pl.k==='out'?'the next few hours':pl.title.toLowerCase())+'…</p></div>'}
  const near=t=>rows.reduce((a,r)=>Math.abs(r.at-t)<Math.abs(a.at-t)?r:a,rows[0]),main=pl.k==='out'?rows[0]:near(pl.when),[ai,at]=advice(rows);
  const back=pl.back?R.reduce((a,r)=>Math.abs(r.at-pl.back)<Math.abs(a.at-pl.back)?r:a,R[0]):null;
  return '<article class="trip '+wxTone(main)+'"><div class="tr-top"><div><p class="tr-ey">'+esc(pl.title)+'</p><p class="tr-sub">'+esc(pl.sub)+'</p></div>'+wi(main.k,main.d,'tr-ic')+'</div>'+
    '<div class="tr-mid"><b class="tr-t num">'+main.t+'°</b><div><p class="tr-l">'+esc(main.lab)+'</p><p class="tr-f">Feels like '+main.fl+'° · wind '+main.wind+' km/h</p></div></div>'+
    '<p class="tr-adv">'+I[ai].replace('<svg','<svg class="ai'+(ai==='sun'?' dry':'')+'"')+'<span>'+esc(at)+'</span></p>'+
    '<div class="tr-hrs" style="--n:'+rows.length+'">'+rows.map(r=>'<div'+(r===main?' class="on"':'')+'><em>'+esc(Math.abs(r.at-Date.now())<18e5&&pl.k==='out'?'Now':fmtT(r.at))+'</em>'+wi(r.k,r.d)+'<b class="num">'+r.t+'°</b><small>'+(r.p>=20?r.p+'%':'&nbsp;')+'</small></div>').join('')+'</div>'+
    (back?'<p class="tr-back">'+I.house+'<span>Coming home at '+esc(fmtT(pl.back))+': <b>'+back.t+'°</b>, '+esc(back.lab.toLowerCase())+(back.p>=30?' ('+back.p+'% chance)':'')+'</span></p>':'')+'</article>'}
/* Your routes (15 Dec 2026, the iPad's stop flag): your stop as its blue AT flag with your routes as tiles, then each change as
   one plain sentence and when. No date badges (the time used to spill out of them) */
function routesCard(){const L=PK&&PK.nt;if(!L||!L.length)return'';
  const R=[...new Set(L.map(x=>String(x.r||'').toUpperCase()).filter(Boolean))].slice(0,3),st=PK.bus&&PK.bus.st||'Your stop';
  const when=x=>x.k==='al'?[x.b,x.tm].filter(Boolean).join(' '):[x.b,[x.n,x.m].filter(Boolean).join(' ')].filter(Boolean).join(' ');
  return '<h2 class="sh">Your routes<small>Next 7 days</small></h2><div class="card rtc"><div class="rtfl"><span class="rtbu">'+I.bus+'</span><b>'+esc(st)+'</b><span class="rtts">'+R.map(t=>'<i>'+esc(t)+'</i>').join('')+'</span></div>'+
    L.slice(0,3).map(x=>'<div class="rtr '+(x.k==='al'?'al':'tt')+'"><i></i><div><b>'+esc(x.ti)+'</b><small>'+esc([when(x),x.x].filter(Boolean).join(' · '))+'</small></div></div>').join('')+'</div>'}
function binsCard(){const b=PK&&PK.bins;if(!b||!b.n||!b.n.length||!/tonight|today/i.test(b.w||''))return'';
  return '<div class="banner">'+I.bin+'<div><b>Bins out '+esc(b.w)+'</b><small>'+esc(b.n.join(', '))+'</small></div></div>'}
function storyRow(x,big){const im=imgFor(x);return '<button type="button" class="story'+(big?' big':'')+'" data-story="'+esc(x.id)+'">'+
  (big&&im?'<span class="sim" style="background-image:url(&quot;'+esc(im)+'&quot;)"></span>':'')+'<span class="stx"><small class="src">'+esc(x.src)+' · '+esc(ago(x.ts))+'</small><b>'+esc(x.t)+'</b>'+(big&&x.d?'<span class="sd">'+esc(x.d)+'</span>':'')+'</span>'+
  (!big&&im?'<span class="sth" style="background-image:url(&quot;'+esc(im)+'&quot;)"></span>':'')+'</button>'}
function renderToday(){$('tdDate').textContent=new Date().toLocaleDateString('en-NZ',{weekday:'long',day:'numeric',month:'long',timeZone:'Pacific/Auckland'});$('tdHi').textContent=greet();
  const top=stories('top').slice(0,4);
  let h=tripCard()+binsCard()+routesCard();
  const tc=teamCard(true);if(tc)h+='<h2 class="sh">'+esc(favTeams()[0]||'Your team')+'<button type="button" class="more" data-go="vct">VCT '+I.chev+'</button></h2>'+tc;
  h+='<h2 class="sh">Top stories<button type="button" class="more" data-go="news">All news '+I.chev+'</button></h2>'+(top.length?'<div class="list stories">'+top.map(x=>storyRow(x)).join('')+'</div>':D.err.news?'<div class="card soft"><p class="muted">News isn’t reachable right now.</p></div>':'<div class="card skel" style="height:280px"></div>');
  h+='<p class="foot">'+esc(footLine())+'</p>';set('today',h)}
function footLine(){const a=[];if(PAIRED)a.push(S?'iPad '+(Date.now()-lastS<3*6e4?'connected':ago(lastS)):'Looking for your iPad');if(D.at.news)a.push('news '+ago(D.at.news));if(D.at.wx)a.push('forecast '+ago(D.at.wx));return a.join(' · ')}

/* ---------- News ---------- */
const SECS=[['top','Top'],['nz','NZ'],['politics','Politics'],['world','World'],['transport','Transport']];
const RNZC={national:'nz',ldr:'nz',political:'politics',world:'world'};
function imgFor(x){const m=D.news&&D.news.img&&D.news.img[x.l];return safeUrl(m&&m.u||'')}
/* every story as {id, t, d, l, src, ts, sec}; business stories stay off Pocket (not asked for) */
function allStories(){const N=D.news;if(!N)return[];const out=[],seen=new Set();
  (N.rnz||[]).forEach(x=>{const sec=RNZC[x.c];if(!sec||!x.t||seen.has(x.t))return;seen.add(x.t);out.push({id:'r'+out.length,t:x.t,d:x.d||'',l:safeUrl(x.l),src:'RNZ',ts:x.p||0,sec})});
  (N.wd||[]).forEach(x=>{if(!x.t||seen.has(x.t))return;seen.add(x.t);out.push({id:'w'+out.length,t:x.t,d:x.d||'',l:safeUrl(x.l),src:x.s||'NZ Herald',ts:x.p||0,sec:'world'})});   // RNZ's World feed is thin: the Herald's world stories fill it
  (N.tr||[]).forEach(x=>{if(!x.t||seen.has(x.t))return;seen.add(x.t);out.push({id:'t'+out.length,t:x.t,d:x.d||'',l:safeUrl(x.l),src:x.src||'Transport',ts:x.ts||0,sec:'transport'})});
  return out.sort((a,b)=>b.ts-a.ts)}
/* Top: newest first, but each section's two newest always make it in, so one busy section can't crowd out the others */
function stories(sec){const A=allStories();if(sec!=='top')return A.filter(x=>x.sec===sec);
  const keep=new Set(),n={};A.forEach(x=>{if((n[x.sec]=(n[x.sec]||0)+1)<=2)keep.add(x)});
  A.forEach(x=>{if(keep.size<24)keep.add(x)});return A.filter(x=>keep.has(x))}
let NSEC=LSg('p2sec','top');if(!SECS.some(s=>s[0]===NSEC))NSEC='top';
function renderNews(){$('nwUp').textContent=D.at.news?'Updated '+ago(D.at.news):D.err.news?'Offline':'Loading';
  set('nwChips',SECS.map(([k,n])=>'<button type="button" role="tab" aria-selected="'+(k===NSEC)+'" class="chip'+(k===NSEC?' on':'')+'" data-sec="'+k+'">'+n+'</button>').join(''));
  const L=stories(NSEC);
  if(!L.length){set('news',D.news?'<div class="empty">'+I.link+'<b>Nothing here yet</b><p>New stories arrive every half hour or so.</p></div>':D.err.news?'<div class="empty"><b>News isn’t reachable</b><p>Check your connection. Pocket will try again.</p></div>':'<div class="card skel" style="height:300px"></div><div class="card skel" style="height:220px"></div>');return}
  const lead=L.find(x=>imgFor(x))||L[0],rest=L.filter(x=>x!==lead);
  set('news',storyRow(lead,true)+'<div class="list stories">'+rest.map(x=>storyRow(x)).join('')+'</div><p class="foot">From RNZ, Greater Auckland, 1News, Stuff and the NZ Herald</p>')}
function openStory(id){const x=allStories().find(s=>s.id===id);if(!x)return;const im=imgFor(x),secName=(SECS.find(s=>s[0]===x.sec)||[])[1]||'';
  $('shc').innerHTML=(im?'<div class="shim" style="background-image:url(&quot;'+esc(im)+'&quot;)"></div>':'<div class="shim none"></div>')+
    '<div class="shb"><p class="shm"><span class="pill">'+esc(x.src)+'</span>'+esc(secName)+' · '+esc(x.ts?dayWord(x.ts)+', '+fmtT(x.ts):'')+'</p><h1>'+esc(x.t)+'</h1>'+
    (x.d?'<p class="shd">'+esc(x.d)+'</p>':'')+(x.l?'<a class="btn" href="'+esc(x.l)+'" target="_blank" rel="noopener noreferrer">Read the full story on '+esc(x.src)+' '+I.out+'</a>':'')+
    '<p class="shn">Pocket shows the summary. The full story opens in Safari.</p></div>';
  openSheet()}

/* ---------- VCT ---------- */
function favTeams(){const f=PK&&PK.p2&&PK.p2.fav&&PK.p2.fav.length?PK.p2.fav:(LSg('p2fav','Sentinels')||'Sentinels').split(',');return f.map(x=>String(x).trim()).filter(Boolean).slice(0,6)}
const isFav=n=>favTeams().some(f=>f.toLowerCase()===String(n||'').toLowerCase());
function tLogo(n){const V=D.val||{},c=V.lc&&V.lc[n];const u=c&&c.f&&/^data\/logos\/[\w.-]+$/.test(c.f)?RAW+c.f:safeUrl(V.logos&&V.logos[n]||'');const col=(V.colors&&V.colors[n])||'#2c2c2e';
  return '<span class="tl" style="--tc:'+(/^#[0-9a-f]{3,8}$/i.test(col)?col:'#2c2c2e')+'">'+(u?'<img src="'+esc(u)+'" alt="" decoding="async" loading="lazy" data-n="'+esc(ini(n))+'">':'<span>'+esc(ini(n))+'</span>')+'</span>'}
const evName=m=>String(m.ev||'').replace(/^VCT\s*20\d\d:\s*/i,'').replace(/\s*20\d\d\b/,'').trim();
const stage=m=>String(m.ph||'').replace(/^(Main Event|Playoffs|Final)\s*[–-]\s*/i,'').trim();
const num=v=>/^\d+$/.test(String(v))?+v:null;
function score(m){const a=num(m.sa),b=num(m.sb);return a==null||b==null?null:[a,b]}
/* a match row, like a scoreboard line: time or status, both teams with logos, scores on the right (winner bright) */
function matchRow(m,kind){const sc=score(m),done=kind==='res',lv=kind==='live',wa=sc&&done&&sc[0]>sc[1],wb=sc&&done&&sc[1]>sc[0];
  const fd=m.et||m.ts,left=lv?'<span class="lv">LIVE</span>':done?'<span class="fin">Final</span>'+(fd&&!sameDay(fd,Date.now())?'<small class="fday">'+esc(shortDay(fd))+'</small>':''):m.ts&&m.ts<=Date.now()?'<span class="tm">Soon</span>':'<span class="tm">'+esc(m.ts?fmtT(m.ts):'TBD')+'</span>';
  return '<div class="mrow'+(isFav(m.a)||isFav(m.b)?' fav':'')+'"><div class="mst">'+left+'</div><div class="mtm">'+
    '<p class="'+(wb?'lose':'')+'">'+tLogo(m.a)+'<span class="nm">'+esc(m.a)+'</span>'+(sc&&(done||lv)?'<b class="num">'+sc[0]+'</b>':'')+'</p>'+
    '<p class="'+(wa?'lose':'')+'">'+tLogo(m.b)+'<span class="nm">'+esc(m.b)+'</span>'+(sc&&(done||lv)?'<b class="num">'+sc[1]+'</b>':'')+'</p>'+
    '<small>'+esc([evName(m),stage(m),m.bo?'Bo'+m.bo:''].filter(Boolean).join(' · '))+'</small></div></div>'}
/* your team first: live now, else the next match, else the last result; from every event, not only VCT */
function teamMatch(){const V=D.val;if(!V)return null;const F=m=>m&&(isFav(m.a)||isFav(m.b));
  const lv=[...(V.live||[]),...(V.xl||[])].find(F);if(lv)return{k:'live',m:lv};
  const done=new Set([...(V.results||[]),...(V.xr||[]),...(V.fr||[])].map(m=>m.id));
  const nx=[...(V.upcoming||[]),...(V.xu||[]),...(V.fu||[])].filter(m=>F(m)&&m.ts&&!done.has(m.id)&&m.ts>Date.now()-36e5).sort((a,b)=>a.ts-b.ts)[0];
  const fin=m=>m.et||m.ts||0,ls=[...(V.results||[]),...(V.xr||[]),...(V.fr||[])].filter(m=>F(m)&&fin(m)&&score(m)).sort((a,b)=>fin(b)-fin(a))[0];
  return nx?{k:'next',m:nx,last:ls}:ls?{k:'last',m:ls}:null}
function teamCard(compact){const tm=teamMatch();if(!tm){if(!D.val)return compact?'':'<div class="card skel" style="height:190px"></div>';return compact?'':'<div class="team none"><p>No '+esc(favTeams()[0]||'team')+' matches on the schedule.</p></div>'}
  const m=tm.m,me=isFav(m.a)?'a':'b',op=me==='a'?m.b:m.a,sc=score(m),my=sc?(me==='a'?sc[0]:sc[1]):null,th=sc?(me==='a'?sc[1]:sc[0]):null;
  const col=(D.val.colors&&D.val.colors[me==='a'?m.a:m.b])||'#ce0037',c=/^#[0-9a-f]{3,8}$/i.test(col)?col:'#ce0037';
  const fin=m.et||m.ts,head=tm.k==='live'?'<span class="lv">LIVE</span>':tm.k==='next'?'<span class="nx">'+(m.ts<=Date.now()?'Starting soon':esc(dayWord(m.ts))+' · '+esc(fmtT(m.ts)))+'</span>':
    '<span class="'+(my>th?'won':'lost')+'">'+(my>th?'Won':my<th?'Lost':'Played')+'</span><span class="nx">'+esc(dayWord(fin))+'</span>';
  const mid=tm.k==='next'?'<b class="vs">vs</b>':sc?'<b class="num sc">'+my+'<i>–</i>'+th+'</b>':'<b class="vs">vs</b>';
  return '<button type="button" class="team" data-go="vct" style="--tc:'+c+'"><div class="tmh">'+head+'<small>'+esc([evName(m),stage(m)].filter(Boolean).join(' · '))+'</small></div>'+
    '<div class="tmb"><div class="tms">'+tLogo(me==='a'?m.a:m.b)+'<span>'+esc(me==='a'?m.a:m.b)+'</span></div>'+mid+'<div class="tms">'+tLogo(op)+'<span>'+esc(op)+'</span></div></div>'+
    (tm.k==='next'&&tm.last&&!compact?(()=>{const l=tm.last,s=score(l),mm=isFav(l.a)?'a':'b';if(!s)return'';const a=mm==='a'?s[0]:s[1],b=mm==='a'?s[1]:s[0];return '<p class="tml">Last time: '+(a>b?'won':'lost')+' '+a+'–'+b+' vs '+esc(mm==='a'?l.b:l.a)+'</p>'})():'')+'</button>'}
function renderVct(){const V=D.val;$('vcUp').textContent=D.at.val?'Updated '+ago(D.at.val):D.err.val?'Offline':'Loading';
  if(!V){set('vct',D.err.val?'<div class="empty"><b>Valorant data isn’t reachable</b><p>Check your connection. Pocket will try again.</p></div>':'<div class="card skel" style="height:190px"></div><div class="card skel" style="height:260px"></div>');return}
  let h=teamCard(false);
  const live=(V.live||[]);if(live.length)h+='<h2 class="sh">Live now</h2><div class="list">'+live.map(m=>matchRow(m,'live')).join('')+'</div>';
  const up=(V.upcoming||[]).filter(m=>m.ts>Date.now()-36e5).sort((a,b)=>a.ts-b.ts).slice(0,12);
  if(up.length){h+='<h2 class="sh">Upcoming</h2>';let day='';up.forEach(m=>{const d=dayWord(m.ts);if(d!==day){if(day)h+='</div>';h+='<p class="dh">'+esc(d)+'</p><div class="list">';day=d}h+=matchRow(m,'up')});h+='</div>'}
  else h+='<h2 class="sh">Upcoming</h2><div class="card soft"><p class="muted">No VCT matches scheduled yet. The 2027 season starts with Kickoff in January.</p></div>';
  const res=(V.results||[]).slice().sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,6);if(res.length)h+='<h2 class="sh">Results</h2><div class="list">'+res.map(m=>matchRow(m,'res')).join('')+'</div>';
  const nw=(V.news||[]).filter(x=>x&&typeof x.t==='string'&&x.t).slice(0,6);
  if(nw.length||V.patch)h+='<h2 class="sh">Valorant news'+(V.patch&&V.patch.p?'<small class="pill">Patch '+esc(V.patch.p)+'</small>':'')+'</h2><div class="list">'+nw.map(x=>{const u=safeUrl(x.url);return '<a class="row link" '+(u?'href="'+esc(u)+'" target="_blank" rel="noopener noreferrer"':'')+'><div class="rx"><b>'+esc(x.t)+'</b><small>VLR.gg'+(isFinite(+x.ts)&&+x.ts>0?' · '+esc(ago(+x.ts)):'')+'</small></div>'+I.chev+'</a>'}).join('')+'</div>';
  h+='<p class="foot">From VLR.gg through the GlanceOS data loop</p>';set('vct',h)}

/* ---------- Home: the rain and the iPad ---------- */
const NAMES={outside:['Outside','Through the window'],muffled:['Muffled','Soft and low'],roof:['Tin roof','Patter overhead'],steady:['Steady','Even and full']},VOLS=[['0','Very quiet'],['1','Quiet'],['2','Soft'],['3','Medium']];
function renderHome(){if(!PAIRED){$('hmUp').textContent='Not paired';set('home','<div class="pair"><img src="icons/glance-180.png" alt=""><h2>Pair with your iPad</h2><p>News, VCT and the forecast work already. Pair to add your routes, bins and home time, and to control the rain and the iPad from here.</p><ol><li>On the iPad, open Settings › Night screen.</li><li>Turn on GlanceOS Pocket and scan the code with this phone’s camera.</li><li>In Safari, tap Share › Add to Home Screen.</li></ol></div>');return}
  const fresh=lastS&&Date.now()-lastS<3*6e4;$('hmUp').textContent=fresh?'Connected to your iPad':S?'iPad '+ago(lastS):'Connecting to your iPad';
  if(!S){set('home','<div class="card soft"><p class="muted">'+(Date.now()-boot>9000?'No answer yet. Check GlanceOS is open on the iPad with Pocket turned on.':'Asking your iPad…')+'</p></div>');return}
  const on=!!S.p,nm=NAMES[S.ty]||['Rain',''],lf=S.end?Math.round((S.end-Date.now())/6e4):null;
  const sub=S.lock&&!on?'Tap the iPad once so it can play sound':S.end?(on?(lf>0?'Stops at '+fmtT(S.end)+(lf<120?' · '+lf+' min left':''):'Stopping'):'Will stop at '+fmtT(S.end)):on?'Playing until you stop it':'Plays through your iPad’s speaker';
  let h='<article class="rain'+(on?' on':'')+'"><div class="rn-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="rn-tx"><p class="rn-ey">'+(on?'Playing on your iPad':'Rain sound')+'</p><h2>'+esc(nm[0])+' rain</h2><p class="rn-sub">'+esc(sub)+'</p></div>'+
    '<div class="rn-ctl"><button type="button" class="rbtn glass" data-act="restart" aria-label="Start the rain again">'+I.again+'</button><button type="button" class="pp" data-act="rain" aria-label="'+(on?'Pause rain':'Play rain')+'">'+(on?I.pause:I.play)+'</button><button type="button" class="rbtn glass" data-end="t" aria-label="Stop the rain at a time">'+I.timer+'</button></div></article>';
  h+='<h2 class="sh">Sound</h2><div class="tiles">'+Object.entries(NAMES).map(([k,[n,d]])=>'<button type="button" class="tile'+(S.ty===k?' on':'')+'" data-type="'+k+'"><b>'+n+'</b><small>'+d+'</small></button>').join('')+'</div>';
  h+='<h2 class="sh">Volume</h2><div class="seg" role="radiogroup" aria-label="Volume">'+VOLS.map(([v,n])=>'<button type="button" role="radio" aria-checked="'+(S.v===v)+'" class="'+(S.v===v?'on':'')+'" data-vol="'+v+'">'+n+'</button>').join('')+'</div>';
  const ends=[['30','30 min'],['60','1 hour'],['120','2 hours']];
  h+='<h2 class="sh">Stop after</h2><div class="seg" role="radiogroup" aria-label="Stop after">'+ends.map(([v,n])=>'<button type="button" role="radio" aria-checked="false" data-end="'+v+'">'+n+'</button>').join('')+'<button type="button" data-end="t" class="'+(S.end?'on':'')+'">'+(S.end?esc(fmtT(S.end)):'At a time')+'</button></div>';
  h+='<p class="note">At night the iPad keeps the rain under its night volume, so nobody gets woken.</p>';
  h+='<h2 class="sh">Your iPad</h2><div class="list">'+
    '<button type="button" class="row sw" data-sw="night" aria-pressed="'+!!S.night+'"><span class="ri ind">'+I.moon+'</span><div class="rx"><b>Night screen</b><small>Dim clock, sound kept low</small></div><span class="tog'+(S.night?' on':'')+'"><i></i></span></button>'+
    '<button type="button" class="row sw" data-sw="home" aria-pressed="'+!!S.hd+'"><span class="ri org">'+I.house+'</span><div class="rx"><b>I’m home today</b><small>No commute or away screen today</small></div><span class="tog'+(S.hd?' on':'')+'"><i></i></span></button>'+
    '<button type="button" class="row" data-act="refresh"><span class="ri blu">'+I.refresh+'</span><div class="rx"><b>Refresh the iPad</b><small>'+(S.up?'Its data updated '+esc(ago(S.up)):'Reloads its data now')+'</small></div>'+I.chev+'</button></div>';
  const p2=(PK&&PK.p2)||{};
  h+='<h2 class="sh">Pocket</h2><div class="list"><div class="row"><div class="rx"><b>Your team</b></div><span class="val">'+esc(favTeams().join(', '))+'</span></div>'+
    '<div class="row"><div class="rx"><b>Leaving work</b></div><span class="val">'+esc(p2.ae?fmtM(hm(p2.ae)):'Not set')+'</span></div>'+
    '<div class="row"><div class="rx"><b>Heading out</b></div><span class="val">'+esc(p2.co?fmtM(hm(p2.co)):'Not set')+'</span></div></div>'+
    '<p class="note">These come from the iPad’s Settings, so both stay in step. Everything between the iPad and this phone is sealed with a key only they hold; the relay only ever sees locked messages.</p>';
  set('home',h)}

/* ---------- drawing: only what changed ---------- */
const HC={};function set(id,h){if(HC[id]===h)return;HC[id]=h;const e=$(id);if(e)e.innerHTML=h}
let CUR=LSg('p2tab','today');if(!['today','news','vct','home'].includes(CUR))CUR='today';
function render(){if(CUR==='today')renderToday();else if(CUR==='news')renderNews();else if(CUR==='vct')renderVct();else renderHome()}
const SY={};
function tab(p){if(!$('p-'+p))return;SY[CUR]=scrollY;CUR=p;LSs('p2tab',p);
  document.querySelectorAll('#tabs button').forEach(b=>{const on=b.dataset.p===p;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')});
  document.querySelectorAll('.pg').forEach(s=>s.classList.toggle('on',s.id==='p-'+p));$('navT').textContent=$('p-'+p).dataset.t;
  render();window.scrollTo(0,SY[p]||0);onScroll(true);$('tabs').classList.remove('min');
  if(p==='home'||p==='today')maybePing();if(p==='vct')loadVal();if(p==='news')loadNews()}

/* ---------- the sheet ---------- */
let sheetY=0;
function openSheet(){const s=$('sheet');s.classList.add('on');s.setAttribute('aria-hidden','false');$('sh').scrollTop=0;document.body.classList.add('locked');setTimeout(()=>$('shX').focus({preventScroll:true}),320)}
function closeSheet(){const s=$('sheet');s.classList.remove('on');s.setAttribute('aria-hidden','true');document.body.classList.remove('locked');$('sh').style.transform=''}
$('scrim').onclick=closeSheet;$('shX').onclick=closeSheet;addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
/* drag the sheet down to close it, like iOS */
{const sh=$('sh');let y0=null,dy=0;
  sh.addEventListener('touchstart',e=>{if(sh.scrollTop>0&&!e.target.closest('.grab'))return;y0=e.touches[0].clientY;dy=0},{passive:true});
  sh.addEventListener('touchmove',e=>{if(y0==null)return;dy=Math.max(0,e.touches[0].clientY-y0);if(dy>0){sh.style.transition='none';sh.style.transform='translateY('+dy+'px)'}},{passive:true});
  sh.addEventListener('touchend',()=>{if(y0==null)return;sh.style.transition='';if(dy>110)closeSheet();else sh.style.transform='';y0=null})}

/* ---------- taps ---------- */
document.addEventListener('click',async e=>{const t=e.target;
  const tb=t.closest('#tabs button');if(tb){tab(tb.dataset.p);return}
  const go=t.closest('[data-go]');if(go){tab(go.dataset.go);return}
  const st=t.closest('[data-story]');if(st){openStory(st.dataset.story);return}
  const sc=t.closest('[data-sec]');if(sc){NSEC=sc.dataset.sec;LSs('p2sec',NSEC);delete HC.news;renderNews();window.scrollTo(0,0);return}
  const a=t.closest('[data-act]');if(a){const act=a.dataset.act;
    if(act==='rain'){const on=!!(S&&S.p);if(S){S.p=!on;delete HC.home;renderHome()}if(await send(on?'pause':'play'))toast(on?'Rain paused':'Rain on')}
    else if(act==='restart'){if(await send('restart'))toast('Rain started again')}
    else if(act==='refresh'){if(await send('refresh'))toast('Refreshing the iPad');setTimeout(()=>send('ping'),2500)}return}
  const ty=t.closest('[data-type]');if(ty&&S){S.ty=ty.dataset.type;delete HC.home;renderHome();send('type',S.ty);return}
  const vo=t.closest('[data-vol]');if(vo&&S){S.v=vo.dataset.vol;delete HC.home;renderHome();send('vol',S.v);return}
  const en=t.closest('[data-end]');if(en&&S){if(en.dataset.end==='t'){const i=$('endT');try{i.showPicker?i.showPicker():i.click()}catch(x){i.click()}return}
    S.end=Date.now()+ +en.dataset.end*6e4;delete HC.home;renderHome();if(await send('end',en.dataset.end))toast('The rain stops at '+fmtT(S.end));return}
  const sw=t.closest('[data-sw]');if(sw&&S){const k=sw.dataset.sw==='night'?'night':'hd',on=!!S[k];S[k]=!on;delete HC.home;renderHome();
    if(sw.dataset.sw==='night'){if(await send('night',on?'off':'on'))toast(on?'Night screen off':'Night screen on')}
    else{if(await send('home',on?'off':'on'))toast(on?'Commute back on for today':'Home today: no commute');setTimeout(()=>send('ping'),1500)}return}});
$('endT').onchange=async()=>{const v=$('endT').value;if(!v||!S)return;const m=hm(v);let e=nzAt(0,m);if(e<Date.now())e=nzAt(1,m);S.end=e;delete HC.home;renderHome();if(await send('end',v))toast('The rain stops at '+fmtT(S.end))};
/* a team logo that fails to load becomes its initials */
document.addEventListener('error',e=>{const i=e.target;if(i.tagName==='IMG'&&i.dataset.n){const s=document.createElement('span');s.textContent=i.dataset.n;i.replaceWith(s)}},true);

/* ---------- scrolling: the large title hands over to the compact one; the tab bar shrinks while you read ---------- */
let sy=0,sq=0;
function onScroll(now){const run=()=>{sq=0;const y=scrollY,d=y-sy;document.body.classList.toggle('scrolled',y>44);
  if(y<60||d<-6)$('tabs').classList.remove('min');else if(d>10&&y>160)$('tabs').classList.add('min');if(Math.abs(d)>6)sy=y};if(now===true)run();else if(!sq)sq=requestAnimationFrame(run)}
addEventListener('scroll',onScroll,{passive:true});

/* ---------- start ---------- */
const boot=Date.now();
/* the iPhone's text size (Dynamic Type) sets 1rem; from the larger sizes on, some rows rearrange to stay readable */
const bigText=()=>{const px=parseFloat(getComputedStyle(document.documentElement).fontSize)||17;document.documentElement.toggleAttribute('data-big',px>=21)};bigText();
(()=>{const b=$('boot');if(!b)return;const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;   /* the sunrise: about a second, then out of the way */
  setTimeout(()=>{b.classList.add('out');setTimeout(()=>b.remove(),650)},rm?150:950)})();
/* the last good copies first, so Pocket opens with something to read even with no signal */
{const n=cacheGet('news'),v=cacheGet('val'),w=cacheGet('wx');if(n){D.news=n.v;D.at.news=n.t}if(v){D.val=vClean(v.v);D.at.val=v.t}if(w&&Date.now()-w.t<12*36e5){D.wx=w.v;D.at.wx=w.t}
  try{const c=JSON.parse(localStorage.getItem('pkpk')||'null');if(c&&c.v===2&&Date.now()-c.at<12*36e5)PK=c}catch(e){}}
tab(CUR);loadAll(true);
if(PAIRED){send('ping');connect();setInterval(poll,15000);setTimeout(()=>{if(!S){poll();render()}},9000);setTimeout(()=>{if(!S&&Date.now()>=wait)send('ping')},20000)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;bigText();if(PAIRED&&(!es||es.readyState===2))connect();maybePing(Date.now()-lastS>6e4);loadAll();render()});
setInterval(()=>{if(document.hidden)return;loadAll();maybePing();render()},60000);   /* times and "ago" move on; only changed parts redraw */
