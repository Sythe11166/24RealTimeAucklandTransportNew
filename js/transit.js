/* ---------- markets ---------- */
let MKT_OPEN=false,LSTK=0;
function mkt(){
  const p=prt(F3),dow=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),m=(+p.hour%24)*60+ +p.minute,O=570,C=960;
  const f=x=>{x=Math.round(x);const d=Math.floor(x/1440),h=Math.floor(x%1440/60);return (d?d+'d ':'')+(h?h+'h ':'')+(x%60)+'m'};
  let t;MKT_OPEN=dow>0&&dow<6&&m>=O&&m<C;
  if(MKT_OPEN)t='US market closes in '+f(C-m);
  else{let w;if(dow>0&&dow<6&&m<O)w=O-m;else{let n=1,d=(dow+1)%7;while(d===0||d===6){n++;d=(d+1)%7}w=1440-m+(n-1)*1440+O}t='US market opens in '+f(w)}
  IS.mk={open:MKT_OPEN,txt:t,cd:t.replace(/^US market /,''),fr:MKT_OPEN?Math.max(.04,(m-O)/(C-O)):.04};ilRefresh('k');
}
const ETF=['VOO','VEU'];
async function stocks(force){
  const k=cfg().fh;if(!k){ilRefresh('k');return}
  if(!force&&!MKT_OPEN&&LSTK&&Date.now()-LSTK<6e5)return;
  try{
    const qs=await Promise.all(ETF.map(s=>fetch('https://finnhub.io/api/v1/quote?symbol='+s+'&token='+encodeURIComponent(k)).then(r=>{if(!r.ok)throw new Error('Finnhub '+r.status);return r.json()})));
    LSTK=Date.now();srcOk('stocks');IS.qs=ETF.map((s,i)=>({s,q:qs[i]}));IS.qerr='';skSample();skData();IS.qs.forEach(x=>{if(x.q&&Math.abs(x.q.dp)>=1.5){const up=x.q.d>=0;notify('stk-'+x.s+'-'+aklParts().day,{ic:up?'📈':'📉',g:up?GR.up:GR.down,t:x.s+(up?' is up ':' is down ')+Math.abs(x.q.dp).toFixed(2)+'%',b:'$'+x.q.c.toFixed(2)+' · US market '+(IS.mk.open?'open':'closed')},{cool:20*HR})}});
  }catch(e){srcBad('stocks',e.message);IS.qerr=e.message+(e instanceof TypeError?' (blocked)':'')}
  ilRefresh('k');
}

/* ---------- bus: black AT board, two nearest services, full destinations ---------- */
const RN={};let stopPos=null,ST={t:0,rows:null},SEEN=new Set(),dueKey='';
const secs=t=>{const m=/^(\d+):(\d+):(\d+)/.exec(t||'');return m?+m[1]*3600+ +m[2]*60+ +m[3]:null};
const tc=s=>s&&s===s.toUpperCase()?s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase()):s;
async function at(p){const r=await fetch('https://api.at.govt.nz'+p,{headers:{'Ocp-Apim-Subscription-Key':cfg().at}});if(!r.ok)throw new Error('AT returned '+r.status+' for '+p.split('?')[0]);return r.json()}
const ents=j=>(j&&j.response&&(j.response.entity||j.response.entities))||(j&&(j.entity||j.entities))||[],rows=j=>arr(j.data||j.response);
async function first(paths,ok){let last;for(const p of paths){const n=p.split('?')[0];try{const j=await at(p);if(!ok||ok(j)){D['ok: '+n]='yes';return j}D['empty: '+n]='no data'}catch(e){last=e;D['failed: '+n]=e.message}}throw last||new Error('No data')}
async function findStop(){
  const c=cfg(),j=await first(['/gtfs/v3/stops?filter[stop_code]='+encodeURIComponent(c.stop)],j=>rows(j).length),d=rows(j)[0],a=d.attributes||d;
  stopPos={id:a.stop_id||d.id,lat:+a.stop_lat,lon:+a.stop_lon,code:c.stop,name:tc(String(a.stop_name||'').replace(/\s*\(?stop\s*\d+\)?\s*$/i,''))};D.stop=stopPos.id+' ('+(a.stop_name||'')+')';if(!LS.g('wxLat'))later(()=>{weather();sunCalc()},400);   /* the weather follows your stop's area until you set a suburb */
}
async function routeName(r){if(RN[r]!==undefined)return;RN[r]='';try{const j=await first(['/gtfs/v3/routes?filter[route_short_name]='+encodeURIComponent(r)],j=>rows(j).length),a=rows(j)[0].attributes||rows(j)[0];RN[r]=tc(a.route_long_name||'')}catch(e){}}
/* timetable: the stop's next 3 hours (full trip ids, stop sequence, departure times), kept 5 minutes, refetched early if it runs short */
async function timetable(){
  const nowS=Date.now()/1000;if(ST.rows&&Date.now()-ST.t<3e5&&ST.rows.some(r=>r.at>nowS+2400))return ST.rows;
  const p=aklParts(),hr=Math.floor(nowMin()/60),id=encodeURIComponent(stopPos.id),date=p.year+'-'+p.month+'-'+p.day;
  const j=await first(['/gtfs/v3/stops/'+id+'/stoptrips?filter[date]='+date+'&filter[start_hour]='+hr+'&filter[hour_range]=3','/gtfs/v3/stops/'+id+'/stoptrips'],j=>rows(j).length);
  const mid=Date.now()/1000-nowMin()*60,u=Date.UTC(+p.year,+p.month-1,+p.day),R=rows(j);
  ST.rows=R.map(r=>{const a=r.attributes||r,s=secs(a.departure_time||a.arrival_time),tid=a.trip_id||(r.relationships&&r.relationships.trip&&r.relationships.trip.data&&r.relationships.trip.data.id),sd=a.service_date,off=/^\d{4}-\d\d-\d\d/.test(sd||'')?(Date.UTC(+sd.slice(0,4),+sd.slice(5,7)-1,+sd.slice(8,10))-u)/1000:0;
    return {route:String(a.route_id||'').split('-')[0].toUpperCase(),trip:tid?String(tid):null,seq:a.stop_sequence!=null?+a.stop_sequence:null,at:s==null?null:mid+off+s,head:tc(a.trip_headsign||a.stop_headsign||''),pu:+a.pickup_type||0}})
    .filter(r=>r.at&&r.pu!==1);                                  /* pickup_type 1 = the bus terminates here, so you can't board it */
  D['timetable rows']=ST.rows.length;D['timetable trip ids']=ST.rows.some(r=>r.trip)?'yes':'no';
  ST.t=Date.now();return ST.rows;
}
/* where you get off (Settings › Bus): one timetable read for that stop, kept 10 minutes, gives every trip's stop number and arrival time there,
   so the stop count and "off at" time need no lookups per trip. A long ride is fine: it is a count and a time, never a dot per stop */
