/* ---------- Planning ahead (30 Dec 2026, owner picked both from the ideas page): the washing week and the leave planner ----------
   Nothing new is fetched: the forecast is the one the weather card reads (eight days instead of six), and leave is worked out from
   the public holidays the page already knows. Both speak only when there is something to do about it. */

/* ---------- the washing week ----------
   Every day gets the drying score the washing card has always used, but only for hours you could use:
     a day off (weekend, public holiday, leave)   the day itself, 9am to 4pm
     a work day that stays dry                    hung out before work, so the load goes on THE EVENING BEFORE
     a work day with a dry evening                after you're home, if two dry hours are left before sunset
   Shown when the weekend has a wet day in it, or on a day off that turns out wet. Otherwise the weekend card stays as it was. */
const WASHOK=55;
function washSlots(){const W=IS.W;if(!W||!W.dd)return[];const m=nowMin(),hb=hm(LS.g('awayEnd','16:30')),out=[];
  for(let k=0;k<8;k++){const ds=dsNow(k),d=W.dd.find(x=>x.d===ds);if(!d||!d.hr||!d.hr.length)continue;
    const off=dsOff(ds)||(k===0&&homeDay()),all=washScore(d),from=Math.max(off?16*60:hb+15,k===0?m:0),E=(d.ev||[]).filter(x=>x.hr*60+60>from&&x.hr*60<SS),wet=E.find(x=>x.p>=25),z=Math.min(wet?wet.hr*60:SS,SS);
    /* an evening never scores as well as a whole day: two to four hours dries a light load */
    const eve=E.length&&z-from>=120?Math.min(70,washScore({p:Math.max(...E.filter(x=>x.hr*60<z).map(x=>x.p)),hu:E.reduce((a,x)=>a+x.hu,0)/E.length,cc:50,w:d.w})):0;
    const s={ds,k,off,z,s:0,how:'',wet:Math.max(...d.hr.map(x=>x.p))};
    if(off&&(k||m<780)){s.s=all;s.how='day'}
    else if(!off&&k&&Math.max(...d.hr.map(x=>x.p))<25&&all>=WASHOK){s.s=all;s.how='am'}      /* today's own morning has gone */
    if(eve>s.s){s.s=eve;s.how='eve'}
    out.push(s)}
  return out}
const washDay=(k,ds)=>k===0?'today':k===1?'tomorrow':new Date(ds+'T12:00:00Z').toLocaleDateString('en-NZ',{timeZone:'UTC',weekday:'long'});
const washCap=s=>s[0].toUpperCase()+s.slice(1);
/* what to do for one slot: h the answer, hs the same for the short card, b why, bs shorter, now = the load can go on this evening */
function washSay(x,wknd){const D=washDay(x.k,x.ds),d3=x.k<2?D:dsWd(x.ds),far=x.k>4;
  if(x.how==='eve'&&x.k===0){const u=x.z<SS-5?hlab(x.z/60):'sunset';return{h:'Wash tonight',hs:'Wash tonight',b:'Dry until '+u+(wknd?', then a wet weekend':''),bs:'Dry until '+u,now:1}}
  if(x.how==='am'){const y=x.k-1,E=y===0?'tonight':washDay(y,dsNow(y))+' night',e=y===0?'tonight':(y===1?'tomorrow':dsWd(dsNow(y)))+' night';
    return{h:'Wash '+E,hs:'Wash '+e,b:'Hang it out before work. '+(far?'Looks dry so far':'Dry all '+(x.k===1?'tomorrow':D)),bs:'Hang out before work',now:y===0?1:0}}
  if(x.how==='eve')return{h:'Wash '+(x.k===1?'tomorrow night':D+' night'),hs:'Wash '+d3+' night',b:(wknd?'Wet weekend. ':'')+(far?'That evening looks dry so far':'Dry that evening'),bs:'Dry that evening'};
  return{h:'Wash '+D,hs:'Wash '+d3,b:(wknd?'Wet weekend. ':'')+(far?washCap(D)+' looks dry so far':x.k===1?'Dry, and you’re home':'Dry day, and you’re off'),bs:far?'Looks dry so far':'Dry, and a day off'}}
