/* The bus board: Auckland's frequent isthmus buses as lights on a train-map style board. network.js holds the streets, lights and timetable estimate */
{
const D=BUS_BOARD;
const $=i=>document.getElementById(i),NS='http://www.w3.org/2000/svg',svg=$('board'),hyp=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let t=450,speed=30,playing=!calm,only=new Set(),live=null,sel=null,zoom=innerWidth<760?3.6:1,buses=[];
const el=(n,a,p=svg)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e};
/* services: real road length, then the streets each runs along in order, then its route's lights in order */
const GR=D.G,VB=[-13,-2,68,42];
for(const r of D.V){r.id=r.g;r.g=GR[r.g][0];let s=0;r.S=r.s.map(([e,o,p])=>{let c=0;const C=p.map((q,i)=>i?c+=hyp(q,p[i-1]):0),g={e,o,s,n:c,p,C};s+=c;return g});r.len=s;
  r.leds=r.S.flatMap(g=>D.L.flatMap((l,i)=>l[2]===r.id&&l[3]===g.e?[[i,g.s+(g.o>0?l[4]:1-l[4])*g.n,g.o]]:[])).sort((a,b)=>a[1]-b[1])}
/* s = metres from the outer end; one row of lights serves both ways */
const ledAt=(r,s)=>r.leds.reduce((a,b)=>Math.abs(b[1]-s)<Math.abs(a[1]-s)?b:a);
/* drawing: one line and one row of lights per route, side by side where they share a street */
svg.setAttribute('viewBox',VB.join(' '));
for(const[a,b]of[[-12,-1],[54,-1],[-12,39],[54,39]])el('circle',{cx:a,cy:b,r:.36,fill:'var(--bg)',stroke:'#e0b65a','stroke-width':.28});
const T=(x,y,s,a='start',z=.86,p=svg)=>{const e=el('text',{x,y,'font-size':z,'text-anchor':a},p);e.textContent=s;return e};
T(-10.6,1.2,'Auckland isthmus',undefined,1.7);T(-10.6,2.7,'Frequent buses',undefined,1.15);
const LG=el('g',{}),names=el('g',{}),O=el('g',{}),TG=el('g',{});
const RT=GR.map(([,c],i)=>{const g=el('g',{class:'rt',style:'--c:'+c},LG);for(const k of['gap','ln'])for(const[j,d]of D.P)if(j===i)el('path',{d,class:k},g);for(const[j,x,y]of D.T)if(j===i)el('circle',{cx:x,cy:y,r:.2,class:'end'},g);D.L.forEach(l=>{if(l[2]===i)el('circle',{class:'off',cx:l[0],cy:l[1],r:.075},g)});return g});
const TAG=D.B.map(([i,s,x,y,w,h])=>{const g=el('g',{class:'tag'},TG);el('rect',{x:x-w/2,y:y-h/2,width:w,height:h,rx:h*.3,fill:GR[i][1]},g);T(x,y+.26,s,'middle',.72,g);return[i,g]});
for(const[s,x,y,a]of D.N)T(x,y,s,a,.8,names);
/* timetable */
/* timetable */
function progress(q,m){const x=m-q[0];if(x<0||x>q[1])return null;if(!q[2])return x/q[1];for(let i=1;i<q[2].length;i++)if(x<=q[2][i][0]){const a=q[2][i-1],b=q[2][i];return a[1]+(x-a[0])/(b[0]-a[0]||1)*(b[1]-a[1])}return 1}
function sched(m){const o=[];for(const r of D.V)r.t.forEach((T,way)=>{for(const q of T){if(q[0]>m)break;const f=progress(q,m);if(f!=null)o.push({r,way,s:(way?1-f:f)*r.len,end:q[0]+q[1]})}});return o}
const fmt=m=>{m=Math.floor(m)%1440;const h=Math.floor(m/60);return[(h%12||12)+':'+String(m%60).padStart(2,'0'),h<12?'am':'pm']};
const nowMin=()=>{const p=new Intl.DateTimeFormat('en-NZ',{timeZone:'Pacific/Auckland',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),g=k=>+p.find(x=>x.type===k).value,m=g('hour')*60+g('minute')+g('second')/60;return m<180?m+1440:m};
const lit=new Map();
/* a lit light: white with its route's colour round it, a white ring for two or more buses, arrows when its route is picked out */
function lamp([x,y,i,,,hx,hy],q){const c=GR[i][1],big=only.size>0,R=big?.34:.19,g=el('g',{class:'bus'},O);
  if(q[0]>1)el('circle',{cx:x,cy:y,r:R+.09,fill:'#fff'},g);
  if(big)for(const[bit,k]of[[1,1],[2,-1]])if(q[1]&bit){const a=hx*k,b=hy*k,m=R+(q[0]>1?.09:0),P=(f,s)=>`${(x+a*f-b*s).toFixed(2)} ${(y+b*f+a*s).toFixed(2)}`;el('path',{class:'arr',d:`M${P(m+.42,0)}L${P(m-.02,.3)}L${P(m-.02,-.3)}Z`,fill:'#fff'},g)}
  el('circle',{cx:x,cy:y,r:R,fill:c},g);el('circle',{cx:x,cy:y,r:R*.58,fill:'#fff'},g);return g}
function draw(){
  buses=live?live.buses:sched(t);const cnt={},now=new Map();
  for(const b of buses){cnt[b.r.g]=(cnt[b.r.g]||0)+1;if(only.size&&!only.has(b.r.g)){b.led=-1;continue}const[i,,o]=ledAt(b.r,b.s);b.led=i;const q=now.get(i)||[0,0];q[0]++;q[1]|=(o>0)===!b.way?1:2;now.set(i,q)}
  const key=q=>(q[0]>1?'2':'1')+(only.size?q[1]:'');
  for(const[i,o]of lit)if(!now.has(i)||key(now.get(i))!==o.k){o.g.remove();lit.delete(i)}
  for(const[i,q]of now)if(!lit.has(i))lit.set(i,{g:lamp(D.L[i],q),k:key(q)})
  for(const[g]of GR)$('n-'+g).textContent=cnt[g]||0;
  $('n-all').textContent=buses.length;
  const[a,z]=fmt(live?nowMin():t);$('clock').innerHTML=a+'<small>'+z+'</small>';
  if(!live){if(document.activeElement!==$('time')||playing)$('time').value=t;const q=Math.floor((t-300)/15);bars.forEach((e,i)=>e.classList.toggle('on',i===q))}
  if(sel!=null)tell()}
let said='';
function where(b){const g=b.r.S.find(g=>b.s<=g.s+g.n)||b.r.S.at(-1);let i=1;while(i<g.p.length-1&&g.C[i]<b.s-g.s)i++;const p=g.p[i];return D.N.reduce((m,n)=>Math.hypot(n[4]-p[0],n[5]-p[1])<Math.hypot(m[4]-p[0],m[5]-p[1])?n:m)[0]}
const TO={VIA:'the city',CIV:'the city',BRI:'Britomart',KRD:'K Rd',GRB:'Blockhouse Bay',NMS:'Newmarket',MEO:'Pt Chevalier'};
function tell(){const L=buses.filter(b=>b.led===sel);const s=L.length?L.slice(0,4).map(b=>{const to=b.r.to[b.way],n=b.r.c==='INN'?(b.way?'anticlockwise':'clockwise'):'to '+(b.r.c==='70'&&!b.way?'Britomart':b.r.c==='70'?'Panmure and Botany':TO[to]||(D.N.find(n=>n[6]===to)||[to])[0]);return`<b>${b.r.g===b.r.c.replace(/\D+$/,'')?b.r.c:b.r.g}</b> near ${where(b)}, ${n}`+(b.occ?`, ${b.occ}`:'')}).join('<br>'):'No bus at that light right now.';if(s!==said)$('say').innerHTML=said=s}
svg.addEventListener('click',e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());let b=-1,m=1;D.L.forEach((l,i)=>{const q=Math.hypot(l[0]-p.x,l[1]-p.y)-(lit.has(i)?.35:only.size&&!only.has(GR[l[2]][0])?9:0);if(q<m){m=q;b=i}});if(b>=0){sel=b;tell()}});
/* route buttons */
$('routes').innerHTML='<button id="all" class="wide" aria-pressed="true">All routes <span id="n-all"></span></button>'+GR.map(([g,c])=>`<button data-g="${g}" class="${g.length>3?'wide':''}" style="--c:${c}" aria-pressed="false">${g}<span id="n-${g}"></span></button>`).join('');
function pick(){document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',only.has(b.dataset.g)));$('all').setAttribute('aria-pressed',!only.size);
  svg.classList.toggle('some',only.size>0);RT.forEach((g,i)=>{const on=only.has(GR[i][0]);g.classList.toggle('on',on);if(on)LG.append(g)});TAG.forEach(([i,g])=>g.classList.toggle('on',only.has(GR[i][0])));
  for(const[,o]of lit)o.g.remove();lit.clear();sel=null;draw()}
