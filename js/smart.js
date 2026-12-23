/* ---------- Smart features (owner picked 2, 3 and 4, 23 Dec 2026): Tomorrow sorted · the clash spotter · the washing timer ----------
   Everything is worked out here, on the iPad, from what the page already knows. No new network calls except one more timetable read a
   night (tomorrow's arrivals at the stop you get off at, in now.js), no AI, and nothing about your calendar is kept in storage.
   The rules they share:
   1. ONLY WHEN IT CHANGES WHAT YOU DO. A clash joins two facts ("rain" + "you're going out"); one fact alone stays on its own card.
      Tomorrow appears when something about tomorrow is different, never just because it is evening.
   2. SAID ONCE. What the big card already says (the leave time, the morning's rain, bins) is left out here; when Tomorrow lists the
      bins, the bin card steps aside.
   3. YOUR ROUTINE ISN'T NEWS. An event at the same time on other days (work, gym) doesn't count as early or as a clash. The iPad
      remembers only a scrambled number for each event and the days it was seen (LS evh), never its name or time.
   4. NEVER GUESS. No arrival time for your bus, or an old calendar: no clash. */
const SM={binCut:0};
/* "7am", "7:35am" */
const smT=ms=>hmt(ms/1000).replace(':00',''),smM=m=>fmtM(((m%1440)+1440)%1440).replace(':00','');
/* whole words only, up to n letters: long names never end in "…" */
const smW=(t,n)=>{const W=String(t||'').trim().split(' ');let i=1,l=(W[0]||'').length;while(i<W.length&&l+1+W[i].length<=n)l+=1+W[i++].length;if(i<W.length)while(i>1&&/^(a|an|the|and|or|of|for|at|to|in|on|by|with|from)$/i.test(W[i-1]))i--;return W.slice(0,i).join(' ').replace(/[,:;\-–|·&(]+$/,'').trim()};
/* the start of a day to count its clock times from: noon less 12 hours, the way timetables do, so 7am is right on the days the clocks change too */
const smDay0=ds=>Date.parse(ds+'T12:00:00'+aklOff(new Date(ds+'T00:00:00Z')))-432e5;
const smOnline=l=>/zoom|teams|google meet|meet\.|webex|online|https?:/i.test(l||'');

/* ---------- your calendar, day by day ---------- */
const evHash=e=>{const s=e.t.toLowerCase()+'|'+hmt(e.s/1000);let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36)};
const evMem=()=>{try{const o=JSON.parse(LS.g('evh','{}'));return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return{}}};
/* today's events are noted once a day (days are numbers since 1970); three weeks and 80 events at most */
function evNote(){const c=GB.cal;if(!c)return;const M=evMem(),td=F5.format(new Date()),n=Math.round(Date.parse(td)/864e5);let ch=0;
  c.ev.forEach(e=>{if(e.ad||calDay(e.s)!==td)return;const h=evHash(e),L=Array.isArray(M[h])?M[h]:[];if(!L.includes(n)){M[h]=L.concat(n).slice(-5);ch=1}});if(!ch)return;
  const K=Object.keys(M).filter(k=>n-Math.max(...M[k])<=21).sort((a,b)=>Math.max(...M[b])-Math.max(...M[a])).slice(0,80),o={};K.forEach(k=>o[k]=M[k]);LS.s('evh',JSON.stringify(o))}
function evUsual(e){const c=GB.cal,d=calDay(e.s),h=evHash(e);if(c&&c.ev.some(x=>!x.ad&&calDay(x.s)!==d&&evHash(x)===h))return true;
  const n=Math.round(Date.parse(d)/864e5),L=evMem()[h];return Array.isArray(L)&&L.filter(x=>x!==n&&n-x<=21).length>=2}
const evOn=ds=>GB.cal&&gbFresh()?GB.cal.ev.filter(e=>!e.ad&&calDay(e.s)===ds&&e.e>Date.now()).sort((a,b)=>a.s-b.s):[];

