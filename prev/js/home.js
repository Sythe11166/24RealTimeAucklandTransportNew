/* ---------- dynamic island: ten pills, exactly one open at a time, staggered hand-off ---------- */
const ring=(f,c)=>'<svg class="rg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20.5" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="3"/><circle cx="24" cy="24" r="20.5" fill="none" stroke="'+c+'" stroke-width="3" stroke-linecap="round" pathLength="1" stroke-dasharray="'+Math.max(.05,Math.min(1,f)).toFixed(3)+' 1" transform="rotate(-90 24 24)"/></svg>';
const lt=(h,m)=>{const n=parseInt(h.slice(1),16),f=v=>Math.round(v+(255-v)*m);return'#'+[n>>16&255,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('')};
/* watch-style open gauge: a 240deg arc from 8 to 4 o'clock, value centred, tiny glyph in the gap */

const dsvg=b=>'<svg viewBox="0 0 24 24">'+b+'</svg>';
/* a restrained, slightly desaturated palette in the spirit of Apple's system colours */
const K={blue:'#4fb0ff',teal:'#3fd9c3',amber:'#ffc24a',green:'#44d977',rose:'#ff7a7a',violet:'#a58fff',cream:'#fff1b8',grey:'#b9c2d2',sand:'#ffa357'};
const W1='#fff',W2='rgba(255,255,255,.62)',W3='rgba(255,255,255,.4)',HV='stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"',KB='rgba(0,0,0,.34)';
/* SF-Symbols-style set: solid fills, one 2.3 stroke for line parts, rounded ends, secondary parts at lower opacity */
const HS='stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"';
const sunRise=(r)=>{const ar=r?'M12 13.4V7M9.4 9.6 12 7l2.6 2.6':'M12 7v6.4M9.4 10.8 12 13.4l2.6-2.6';
  return dsvg('<clipPath id="cS"><rect width="24" height="17.6"/></clipPath><g clip-path="url(#cS)"><g class="sr2"><circle cx="12" cy="17.6" r="4.5" fill="'+W1+'"/></g></g><path d="M3.4 20.6h17.2" stroke="'+W1+'" '+HS+'/><path d="M4.4 17.6H3M19.6 17.6H21" stroke="'+W2+'" '+HS+'/><path class="ar3'+(r?'':' dn2')+'" d="'+ar+'" stroke="'+W1+'" '+HS+'/>')};
const G={
  sun:r=>sunRise(r),
  hum:h=>dsvg('<path d="M12 2.8C12 2.8 5.2 10 5.2 15a6.8 6.8 0 0 0 13.6 0C18.8 10 12 2.8 12 2.8z" fill="'+W1+'"/><g clip-path="url(#cD)"><g style="transform:translateY('+(7-.17*h).toFixed(1)+'px)"><path class="wv" d="M-12 15q3-3 6 0t6 0 6 0 6 0 6 0 6 0 6 0v-30h-42z" fill="'+KB+'"/></g></g>'),
  wind:()=>{const L=[['M3 8.6h9.4a2.8 2.8 0 1 0-2.8-2.8',''],['M3 13.4h13.2a3 3 0 1 1-3 3','w2'],['M3 18.2h6','w3']];return dsvg('<g '+HV+'>'+L.map(l=>'<path d="'+l[0]+'" stroke="'+W3+'"/><path pathLength="1" class="ws '+l[1]+'" d="'+l[0]+'" stroke="'+W1+'"/>').join('')+'</g>')},
  uv:c=>dsvg('<g class="slw"><circle cx="12" cy="12" r="4.4" fill="'+W1+'"/><path d="M12 3.4v1.8M12 18.8v1.8M3.4 12h1.8M18.8 12h1.8M5.9 5.9l1.3 1.3M16.8 16.8l1.3 1.3M5.9 18.1l1.3-1.3M16.8 7.2l1.3-1.3" stroke="'+W1+'" '+HV+'/></g>'),
  spark:up=>{const d=up?'M3.6 17.4l5.2-5.4 3.6 3.2 6.6-7.4':'M3.6 6.6l5.2 5.4 3.6-3.2 6.6 7.4',h=up?'M14.4 7.8h5.4v5.4':'M14.4 16.2h5.4v-5.4';return dsvg('<path d="'+d+'" stroke="'+W3+'" '+HV+'/><path pathLength="1" class="spk" d="'+d+'" stroke="'+W1+'" '+HV+'/><path class="spd" d="'+h+'" stroke="'+W1+'" '+HV+'/>')},
  bell:c=>dsvg('<g class="bl"><path d="M12 3.2c-3.3 0-5.6 2.5-5.6 5.8v3.3c0 1.2-.5 2.3-1.4 3.2-.5.5-.2 1.4.5 1.4h13c.7 0 1-.9.5-1.4-.9-.9-1.4-2-1.4-3.2V9c0-3.3-2.3-5.8-5.6-5.8z" fill="'+W1+'"/><path d="M9.4 18.9h5.2a2.6 2.6 0 0 1-5.2 0z" fill="'+W1+'"/></g>'),
  walk:c=>dsvg('<g class="wk"><circle cx="15.6" cy="3.8" r="2.3" fill="'+W1+'"/><path d="M13 8 10.8 13.4" stroke="'+W1+'" stroke-width="3.1" stroke-linecap="round" fill="none"/><path d="M12.4 8.6 8.2 9.4 6.2 12.8M13.6 8.8l3.4 2 3-2.6M10.8 13.4 4.8 20M10.8 13.4l4.8 1.2-1.6 5.8" stroke="'+W1+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>'),
  quote:()=>dsvg('<path d="M7.2 3.6h9.6a4.2 4.2 0 0 1 4.2 4.2v5.4a4.2 4.2 0 0 1-4.2 4.2h-6.3l-3.9 3.1c-.5.4-1.2 0-1.2-.6v-2.6A4.2 4.2 0 0 1 3 13.2V7.8a4.2 4.2 0 0 1 4.2-4.2z" fill="'+W1+'"/><g fill="'+KB+'"><circle cx="9.4" cy="9.6" r="1.75"/><circle cx="14.6" cy="9.6" r="1.75"/></g><g fill="none" stroke="'+KB+'" stroke-width="1.5" stroke-linecap="round"><path d="M11.1 9.7c0 1.9-.9 3.2-2.5 3.9"/><path d="M16.3 9.7c0 1.9-.9 3.2-2.5 3.9"/></g>'),
  news:()=>dsvg('<g transform="translate(12 12) scale(1.1) translate(-12 -12)"><path d="M4 6.2A1.7 1.7 0 0 1 5.7 4.5h9.6A1.7 1.7 0 0 1 17 6.2v12.3H6a2 2 0 0 1-2-2z" fill="'+W1+'"/><path d="M17 8.6h1.6A1.4 1.4 0 0 1 20 10v6.5a2 2 0 0 1-2 2h-1z" fill="'+W2+'"/><path d="M7 8.4h7M7 11.6h7M7 14.8h4" stroke="'+KB+'" stroke-width="1.8" stroke-linecap="round" fill="none"/></g>'),
};
const MOON_REF=Date.UTC(2000,0,6,18,14),SYN=29.530588853;
function moonInfo(){const age=((Date.now()-MOON_REF)/864e5%SYN+SYN)%SYN,f=age/SYN,ill=(1-Math.cos(2*Math.PI*f))/2,n=age<1.85?'New moon':age<5.53?'Waxing crescent':age<9.22?'First quarter':age<12.91?'Waxing gibbous':age<16.61?'Full moon':age<20.3?'Waning gibbous':age<23.99?'Last quarter':age<27.68?'Waning crescent':'New moon';
  const nxt=f<.5?['Full moon',SYN/2-age]:['New moon',SYN-age];return{f,ill,name:n,nxt:nxt[0]+' in '+Math.max(1,Math.round(nxt[1]))+'d'}}
G.moon=f=>{const ill=(1-Math.cos(2*Math.PI*f))/2,rx=(9*Math.abs(Math.cos(2*Math.PI*f))).toFixed(2),sw=ill<.5?0:1,d=f<.5?'M12 3A9 9 0 0 1 12 21A'+rx+' 9 0 0 '+sw+' 12 3Z':'M12 21A9 9 0 0 1 12 3A'+rx+' 9 0 0 '+sw+' 12 21Z';
  return dsvg('<circle cx="12" cy="12" r="9" fill="rgba(255,255,255,.08)"/><g transform="translate(24 0) scale(-1 1)"><path class="gw" d="'+d+'" fill="'+K.cream+'"/></g>')};
const walkMin=()=>Math.max(0,+cfg().walk||0);
/* ---------- bottom tiles (replaced the island, Dec 2026) ----------
   Big, solid, near-black tiles readable from across the room: Leave now, Stocks, Humidity, Rain (next 3 hours) and Sunrise/sunset.
   Each tile is redrawn only when its content actually changes; nothing loops in Eco except the 12 s stock swap. */
const akTs=t=>{const m=/^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(t||'');if(!m)return 0;const p=prt(F2),d=F5.format(new Date()).split('-'),u=Date.UTC(+d[0],+d[1]-1,+d[2],+p.hour%24,+p.minute,+p.second),off=Math.round((u-Date.now())/9e5)*9e5;
  return Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5])-off};
const TL={h:{},sk:0,skT:0,sd:{},sp:{},skAt:0};
const tlSet=(id,h)=>{if(TL.h[id]===h)return;TL.h[id]=h;const e=$(id);if(!e)return;
  /* a tile that changes job (Leave now to Coming home, Rain to Next hours, the wind-down time) lets its new contents rise in, once */
  const job=e.classList.contains('alt')+'|'+e.classList.contains('nite');if(e._job!=null&&e._job!==job&&mvOk()){e.classList.remove('tlchg');void e.offsetWidth;e.classList.add('tlchg');clearTimeout(e._jt);e._jt=setTimeout(()=>e.classList.remove('tlchg'),500)}e._job=job;
  e.innerHTML=h;mv(e,id)};
