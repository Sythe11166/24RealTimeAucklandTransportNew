/* ---------- the Now engine (Cycle 2) ----------
   One card leads in the big top-left space, chosen by the time of day and by what is happening.
   The lead swaps places with the weather card, so every other card stays where it was (the least movement).
   Moments: wake (weekday commute window), day, home (weekday 4:30-7pm), eve (7pm on), wind (an hour before the
   night screen, 11pm at the latest, until 2am), wkd (Saturday and Sunday morning: no bus), sun (Sunday from noon: the bus is back).
   Interrupts beat the moment: a cancelled bus on your route (when the bus matters), your favourite team going live.
   Everything is drawn only when it changes. */
const NOW={k:'',lead:'',fv:'',h:{},tom:null,tomAt:0,tm:0};
const hm=x=>{const q=String(x||'').split(':');return +q[0]*60+(+q[1]||0)};
function nowMoment(){
  const dow=nowDow(),m=nowMin(),wk=dow>0&&dow<6,on=LS.g('dimOn','22:00'),w0=Math.min(23*60,on?hm(on)-60:23*60);
  if(wk&&!homeDay()&&inWin(LS.g('cmOn','06:30'),LS.g('cmOff','09:00')))return 'wake';
  if(m>=w0||m<120)return 'wind';
  if(dow===6||(dow===0&&m<720))return 'wkd';
  if(dow===0&&m<1140)return 'sun';
  if(wk&&m>=990&&m<1140)return 'home';
  if(m>=1140)return 'eve';
  return 'day';
}
const nowNoBus=k=>k==='wkd'||(k==='wind'&&[5,6].includes(nowDow())&&nowMin()>=120);   /* Friday and Saturday nights lead into a bus-free morning */
/* the next bus you can still catch, and the one after it */
function nowCatch(){const L=(IS.busAll||[]).filter(Boolean),wm=walkMin(),i=L.findIndex(x=>x.mins-wm>=0);return i<0?{L,wm}:{L,wm,b:L[i],n:L.slice(i+1).find(x=>x.route)}}
/* a bus on your routes cancelled in the next 90 minutes */
const nowCx=()=>(IS.cx||[]).filter(c=>c.at-Date.now()/1000<5400&&c.at>Date.now()/1000-60).sort((a,b)=>a.at-b.at)[0];
/* every card that could lead right now, most important first */
function nowLeads(k){
  const favLive=VAL.liveAll.some(m=>isFav(m.a)||isFav(m.b)),busOn=!nowNoBus(k)&&cfg().at,L=[];
  if(busOn&&(k==='wake'||k==='sun')&&nowCx())L.push(['bus','alert']);
  if(favLive&&!TK.on)L.push(['vg','fav']);
  if(k==='wake'&&busOn)L.push(['bus','leave']);
  if(k==='wind'&&busOn&&nowTomorrow())L.push(['bus','tom']);
  if(k==='eve'&&VAL.liveAll.length&&!TK.on)L.push(['vg','live']);
  if((k==='home'||nowWashAlarm())&&nowHome())L.push(['wx','home']);
  return L.filter((x,i)=>L.findIndex(y=>y[0]===x[0])===i);
}
/* you can tell it: hold a card to pin it as the lead for an hour (hold again to unpin); swipe the lead sideways to put it away for 30 minutes */
const nowPinWhy=l=>l==='bus'?(nowMoment()==='wind'&&nowTomorrow()?'tom':'leave'):l==='wx'?'home':'pin';
function nowLead(k){const t=Date.now();
  if(NOW.pin&&NOW.pin.u>t&&!(NOW.pin.l==='vg'&&TK.on))return [NOW.pin.l,nowPinWhy(NOW.pin.l)];
  return nowLeads(k).find(x=>!(NOW.skip&&NOW.skip.u>t&&NOW.skip.l===x[0]))||['',''];
}
/* ---------- tomorrow's commute (wind-down): tomorrow's timetable, fetched once a night ---------- */
function nowTomorrow(){
  const dow=(nowDow()+(nowMin()<120?0:1))%7;if(dow===0||dow===6)return null;    /* only for a weekday morning */
  const td=nowTomDate(),lt=LS.g('leaveTo','');if(isHoliday(td)||(lt&&td<=lt))return null;   /* not a public holiday or a day of leave */
  if(!NOW.tom&&Date.now()-NOW.tomAt>15*6e4&&stopPos){NOW.tomAt=Date.now();nowTomFetch().catch(e=>{D['tomorrow timetable']=e.message})}
  return NOW.tom&&NOW.tom.d===nowTomDate()?NOW.tom:null}
