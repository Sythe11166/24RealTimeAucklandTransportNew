/* ---------- glue ---------- */
/* ---------- Settings (iPad Settings app style): changes apply as you make them, Done closes ---------- */
const stR=$('str'),stSc=$('stsc'),stBar=document.querySelector('.st-bar'),stIt=[...document.querySelectorAll('.st-it')],stPn=[...document.querySelectorAll('.st-pane')];
let stPane=LS.g('stp','conn'),stTok=0,stSnap='',stT=0,stDgH='',stDgT=0;
const stBarUp=()=>stBar.classList.toggle('sc',stSc.scrollTop>34);
stSc.addEventListener('scroll',()=>{if(!stSc.q)stSc.q=requestAnimationFrame(()=>{stSc.q=0;stBarUp()})},{passive:true});
function stShow(id,instant){
  if(!stPn.some(p=>p.dataset.p===id))id='conn';
  const cur=stPn.find(p=>p.classList.contains('on')),nx=stPn.find(p=>p.dataset.p===id);
  stIt.forEach(b=>{const on=b.dataset.p===id;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')});
  stPane=id;LS.s('stp',id);if(id==='sch')schedDraw();$('stnt').textContent=nx.dataset.t;stHero(nx);
  const ic=document.querySelector('.st-it[data-p="'+id+'"] .st-ic');[ic,nx.querySelector('.st-hero .st-ic')].forEach(e=>{if(!e)return;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')});
  if(cur===nx)return;
  const tk=++stTok,go=()=>{if(tk!==stTok)return;stPn.forEach(p=>p.classList.remove('on','out'));nx.classList.add('on');stSc.scrollTop=0;stBarUp();if(id==='diag')stDiag()};
  if(cur&&!instant&&!REDUCE){cur.classList.add('out');setTimeout(go,130)}else go();
}
stIt.forEach(b=>b.addEventListener('click',()=>{stShow(b.dataset.p);stR.classList.add('push')}));
/* every page opens with a header: its icon (which animates), name and a line about what's in it */
const STD={sch:'How the screen reshapes itself through the day.',stk:'The cards that appear under the bus card, and your bin day.',conn:'Keys for Auckland Transport, stock prices and Spotify. They stay on this iPad.',bus:'Your stop, your services and your walk.',wdg:'Which pages each card shows, how long each stays, and the quote card.',val:'Your teams, which region’s live games to follow, and how live matches show.',nite:'When the clock goes dim, how bright it is, rain on screen and the rain sound.',pow:'Calm motion that keeps the iPad cool, and rain and snow on screen.',diag:'Whether each data source is working, and anything that went wrong.'};
function stHero(pn){if(pn.querySelector('.st-hero'))return;const b=document.querySelector('.st-it[data-p="'+pn.dataset.p+'"]');if(!b)return;
  const h=document.createElement('div');h.className='st-hero';h.innerHTML=b.querySelector('.st-ic').outerHTML.replace(' go','')+'<b>'+esc(pn.dataset.t)+'</b><small>'+esc(STD[pn.dataset.p]||'')+'</small>';pn.insertBefore(h,pn.firstChild)}
/* search: finds any setting by name or description and jumps straight to it */
let STX=null;
function stIndex(){STX=[];stPn.forEach(pn=>{const t=pn.dataset.t;STX.push({p:pn.dataset.p,t,s:STD[pn.dataset.p]||'',el:null});
  pn.querySelectorAll('.st-row .st-l').forEach(l=>STX.push({p:pn.dataset.p,t:l.textContent.trim(),s:t,el:l.closest('.st-row')}));
  pn.querySelectorAll('.st-seg').forEach(sg=>{const f=sg.closest('.st-g').nextElementSibling;STX.push({p:pn.dataset.p,t:[...sg.querySelectorAll('button')].map(b=>b.textContent).join(' · '),s:t+(f&&f.classList.contains('st-f')?' · '+f.textContent.split('.')[0]:''),el:sg})})})}
$('stq').addEventListener('input',()=>{const q=$('stq').value.trim().toLowerCase(),r=$('stres'),g=$('stgr');if(!q){r.hidden=true;g.hidden=false;return}if(!STX)stIndex();
  const hits=STX.filter(x=>(x.t+' '+x.s).toLowerCase().includes(q)).slice(0,12);g.hidden=true;r.hidden=false;
  r.innerHTML=hits.length?hits.map((x,i)=>'<button type="button" data-i="'+STX.indexOf(x)+'"><b>'+esc(x.t)+'</b><small>'+esc(x.s)+'</small></button>').join(''):'<p>No results for “'+esc($('stq').value)+'”</p>'});
$('stres').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const x=STX[+b.dataset.i];stShow(x.p);stR.classList.add('push');
  if(x.el)setTimeout(()=>{x.el.scrollIntoView({block:'center',behavior:REDUCE?'auto':'smooth'});x.el.classList.remove('st-flash');void x.el.offsetWidth;x.el.classList.add('st-flash')},220)});
$('stback').onclick=()=>stR.classList.remove('push');
function segSync(s,instant){const t=$(s.dataset.t),bs=[...s.querySelectorAll('button')];let i=bs.findIndex(b=>b.dataset.v===t.value);if(i<0)i=0;
  if(instant)s.classList.add('i');s.style.setProperty('--i',i);bs.forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-pressed',k===i)});if(instant){void s.offsetWidth;s.classList.remove('i')}}
document.querySelectorAll('.st-seg').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=$(s.dataset.t);if(t.value===b.dataset.v)return;t.value=b.dataset.v;segSync(s);t.dispatchEvent(new Event('change',{bubbles:true}))}));
$('c_re').addEventListener('change',()=>{$('stret').style.display=$('c_re').value==='at'?'':'none'});
function stpSync(s){const t=$(s.dataset.t),v=Math.min(+s.dataset.max,Math.max(+s.dataset.min,+t.value||0));t.value=v;s.querySelector('b').textContent=v+s.dataset.u;const [m,p]=s.querySelectorAll('button');m.disabled=v<=+s.dataset.min;p.disabled=v>=+s.dataset.max}
document.querySelectorAll('.st-stp').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const t=$(s.dataset.t);t.value=(+t.value||0)+ +b.dataset.d;stpSync(s);t.dispatchEvent(new Event('change',{bubbles:true}))}));
const stConn=()=>[LS.g('at'),LS.g('fh'),LS.g('stop',GOS.stop),LS.g('routes',GOS.routes),LS.g('walk',GOS.walk)].join('|');
function loadSet(){const c=cfg(),set=(id,v)=>{$(id).value=v},chk=(id,v)=>{$(id).checked=v};
  set('k1',c.at);set('k3',c.fh);set('k4',c.stop);set('k5',c.routes);set('k7',c.walk);set('k8',LS.g('dimOn','22:00')||LS.g('dimOn0','22:00'));set('k24',LS.g('vfilt','vct'));set('k9',LS.g('dimOff','05:30'));set('k12',LS.g('cmOn','06:30'));set('k13',LS.g('cmOff','09:00'));set('k30',LS.g('busUsual',''));set('k31',LS.g('off',''));set('k34',LS.g('wxPlace',''));chk('c_sl',LS.g('sndLeave','0')==='1');chk('c_sh',LS.g('sndHead','0')==='1');set('c_sv',LS.g('sndVol','1'));set('c_sn',LS.g('sndNight',LS.g('rsvol','2')));wxlNote();set('k10',LS.g('vfav',''));set('k11',LS.g('vreg',''));set('k14',LS.g('vfocus','1'));
  chk('c_n',!!LS.g('dimOn','22:00'));$('stncx').classList.toggle('off',!$('c_n').checked);chk('c_aw',LS.g('away','1')==='1');$('stawx').classList.toggle('off',!$('c_aw').checked);set('k32',LS.g('awayEnd','16:30'));set('k33',LS.g('leaveTo',''));lvSet();
  set('c_nr',LS.g('nrain','wx'));set('c_ns',LS.g('nrStyle','b'));chk('c_na',LS.g('nrAll','1')==='1');set('c_nb',LS.g('nbr','50'));chk('c_fx',LS.g('fx','0')==='1');chk('c_stg',LS.g('stkGlass','1')==='1');set('k40',LS.g('gbu',''));set('k41',LS.g('gbk',''));chk('c_mtx',LS.g('mailTxt','1')!=='0');set('k42',washLen());chk('c_wsn',LS.g('sndWash','1')==='1');if(typeof gbStatus==='function')gbStatus();
  document.querySelectorAll('.vopt').forEach(x=>{x.checked=LS.g(x.dataset.k,'1')!=='0'});document.querySelectorAll('.pgck').forEach(x=>{x.checked=pgOn(x.dataset.c,x.dataset.p)});set('rs_wx',rms('wx',12000)/1000);set('rs_nw',rms('nw',18000)/1000);set('rs_tmo',rms('tmo',12000)/1000);set('k20',LS.g('binDay','-1'));set('k21',LS.g('binF_rec',LS.g('binRec','2')));set('k25',LS.g('binF_rub','1'));set('k26',LS.g('binA_rub',''));set('k27',LS.g('binF_food','0'));set('k28',LS.g('binF_gar','0'));set('k29',LS.g('binA_gar',''));set('k22',LS.g('binRecDate',''));set('k23',LS.g('spId',''));spStatus();chk('c_q',LS.g('cardq','1')!=='0');
  set('c_rs',LS.g('rsnd','wx'));set('c_rt',rsType());set('c_rv',LS.g('rsvol','2'));{const e=LS.g('rsend','2');set('c_re',/:/.test(e)?'at':e);set('k_re',/:/.test(e)?e:'01:00');$('stret').style.display=/:/.test(e)?'':'none'}
  document.querySelectorAll('.st-seg').forEach(s=>segSync(s,true));document.querySelectorAll('.st-stp').forEach(stpSync);stSnap=stConn();stDot()}