const OFF={id:null,code:'',name:'',rows:null,t:0};
async function offTT(){const code=String(LS.g('off','')||'').trim();if(!code){OFF.rows=null;return}
  if(OFF.code!==code){OFF.code=code;OFF.id=null;OFF.rows=null}
  const nowS=Date.now()/1000;if(OFF.rows&&Date.now()-OFF.t<6e5&&Object.values(OFF.rows).some(r=>r.at>nowS+5400))return;
  if(!OFF.id){const j=await first(['/gtfs/v3/stops?filter[stop_code]='+encodeURIComponent(code)],j=>rows(j).length),d=rows(j)[0],a=d.attributes||d;
    OFF.id=a.stop_id||d.id;OFF.name=tc(String(a.stop_name||'').replace(/\s*\(?stop\s*\d+\)?\s*$/i,''))}
  const p=aklParts(),hr=Math.floor(nowMin()/60),date=p.year+'-'+p.month+'-'+p.day,mid=Date.now()/1000-nowMin()*60,u=Date.UTC(+p.year,+p.month-1,+p.day);
  const j=await at('/gtfs/v3/stops/'+encodeURIComponent(OFF.id)+'/stoptrips?filter[date]='+date+'&filter[start_hour]='+hr+'&filter[hour_range]=4'),o={};
  rows(j).forEach(r=>{const a=r.attributes||r,s=secs(a.arrival_time||a.departure_time),tid=a.trip_id||(r.relationships&&r.relationships.trip&&r.relationships.trip.data&&r.relationships.trip.data.id),sd=a.service_date,
    off=/^\d{4}-\d\d-\d\d/.test(sd||'')?(Date.UTC(+sd.slice(0,4),+sd.slice(5,7)-1,+sd.slice(8,10))-u)/1000:0;if(tid&&s!=null&&a.stop_sequence!=null)o[String(tid)]={seq:+a.stop_sequence,at:mid+off+s}});
  OFF.rows=o;OFF.t=Date.now();D['off stop']=OFF.id+' ('+OFF.name+'), '+Object.keys(o).length+' trips'}
/* this bus at your get-off stop: {n: stops, at: arrival (with today's delay), name} or null */
function offFor(b){const o=b&&b.trip&&OFF.rows&&OFF.rows[b.trip];if(!o||b.seq==null||o.seq<=b.seq)return null;return{n:o.seq-b.seq,at:o.at+(b.late||0),name:OFF.name}}
const PERSON='<svg viewBox="0 0 12 16"><circle cx="6" cy="4" r="3"/><path d="M0 16v-3a6 6 0 0 1 12 0v3z"/></svg>';
const SEAT=[['Empty',0,'e'],['Seats free',1,'a'],['Few seats',2,'b'],['Standing room',3,'c'],['Very full',4,'d'],['Full',4,'f'],['Full',4,'f']];
const LIVEIC='<svg class="lvi" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-label="Live"><path class="a1" d="M2.5 8a5.5 5.5 0 0 1 5.5 5.5"/><path class="a2" d="M2.5 3.25a10.25 10.25 0 0 1 10.25 10.25"/><circle cx="2.5" cy="13.5" r="1.75" fill="currentColor" stroke="none"/></svg>';
/* bus glyph for the "stops away" track */
/* one row, like AT's app: route and minutes on top, where it's going underneath, "3 stops away" in small text under the minutes,
   then status, how full it is, and (on the first bus) a small amber circle when something is disrupted (tap it for the details) */