const nowTomDate=()=>F5.format(new Date(Date.now()+(nowMin()<120?0:864e5)));
async function nowTomFetch(){
  const d=nowTomDate(),st=hm(LS.g('cmOn','06:30')),h0=Math.max(4,Math.floor(st/60)),id=encodeURIComponent(stopPos.id),want=String(cfg().routes||'').toUpperCase().split(/[,\s]+/).filter(Boolean);
  const j=await at('/gtfs/v3/stops/'+id+'/stoptrips?filter[date]='+d+'&filter[start_hour]='+h0+'&filter[hour_range]=4');
  const R=rows(j).map(r=>{const a=r.attributes||r,s=secs(a.departure_time||a.arrival_time);return {route:String(a.route_id||'').split('-')[0].toUpperCase(),m:s==null?null:Math.round(s/60),head:tc(a.trip_headsign||''),pu:+a.pickup_type||0}})
    .filter(r=>r.m!=null&&r.pu!==1&&(!want.length||want.includes(r.route))).sort((a,b)=>a.m-b.m);
  const u=LS.g('busUsual',''),wm=walkMin(),t0=u?hm(u):st+wm,i=R.findIndex(r=>r.m>=t0);
  NOW.tom=i<0?null:{d,b:R[i],n:R[i+1]||null,leave:R[i].m-wm};D['tomorrow timetable']=R.length+' buses';nowSoon();if(DM.on)niteRender()}
/* ---------- weather "home" view: only when there is something to say tonight ---------- */
function nowRain(){const w=IS.W;if(!w)return null;const n=wxNext(w);return /^(Rain|Storms|Snow) (from|until)/.test(n.t)?n:null}
/* washing out (a washing day) and rain due within 3 hours: the weather takes the lead to say bring it in */
const nowRainHr=()=>{const w=IS.W,td=F5.format(new Date()),x=w&&(w.hx||[]).find(x=>x.p>=50);return x?(x.d===td?x.hr:x.hr+24):99};
function nowWashAlarm(){const W=washInfo&&washInfo(),w=IS.W;if(!W||W.mode==='wk'||!w)return false;const m=nowMin();if(m<480||m>=1080)return false;
  const td=F5.format(new Date()),h0=Math.floor(m/60);return (w.hx||[]).some(x=>x.d===td&&x.hr>=h0&&x.hr<=h0+3&&x.p>=50)}
function nowHome(){return !!(nowRain()||(binInfo&&binInfo()))}
/* ---------- drawing ---------- */
const nowEl=(host,id)=>{let e=$(id);if(!e){e=document.createElement('div');e.id=id;e.className='nfv';$(host).appendChild(e);
  if(window.ResizeObserver)new ResizeObserver(()=>requestAnimationFrame(wbFit)).observe(e)}return e};   /* the focus card refits whenever its slot changes size */
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>requestAnimationFrame(nowFit));
const nowSet=(id,host,h)=>{if(NOW.h[id]===h)return;NOW.h[id]=h;const e=nowEl(host,id);e.innerHTML=h;mv(e,id);requestAnimationFrame(nowFit)};
/* chips sit on one row: any that would wrap are left out, most important first */
function nowFit(){wbFit();document.querySelectorAll('.jr').forEach(r=>{const C=[...r.children];C.forEach(c=>c.hidden=false);if(!r.offsetParent)return;const lim=r.previousElementSibling.offsetHeight;for(let i=C.length-1;i>0&&r.scrollHeight>lim+1;i--)C[i].hidden=true;C.forEach((c,i)=>{if(i&&c.scrollWidth>c.clientWidth+1)c.hidden=true})});
  document.querySelectorAll('.jn .nfh.txt').forEach(h=>{h.style.fontSize='';if(!h.offsetParent)return;const f=parseFloat(getComputedStyle(h).fontSize);for(let k=.95;k>=.6&&h.scrollWidth>h.clientWidth+1;k-=.05)h.style.fontSize=f*k+'px'});   /* the weather headline shrinks before it would ever be cut */
  document.querySelectorAll('.nchs').forEach(r=>{const C=[...r.children];C.forEach(c=>c.hidden=false);if(!r.offsetParent)return;const t=C.length&&C[0].offsetTop;C.forEach(c=>{if(c.offsetTop>t+2)c.hidden=true})})}