/* ---------- facts to join ---------- */
const smRain=ms=>{const w=IS.W,d=F5.format(new Date(ms)),h=+prt(F2,new Date(ms)).hour%24,x=w&&(w.hx||[]).find(x=>x.d===d&&x.hr===h);return x&&x.p>=50?x:null};
const smWet=()=>!!(IS.W&&/rain|storm|snow/.test(IS.W.kind));
const smMatches=ds=>{if(!favs().length)return[];const S=new Set();return[...VAL.up,...VAL.fu].filter(m=>(isFav(m.a)||isFav(m.b))&&m.ts>Date.now()&&F5.format(new Date(m.ts))===ds&&!S.has(m.id)&&S.add(m.id)).sort((a,b)=>a.ts-b.ts)};
const smWho=m=>isFav(m.a)?m.a:m.b;

/* ---------- the clash spotter ----------
   {k, at: when it bites, t: what to do or know, s: why, a and b: the two facts (icons)} soonest first */
function smClash(ds){const E=evOn(ds),out=[],now=Date.now(),long=e=>e.e-e.s>=4*36e5;
  if(!smWet()||ds!==F5.format(new Date())){const e=E.find(e=>e.s>now&&e.loc&&!smOnline(e.loc)&&smRain(e.s));
    if(e)out.push({k:'rain',at:e.s,t:'Take a jacket',s:'Rain at '+smT(e.s)+' for '+smW(e.t,48),a:'rain',b:'cal',c:e.c})}
  for(let i=0;i<E.length;i++)for(let j=i+1;j<E.length;j++){const a=E[i],b=E[j],m=Math.round((Math.min(a.e,b.e)-b.s)/6e4);
    if(m<5||long(a)||long(b)||a.t.toLowerCase()===b.t.toLowerCase()||(evUsual(a)&&evUsual(b))||b.s<now)continue;
    out.push({k:'two',at:b.s,t:'Two things at '+smT(b.s),s:smW(a.t,22)+' and '+smW(b.t,22),a:'cal',b:'cal',c:a.c,c2:b.c})}
  const m=smMatches(ds)[0],e=m&&E.find(e=>!long(e)&&((e.s<=m.ts&&m.ts<e.e)||(m.ts<=e.s&&e.s<m.ts+9e4*60)));
  if(m&&e)out.push({k:'vg',at:Math.max(m.ts,e.s),t:smW(smWho(m),18)+' play at '+smT(m.ts),s:'During '+smW(e.t,30),a:'cal',b:'vg',c:e.c,tm:smWho(m)});
  return out.sort((a,b)=>a.at-b.at)}
/* today's, for the stack: once the thing is less than 12 hours away */
const clashInfo=()=>{const L=smClash(F5.format(new Date())).filter(x=>x.at-Date.now()<12*36e5).slice(0,3);return L.length?{L,soon:L[0].at-Date.now()<=36e5}:null};

/* in the morning: what will be different when you get off, or on the way home (dry now, wet then: the jacket is decided at the door) */
function smBusTile(b,of){if(!b)return null;const jk=(lab,s)=>wbTile('t-wx t-jk',wbHd('<small>'+lab+'</small>','<span class="wbwi">'+ic('rain',1)+'</span>')+'<b class="wbbh">Rain</b><p class="wbts">'+s+'</p>','--g1:'+SKYD.rain[0]+';--g2:'+SKYD.rain[1]);
  if(of){const e=evOn(F5.format(new Date())).find(e=>e.s>Date.now()&&e.s<of.at*1000&&!evUsual(e)&&e.e-e.s<4*36e5);
    if(e)return wbTile('t-cl',wbHd('<small class="wf">'+esc(smW(e.t,22))+'</small>','')+'<b class="wbbh">'+smT(e.s)+'</b><p class="wbts late">You get in '+esc(smT(of.at*1000))+'</p>')}
  if(smWet()||smRain(Date.now()))return null;
  if(of&&smRain(of.at*1000))return jk('Off at '+esc(smT(of.at*1000)),'Take a jacket');
  const h=hm(LS.g('awayEnd','16:30')),t=smDay0(F5.format(new Date()))+h*6e4;if(!homeDay()&&h>nowMin()&&smRain(t))return jk('Home at '+esc(smM(h)),'Take a jacket');
  return null}

