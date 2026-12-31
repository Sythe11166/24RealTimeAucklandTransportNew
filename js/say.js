/* ---------- One rule for what may interrupt (owner, 31 Dec 2026: change 8 of "What Apple would change in Glance") ----------
   Everything that wants attention is a row here, in order of importance, with a level:
   3  takes the big card, and leads until it is over
   2  comes forward once in the smart stack, for a moment, then goes back in line
   1  waits its turn in the stack
   One place decides, so two never compete: the higher row goes first and the other is said straight after it. Rules for a new row:
   pick the lowest level that works; level 2 needs a `key` that names this one happening (so it is said once, also after a reload).
   Fields: card, why, on(moment, facts) for level 3 · t = the kind of page, at(X) = its page or pages (null = nothing to say),
   music(X) = may sit beside music · key() = what there is to say now, '' = nothing · hold ms · then() once it has been said */
const SAYS=[
  /* the big card */
  {lv:3,card:'bus',why:'alert',on:(k,f)=>f.bus&&(k==='wake'||k==='sun')&&nowCx()},          /* your bus is cancelled */
  {lv:3,card:'vg',why:'fav',on:(k,f)=>f.fav&&!TK.on},                                        /* your team is live */
  {lv:3,card:'bus',why:'leave',on:(k,f)=>f.bus&&k==='wake'},                                 /* when to leave */
  {lv:3,card:'bus',why:'tom',on:(k,f)=>f.bus&&k==='wind'&&nowTomorrow()},                    /* tomorrow's bus */
  {lv:3,card:'vg',why:'live',on:k=>k==='eve'&&VAL.liveAll.length&&!TK.on},                   /* any live match, evenings */
  {lv:3,card:'wx',why:'home',on:k=>(k==='home'||nowWashAlarm())&&nowHome()},                 /* rain or bins tonight */
  /* the smart stack */
  {lv:2,t:'wsh',at:X=>X.wsh,music:X=>X.wsh,hold:6e4,key:()=>{const w=wshInfo();return w&&(w.st==='hang'||w.due)?w.st+'|'+w.s:''}},   /* a wash you started */
  {lv:2,t:'cal',at:X=>X.calSoon&&X.cal,music:X=>X.calSoon,hold:3e4,key:X=>{const k=X.calSoon&&calInfo();return k?k.lead.id+'|'+k.lead.s:''}},   /* an event in 15 minutes */
  {lv:2,t:'clash',at:X=>X.clash,music:X=>X.clashSoon,hold:3e4,key:X=>{const c=X.clashSoon&&clashInfo();return c?c.L[0].k+'|'+c.L[0].at:''}},   /* two things that don't go together */
  {lv:1,t:'tom',at:X=>X.tom},
  {lv:1,t:'bin',at:X=>{const b=pgOn('tmo','bin')&&!NOW.bins&&!X.tomBins&&binInfo();return b&&{t:'bin',s:JSON.stringify(b)}}},
  {lv:1,t:'wash',at:X=>{const w=pgOn('tmo','wash')&&!X.wsh&&washInfo();return w&&{t:'wash',s:JSON.stringify(w)}}},
  /* a timetable change or planned disruption on your routes in the next week, one page each */
  {lv:1,t:'rte',at:()=>pgOn('tmo','net')&&netItems().slice(0,3).map(x=>({t:'rte',id:x.k+'|'+(x.r||'')+'|'+(x.t||x.ti)+'|'+(x.w||x.n||''),s:JSON.stringify(x)}))},
  {lv:1,t:'care',at:()=>{const c=careInfo();return c&&{t:'care',s:JSON.stringify(c)}}},      /* something only you can fix (care.js) */
  {lv:2,t:'hol',at:X=>X.hol,hold:2e4,key:X=>{const h=X.hol&&holInfo();return h&&h.n<=1&&nowMin()>=420?h.d+'|'+dsNow(0):''}},   /* a day off, today or tomorrow */
  {lv:1,t:'lve',at:X=>X.lve},
  {lv:1,t:'cal',at:X=>!X.calSoon&&X.cal},
  {lv:2,t:'mail',at:X=>X.mail,hold:2e4,key:X=>{const m=X.mail&&mailInfo();return m&&m.fresh?m.m[0].id+'|'+m.m[0].t:''},then:()=>{const m=mailInfo();if(m)GB.seen=Math.max(GB.seen,m.m[0].t)}},   /* new email */
  /* YouTube gets ONE slot a round, like every other widget (owner, 20 Dec 2026: it once held the stack most of the time) */
  {lv:1,t:'yt',at:()=>pgOn('tmo','yt')&&ytSlot().map(v=>({t:'yt',id:v.id,ch:v.ch,s:v.t+'|'+(Date.now()-v.ts<6*36e5?1:0)}))}];