function commit(){clearTimeout(stT);const g=id=>$(id).value,on=id=>$(id).checked?'1':'0';
  LS.s('at',g('k1').trim());LS.s('fh',g('k3').trim());LS.s('stop',g('k4').trim()||LS.g('stop',''));LS.s('routes',g('k5'));LS.s('walk',g('k7').trim()||'4');
  const f=g('k8')||'22:00';LS.s('dimOn',$('c_n').checked?f:'');LS.s('dimOn0',f);LS.s('dimOff',g('k9'));LS.s('cmOn',g('k12')||'06:30');LS.s('cmOff',g('k13')||'09:00');if(LS.g('busUsual','')!==(g('k30')||'')){LS.s('busUsual',g('k30')||'');NOW.tom=null;NOW.tomAt=0}if(LS.g('off','')!==(g('k31')||'').trim()){LS.s('off',(g('k31')||'').trim());OFF.rows=null;OFF.code='';safe('Bus',buses)}if((g('k34')||'').trim()!==LS.g('wxPlace',''))wxPlace((g('k34')||'').trim());LS.s('sndLeave',$('c_sl').checked?'1':'0');LS.s('sndHead',$('c_sh').checked?'1':'0');LS.s('sndVol',g('c_sv')||'1');if(g('c_sn')){LS.s('sndNight',g('c_sn'));safe('Rain sound',rsSync)}LS.s('away',$('c_aw').checked?'1':'0');LS.s('awayEnd',g('k32')||'16:30');LS.s('leaveTo',g('k33')||'');safe('Now',nowApply);dpApply();dimCalc();LS.s('vfav',g('k10').trim());LS.s('vreg',g('k11'));LS.s('vfocus',g('k14')||'1');if(LS.g('vfilt','vct')!==(g('k24')||'vct')){LS.s('vfilt',g('k24')||'vct');VAL.etag='';safe('Valorant',valData)};
  LS.s('nrStyle',g('c_ns')||'b');LS.s('nrAll',on('c_na'));
  if(LS.g('nrain','wx')!==(g('c_nr')||'wx')){LS.s('nrain',g('c_nr')||'wx');DM.sig='';if(DM.on)niteSky()}LS.s('nbr',g('c_nb')||'50');if(DM.on)niteRender();LS.s('fx',on('c_fx'));LS.s('stkGlass',on('c_stg'));stkGlass();{const u=g('k40').trim(),k=g('k41').trim(),ch=u!==LS.g('gbu','')||k!==LS.g('gbk','');LS.s('gbu',u);LS.s('gbk',k);LS.s('mailTxt',on('c_mtx'));LS.s('washLen',g('k42')||'60');LS.s('sndWash',on('c_wsn'));if(ch&&typeof gbLoad==='function'){if(gbOn()&&!SRC.google)SRC.google={n:'Google (calendar and Gmail)'};GB.t=0;GB.at=0;gbLoad(true)}}
  /* widgets: pages per card (at least one stays on), page times, quote card */
  const trWas=pgOn('nw','tr');
  ['wx','nw','tmo'].forEach(c=>{const B=[...document.querySelectorAll('.pgck[data-c="'+c+'"]')];if(!B.some(x=>x.checked))B[0].checked=true;B.forEach(x=>LS.s('pg_'+c+'_'+x.dataset.p,x.checked?'1':'0'))});
  ['wx','nw','tmo'].forEach(c=>LS.s('rs_'+c,g('rs_'+c)));LS.s('cardq',on('c_q'));{let vc=0;document.querySelectorAll('.vopt').forEach(x=>{const v=x.checked?'1':'0';if(LS.g(x.dataset.k,'1')!==v){LS.s(x.dataset.k,v);vc=1}});if(vc&&typeof valRender==='function'){RT.vg.s='';valRender()}}LS.s('binDay',g('k20'));LS.s('binRec',g('k21'));LS.s('binF_rec',g('k21'));LS.s('binF_rub',g('k25'));LS.s('binA_rub',g('k26'));LS.s('binF_food',g('k27'));LS.s('binF_gar',g('k28'));LS.s('binA_gar',g('k29'));LS.s('binRecDate',g('k22'));LS.s('spId',g('k23').trim());
  safe('Widgets',()=>{setItems('wx',wxPages());newsRender();tmRender();areasFix();setTimeout(refitAll,120)});if(!trWas&&pgOn('nw','tr'))news();
  LS.s('rsnd',g('c_rs')||'wx');LS.s('rstype',g('c_rt')||'outside');LS.s('rsvol',g('c_rv')||'2');LS.s('rsend',g('c_re')==='at'?(g('k_re')||'01:00'):(g('c_re')||'2'));if(DM.n0)rsTimer();safe('Rain sound',rsSync);
  valFilter();valRender();applyEco();fxSet(FM,FN);fxStart();dimCalc();
  const cs=stConn();if(cs!==stSnap){stSnap=cs;stopPos=null;if(netHere()){BUS.rows=[];IS.cx=[];IS.alerts=[];safe('Your routes',tmRender)}buses().then(()=>netCheck());stocks(true)}}