/* ---------- tomorrow's bus against tomorrow's calendar ----------
   t = tomorrow's timetable (now.js): b the usual bus, R every bus with when it reaches your stop off. Something that starts before the
   usual bus gets in needs an earlier one; something still on when you would leave needs the first one after it */
function tomPlan(t){if(!t||!t.R)return t;const d0=smDay0(t.d),wm=walkMin();
  for(const e of evOn(t.d)){if(evUsual(e)||e.e-e.s>=4*36e5&&(e.s-d0)/6e4<t.leave)continue;const s=Math.round((e.s-d0)/6e4),z=Math.round((e.e-d0)/6e4);
    if(t.b.ar==null||s>=t.b.ar||z<=t.leave)continue;
    const L=s>=t.leave?t.R.filter(r=>r.m<t.b.m&&r.ar!=null&&r.ar<=s):t.R.filter(r=>r.m-wm>=z).slice(0,1),b=L[L.length-1];
    if(!b)return{...t,ev:e,none:1};const i=t.R.indexOf(b);return{...t,b,n:t.R[i+1]||null,leave:b.m-wm,ev:e,was:t.b}}
  return t}
/* the hour to read tomorrow's timetable from: earlier than usual when something starts early */
const tomFrom=(ds,h0)=>{const e=evOn(ds).find(e=>!evUsual(e));if(!e)return h0;const h=Math.floor((e.s-smDay0(ds))/36e5)-2;return Math.max(4,Math.min(h0,h))};

/* ---------- Tomorrow, sorted ----------
   from 6pm to 2am. Strong facts (an early or clashing event, rain when you leave or come home, a big swing in temperature) bring the
   card out; bins, a route change and your team's match join it, and need two of them to bring it out alone */
function tomInfo(){const m=nowMin();if(!(m>=1080||m<120))return null;const ds=nowTomDate(),dow=dsDow(ds),lt=LS.g('leaveTo',''),work=dow>0&&dow<6&&!isHoliday(ds)&&!(lt&&ds<=lt),w=IS.W,S=[],C=[];
  const t=work&&cfg().at?nowTomorrow():null,said=!!NOW.said;
  if(t&&t.ev&&!said){const e=t.ev,ti=smW(e.t,24),at=smT(e.s);
    S.push(t.none?{k:'bus',b:'Your usual bus is late for it',s:ti+' starts at '+at}:{k:'bus',b:'Leave at '+smM(t.leave),s:t.b.route+' at '+smM(t.b.m)+', '+(t.b.m<t.was.m?'for ':'after ')+ti})}
  const E=evOn(ds).filter(e=>!evUsual(e)),e0=E[0],lim=t?t.leave:600;
  if(e0&&!(t&&t.ev===e0)&&(e0.s-smDay0(ds))/6e4<lim)S.push({k:'cal',c:e0.c,b:'Early start, '+smT(e0.s),s:smW(e0.t,34)});
  smClash(ds).forEach(x=>S.push({k:x.k==='rain'?'rain':x.k==='vg'?'vg':'cal',c:x.c,tm:x.tm,b:x.t,s:x.s}));
  if(work&&!said&&!S.some(x=>x.k==='rain')){const d0=smDay0(ds),lv=t?t.leave:hm(LS.g('cmOn','06:30')),hb=hm(LS.g('awayEnd','16:30')),a=smRain(d0+lv*6e4),b=smRain(d0+hb*6e4);
    if(a)S.push({k:'rain',b:'Rain when you leave',s:a.p+'% at '+hlab(a.hr)+', take a jacket'});else if(b)S.push({k:'rain',b:'Rain on the way home',s:b.p+'% at '+hlab(b.hr)+', take a jacket'})}
  if(w&&w.tm&&m>=1080){const d=w.tm.hi-w.hi;if(Math.abs(d)>=5)S.push({k:'temp',keep:1,b:Math.abs(d)+'° '+(d>0?'warmer':'cooler'),s:'High of '+w.tm.hi+'°, '+w.hi+'° today'})}
  const cg=aklOff(new Date(ds+'T00:00:00Z')),cw=aklOff(new Date(dsAdd(ds,-1)+'T00:00:00Z'));   /* the clocks change overnight */
  if(cg!==cw)S.push({k:'clock',b:'Clocks go '+(cg>cw?'forward':'back')+' tonight',s:cg>cw?'You lose an hour':'You get an extra hour'});
  const bi=pgOn('tmo','bin')&&!NOW.bins&&!SM.binCut&&binInfo(),L=bi&&bi.when==='tonight'?bi.L.filter(x=>x.out):[];
  if(L.length)C.push({k:'bin',lids:L.map(x=>[x.k,x.lid]),keep:1,b:'Bins out tonight',s:L.map((x,i)=>{const n=x.n.split(' ')[0];return i?n.toLowerCase():n}).join(', ')});
  const rt=pgOn('tmo','net')&&typeof netItems==='function'?netItems().find(x=>/^Tomorrow/.test(x.w||'')):null;if(rt&&work)C.push({k:'bus',b:smW(rt.ti,34),s:rt.x?smW(rt.x,40):''});
  const mt=smMatches(ds)[0];if(mt&&!S.some(x=>x.k==='vg'))C.push({k:'vg',tm:smWho(mt),b:smW(smWho(mt),18)+' play',s:smT(mt.ts)+' v '+smW(smWho(mt)===mt.a?mt.b:mt.a,20)});
  if(!S.length&&C.length<2)return null;
  /* the bins always have a place among the first three, because their own card steps aside */
  const A=S.concat(C),q=A.findIndex(x=>x.k==='bin');if(q>2)A.splice(2,0,A.splice(q,1)[0]);
  return{ds,strong:S.length>0,bins:q>=0,L:A.slice(0,5)}}