/* level 3: every card that could lead right now, most important first; a card is listed once */
function nowLeads(k){const f={bus:!nowNoBus(k)&&!!cfg().at,fav:VAL.liveAll.some(m=>isFav(m.a)||isFav(m.b))},L=[];
  SAYS.forEach(r=>{if(r.lv===3&&!L.some(x=>x[0]===r.card)&&r.on(k,f))L.push([r.card,r.why])});return L}

/* the stack's pages in order. Music keeps the front, with only what is worth sitting beside it; the commute has no stack */
function stItems(){const X=stX(),R=SAYS.filter(r=>r.t),all=L=>L.flatMap(r=>safe('Card '+r.t,()=>r.at(X))||[]);   /* a card that breaks is left out and logged; the others carry on */
  if(SP.now&&pgOn('tmo','sp'))return[{t:'sp',id:SP.now.id,s:SP.now.id+'|'+SP.now.sh+SP.now.rp+SP.now.dev},...all(R.filter(r=>r.music&&r.music(X)))];
  return $('app').dataset.dp==='am'?[]:all(R)}

/* what has been said, kept through a reload: scrambled numbers and times only, never the words. Two days, 60 at most */
const SAY={m:{},last:null,wait:''};
try{const o=JSON.parse(LS.g('said','')||'{}');for(const k in o)if(/^\d+$/.test(k)&&o[k]>0&&o[k]<=Date.now())SAY.m[k]=o[k]}catch(e){}
const sayId=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return String(h)};
const said=s=>!!SAY.m[sayId(s)];
function sayMark(s){const n=Date.now();SAY.m[sayId(s)]=n;SAY.m=Object.fromEntries(Object.entries(SAY.m).filter(x=>n-x[1]<2*864e5).sort((a,b)=>b[1]-a[1]).slice(0,60));LS.s('said',JSON.stringify(SAY.m))}

/* level 2: the most important thing not said yet. One that has been said never stands in the way of the next */
function sayNext(){const X=stX();for(const r of SAYS)if(r.lv===2){const k=r.key(X);if(k&&!said(r.t+'|'+k))return{r,k:r.t+'|'+k}}return null}
/* why it has to wait a moment: nobody can see it, something else is being said or read, you just turned a page, or the big card is moving */
function sayGate(){const r=RT.tmo,n=Date.now();return document.hidden||DM.on||BOOT.on||!$('tmo').offsetParent?'not on screen':r.busy?'a page is turning':r.at>n?'another is showing':n-(r.tap||0)<15e3?'you turned a page':n-(NOW.chg||0)<8e3?'the big card is changing':''}
function stFocus(it){SAY.wait='';const u=sayNext(),i=u?it.findIndex(x=>x.t===u.r.t):-1;if(i<0)return null;
  SAY.wait=sayGate();if(SAY.wait){D['comes forward']=u.r.t+' waits: '+SAY.wait;return null}
  sayMark(u.k);SAY.last={t:u.r.t,at:Date.now()};if(u.r.then)u.r.then();D['comes forward']=u.r.t+' at '+fmtM(nowMin());return{i,hold:u.r.hold}}
/* something is waiting: look again every two seconds until it has been said */
every(2e3,()=>{if(SAY.wait&&!document.hidden&&!DM.on)safe('Smart stack',tmRender)});
