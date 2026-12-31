/* ---------- "Something's wrong" (owner, 31 Dec 2026): what was on the screen, and why, to paste to Claude ----------
   Taken the moment Settings opens, because the cards keep turning. Never in it: keys, sign-ins, stop numbers and names, or anything from
   email and the calendar. It is only copied when he taps; nothing is sent anywhere */
const WR={snap:''};
const wrHide=s=>{[...['at','fh','gbu','gbk','spAt','spRt','spVer','spId','stop','off'].map(k=>String(LS.g(k,'')).trim()),stopPos&&stopPos.name,OFF.name,...((GB.cal&&GB.cal.ev)||[]).flatMap(x=>[x.t,x.loc]),...((GB.mail&&GB.mail.m)||[]).flatMap(x=>[x.f,x.s,x.p])]
  .filter(x=>x&&String(x).length>2).sort((a,b)=>b.length-a.length).forEach(x=>{s=s.split(x).join('[hidden]')});return s};
function wrSnap(){const seen=e=>e&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden',txt=e=>{const c=[...e.querySelectorAll('.fi')].find(x=>!x.classList.contains('out'))||e;return c.innerText.replace(/\s+/g,' ').trim().slice(0,220)},pg=RT.tmo.items[RT.tmo.i];
  const L=[...document.querySelectorAll('main>section,#ft .tl')].filter(seen).map(e=>e.id+': '+(e.id==='tmo'?(pg?pg.t:'')+' · '+(pg&&/^(mail|cal|clash|tom)$/.test(pg.t)?'(words left out)':txt(e)):txt(e)));
  WR.snap='On screen'+(DM.on?' (night or away screen)':'')+'\n'+L.join('\n')+'\n\nWhy\nmoment '+nowMoment()+', big card '+(NOW.lead||'none')+(NOW.pin&&NOW.pin.u>Date.now()?', pinned '+NOW.pin.l:'')+(NOW.skip&&NOW.skip.u>Date.now()?', put away '+NOW.skip.l:'')+
    '\nstack '+RT.tmo.items.map((x,i)=>i===RT.tmo.i?'['+x.t+']':x.t).join(' ')+(SAY.last?', last forward '+SAY.last.t+' '+stAgo(SAY.last.at):'')+(SAY.wait?', one waits: '+SAY.wait:'')+
    '\n\nLast page changes\n'+SEEN.map(x=>fmtS(x.t)+' '+x.k+' '+x.p).join('\n')}
const fmtS=t=>new Date(t).toLocaleTimeString('en-NZ',{timeZone:TZ,hour12:false});
/* Copy report in Diagnostics hides the same things */
const stRep0=stReport;stReport=()=>wrHide(stRep0());
$('wrgo').onclick=()=>{const b=$('wrgo'),say=t=>{b.textContent=t;setTimeout(()=>{b.textContent='Something’s wrong'},4000)};
  try{navigator.clipboard.writeText(wrHide(WR.snap+'\n\n'+stReport())).then(()=>say('Copied. Paste it to Claude'),()=>say('Copying isn’t allowed here'))}catch(e){say('Copying isn’t allowed here')}};