function row(b){
  const st=b.late==null?['Timetable','tt']:Math.abs(b.late)<60?['On time','ok']:b.late>0?[Math.round(b.late/60)+' min late','late']:[Math.round(-b.late/60)+' min early','early'];
  const pl=['<span class="pil p-'+st[1]+'">'+st[0]+(b.sched?'<i>'+hmt(b.sched)+'</i>':'')+'</span>'];
  if(b.v&&b.v.occupancy_status!=null){const o=b.v.occupancy_status,i=typeof o==='number'?o:['EMPTY','MANY_SEATS_AVAILABLE','FEW_SEATS_AVAILABLE','STANDING_ROOM_ONLY','CRUSHED_STANDING_ROOM_ONLY','FULL','NOT_ACCEPTING_PASSENGERS'].indexOf(o),S=SEAT[i];
    if(S)pl.push('<span class="pil p-seat'+' s'+S[2]+'"><span class="ppl">'+[1,2,3,4].map(k=>PERSON.replace('<svg','<svg'+(k<=S[1]?'':' class="off"'))).join('')+'</span>'+S[0]+'</span>')}
  if(b.dis)pl.unshift('<button type="button" class="pdis" aria-label="'+b.dis+' service disruption'+(b.dis>1?'s':'')+'">'+TMI.wn+(b.dis>1?'<b>'+b.dis+'</b>':'')+'</button>');
  const a=b.away,aw=b.live&&a!=null&&a>=0&&a<=40?'<div class="saw">'+(a===0?'At your stop':a===1?'1 stop away':a+' stops away')+'</div>':'';
  const dest=b.head||RN[b.route]||'';
  return '<div class="sv"><div class="svi"><div class="sv1"><div class="svl"><b class="rt">'+esc(b.route)+'</b>'+(dest?'<span class="hs">'+esc(dest)+(b===(IS.bus||[])[0]?asOf('bus'):'')+'</span>':'')+'</div><div class="svr"><div class="mn2">'+(b.live?LIVEIC:'')+(b.mins<1?'Due':'<span data-rk="m'+esc(b.trip||b.route)+'">'+b.mins+'</span><small>min</small>')+'</div>'+aw+'</div></div><div class="pls">'+pl.join('')+'</div></div></div>';
}
/* ---------- bus card footer: disruptions for your routes/stop (only when there are any) + commute weather ---------- */
const BN={i:0,h:''};
/* the hour you'll be walking: when you need to leave for the next bus you can still catch (or now, if there's no bus data) */
function commuteWx(){
  const W=IS.W;if(!W||!W.hx||dpKey()!=='am')return null;
  const wm=walkMin(),s=IS.svc.find(x=>x-wm>=0),at=new Date(Date.now()+Math.max(0,(s!=null?s-wm:0))*6e4),p=prt(F2,at),day=F5.format(at),hr=+p.hour%24;
  const H=W.hx.find(x=>x.d===day&&x.hr===hr);if(!H)return null;
  const nx=W.hx.find(x=>x.d===day&&x.hr===(hr+1)%24),pp=Math.max(H.p,nx&&+p.minute+wm>=50?nx.p:0),wet=H.k==='rain'||H.k==='storm',lab=(hr%12||12)+(hr<12?'am':'pm');
  if(pp>=60||wet)return{c:'wet',ic:TMI.um,t:(H.k==='storm'?'Storms':'Rain likely')+' when you leave ('+pp+'% around '+lab+'). Take an umbrella.'};
  if(pp>=30)return{c:'maybe',ic:TMI.um,t:'Showers possible on your walk ('+pp+'% around '+lab+'). Maybe an umbrella.'};
  if(H.t<=9)return{c:'cold',ic:TMI.jk,t:'Dry but cold walk, '+H.t+'°. Wear a jacket.'};
  return{c:'dry',ic:TMI.um0,t:'Dry for your walk, '+H.t+'° around '+lab+'.'};
}
function bNote(){
  const el=$('bnote');if(!el)return;
  const A=[...(IS.cx||[]).map(c=>({h:'The '+hmt(c.at)+' '+c.route+' is cancelled',s:c.head||''})),...(IS.alAll||[]).filter(a=>a.rel).map(a=>({h:a.h,s:a.rt.join(' · ')}))];
  let h='';
  if(0&&A.length){const i=BN.i%A.length,a=A[i];h+='<div class="bna"><i>'+TMI.wn+'</i><span><b>'+esc(a.h)+'</b><small>'+(A.length>1?(i+1)+' of '+A.length+' · tap for the next':esc(a.s||'Auckland Transport'))+'</small></span></div>'}
  const w=commuteWx();if(w)h+='<div class="bnw '+w.c+'"><i>'+w.ic+'</i><span>'+esc(w.t)+'</span></div>';
  el.hidden=!h;$('bus').classList.toggle('hn',!!h);$('bus').classList.remove('hn2');if(h!==BN.h){BN.h=h;el.innerHTML=h}
}
$('bnote').addEventListener('click',e=>{if(!e.target.closest('.bna'))return;if(!$('bus').classList.contains('quiet'))e.stopPropagation();BN.i++;bNote()});
/* ---------- live times, the way AT's own apps work them out ----------
   1. the stop's timetable (above) gives each trip's full id, its stop number along the route and its departure time;
   2. one small request asks AT for live updates on just the next few trips (not the whole city, which used to be ~1000x more data);
   3. a trip's delay is taken at your stop if the bus has reported there, otherwise from its latest stop (delays carry forward);
      a bus whose latest stop is past yours has gone; one that's cancelled is listed as cancelled;
   4. one more small request gets how full the two shown buses are;
   5. between refreshes the minutes count down on the iPad itself, so they're never stale. */