const qSave=ms=>{clearTimeout(stT);stT=setTimeout(commit,ms)};
$('dlg').addEventListener('change',e=>{if(e.target.id==='c_n')$('stncx').classList.toggle('off',!e.target.checked);if(e.target.id==='c_aw')$('stawx').classList.toggle('off',!e.target.checked);qSave(e.target.type==='checkbox'||e.target.type==='hidden'?40:0)});
$('dlg').addEventListener('input',e=>{if(e.target.id==='k10')qSave(600)});
function stDot(){const d=$('stdot');if(d)d.classList.toggle('on',staleSrc().length>0||ERRS.some(x=>Date.now()-x.t<9e5))}
const stAgo=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':Math.round(m/60)+' h ago'};
const fitLog=()=>{try{return JSON.parse(LS.g('fitlog','[]'))||[]}catch(e){return[]}};
function stReport(){const fl=fitLog(),hl=HEAT.last;return 'GlanceOS report · '+new Date().toLocaleString('en-NZ',{timeZone:TZ})+(LS.g('glVer')==='prev'?' · previous version':'')+'\n\n'+
  (fl.length?'Layout problems\n'+fl.map(x=>stAgo(x.t)+' · '+x.w).join('\n')+'\n\n':'Layout problems: none logged\n\n')+
  'Heat: '+(hl?(hl.w/600).toFixed(2)+'% of the last minute busy, '+hl.w+' ms, longest stall '+hl.lag+' ms'+(HEAT.log.length?', last hours '+HEAT.log.slice(-8).map(h=>(h.w/600).toFixed(2)+'%').join(' '):''):'measuring')+'\n\n'+(typeof stTestReport==='function'?stTestReport()+'\n\n':'')+srcReport()+'\n\n'+(ERRS.length?'Errors\n'+ERRS.map(e=>stAgo(e.t)+' · '+e.w+': '+e.m).join('\n')+'\n\n':'')+Object.entries(D).filter(([k])=>!/^error/.test(k)).map(([k,v])=>k+': '+v).join('\n')}