function washWeek(){const S=washSlots();if(S.length<3)return null;const dow=nowDow(),m=nowMin(),hb=hm(LS.g('awayEnd','16:30')),t=S[0].k===0?S[0]:null;if(!t)return null;
  const good=S.filter(x=>x.s>=WASHOK),best=L=>L.reduce((a,x)=>{const v=y=>y.s+(y.off?8:0)-y.k*3;return !a||v(x)>v(a)?x:a},null);
  const card=(x,say)=>{const L=S.filter(y=>y.k>=(say.now&&x&&x.k===0||m<780&&t.off?0:1)).slice(0,7),y={mode:'wk',d7:L.map(q=>({n:dsWd(q.ds),s:q.s,o:q.off?1:0,w:q.wet>=50&&q.s<35?1:0,ds:q.ds})),pick:x?x.ds:'',...say};
    /* a pick on another day is remembered, so the card comes back when it's time to act */
    const pk=x&&!say.now?(x.how==='am'?dsAdd(x.ds,-1):x.ds)+'|'+x.ds:'';if(pk&&LS.g('washPk','')!==pk)LS.s('washPk',pk);return y};
  /* a day off that is no good: which day is */
  if(t.off&&m<960&&t.s<35){const x=best(good.filter(y=>y.k>0));return x?card(x,washSay(x,false)):null}
  /* the evening it was planned for */
  const pk=LS.g('washPk','').split('|');if(pk[0]===t.ds&&!t.off&&m>=hb&&m<1320){const x=S.find(y=>y.ds===pk[1]);if(x&&x.s>=WASHOK&&(x.how==='am'&&x.k===1||x.k===0))return card(x,washSay(x,false))}
  if(!((dow===3&&m>=hb)||dow===4||dow===5))return null;if(m>=1320)return null;
  const sat=S.find(x=>x.k===6-dow),sun=S.find(x=>x.k===7-dow);if(!sat||!sun||sat.s>=35&&sun.s>=35&&Math.max(sat.s,sun.s)>=WASHOK)return null;
  if(Math.max(sat.s,sun.s)>=WASHOK){   /* one of them is fine (only its evening = no whole day off to name, so it goes on to the best slot below): say which to skip, and the days off that aren't wet */
    const skip=sat.s<sun.s?sat:sun,G=S.filter(x=>x.k&&x.off&&x.how==='day'&&x.s>=WASHOK&&x.k<=sun.k+2).sort((a,b)=>b.s-a.s||a.k-b.k).slice(0,2).sort((a,b)=>a.k-b.k),n=x=>washDay(9,x.ds),x=best(G);
    if(x)return card(x,{h:'Skip '+n(skip),hs:'Skip '+n(skip),b:G.length>1?n(G[0])+' or '+n(G[1])+', both days off':n(G[0])+' is drier',bs:n(x)+' is drier'})}
  const x=best(good);if(x)return card(x,washSay(x,true));
  return card(null,{h:'Dry it indoors',hs:'Dry it indoors',b:'No good drying day this week',bs:'No good day this week'})}
function washWkPage(w){stBg('#fffffffa','#f1f3f6fa');
  const bars='<div class="wk7" aria-hidden="true">'+w.d7.map(x=>'<div class="'+(x.ds===w.pick?'on':x.w?'wet':x.o?'off':'')+'"><i style="--h:'+Math.max(9,x.s)+'%"></i><small><span class="w3l">'+x.n+'</span><span class="w1l">'+x.n[0]+'</span></small></div>').join('')+'</div>';
  return '<div class="stc wash7"><div class="w7t"><div class="w7h">'+teeSvg+'<span>Washing</span>'+(w.now?WSGO:'<em>Next 7 days</em>')+'</div><b class="w7a wl">'+esc(w.h)+'</b><b class="w7a ws">'+esc(w.hs)+'</b><span class="w7b wl">'+esc(w.b)+'</span><span class="w7b ws">'+esc(w.bs)+'</span></div>'+bars+'</div>'}

/* ---------- the leave planner ----------
   Tries every run of days off that has a public holiday in it and costs one to five days of leave, and keeps the ones that give at
   least twice what they cost. Offered three to ten weeks ahead, while there is still time to ask. */
const LV={t:0,k:'',at:0,ask:0,c:null,ck:''};
const lvList=k=>{try{const L=JSON.parse(LS.g(k,'[]'));return Array.isArray(L)?L:[]}catch(e){return[]}};
function lvPlans(today){const no=new Set(lvList('lvNo')),key=today+LS.g('lvB','')+LS.g('lvNo','')+LS.g('leaveTo','');if(LV.ck===key)return LV.c;const out=[];
  for(let i=7;i<=77;i++){const a=dsAdd(today,i);if(!dsOff(a)||dsOff(dsAdd(a,-1)))continue;const L=[],H=[];let e=a;
    for(let n=1;n<=16;n++,e=dsAdd(e,1)){if(!dsOff(e)){L.push(e);if(L.length>5)break;continue}
      if(isHoliday(e))H.push(e);if(!L.length||!H.length||dsOff(dsAdd(e,1)))continue;
      const f=dsDiff(today,L[0]);if(n>=4&&n/L.length>=2&&f>=21&&f<=70&&!H.some(h=>no.has(h)||lvBooked().some(b=>h>=dsAdd(b.a,-4)&&h<=dsAdd(b.b,4))))out.push({a,b:e,n,L:L.slice(),H:H.slice(),v:n/L.length})}}
  out.sort((x,y)=>y.v-x.v||y.n-x.n||(x.a<y.a?-1:1));LV.ck=key;return LV.c=out}