const BUS={rows:[],at:0,mode:'',fail:0};
const rtSeq=t=>t?(t.includes('-')?t.slice(0,t.lastIndexOf('-')):t):t;   /* trip id without its timetable-version suffix, a fallback for matching */
function tuParse(E){const out={};
  E.forEach(e=>{const tu=e.trip_update||e.tripUpdate;if(!tu||!tu.trip||!tu.trip.trip_id)return;const tr=tu.trip,id=String(tr.trip_id);
    const U=arr(tu.stop_time_update||tu.stopTimeUpdate).map(s=>{const ev=s.departure||s.arrival||{};return{seq:s.stop_sequence!=null?+s.stop_sequence:null,dep:!!s.departure,delay:ev.delay!=null?+ev.delay:null,time:ev.time!=null?+ev.time:null,skip:s.schedule_relationship===1||s.schedule_relationship==='SKIPPED'}});
    const o={U,delay:tu.delay!=null?+tu.delay:null,ts:+(tu.timestamp||0),cx:!!e.is_deleted||tr.schedule_relationship===3||tr.schedule_relationship==='CANCELED',vid:tu.vehicle&&tu.vehicle.id};
    out[id]=o;out['~'+rtSeq(id)]=o});
  return out}
function liveFor(t,R){const u=R[t.trip]||R['~'+rtSeq(t.trip)];if(!u)return null;
  if(u.cx)return{cx:1};
  if(u.ts&&Date.now()/1000-u.ts>900)return null;                             /* nothing from this bus for 15 min: treat it as timetable only */
  const vs=Math.max(-1,...u.U.filter(x=>x.seq!=null).map(x=>x.seq)),me=t.seq;
  const ex=me!=null&&u.U.find(x=>x.seq===me);
  if(ex&&ex.skip)return{cx:1,skip:1};
  if(me!=null&&vs>me)return{gone:1};
  if(ex&&ex.dep&&ex.time&&ex.time<Date.now()/1000-30)return{gone:1};       /* it has already left your stop */
  let d=null;if(ex)d=ex.time?ex.time-t.at:ex.delay;
  if(d==null){const b=u.U.filter(x=>x.seq!=null&&me!=null&&x.seq<=me&&(x.delay!=null)).sort((a,b)=>b.seq-a.seq)[0];d=b?b.delay:u.delay}
  if(d==null)return null;
  return{d,away:me!=null&&vs>=0?me-vs:null,vid:u.vid}}
async function rtTrips(ids){
  const q=ids.map(encodeURIComponent).join(',');
  try{const j=await at('/realtime/legacy/tripupdates?tripid='+q);BUS.mode='just your next trips';return tuParse(ents(j))}
  catch(e){D['realtime (small request)']='failed: '+e.message;
    const j=await at('/realtime/legacy');BUS.mode='whole-city feed (small request failed)';return tuParse(ents(j))}}   /* fallback, as before */
async function vehFor(ids){if(!ids.length)return{};
  try{const j=await at('/realtime/legacy/vehiclelocations?tripid='+ids.map(encodeURIComponent).join(','));const o={};
    ents(j).forEach(e=>{const v=e.vehicle;if(v&&v.trip&&v.trip.trip_id){o[String(v.trip.trip_id)]=v;o['~'+rtSeq(String(v.trip.trip_id))]=v}});return o}catch(e){return{}}}
/* service alerts: their own small feed, checked every 5 minutes */
const ALR={t:0};
async function busAlerts(want){
  if(Date.now()-ALR.t<3e5&&IS.alAll)return;ALR.t=Date.now();
  let E;try{E=ents(await at('/realtime/legacy/servicealerts'))}catch(e){D['service alerts']='failed: '+e.message;return}
  const base=String(stopPos.id).split('-')[0],nw2=Date.now(),hit=x=>(x.route_id&&want.includes(String(x.route_id).split('-')[0].toUpperCase()))||(x.stop_id&&String(x.stop_id).split('-')[0]===base),all=[];
  const plan=[];
  E.forEach(e=>{const a=e.alert;if(!a)return;const ap=arr(a.active_period),h=arr(a.header_text&&a.header_text.translation)[0],dd=arr(a.description_text&&a.description_text.translation)[0];if(!h||!h.text)return;
    const ie=arr(a.informed_entity),rt=[...new Set(ie.map(x=>x.route_id&&String(x.route_id).split('-')[0].toUpperCase()).filter(Boolean))].slice(0,5),rel=ie.some(hit);
    if(ap.length&&!ap.some(p=>(!+p.start||+p.start*1e3<=nw2)&&(!+p.end||+p.end*1e3>=nw2))){
      /* not on yet: network watch keeps the ones for your routes or stop that start within a week */
      const nx=ap.map(p=>({f:+p.start*1e3,t:+p.end*1e3||0})).filter(p=>p.f>nw2&&p.f<nw2+7*864e5).sort((x,y)=>x.f-y.f)[0];
      const ms=ie.some(x=>x.stop_id&&String(x.stop_id).split('-')[0]===base);
      if(rel&&nx&&!plan.some(z=>z.h===h.text))plan.push({h:h.text,d:dd&&dd.text||'',rt,f:nx.f,t:nx.t,ms});return}
    if(all.some(z=>z.h===h.text))return;all.push({h:h.text,d:dd&&dd.text||'',rel,rt,ms:ie.some(x=>x.stop_id&&String(x.stop_id).split('-')[0]===base)})});
  NWX.plan=plan.sort((x,y)=>x.f-y.f).slice(0,6);
  IS.alAll=all.sort((x,y)=>y.rel-x.rel).slice(0,20);D['service alerts']=all.length+' on the network, '+all.filter(a=>a.rel).length+' for you';tmRender();
  const fresh=all.filter(a=>a.rel).find(a=>!SEEN.has(a.h));all.filter(a=>a.rel).forEach(a=>SEEN.add(a.h));if(fresh)notify('al-'+hash(fresh.h),{ic:'⚠️',g:GR.alert,t:'Service alert',b:fresh.h.slice(0,150)},{pri:1,cool:24*HR,ms:11000})}