const tlHd=(t,ic,c)=>'<div class="tlh"><b>'+t+'</b>'+(ic?'<i class="tli" style="--ac:'+(c||'#fff')+'">'+ic+'</i>':'')+'</div>';
const TI={
  walk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="14.5" cy="4" r="2" fill="currentColor" stroke="none"/><path d="M12.6 8.4 10.4 13.6l-4.6 6.4M10.4 13.6l4.4 1.4-1.2 5.4M12.6 8.4l-3.8 1-2 3.2M12.8 8.6l3 2 2.8-1.8"/></svg>',
  bus:'<svg viewBox="0 0 24 24" fill="currentColor"><path fill-rule="evenodd" d="M7.6 2.5h8.8a3.6 3.6 0 0 1 3.6 3.6v8.8a3.6 3.6 0 0 1 -3.6 3.6h-8.8a3.6 3.6 0 0 1 -3.6 -3.6v-8.8a3.6 3.6 0 0 1 3.6 -3.6zM7.6 6.8h8.8a1.4 1.4 0 0 1 1.4 1.4v3a1.4 1.4 0 0 1 -1.4 1.4h-8.8a1.4 1.4 0 0 1 -1.4 -1.4v-3a1.4 1.4 0 0 1 1.4 -1.4zM9.35 4.25h5.3a0.75 0.75 0 0 1 0.75 0.75v0a0.75 0.75 0 0 1 -0.75 0.75h-5.3a0.75 0.75 0 0 1 -0.75 -0.75v-0a0.75 0.75 0 0 1 0.75 -0.75zM6.9 15.3a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0zM14.7 15.3a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0z"/><path d="M6.9 17.4h0.6a1.2 1.2 0 0 1 1.2 1.2v1.4a1.2 1.2 0 0 1 -1.2 1.2h-0.6a1.2 1.2 0 0 1 -1.2 -1.2v-1.4a1.2 1.2 0 0 1 1.2 -1.2zM16.5 17.4h0.6a1.2 1.2 0 0 1 1.2 1.2v1.4a1.2 1.2 0 0 1 -1.2 1.2h-0.6a1.2 1.2 0 0 1 -1.2 -1.2v-1.4a1.2 1.2 0 0 1 1.2 -1.2z"/></svg>',   /* GlanceOS bus (filled: the brand draws small solid objects filled): front view, windscreen, sign, lamps, wheels */
  drop:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6s-6.8 7.2-6.8 12.2a6.8 6.8 0 0 0 13.6 0C18.8 9.8 12 2.6 12 2.6z"/></svg>',
  rain:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 15.5a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 7.6a4 4 0 0 1-.6 7.9z" fill="currentColor" stroke="none" opacity=".9"/><path d="M8.5 18.2 7.6 20.6M12.5 18.2l-.9 2.4M16.5 18.2l-.9 2.4"/></svg>',
  home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.2 12 4.5l8 6.7"/><path d="M6.5 9.6V19.5h11V9.6"/></svg>',
  work:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V5.8A1.8 1.8 0 0 1 10.8 4h2.4A1.8 1.8 0 0 1 15 5.8v1.7M3.5 12.5h17"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 18h18M7.5 18a4.5 4.5 0 0 1 9 0" /><path d="M12 6.5v2.4M5.7 10.2l1.6 1.4M18.3 10.2l-1.6 1.4"/></svg>',
};
/* Leave now: when to walk out the door for the next bus you can still catch, and where that bus is */
/* ---------- the dock fills in what the lead leaves out ----------
   The bus leads (morning): Leave now would say the same thing, so that tile shows the weather for coming home.
   The weather leads (evening): the Rain tile would repeat it, so it shows the next few hours the lead doesn't. */
const dockAlt=()=>{const m=$('app'),f=m&&m.dataset.fv,w=($('bus')||{}).dataset||{};return f==='bus'&&(w.why==='leave'||w.why==='alert')?'home':f==='wx'?'hours':typeof NOW!=='undefined'&&NOW.k==='wind'?'nite':''};
/* Wind-down (owner picked it, 14 Dec 2026): late-night buses don't matter, so the Leave now tile says when the night screen comes on
   ("11:30pm · In 50 min · tap to start now"); a tap starts it the same way Pocket's Night screen switch does */
const MOON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="#ffd9a6"/></svg>';
function tlNite(){const e=$('tlv');e.classList.add('alt','nite');const on=LS.g('dimOn','');
  if(!on){tlSet('tlv',tlHd('Night screen',MOON)+'<div class="alh"><b>Ready</b></div><div class="als">Tap to start it now</div>');return}
  const a=hm(on),n=Math.floor(nowMin()),d=((a-n)%1440+1440)%1440,t=(Math.floor(a/60)%12||12)+(a%60?':'+String(a%60).padStart(2,'0'):'');
  const sub=DM.on?'On now':d===0||d>720?'Tap to start it again':'In '+(d>=60?Math.floor(d/60)+' h'+(d%60?' '+d%60+' min':''):d+' min')+' · tap to start';
  tlSet('tlv',tlHd('Night screen',MOON)+'<div class="alh"><b>'+t+'<i>'+(a<720?'am':'pm')+'</i></b></div><div class="als">'+sub+'</div>')}
function niteNow(){if(typeof setDim!=='function')return;DM.awake=0;clearTimeout(DM.tm);DM.force=Date.now()+8*36e5;if(typeof dmSave==='function')dmSave();setDim(true)}
$('tlv').addEventListener('click',()=>{if($('tlv').classList.contains('nite'))safe('Night screen',niteNow)});
function tlHome(){const W=IS.W,e=$('tlv');e.classList.add('alt');e.classList.remove('nite');
  if(!W||!W.hx){tlSet('tlv',tlHd('Coming home',TI.home)+ES('load','Waiting for the forecast'));return}
  const b=hm(LS.g('awayEnd','16:30')),td=F5.format(new Date()),x=W.hx.find(x=>x.d===td&&x.hr===Math.floor(b/60))||W.hx[W.hx.length-1];
  const nb=W.hx.filter(y=>y.d===td&&y.hr>=Math.floor(b/60)-1&&y.hr<=Math.floor(b/60)+1),pm=Math.max(0,...nb.map(y=>y.p));
  const t=(Math.floor(b/60)%12||12)+(b%60?':'+String(b%60).padStart(2,'0'):'')+(b<720?'am':'pm');
  const sub=pm>=60?'Rain likely, take a jacket':pm>=30?'Chance of showers':'Dry';
  tlSet('tlv',tlHd('Coming home',TI.home)+'<div class="alh"><b><span data-rk="ch">'+x.t+'</span>°</b>'+ic(x.k,1)+'</div><div class="als">'+t+' · '+sub+'</div>')}
function tlHours(){const W=IS.W,e=$('trn');e.classList.add('alt');e.classList.remove('lt','maybe');
  const H=(W&&W.h||[]).slice(1,5);if(!H.length){tlSet('trn',tlHd('Next hours')+ES('load','Waiting for the forecast'));return}
  const sx=l=>(/(am|pm)$/.exec(l)||[])[1],L=H.map((x,i)=>i&&sx(x.l)===sx(H[i-1].l)?String(x.l).replace(/(am|pm)$/,''):x.l);   // "7pm 8 9 10": four "10pm"s don't fit the tile
  tlSet('trn',tlHd('Next hours')+'<div class="alr">'+H.map((x,i)=>'<span><em>'+L[i]+'</em>'+ic(x.k,x.d)+'<b><span data-rk="h'+i+'">'+x.t+'</span>°</b></span>').join('')+'</div>')}
function tlLeave(){
  const da=dockAlt();if(da==='home'){tlHome();return}if(da==='nite'){tlNite();return}$('tlv').classList.remove('alt','nite');
  const L=(IS.busAll||IS.bus||[]).filter(Boolean),wm=walkMin(),b=L.find(x=>x.mins-wm>=0),sn=esc((stopPos&&stopPos.name)||('Stop '+(cfg().stop||'')));
  if(!cfg().at){tlSet('tlv',ES('key','Add your AT key','Settings → Connections'));return}
  if(!cfg().stop){tlSet('tlv',ES('key','Add your stop','Settings → Bus'));return}
  if(!b){const n=L[0];if(!n&&busStale()){tlSet('tlv',tlHd('Leave now',TI.home)+busNone());return}tlSet('tlv','<div class="lvt"><span class="lvb na">—</span><span class="lvd"><small>'+(n?'Too late for':'No bus soon')+'</small><b>'+(n?esc(n.route)+' in '+n.mins+' min':'None in 2 hours')+'</b></span></div>');return}
  const lv=b.mins-wm,st=lv<=0?'go':lv<=2?'soon':'',big=lv<=0?'Go':'<span data-rk="lv">'+lv+'</span><small>min</small>';
  const a=b.live&&b.away!=null&&b.away>=0&&b.away<=40?b.away:null,nd=a==null?5:Math.max(1,Math.min(a,8));
  const of=offFor(b),lt=b.late!=null&&b.late>=60?Math.round(b.late/60)+' min late':'';
  const late=lt||of?'<em class="lvl'+(lt?'':' ok')+'">'+[lt,of?'off '+hmt(of.at):''].filter(Boolean).join(' · ')+'</em>':'';
  /* journey band: every stop on the line sits in its own equal cell, so all spacing is identical:
     edge · home · walk dots · your stop · bus stops · work · edge */
  const w=3,bs=5,n=w+bs+5,sch=a==null?' sch':'';   /* the same rhythm on every card: 3 walk dots, 5 stops; the label says how far the bus really is */
  const C=(k,h)=>'<span class="lc '+k+'">'+(h||'')+'</span>';
  tlSet('tlv','<div class="lvt"><span class="lvb '+st+'"'+(st==='go'?' data-pop="go"':'')+'>'+big+'</span><span class="lvd"><small>'+(lv<=0?'Walk now':'Walk')+'</small><b>→ '+sn+'</b>'+late+'</span></div>'+
    '<div class="lvj'+sch+'" style="--n:'+n+'"><span class="lvw1" style="grid-column:2/span '+(w+1)+'">'+TI.walk+wm+' min</span><span class="lvb1" style="grid-column:'+(w+3)+'/span '+(bs+2)+'"><span class="lvbus">'+TI.bus+esc(b.route)+(of?'<s> · '+of.n+' stops</s>':'')+'</span></span>'+
    C('e')+C('h',TI.home)+C('w').repeat(w)+C('s')+C('b').repeat(bs)+C('k',TI.work)+C('x')+'</div>')}
/* Stocks: the reference's look (ticker, big price, change pills, the day's line), swapping between VOO and VEU */
/* Stocks: ticker, big price, change pills and the day's line, swapping between VOO and VEU.
   The free price service has no history, so the iPad keeps its own: a price every couple of minutes through the US session
   (also while the night screen is up, every 5 minutes), saved so the last session's line still shows when the market is closed. */