function stDiag(){const el=$('stdg');if(!el)return;
  const src=Object.values(SRC).map(x=>{const s=x.bad?['bad','Failing since '+hmt(x.bad/1000)]:x.ok?['ok','OK · '+hmt(x.ok/1000)]:['','Not loaded yet'];return '<div class="st-row"><span class="st-l">'+esc(x.n)+'</span><span class="st-v '+s[0]+'">'+esc(s[1])+'</span></div>'}).join('');
  const msgs=Object.values(SRC).filter(x=>x.bad&&x.msg).map(x=>esc(x.n)+': '+esc(x.msg)).join('<br>');
  const er=ERRS.length?'<div class="st-g">'+ERRS.slice(0,8).map(e=>'<span class="st-er"><b>'+esc(e.w)+'</b> '+esc(e.m)+'<small>'+stAgo(e.t)+(e.loc?' · '+esc(e.loc):'')+'</small></span>').join('')+'</div><p class="st-f">Errors are caught so one widget never takes down the rest of the page.</p>':'';
  const det=Object.entries(D).filter(([k])=>!/^error/.test(k));
  const hb=SYS.hb,hbA=hb?Math.round((Date.now()-Date.parse(hb.t))/6e4):null,sr=(l,v,c='')=>'<div class="st-row"><span class="st-l">'+l+'</span><span class="st-v '+c+'">'+esc(v)+'</span></div>';
  const sys='<p class="st-f" style="margin:0 18px 8px;text-transform:uppercase;letter-spacing:.06em">System</p><div class="st-g">'+
    sr('Data loop',hb?'Last beat '+(hbA<1?'just now':dur(hbA)+' ago'):'No heartbeat yet',hb?(hbA>60?'bad':'ok'):'')+
    (hb?Object.entries(hb.res||{}).map(([k,v])=>{const f=hbFeed(hb,k);return sr(esc(f.n),f.txt,f.c)}).join(''):'')+
    sr('Offline copy',SYS.sw==='on'?'On':SYS.sw)+sr('Settings file',SYS.cfg?'glanceos.json · '+hmt(SYS.cfg/1000):'Using built-in defaults')+'</div><p class="st-f"></p>';
  /* heat check: the dashboard's own work per minute (as a share of the minute), its longest stall, forever-running animations, sound */
  const hl=HEAT.last,pc=w=>(w/600).toFixed(w<60?2:1)+'%',hc=w=>w<600?'ok':w<3000?'':'bad',hh=t=>{const d=new Date(t);return hmt(d.getTime()/1000).replace(/:\d\d/,'')};
  const heat='<p class="st-f" style="margin:0 18px 8px;text-transform:uppercase;letter-spacing:.06em">Heat check</p><div class="st-g">'+
    (hl?sr('Last minute',pc(hl.w)+' busy · '+hl.w+' ms of work',hc(hl.w))+
      sr('Busiest',hl.top.length?hl.top.map(([k,v])=>k+' '+v+' ms').join(' · '):'Nothing much')+
      sr('Longest stall',hl.lag+' ms',hl.lag<250?'ok':hl.lag<1000?'':'bad')+
      sr('Always-moving animations',hl.an?hl.an+' ('+hl.ann.join(', ')+')':'None',hl.an>3?'':'ok')+
      sr('Rain sound engine',hl.au==='running'?'Playing':hl.au==='none'?'Not started':'Asleep')
     :sr('Last minute','Measuring, back in a minute'))+
    (HEAT.log.length?sr('Last hours',HEAT.log.slice(-8).map(h=>hh(h.t)+' '+pc(h.w)).join(' · '))+sr('Busiest hour',(h=>hh(h.t)+' · '+pc(h.mx)+' at peak, stall '+h.lag+' ms')(HEAT.log.reduce((a,b)=>b.mx>a.mx?b:a))):'')+
    '</div><p class="st-f">The dashboard\'s own work, as a share of each minute. Under 1% is cool; the iPad\'s screen and drawing aren\'t counted, so the longest stall and the always-moving animations are the clues for those.</p>';
  /* what only you can fix, now and next */
  const cn=careInfo(),se=spEnds(),need='<div class="st-g">'+(cn?cn.L.map(x=>sr(esc(x.b),x.s,'bad')).join(''):sr('Needs you','Nothing','ok'))+(se?sr('Spotify sign-in lasts until',new Date(se).toLocaleDateString('en-NZ',{day:'numeric',month:'long',year:'numeric',timeZone:TZ})):'')+'</div><p class="st-f"></p>';
  const h=need+'<div class="st-g">'+src+'</div>'+(msgs?'<p class="st-f">'+msgs+'</p>':'<p class="st-f">Each source is checked every few minutes. A warning appears on the island after 15 minutes of failures.</p>')+
    sys+heat+(()=>{const fl=fitLog();return '<p class="st-f" style="margin:0 18px 8px;text-transform:uppercase;letter-spacing:.06em">Layout problems</p><div class="st-g">'+(fl.length?fl.slice(-8).reverse().map(x=>sr(stAgo(x.t),x.w,'')).join(''):sr('Last 24 hours','None found','ok'))+'</div><p class="st-f">The page checks itself every 10 minutes for text cut short or spilling out of a card. "Copy report" includes this list.</p>'})()+
    (er?'<p class="st-f" style="margin:0 18px 8px;text-transform:uppercase;letter-spacing:.06em">Caught errors</p>'+er:'')+
    (typeof stTestHtml==='function'?stTestHtml():'')+
    (det.length?'<p class="st-f" style="margin:0 18px 8px;text-transform:uppercase;letter-spacing:.06em">Details</p><div class="st-g">'+det.map(([k,v])=>'<div class="st-row"><span class="st-l st-mono">'+esc(k)+'</span><span class="st-v st-mono" style="word-break:break-all;text-align:right">'+esc(String(v).slice(0,90))+'</span></div>').join('')+'</div><p class="st-f"></p>':'')+
    '<div class="st-g"><button class="st-act" id="stcp" type="button">Copy report</button>'+(ERRS.length?'<button class="st-act" id="stcl" type="button">Clear error log</button>':'')+'<button class="st-act dn" id="strl" type="button">Reload dashboard</button><button class="st-act" id="stprev" type="button">Go back to the previous version</button></div><p class="st-f">If something on the dashboard breaks, this switches the iPad to the version from before the last update. A pill at the top lets you come back.</p>';
  if(h!==stDgH){stDgH=h;el.innerHTML=h}stDot()}