/* the amber circle on the bus card: tap it and the disruption drops down from the island (the Tomorrow card keeps the full list) */
$('bus').addEventListener('click',e=>{const d=e.target.closest('.pdis');if(!d)return;e.stopPropagation();
  const A=[...(IS.cx||[]).map(c=>({h:'The '+hmt(c.at)+' '+c.route+' is cancelled',s:c.head||''})),...(IS.alAll||[]).filter(a=>a.rel).map(a=>({h:a.h,s:a.rt.join(' · ')}))];if(!A.length)return;
  const a=A[BN.i++%A.length];showNote({ic:'⚠️',g:GR.alert,t:A.length>1?'Disruption '+((BN.i-1)%A.length+1)+' of '+A.length:'Service disruption',b:a.h},9000)},true);
let BH='',LBUS=0;
/* draws from the saved rows, so the countdown can tick on the iPad without asking AT again */
function busDraw(){
  const box=$('bl'),now=Date.now()/1000,want=cfg().routes.split(',').map(s=>s.trim().toUpperCase()).filter(Boolean);
  const AB=BUS.rows.filter(r=>r.exp>=now-(r.live?45:60)).sort((a,b)=>a.exp-b.exp).map(r=>({...r,mins:Math.max(0,Math.floor((r.exp-now)/60))})),L=AB.slice(0,2);
  IS.busAll=AB.filter(x=>x.mins<=120);   /* Leave now looks at every bus in the next 2 hours, not just the two on the card */
  const nd=(IS.cx||[]).length+(IS.alAll||[]).filter(a=>a.rel).length;if(L[0])L[0].dis=nd;
  IS.svc=L.map(x=>x.mins);IS.bus=L;
  IS.next=L[0]?{route:L[0].route,mins:L[0].mins,st:L[0].late==null?'scheduled':Math.abs(L[0].late)<60?'on time':L[0].late>0?Math.round(L[0].late/60)+' min late':Math.round(-L[0].late/60)+' min early'}:null;
  const h='<div class="bk">'+(L.length?L.map(row).join(''):'<div class="sv none">'+ES('quiet','No '+(want.join(' or ')||'bus')+' due','in the next 2 hours')+'</div>')+'</div>';
  if(h!==BH){BH=h;box.innerHTML=h;mv(box,'bus');safe('Bus fit',svFit);if(svRO){svRO.disconnect();box.querySelectorAll('.sv').forEach(e=>svRO.observe(e))}}
  const A=L[0];if(A&&A.live&&A.mins<1){const k=A.route+'|'+Math.floor(now/600);if(k!==dueKey){dueKey=k;notify('bus-'+A.route,{ic:'🚌',g:GR.bus,t:A.route+' arriving now',b:(A.head||RN[A.route]||'Your stop')+(A.late>60?' · running late':'')},{cool:45*60000})}}
  ilRefresh('l');return L}
