/* ---------- Day off, Up next and Inbox: three Smart Stack pages that only appear when they have something to say ----------
   (owner, 20 Dec 2026; boards "Smart stack · five new widgets" and "Day off · round 2" on the canvas)
   - Day off: the next public holiday, only when it is 14 days away or less. Worked out on the iPad (nzHolidays), no network.
     Paper card, tear-off calendar page; tall adds the next days off as stops on a line and the best leave to bridge them.
   - Up next: your calendar, only while something is left today or anything is on tomorrow.
   - Inbox: unread Gmail (Primary), only when there is at least one. Modelled on Gmail's own widget: the count in a red badge,
     then the newest messages (sender, subject, a short preview); Settings can hide subjects and previews.
   Up next and Inbox read the Google bridge (tools/google-bridge, docs/google-bridge.md): a read-only Apps Script in the owner's
   Google account. Its address and key live only in this iPad's localStorage (LS gbu, gbk), like the AT key.
   Smart: the stack brings a page forward once when it matters (an event in the next 15 minutes, a new email in the last 15, a day
   off tomorrow) and holds it a little longer; otherwise they take their turn. Nothing is fetched at night, on the away screen or
   when the page is hidden. */
const GB={at:0,t:0,mail:null,cal:null,err:'',ok:0,seen:0};
const GBMS=5*6e4,GBFRESH=90*6e4;
const gbUrl=()=>{const u=String(LS.g('gbu','')).trim();return /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,120}\/exec$/.test(u)?u:''};
const gbOn=()=>!!gbUrl()&&String(LS.g('gbk','')).trim().length>=16;
if(gbOn())SRC.google={n:'Google (calendar and Gmail)'};
const gbS=(v,n)=>String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,n);
const gbN=(v,lo,hi)=>{v=+v;return isFinite(v)?Math.max(lo,Math.min(hi,v)):lo};
/* everything from outside is cleaned to a fixed shape before it is kept (and escaped again when drawn) */
function gbMail(m){if(!m||typeof m!=='object')return null;return{n:Math.round(gbN(m.n,0,999)),more:!!m.more,
  m:(Array.isArray(m.m)?m.m:[]).slice(0,3).map(x=>({id:gbS(x&&x.id,40),f:gbS(x&&x.f,60)||'Someone',s:gbS(x&&x.s,120),p:gbS(x&&x.p,140),t:gbN(x&&x.t,0,9e15)}))}}