$('stdg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='strl')location.reload();
  else if(b.id==='stprev'){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Tap again to go back';setTimeout(()=>{b.dataset.sure='';b.textContent='Go back to the previous version'},4000);return}
    LS.s('glVer','prev');location.replace('prev/')}
  else if(b.id==='stcl'){ERRS.length=0;Object.keys(D).forEach(k=>{if(/^error/.test(k))delete D[k]});stDgH='';stDiag();updRefresh()}
  else if(b.id==='stcp'){const t=stReport(),ok=()=>{b.textContent='Copied';setTimeout(()=>{b.textContent='Copy report'},1600)};try{navigator.clipboard.writeText(t).then(ok,()=>{b.textContent='Copy not allowed here'})}catch(_){b.textContent='Copy not allowed here'}}});
function openSet(p){const d=$('dlg');if(d.open){if(p)stShow(p);return}
  safe('Report',wrSnap);   /* what is on screen now, before Settings covers it (wrong.js) */
  loadSet();stR.classList.toggle('push',!!p&&matchMedia('(max-width:719px)').matches);d.showModal();stShow(p||stPane,true);clearInterval(stDgT);stDgT=setInterval(()=>{if(!d.open){clearInterval(stDgT);return}if(stPane==='diag')stDiag();else stDot()},3000)}
function closeSet(){const d=$('dlg');if(!d.open||d.classList.contains('closing'))return;commit();d.classList.add('closing');setTimeout(()=>{d.classList.remove('closing');if(d.open)d.close()},REDUCE?0:270)}
$('sdone').onclick=closeSet;
$('dlg').addEventListener('cancel',e=>{e.preventDefault();closeSet()});
let stDown=null;$('dlg').addEventListener('pointerdown',e=>{stDown=e.target});$('dlg').addEventListener('click',e=>{if(e.target===$('dlg')&&stDown===$('dlg'))closeSet()});
$('upd').onclick=()=>openSet('diag');
$('gear').onclick=()=>openSet();$('ngear').onclick=()=>openSet();
function srcReport(){return Object.values(SRC).map(x=>x.bad?'⚠ '+x.n+': failing since '+hmt(x.bad/1000)+(x.msg?' ('+x.msg+')':''):x.ok?'✓ '+x.n+': OK, last '+hmt(x.ok/1000):'· '+x.n+': not loaded yet').join('\n')}
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{vhFit();areasFix();fxSize();fxStart();refitAll();ilRefreshAll()},200)});
fxSize();tick();schedTick();ilInit();minuteChecks();
weather=guard('Weather',weather,'wb');tmRender=guard('Smart stack',tmRender,'tb');stocks=guard('Stocks',stocks);buses=guard('Bus times',buses,'bl');news=guard('News',news,'nb');valData=guard('Valorant',valData,'vgb');valRender=guard('Valorant',valRender,'vgb');quote=guard('Quote',quote,'qb');newsRender=guard('News',newsRender,'nb');ilRefresh=guard('Island',ilRefresh);dimCalc=guard('Night screen',dimCalc);niteRender=guard('Night screen',niteRender);tmRender=guard('Tomorrow',tmRender,'tb');
/* a widget that never produced anything shows a calm "unavailable" card instead of an empty hole */
const WD=[['wb','Weather'],['bl','Bus times'],['vgb','Valorant'],['nb','News'],['qb','Quote']];
setTimeout(()=>{const chk=()=>WD.forEach(([b,n])=>{const x=$(b);if(x&&!x.children.length){down(b,n);if(!ERRS.some(e=>e.w===n&&Date.now()-e.t<6e5))logErr(n,'Nothing was drawn after 15 s')}});chk();every(6e4,chk);every(6e4,updRefresh);setTimeout(()=>safe('Fit',fitWatch),20000);every(6e5,()=>safe('Fit',fitWatch));noCutAll();every(6e4,()=>{if(!document.hidden&&!DM.on)safe('Fit',()=>noCut($('ft')))});
  every(6e4,()=>{const m=nowMin(),d=F5.format(new Date());if(m>=240&&m<250&&LS.g('rld')!==d&&navigator.onLine!==false&&NET.up&&!RS.src&&!$('dlg').open){LS.s('rld',d);if(!RS.lock&&!VER.want&&Date.now()-(+LS.g('rldAt','0'))<3*864e5)return;LS.s('rldAt',String(Date.now()));location.reload()}})},15000);   /* 4am: a fresh start each night (new version, clean memory), never during rain or with Settings open. Once a tap has
   unlocked sound, the clean-memory reload waits up to 3 days (a reload locks sound again until the next tap; owner, 16 Dec 2026) */
/* a new version on the site reaches the iPad within about 20 minutes instead of waiting for 4am: the page compares its own files'
   ETags (index.html, scripts, styles; HEAD requests, a few hundred bytes) and reloads at a safe moment
   (online, no rain playing, Settings closed, not more than once in 30 min). */
const VER={sig:'',at:0,want:0};
async function verSig(){const U=[location.pathname,...[...document.scripts].map(s=>s.src),...[...document.querySelectorAll('link[rel=stylesheet]')].map(l=>l.href)].filter(u=>u&&new URL(u,location.href).origin===location.origin);
  const R=await Promise.all(U.map(u=>fetch(u,{method:'HEAD',cache:'no-store'}).then(r=>r.ok?(r.headers.get('etag')||r.headers.get('last-modified')||''):'').catch(()=>'')));
  return R.some(x=>!x)?'':R.join('|')}