addEventListener('resize',()=>requestAnimationFrame(nowFit));
/* W-B fit: the big answer shrinks to fit its column; a tile that doesn't fit first loses its optional lines, then the last tile
   goes (4 → 3 → 2), and the grid re-lays out (three tiles: the third runs the full width) */
function wbFit(){document.querySelectorAll('.wb').forEach(w=>{if(!w.offsetParent)return;
  const g=w.querySelector('.wbg'),T=[...g.children],L=w.querySelector('.wbl'),h=w.querySelector('.wbh');
  const hide=(e,on)=>e.toggleAttribute('hidden',on);   /* an attribute, not .hidden: SVG elements (the trip line) have no .hidden */
  T.forEach(t=>{hide(t,false);t.querySelectorAll('.opt').forEach(o=>hide(o,false));t.querySelectorAll('.wf2.one').forEach(o=>o.classList.remove('one'))});L.querySelectorAll('.opt').forEach(o=>hide(o,false));
  if(h){h.style.fontSize='';const f=parseFloat(getComputedStyle(h).fontSize);for(let k=.95;k>=.5&&(h.scrollWidth>h.clientWidth+1||L.scrollHeight>L.clientHeight+1);k-=.05)h.style.fontSize=f*k+'px'}
  if(L.scrollHeight>L.clientHeight+1)L.querySelectorAll('.opt').forEach(o=>hide(o,true));
  const lay=()=>{const V=T.filter(t=>!t.hasAttribute('hidden'));g.dataset.n=V.length;V.forEach((t,i)=>t.classList.toggle('wide',V.length===3&&i===2));return V};
  const over=e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1;
  const bad=t=>over(t)||[...t.querySelectorAll('.wbrow,.wbts,.wbhd,.wbnr,.wbrg,small,em,.wbbn>span,.wbol,.wbor,.wbos>span,.wbsign,.wf')].some(e=>!e.hasAttribute('hidden')&&e.scrollWidth>e.clientWidth+1)||[...t.querySelectorAll('.wbol')].some(e=>e.scrollHeight>e.clientHeight+1);
  let V=lay();
  for(let n=0;n<10;n++){V.forEach(t=>t.querySelectorAll('.wf').forEach(e=>typeof wordFit==='function'&&wordFit(e)));const B=V.filter(bad);if(!B.length)break;
    let did=false;B.forEach(t=>{const O=[...t.querySelectorAll('.opt:not([hidden])')];if(!O.length)return;const r=O.find(o=>{const p=o.parentElement.closest('.wbnr,.wbhd,.wbrow');return p&&p.scrollWidth>p.clientWidth+1});hide(r||O[O.length-1],true);did=true});if(did)continue;   /* one optional part at a time, from the end */
    B.forEach(t=>t.querySelectorAll('.wf2:not(.one)').forEach(o=>{o.classList.add('one');did=true}));if(did)continue;   /* a two-line name goes to one line (whole words drop) before a tile goes */
    if(V.length<=1)break;hide(V[V.length-1],true);V=lay()}})}
const chip=(t,c)=>'<span class="nch'+(c?' '+c:'')+'">'+t+'</span>';
function nowWalkWx(){const w=IS.W;if(!w)return '';const hx=(w.hx||[]).slice(0,2),wet=hx.some(x=>x.p>=50)||/rain|storm/.test(w.kind);
  return chip(w.t+'° · '+(wet?'rain about, take an umbrella':'dry for your walk'),wet?'cool':'')}
