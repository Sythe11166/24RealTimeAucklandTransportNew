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
const nowEl=(host,id)=>{let e=$(id);if(!e){e=document.createElement('div');e.id=id;e.className='nfv';$(host).appendChild(e)}return e};
const nowSet=(id,host,h)=>{if(NOW.h[id]===h)return;NOW.h[id]=h;const e=nowEl(host,id);e.innerHTML=h;mv(e,id);requestAnimationFrame(nowFit)};
/* chips sit on one row: any that would wrap are left out, most important first */
function nowFit(){document.querySelectorAll('.jr').forEach(r=>{const C=[...r.children];C.forEach(c=>c.hidden=false);if(!r.offsetParent)return;const lim=r.previousElementSibling.offsetHeight;for(let i=C.length-1;i>0&&r.scrollHeight>lim+1;i--)C[i].hidden=true;C.forEach((c,i)=>{if(i&&c.scrollWidth>c.clientWidth+1)c.hidden=true})});
  document.querySelectorAll('.jn .nfh.txt').forEach(h=>{h.style.fontSize='';if(!h.offsetParent)return;const f=parseFloat(getComputedStyle(h).fontSize);for(let k=.95;k>=.6&&h.scrollWidth>h.clientWidth+1;k-=.05)h.style.fontSize=f*k+'px'});   /* the weather headline shrinks before it would ever be cut */
  document.querySelectorAll('.nchs').forEach(r=>{const C=[...r.children];C.forEach(c=>c.hidden=false);if(!r.offsetParent)return;const t=C.length&&C[0].offsetTop;C.forEach(c=>{if(c.offsetTop>t+2)c.hidden=true})})}
addEventListener('resize',()=>requestAnimationFrame(nowFit));
const chip=(t,c)=>'<span class="nch'+(c?' '+c:'')+'">'+t+'</span>';
function nowWalkWx(){const w=IS.W;if(!w)return '';const hx=(w.hx||[]).slice(0,2),wet=hx.some(x=>x.p>=50)||/rain|storm/.test(w.kind);
  return chip(w.t+'° · '+(wet?'rain about, take an umbrella':'dry for your walk'),wet?'cool':'')}
function nowBusHtml(why){
  const c=nowCatch(),cx=why==='alert'?nowCx():null,dest=b=>b.head?' to '+esc(b.head.replace(/^(to|via)\s+/i,'')):'';
  if(!c.b)return '<div class="nwl">'+(cx?'<span class="nban" data-pop="cx">The '+hmt(cx.at)+' '+esc(cx.route)+' is cancelled</span>':'')+'<small>Next bus</small><b class="nfh">—</b><p class="nfs">None you can catch in the next 2 hours</p></div>';
  const b=c.b,lv=b.mins-c.wm,go=lv<=0,late=b.late!=null&&b.late>=60?Math.round(b.late/60)+' min late':'';
  const al=(IS.alerts||[]).find(a=>!a.ok&&!a.cx),of=offFor(b),sn=esc((stopPos&&stopPos.name)||'Your stop'),hd=b.head?esc(shortHead(b.head)):'';
  /* Journey (owner picked A, 14 Dec 2026): the big number left, the bus right, one line of the trip along the bottom */
  const R=cx?'<span class="nban" data-pop="cx">'+hmt(cx.at)+' '+esc(cx.route)+' cancelled</span><span class="jrs">Take the '+hmt(b.exp)+' '+esc(b.route)+'</span>':
    '<b class="jrt">'+hmt(b.exp)+' · '+esc(b.route)+'</b>'+(hd||late?'<span class="jrs">'+(hd?'to '+hd:'')+(hd&&late?' · ':'')+late+'</span>':'');
  const R2=(c.n?'<span class="jrs">Then '+hmt(c.n.exp)+' · '+esc(c.n.route)+'</span>':'')+nowWalkWx()+(al?chip(esc(String(al.h).slice(0,60)),'warm'):'');
  return '<div class="jn"><div class="jtop"><div class="jl"><small>'+(go?'Leave now':'Leave in')+'</small><b class="nfh'+(lv<=2?' now':'')+'">'+(go?'<span data-pop="go">Go</span>':'<span data-rk="lv">'+lv+'</span><i>min</i>')+'</b></div><div class="jr">'+R+R2+'</div></div>'+
    jLine([[hmt(b.exp-c.wm*60),'Leave home',go],[hmt(b.exp),cx?esc(b.route)+' · '+sn:sn],of?[hmt(of.at),'Off · '+of.n+' stops']:hd?['',hd]:null])+'</div>'}