async function verCheck(){if(Date.now()-VER.at<12e4||navigator.onLine===false)return;VER.at=Date.now();try{const s=await verSig();if(!s)return;
  if(!VER.sig){VER.sig=s;return}if(s!==VER.sig){VER.want=1;D['update']='a new version is ready'}verGo()}catch(e){}}
/* with sound unlocked, a new version waits for the 4am reload instead of reloading in the evening and locking the rain again */
function verGo(){if(!VER.want||RS.src||!RS.lock||$('dlg').open||navigator.onLine===false||!NET.up||quietNow())return; /* no update reloads in night-screen hours (owner, 16 Dec 2026): it waits for the morning */const last=+LS.g('verRld','0');if(Date.now()-last<18e5)return;
  LS.s('verRld',String(Date.now()));LS.s('rldAt',String(Date.now()));location.reload()}
setTimeout(()=>{verCheck();every(20*6e4,verCheck);every(6e4,verGo)},20000);
const later=(f,ms)=>setTimeout(f,ms);
/* first answers all at once, while the start-up covers the page (it used to take 4.5 s before news was even asked for); the repeating
   checks below start at different moments, so their work never piles up */
later(weather,30);later(valData,60);later(news,90);later(()=>buses().then(busLoop,busLoop),120);later(()=>stocks(true),160);later(()=>{ytLoad();gbLoad();spReturn().catch(e=>logErr('Spotify',e)).finally(()=>{spStatus();tmRender()})},200);
safe('Weather',wxKept);safe('Stocks',stkKept);
later(()=>{every(6e5,()=>{if(document.hidden)return;if(DM.on&&(weather.n=(weather.n||0)+1)%2)return;weather()})},300);   /* every 10 min; every 20 at night; not while the screen is off */
later(()=>{every(12e4,()=>{if(document.hidden)return;if(!DM.on)stocks();else if(MKT_OPEN&&Date.now()-LSTK>=29e4)stocks(true)})},1700);
later(()=>{every(9e5,()=>{if(!document.hidden&&!DM.on)news()})},4500);   /* not while the night screen is up (it refreshes when you wake it) */
/* smart stack: Spotify every 8 s while playing (30 s otherwise), the progress line each second, videos every 15 min, and a minute tick for bin/washing windows */
later(()=>{every(1000,()=>{if(document.hidden||DM.on)return;spPoll();spTick()});every(6e4,()=>{if(document.hidden||DM.on)return;ytLoad();gbLoad();safe('Smart stack',tmRenderTx)})},2500);
$('spgo').onclick=()=>safe('Spotify',spConnect);$('spcp').onclick=()=>{try{navigator.clipboard.writeText(SPR).then(()=>{$('spcp').textContent='Copied'},()=>{})}catch(e){}};$('spno').onclick=()=>safe('Spotify',spForget);
const vNext=()=>VAL.liveAll.length?3e4:VAL.up.some(m=>m.ts-Date.now()<12*6e4&&m.ts-Date.now()>-6e4)?6e4:3e5;   /* every 30 s while a match is live (the file is small and usually unchanged) */
let vTm;const vLoop=()=>{clearTimeout(vTm);vTm=setTimeout(async()=>{if(!document.hidden&&!DM.on)await valData();vLoop()},vNext())};
later(vLoop,350);
/* ---------- GlanceOS system: glanceos.json, the data loop heartbeat, the offline layer ---------- */
const SYS={cfg:0,hb:null,sw:'Starting'};
const sysCfg=()=>fetch('glanceos.json?t='+Math.floor(Date.now()/3e5),{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{if(!j)return;
  for(const k of ['stop','routes'])if(typeof j[k]==='string'&&j[k].trim())GOS[k]=j[k].trim();if(j.walk!=null&&isFinite(j.walk))GOS.walk=String(j.walk);
  if(typeof j.offline==='boolean')GOS.offline=j.offline;if(j.flags&&typeof j.flags==='object')GOS.flags=j.flags;if(j.bins&&Array.isArray(j.bins.asUsual))GOS.binUsual=j.bins.asUsual.filter(x=>/^\d{4}-\d\d-\d\d$/.test(x));SYS.cfg=Date.now()}).catch(()=>{});
const sysBeat=()=>fetch(DATA+'heartbeat.json?t='+Math.floor(Date.now()/6e4),{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{if(!j)return;SYS.hb=j;safe('Needs you',()=>careBeat(j));
  const age=Math.round((Date.now()-Date.parse(j.t))/6e4),bad=Object.entries(j.res||{}).filter(([,v])=>v!=='ok').map(([k])=>k);
  /* one bad pass isn't a problem (VLR or a feed hiccups); a feed with no good pass for too long is, and the warning carries that
     feed's own name: the loop itself is only blamed when it has stopped (31 Dec 2026: YouTube refusing read as "Data loop failing") */
  const down=bad.map(k=>hbFeed(j,k)).filter(f=>f.down);
  if(!(age>=0))return;SRC.loop.n=age<=60&&down.length?down.map(f=>f.n).join(', '):'Data loop';if(age>60)srcBad('loop','last ran '+dur(age)+' ago; check the GitHub Action');else if(down.length)srcBad('loop',down.map(f=>f.n+' failing since '+f.since).join(', '));else srcOk('loop')}).catch(e=>srcBad('loop',e.message));
/* one feed of the heartbeat: {n name, txt, c class, down (no good pass for too long), since} */
const HBN={valorant:'Valorant',news:'News stories and photos',videos:'YouTube',brand:'Team logos'};
/* how long without a good pass before it's worth saying, in minutes. YouTube turns every reader of its feeds away for hours most evenings
   (28 to 31 Dec 2026, about 5 to 9pm) and comes back by itself; the videos already here are good for a week */
const HBLIM={videos:1440};
function hbFeed(hb,k){const n=HBN[k]||k[0].toUpperCase()+k.slice(1),v=(hb.res||{})[k],okT=Date.parse((hb.ok||{})[k]||'')||0,lt=Date.parse((hb.last||{})[k]||'')||0;
  if(v==='ok')return{n,txt:'OK · '+hmt(Date.parse(hb.t)/1000),c:'ok'};
  const down=hb.ok?(!okT||Date.now()-okT>(HBLIM[k]||60)*6e4):false,since=okT?hmt(okT/1000):'';
  return{n,down,since,txt:down?(okT?'Failing since '+since:'Failing'):Date.now()-okT>36e5&&okT?'No answer since '+since+', kept the last ones':'Missed one pass'+(lt?' · '+hmt(lt/1000):''),c:down?'bad':''}}
/* offline: a service worker keeps the last good copy of the page and its data, so a Wi-Fi drop shows slightly old data instead of a blank screen.
   Set "offline": false in glanceos.json to switch it off; that also removes it from the iPad. */
const sysSW=()=>{try{const n=navigator.serviceWorker;if(!n||(location.protocol!=='https:'&&location.hostname!=='localhost'))return;
  if(GOS.offline)n.register('sw.js').then(()=>{SYS.sw='on'},e=>{SYS.sw='Failed: '+e.message});
  else n.getRegistrations().then(rs=>{rs.forEach(r=>r.unregister());SYS.sw='Off (glanceos.json)';if(window.caches)caches.keys().then(ks=>ks.filter(k=>k.startsWith('glanceos')).forEach(k=>caches.delete(k)))})}catch(e){SYS.sw='Failed: '+e.message}};
/* ask Safari to keep this page's storage, so its settings aren't cleared to make room */
later(()=>{const s=navigator.storage;if(s&&s.persist)s.persist().then(y=>{D.storage=y?'kept for good':'normal (Safari decides)'},()=>{})},4500);
later(()=>{sysCfg().finally(sysSW);sysBeat();every(6e5,()=>{if(document.hidden)return;sysBeat();sysCfg()})},5500);
/* the brand fonts load from fonts/: once they're in, re-measure everything that fits text to its box */
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>later(()=>{safe('Fonts',()=>{clkFit();svFit();lvFit();ilRefreshAll()})},50));
document.addEventListener('visibilitychange',()=>{if(document.hidden){fxStop()}else{fxStart();tick();later(buses,500);later(()=>stocks(),1700);later(weather,2900);later(valData,4100)}});

/* ---------- start-up: the page unlocks (rules in js/boot.js) ----------
   Leaves once the cards you can see have their first answer, their fonts and the front news photo: 0.9 s at the soonest, 3 s at the
   latest (a card still waiting then fills in as usual). */
function bootReady(){const has=k=>SRC[k].ok||SRC[k].bad;return ['weather','news','valorant'].every(has)&&(!LS.g('at','')||!LS.g('stop','')||has('bus'))&&(YT.v.length||YT.bad)&&(!document.fonts||document.fonts.status==='loaded')&&bootPhoto()}
/* the front story's photo: asked for once, waited for up to 1.7 s in all (a photo that fails or is slow must not hold the page) */
function bootPhoto(){const n=RT.nw.items[RT.nw.i],P=n&&!n.err&&!n.qt&&imgOf(n);if(!P||performance.now()-BOOT.t0>1700)return true;if(BOOT.pu!==P.u){BOOT.pu=P.u;BOOT.ph=nwPhoto(P)}return BOOT.ph.ok>0}
/* the unlock itself, shared by the start-up and by waking from the night or away screen: the big time becomes the clock tile's time and the
   cards settle around it. from = where the time starts (the night clock's box), or nothing when it is already in its place */
const UNL={ms:860,wait:110,over:70,   /* wait: waking, the two clocks swap in place before anything moves; over: the travelling time stays this long after the tile's own time is back, so there is never a frame without one */
  sp:'cubic-bezier(.32,.72,0,1)'};
function unlock(b,from){const D=UNL.ms,w=from?UNL.wait:0,sp=UNL.sp,t=b.querySelector('.btime'),q=t.getBoundingClientRect(),h=$('th').getBoundingClientRect(),m=$('tn').getBoundingClientRect(),k=(m.right-h.left)/q.width;
  if(!(k>0&&k<2))throw 0;const to=(l,cy,s)=>'translate('+(l-q.left).toFixed(2)+'px,'+(cy-q.top-q.height*s/2).toFixed(2)+'px) scale('+s.toFixed(5)+')';
  const cards=[...document.querySelectorAll('#app>*')].filter(e=>e.offsetParent&&e.getBoundingClientRect().width),R=cards.map(e=>e.getBoundingClientRect()),cx=innerWidth/2,cy=innerHeight/2,far=Math.hypot(cx,cy);
  b.classList.add('go');document.documentElement.classList.remove('booting');
  /* drawn large and scaled down, so it stays sharp; swapped for the real one as it lands */
  t.style.animation='none';t.animate([{transform:from?to(from.l,from.cy,from.w/q.width):'none'},{transform:to(h.left,h.top+h.height/2,k)}],{duration:D,delay:w,easing:sp,fill:'both'});
  const back=$('tm').animate([{opacity:0},{opacity:0,offset:.999},{opacity:1}],{duration:D,delay:w,fill:'backwards'});$('ap').animate([{opacity:0},{opacity:1}],{duration:320,delay:w+D-60,fill:'backwards',easing:'ease-out'});
  /* the cards: from a little nearer to you and spread outwards, onto their places; the middle first, the dock rising last */
  cards.forEach((e,i)=>{const r=R[i],x=r.left+r.width/2-cx,y=r.top+r.height/2-cy,dock=e.id==='ft',dl=w+(dock?90:Math.round(Math.hypot(x,y)/far*130));
    e.animate([{transform:dock?'translateY(70px)':'translate('+(x*.16).toFixed(1)+'px,'+(y*.16).toFixed(1)+'px) scale(1.1)'},{transform:'none'}],{duration:D-90,delay:dl,easing:sp,fill:'backwards'});
    e.animate([{opacity:0},{opacity:1}],{duration:340,delay:dl,easing:'ease-out',fill:'backwards'})});
  return back}
/* tidy up once the tile's own time is really back (the animation's end, not a timer that can run ahead of it on a busy frame) */
const unlEnd=(a,end)=>{let d=0;const go=()=>{if(!d){d=1;end()}};a.onfinish=()=>setTimeout(go,UNL.over);setTimeout(go,UNL.wait+UNL.ms+1200)};
const pagesNow=()=>{const now=Date.now();for(const k in RT)RT[k].at=now};   /* every page gets its full time from here */
function bootGo(){const b=$('boot'),H=document.documentElement;if(!BOOT.on||!b)return;BOOT.on=0;pagesNow();
  const end=()=>{b.remove();H.classList.remove('bnight');H.style.removeProperty('--bt');H.style.removeProperty('--bd')},gone=ms=>{b.classList.add('go');H.classList.remove('booting');b.animate([{opacity:1},{opacity:0}],{duration:ms,easing:'ease-out',fill:'forwards'});setTimeout(end,ms+40)};
  /* the night or away screen: the big time goes, then that screen fades up. The cards stay out of sight the whole way */
  if(DM.on){document.body.classList.add('nite');b.classList.add('go');b.animate([{opacity:1},{opacity:0}],{duration:220,easing:'ease-out',fill:'forwards'});setTimeout(()=>{H.classList.remove('booting');end()},900);return}
  if(REDUCE||!b.animate||document.hidden||!$('tclk').offsetParent){gone(300);return}
  try{unlEnd(unlock(b),end);
    const d=b.querySelector('.bdate');d.style.animation='none';d.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-18px)'}],{duration:170,easing:'cubic-bezier(.4,0,.8,.5)',fill:'forwards'});
    b.querySelectorAll('.bveil,.bsun').forEach(e=>e.animate([{opacity:0}],{duration:600,easing:'ease-out',fill:'forwards'}))}catch(e){gone(300)}}