$('routes').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='all')only.clear();else only.has(b.dataset.g)?only.delete(b.dataset.g):only.add(b.dataset.g);pick()};
/* day chart and controls */
const cn=[];for(let m=300;m<1470;m+=15)cn.push(sched(m+7).length);const top=Math.max(...cn);$('hist').innerHTML=cn.map(v=>`<i style="height:${Math.max(3,v/top*100)}%"></i>`).join('');const bars=[...$('hist').children];
function ui(){document.body.classList.toggle('lv',!!live);$('play').textContent=playing?'Pause':'Play';document.querySelectorAll('[data-s]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===speed));$('mode').textContent=live?live.msg:'20 services, estimated from the weekday timetable';for(const i of['play','time','now'])$(i).disabled=!!live}
$('play').onclick=()=>{playing=!playing;ui()};$('time').oninput=e=>{t=+e.target.value;draw()};
document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{speed=+b.dataset.s;playing=true;ui()});
$('now').onclick=()=>{t=Math.max(300,Math.min(1470,nowMin()));speed=1;playing=true;ui();draw()};
function size(z,cx,cy){const p=$('pan'),x=cx??(p.scrollLeft+p.clientWidth/2)/p.scrollWidth,y=cy??(p.scrollTop+p.clientHeight/2)/p.scrollHeight;zoom=Math.max(1,Math.min(6,z));svg.style.width=zoom*100+'%';p.style.maxHeight=zoom>1?Math.max(p.clientWidth*VB[3]/VB[2],Math.min(innerHeight*.62,560))+'px':'none';p.scrollLeft=x*p.scrollWidth-p.clientWidth/2;p.scrollTop=y*p.scrollHeight-p.clientHeight/2;$('zo').disabled=zoom<=1;$('zi').disabled=zoom>=6}
$('zi').onclick=()=>size(zoom*1.5);$('zo').onclick=()=>size(zoom/1.5<1.2?1:zoom/1.5);
let last=performance.now(),acc=0;
(function loop(n){const dt=Math.min(1000,n-last);last=n;acc+=dt;if(playing&&!live){t+=dt/60000*speed;if(t>1470)t=300}if(acc>200){acc=0;if(playing||live)draw()}requestAnimationFrame(loop)})(last);
/* live buses from Auckland Transport. The key is typed here once and stays in this browser's storage */
const KEY='busboard-at',KX=111320*Math.cos(36.885*Math.PI/180),GAP=30,DARK=120000,prev=new Map();let timer,lastOk=0,wait=GAP,busy=false;
const kept=()=>{try{return localStorage.getItem(KEY)||''}catch{return''}};let key=kept();
const OCC=['empty','plenty of seats','a few seats','standing room','very full','full','not taking passengers'],OCN=['EMPTY','MANY_SEATS_AVAILABLE','FEW_SEATS_AVAILABLE','STANDING_ROOM_ONLY','CRUSHED_STANDING_ROOM_ONLY','FULL','NOT_ACCEPTING_PASSENGERS'];
const BY=new Map(D.V.map(r=>[r.c,r]));for(const[a,b]of[['27T','27H'],['67','67A'],['CITYLINK','CTY'],['INNERLINK','INN'],['OUTERLINK','OUT'],['TAMAKILINK','TMK']])if(!BY.has(a))BY.set(a,BY.get(b));
/* the nearest point on the bus's own route, and which way it is heading; more than 200 m away = not on this board */
function fix(r,p,h){let best=null;for(const g of r.S)for(let i=1;i<g.p.length;i++){const a=g.p[i-1],c=g.p[i],l=g.C[i]-g.C[i-1];if(!l)continue;const f=Math.max(0,Math.min(1,((p[0]-a[0])*(c[0]-a[0])+(p[1]-a[1])*(c[1]-a[1]))/l/l)),d=hyp(p,[a[0]+f*(c[0]-a[0]),a[1]+f*(c[1]-a[1])]);if(d>=200)continue;const dot=(h[0]*(c[0]-a[0])+h[1]*(c[1]-a[1]))/l/Math.hypot(...h),cost=d+(1-Math.abs(dot))*60;if(!best||cost<best.cost)best={cost,s:g.s+g.C[i-1]+f*l,way:dot>=0?0:1}}return best}
function read(E){const now=Date.now()/1000,out=[],seen=new Set();let unsure=0;
  for(const e of E){const v=e&&e.vehicle,tr=v&&v.trip,r=tr&&BY.get(String(tr.route_id||'').split('-')[0].toUpperCase());if(!r||!v.position||now-Number(v.timestamp)>300)continue;
    const lat=Number(v.position.latitude),lon=Number(v.position.longitude);if(!Number.isFinite(lat)||!Number.isFinite(lon))continue;
    const p=[(lon-174.77)*KX,(lat+36.885)*111320],id=String((v.vehicle&&v.vehicle.id)||tr.trip_id);seen.add(id);
    let o=prev.get(id);if(!o||o.trip!==tr.trip_id){o={trip:tr.trip_id,p,h:null};prev.set(id,o)}
    if(hyp(p,o.p)>35){o.h=[p[0]-o.p[0],p[1]-o.p[1]];o.p=p}
    const br=Number(v.position.bearing),h=o.h||(br?[Math.sin(br*Math.PI/180),Math.cos(br*Math.PI/180)]:null);if(!h){unsure++;continue}
    const b=fix(r,p,h);if(b){const x=v.occupancy_status;out.push({r,s:b.s,way:b.way,occ:OCC[typeof x==='number'?x:OCN.indexOf(x)]||''})}}
  for(const id of prev.keys())if(!seen.has(id))prev.delete(id);
  return{out,unsure}}
const tidy=()=>{const m=nowMin(),[a,z]=fmt(m);return a+z};
function say(x){$('lst').textContent=x}
async function poll(){
  if(!live||busy)return;busy=true;const me=live;
  try{const r=await fetch('https://api.at.govt.nz/realtime/legacy/vehiclelocations',{headers:{'Ocp-Apim-Subscription-Key':key},signal:AbortSignal.timeout(20000)});
    if(live!==me)return;
    if(r.status===401||r.status===403){try{localStorage.removeItem(KEY)}catch{}key='';stop();say('Auckland Transport did not accept that key. Check it and paste it again.');return}
    if(r.status===429)wait=Math.min(300,wait*2);if(!r.ok)throw 0;
    const j=await r.json();if(live!==me)return;const E=(j.response&&j.response.entity)||j.entity;if(!Array.isArray(E))throw 0;
    const q=read(E);live.buses=q.out;lastOk=Date.now();wait=GAP;live.msg='Live from Auckland Transport';
    say(q.out.length?`Live, updated ${tidy()}.`+(q.unsure?` ${q.unsure} more will appear once they move.`:''):`Connected at ${tidy()}, but no buses on these routes are reporting right now.`)}
  catch{if(live===me){const old=Date.now()-lastOk>DARK;if(old)live.buses=[];live.msg=old?'No live data, so the lights are off':'Live from Auckland Transport';say(old?"Can't reach Auckland Transport, so the lights are off. Still trying.":"The last update didn't arrive, so this is the one before. Trying again.")}}
  finally{busy=false;if(live&&live!==me)poll();else if(live){ui();draw();clearTimeout(timer);if(!document.hidden)timer=setTimeout(poll,wait*1000)}}}
document.addEventListener('visibilitychange',()=>{if(live&&!document.hidden){if(Date.now()-lastOk>DARK)live.buses=[];clearTimeout(timer);draw();poll()}});
function stop(){live=null;clearTimeout(timer);$('lx').hidden=true;$('lf').hidden=false;$('atkey').hidden=!!key;say(key?'Showing the timetable estimate.':'To see real buses, paste your Auckland Transport key. It stays in this browser.');ui();draw()}
function go(){lastOk=Date.now();wait=GAP;live={buses:[],msg:'Connecting to live buses'};$('lx').hidden=false;$('lf').hidden=true;$('atkey').value='';sel=null;clearTimeout(timer);say('Connecting to Auckland Transport.');ui();draw();poll()}
$('lf').onsubmit=e=>{e.preventDefault();const k=$('atkey').value.trim();if(k){key=k;try{localStorage.setItem(KEY,k)}catch{}}if(key)go();else say('Paste your key first.')};$('lx').onclick=stop;
ui();pick();key?go():stop();size(zoom,.5,.33);requestAnimationFrame(()=>size(zoom,.5,.33));
}