/* ---------- the washing timer ----------
   LS wsh {st: run | hang | out, s: started, len: minutes, at: when this step began}. Tap Start a load on the washing card (or Settings ›
   Smart stack, any day). It counts down, says where to dry it, and once it is on the line, when to bring it in. A reload keeps it */
const washLen=()=>Math.max(15,Math.min(180,+LS.g('washLen','60')||60));
function wshGet(){try{const o=JSON.parse(LS.g('wsh','')||'null');if(!o||!['run','hang','out'].includes(o.st)||!(o.s>0)||!(o.len>=15&&o.len<=180)||!(o.at>0)||o.s>Date.now()+6e4)return null;return o}catch(e){return null}}
const wshSet=o=>{LS.s('wsh',o?JSON.stringify(o):'');safe('Smart stack',tmRenderTx)};
/* outside from this moment: dry until rain (40% or more) or sunset; under two hours of that isn't worth hanging out */
function dryFrom(ms){const w=IS.W;if(!w||!w.hx)return null;const ds=F5.format(new Date(ms)),d0=smDay0(ds),m=(ms-d0)/6e4,h=Math.floor(m/60),wet=w.hx.find(x=>x.d===ds&&x.hr>=h&&x.p>=40),r=wet?wet.hr*60:1440,z=Math.min(r,SS);
  return{ok:m>=SR-30&&z-m>=120,rain:r<SS?wet.hr:null,now:r<=m,dark:m>=SS-120,z}}
function wshInfo(){const o=wshGet();if(!o)return null;const now=Date.now(),end=o.s+o.len*6e4,m=nowMin();
  if(o.st==='run'&&now>=end)return{...o,st:'hang',at:end,end,dry:dryFrom(now)};
  if(o.st==='hang'&&now-o.at>4*36e5||o.st==='out'&&(now-o.at>14*36e5||calDay(o.at)!==calDay(now)||m>=1320))return null;
  if(o.st==='run')return{...o,end,left:Math.ceil((end-now)/6e4),dry:dryFrom(end)};
  const d=dryFrom(now);return{...o,end,dry:d,due:o.st==='out'&&(m>=SS-30||!!(d&&d.z-m<=60))}}