/* Waking from the night or away screen (a tap, "I'm home today", or the time it ends by itself; owner, 24 Dec 2026): the same unlock.
   Called by setDim when that screen goes. Everything is brought up to date and laid out first, then the clock on that screen travels
   into its tile while the screen fades behind it. */
function wakeGo(){const H=document.documentElement,n=$('nth').getBoundingClientRect(),z=$('ntn').getBoundingClientRect(),old=$('boot');if(old)old.remove();
  const b=document.createElement('div');b.id='boot';b.className='wake go';b.setAttribute('aria-hidden','true');b.innerHTML='<b class="btime"></b>';
  const p=aklParts();H.style.setProperty('--bt','"'+p.hour+':'+p.minute+'"');H.classList.add('waking');document.body.appendChild(b);pagesNow();
  let nc=null;const end=()=>{b.remove();if(nc)nc.cancel();H.classList.remove('waking');H.style.removeProperty('--bt')};
  try{unlEnd(unlock(b,{l:n.left,cy:n.top+n.height/2,w:z.right-n.left}),end);b.querySelector('.btime').animate([{opacity:0},{opacity:1}],{duration:UNL.wait,easing:'ease-out'});
    nc=$('nic').animate([{opacity:1},{opacity:0}],{duration:UNL.wait,easing:'ease-in',fill:'forwards'});   /* the two clocks swap on the same frames */}catch(e){end()}}