/* ---------- Focus cards, W-B (owner picked 21 Dec 2026): a white card with the big answer on the left and up to four small
   tiles on the right, each a small copy of a widget already on the dashboard (the Leave now tile, Your routes' stop line, the
   weather card with its own sky, Day off's paper for the bins, Your routes' red Cancelled label). Tiles come most important first;
   wbFit() hides a tile's optional lines, then drops tiles from the end, so 4, 3 or 2 always fit. ---------- */
const wbTm=t=>esc(t).replace(/(am|pm)$/,'<i>$1</i>');
const wbR=r=>'<span class="wbr">'+esc(r)+'</span>';
const wbTile=(cls,inner,st)=>'<div class="wbt '+cls+'"'+(st?' style="'+st+'"':'')+'>'+inner+'</div>';
const wbHd=(l,r)=>'<div class="wbhd">'+l+(r||'')+'</div>';
/* the Leave now tile's journey band, small: home · walk dots · your stop · the ride in orange · work */
const wbBand=go=>'<div class="wbband opt'+(go?' go':'')+'"><i class="h">'+TI.home+'</i><i class="wd"></i><i class="st"></i><i class="rd"></i><i class="k">'+TI.work+'</i></div>';
function wbBus(b,go,late,lab){const st=b.live?(late?'<em class="wbst late opt">'+esc(late)+'</em>':'<em class="wbst ok opt">On time</em>'):'<em class="wbst opt">Timetable</em>';
  return wbTile('t-bus',wbHd('<small>'+(lab||'Your bus')+'</small>',st)+'<div class="wbrow">'+wbR(b.route)+'<b class="wbv">'+wbTm(hmt(b.exp))+'</b></div>'+wbBand(go))}
/* where you get off (owner, 21 Dec 2026: "mimic" Apple Maps' navigation widget): left = the arrival time and the stop on an
   AT-blue road sign; right = an inset panel with the ride as a vertical track (your stop at the bottom, the puck glowing there,
   the ride ahead filled in blue) and the numbers stacked beside it. Optional parts drop from the end: stops, then the panel. */
function wbOff(name,t,n,ride,board,route){
  const st=t?[ride?['<b>'+ride+'</b>','min']:null,n?['<b>'+n+'</b>','stops']:null].filter(Boolean):route?[['<b class="rt">'+esc(route)+'</b>','bus']]:[];   /* Going to: the time is already the card's big answer, so the panel carries the route */
  const panel=st.length?'<div class="wbor opt"><i class="trk"><i class="fill"></i><i class="puck"></i></i><div class="wbos">'+st.map((x,i)=>'<span'+(i?' class="opt"':'')+'>'+x[0]+'<em>'+x[1]+'</em></span>').join('')+'</div></div>':'';
  return wbTile('t-off','<div class="wbol"><small>'+(t?'Off at':'Going to')+'</small>'+(t?'<b class="wbv">'+wbTm(t)+'</b>':'')+
    '<span class="wbsign"><span class="wf wf2">'+esc(name||'Your stop')+'</span></span></div>'+panel)}
/* the next buses after yours: one row each, with how much later it is */
function wbNext(L,base){return wbTile('t-then','<small>'+(L.length>1?'Next buses':'Then')+'</small><div class="wbnx">'+L.map((x,i)=>'<div class="wbnr'+(i?' opt':'')+'">'+wbR(x.route)+'<b>'+wbTm(x.t)+'</b>'+
  (base!=null&&x.m!=null?'<em class="opt">+'+Math.max(1,x.m-base)+' min</em>':'')+'</div>').join('')+'</div>')}
/* weather tiles = the Apple-style small weather widget: label left, icon right, the temperature, one line, then a mini chart
   (rain chance over the next hours, blue when likely) or the day's low–high range */
function wbWx(lab,k,day,t,sub,o){o=o||{};const g=skyFor(k,day);
  const bars=o.bars&&o.bars.length>=4?'<div class="wbbars opt">'+o.bars.map(p=>'<i'+(p>=50?' class="w"':'')+' style="--p:'+(Math.max(8,Math.min(100,p))/100).toFixed(2)+'"></i>').join('')+'</div>':'';
  const rg=o.rg?'<div class="wbrg opt"><span>'+o.rg[0]+'°</span><i><b style="left:'+o.rg[2]+'%;right:'+o.rg[3]+'%"></b></i><span>'+o.rg[1]+'°</span></div>':'';
  return wbTile('t-wx',wbHd('<small>'+lab+'</small>','<span class="wbwi">'+ic(k,day)+'</span>')+'<b class="wbv">'+t+'°</b>'+(sub?'<p class="wbts">'+esc(sub)+'</p>':'')+bars+rg,'--g1:'+g[0]+';--g2:'+g[1])}