const SKN={VOO:'S&P 500',VEU:'All-World ex-US'};
const nyDay=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});
TL.sl=(()=>{try{return JSON.parse(LS.g('skl','{}'))||{}}catch(e){return{}}})();
function skSample(){let ch=0;IS.qs.forEach(x=>{const q=x.q;if(!q||!q.c||!MKT_OPEN)return;const d=nyDay();let a=TL.sl[x.s];
  if(!a||a.d!==d){a=TL.sl[x.s]={d,c:q.o?[q.o]:[],pc:q.pc||null,t:0}}
  if(q.t&&q.t===a.t)return;a.t=q.t||Date.now();a.c.push(Math.round(q.c*100)/100);if(a.c.length>240)a.c.splice(1,1);a.pc=q.pc||a.pc;ch=1});
  if(ch)LS.s('skl',JSON.stringify(TL.sl))}
function skLine(pts,pc,up){if(!pts||pts.length<2)return '';const all=pc?pts.concat(pc):pts,lo=Math.min(...all),hi=Math.max(...all),sp=hi-lo||1,W=100,H=32,y=v=>(H-2-(v-lo)/sp*(H-6)).toFixed(2),x=i=>(i/(pts.length-1)*W).toFixed(2);
  const d=pts.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(''),c=up?'#4ade80':'#ff5a52';
  return '<svg class="skl" viewBox="0 0 100 32" preserveAspectRatio="none"><defs><linearGradient id="skg'+(up?1:0)+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c+'" stop-opacity=".38"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></linearGradient></defs>'+
    (pc?'<path d="M0 '+y(pc)+'H100" stroke="rgba(255,255,255,.35)" stroke-width="1" stroke-dasharray="2 2.5" vector-effect="non-scaling-stroke"/>':'')+
    '<path d="'+d+'L100 32L0 32Z" fill="url(#skg'+(up?1:0)+')"/><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>'}
/* before the iPad has seen a session: where today's price sits between the day's low and high */
function skRange(q){if(!(q.h>q.l))return '';const f=v=>Math.max(0,Math.min(100,(v-q.l)/(q.h-q.l)*100)).toFixed(1);
  return '<div class="skr"><div class="bar">'+(q.o?'<s style="left:'+f(q.o)+'%"></s>':'')+'<i style="left:'+f(q.c)+'%"></i></div><div><span>Low $'+q.l.toFixed(2)+'</span><span>High $'+q.h.toFixed(2)+'</span></div></div>'}
function tlStock(){const e=$('tsk');
  if(!cfg().fh){tlSet('tsk',tlHd('Stocks')+ES('key','Add a Finnhub key','For VOO and VEU'));return}
  const L=IS.qs.filter(x=>x.q&&x.q.c);if(!L.length){tlSet('tsk',tlHd('Stocks')+(IS.qerr?ES('off','Prices unavailable','Trying again soon'):ES('load','Loading prices')));return}
  const ago=LSTK?Math.round((Date.now()-LSTK)/6e4):0,sto=asOfT('stocks'),stt=(IS.mk.open?'Open':'Closed')+' · '+(sto||(ago<1?'just now':ago+'m ago')),cur=L[TL.sk%L.length];
  if(e)e.classList.toggle('dn',cur.q.d<0);
  tlSet('tsk',L.map((x,i)=>{const q=x.q,up=q.d>=0,a=TL.sl[x.s],pts=a&&a.c&&a.c.length>1?a.c:null,p=q.c.toFixed(2).split('.');
    return '<div class="sk'+(x===cur?' on':'')+'" data-d="'+(up?'up':'dn')+'"><div class="skh"><b class="sktk">'+esc(x.s)+'</b><span class="skn">'+esc(SKN[x.s]||x.s)+'<small>'+stt+'</small></span></div>'+
      '<div class="skm"><span class="skp">$<span data-rk="p'+esc(x.s)+'">'+p[0]+'</span><small data-rk="c'+esc(x.s)+'">.'+p[1]+'</small></span><span class="skc '+(up?'up':'dn')+'"><em>'+(up?'+':'−')+'$'+Math.abs(q.d).toFixed(2)+'</em><em>'+(up?'▲ ':'▼ ')+Math.abs(q.dp).toFixed(2)+'%</em></span></div>'+
      (pts?skLine(pts,a.pc||q.pc,up):skRange(q))+'</div>'}).join(''));
  /* a narrow tile: the status line keeps "Open"/"Closed" and drops the "4m ago" rather than being cut off (user's 1188 wide window) */
  requestAnimationFrame(()=>{const t=$('tsk');if(t)t.querySelectorAll('.skn small').forEach(m=>{if(m.scrollWidth>m.clientWidth+1)m.textContent=sto?'A'+sto.slice(1):IS.mk.open?'Open':'Closed'})})}
function skSwap(){const e=$('tsk'),L=e?e.querySelectorAll('.sk'):[];if(L.length<2||document.hidden||(typeof DM!=='undefined'&&DM.on))return;TL.sk++;L.forEach((x,i)=>x.classList.toggle('on',i===TL.sk%L.length));const c=L[TL.sk%L.length];e.classList.toggle('dn',c.dataset.d==='dn')}
/* Humidity: the tile fills with water to the humidity level (Charging UI reference) */
function tlHum(){const W=IS.W;if(!W){tlSet('thm',tlHd('Humidity')+(IS.werr?ES('off','Unavailable'):ES('load','Loading')));return}
  const h=Math.round(W.hum),lv=h<30?['Dry','#ffb340','#ff8a1f','#3a2410']:h<60?['Comfortable','#5ac8fa','#0a84ff','#12304f']:h<75?['Humid','#409cff','#1e5fe0','#142a5c']:['Very humid','#8e8bff','#4b44d6','#221d55'],y=(100-h).toFixed(1);
  $('thm').style.setProperty('--hb',lv[3]);
  const wave=(o,a)=>'M'+(-100+o)+' '+y+' '+[0,1,2,3,4,5,6,7,8,9,10,11].map(k=>'q12.5 '+(k%2?a:-a)+' 25 0').join(' ')+' V100 H-100Z';
  tlSet('thm','<svg class="hmw" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="hw1" d="'+wave(6,3.6)+'" fill="'+lv[2]+'" opacity=".55"/><path class="hw2" d="'+wave(-6,2.8)+'" fill="'+lv[1]+'"/></svg>'+
    tlHd('Humidity')+'<div class="hms">'+lv[0]+'</div><div class="hmv" style="--ac:'+lv[1]+'"><i>'+TI.drop+'</i><span data-rk="hm">'+h+'</span><small>%</small></div>')}
/* Rain: 15-minute bars for the next 3 hours, with a plain sentence on top */
function tlRain(){if(dockAlt()==='hours'){tlHours();return}$('trn').classList.remove('alt');const W=IS.W,e=$('trn');if(!W){tlSet('trn',tlHd('Rain',TI.rain)+(IS.werr?ES('off','Unavailable'):ES('load','Loading')));return}
  const now=Date.now(),q0=Math.floor(now/9e5)*9e5;let B=null,prob=false;
  if(W.m15&&W.m15.length){const M=W.m15.filter(x=>x.t>=q0-1).slice(0,12);if(M.length>=8)B=M.map(x=>({t:x.t,v:x.mm,w:x.mm>=.1}))}
  if(!B&&W.hx){prob=true;B=[];W.hx.forEach(x=>{const t=akTs(x.d+'T'+String(x.hr).padStart(2,'0')+':00');for(let k=0;k<4;k++)B.push({t:t+k*9e5,v:x.p/100,w:x.p>=50})});B=B.filter(x=>x.t>=q0-1).slice(0,12)}
  if(!B||!B.length){tlSet('trn',tlHd('Rain',TI.rain)+ES('load','Waiting for the forecast'));return}
  const fw=B.findIndex(x=>x.w),fd=B.findIndex(x=>!x.w),tm=t=>hmt(t/1000).replace(':00',''),big=t=>tm(t).replace(/(am|pm)$/,'<small>$1</small>');
  const pmax=W.hx?Math.max(0,...W.hx.slice(0,5).map(x=>x.p)):0;let hero,sub;
  if(fw<0){hero=pmax>=40?pmax+'<small>%</small>':'Dry';sub=pmax>=40?'Chance of showers':'Next 3 hours'}
  else if(fw===0){hero='Raining';sub=fd<0?'For 3+ hours':'Dry by '+tm(B[fd].t)}
  else{hero=big(B[fw].t);sub='Rain in '+dur((B[fw].t-now)/6e4)}
  if(e){e.classList.toggle('lt',fw<0);e.classList.toggle('maybe',fw<0&&pmax>=40)}
  const mx=prob?1:Math.max(.6,...B.map(x=>x.v));
  const seg=B.map(x=>{const f=x.v<=0?0:Math.min(1,x.v/mx);return '<i class="'+(x.w?'w':f>.15?'l':'')+'"></i>'}).join('');
  tlSet('trn',tlHd('Rain',TI.rain)+'<div class="rnh">'+hero+'</div><div class="rns">'+sub+'</div><div class="rnb" style="--n:'+B.length+'">'+seg+'</div><div class="rnt"><span>Now</span><span>'+tm(B[B.length-1].t+9e5)+'</span></div>')}
/* Sunrise / sunset: a small sky that follows the real one: blue by day, gold in the last hour, dawn colours before sunrise,
   stars and the moon at night. The sun rides its arc and sinks behind the hills. */