/* the trip line: [time, label, now?] per stop; two or three stops */
function jLine(S){return '<div class="jline">'+S.filter(Boolean).map(x=>'<span'+(x[2]?' class="on"':'')+'><u></u><b>'+(x[0]||'&nbsp;')+'</b><em>'+x[1]+'</em></span>').join('')+'</div>'}
/* AT's headsigns read "New Lynn To City Centre Via Sandringham Rd": say only where it's going ("City Centre") */
const shortHead=h=>{let x=String(h||'').replace(/\s+via\s+.*$/i,'').trim();const m=/\bto\s+(.+)$/i.exec(x);x=(m?m[1]:x).replace(/^(to|via)\s+/i,'').trim();return x.replace(/\b([A-Z]{3,})\b/g,w=>w[0]+w.slice(1).toLowerCase())};
function nowTomHtml(){const t=NOW.tom,f=m=>{const h=Math.floor(m/60)%24,mm=m%60;return (h%12||12)+':'+String(mm).padStart(2,'0')+(h<12?'am':'pm')};
  const w=IS.W,am=nowMin()<120,tw=w&&(am?{hi:w.hi,lo:w.lo,txt:w.lab,pm:0}:w.tm),wet=tw&&(/^Rain/.test(tw.txt)||tw.pm>=50),bi=binInfo&&binInfo();
  return '<div class="jn"><div class="jtop"><div class="jl"><small>Tomorrow, leave at</small><b class="nfh">'+f(t.leave).replace(/(am|pm)$/,'<i>$1</i>')+'</b></div><div class="jr">'+
    (bi&&bi.when==='tonight'?chip('Bins out tonight','warm'):'')+(tw?chip(wet?esc(tw.txt)+' · jacket':tw.lo+'–'+tw.hi+'°',wet?'cool':''):'')+'</div></div>'+
    jLine([[f(t.leave),'Leave home'],[f(t.b.m),esc(t.b.route)+(t.b.head?' to '+esc(shortHead(t.b.head)):'')],t.n?[f(t.n.m),'Next · '+esc(t.n.route)]:null])+'</div>'}
function nowHomeHtml(){const w=IS.W,r=nowRain(),bi=binInfo&&binInfo(),W=washInfo&&washInfo(),m=nowMin();
  const t=r?r.t:w.t+'°',big=r?r.t.replace(/^(Rain|Storms|Snow) /,'$1 '):t;
  let sub='';if(r&&W&&W.mode!=='wk'&&/ from /.test(r.t)){const hx=(w.hx||[]).find(x=>x.p>=50);sub=hx?'Bring the washing in before '+((hx.hr%12)||12)+(hx.hr<12?'am':'pm'):''}
  if(!sub)sub=r?w.lab+' now · '+w.t+'°, down to '+w.lo+'° tonight':w.lab+' · down to '+w.lo+'° tonight';
  const bins=bi&&bi.when==='tonight'?bi.L.filter(b=>b.out).map(b=>b.n.toLowerCase()).join(' and '):'';
  const tm=w.tm;
  const td=F5.format(new Date()),nh=Math.floor(m/60),H=(w.hx||[]).filter(x=>x.d>td||(x.d===td&&x.hr>=nh)).slice(0,7),ap=h=>h<12?'am':'pm';
  const hrs=H.length<4?'':'<div class="jhr">'+H.map((x,i)=>'<span><i'+(x.p>=50?' class="w"':'')+' style="--p:'+(Math.min(100,x.p)/100).toFixed(2)+'"></i><b>'+x.t+'°</b><em>'+((x.hr%12)||12)+(i&&ap(x.hr)===ap(H[i-1].hr)?'':ap(x.hr))+'</em></span>').join('')+'</div>';
  return '<div class="jn"><div class="jtop"><div class="jl"><small>'+(r&&/ until /.test(r.t)?'Right now':m>=1080||(nowRainHr()>=18)?'Tonight':'Later today')+'</small><b class="nfh txt">'+esc(big)+'</b></div><div class="jr"><div class="nfi">'+ic(r?r.k:w.kind,w.day)+'</div></div></div>'+
    '<div class="nchs">'+(bins?chip('Bins out tonight · '+esc(bins),'warm'):'')+(tm?chip('Tomorrow '+tm.hi+'° · '+esc(LAB[tm.k]||''),''):'')+chip(esc(sub))+'</div>'+hrs+'</div>'}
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