/* bins = Day off's paper, each bin standing in its own little bay with its name (like the AirPods battery widget) */
function wbBins(bi){const L=bi.L.filter(x=>x.out);return wbTile('t-bins','<small>Bins out tonight</small><div class="wbbn">'+L.map(x=>'<span>'+binSvg(x,true)+'<em class="opt">'+esc(x.n)+'</em></span>').join('')+'</div>')}
function wbCx(cx,b){return wbTile('t-cx',wbHd('<span class="wbcx">Cancelled</span>')+'<div class="wbrow">'+wbR(cx.route)+'<b class="wbv wbx">'+wbTm(hmt(cx.at))+'</b></div>'+(b?'<p class="wbts opt">Take the '+esc(b.route)+' instead</p>':''))}
function wbAl(al){return wbTile('t-al',wbHd('<span class="wbdia"><b>!</b></span><small>Disruption</small>')+'<p class="wbat wf wf2">'+esc(String(al.h||'').split(':')[0].slice(0,90))+'</p>')}
const wbHrs=n=>{const w=IS.W,td=F5.format(new Date()),nh=Math.floor(nowMin()/60);return (w&&w.hx||[]).filter(x=>x.d>td||(x.d===td&&x.hr>=nh)).slice(0,n)};
function wbWalk(){const w=IS.W;if(!w)return null;const hx=(w.hx||[]).slice(0,2),wet=hx.some(x=>x.p>=50)||/rain|storm/.test(w.kind),H=wbHrs(6);
  const r=H.find(x=>x.p>=50),hh=x=>((x.hr%12)||12)+(x.hr<12?'am':'pm');
  return wbWx('Outside',wet&&!/rain|storm|snow/.test(w.kind)?'rain':w.kind,w.day,w.t,wet?'Rain about · umbrella':r?'Rain at '+hh(r):'Dry for your walk',{bars:H.map(x=>x.p)})}
/* left column: eyebrow, the big answer, two short lines (the second is optional) */
const wbCard=(eye,hero,sub,T)=>'<div class="wb"><div class="wbl"><small>'+eye+'</small>'+hero+'<p class="wbs">'+(sub[3]?'<span class="wbic">'+sub[3]+'</span>':'')+sub[0]+(sub[1]?'<span class="opt'+(sub[2]?' '+sub[2]:'')+'">'+sub[1]+'</span>':'')+'</p></div>'+
  '<div class="wbg" data-n="'+Math.min(4,T.filter(Boolean).length)+'">'+T.filter(Boolean).slice(0,4).join('')+'</div></div>';
function nowBusHtml(why){
  const c=nowCatch(),cx=why==='alert'?nowCx():null,sn=esc((stopPos&&stopPos.name)||'your stop');
  if(!c.b)return wbCard('Next bus','<b class="wbh">—</b>',['None you can catch','in the next 2 hours'],[cx&&wbCx(cx,null),wbWalk()]);
  const b=c.b,lv=b.mins-c.wm,go=lv<=0,late=b.late!=null&&b.late>=60?Math.round(b.late/60)+' min late':'';
  const al=(IS.alerts||[]).find(a=>!a.ok&&!a.cx),of=offFor(b),hd=b.head?shortHead(b.head):'';
  const hero=go?'<b class="wbh go"><span data-pop="go">Go</span></b>':'<b class="wbh'+(lv<=2?' soon':'')+'"><span data-rk="lv">'+lv+'</span><i>min</i></b>';
  const sub=cx?['Your '+hmt(cx.at)+' '+esc(cx.route),'is cancelled','bad']:go?['Walk to '+sn,c.wm+' min walk','',TI.walk]:['Leave home '+hmt(b.exp-c.wm*60),'Walk to '+sn,'',TI.home];
  const ride=of?Math.round((of.at-b.exp)/60):0,off=of?wbOff(of.name||hd,hmt(of.at),of.n,ride>0&&ride<180?ride:0):hd?wbOff(hd,null,null,0,hmt(b.exp),b.route):null;
  const i=c.L.indexOf(b),NX=c.L.slice(i+1).filter(x=>x.route).slice(0,2).map(x=>({route:x.route,t:hmt(x.exp),m:Math.round(x.exp/60)})),nx=NX.length?wbNext(NX,Math.round(b.exp/60)):null;
  const T=cx?[wbCx(cx,b),wbBus(b,go,late,'Instead'),off,wbWalk(),nx]:[wbBus(b,go,late),al?wbAl(al):off,al?off:null,nx,wbWalk()];
  return wbCard(go?'Leave now':'Leave in',hero,sub,T.filter(Boolean))}