// sun path (owner picked A, 15 Dec 2026): the day's arc from sunrise to sunset with the sun where it is now; at night the
// arc waits empty with the sun just under the horizon. Redrawn once a minute (tlSet skips it when nothing changed)
function tlSun(){const m=nowMin(),day=m>=SR&&m<SS,un=day?SS-m:m<SR?SR-m:1440-m+SR,nx=day?SS:SR,t=fmtM(nx);
  const ph=day?(un<=75?'gold':m-SR<45?'dawn':'day'):(un<=50?'dawn':'nite');
  const p=day?Math.max(0,Math.min(1,(m-SR)/Math.max(1,SS-SR))):0,q=1-p,x=4+92*p,y=q*q*32+2*p*q*(-26)+p*p*32,pc=Math.round(p*1000)/10;
  const arc='<svg class="snarc" viewBox="0 0 100 36" aria-hidden="true"><path d="M4 32Q50 -26 96 32" pathLength="100" class="sna0"/>'+(day?'<path d="M4 32Q50 -26 96 32" pathLength="100" class="sna1" stroke-dasharray="'+pc+' 101"/>':'')+'<line x1="0" y1="32" x2="100" y2="32" class="snh"/>'
    +'<circle cx="'+x.toFixed(1)+'" cy="'+(day?y:36).toFixed(1)+'" r="7" class="snd0"/><circle cx="'+x.toFixed(1)+'" cy="'+(day?y:36).toFixed(1)+'" r="4.2" class="snd'+(day?'':' dim')+'"/></svg>';
  const sm=s=>s.replace(/(am|pm)$/,'<small>$1</small>');
  tlSet('tsn','<div class="sky '+ph+'"><i></i><i></i><i></i></div>'+'<div class="snn">'+tlHd(day?'Sunset':'Sunrise')+'<div class="snt">'+sm(t)+'</div><div class="sns">in '+dur(un)+'</div>'+arc
    +'<div class="snl"><span'+(day?'':' class="on"')+'>'+sm(fmtM(SR))+'</span><span'+(day?' class="on"':'')+'>'+sm(fmtM(SS))+'</span></div></div>')}
/* shrink the Leave now tile's text in small steps until nothing in it is cut off or spills out */
function lvFit(){const t=$('tlv');if(!t||!t.clientWidth||t.classList.contains('alt'))return;let k=1;t.style.setProperty('--k',1);
  const over=()=>{const r=t.getBoundingClientRect(),pr=parseFloat(getComputedStyle(t).paddingRight)||0;return t.scrollHeight>t.clientHeight+1||[...t.querySelectorAll('.lvt,.lvd,.lvd>*,.lvw1,.lvb1')].some(e=>e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>r.right-pr+1)};
  while(over()&&k>.62){k-=.06;t.style.setProperty('--k',k.toFixed(2))}}
function tlAll(){safe('Leave now',tlLeave);safe('Leave fit',lvFit);safe('Stocks tile',tlStock);safe('Humidity',tlHum);safe('Rain tile',tlRain);safe('Sun tile',tlSun)}
function ilRefresh(){if(TL.q)return;TL.q=setTimeout(()=>{TL.q=0;tlAll()},80)}
const ilRefreshAll=ilRefresh;
function ilInit(){tlAll();updRefresh();if(!TL.skT){TL.skT=1;every(12000,skSwap)}
  $('tsk').onclick=skSwap}
function updRefresh(){const u=$('upd');if(!u)return;const w=staleSrc().length>0||ERRS.some(x=>Date.now()-x.t<9e5);if(typeof stDot==='function')stDot();const off=typeof NET!=='undefined'&&!NET.up;u.classList.toggle('off',off);
  $('updt').textContent=off?hmt(NET.since/1000):LR?hmt(LR/1000):'—';u.classList.toggle('busy',BUSY>0&&!off);u.classList.toggle('warn',w&&!off);const st=staleSrc()[0];$('upl').textContent=off?'Offline':st?st.n:'Updated';if(st&&!off)$('updt').textContent=st.bad?'not updating':st.age+' min old'}