async function buses(){
  const c=cfg(),box=$('bl');LBUS=Date.now();
  const draw=h=>{if(h!==BH){BH=h;box.innerHTML=h;mv(box,'bus');safe('Bus fit',svFit);if(svRO){svRO.disconnect();box.querySelectorAll('.sv').forEach(e=>svRO.observe(e))}}};
  if(!c.at){draw('<div class="bk"><div class="sv none">'+ES('key','Add your free AT key','Settings → Connections')+'</div></div>');return}
  if(!c.stop){draw('<div class="bk"><div class="sv none">'+ES('key','Add your stop code','Settings → Bus')+'</div></div>');return}
  try{
    if(!stopPos||stopPos.code!==c.stop){await findStop();ST.rows=null}
    const want=c.routes.split(',').map(s=>s.trim().toUpperCase()).filter(Boolean);
    const tt=await timetable();await Promise.all(want.map(routeName));try{await offTT()}catch(e){D['off stop']=e.message}
    const now=Date.now()/1000,win=tt.filter(r=>(!want.length||want.includes(r.route))&&r.at>now-1800&&r.at<now+7500).sort((a,b)=>a.at-b.at);
    const ids=[...new Set(win.filter(r=>r.trip).map(r=>r.trip))].slice(0,12);
    const R=ids.length?await rtTrips(ids):{};
    const rowsOut=[],cx=[];let live=0;
    win.forEach(t=>{const l=t.trip?liveFor(t,R):null;
      if(l&&l.cx){if(t.at>now-60&&t.at<now+5400)cx.push({route:t.route,at:t.at,head:t.head,trip:t.trip});return}
      if(l&&l.gone)return;
      if(l)live++;
      const exp=t.at+(l?l.d:0);if(exp<now-60||exp>now+7200)return;
      rowsOut.push({route:t.route,trip:t.trip,seq:t.seq,sched:t.at,exp,head:t.head,live:!!l,late:l?l.d:null,away:l?l.away:null})});
    rowsOut.sort((a,b)=>a.exp-b.exp);
    const shown=rowsOut.slice(0,2),V=await vehFor(shown.filter(r=>r.live&&r.trip).map(r=>r.trip));
    shown.forEach(r=>{r.v=V[r.trip]||V['~'+rtSeq(r.trip)]||null});
    BUS.rows=rowsOut.slice(0,6);BUS.at=Date.now();
    const two=busDraw();
    IS.cx=cx;await busAlerts(want);busDraw();
    const rel=(IS.alAll||[]).filter(a=>a.rel).map(a=>({h:a.h})),cxa=cx.map(c=>({h:'The '+hmt(c.at)+' '+c.route+' is cancelled',cx:1}));
    IS.alerts=cxa.length||rel.length?[...cxa,...rel]:[{ok:1,routes:want.join(' / ')||'this stop'}];
    cx.forEach(c=>{if(c.at-now<75*60)notify('bus-cx-'+c.trip,{ic:'🚫',g:GR.alert,t:'The '+hmt(c.at)+' '+c.route+' is cancelled',b:(two[0]?'Next: '+two[0].route+' in '+two[0].mins+' min':'No other bus due soon')+(c.head?' · '+c.head:'')},{pri:1,cool:24*HR,ms:11000})});
    srcOk('bus');BUS.fail=0;if(typeof nowSoon==='function')nowSoon();ilRefresh('a');bNote();
    D['cancelled on your routes']=cx.length?cx.map(c=>c.route+' '+hmt(c.at)).join(', '):'none';
    D['live trips on your routes']=live+' of '+ids.length+' checked';D['due per route']=want.map(r=>r+':'+rowsOut.filter(x=>x.route===r).length).join(' ');D['bus realtime']=BUS.mode;
  }catch(e){BUS.fail++;srcBad('bus',e.message);if(!BUS.rows.length)draw('<div class="bk"><div class="sv none" style="color:#ffb4b4">'+esc(e.message)+(e instanceof TypeError?' (blocked before AT replied; often a wrong key or CORS)':'')+'</div></div>')}
}
/* how often to ask AT: every 20 s when your bus is close in the commute window, 40 s otherwise in it, once a minute the rest of the day,
   never while the night screen is up or the screen is off (about 3,000 small requests a day, inside AT's free 35,000 a week) */
function busNext(){if(DPR.k!=='am')return 6e4;const n=IS.svc[0];return n!=null&&n<=20?2e4:4e4}
let busTm;function busLoop(){clearTimeout(busTm);busTm=setTimeout(async()=>{try{if(!document.hidden&&!DM.on&&cfg().at)await buses()}catch(e){logErr('Bus times',e)}finally{busLoop()}},busNext())}   /* a failed check never stops the loop */
every(15e3,()=>{if(!document.hidden&&!DM.on&&BUS.rows.length)safe('Bus times',busDraw)});   /* local countdown, no network */


/* ---------- Network watch: what's about to change on your routes ----------
   Once a day (after 4:30am) the iPad reads your stop's timetable for today and the next 7 days and compares each day with a normal day
   of the same kind (weekday, Saturday, Sunday): number of trips, first and last bus, per route. A different day is a change worth knowing
   ("24B: 30 trips instead of 38 from Mon 22 Dec"). The normal day is learnt from what it sees: a new pattern seen on 3 days in a row
   becomes the new normal. Planned service alerts for your routes (detours, stop closures starting within a week) come from busAlerts.
   About 24 small timetable reads a day; nothing at night; nothing if the bus isn't set up. */
const NWX={plan:[],ch:(()=>{try{return JSON.parse(LS.g('netCh','[]'))}catch(e){return[]}})(),busy:0};
const netType=ds=>{if(typeof isHoliday==='function'&&isHoliday(ds))return'ph';const d=new Date(ds+'T12:00:00Z').getUTCDay();return d===0?'su':d===6?'sa':'wk'};
const netDs=k=>F5.format(new Date(Date.now()+k*864e5));
/* AT refuses big windows (hour_range=8 gave 400 on the iPad), so the day is read in 4-hour windows from 4am (3-hour ones if 4 is refused too;
   the size that works is kept in LS netHR). Buses before 4am are left out of every day alike, so comparisons still hold. */
async function netDay(ds,want){const id=encodeURIComponent(stopPos.id),S={};want.forEach(r=>S[r]={n:0,f:null,l:null});
  let hr=+LS.g('netHR','4')===3?3:4;
  for(let h=4;h<24;h+=hr){if(h+hr>24)hr=24-h;let j;
    try{j=await at('/gtfs/v3/stops/'+id+'/stoptrips?filter[date]='+ds+'&filter[start_hour]='+h+'&filter[hour_range]='+hr)}
    catch(e){if(hr===4&&/400/.test(String(e&&e.message||e))){LS.s('netHR','3');hr=3;h-=3;continue}throw e}
    rows(j).forEach(r=>{const a=r.attributes||r,rt=String(a.route_id||'').split('-')[0].toUpperCase();if(!S[rt]||+a.pickup_type===1)return;if(a.service_date&&String(a.service_date).slice(0,10)!==ds)return;
      const m=secs(a.departure_time||a.arrival_time);if(m==null)return;const mm=Math.round(m/60);if(mm<h*60||mm>=(h+hr)*60)return;
      const x=S[rt];x.n++;x.f=x.f==null?mm:Math.min(x.f,mm);x.l=x.l==null?mm:Math.max(x.l,mm)});
    await new Promise(r=>setTimeout(r,1500))}
  return S}