/* the trip line: [time, label, now?] per stop; two or three stops */
function jLine(S){return '<div class="jline">'+S.filter(Boolean).map(x=>'<span'+(x[2]?' class="on"':'')+'><u></u><b>'+(x[0]||'&nbsp;')+'</b><em>'+x[1]+'</em></span>').join('')+'</div>'}
/* AT's headsigns read "New Lynn To City Centre Via Sandringham Rd": say only where it's going ("City Centre") */
const shortHead=h=>{let x=String(h||'').replace(/\s+via\s+.*$/i,'').trim();const m=/\bto\s+(.+)$/i.exec(x);x=(m?m[1]:x).replace(/^(to|via)\s+/i,'').trim();return x.replace(/\b([A-Z]{3,})\b/g,w=>w[0]+w.slice(1).toLowerCase())};
function nowTomHtml(){const t=NOW.tom,f=m=>{const h=Math.floor(m/60)%24,mm=m%60;return (h%12||12)+':'+String(mm).padStart(2,'0')+(h<12?'am':'pm')};
  const w=IS.W,am=nowMin()<120,tw=w&&(am?{hi:w.hi,lo:w.lo,txt:w.lab,pm:0,k:w.kind}:w.tm),wet=tw&&(/^Rain/.test(tw.txt)||tw.pm>=50),bi=binInfo&&binInfo();
  const td=nowTomDate(),dn=new Date(td+'T12:00:00').toLocaleDateString('en-NZ',{weekday:'long'}),sn=esc((stopPos&&stopPos.name)||'your stop');
  const T=[t.b.head?wbOff(shortHead(t.b.head),null,null,0,f(t.b.m),t.b.route):null,t.n?wbNext([{route:t.n.route,t:f(t.n.m),m:t.n.m}],t.b.m):null,
    tw?wbWx('Morning',wet?'rain':(tw.k||'part'),1,tw.lo,wet?(tw.txt&&/^Rain/.test(tw.txt)?tw.txt:'Rain about'):'Dry',{rg:wbRange(tw.lo,tw.hi)}):null,
    bi&&bi.when==='tonight'?wbBins(bi):null];
  return wbCard('Tomorrow, leave at','<b class="wbh tm">'+wbTm(f(t.leave))+'</b>',[dn+' · '+esc(t.b.route)+' at '+f(t.b.m),'from '+sn],T.filter(Boolean))}
/* the low–high bar: placed on a scale wide enough for today and tomorrow, so it says warmer or cooler at a glance */
function wbRange(lo,hi){const w=IS.W,a=Math.min(lo,w&&w.lo!=null?w.lo:lo)-2,z=Math.max(hi,w&&w.hi!=null?w.hi:hi)+2,sp=Math.max(1,z-a);
  return [lo,hi,Math.round((lo-a)/sp*100),Math.round((z-hi)/sp*100)]}
/* the rain ahead: when it starts, its wettest hour and when it's dry again (hours with a 50%+ chance) */
function nowRainRun(){const w=IS.W,td=F5.format(new Date()),nh=Math.floor(nowMin()/60),H=(w&&w.hx||[]).filter(x=>x.d>td||(x.d===td&&x.hr>=nh));
  const s=H.findIndex(x=>x.p>=50);if(s<0)return null;let e=s;while(e<H.length&&H[e].p>=50)e++;const R=H.slice(s,e),pk=R.reduce((a,x)=>x.p>a.p?x:a,R[0]);
  const h=x=>((x.hr%12)||12)+(x.hr<12?'am':'pm');return {start:h(H[s]),peak:h(pk),dry:e<H.length?h(H[e]):null,now:s===0}}