const DM={on:false,awake:0,tm:0,sig:''};
const FND=new Intl.DateTimeFormat('en-NZ',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'});
const NSTAR={sun:1,part:1};
const TMI={
  um:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.4C6.6 2.4 3 6.3 2.6 11.1c0 .4.3.8.7.8h17.4c.4 0 .7-.4.7-.8C21 6.3 17.4 2.4 12 2.4z"/><path d="M12 11.6v6.7a2.1 2.1 0 0 1-4.2 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path class="an-dr" d="M15.6 15.2v2.2"/><path class="an-dr" d="M19.2 14.2v2.2"/><path class="an-dr" d="M4.6 14.2v2.2"/></g></svg>',
  um0:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.4C6.6 2.4 3 6.3 2.6 11.1c0 .4.3.8.7.8h17.4c.4 0 .7-.4.7-.8C21 6.3 17.4 2.4 12 2.4z" opacity=".55"/><path d="M12 11.6v6.7a2.1 2.1 0 0 1-4.2 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" opacity=".55"/><path d="M3.5 3.5l17 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  tee:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8.6 3 2.8 6.2l1.9 4.1 2.3-1V20.5h10V9.3l2.3 1 1.9-4.1L15.4 3c-.3 1.6-1.7 2.6-3.4 2.6S8.9 4.6 8.6 3z"/></svg>',
  jk:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 3 2.8 6.4 4.4 15l2.6-.7v6.2h10v-6.2l2.6.7 1.6-8.6L15 3a3 3 0 0 1-6 0z"/><path d="M12 6.4v14" stroke="rgba(0,0,0,.35)" stroke-width="1.5" stroke-linecap="round"/></svg>',
  sun:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.3" fill="currentColor"/><g class="an-sp" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2.4v2.4M12 19.2v2.4M2.4 12h2.4M19.2 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M5.2 18.8l1.7-1.7M17.1 6.9l1.7-1.7"/></g></svg>',
  wind:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path class="an-wd" d="M3 8.5h10.5a2.6 2.6 0 1 0-2.6-2.6"/><path class="an-wd" d="M3 12.5h15a2.8 2.8 0 1 1-2.8 2.8"/><path class="an-wd" d="M3 16.5h6.5"/></svg>',
  sr:'<svg viewBox="0 0 24 24"><path d="M2.8 18.5h18.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path fill="currentColor" d="M6.4 18.5a5.6 5.6 0 0 1 11.2 0z"/><path class="an-dr" d="M12 3.2v5M9.7 5.5 12 3.2l2.3 2.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.6 4.6L19 7.5"/></svg>',
  wn:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2.8 22 20.5H2L12 2.8z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 9.5v5M12 17.4v.1" stroke="rgba(0,0,0,.55)" stroke-width="2.2" stroke-linecap="round"/></svg>',
  up:'<svg viewBox="0 0 12 12"><path d="M6 1 11 7H7.6v4H4.4V7H1z"/></svg>',cm:'<svg viewBox="0 0 12 12"><path d="M2 1.5h8a1 1 0 0 1 1 1v5.2a1 1 0 0 1-1 1H6.2L3.4 11V8.7H2a1 1 0 0 1-1-1V2.5a1 1 0 0 1 1-1z"/></svg>'
};
/* ---------- Tonight → Tomorrow: two halves, each driven by a weather-event system ----------
   Every half looks at its own hours (tonight: now until 6am; tomorrow: 6am to 10pm) and picks the event that matters most:
   thunderstorms, snow, heavy rain, rain or showers (with when), drizzle, fog, gales or wind, heat, frost or cold, then
   clear / partly cloudy / cloudy. The event sets that half's colours, icon, words and effect (rain, snow, stars, fog).
   Umbrella: a blue umbrella badge in the corner of the half that needs it, with the hours ("7–10am"); a faint outlined one
   means "maybe" (30–49%); no badge means it's dry. */
const hlab=h=>(h%12||12)+(h<12?'am':'pm');
/* the one extra thing worth knowing for each half (never the umbrella: the badge does that) */
const stkGlass=()=>{const t=$('tmo');if(t)t.classList.toggle('gl',LS.g('stkGlass','1')==='1')};stkGlass();
rotor('tmo','tb','tmdt',stPage,12000,{tr:'tr-stack',time:()=>$('tmo').classList.contains('gl')?1000:680,
  key:it=>it.t+'|'+(it.id||''),tx:stTx,fit:stFit,dress:stkDress,tone:stkTone,rest:stkRest,dots:stkDots,prep:stPrep,ready:stPrep,round:()=>{if(RT.tmo.items.some(x=>x.t==='yt'))YTR.rd++;return stItems()},
  len:(it,base)=>it&&it.t==='yt'?ytLen(it,base):0,dwell:it=>it&&it.t==='sp'?6e4:it&&it.t==='cal'&&stX().calSoon?3e4:0});
/* the change inside one widget: '' = a different widget, so the whole card swaps */
function stTx(a,b){RT.tmo.dir=a&&b&&a.t==='sp'&&b.t!=='sp'?-1:1;   /* music comes up from below; when it stops the stack scrolls back the other way */
  if(!a||!b||a.t!==b.t)return '';
  if(a.t==='yt')return a.id===b.id?'':a.ch===b.ch?'flip':'chan';   /* same channel: its thumbnail turns over; another channel: it slides across */
  if(a.t==='rte')return a.s===b.s?'':'board';                       /* the next alert: the words turn like a departure board */
  if(a.t==='sp')return a.id===b.id?'':'song';return ''}
/* a new page is measured once, before it moves */
function stFit(it){if(it.t==='yt')ytFit();else if(it.t==='rte')rteFit();else if(it.t==='sp')spdFit();else if(it.t==='hol'||it.t==='lve'||it.t==='wash'||it.t==='cal'||it.t==='mail')stxFit();else if(it.t==='wsh'||it.t==='clash'||it.t==='tom'||it.t==='care')smFit()}
function stPrep(it){if(!it||it.t!=='yt')return true;const v=ytBy(it.id);return !v||(picReady(v.av),picReady(v.th))}
/* ---------- Smart stack: the slot under the bus card ----------
   Music that's playing (Spotify, any device) comes first. In the morning commute the bus card takes the slot.
   Otherwise it shows whichever card is useful right now: bin night, washing weather (Thursday to Sunday, or the whole week round a wet weekend), a new video.
   Nothing useful: the bus card takes the slot. */
const STK={on:''};
function stItems(){const m=$('app'),dp=m&&m.dataset.dp,X=typeof stX==='function'?stX():{};
  /* music keeps the slot to itself, except for a wash that's running, an event in the next 15 minutes or a clash in the next hour */
  if(SP.now&&pgOn('tmo','sp'))return[{t:'sp',id:SP.now.id,s:SP.now.id+'|'+SP.now.sh+SP.now.rp+SP.now.dev}].concat(X.wsh?[X.wsh]:[],X.calSoon?[X.cal]:[],X.clashSoon?[X.clash]:[]);
  if(dp==='am')return[];const it=[];
  if(X.wsh)it.push(X.wsh);if(X.calSoon)it.push(X.cal);   /* a wash you started, then an event about to start, go first */
  if(X.clash)it.push(X.clash);if(X.tom)it.push(X.tom);
  const b=pgOn('tmo','bin')&&!(typeof NOW!=='undefined'&&NOW.bins)&&!X.tomBins&&binInfo();if(b)it.push({t:'bin',s:JSON.stringify(b)});
  const w=pgOn('tmo','wash')&&!X.wsh&&washInfo();if(w)it.push({t:'wash',s:JSON.stringify(w)});
  /* network watch: a timetable change or planned disruption on your routes in the next week */
  const nt=pgOn('tmo','net')&&typeof netItems==='function'?netItems():[];nt.slice(0,3).forEach(x=>it.push({t:'rte',id:x.k+'|'+(x.r||'')+'|'+(x.t||x.ti)+'|'+(x.w||x.n||''),s:JSON.stringify(x)}));
  const ca=careInfo();if(ca)it.push({t:'care',s:JSON.stringify(ca)});   /* something only you can fix (care.js) */
  /* new videos: one page per video (the newest three this week), so the stack really pages through them */
  /* Day off (14 days or less), Up next, Inbox: each only while it has something to say (stackx.js) */
  if(X.hol)it.push(X.hol);if(X.lve)it.push(X.lve);if(X.cal&&!X.calSoon)it.push(X.cal);if(X.mail)it.push(X.mail);
  /* YouTube gets ONE slot a round, like every other widget (owner, 20 Dec 2026: it once held the stack most of the time) */
  if(pgOn('tmo','yt'))ytSlot().forEach(v=>it.push({t:'yt',id:v.id,ch:v.ch,s:v.t+'|'+(Date.now()-v.ts<6*36e5?1:0)}));
  return it}
/* YouTube's slot (owner, 23 Dec 2026): two channels a round, up to two videos each: the first channel's video, a flip to its next one,
   a channel change, that channel's video and its next, then the stack moves on. The next round brings the next two channels, and a
   channel that comes round again shows its next two videos. With a single channel: up to three of its videos */
const YTR={rd:0};   /* which round of the stack we're on */
function ytSlot(){const C=ytChans(),n=C.length,out=[];if(!n)return out;if(n===1)return C[0].v.slice(0,3);
  for(let j=0;j<2;j++){const q=YTR.rd*2+j,V=C[q%n].v,o=Math.floor(q/n)*2;for(let k=0;k<Math.min(2,V.length);k++){const v=V[(o+k)%V.length];if(!out.includes(v))out.push(v)}}return out}
/* time per video: a little over half a page each, so four videos take about as long as two other widgets; a lone video gets a page and a bit */
const ytLen=(it,base)=>{const n=((RT.tmo&&RT.tmo.items)||[]).filter(x=>x.t==='yt').length;return Math.round(base*(n>2?.6:n>1?2/3:1.25))};
function tmRender(){const m=$('app');if(!m||!$('tb'))return;const it=stItems(),k=it.map(x=>x.t).join(',');
  const st0=m.dataset.st||'';if(it.length){m.dataset.st=k;const r=RT.tmo,cur=r.items[r.i],K=r.o.key,f=safe('Smart stack',()=>stFocus(it));
    /* music brings itself forward; when it stops, the stack goes back to the page it covered (owner, 23 Dec 2026) */
    if(cur&&cur.t!=='sp'&&it[0].t==='sp')STK.was=K(cur);const b=cur&&cur.t==='sp'&&it[0].t!=='sp'?Math.max(0,it.findIndex(x=>K(x)===STK.was)):null;
    if(f)setItems('tmo',it,1,f.i,f.hold);else setItems('tmo',it,1,b)}else{delete m.dataset.st;settle('tmo',1);RT.tmo.items=[];RT.tmo.s=RT.tmo.h='';$('tb').innerHTML=''}
  if(!!st0!==!!(m.dataset.st||'')&&(m.style.gridTemplateAreas||m.hasAttribute('data-nobus')))areasFix();   /* the layout's areas changed under a rewritten template */
  /* the bus card only goes compact when the stack is showing something; when it fills the slot it's the full card (same as mornings) */
  const bus=$('bus'),quiet=m.dataset.dp!=='am'&&!!k;if(bus&&bus.classList.contains('quiet')!==quiet){bus.classList.toggle('quiet',quiet);safe('Bus card',busDraw)}
  if(STK.on!==(k?'1':'')){STK.on=k?'1':'';areasFix();setTimeout(()=>{refitAll();safe('Bus card',bNote)},120)}}
const tmRenderTx=()=>{const was=$('app').dataset.st||'';const k=stItems().map(x=>x.t).join(',');if(!!was!==!!k)layoutTx(tmRender);else tmRender()};
function stPage(it){const s=$('tmo');s.dataset.pg=it.t;delete s.dataset.split;
  return it.t==='sp'?spPage():it.t==='bin'?binPage(binInfo()):it.t==='wash'?washPage(washInfo()):it.t==='rte'?rtePage(JSON.parse(it.s||'null')):it.t==='yt'?ytPage(ytBy(it.id)):
    it.t==='hol'?holPage(holInfo()):it.t==='lve'?lvPage(lvInfo()):it.t==='cal'?calPage(calInfo()):it.t==='mail'?mailPage(mailInfo()):it.t==='wsh'?wshPage(wshInfo()):it.t==='clash'?clashPage(clashInfo()):it.t==='tom'?tomPage(tomInfo()):it.t==='care'?carePage(careInfo()):''}
const stBg=(a,b)=>{const s=$('tmo');s.style.setProperty('--t1',a);s.style.setProperty('--t2',b)};
const nowDow=()=>new Date(F5.format(new Date())+'T12:00:00Z').getUTCDay();

/* Bins: the evening before collection (from 4pm) and the morning of it (until 10am). Rubbish every week, recycling every week or
   every second week, counted from a date it was collected. Auckland Council bins: dark body, red lid rubbish, yellow lid recycling. */
/* Bins (Auckland kerbside): rubbish (red lid), recycling (yellow), food scraps (lime caddy) and an optional garden bin
   (green). Each can be every week, every second week (or every 4 weeks for garden), worked out from a date it was collected. */
const BINS=[{k:'rub',n:'Rubbish',lid:'#d7332f',lid2:'#a8201d'},{k:'rec',n:'Recycling',lid:'#f3c300',lid2:'#c99700'},{k:'food',n:'Food scraps',lid:'#8cc83c',lid2:'#5f9a22',caddy:1},{k:'gar',n:'Garden',lid:'#2f8a45',lid2:'#1d5e2e'}];
const binEvery=(k,day)=>{const f=+LS.g('binF_'+k,k==='rec'?'2':k==='rub'?'1':'0');if(!f)return false;if(f===1)return true;
  const anc=LS.g(k==='rec'?'binRecDate':'binA_'+k,'');if(!anc)return true;const wk=Math.round((Date.parse(day)-Date.parse(anc))/6048e5);return ((wk%f)+f)%f===0};
/* Auckland Council: a collection on or after a public holiday is one day later that week. Its exceptions (28 Dec 2026 is one) are in
   glanceos.json "bins.asUsual". binFor(ds, weekday) = the normal date of the collection that happens on ds, or '' */
const binLate=ds=>{const w=(new Date(ds+'T12:00:00Z').getUTCDay()+6)%7;for(let i=0;i<=w;i++){const x=dsAdd(ds,-i);if((w-i)<5&&isHoliday(x)&&!arr(GOS.binUsual).includes(x))return true}return false};
const binFor=(ds,d)=>{const y=dsAdd(ds,-1),dw=x=>new Date(x+'T12:00:00Z').getUTCDay();return dw(ds)===d&&!binLate(ds)?ds:dw(y)===d&&binLate(y)?y:''};
function binInfo(){const d=+LS.g('binDay','-1');if(!(d>=0))return null;const m=nowMin(),d0=dsNow(0),d1=dsNow(1),a=binFor(d0,d),b=binFor(d1,d);
  const when=a&&m<600?(m<420?'early':'today'):b&&m>=960?'tonight':'';if(!when)return null;
  if(LS.g('binF_rec')==null&&LS.g('binRec'))LS.s('binF_rec',LS.g('binRec'));   /* older setting */
  const day=when==='tonight'?b:a,late=day!==(when==='tonight'?d1:d0);   /* the day it is normally due, which is what the fortnights count from */
  const L=BINS.filter(b=>+LS.g('binF_'+b.k,b.k==='rec'?'2':b.k==='rub'?'1':'0')>0).map(b=>({...b,out:binEvery(b.k,day)}));
  return L.some(b=>b.out)?{when,L,...(late?{late}:{})}:null}
/* a bin drawn properly: ground shadow, a tapered body with side shading and ribs, a lid with a lip, hinge and
   handle, and a printed label with the bin's own symbol. The food caddy is its own small shape. */
const BSYM={rub:'<path d="M-5 -3.5h10l-1 9.5h-8z" fill="#fff"/><path d="M-6.5 -5.5h13" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M-2 -7h4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  rec:'<g fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5.6-1.6A6 6 0 0 0-4.6-3.6"/><path d="M-5.6 1.6A6 6 0 0 0 4.6 3.6"/><path d="M-4.9-6.6-4.6-3.6-1.6-3.9M4.9 6.6 4.6 3.6 1.6 3.9"/></g>',
  food:'<path d="M0-3.5c-3.8-2.6-7.4.4-6.4 4.4.8 3.2 3.4 5.6 6.4 4.4 3 1.2 5.6-1.2 6.4-4.4 1-4-2.6-7-6.4-4.4z" fill="#fff"/><path d="M0-3.5c0-2 .8-3.4 2.4-4.2" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none"/>',
  gar:'<path d="M-5.5 5.5C-6 -2 -.5-6.5 6-6.5 6 1-1 6.5-5.5 5.5z" fill="#fff"/><path d="M-5.5 5.5 2.5-2.5" stroke="rgba(0,0,0,.35)" stroke-width="1.6" stroke-linecap="round"/>'};
const binSvg=(b,on)=>{const id='bn'+b.k;
  if(b.caddy)return '<svg class="bnb bnc'+(on?'':' gh')+'" viewBox="0 0 64 96"><defs><linearGradient id="'+id+'b" x1="0" x2="1"><stop offset="0" stop-color="#3d434d"/><stop offset=".5" stop-color="#2a2f37"/><stop offset="1" stop-color="#1a1d22"/></linearGradient><linearGradient id="'+id+'l" y2="1"><stop offset="0" stop-color="'+b.lid+'"/><stop offset="1" stop-color="'+b.lid2+'"/></linearGradient></defs>'+
    '<ellipse cx="32" cy="91" rx="22" ry="3.2" fill="rgba(0,0,0,.35)"/><path d="M13 50h38l-3 36.5a4 4 0 0 1-4 3.5H20a4 4 0 0 1-4-3.5z" fill="url(#'+id+'b)"/><path d="M17 58h30M17.6 66h28.8" stroke="rgba(255,255,255,.06)" stroke-width="1.6"/>'+
    '<path d="M18 46c0-10 28-10 28 0" fill="none" stroke="#2a2f37" stroke-width="3.2" stroke-linecap="round"/><rect x="10" y="44" width="44" height="9" rx="3" fill="url(#'+id+'l)"/><rect x="10" y="44" width="44" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>'+
    '<g transform="translate(32 71)"><rect x="-9.5" y="-9.5" width="19" height="19" rx="5" fill="'+b.lid2+'"/>'+BSYM[b.k]+'</g></svg>';
  return '<svg class="bnb'+(on?'':' gh')+'" viewBox="0 0 64 96"><defs><linearGradient id="'+id+'b" x1="0" x2="1"><stop offset="0" stop-color="#424852"/><stop offset=".35" stop-color="#30353d"/><stop offset=".75" stop-color="#23272e"/><stop offset="1" stop-color="#181b20"/></linearGradient>'+
    '<linearGradient id="'+id+'l" y2="1"><stop offset="0" stop-color="'+b.lid+'"/><stop offset="1" stop-color="'+b.lid2+'"/></linearGradient></defs>'+
    '<g transform="translate(0 5)"><ellipse cx="32" cy="86" rx="24" ry="3.2" fill="rgba(0,0,0,.38)"/>'+
    '<path d="M9 17h46l-4.4 63.5a4.5 4.5 0 0 1-4.5 4.2H17.9a4.5 4.5 0 0 1-4.5-4.2z" fill="url(#'+id+'b)"/>'+
    '<path d="M14.4 24.5h35.2l-.6 9H15z" fill="rgba(255,255,255,.05)"/><path d="M15.4 40h33.2M15.9 48h32.2M16.4 56h31.2" stroke="rgba(255,255,255,.05)" stroke-width="1.4"/>'+
    '<path d="M11 18.2 15 80.8" stroke="rgba(255,255,255,.08)" stroke-width="1.2"/>'+
    '<rect x="5" y="9" width="54" height="10.5" rx="3.5" fill="url(#'+id+'l)"/><rect x="5" y="9" width="54" height="3.4" rx="1.7" fill="rgba(255,255,255,.34)"/><rect x="7" y="18" width="50" height="2" rx="1" fill="rgba(0,0,0,.22)"/>'+
    '<rect x="18" y="3.6" width="28" height="7" rx="3" fill="url(#'+id+'l)"/><rect x="21" y="5.2" width="22" height="2" rx="1" fill="rgba(255,255,255,.3)"/>'+
    '<g transform="translate(32 47)"><rect x="-10.5" y="-10.5" width="21" height="21" rx="5.5" fill="'+b.lid2+'"/><rect x="-10.5" y="-10.5" width="21" height="7" rx="5.5" fill="rgba(255,255,255,.12)"/>'+BSYM[b.k]+'</g>'+
    '</g></svg>'};
/* Network watch card ("Your routes"): a light card in the Leave now tile's family. Auckland Transport's own language for the icons
   (yellow roundel = public transport mode, the GlanceOS bus inside), the route as an AT-blue chip, a tag chip that says what kind of
   change it is, then the plain detail. Short stack: the soonest change. Tall stack: up to three, each on its own row. */

/* calendar badge, like the Calendar app's icon: weekday band, big day number, month (or the start time for a disruption) */

/* ---------- Your routes (owner picked E "stop by stop", AT blue, 16 Dec 2026) ----------
   One stack page per change on your routes (up to three). Left: the route, a status label sized by how bad it is, what's
   happening and when. Right: your trip drawn upright, like TfL Go's journey view: your stop at the top, where you get off at
   the bottom, and what changed between them, drawn the way Transit, Citymapper and the TTC draw it: the bus's real path solid
   in AT blue, the stretch it skips dashed, an ✕ on a skipped or closed stop. The drawing is made at the box's real size and
   every label is measured, sized and wrapped to fit, so nothing on the line is ever drawn outside its box. */
const netRoutes=()=>String(cfg().routes||'').split(',').map(z=>z.trim().toUpperCase()).filter(Boolean).slice(0,3);
const netPlace=t=>{t=String(t||'').split(/,|\s+-\s+|\s+between\s+|\s+from\s+/i)[0].replace(/\bStreet\b/g,'St').replace(/\bRoad\b/g,'Rd').replace(/\bAvenue\b/g,'Ave').replace(/\bWest\b/g,'W').replace(/\s+(is |will be |are )?closed\b.*$/i,'').replace(/^(the|a)\s+/i,'').trim();return t.length>2&&t.length<=32?t:''};
const netWhen=x=>x.live?'On now':String(x.w||'').replace(', ',' · ');
const RTE={AT:'#0A7CBB',NAVY:'#03192E',MU:'#4D6170',YEL:'#F9EA07',RED:'#C8102E',PALE:'#9CC3DA'};
const rteKind=x=>x.k==='tt'?(x.ph?'hol':'tt'):x.ms?'mine':x.kd==='Detour'?'det':x.kd==='Stop closed'?'skip':x.kd==='Cancelled'?'cx':x.kd==='Roadworks'?'works':'dis';
/* status label: [words, text colour, fill]: yellow = the bus still runs but differently, red = no bus where you'd expect one */
const RTEC={det:['Detour',RTE.NAVY,RTE.YEL],skip:['Stop skipped',RTE.NAVY,RTE.YEL],works:['Roadworks',RTE.NAVY,RTE.YEL],dis:['Disruption',RTE.NAVY,RTE.YEL],
  mine:['Stop closed',RTE.RED,'#FDE7EA'],cx:['Cancelled',RTE.RED,'#FDE7EA'],tt:['Timetable',RTE.NAVY,'#E4EEF5'],hol:['Holiday timetable',RTE.NAVY,'#E4EEF5']};
function rteText(x){const k=rteKind(x),pl=netPlace(x.pl),r=(x.rs&&x.rs.length?x.rs:x.r?[x.r]:[]).join(' and ');
  const h=k==='det'?(pl?'Detour around '+pl:'Detour on the '+(r||'bus')):k==='mine'?'Your stop is closed':k==='skip'?(pl?pl+' is skipped':'A stop is skipped')
    :k==='cx'?(x.ti||'Trips cancelled'):k==='tt'||k==='hol'?(x.ti||x.t||'Timetable change'):(x.ti||x.t||'Disruption');
  const fact=k==='tt'||k==='hol'?(x.x||''):(x.x&&x.x!==h&&!h.includes(x.x)?x.x:'');
  return{k,h,when:netWhen(x),fact,pl}}
function rtePage(x){if(!x)return '';stBg('#fffffff7','#f3f7faf7');const t=rteText(x),c=RTEC[t.k],R=(x.rs&&x.rs.length?x.rs:x.r?[x.r]:netRoutes().slice(0,1)).slice(0,2);
  const T={k:t.k,st:(stopPos&&stopPos.name)||'Your stop',end:(typeof OFF!=='undefined'&&!(OFF.rows&&(IS.busAll||[]).length&&!IS.busAll.some(offFor))&&OFF.name)||((IS.bus||[])[0]&&IS.bus[0].head?shortHead(IS.bus[0].head):'')||'Town',pl:t.pl};
  RTE.d=T;
  return '<div class="stc rte" data-k="'+t.k+'"><div class="rtel"><div class="rtec">'+R.map(r=>'<span class="rtes">'+esc(r)+'</span>').join('')+'<span class="rtst" style="color:'+c[1]+';background:'+c[2]+'">'+esc(c[0])+'</span></div>'
    +'<b class="rteh">'+esc(t.h)+'</b><span class="rtew">'+esc(t.when)+'</span>'+(t.fact?'<span class="rtef">'+esc(t.fact)+'</span>':'')+'</div>'
    +'<div class="rted" role="img" aria-label="'+esc(t.h+'. '+t.when)+'"></div>'
    +'<div class="rtfull" hidden><b>'+esc(x.k==='al'?x.t:t.h)+'</b><span class="rtew">'+esc(t.when)+'</span>'+(x.dd&&x.dd!==x.t?'<p>'+esc(x.dd)+'</p>':t.fact?'<p>'+esc(t.fact)+'</p>':'')+'</div></div>'}
/* tap a route card: AT's whole text over the card (owner, 16 Dec 2026), the stack holds still for a minute; tap again to close.
   Long text steps down to 15px, then is cut at the last whole sentence that fits (the full text is never needed from 5 ft) */
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('#tmo .stc.rte');if(!c)return;const f=c.querySelector('.rtfull');if(!f)return;
  const open=f.hidden;f.hidden=!open;c.classList.toggle('full',open);RT.tmo.at=open?Date.now()+6e4:Date.now();
  if(open){const p=f.querySelector('p');if(p){p.style.fontSize='';let fs=parseFloat(getComputedStyle(p).fontSize);while(f.scrollHeight>f.clientHeight+1&&fs>15){fs-=1;p.style.fontSize=fs+'px'}
    if(f.scrollHeight>f.clientHeight+1){const S=p.textContent.match(/[^.!?]+[.!?]*\s*/g)||[p.textContent];while(S.length>1&&f.scrollHeight>f.clientHeight+1){S.pop();p.textContent=S.join('').trim()}
      if(f.scrollHeight>f.clientHeight+1)p.hidden=true}}
    const b=f.querySelector('b');let bs=20;b.style.fontSize='';while(f.scrollHeight>f.clientHeight+1&&bs>15){bs-=1;b.style.fontSize=bs+'px'}}});