/* called every 15 seconds: the moment it finishes, once, with three soft notes by day and nothing in quiet hours */
function wshTick(){const o=wshGet();if(!o)return;const k=wshInfo();if(!k){wshSet(null);return}
  if(o.st==='run'&&k.st==='hang'){wshSet({st:'hang',s:o.s,len:o.len,at:k.at});if(Date.now()-k.at<12e4&&LS.g('sndWash','1')==='1'&&!quietNow()){sfx('wash');sfxNote('The washing is done')}}}
every(15e3,()=>{if(!document.hidden)safe('Washing timer',wshTick)});
function wshDo(a){const o=wshGet(),now=Date.now();if(a==='start'){delete STF['wsh'];wshSet({st:'run',s:now,len:washLen(),at:now})}else if(a==='out'&&o)wshSet({...o,st:'out',at:now});else if(a==='end')wshSet(null)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wsh]');if(!b||b.closest('.fi.out'))return;e.preventDefault();wshDo(b.dataset.wsh);if(b.id==='wsgo'){b.textContent='Started';setTimeout(()=>b.textContent='Start a load',3000)}});

/* ---------- drawing ---------- */
const SMG={clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/></svg>',
  key:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="15.5" r="4"/><path d="m11.5 12.5 7.5-7.5M15.5 8.5l2.5 2.5"/></svg>',
  loop:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12a7 7 0 1 1-2.2-5.1M19 4.5v3.4h-3.4"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="14.5" rx="3.2"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/></svg>',
  temp:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M14.6 13.6V5.6a2.6 2.6 0 0 0-5.2 0v8a4.6 4.6 0 1 0 5.2 0z"/><path d="M12 12.5v4.5"/><circle cx="12" cy="17.3" r="1.6" fill="currentColor"/></svg>',
  vg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M7.5 4.5h9v5a4.5 4.5 0 0 1-9 0zM12 14v5M8.5 19.5h7M7.5 6H4.8c0 3 1 4.6 3.2 5M16.5 6h2.7c0 3-1 4.6-3.2 5"/></svg>'};
/* one fact as a disc: the weather keeps its own icon, your team its own logo, a calendar event its own colour */
function smDisc(k,o){o=o||{};if(k==='rain')return '<i class="smd rain">'+ic('rain',1)+'</i>';
  if(k==='vg'&&o.tm&&VAL.logos&&VAL.logos[o.tm]&&VAL.lc&&VAL.lc[o.tm]&&VAL.lc[o.tm].f)return '<i class="smd vg">'+nvLogo(o.tm)+'</i>';
  if(k==='bin'&&o.lids)return '<i class="smb2">'+o.lids.slice(0,3).map(x=>'<svg viewBox="-11 -11 22 22"><circle r="11" fill="'+x[1]+'"/><g transform="scale(.8)">'+BSYM[x[0]]+'</g></svg>').join('')+'</i>';   /* each bin that goes out, by its lid */
  return '<i class="smd '+k+'"'+(k==='cal'&&o.c?' style="--dc:'+o.c+'"':'')+'>'+(k==='bus'?TI.bus:SMG[k]||'')+'</i>'}
/* a clash: the two facts as two discs that overlap, then what to do about it */
function clashPage(k){if(!k)return '';const x=k.L[0];stBg('#ffffff','#ffffff');   /* white, so the two discs carry the colour (owner, 24 Dec 2026) */
  const pair=x=>'<span class="smv" aria-hidden="true">'+smDisc(x.a,{c:x.c,tm:x.tm})+smDisc(x.b,{c:x.c2||x.c,tm:x.tm})+'</span>';
  return '<div class="stc smc"><div class="smh">'+pair(x)+'<div class="smx"><b class="smb wf">'+esc(x.t)+'</b><span class="sms wf wf2">'+esc(x.s)+'</span></div></div>'+
    (k.L.length>1?'<div class="smr">'+k.L.slice(1).map(y=>'<div class="smw">'+pair(y)+'<span><b class="wf">'+esc(y.t)+'</b><small class="wf">'+esc(y.s)+'</small></span></div>').join('')+'</div>':'')+'</div>'}
function tomPage(k){if(!k)return '';stBg('#ffffff','#ffffff');const x=k.L[0],d=DFMT.format(new Date(k.ds+'T12:00:00Z')).replace(',','');
  return '<div class="stc smt'+(k.L.length===1?' one':'')+'"><div class="smh"><div class="smx"><span class="sme"><b>Tomorrow</b><em>'+esc(d)+'</em></span><b class="smb wf">'+esc(x.b)+'</b><span class="sms wf wf2">'+esc(x.s)+'</span></div>'+
    (k.L.length===1?smDisc(x.k,x):'')+'</div>'+(k.L.length>1?'<div class="smr">'+k.L.slice(1).map(y=>'<div class="smw'+(y.k==='bin'?' bin':'')+'">'+smDisc(y.k,y)+'<span><b class="wf">'+esc(y.b)+'</b>'+(y.s?'<small class="wf'+(y.keep?' keep':'')+'">'+esc(y.s)+'</small>':'')+'</span></div>').join('')+'</div>':'')+'</div>'}
/* the washer's door: the water in the glass is the time left, so it drains as the load finishes */
function wshDoor(p){const y=p?(84-68*p).toFixed(1):'100';return '<svg class="wsd" viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="wsc"><circle cx="50" cy="50" r="35"/></clipPath></defs><circle cx="50" cy="50" r="47" fill="#F1F5FB"/><circle cx="50" cy="50" r="38.5" fill="#B9C6DA"/><circle cx="50" cy="50" r="35" fill="#0A1F4A"/>'+
  '<g clip-path="url(#wsc)"><path d="M0 '+y+'q12.5 -7 25 0t25 0t25 0t25 0V100H0z" fill="#3B82D6"/><path d="M-12 '+(+y+5).toFixed(1)+'q12.5 -6 25 0t25 0t25 0t25 0t25 0V100H-12z" fill="#6AA6E6" opacity=".55"/></g><path d="M27 40a25 25 0 0 1 14-13" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".75"/></svg>'}
/* on the line: a shirt pegged up */
const WSLINE='<svg class="wsd" viewBox="0 0 100 100" aria-hidden="true"><path d="M2 20Q50 32 98 20" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M36 28 18 38a3 3 0 0 0-1.3 3.8l5 12a3 3 0 0 0 3.9 1.6l5.4-2.2V84a4 4 0 0 0 4 4h30a4 4 0 0 0 4-4V53.2l5.4 2.2a3 3 0 0 0 3.9-1.6l5-12A3 3 0 0 0 82 38L64 28a14.5 14.5 0 0 1-28 0z" fill="#F1F5FB"/><rect x="30" y="17" width="6" height="16" rx="2.5" fill="#FFD9A6"/><rect x="64" y="17" width="6" height="16" rx="2.5" fill="#FFD9A6"/></svg>';
function wshPage(k){if(!k)return '';const d=k.dry,due=k.st==='hang'||k.due;stBg('#0D2A5Cf6',k.st==='out'?'#2f6fbaf0':'#1D4F9Af0');
  const until=d?(d.rain!=null?hlab(d.rain):'sunset'):'',btn=(a,t,g)=>'<button type="button" class="wsb'+(g?' gh':'')+'" data-wsh="'+a+'">'+t+'</button>';let e,h,s,b;
  if(k.st==='run'){e='Washing';h='<span data-rk="ws">'+k.left+'</span> <i>min left</i>';s='Done '+smT(k.end)+(d?d.ok?', then dry until '+until:', then dry it inside':'');b=btn('end','Stop',1)}
  else if(k.st==='hang'){const ok=!d||d.ok;e='Washing’s done';h=!d?'Take it out':ok?'Hang it out':'Dry it inside';s=!d?'':ok?'Dry until '+until:d.now?'Rain is about':d.rain!=null?'Rain from '+hlab(d.rain):'It’s dark by '+fmtM(SS);b=(ok?btn('out','It’s out'):'')+btn('end','Done',ok)}
  else{const late=nowMin()>=SS-30;e='On the line';h=k.due?'Bring it in':d&&d.rain!=null?'Dry until '+until:'Drying';s=k.due?(late?'It’s getting dark':d&&d.now?'Rain is about':d&&d.rain!=null?'Rain from '+hlab(d.rain):'Sunset at '+fmtM(SS)):d&&d.rain!=null?'Bring it in before the rain':'Dry until sunset, '+fmtM(SS);b=btn('end','It’s in',!k.due)}
  return '<div class="stc wst'+(due?' due':'')+'"><div class="wsg">'+(k.st==='out'?WSLINE:wshDoor(k.st==='run'?Math.max(.06,Math.min(1,k.left/k.len)):0))+'</div><div class="wsx"><small>'+e+'</small><b class="wsn">'+h+'</b><span class="sms wf wf2">'+esc(s)+'</span></div><div class="wsk">'+b+'</div></div>'}

/* fitting, before the page moves: rows that don't fit go from the end; long lines lose whole words */
function smFit(){const c=document.querySelector('#tmo .fi:not(.out) .stc:is(.smc,.smt,.wst)');if(!c)return;/* .keep: whole or not at all ("Rubbish" without the recycling would be wrong) */
  const fit=e=>{e.hidden=false;const w=e.textContent;wordFit(e);if(e.classList.contains('keep')&&e.textContent!==(e.dataset.full||w))e.hidden=true};c.querySelectorAll('.wf').forEach(fit);
  const n=c.querySelector('.wsn');if(n){n.style.fontSize='';const f=parseFloat(getComputedStyle(n).fontSize);for(let q=.94;q>=.55&&n.scrollWidth>n.clientWidth+1;q-=.06)n.style.fontSize=f*q+'px'}
  const box=c.querySelector('.smr');if(!box)return;const K=[...box.children];K.forEach(x=>x.hidden=false);const cs=getComputedStyle(c),lim=c.getBoundingClientRect().bottom-parseFloat(cs.paddingBottom)+1,top=c.getBoundingClientRect().top+parseFloat(cs.paddingTop)-1;
  let V=K.filter(x=>x.offsetParent);const over=()=>V.some(x=>{const r=x.getBoundingClientRect();return r.bottom>lim||r.top<top});
  while(V.length&&over()){V.pop().hidden=true}K.forEach(x=>{if(!x.hidden)x.querySelectorAll('.wf').forEach(fit)});
  /* the bins row didn't fit: the bin card comes back and says it */
  const cut=K.some(x=>x.classList.contains('bin')&&(x.hidden||!x.offsetParent));if(cut&&!SM.binCut){SM.binCut=1;setTimeout(()=>safe('Smart stack',tmRenderTx),1200)}}
if(window.ResizeObserver&&$('tmo'))new ResizeObserver(()=>{SM.binCut=0;safe('Fit',smFit)}).observe($('tmo'));
/* the smart pages for the stack, and the one worth bringing forward */
function smX(){const X={},J=JSON.stringify;const w=wshInfo();if(w)X.wsh={t:'wsh',s:w.st+'|'+(w.left||'')+'|'+(w.due?1:0)+'|'+J(w.dry)};
  if(pgOn('tmo','clash')){const k=clashInfo();if(k){X.clash={t:'clash',s:J(k.L)};X.clashSoon=k.soon}}
  if(pgOn('tmo','tom')){const k=tomInfo();if(k){X.tom={t:'tom',s:J(k.L)+k.ds};X.tomBins=k.bins}}return X}
function smUrgent(){const w=wshInfo();if(w&&(w.st==='hang'||w.due))return{t:'wsh',k:'wsh|'+w.st+'|'+w.s,hold:6e4};
  const c=pgOn('tmo','clash')&&clashInfo();if(c&&c.soon)return{t:'clash',k:'clash|'+c.L[0].k+'|'+c.L[0].at,hold:3e4};return null}