function nowHomeHtml(){const w=IS.W,r=nowRain(),bi=binInfo&&binInfo(),W=washInfo&&washInfo(),m=nowMin(),RR=nowRainRun();
  const binsTo=bi&&bi.when==='tonight';
  const eye=r&&/ until /.test(r.t)?'Right now':m>=1080||(nowRainHr()>=18)?'Tonight':'Later today';
  const hero=r?'<b class="wbh txt">'+esc(r.t).replace(/ (from|until) /,'<br>$1 ')+'</b>':binsTo?'<b class="wbh txt">Bins out<br>tonight</b>':'<b class="wbh"><span data-rk="t">'+w.t+'</span><i>°</i></b>';
  let sub=null;if(r&&W&&W.mode!=='wk'&&/ from /.test(r.t)&&RR)sub=['Bring the washing in','before '+RR.start];
  if(!sub&&RR)sub=RR.dry?['Heaviest about '+RR.peak+',','dry by '+RR.dry]:['Heaviest about '+RR.peak,'rain into tomorrow'];
  if(!sub)sub=[esc(w.lab)+' now','down to '+w.lo+'° tonight'];
  const td=F5.format(new Date()),ov=(w.hx||[]).find(x=>x.d>td&&x.hr===3)||(w.hx||[]).find(x=>x.d>td),tm=w.tm;
  const T=[wbWx('Now',w.kind,w.day,w.t,w.lab,{bars:wbHrs(8).map(x=>x.p)}),binsTo&&r?wbBins(bi):null,
    ov?wbWx('Overnight',ov.k,0,w.lo,ov.p>=50?'Rain about':'Dry'):null,tm?wbWx('Tomorrow',tm.k||'part',1,tm.hi,LAB[tm.k]||'',{rg:wbRange(tm.lo,tm.hi)}):null];
  return wbCard(eye,hero,sub,T.filter(Boolean))}
function nowDraw(lead,why){
  const fv=lead==='bus'?'bus':lead==='wx'&&why==='home'?'wx':'';
  if(fv==='bus')nowSet('bfv','bus',why==='tom'?nowTomHtml():nowBusHtml(why));
  if(fv==='wx'&&IS.W)nowSet('wfv','wx',nowHomeHtml());
  const m=$('app');if((m.dataset.fv||'')!==fv){if(fv)m.dataset.fv=fv;else delete m.dataset.fv}
  const bv=$('bus');if(bv)bv.dataset.why=fv==='bus'?why:'';
  const dk=fv+'|'+(fv==='bus'?why:'')+'|'+(NOW.k==='wind');if(NOW.dk!==dk){NOW.dk=dk;TL.h.tlv=TL.h.trn=null;ilRefresh()}   /* the dock tiles swap with the lead */
  const bi=typeof binInfo==='function'&&binInfo(),bl=!!(bi&&bi.when==='tonight'&&(fv==='wx'||(fv==='bus'&&why==='tom')));if(NOW.bins!==bl){NOW.bins=bl;safe('Stack',tmRenderTx)}   /* bins are said by the lead, so the stack leaves them out */
}
function nowApply(){const m=$('app');if(!m)return;
  if(GOS.flags&&GOS.flags.noNow){if(m.dataset.lead||m.dataset.now){delete m.dataset.lead;delete m.dataset.now;delete m.dataset.fv;m.removeAttribute('data-nobus');areasFix()}return}
  /* landscape is the designed layout; portrait is the simple fallback: same cards, no lead swaps (the bus still hides on weekend mornings) */
  const k=nowMoment(),pt=matchMedia('(orientation:portrait)').matches,[lead,why]=pt?['','']:nowLead(k),nb=nowNoBus(k)&&lead!=='bus';NOW.k=k;NOW.lead=lead;
  const ch=(m.dataset.now||'')!==k||(m.dataset.lead||'')!==lead||m.hasAttribute('data-nobus')!==nb;
  D['now']=k+(lead?' · '+lead+' leads ('+why+')':'');
  const go=()=>{m.dataset.now=k;if(lead)m.dataset.lead=lead;else delete m.dataset.lead;if(nb)m.setAttribute('data-nobus','');else m.removeAttribute('data-nobus');
    nowDraw(lead,why);areasFix();setTimeout(()=>{nowFit();refitAll();if(typeof vgFit==='function')vgFit();ilRefreshAll();svFit&&svFit()},140)};
  if(ch)layoutTx(go);else nowDraw(lead,why);
  safe('Sounds',nowSounds);
}
/* Leave (2 minutes before your walk starts) and Heads-up (a cancelled bus on your route): each once per bus, only if switched on */
function nowSounds(){const k=NOW.k;
  if(LS.g('sndLeave','0')==='1'&&k==='wake'&&!homeDay()){const c=nowCatch();if(c.b){const lv=c.b.mins-c.wm,key=c.b.route+'|'+Math.round(c.b.sched||c.b.exp);
    if(lv>=1&&lv<=2&&NOW.sL!==key){NOW.sL=key;sfx('leave');sfxNote('Time to walk to the stop: the '+hmt(c.b.exp)+' '+c.b.route)}}}
  if(LS.g('sndHead','0')==='1'&&(k==='wake'||k==='sun')){const x=nowCx();if(x){const key=x.route+'|'+Math.round(x.at);
    if(NOW.sH!==key){NOW.sH=key;sfx('head');sfxNote('The '+hmt(x.at)+' '+x.route+' is cancelled')}}}}