/* the left column: the headline steps down (never below 20px), then the extra fact goes, so nothing in it is ever cut */
function rteFit(){const c=document.querySelector('#tmo .fi:not(.out) .stc.rte');if(!c)return;const L=c.querySelector('.rtel'),h=c.querySelector('.rteh'),f=c.querySelector('.rtef');
  c.classList.remove('nod');h.style.fontSize='';if(f){f.hidden=false;f.style.fontSize=''}let s=parseFloat(getComputedStyle(h).fontSize),k=0;
  while(L.scrollHeight>L.clientHeight+1&&s>20&&k++<30){s-=1;h.style.fontSize=s+'px'}
  if(f&&L.scrollHeight>L.clientHeight+1)f.hidden=true;
  while(L.scrollHeight>L.clientHeight+1&&s>17&&k++<50){s-=1;h.style.fontSize=s+'px'}
  /* still too tight (narrow portrait stacks): the drawing steps aside and the words take the whole card */
  if(L.scrollHeight>L.clientHeight+1){c.classList.add('nod');h.style.fontSize='';s=parseFloat(getComputedStyle(h).fontSize);k=0;while(L.scrollHeight>L.clientHeight+1&&s>17&&k++<40){s-=1;h.style.fontSize=s+'px'}}
  rteDraw()}