const lvDay=ds=>(+ds.slice(8))+' '+new Date(ds+'T12:00:00Z').toLocaleDateString('en-NZ',{timeZone:'UTC',month:'long'});
const lvSpan=L=>{const a=L[0],b=L[L.length-1];return a===b?lvDay(a):a.slice(5,7)===b.slice(5,7)?(+a.slice(8))+'–'+lvDay(b):(+a.slice(8))+' '+dsMon(a)+' – '+(+b.slice(8))+' '+dsMon(b)};
function lvInfo(){if(LV.done&&Date.now()-LV.at<2e4)return{p:LV.done,st:LV.t};LV.done=null;const today=F5.format(new Date()),m=nowMin(),off=dsOff(today)||homeDay();
  if(m<540||m>=1320||(!off&&m<1080))return null;   /* a day off, or a work evening: when you'd plan it */
  const p=lvPlans(today)[0];return p?{p,st:''}:null}
function lvPage(k){if(!k)return '';stBg('#fffffffa','#f1f3f6fa');const p=k.p,n=p.L.length,ask=LV.ask>Date.now(),B=(a,t,g)=>'<button type="button" class="lva'+(g?' gh':'')+'" data-lv="'+a+'">'+t+'</button>';
  const cells=[];for(let e=p.a;e<=p.b;e=dsAdd(e,1))cells.push('<i class="'+(isHoliday(e)?'h':p.L.includes(e)?'l':'')+'"><b>'+(+e.slice(8))+'</b></i>');
  const strip='<div class="lvs" aria-hidden="true" style="--n:'+cells.length+'">'+cells.join('')+'</div>';
  if(k.st==='no')return '<div class="stc lve one"><div class="lvx"><small>Leave idea put away</small><b class="lvh">'+esc(lvSpan(p.L))+'</b></div>'+B('undo','Undo',1)+'</div>';
  if(k.st==='yes')return '<div class="stc lve one"><div class="lvx"><small>Leave booked</small><b class="lvh">'+esc(lvSpan(p.L))+'</b><span class="lvw">Glance treats these as days off</span></div>'+B('undo','Undo',1)+'</div>';
  return '<div class="stc lve'+(ask?' ask':'')+'"><b class="lvn">'+p.n+'</b><div class="lvx"><small class="lvo">Worth asking for</small><b class="lvh"><span class="lvf">'+p.n+' days off</span><span class="lvq">days off for '+n+' of leave</span></b><span class="lvw"><span class="lvf">for '+n+' day'+(n>1?'s':'')+' of leave, '+esc(lvSpan(p.L))+'</span><span class="lvq">'+esc(lvSpan(p.L))+'</span></span>'+
    '<div class="lvr">'+strip+'<button type="button" class="lva sm" data-lv="ask">Answer</button></div></div><div class="lvk">'+B('yes','I’ve booked it')+B('no','Not this one',1)+'</div></div>'}
function lvDo(a){const k=lvInfo(),now=Date.now();if(a==='ask'){LV.ask=now+15e3;setTimeout(()=>safe('Smart stack',tmRenderTx),15100)}
  else if(a==='undo'&&LV.done){const p=LV.done,s=JSON.stringify;LS.s('lvB',s(lvBooked().filter(x=>x.a!==p.L[0])));LS.s('lvNo',s(lvList('lvNo').filter(h=>!p.H.includes(h))));LV.done=null;LV.ask=0}
  else if((a==='yes'||a==='no')&&k&&!k.st){const p=k.p;if(a==='yes')LS.s('lvB',JSON.stringify([...lvBooked(),{a:p.L[0],b:p.L[p.L.length-1]}].slice(-20)));else LS.s('lvNo',JSON.stringify([...lvList('lvNo'),...p.H].slice(-40)));
    LV.done=p;LV.t=a;LV.at=now;LV.ask=0;setTimeout(()=>safe('Smart stack',tmRenderTx),20100)}
  NOW.tomAt=0;const it=stItems(),i=it.findIndex(x=>x.t==='lve');if(i<0)return safe('Smart stack',tmRenderTx);RT.tmo.turned=1;setItems('tmo',it,1,i);RT.tmo.at=Date.now()+15e3}   /* it stays put while you decide */
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lv]');if(!b||b.closest('.fi.out'))return;e.preventDefault();lvDo(b.dataset.lv)});
/* Settings: what you booked, each with a way to take it back */
function lvSet(){const box=$('lvset');if(!box)return;const today=F5.format(new Date()),L=lvBooked().filter(x=>x.b>=today);box.hidden=!L.length;
  box.innerHTML=L.map(x=>'<div class="st-row"><span class="st-l">Leave '+esc(lvSpan(x.a===x.b?[x.a]:[x.a,x.b]))+'</span><button type="button" class="st-btn" data-lvx="'+esc(x.a)+'">Remove</button></div>').join('')}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-lvx]');if(!b)return;LS.s('lvB',JSON.stringify(lvBooked().filter(x=>x.a!==b.dataset.lvx)));lvSet();safe('Smart stack',tmRenderTx)});