const hmm=m=>{m=((m%1440)+1440)%1440;return (Math.floor(m/60)%12||12)+(m%60?':'+String(m%60).padStart(2,'0'):'')+(m<720?'am':'pm')};
function netDiff(a,b){const out=[];Object.keys(a).forEach(r=>{const x=a[r],y=b&&b[r];if(!y||!y.n)return;
  /* one change per route per day, said once: the title says what, the sub line gives the single number that matters */
  if(!x.n){out.push({r,t:'No '+r+' buses|No service all day'});return}
  const dn=x.n-y.n;if(Math.abs(dn)>=2){out.push({r,t:(dn<0?'Fewer ':'More ')+r+' buses|'+Math.abs(dn)+(dn<0?' fewer':' more')+' trips'});return}
  if(x.f!=null&&y.f!=null&&Math.abs(x.f-y.f)>=10){out.push({r,t:r+(x.f>y.f?' starts later':' starts earlier')+'|First bus '+hmm(x.f)});return}
  if(x.l!=null&&y.l!=null&&Math.abs(x.l-y.l)>=10)out.push({r,t:r+(x.l<y.l?' finishes earlier':' runs later')+'|Last bus '+hmm(x.l)})});return out}   /* t = "title|detail" */
async function netCheck(force){const c=cfg();if(NWX.busy||!c.at||!c.stop||!stopPos||navigator.onLine===false)return;
  const today=netDs(0);if(!force&&(LS.g('netDay','')===today||nowMin()<270))return;
  const want=c.routes.split(',').map(x=>x.trim().toUpperCase()).filter(Boolean);if(!want.length)return;
  NWX.busy=1;D['network watch']='checking the next 7 days';
  if(LS.g('netV','')!=='2'){['netBase','netHist','netCh'].forEach(k=>LS.s(k,''));LS.s('netV','2')}   /* normal days learnt with the old windows are dropped */
  try{let base={},hist={};try{base=JSON.parse(LS.g('netBase','{}'))}catch(e){}try{hist=JSON.parse(LS.g('netHist','{}'))}catch(e){}
    const days=[];for(let k=0;k<8;k++){const ds=netDs(k);days.push({ds,ty:netType(ds),S:await netDay(ds,want)})}
    /* learn the normal day: today's pattern joins its kind's history; three alike in a row become the normal */
    const d0=days[0],key=JSON.stringify(d0.S);if(d0.ty!=='ph'){const H=(hist[d0.ty]||[]).concat(key).slice(-3);hist[d0.ty]=H;
      if(!base[d0.ty]||(H.length===3&&H.every(x=>x===H[0])&&netDiff(d0.S,base[d0.ty]).length))base[d0.ty]=d0.S}
    days.forEach(d=>{if(d.ty!=='ph'&&!base[d.ty]&&Object.values(d.S).some(x=>x.n))base[d.ty]=d.S});
    /* each day against its normal (a public holiday against a Sunday, the usual holiday timetable) */
    const ch=[];days.forEach(d=>{const b=base[d.ty==='ph'?'su':d.ty];if(!b)return;netDiff(d.S,b).forEach(x=>{
      const run=ch.find(z=>z.t===x.t&&z.to===netDs(days.indexOf(d)-1));if(run)run.to=d.ds;else ch.push({t:x.t,r:x.r,from:d.ds,to:d.ds,ph:d.ty==='ph'?1:0})})});   /* the same change on following days is one item, "Thu to Fri" */
    NWX.ch=ch.slice(0,8);LS.s('netCh',JSON.stringify(NWX.ch));LS.s('netBase',JSON.stringify(base));LS.s('netHist',JSON.stringify(hist));LS.s('netDay',today);
    D['network watch']=NWX.ch.length?NWX.ch.length+' timetable change'+(NWX.ch.length>1?'s':'')+' this week':'no timetable changes this week';tmRender()}
  catch(e){D['network watch']='failed: '+e.message}finally{NWX.busy=0}}
/* what network watch has to say, soonest first: planned alerts and timetable changes from today to a week out */
/* items for the card and Pocket: title, one short detail, and the date as calendar-badge parts (b = band, n = number(s), tm = time) */
/* one AT alert header in plain words (shared by Your routes' cards and the focus card's Disruption tile): its kind, your routes
   in it (never AT's whole list), the part before ':' and the rest with the route list stripped */