/* labels: measured with the page's own font; a label too wide steps down to 15px, then breaks onto a second line */
const RTEM=(()=>{try{return document.createElement('canvas').getContext('2d')}catch(e){return null}})();
function rteLabel(t,maxW,fs,w){t=String(t||'');const m=(s,f)=>{if(!RTEM)return s.length*f*.58;RTEM.font=w+' '+f+'px Inter, sans-serif';return RTEM.measureText(s).width};
  for(let f=fs;f>=15;f--)if(m(t,f)<=maxW)return{f,L:[t]};
  const W=t.split(' ');for(let f=fs;f>=15;f--){const L=[];let cur='';W.forEach(x=>{const n=cur?cur+' '+x:x;if(m(n,f)<=maxW||!cur)cur=n;else{L.push(cur);cur=x}});L.push(cur);if(L.length<=2&&L.every(l=>m(l,f)<=maxW))return{f,L}}
  /* still too long at 15px on two lines: a third line at 15px (nothing on the dashboard goes under 15px); only a single word too
     long for the box steps smaller, so no word is ever cut */
  const wrap=f=>{const L=[];let cur='';W.forEach(x=>{const n=cur?cur+' '+x:x;if(m(n,f)<=maxW||!cur)cur=n;else{L.push(cur);cur=x}});L.push(cur);return L};
  const L3=wrap(15);if(L3.every(l=>m(l,15)<=maxW))return{f:15,L:L3};
  for(let f=14;f>=11;f--){const L=wrap(f);if(L.every(l=>m(l,f)<=maxW))return{f,L}}
  return{f:11,L:wrap(11)}}
function rteDraw(){const h=document.querySelector('#tmo .fi:not(.out) .rted'),T=RTE.d;if(!h||!T||!h.offsetParent)return;const W=Math.round(h.clientWidth),H=Math.round(h.clientHeight);if(W<110||H<110)return;
  const key=W+'x'+H+JSON.stringify(T);if(h.dataset.k===key)return;h.dataset.k=key;
  const A=RTE.AT,N=RTE.NAVY,lw=8,lx=18,top=20,bot=H-20,mid=(top+bot)/2,o=[],lab=lx+24,room=W-lab-4;
  /* pos: 'top' = the first line sits on y (your stop: extra lines hang down), 'bot' = the last line sits on y (where you get off:
     extra lines stack up), otherwise centred on y */
  const txt=(x,y,t,maxW,fs,w,c,anchor,pos)=>{const q=rteLabel(t,Math.max(40,maxW),fs,w),lh=q.f*1.32,n=q.L.length-1,y0=pos==='top'?y:pos==='bot'?y-n*lh:y-n*lh/2;
    return q.L.map((l,i)=>'<text x="'+x.toFixed(1)+'" y="'+(y0+i*lh+q.f*.35).toFixed(1)+'" font-size="'+q.f+'" font-weight="'+w+'" fill="'+c+'"'+(anchor?' text-anchor="'+anchor+'"':'')+'>'+esc(l)+'</text>').join('')};
  const seg=(y1,y2,dash)=>'<path d="M'+lx+' '+y1.toFixed(1)+' V'+y2.toFixed(1)+'" stroke="'+(dash?RTE.PALE:A)+'" stroke-width="'+(dash?5:lw)+'" stroke-linecap="round"'+(dash?' stroke-dasharray="1 9"':'')+' fill="none"/>';
  const ring=(y,big)=>'<circle cx="'+lx+'" cy="'+y.toFixed(1)+'" r="'+(big?9:6)+'" fill="#fff" stroke="'+A+'" stroke-width="'+(big?4:3)+'"/>';
  /* the ✕: a solid disc with a white ring that lifts it off the line, and a bold rounded ✕ */
  const X=(y,c,r)=>{r=r||11;const a=r*.4;return '<circle cx="'+lx+'" cy="'+y.toFixed(1)+'" r="'+(r+2.5)+'" fill="#fff"/><circle cx="'+lx+'" cy="'+y.toFixed(1)+'" r="'+r+'" fill="'+c+'"/><path d="M'+(lx-a)+' '+(y-a).toFixed(1)+' L'+(lx+a)+' '+(y+a).toFixed(1)+' M'+(lx+a)+' '+(y-a).toFixed(1)+' L'+(lx-a)+' '+(y+a).toFixed(1)+'" stroke="#fff" stroke-width="'+(r*.3).toFixed(1)+'" stroke-linecap="round"/>'};
  const k=T.k;
  if(k==='det'){const ya=top+(bot-top)*.27,yb=top+(bot-top)*.73,bx=Math.min(lx+30,W-8),q=Math.min(16,(yb-ya)/4);
    o.push(seg(top,ya),seg(yb,bot),seg(ya+10,yb-10,1));
    const d='M'+lx+' '+ya.toFixed(1)+' L'+(bx-q)+' '+(ya+q).toFixed(1)+' Q'+bx+' '+(ya+q*2).toFixed(1)+' '+bx+' '+(ya+q*3).toFixed(1)+' L'+bx+' '+(yb-q*3).toFixed(1)+' Q'+bx+' '+(yb-q*2).toFixed(1)+' '+(bx-q)+' '+(yb-q).toFixed(1)+' L'+lx+' '+yb.toFixed(1);
    o.push('<path d="'+d+'" stroke="'+A+'" stroke-width="'+lw+'" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',ring(ya),ring(yb));
    o.push(txt(bx+14,mid,T.pl?'around '+T.pl:'detour',W-bx-18,16,750,N))}
  else if(k==='skip'){o.push(seg(top,mid-14),seg(mid+14,bot),X(mid,N,11),txt(lab,mid,T.pl||'A stop',room,17,700,N))}
  else if(k==='cx'){o.push(seg(top,bot,1))}
  else if(k==='works'||k==='dis'){const r=11;o.push(seg(top,bot),'<rect x="'+(lx-r)+'" y="'+(mid-r).toFixed(1)+'" width="'+r*2+'" height="'+r*2+'" rx="4" transform="rotate(45 '+lx+' '+mid.toFixed(1)+')" fill="'+RTE.YEL+'" stroke="#fff" stroke-width="2.5"/><path d="M'+lx+' '+(mid-5).toFixed(1)+' V'+(mid+1).toFixed(1)+'" stroke="'+N+'" stroke-width="3" stroke-linecap="round"/><circle cx="'+lx+'" cy="'+(mid+5.5).toFixed(1)+'" r="1.8" fill="'+N+'"/>');
    if(T.pl)o.push(txt(lab,mid,T.pl,room,16,700,N))}
  else o.push(seg(top,bot));
  /* your stop at the top (an ✕ when it's the one closed), where you get off at the bottom with the terminus bar */
  o.push(k==='mine'?X(top,RTE.RED,12):ring(top,1),'<path d="M'+(lx-12)+' '+bot.toFixed(1)+' H'+(lx+12)+'" stroke="'+A+'" stroke-width="6" stroke-linecap="round"/>');
  o.push(txt(lab,top,T.st,room,18,800,k==='mine'?RTE.RED:N,'','top'),txt(lab,bot,T.end,room,17,800,N,'','bot'));
  h.innerHTML='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" aria-hidden="true">'+o.join('')+'</svg>'}
addEventListener('resize',()=>requestAnimationFrame(rteFit));
try{new ResizeObserver(()=>requestAnimationFrame(rteFit)).observe($('tb'))}catch(e){}
function binPage(b){if(!b)return '';
  const P={tonight:['#132a4a','#2c2a66'],early:['#b4580c','#e8862a'],today:['#155c3a','#1f8a52']}[b.when];stBg(P[0]+'f4',P[1]+'e6');
  const h=b.when==='tonight'?'Bin night':'Bins today',big=b.when==='tonight'?'Tonight':b.when==='early'?'Out by 7am':'Collection day';
  const out=b.L.filter(x=>x.out),not=b.L.filter(x=>!x.out),nm=x=>x.n.toLowerCase();
  /* short enough to always fit: two bins are named, more are summed up */
  let sub=out.length<=2?out.map((x,i)=>i?nm(x):x.n).join(' + ')+(out.length===1&&not.length?' only':'')+(not.length===1&&out.length<=2?' · '+nm(not[0])+' next time':''):
    !not.length?'All '+out.length+' bins':'All but '+not.map(nm).join(' and ');
  if(b.late)sub+=' · a day later, holiday week';
  return '<div class="stc bin '+b.when+'"><div class="sth">'+h+'</div><div class="stm"><div><div class="stb">'+big+'</div><div class="sts">'+esc(sub)+'</div></div><div class="bns" style="--bn:'+b.L.length+'">'+(b.when==='tonight'?'<svg class="bnm" viewBox="0 0 24 24"><path d="M15.5 3.2a8.6 8.6 0 1 0 5.3 15.1A7.6 7.6 0 0 1 15.5 3.2z" fill="#fff2c4"/></svg>':'')+
    b.L.map(x=>'<figure class="bnf'+(x.out?'':' off')+'">'+binSvg(x,x.out)+'<figcaption>'+esc(x.n.split(' ')[0])+'</figcaption></figure>').join('')+'</div></div></div>'}

/* Washing: Thursday afternoon to Sunday afternoon. Each day is scored from its 9am-4pm forecast: rain chance, humidity,
   cloud and a breeze (which helps). Thursday/Friday: the better of Saturday and Sunday (Friday is a work day, owner 19 Dec 2026). Saturday/Sunday: today, and until when. */
