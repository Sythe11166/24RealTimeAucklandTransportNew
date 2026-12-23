/* ---------- Needs you (24 Dec 2026): the page looks after itself for a year, and says so when it can't ----------
   Most trouble mends itself (a dropped connection, one bad answer), so nothing is said about it here. A thing only its owner can fix is:
   a refused key, a sign-in that ran out, a route that left the timetable, the data loop stopped. Each has to last most of a day before
   it is said, in one card that names the fix, and it goes by itself once fixed. LS care {what: {s: first seen, l: last seen}} */
const CARE={m:(()=>{try{const o=JSON.parse(LS.g('care','{}'));return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch(e){return{}}})(),lasts:20*36e5};
function careNote(k,bad,t){const now=Date.now(),q=CARE.m[k],o=q&&q.l<=now+6e4?q:null;if(!bad){if(q){delete CARE.m[k];LS.s('care',JSON.stringify(CARE.m))}return}
  if(o&&(t||now)-o.l<18e5)return;CARE.m[k]={s:o&&now-o.l<3*864e5?o.s:t||now,l:t||now};LS.s('care',JSON.stringify(CARE.m))}
const careUp=k=>{const o=CARE.m[k];return !!(o&&o.l-o.s>=CARE.lasts&&Date.now()-o.l<2*864e5)};
/* Spotify ends every sign-in six months after you agreed (its rule since July 2026), however often it is refreshed. The first sign-in here
   was on 9 Dec 2026, so that is the start for one made before its date was kept */
const spEnds=()=>LS.g('spRt')?(+LS.g('spSince','0')||Date.UTC(2026,11,9))+182*864e5:0;
function careInfo(){const L=[],c=cfg(),d=t=>new Date(t).toLocaleDateString('en-NZ',{day:'numeric',month:'short',timeZone:TZ}).replace('.',''),m=nowMin(),e=spEnds(),
    rt=String(c.routes||'').toUpperCase().split(/[,\s]+/).filter(Boolean);
  if(c.at&&careUp('at'))L.push({k:'key',b:'Bus key expired',s:'Get a new one from AT, then Settings › Connections'});
  if(careUp('stop'))L.push({k:'bus',b:'No buses at your stop',s:'None for a week. Check it in Settings › Bus'});
  else rt.filter(r=>careUp('route:'+r)).forEach(r=>L.push({k:'bus',b:r+' no longer stops',s:'Not in the timetable. Change it in Settings › Bus'}));
  if(LS.g('spGone')&&LS.g('spId'))L.push({k:'key',b:'Spotify signed out',s:'Sign in again in Settings › Connections'});
  else if(e&&e-Date.now()<15*864e5&&m>=1020&&m<1260)L.push({k:'key',b:'Spotify ends '+d(e),s:'Sign in again in Settings › Connections'});   /* two weeks' notice, evenings only */
  if(typeof gbOn==='function'&&gbOn()&&careUp('google'))L.push({k:'key',b:'Google isn’t linked',s:'Calendar and Gmail. Settings › Smart stack'});
  if(c.fh&&careUp('fh'))L.push({k:'key',b:'Stocks key expired',s:'Get a new one from Finnhub, then Settings › Connections'});
  if(careUp('loop'))L.push({k:'loop',b:'Data loop stopped',s:'No news or Valorant. Run it on GitHub, under Actions'});
  else [['valorant','Valorant'],['news','News'],['videos','YouTube']].filter(k=>careUp('feed:'+k[0])).forEach(k=>L.push({k:'loop',b:k[1]+' stopped',s:'Its site has probably changed. The reader needs an update'}));
  if(careUp('store'))L.push({k:'loop',b:'iPad is out of room',s:'Settings may not be kept. Free some storage'});
  return L.length?{L}:null}
/* one thing at a time, the most important first; the rest are counted here and listed in Settings › Diagnostics */
function carePage(k){if(!k)return '';stBg('#ffffff','#ffffff');const x=k.L[0],n=k.L.length-1;
  return '<div class="stc smt one care"><div class="smh"><div class="smx"><span class="sme"><b>Needs you</b>'+(n?'<em>and '+n+' more</em>':'')+'</span><b class="smb wf">'+esc(x.b)+'</b><span class="sms wf wf2">'+esc(x.s.replace(/ › /g,'\u00a0›\u00a0'))+'</span></div>'+smDisc(x.k,x)+'</div></div>'}
/* the data loop's own heartbeat: stopped altogether, or one feed with no good pass */
function careBeat(j){const t=Date.parse(j.t)||0,now=Date.now();if(t&&now-t>3*36e5){careNote('loop',1,t);careNote('loop',1)}else careNote('loop',0);
  for(const k in HBN){const ok=Date.parse((j.ok||{})[k]||'')||0,bad=ok&&now-t<3*36e5&&t-ok>2*864e5;if(bad){careNote('feed:'+k,1,ok);careNote('feed:'+k,1)}else careNote('feed:'+k,0)}}