function gbCal(c){if(!c||typeof c!=='object')return null;return{ev:(Array.isArray(c.ev)?c.ev:[]).slice(0,30).map(x=>({id:gbS(x&&x.id,60),t:gbS(x&&x.t,80)||'Busy',
  s:gbN(x&&x.s,0,9e15),e:gbN(x&&x.e,0,9e15),ad:!!(x&&x.ad),loc:gbS(x&&x.loc,50),c:/^#[0-9a-f]{6}$/i.test(x&&x.c||'')?x.c:''})).filter(x=>x.s&&x.e>=x.s)}}
async function gbLoad(force){if(!gbOn())return;
  if(!force&&(document.hidden||(typeof DM!=='undefined'&&DM.on)||(typeof awayNow==='function'&&awayNow())||Date.now()-GB.t<GBMS))return;GB.t=Date.now();
  try{const r=await fetch(gbUrl()+'?k='+encodeURIComponent(String(LS.g('gbk','')).trim()),{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(!j||j.ok!==true)throw new Error(j&&j.e==='key'?'the key does not match':'refused');
    const first=!GB.at;GB.mail=gbMail(j.mail);GB.cal=gbCal(j.cal);safe('Calendar',evNote);GB.at=Date.now();GB.err=j.mailErr||j.calErr?'could not read '+(j.mailErr||j.calErr):'';
    if(first&&GB.mail)GB.seen=Math.max(0,...GB.mail.m.map(x=>x.t));   /* what was already there when the page loaded is not "new" */
    careNote('google',0);if(SRC.google)srcOk('google');D.google=(GB.mail?GB.mail.n+' unread':'no mail')+' · '+(GB.cal?GB.cal.ev.length+' events':'no calendar');
    safe('Smart stack',tmRenderTx)}
  catch(e){GB.err=e.message;if(!netErr(e))careNote('google',1);if(SRC.google)srcBad('google',e.message);D.google='failed: '+e.message;if(netErr(e))GB.t=Date.now()-GBMS+6e4}
  gbStatus()}
function gbStatus(){const el=$('stgb');if(!el)return;el.textContent=!gbOn()?'Not set up':GB.err?'Problem: '+GB.err:GB.at?'Connected · '+stAgo(GB.at):'Connecting'}
const gbFresh=()=>GB.at&&Date.now()-GB.at<GBFRESH;

/* ---------- days ---------- */
const dsDow=ds=>new Date(ds+'T12:00:00Z').getUTCDay(),
  dsDiff=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5),dsOff=ds=>{const w=dsDow(ds);return w===0||w===6||isHoliday(ds)||onLeave(ds)};
const DFMT=new Intl.DateTimeFormat('en-NZ',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short'});
const dsWd=ds=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][dsDow(ds)],dsMon=ds=>['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+ds.slice(5,7)-1];
const HSHORT={"Christmas Day":'Christmas',"Boxing Day":'Boxing Day',"New Year's Day":'New Year',"Day after New Year's Day":'Day after',"Auckland Anniversary Day":'Anniversary',
  "Waitangi Day":'Waitangi',"Good Friday":'Good Friday',"Easter Monday":'Easter Mon',"Anzac Day":'Anzac Day',"King's Birthday":"King's Bday",Matariki:'Matariki',"Labour Day":'Labour Day'};
function holInfo(){const today=F5.format(new Date());let d='',n=-1;for(let i=0;i<=14;i++){const x=dsAdd(today,i);if(isHoliday(x)){d=x;n=i;break}}if(n<0)return null;
  let a=d,b=d;while(dsOff(dsAdd(a,-1))&&dsDiff(dsAdd(a,-1),d)<10)a=dsAdd(a,-1);while(dsOff(dsAdd(b,1))&&dsDiff(d,dsAdd(b,1))<10)b=dsAdd(b,1);const run=dsDiff(a,b)+1;
  const next=[];for(let i=n+1;i<=n+75&&next.length<3;i++){const x=dsAdd(today,i);if(isHoliday(x))next.push(x)}
  /* the best leave: three working days or fewer between this break and the next one, and a week or more off in all */
  let br=null;{const gap=[];let x=dsAdd(b,1);while(!dsOff(x)&&gap.length<4){gap.push(x);x=dsAdd(x,1)}
    if(gap.length&&gap.length<=3&&dsOff(x)){let e=x;while(dsOff(dsAdd(e,1))&&dsDiff(x,dsAdd(e,1))<10)e=dsAdd(e,1);const tot=dsDiff(a,e)+1;
      if(tot>=7&&(isHoliday(x)||isHoliday(e)||dsDiff(x,e)>=2))br={gap,tot}}}
  /* a short week, said on the Sunday evening before it: how many days you work, and why */
  let wk=null;if(nowDow()===0&&nowMin()>=960){const W=[1,2,3,4,5].map(i=>dsAdd(today,i)),O=W.filter(dsOff),N=x=>new Date(x+'T12:00:00Z').toLocaleDateString('en-NZ',{timeZone:'UTC',weekday:'long'});
    if(O.length&&O.length<5){const w0=W.find(x=>!dsOff(x)),lead=dsOff(W[0]),solid=O.every((x,i)=>!i||dsDiff(O[i-1],x)===1);
      wk={n:5-O.length,W:W.map(x=>[dsWd(x),dsOff(x)?1:0]),why:O.length===1?(isHoliday(O[0])?N(O[0])+' is '+holName(O[0]).replace(/ Day$/,''):N(O[0])+' off'):lead&&solid?'Back on '+N(w0):solid?'Off from '+N(O[0]):N(O[0])+' and '+N(O[1])+' off'}}}
  return{d,n,name:holName(d),run,next,br,wk}}
const holWhen=h=>h.n===0?'Today':h.n===1?'Tomorrow':'in '+h.n+' days';
const holTear=h=>'<span class="hlt" aria-hidden="true"><i class="hlr"></i><i class="hlr r2"></i><b class="hlm">'+dsMon(h.d).toUpperCase()+'</b><b class="hld" data-rk="hd">'+(+h.d.slice(8))+'</b><small>'+dsWd(h.d)+'</small></span>';
function holPage(h){if(!h)return '';stBg('#fffffffa','#f1f3f6fa');
  if(h.wk)return '<div class="stc lve swk"><b class="lvn">'+h.wk.n+'</b><div class="lvx"><b class="lvh">day week</b><span class="lvw">'+esc(h.wk.why)+'</span></div><div class="lvs" aria-hidden="true" style="--n:5">'+h.wk.W.map(x=>'<i class="'+(x[1]?'h':'')+'"><b>'+x[0]+'</b></i>').join('')+'</div></div>';
  const stops=[h.d,...h.next].slice(0,4),wd=x=>dsWd(x)+' '+(+x.slice(8));
  const line='<div class="hls" style="--n:'+stops.length+'">'+stops.map((x,i)=>'<span class="'+(i===0?'on':'')+'"><i></i><b>'+(+x.slice(8))+' '+dsMon(x)+'</b><small>'+esc(HSHORT[holName(x)]||holName(x))+'</small></span>').join('')+'</div>';
  const tip=h.br?'<div class="hlb"><b>'+h.br.tot+'</b><span><em>days off in a row</em> if you take '+esc(h.br.gap.length===1?wd(h.br.gap[0]):h.br.gap.map(wd).slice(0,-1).join(', ')+' and '+wd(h.br.gap[h.br.gap.length-1]))+' '+dsMon(h.br.gap[h.br.gap.length-1])+'</span></div>':'';
  return '<div class="stc hol"><div class="hlt0">'+holTear(h)+'<div class="hlx"><small class="hle">'+(h.n===0?'Day off today':'Next day off')+'</small><b class="hln wf">'+esc(h.name)+'</b>'+
    '<div class="hlw"><span data-rk="hw">'+esc(holWhen(h))+'</span>'+(h.run>=3||h.n>1?'<em class="hlc">'+esc(h.run>=3?(h.run>=6?h.run+' days off':h.run>=4?h.run+'-day weekend':'Long weekend'):DFMT.format(new Date(h.d+'T12:00:00Z')).replace(',',''))+'</em>':'')+'</div></div></div>'+
    (stops.length>1?line:'')+tip+'</div>'}

/* ---------- Up next ---------- */
const calDay=t=>F5.format(new Date(t)),calT=t=>hmt(t/1000);
function calInfo(){const c=GB.cal;if(!c||!gbFresh())return null;const now=Date.now(),today=F5.format(new Date()),tom=dsAdd(today,1);
  const td=c.ev.filter(e=>e.e>now&&(e.ad?calDay(e.s+36e5)<=today&&calDay(e.e-36e5)>=today:calDay(e.s)<=today)),tm=c.ev.filter(e=>(e.ad?calDay(e.s+36e5):calDay(e.s))===tom);
  if(!td.length&&!tm.length)return null;
  const timed=td.filter(e=>!e.ad),cur=timed.find(e=>e.s<=now),nx=timed.find(e=>e.s>now),lead=cur||nx||(td.length?td[0]:tm.find(e=>!e.ad)||tm[0]);
  const isTom=!td.includes(lead),mins=Math.round((lead.s-now)/6e4);
  return{td,tm,lead,isTom,cur:lead===cur,mins,soon:!!(nx&&lead===nx&&mins<=15&&mins>=-2)}}
function calEyebrow(k){const L=k.lead;return k.isTom?['Tomorrow',L.ad?'All day':calT(L.s)]:L.ad?['Today','All day']:k.cur?['Now','until '+calT(L.e)]:['Up next',k.mins<=60?'in '+k.mins+' min':calT(L.s)]}
function calPage(k){if(!k)return '';stBg('#0d2a5cf4','#0a1f4af4');const L=k.lead,eb=calEyebrow(k),now=Date.now();
  const when=L.ad?(k.isTom?'Tomorrow':'Today')+', all day':calT(L.s)+' – '+calT(L.e);
  /* short: a strip of the day (7am to 11pm) with the orange "now" line; tall: the rest of today as rows, then tomorrow */
  const day=k.isTom?k.tm:k.td,a=7,b=23,base=smDay0(dsNow(k.isTom?1:0)),pos=t=>Math.max(0,Math.min(100,((t-base)/36e5-a)/(b-a)*100));
  const strip='<div class="cls" aria-hidden="true">'+day.filter(e=>!e.ad).map(e=>'<i style="left:'+pos(e.s).toFixed(1)+'%;width:'+Math.max(1.6,pos(e.e)-pos(e.s)).toFixed(1)+'%;background:'+(e.c||'#6AA6E6')+'"></i>').join('')+
    (k.isTom?'':'<i class="now" style="left:'+pos(now).toFixed(1)+'%"></i>')+'</div>';
  const row=(e,on)=>'<div class="clr'+(on?' on':'')+'"><span class="clt">'+(e.ad?'All day':calT(e.s))+'</span><i style="background:'+(e.c||'#6AA6E6')+'"></i><span class="cli"><b class="wf">'+esc(e.t)+'</b>'+(e.loc?'<small class="wf">'+esc(e.loc)+'</small>':'')+'</span></div>';
  /* tall rows: what's on now (dimmed past its start), the orange "now" line, the rest of today, then tomorrow; the lead is the big title, not a row */
  const rest=k.isTom?[]:k.td.filter(e=>e!==L),on=rest.filter(e=>!e.ad&&e.s<=now),fut=rest.filter(e=>e.ad||e.s>now);
  let rows=on.map(e=>row(e,true)).join('')+(!k.isTom&&!k.cur?'':'')+fut.map(e=>row(e,false)).join('');
  const tm=(k.isTom?k.tm.filter(e=>e!==L):k.tm).slice(0,3);if(tm.length&&!k.isTom)rows+='<div class="clh">Tomorrow</div>';rows+=tm.map(e=>row(e,false)).join('');
  const hd=DFMT.format(new Date((k.isTom?dsAdd(F5.format(new Date()),1):F5.format(new Date()))+'T12:00:00Z')).replace(',','');
  return '<div class="stc cal"><div class="cle"><b>'+esc(eb[0])+'</b><span'+(eb[1].startsWith('in ')?' class="soon"':'')+'>'+(eb[1].startsWith('in ')?'in <span data-rk="cm">'+k.mins+'</span> min':esc(eb[1]))+'</span><em class="clhd">'+esc(hd)+'</em></div>'+
    '<b class="clti wf">'+esc(L.t)+'</b><span class="clsub wf">'+esc(when)+(L.loc?' · '+esc(L.loc):'')+'</span>'+strip+'<div class="clrows">'+rows+'</div></div>'}

/* ---------- Inbox ---------- */
function mailInfo(){const m=GB.mail;if(!m||!gbFresh()||!(m.n>0))return null;const top=m.m[0];return{...m,fresh:!!(top&&top.t>GB.seen&&Date.now()-top.t<15*6e4)}}
/* the official Gmail icon, as Google serves it on its own Gmail page (workspace.google.com/products/gmail); never redrawn. If it
   can't load, the plain envelope takes its place */
const GMAIL='https://storage.googleapis.com/gweb-workspace-assets/uploads/7uffzv9dk4sn-2Z6U76m8Jyp5R8zasALBYo-f424d5e7938a254785029e8369249702-gmail_2026-192px.optimized.svg';
document.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='IMG'&&t.classList.contains('mlgm')){const i=t.parentNode;if(i)i.innerHTML=ENV}},true);
const ENV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7.5 8 6 8-6"/></svg>';
const agoS=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'now':m<60?m+' min':m<1440?Math.round(m/60)+' h':DFMT.format(new Date(F5.format(new Date(t))+'T12:00:00Z')).split(' ').slice(1).join(' ')};
function mailPage(k){if(!k)return '';stBg('#fffffffa','#fbfcfefa');const txt=LS.g('mailTxt','1')!=='0';
  /* short: the unread count is the hero on the left, the newest message on the right (blue unread dot, sender, time, subject);
     tall: a header row, then the newest three with their previews. Researched against Gmail's own widgets (sender, subject, time;
     no opening line) and Apple Mail (blue unread dot), 20 Dec 2026 */
  const msg=(x,i)=>'<div class="mlm'+(i?' ml2':'')+'"><div class="mlf"><i class="mld" aria-label="Unread"></i><b class="wf">'+esc(x.f)+'</b><small>'+esc(agoS(x.t))+'</small></div>'+
    (txt&&x.s?'<span class="mls wf wf2">'+esc(x.s)+'</span>':'')+(txt&&x.p?'<span class="mlp wf">'+esc(x.p)+'</span>':'')+'</div>';
  const n=k.n>=100||k.more?'99+':String(k.n);
  return '<div class="stc mail'+(txt?'':' notxt')+'"><div class="mlc"><i class="mli"><img class="mlgm" src="'+GMAIL+'" alt="Gmail" decoding="async"></i><b class="mlt">Inbox</b>'+
    '<span class="mlk"><b class="mln'+(n.length>2?' w3':'')+'" data-rk="mn">'+n+'</b><small>unread</small></span></div>'+
    '<div class="mlr">'+k.m.map(msg).join('')+'</div></div>'}
/* ---------- the stack: what shows, in what order, and when one comes forward ---------- */
function stX(){const X=smX();if(pgOn('tmo','hol')){const h=holInfo();if(h)X.hol={t:'hol',s:h.d+'|'+h.n+'|'+h.run+'|'+(h.br?h.br.tot:0)+(h.wk?'|w'+h.wk.n:'')};const v=lvInfo();if(v)X.lve={t:'lve',s:v.p.a+v.p.b+v.st+(LV.ask>Date.now()?'?':'')}}
  if(gbOn()){if(pgOn('tmo','cal')){const k=calInfo();if(k){X.cal={t:'cal',s:k.lead.id+'|'+k.lead.s+'|'+k.mins+'|'+k.td.length+'|'+k.tm.length+'|'+Math.floor(Date.now()/6e4)};X.calSoon=k.soon}}
    if(pgOn('tmo','mail')){const k=mailInfo();if(k)X.mail={t:'mail',s:k.n+'|'+(k.more?1:0)+'|'+k.m.map(x=>x.id+x.t).join(',')+'|'+LS.g('mailTxt','1')+'|'+Math.floor(Date.now()/6e5)}}}
  return X}
/* the one moment worth jumping to, at most one at a time; each is shown that way once */
function stUrgent(){const X=stX(),u=smUrgent();if(u&&u.t==='wsh')return u;if(X.calSoon){const k=calInfo();return{t:'cal',k:'cal|'+k.lead.id+'|'+k.lead.s,hold:3e4}}
  if(u)return u;const m=X.mail&&mailInfo();if(m&&m.fresh)return{t:'mail',k:'mail|'+m.m[0].id+'|'+m.m[0].t,hold:2e4};
  const h=X.hol&&holInfo();if(h&&h.n<=1&&nowMin()>=420)return{t:'hol',k:'hol|'+h.d+'|'+F5.format(new Date()),hold:2e4};return null}
const STF={};
function stFocus(it){if(it.length<2)return null;const u=stUrgent();if(!u||STF[u.k])return null;const i=it.findIndex(x=>x.t===u.t);if(i<0)return null;
  for(const k in STF)if(Date.now()-STF[k]>2*864e5)delete STF[k];STF[u.k]=Date.now();if(u.t==='mail'){const m=mailInfo();if(m)GB.seen=Math.max(GB.seen,m.m[0].t)}
  return{i,hold:u.hold}}

/* ---------- fitting: long words never get "…"; a line drops whole words, then the row steps aside ---------- */
function wordFit(el){if(!el||!el.isConnected)return;el.style.fontSize='';if(el.dataset.full)el.textContent=el.dataset.full;else el.dataset.full=el.textContent;
  const cs=getComputedStyle(el),two=el.classList.contains('wf2')&&cs.whiteSpace!=='nowrap',lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.3,
    over=()=>two?el.scrollHeight>lh*2+2:el.scrollWidth>el.clientWidth+1;
  if(!over())return;const W=el.dataset.full.split(' ');
  while(W.length>1&&over()){W.pop();while(W.length>1&&/^(a|an|the|and|or|of|for|at|to|in|on|by|with|from|until|then|during|after|before|[&·|–-])$/i.test(W[W.length-1]))W.pop();el.textContent=W.join(' ').replace(/[,:;\-–|·]+$/,'')}   /* never left hanging on "for" or "the" */
  if(el.scrollWidth>el.clientWidth+1){const fs=parseFloat(getComputedStyle(el).fontSize);el.style.fontSize=Math.max(15,fs*.82)+'px';if(el.scrollWidth>el.clientWidth+1)el.textContent=''}}
function stxFit(){const c=document.querySelector('#tmo .fi:not(.out) .stc:is(.hol,.lve,.wash7),#tmo .fi:not(.out) .stc.cal,#tmo .fi:not(.out) .stc.mail');if(!c)return;
  c.querySelectorAll('.wf').forEach(wordFit);
  /* rows that don't fit the card's height are hidden from the end (the newest or soonest always stays) */
  const box=c.querySelector('.clrows,.mlr');if(box){const K=[...box.children];K.forEach(x=>x.hidden=false);
    const lim=c.getBoundingClientRect().bottom-parseFloat(getComputedStyle(c).paddingBottom)+1,vis=()=>K.filter(x=>!x.hidden&&x.offsetParent);
    let V=vis();while(V.length>1&&V[V.length-1].getBoundingClientRect().bottom>lim){V[V.length-1].hidden=true;V=vis()}
    while(V.length&&/clh|cln/.test(V[V.length-1].className)){V[V.length-1].hidden=true;V=vis()}   /* never end on a heading */
    V.forEach(x=>x.querySelectorAll('.wf').forEach(wordFit))}
  const hs=c.querySelector('.hls'),hb=c.querySelector('.hlb');if(hs||hb){[hs,hb].forEach(x=>x&&(x.hidden=false));const lim=c.getBoundingClientRect().bottom+1;
    if(hb&&hb.getBoundingClientRect().bottom>lim)hb.hidden=true;if(hs&&hs.getBoundingClientRect().bottom>lim)hs.hidden=true}}
if(window.ResizeObserver&&$('tmo'))new ResizeObserver(()=>safe('Fit',stxFit)).observe($('tmo'));