const washScore=x=>Math.max(0,Math.min(100,Math.round(100-1.1*x.p-Math.max(0,x.hu-60)*1.6-Math.max(0,x.cc-50)*.35+Math.min(x.w,25)*.6-Math.max(0,x.w-40)*1.5)));
const washLab=s2=>s2>=75?['Great drying','great']:s2>=55?['Good drying','good']:s2>=35?['Slow drying','slow']:['Not a washing day','poor'];
const windW=w=>w<8?'still':w<20?'light breeze':w<35?'breezy':'windy';
function washInfo(){const W=IS.W;if(!W||!W.dd)return null;const dow=nowDow(),m=nowMin(),wk=washWeek();if(wk)return wk;   /* a wet weekend: the whole week instead (plan.js) */
  const hd=dow>0&&dow<6&&homeDay()&&m<960;   /* a public holiday or leave is a washing day like any other */
  if(!hd&&!((dow===4&&m>=900)||dow===5||dow===6||(dow===0&&m<960)))return null;
  const day=k=>W.dd.find(x=>x.d===dsNow(k)),nm=dt=>new Date(dt+'T12:00:00Z').toLocaleDateString('en-NZ',{timeZone:'UTC',weekday:'long'});
  if(!hd&&(dow===4||dow===5)){const L=(dow===4?[2,3]:[1,2]).map(day).filter(Boolean).map(x=>({n:nm(x.d),s:washScore(x),w:windW(x.w),p:x.p,hu:x.hu}));if(!L.length)return null;
    const best=L.reduce((a,c)=>c.s>a.s?c:a,L[0]);return{mode:'wk',L,best}}
  const t=day(0);if(!t)return null;const sc=washScore(t),hrNow=Math.floor(m/60),H=t.hr.filter(x=>x.hr>=8&&x.hr<=17);
  const dry=x=>x.p<25&&x.hu<82;let until=null;const fut=H.filter(x=>x.hr>=hrNow);
  if(fut.length&&dry(fut[0])){const k=fut.findIndex(x=>!dry(x));until=k<0?null:fut[k].hr}
  if(m>=960)return null;return{mode:'day',s:sc,w:windW(t.w),ws:t.w,hu:t.hu,until,H:H.map(x=>({hr:x.hr,q:dry(x)?(x.hu<65?2:1):0})),hrNow}}
const WSGO='<button type="button" class="wsgo" data-wsh="start">Start a load</button>';   /* the washing timer (smart.js) */
const teeSvg='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.6 3.2 4 5.4a1 1 0 0 0-.5 1.2l1 3a1 1 0 0 0 1.3.6l1.2-.5V19a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 19v-9.3l1.2.5a1 1 0 0 0 1.3-.6l1-3a1 1 0 0 0-.5-1.2l-4.6-2.2a3.6 3.6 0 0 1-6.8 0z"/></svg>';
function washPage(w){if(!w)return '';if(w.d7)return washWkPage(w);const sc=w.mode==='wk'?w.best.s:w.s,lb=washLab(sc);
  const P={great:['#121a33','#1d2a52'],good:['#2f86d8','#58b4f0'],slow:['#5d6f85','#8597ad'],poor:['#2a3445','#46546a']}[lb[1]];   /* great: the same warm orange, deeper and softer so it sits with the page instead of glaring */stBg(P[0]+'f4',P[1]+'e6');
  if(w.mode==='wk'){const L=w.L;
    return '<div class="stc wash '+lb[1]+'"><div class="sth">'+teeSvg+'Washing this weekend'+WSGO+'</div><div class="stm"><div><div class="stb">'+(w.best.s>=55?esc(w.best.n):'Indoors')+'</div><div class="sts">'+(w.best.s>=55?lb[0]+' · '+w.best.w:'No good drying days')+'</div></div>'+
      '<div class="wdy">'+L.map(x=>'<div class="'+(x===w.best&&x.s>=55?'on':'')+'"><i style="--h:'+Math.max(8,x.s)+'%"></i><small>'+x.n.slice(0,3)+'</small></div>').join('')+'</div></div>'+
      /* tall card: each day as its own row, so the best one reads from across the room */
      '<div class="wrows">'+L.map(x=>{const l=washLab(x.s);return '<div class="'+(x===w.best&&x.s>=55?'on ':'')+l[1]+'"><b>'+esc(x.n)+'</b><span class="wbar"><i style="width:'+Math.max(6,x.s)+'%"></i></span><em>'+l[0].replace(' drying','').replace('Not a washing day','Indoors')+'</em></div>'}).join('')+'</div></div>'}
  const sub=sc<35?'Rain or damp most of the day':(w.until!=null?'Dry until '+hlab(w.until):'Dry all day')+' · '+w.w;
  /* the best stretch still ahead: the longest run of drying hours from now */
  let best=null;if(sc>=35){let a=null;w.H.forEach((x,i)=>{const ok=x.q>0&&x.hr>=w.hrNow;if(ok&&a==null)a=i;if((!ok||i===w.H.length-1)&&a!=null){const e=ok?i:i-1;if(!best||e-a>best[1]-best[0])best=[a,e];a=null}})}
  const bw=best?hlab(w.H[best[0]].hr)+' – '+hlab(w.H[best[1]].hr+1):'';
  const tl=sc<35?'':'<div class="wtl"><div class="wtb">'+w.H.map(x=>'<i class="q'+x.q+(x.hr<w.hrNow?' past':'')+(x.hr===w.hrNow?' now':'')+'"></i>').join('')+'</div><div class="wtt">'+w.H.map(x=>'<small>'+(x.hr%2===0?hlab(x.hr):'')+'</small>').join('')+'</div></div>';
  return '<div class="stc wash '+lb[1]+'"><div class="sth">'+teeSvg+'Washing today'+(bw?'<span class="wbest">Best '+bw+'</span>':'')+WSGO+'</div><div class="stm"><div><div class="stb">'+lb[0]+'</div><div class="sts">'+sub+'</div></div>'+
    (sc<35?'':'<div class="whr">'+w.H.map(x=>'<i class="q'+x.q+(x.hr<w.hrNow?' past':'')+'"></i>').join('')+'<small>8am</small><small>5pm</small></div>')+'</div>'+tl+
    '<div class="wchs">'+(w.ws!=null?'<span>'+w.ws+' km/h</span>':'')+(w.hu!=null?'<span>Humidity '+w.hu+'%</span>':'')+WSGO+'</div></div>'}

/* New videos: from data/yt.json (the GitHub Action reads the channels' public feeds and measures each thumbnail's colour) */
const YT={v:[],t:0};
async function ytLoad(){if(Date.now()-YT.t<9e5)return;YT.t=Date.now();try{const r=await fetch(DATA+'yt.json?t='+Math.floor(Date.now()/6e4),{cache:'no-cache'});if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();YT.v=AR(j.v);YT.bad=netOld(r)?1:0;D['new videos']=YT.v.length+' recent';tmRenderTx()}catch(e){YT.bad=1;D['new videos']='failed: '+e.message}if(YT.bad)YT.t=Date.now()-9e5+12e4}   /* a failed read is tried again in 2 minutes, not 15 */
/* what counts as recent: the main channels' newest within 4 days (then the rest of that week too), transit channels within 7 days */
const ytG=v=>v&&v.g==='transit'?'transit':'main',ytWin=g=>(g==='transit'?7*24:96)*36e5,ytBy=id=>YT.v.find(v=>v&&v.id===id);
/* the channels with something recent, newest first, each with up to four videos (newest first). A group (main, transit) shows while
   its newest video is inside its window */
function ytChans(){const now=Date.now(),out=[];['main','transit'].forEach(g=>{const V=YT.v.filter(v=>v&&v.id&&v.th&&ytG(v)===g&&now-v.ts<7*864e5).sort((a,b)=>b.ts-a.ts);
    if(!V.length||now-V[0].ts>=ytWin(g))return;const M=new Map();V.forEach(v=>{const L=M.get(v.ch)||[];if(L.length<4)L.push(v);M.set(v.ch,L)});M.forEach((v,ch)=>out.push({ch,g,v}))});return out}
/* New video: the newest video on top of the two before it, fanned like a hand of cards (so you can see there's more
   than one), on a dark card that sits with the bus and Valorant cards. The title and channel are the top video's. */
/* a long title in the short card (owner, 16 Dec 2026: no "…"): the thumbnails make room, first smaller, then out of the way */
function ytFit(){const c=document.querySelector('#tmo .fi:not(.out) .stc.yt'),t=c&&c.querySelector('.ytt');if(!t||!t.offsetParent)return;c.classList.remove('ytlong','ytlong2');noCut(c);
  for(const k of ['ytlong','ytlong2'])if(t.scrollHeight>t.clientHeight+2){c.classList.add(k);noCut(c)}}
addEventListener('resize',()=>requestAnimationFrame(ytFit));
/* YouTube's own mark (official path from the YouTube brand files, via simple-icons; YouTube red #FF0000), white play inside */
const YTLOGO='<svg viewBox="0 0 24 24" aria-label="YouTube" role="img"><path fill="#fff" d="M9.545 15.568V8.432L15.818 12z"/><path fill="#FF0000" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>';
function ytPage(v){if(!v)return '';const g=ytG(v);stBg(g==='transit'?'#132640f4':'#1b1f2bf4',g==='transit'?'#0c1a2ce6':'#10131be6');
  /* behind it: the same channel's other recent videos */
  const L=(ytChans().find(c=>c.ch===v.ch)||{v:[v]}).v,i=Math.max(0,L.indexOf(v)),D3=L.slice(i).concat(L.slice(0,i)).slice(0,3),fresh=Date.now()-v.ts<6*36e5;
  const card=(x,k)=>'<div class="ytk k'+k+'"><img src="'+esc(x.th)+'" alt="" decoding="'+(k?'async':'sync')+'">'+(k===0?'<span class="ytp">'+YTLOGO+'</span>':'')+'</div>';
  return '<div class="stc yt"><div class="ytl"><div class="ytm">'+(v.av?'<img class="yta" src="'+esc(v.av)+'" alt="" decoding="async">':'<i class="yta"></i>')+'<b>'+esc(v.ch)+'</b>'+(fresh?'<em>New</em>':'')+(g==='transit'?'<i class="ytg">'+TI.bus+'Transit</i>':'')+'</div>'+
    '<div class="ytt">'+esc(v.t)+'</div>'+   /* no "4d ago" line (owner, 20 Dec 2026): the room goes to the title; "New" still marks a fresh one */
    '</div>'+   /* no dots of its own: the stack's side dots show which video this is (one dot per video, grouped) */
    '<div class="ytd n'+D3.length+'">'+D3.map(card).reverse().join('')+'</div></div>'}