function netAlText(h,rt0,want){h=String(h||'').replace(/\s+/g,' ').trim();const i=h.indexOf(':');
  const tidy=s2=>{s2=String(s2||'').replace(/^\s*(route|routes|services?)\s+[\w ,&]+?\s+(will|won't|are|is)\s+/i,(m0,a,b)=>b.toLowerCase()==='will'?'Will ':'').replace(/^will not /i,"Won't ").replace(/^will /i,'').trim();return s2?s2.charAt(0).toUpperCase()+s2.slice(1):''};
  const tag=/detour|divert/i.test(h)?'Detour':/will not stop|stop (is )?closed|stop closure|not be served|stops? skipped/i.test(h)?'Stop closed':/cancel/i.test(h)?'Cancelled':/road ?works|construction/i.test(h)?'Roadworks':'Disruption';
  const rt=(rt0||[]).map(z=>String(z).toUpperCase()),inH=[...new Set((h.match(/\b\d{1,3}[A-Z]{0,2}\b/g)||[]).map(z=>z.toUpperCase()))],all=[...new Set([...rt,...inH])];
  const mine=all.filter(z=>want.includes(z)),R=(mine.length?mine:rt).slice(0,2),rl=R.join(' and ');
  let head=i>0&&i<60?h.slice(0,i).trim():'',rest=i>0&&i<60?h.slice(i+1).trim():h;
  const T='(?:(?:city|inner|outer|tamaki|airport|r)\\s?link|[\\w]{1,4})';   /* a route in AT's list: 24B, NX1, or a named one like R Link */
  rest=rest.replace(new RegExp('^(bus\\s+)?(routes?|services?)\\s+('+T+'\\s*(,|&|and|\\/)\\s*)*'+T+'(\\s*\\.\\.\\.|…)?\\s*((-|–|:)\\s*)?','i'),'')
    .replace(new RegExp('^(('+T.replace('|[\\w]{1,4}','')+')\\s*(,|&|and|\\/)?\\s*)+((-|–|:)\\s*)?','i'),'').replace(/^(-|–|:)\s*/,'');
  return{tag,R,rl,head,rest:tidy(rest)}}
function netItems(){const out=[],td=netDs(0),WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const dd=ds=>{const k=Math.round((Date.parse(ds)-Date.parse(td))/864e5),d=new Date(ds+'T12:00:00Z');return{k,w:WD[d.getUTCDay()],n:d.getUTCDate(),m:MO[d.getUTCMonth()]}};
  const one=ds=>{const x=dd(ds);return x.k<=0?'Today':x.k===1?'Tomorrow':x.w+' '+x.n+' '+x.m};
  const badge=(a,b)=>{const x=dd(a),y=b&&b!==a?dd(b):null,nm=z=>z.k<=0?'Today':z.k===1?'Tmrw':z.w;return{b:y?nm(x)+'–'+y.w:nm(x),n:y?x.n+'–'+y.n:String(x.n),m:(y&&y.m!==x.m?x.m+'–':'')+(y||x).m}};
  const tidy=s2=>{s2=String(s2||'').replace(/^\s*(route|routes|services?)\s+[\w ,&]+?\s+(will|won't|are|is)\s+/i,(m0,a,b)=>b.toLowerCase()==='will'?'Will ':'').replace(/^will not /i,"Won't ").replace(/^will /i,'').trim();return s2?s2.charAt(0).toUpperCase()+s2.slice(1):''};
  NWX.ch.filter(x=>x.to>=td).forEach(x=>{const f=x.from<td?td:x.from,[ti,dt]=String(x.t).split('|');out.push({k:'tt',tag:x.ph?'Holiday':'Timetable',r:x.r,ti,x:dt||'',t:ti,w:f===x.to?one(f):one(f)+' to '+one(x.to),...badge(f,x.to),ph:x.ph,at:Date.parse(x.from)})});
  /* planned alerts: AT's headers look like "Detour: Route 24B - New Windsor Rd ..." or "Stops skipped: Routes 22N, 22R, 24B ...".
     Say it the way you'd tell someone: "Detour on 24B" / "New Windsor Rd", your routes only (never AT's whole list), and no tag
     chip when the title already says what kind of change it is (user, 13 Dec 2026) */
  const want=String(cfg().routes||'').split(',').map(z=>z.trim().toUpperCase()).filter(Boolean);
  /* alerts already on now for your routes or stop join the planned ones (15 Dec 2026: the trip line shows a detour that is on right now) */
  const now0=Date.now(),PL=[...(IS.alAll||[]).filter(a=>a.rel&&!NWX.plan.some(p=>p.h===a.h)).map(a=>({h:a.h,d:a.d,rt:a.rt,f:now0,live:1,ms:a.ms})),...NWX.plan];
  PL.forEach(x=>{const d=new Date(x.f),ds=F5.format(d),tm=hmt(x.f/1000).replace(':00',''),h=String(x.h).replace(/\s+/g,' ').trim();
    const{tag,R,rl,head,rest}=netAlText(h,x.rt,want);
    const generic=!head||/^(detour|detours|stops? skipped|stop closed|stop closure|disruption|service (change|disruption)|cancell?ations?|road ?works|planned works|notice)$/i.test(head);
    const ti=generic?(head||tag)+(rl?' on '+rl:''):head;   /* never cut with '…': the card fits the whole title */
    const xx=rest||(generic?'':'Affects '+rl);
    out.push({k:'al',kd:tag,tag:generic?'':tag,r:R[0]||'',rs:R,ti,x:xx,t:h,w:x.live?'Now':one(ds)+', '+tm,...badge(ds),tm:x.live?'now':tm,at:x.f,ms:x.ms?1:0,pl:rest,live:x.live?1:0,dd:String(x.d||'').replace(/\s+/g,' ').trim().slice(0,700)})});
  return out.sort((a,b)=>a.at-b.at).slice(0,4)}
setTimeout(()=>{netCheck();every(30*6e4,()=>netCheck())},45000);