/* data changed somewhere: look again shortly (many updates arrive together) */
try{matchMedia('(orientation:portrait)').addEventListener('change',()=>nowSoon())}catch(e){}
function nowSoon(){clearTimeout(NOW.tm);NOW.tm=setTimeout(()=>safe('Now',nowApply),300)}

/* ---------- hold to pin, swipe to put away ---------- */
function nowToast(card,t){let e=card.querySelector('.ntst');if(!e){e=document.createElement('div');e.className='ntst';card.appendChild(e)}
  e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2400)}
(()=>{const K={bus:'bus',wx:'wx',vg:'vg'};let g=null;
  addEventListener('pointerdown',e=>{const c=e.target.closest&&e.target.closest('main>section');if(!c||!K[c.id]||DM.on||matchMedia('(orientation:portrait)').matches)return;
    g={c,l:K[c.id],x:e.clientX,y:e.clientY,held:0,tm:setTimeout(()=>{if(!g)return;g.held=1;
      const on=NOW.pin&&NOW.pin.u>Date.now()&&NOW.pin.l===g.l;NOW.pin=on?null:{l:g.l,u:Date.now()+36e5};if(!on&&NOW.skip&&NOW.skip.l===g.l)NOW.skip=null;
      nowToast(g.c,on?'Unpinned':'Pinned for an hour');safe('Now',nowApply)},600)}},{passive:true});
  addEventListener('pointermove',e=>{if(g&&!g.held&&Math.hypot(e.clientX-g.x,e.clientY-g.y)>12)clearTimeout(g.tm)},{passive:true});
  addEventListener('pointerup',e=>{if(!g)return;clearTimeout(g.tm);const dx=e.clientX-g.x,dy=e.clientY-g.y,m=$('app');
    if(!g.held&&Math.abs(dx)>90&&Math.abs(dy)<60&&m.dataset.lead===g.l&&!(g.l==='vg'&&RT.vg&&RT.vg.items.length>1&&!TK.on)){if(NOW.pin&&NOW.pin.l===g.l)NOW.pin=null;NOW.skip={l:g.l,u:Date.now()+18e5};nowToast(g.c,'Back in 30 minutes');setTimeout(()=>safe('Now',nowApply),500);g.sw=1}
    const h=g.held||g.sw;g=null;if(h){const k=ev=>{ev.stopPropagation();ev.preventDefault()};addEventListener('click',k,{capture:true,once:true});setTimeout(()=>removeEventListener('click',k,{capture:true}),400)}},{passive:true});
  addEventListener('pointercancel',()=>{if(g)clearTimeout(g.tm);g=null},{passive:true});
})();