(()=>{const t0=BOOT.t0=performance.now();if(!BOOT.on){const b=$('boot');if(b)b.remove();return}
  const go=()=>{if(!BOOT.on)return;const el=performance.now()-t0;let ok=0;try{ok=bootReady()}catch(e){}if(DM.on||el>3000||(el>900&&ok))requestAnimationFrame(()=>safe('Start-up',bootGo));else setTimeout(go,80)};setTimeout(go,DM.on?60:200)})();

/* Settings › Widgets › Weather for: a suburb name, looked up once with Open-Meteo's free place search (New Zealand only) */
function wxlNote(t){const e=$('stwxl');if(!e)return;const L=WXL();e.textContent=t||(L.src==='set'?'Using '+LS.g('wxName',LS.g('wxPlace',''))+'.':L.src==='stop'?'Using the area around your bus stop. Type a suburb to change it.':'Using central Auckland until your bus stop is found.')}
async function wxPlace(q){
  if(!q){['wxPlace','wxLat','wxLon','wxName'].forEach(k=>localStorage.removeItem(k));wxlNote();weather();sunCalc();return}
  wxlNote('Looking up '+q+'…');
  try{const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&countryCode=NZ&name='+encodeURIComponent(q));const j=await r.json();
    const x=(j.results||[]).sort((a,b)=>(b.admin1==='Auckland')-(a.admin1==='Auckland'))[0];
    if(!x){wxlNote('Couldn\u2019t find '+q+'. Try the suburb name only.');return}
    LS.s('wxPlace',q);LS.s('wxLat',String(Math.round(x.latitude*1000)/1000));LS.s('wxLon',String(Math.round(x.longitude*1000)/1000));LS.s('wxName',x.name+(x.admin1&&x.admin1!==x.name?', '+x.admin1:''));
    wxlNote();weather();sunCalc()}catch(e){wxlNote('Couldn\u2019t look that up right now. Try again later.')}}

$('stsnt').onclick=()=>{sfx('leave',1).then(ok=>{$('stsnt').textContent=ok?'Play the Leave sound':'Tap again (iPads need a tap first)'})};
/* stale state of each card (Cycle 6): checked once a minute; a card is redrawn only when its state flips */
setTimeout(()=>{staleTick();every(6e4,staleTick)},15000);
