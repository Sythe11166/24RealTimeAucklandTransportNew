/* ---------- Spotify: what's playing on any of your devices (read-only; nothing here can control playback) ----------
   Sign-in is Spotify's PKCE flow: no secret is stored, only a token that can read playback state. */
const SP={now:null,t:0,busy:0,col:{}};
/* always the same form (folder address with a trailing slash), so it matches the Redirect URI saved in the Spotify app */
const SPR=location.origin+location.pathname.replace(/index\.html$/i,'').replace(/\/?$/,'/');
function spStatus(){const e=$('spst');if(e)e.textContent=LS.g('spRt')?'Connected'+(D.spotify?' · '+D.spotify:''):LS.g('spId')?'Not connected':'Add a Client ID';const u=$('spuri');if(u)u.textContent=SPR}
async function spConnect(){const id=($('k23').value||LS.g('spId','')).trim();if(!id){$('spst').textContent='Add the Client ID first';return}LS.s('spId',id);
  const v=b64u.e(crypto.getRandomValues(new Uint8Array(48))),c=b64u.e(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));LS.s('spVer',v);
  location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:id,response_type:'code',redirect_uri:SPR,code_challenge_method:'S256',code_challenge:c,scope:'user-read-playback-state user-read-currently-playing'})}
function spForget(){['spAt','spRt','spExp','spVer','spSince','spGone'].forEach(k=>LS.s(k,''));SP.now=null;D.spotify='';spStatus();tmRender()}
async function spToken(body){const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:LS.g('spId',''),...body})});
  const j=await r.json().catch(()=>({}));if(!r.ok){if(j.error==='invalid_grant'){if(body.grant_type==='refresh_token')LS.s('spGone','1');LS.s('spRt','')}throw new Error(j.error_description||j.error||'HTTP '+r.status)}
  LS.s('spAt',j.access_token);LS.s('spExp',String(Date.now()+((j.expires_in||3600)-60)*1000));if(j.refresh_token)LS.s('spRt',j.refresh_token);return j.access_token}
async function spReturn(){const q=new URLSearchParams(location.search),code=q.get('code');if(!q.has('code')&&!q.has('error'))return;history.replaceState(null,'',SPR);
  if(!code||!LS.g('spVer')){D.spotify='sign-in cancelled';return}try{await spToken({grant_type:'authorization_code',code,redirect_uri:SPR,code_verifier:LS.g('spVer')});LS.s('spSince',String(Date.now()));LS.s('spGone','');D.spotify='connected'}catch(e){D.spotify='sign-in failed: '+e.message}LS.s('spVer','')}
async function spAccess(){if(LS.g('spAt')&&Date.now()<+LS.g('spExp','0'))return LS.g('spAt');return LS.g('spRt')?spToken({grant_type:'refresh_token',refresh_token:LS.g('spRt')}):''}
/* Music has to keep proving it is playing (owner, 31 Dec 2026: the card stayed in front with nothing on). Spotify doesn't always say when it
   stops: a PC that sleeps mid-song goes on being "playing" with the song standing still, and a refused, failed or signed-out answer says nothing at
   all. So the card goes when the song hasn't moved for 25 s, when it should have ended, or when nobody has confirmed it for 90 s */
function spStill(id,pos,dur){const n=Date.now();if(SP.k!==id||(pos!=null&&Math.abs(pos-SP.pos)>900)){SP.k=id;SP.pos=pos==null?0:pos;SP.mv=n}return n-SP.mv>(pos>0||!dur?25e3:dur+3e4)}
function spOld(){const n=Date.now();if(SP.busy&&n-SP.t>45e3)SP.busy=0;if(!SP.now)return;if(!LS.g('spRt')){const w=D.spotify;spSet(null);D.spotify=w}else if(SP.miss&&n-SP.ok>9e4){spSet(null);D.spotify='no answer from Spotify'}}
async function spPoll(){spOld();if(document.hidden||DM.on||SP.busy||!LS.g('spRt')||!pgOn('tmo','sp'))return;if(Date.now()-SP.t<(SP.now?8000:30000))return;SP.t=Date.now();SP.busy=1;
  try{const tok=await spAccess();if(!tok)return;const r=await fetch('https://api.spotify.com/v1/me/player?additional_types=episode',{headers:{Authorization:'Bearer '+tok}});
    if(r.status===401){SP.miss=(SP.miss||0)+1;LS.s('spExp','0');return}
    /* told to slow down: wait longer each time (1, 2, 4, then 8 minutes) */
    if(r.status===429){SP.miss=(SP.miss||0)+1;SP.t=Date.now()+Math.max(6e4*Math.min(8,2**(SP.miss-1)),(+r.headers.get('retry-after')||0)*1e3);D.spotify='asked to slow down';return}
    if(r.status===204){SP.miss=0;spSet(null);return}if(!r.ok)throw new Error('HTTP '+r.status);
    const j=await r.json(),it=j&&j.item;SP.miss=0;SP.ok=Date.now();if(!it||!j.is_playing){spSet(null);return}
    if(spStill(it.id||it.uri||it.name,j.progress_ms,it.duration_ms)){spSet(null);D.spotify='says playing on '+((j.device&&j.device.name)||'a device')+', but the song isn\u2019t moving';return}
    const im=AR(it.album&&it.album.images).concat(AR(it.images));
    spSet({id:it.id||it.uri||it.name,ti:it.name||'',ar:AR(it.artists).map(a=>a.name).join(', ')||(it.show&&it.show.name)||'',art:(im[0]||{}).url||'',art64:(im[im.length-1]||{}).url||'',dur:it.duration_ms||0,pos:j.progress_ms||0,at:Date.now(),dev:(j.device&&j.device.name)||'',dt:((j.device&&j.device.type)||'').toLowerCase(),sh:j.shuffle_state?1:0,rp:j.repeat_state||'off'})}
  catch(e){SP.miss=(SP.miss||0)+1;D.spotify='failed: '+e.message}finally{SP.busy=0}}
/* a new song waits (1.5 s at most) for its cover and colours, so the card comes forward complete, once. The stack's own animation brings
   music in and out (tmRender); if another change is running it plays right after it, never over it */
function spSet(n){if(!n){SP.wait=null;if(SP.now){SP.now=null;D.spotify='nothing playing';tmRenderTx()}return}
  D.spotify='playing on '+(n.dev||'a device');const same=SP.now&&SP.now.id===n.id,go=()=>{if(SP.wait!==n)return;SP.wait=null;SP.now=n;spColour(n.art);tmRenderTx();spTick()};SP.wait=n;
  if(same||!n.art||SP.col[n.art]){go();return}picReady(n.art);spColour(n.art,go);setTimeout(go,1500)}
/* colours from the album art: a muted version for the card, a pale one for the logo, pill and icons (like Android's media card) */
function spColour(u,cb){const s=$('tmo');const set=c=>{s.style.setProperty('--spb',c[0]);s.style.setProperty('--spf',c[1]);s.style.setProperty('--spk',c[2])};
  if(!u){set(['#3a4250','#dfe6ef','#1d2430']);return}if(SP.col[u]){set(SP.col[u]);return}
  const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=12;const x=c.getContext('2d');x.drawImage(im,0,0,12,12);const d=x.getImageData(0,0,12,12).data;
    let best=null,bs=-1,R=0,G=0,B=0;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];R+=r;G+=g;B+=b;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx?(mx-mn)/mx:0,sc=sat*(mx/255>.18?1:.2);if(sc>bs){bs=sc;best=[r,g,b]}}
    const n=d.length/4,avg=[R/n,G/n,B/n],base=bs>.25?best.map((v,i)=>v*.55+avg[i]*.45):avg;
    const [h,sa]=rgbHsl(base),hs=(l,sx)=>'hsl('+Math.round(h)+' '+Math.round(Math.min(sa,sx)*100)+'% '+l+'%)',col=[hs(34,.38),hs(88,.55),hs(22,.5)];SP.col[u]=col;const K=Object.keys(SP.col);if(K.length>40)delete SP.col[K[0]]}catch(e){}done()};
  /* cb: the caller draws once the colours are known; otherwise the card on show takes them now. A cover that can't be read: neutral */
  const done=()=>{if(cb){cb();return}if(SP.now&&SP.now.art===u){set(SP.col[u]||['#3a4250','#dfe6ef','#1d2430']);const f=rotLive(RT.tmo);if(f&&s.dataset.pg==='sp'&&!RT.tmo.busy)stkTone(f)}};
  if(!cb)set(['#3a4250','#dfe6ef','#1d2430']);im.onerror=done;im.src=u}
function rgbHsl(c){const [r,g,b]=c.map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0;
  if(d){h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,d?d/(1-Math.abs(2*l-1)):0,l]}
const SPI={shuf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5h2.7c1.7 0 3.2.9 4.1 2.3l2.6 4.4c.9 1.4 2.4 2.3 4.1 2.3h2.7"/><path d="M3.5 16.5h2.7c1.3 0 2.5-.5 3.4-1.4M14.4 8.9c.9-.9 2.1-1.4 3.4-1.4h2.7"/><path d="M17.8 4.8l2.7 2.7-2.7 2.7M17.8 13.8l2.7 2.7-2.7 2.7"/></svg>',
  rep:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7H8.5A4.5 4.5 0 0 0 4 11.5v.5M4 17h11.5a4.5 4.5 0 0 0 4.5-4.5V12"/><path d="M17.3 4.3L20 7l-2.7 2.7M6.7 19.7L4 17l2.7-2.7"/></svg>',
  rep1:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7H8.5A4.5 4.5 0 0 0 4 11.5v.5M4 17h11.5a4.5 4.5 0 0 0 4.5-4.5V12"/><path d="M17.3 4.3L20 7l-2.7 2.7M6.7 19.7L4 17l2.7-2.7"/><path d="M11.2 10.6l1.3-.9v4.4" stroke-width="1.8"/></svg>',
  note:'<svg viewBox="0 0 24 24"><path d="M9 17V6.6l10-2.4v10.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 6.6l10-2.4v3.3L9 9.9z" fill="currentColor"/><ellipse cx="6.6" cy="17.1" rx="2.7" ry="2.15" fill="currentColor"/><ellipse cx="16.6" cy="14.4" rx="2.7" ry="2.15" fill="currentColor"/></svg>',
  computer:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/></svg>',
  smartphone:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
  speaker:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><circle cx="12" cy="14.5" r="3.2"/><circle cx="12" cy="7" r="1" fill="currentColor"/></svg>'};
function spPage(){const n=SP.now;if(!n)return '';spColour(n.art);const di=SPI[n.dt]||SPI[/phone/.test(n.dt)?'smartphone':/speaker|cast|tv|avr|stb/.test(n.dt)?'speaker':'computer'];
  return '<div class="stc sp">'+(n.art?'<div class="spa" style="background-image:url(&quot;'+esc(n.art)+'&quot;)"></div>':'')+'<div class="spg"></div>'+
    (n.art?'<div class="spbl" style="background-image:url(&quot;'+esc(n.art64||n.art)+'&quot;)"></div>':'')+'<div class="spi">'+(n.art?'<div class="spart" style="background-image:url(&quot;'+esc(n.art)+'&quot;)"></div>':'')+'<div class="spt"><span class="spl" aria-label="Spotify"></span><span class="spl0">'+SPI.note+'</span>'+(n.dev?'<span class="spd">'+di+'<span class="spdn"><i>'+esc(n.dev)+'</i></span></span>':'')+'</div>'+
    '<div class="spn">'+esc(n.ti)+'</div><div class="spr">'+esc(n.ar)+'</div>'+
    '<div class="spb"><div class="spp"><i></i><s></s></div><span class="sic'+(n.sh?' on':'')+'" title="Shuffle '+(n.sh?'on':'off')+'">'+SPI.shuf+'</span><span class="sic'+(n.rp!=='off'?' on':'')+'" title="Repeat '+(n.rp==='track'?'this song':n.rp)+'">'+(n.rp==='track'?SPI.rep1:SPI.rep)+'</span></div><div class="sptm"><span id="spe"></span><span id="spx"></span></div></div></div>'}
/* the progress line moves on its own between checks */
function spTick(){const n=SP.now,s=$('tmo');if(!n||!s||s.dataset.pg!=='sp')return;const p=n.dur?Math.min(1,(n.pos+(Date.now()-n.at))/n.dur):0;
  /* the tall card also shows time gone and time left (only written when the card is tall enough to show them) */
  const e=$('spe');if(e&&n.dur&&e.offsetParent){const f=ms=>{const t=Math.max(0,Math.round(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')},g=p*n.dur;e.textContent=f(g);$('spx').textContent='\u2212'+f(n.dur-g)}s.style.setProperty('--spp',(p*100).toFixed(2)+'%')}
/* the logo is Spotify's own file (icons/spotify.png); until it's added, a plain note shows instead */
(()=>{const i=new Image();i.onload=()=>document.body.classList.add('spok');i.src='icons/spotify.png'})();
function niteRender(){
  if(DM.on)safe('Night rain',nrStart);   /* new weather: heavier or lighter, and the wind */
  $('nite').style.setProperty('--nb',Math.max(.15,Math.min(1,(+LS.g('nbr','50')||50)/100)));
  const p=aklParts();$('nth').textContent=p.hour;$('ntn').textContent=p.minute;$('nap').textContent=p.dayPeriod||'';$('nid').textContent=FND.format(new Date());
  const w=IS.W;if(!w){$('niw').innerHTML='';return}
  $('niw').innerHTML=ic(w.kind,w.day)+'<b>'+w.t+'°</b><span>'+esc(w.lab)+'</span><i>H '+w.hi+'°  L '+w.lo+'°</i>';
  const away=$('nite').classList.contains('away'),hb=hm(LS.g('awayEnd','16:30'));
  const ah=away?'<span class="nawb">Back home at '+(Math.floor(hb/60)%12||12)+(hb%60?':'+String(hb%60).padStart(2,'0'):'')+(hb<720?'am':'pm')+'</span><button type="button" id="nhd">I\u2019m home today</button>':'';if($('naw').innerHTML!==ah)$('naw').innerHTML=ah;
  /* tomorrow's leave time (weekday mornings), small and amber like the rest of the night screen */
  const T=!away&&typeof nowTomorrow==='function'&&nowTomorrow(),f=m=>{const h=Math.floor(m/60)%24,mm=m%60;return (h%12||12)+':'+String(mm).padStart(2,'0')+(h<12?'am':'pm')};
  const lv=T?'<span>Leave</span><b>'+f(T.leave)+'</b><em>for the '+f(T.b.m)+' '+esc(T.b.route)+'</em>':'';if($('nlv').innerHTML!==lv)$('nlv').innerHTML=lv;
  const td=away?dsNow(1):nowTomDate(),d=dayW(td);$('nto').innerHTML=d?'<span>'+(td===dsNow(0)?'Today':'Tomorrow')+'</span>'+ic(d.k,1)+'<b>'+d.lo+'–'+d.hi+'°</b><em>'+esc(d.txt)+'</em>':'';
}
function niteSky(){
  const w=IS.W,k=w?w.kind:'sun',night=true,rm=LS.g('nrain','wx'),sig=k+(night?'n':'d')+rm+(w?WX.code:0);if(sig===DM.sig)return;DM.sig=sig;
  const sk=$('nsky');sk.className='nsky'+(night&&NSTAR[k]?' st':'')+(k==='fog'?' fg':'')+(k==='cloud'||k==='part'||k==='rain'||k==='storm'||k==='snow'?' cl':'');
  const f=fxFor(w?WX.code:0),n=Math.max(10,Math.min(34,Math.round(f[1]/9)));let h='';
  /* rain: js/rain.js */
  const wet=f[0]==='rain'||f[0]==='storm',showRain=rm==='on'||(rm==='wx'&&wet);
  if(showRain)h+='<div class="nrain" id="nrw"></div>';
  else if(f[0]==='snow')for(let i=0;i<Math.round(n*.8);i++)h+='<i class="ns" style="left:'+(Math.random()*100).toFixed(1)+'%;animation-duration:'+(9+Math.random()*7).toFixed(1)+'s;animation-delay:-'+(Math.random()*12).toFixed(1)+'s"></i>';
  if(f[0]==='storm')h+='<i class="nfl"></i>';
  $('nfx').innerHTML=h;safe('Night rain',nrStart);
  $('nmoon').innerHTML=night&&(k==='sun'||k==='part')?G.moon(moonInfo().f):'';
}
function setDim(v){
  if(v===DM.on)return;const wake=!v&&document.body.classList.contains('nite')&&!document.hidden&&!REDUCE&&!$('dlg').open;DM.on=v;clearTimeout(setDim.t);
  if(v){niteRender();niteSky();$('nite').classList.add('on');
    /* 2-hour sleep timer for rain (picture and sound), counted from when the night started, so peeking at the widgets doesn't restart it */
    if(!DM.n0&&!$('nite').classList.contains('away')){DM.n0=Date.now();dmSave()}rsTimer();
    setDim.t=setTimeout(()=>{if(DM.on)document.body.classList.add('nite')},1700)}
  else{document.body.classList.remove('nite');$('nite').classList.remove('on');
    if(wake){document.documentElement.classList.add('waking');safe('Sky',skyBg);safe('Layout',dpApply);safe('Now',nowApply);safe('Tiles',tlAll);if(cfg().at&&cfg().stop)safe('Bus card',busDraw);refitAll();if($('tclk').offsetParent)safe('Wake',wakeGo);else document.documentElement.classList.remove('waking')}
    else ilRefreshAll();
    setDim.t=setTimeout(()=>{if(!DM.on)$('nite').classList.remove('away')},wake?900:1700);   /* it keeps its own colours until it has gone (it used to flash black) */
    later(buses,300);later(()=>stocks(),1000);later(()=>{ytLoad();gbLoad()},1400);later(valData,1800);later(news,2600)}   /* the answers land once the cards are still */
  fxStart();if(v)NR.why='';safe('Night rain',v?nrStart:nrStop);safe('Rain sound',rsSync);   /* a slow night doesn't decide the next one */
}
/* ---------- rain sound: real recordings (data/rain-<type>.m4a, public domain) looped without gaps through Web Audio.
   It's decoded once, then played through one filter and one volume control, which is very little work for the iPad.
   The audio engine is suspended whenever the sound isn't playing, so nothing keeps running in the background. ---------- */
const RS={force:null,ctx:null,buf:null,src:null,f:null,g:null,lock:true,ld:0,lv:-1,vol:-1,fo:0,st:0};
const RSV={'0':.1,'1':.2,'2':.35,'3':.55};
/* when tonight's rain stops: a time you set for tonight (phone or night screen) wins; otherwise Settings → Night screen
   (after 1, 2 or 3 hours from when the night started, or at a set clock time, e.g. 1:00am) */
function rsEndAt(){if(!DM.n0)return 0;if(DM.end)return DM.end;const v=LS.g('rsend','2');
  if(/^\d{1,2}:\d{2}$/.test(v)){const [h,m]=v.split(':').map(Number),st=new Date(DM.n0),p=prt(F2,st),start=(+p.hour%24)*60+ +p.minute+ +p.second/60;let d=h*60+m-start;if(d<=0)d+=1440;return DM.n0+d*6e4}
  return DM.n0+(+v||2)*36e5}
/* tonight's timer survives a reload (16 Dec 2026: a reload after the rain had stopped started the 2 hours again, so the rain picture
   and "Tap anywhere for rain" came back and a touch restarted the rain). Kept: when the night started, a set end, your play/stop
   choice and an early night screen. Forgotten when the night's hours end, or after 12 hours */
function dmSave(){try{LS.s('nightT',JSON.stringify({n0:DM.n0||0,end:DM.end||0,f:RS.force||null,fz:DM.force||0}))}catch(e){}}
(()=>{try{const o=JSON.parse(LS.g('nightT','')||'null');if(!o)return;const now=Date.now();
  const night=inWin(LS.g('dimOn','22:00'),LS.g('dimOff','05:30'))||o.fz>now;   /* only while it's still that night: a morning reload never carries an old timer into the next evening */
  if(night&&o.n0&&now-o.n0<12*36e5){DM.n0=o.n0;DM.end=o.end||0;RS.force=o.f||null}else if(!night)LS.s('nightT','')
  if(o.fz>now)DM.force=o.fz}catch(e){}})();
const rsOver=()=>!!DM.n0&&Date.now()>=rsEndAt();
function rsTimer(){clearTimeout(DM.rz);const left=rsEndAt()-Date.now();const all=LS.g('nrAll','1')==='1';$('nfx').classList.toggle('nrz',!all&&!!DM.n0&&left<=0);safe('Night rain',nrStart);if(DM.n0&&left>0)DM.rz=setTimeout(()=>{if(LS.g('nrAll','1')!=='1')$('nfx').classList.add('nrz');safe('Rain sound',rsSync)},Math.min(left,2147e6))}
/* the rain sounds, equally loud, bass and sharp peaks taken out for a shared flat. Settle (31 Dec 2026) is made drop by drop (scripts/rain-settle.py),
   the others from one public-domain recording. Settle is two loops of different length (71 s and 59 s), so nothing comes round again for 70 minutes: the
   far rain, and the near drops. After you start it the near drops thin out first, then the whole of it draws back, so by the time you're
   asleep there is little left (a 2026 sleep-lab study found steady noise all night at 50 dB cost 19 minutes of REM sleep) */
const RSN={far:[[15,1],[45,.7],[90,.5]],near:[[10,1],[40,.35],[75,.1],[100,.0001]]};
const RST={settle:'Settle',outside:'Outside',muffled:'Muffled',roof:'Tin roof',steady:'Steady'};const rsType=()=>RST[LS.g('rstype','outside')]?LS.g('rstype','outside'):'outside';
function rsWant(){
  if(RS.force==='off')return 0;
  if(rsOver())return 0;                              /* the sleep timer (the picture carries on all night unless Settings says otherwise) */
  const m=LS.g('rsnd','wx'),a=LS.g('dimOn','22:00'),b=LS.g('dimOff','05:30');
  if(RS.force!=='on'&&(m==='off'||!a||!b||!inWin(a,b)))return 0;
  if(RS.force==='on'){const f=fxFor(IS.W?WX.code:0);return f[0]==='rain'||f[0]==='storm'?Math.min(1,Math.max(.4,f[1]/300)):.55}
  const f=fxFor(IS.W?WX.code:0),wet=f[0]==='rain'||f[0]==='storm',rm=LS.g('nrain','wx'),shown=rm==='on'||(rm==='wx'&&wet);
  return m==='on'||shown?(wet?Math.min(1,Math.max(.4,f[1]/300)):.55):0;      /* heavier forecast rain = a little louder and brighter */
}
function rsCtx(){if(RS.ctx)return RS.ctx;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;
  try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch(e){}              /* mixes with anything else playing instead of stopping it */
  const c=new AC();RS.ctx=c;RS.f=c.createBiquadFilter();RS.f.type='lowpass';RS.f.Q.value=.4;RS.g=c.createGain();RS.g.gain.value=0;RS.f.connect(RS.g);RS.g.connect(c.destination);
  c.onstatechange=()=>{if(c.state==='interrupted'||c.state==='suspended')D['rain sound engine']=c.state};return c}
async function rsLoad(){if(RS.buf&&RS.bt===rsType()||RS.ld)return;RS.ld=1;const ty=rsType();
  const get=async n=>{const r=await fetch('data/rain-'+n+'.m4a');if(!r.ok)throw new Error('HTTP '+r.status);const ab=await r.arrayBuffer(),buf=await new Promise((ok,no)=>RS.ctx.decodeAudioData(ab,ok,no));
    /* AAC files carry a few milliseconds of encoder padding at the ends: loop only the real sound so there's no tiny gap */
    const d=buf.getChannelData(0),m=d.length,sr=buf.sampleRate;let a=0,b=m-1;while(a<Math.min(m,sr)&&Math.abs(d[a])<1e-3)a++;while(b>m-sr&&Math.abs(d[b])<1e-3)b--;return{buf,ls:a/sr,le:(b+1)/sr}};
  try{RS.two=null;const x=await get(ty),y=ty==='settle'?await get('settle-near'):null;
    RS.buf=x.buf;RS.ls=x.ls;RS.le=x.le;RS.two=y;RS.bt=ty;D['rain sound']='loaded '+RST[ty]+' · '+Math.round(RS.le-RS.ls)+' s loop'}
  catch(e){D['rain sound']='could not load: '+String(e&&e.message||e)}finally{RS.ld=0}}
/* one loop, started somewhere in the middle */
function rsLoop(x,to){const c=RS.ctx,s=c.createBufferSource(),a=x.ls||0,b=x.le||x.buf.duration;s.buffer=x.buf;s.loop=true;s.loopStart=a;s.loopEnd=b;s.connect(to);s.start(0,a+Math.random()*(b-a)*.9);return s}
const rsHalt=()=>{for(const k of['src','src2']){try{RS[k]&&RS[k].stop()}catch(e){}RS[k]=null}};
/* the iPad stands in a cube shelf: worked out by simulating the air in one (docs/rain-settle.md), it booms round 150 Hz and hollows out round 285 */
function rsBegin(){const c=RS.ctx,t=c.currentTime;if(!RS.two){RS.src=rsLoop(RS,RS.f);return}
  const eq=(f,q,g)=>{const n=c.createBiquadFilter();n.type='peaking';n.frequency.value=f;n.Q.value=q;n.gain.value=g;return n},e1=eq(150,1,-6),e2=eq(285,.8,3),ga=P=>{const g=c.createGain();g.gain.setValueAtTime(.86,t);P.forEach(([m,v])=>g.gain.linearRampToValueAtTime(.86*v,t+m*60));g.connect(e1);return g};
  e1.connect(e2);e2.connect(RS.f);RS.tp=[ga(RSN.far),ga(RSN.near)];RS.src=rsLoop(RS,RS.tp[0]);RS.src2=rsLoop(RS.two,RS.tp[1])}
/* iPads only let a web page start sound from a tap. Any tap unlocks it for as long as the dashboard stays open. */
function rsUnlock(){const c=rsCtx();if(!c)return;
  try{const s=c.createBufferSource();s.buffer=c.createBuffer(1,1,22050);s.connect(c.destination);s.start(0)}catch(e){}
  const done=()=>{RS.lock=c.state!=='running';setTimeout(()=>safe('Rain sound',rsSync),200)};
  c.state==='running'?done():c.resume().then(done,()=>{})}
['touchend','click'].forEach(t=>addEventListener(t,e=>{if(RS.lock&&(LS.g('rsnd','wx')!=='off'||(e.target.closest&&e.target.closest('#nrc'))))rsUnlock()},{capture:true,passive:true}));
/* Pocket (the phone app and its ntfy.sh relay) was removed on 16 Dec 2026 (owner); the iPad no longer listens to anything */
const b64u={e:b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),d:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0))};
/* night-screen controls: shown whenever the rain sound isn't switched off in Settings, or you've started it yourself */
/* Outside (rain beyond the window, made for sleep; owner 14 Dec 2026) is the main sound: switch to it once. Muffled stays a choice. */
if(LS.g('rst_v','')!=='2'){LS.s('rstype','outside');LS.s('rst_v','2')}
function nrcUp(lv){$('nrn').textContent=RST[rsType()]+' rain';const n=$('nite'),on=!!(RS.src&&!RS.fo&&lv);n.classList.toggle('rsc',LS.g('rsnd','wx')!=='off'||RS.force==='on');$('nrc').classList.toggle('on',on);$('nrp').setAttribute('aria-label',on?'Pause rain sound':'Play rain sound')}
$('nrp').addEventListener('click',e=>{e.stopPropagation();const on=$('nrc').classList.contains('on');RS.force=on?'off':'on';
  dmSave();if(!on&&rsOver())rsRestart();else safe('Rain sound',rsSync)});
$('nrr').addEventListener('click',e=>{e.stopPropagation();rsRestart()});
/* restart: the sound starts again from silence with its 20 s fade-in, and the 2-hour timer (sound and picture) starts over */
function rsRestart(){RS.force='on';DM.n0=Date.now();DM.end=0;dmSave();rsTimer();
  if(RS.src){clearTimeout(RS.st);rsHalt();RS.fo=0;RS.vol=-1;if(RS.g&&RS.ctx){RS.g.gain.cancelScheduledValues(RS.ctx.currentTime);RS.g.gain.setValueAtTime(0,RS.ctx.currentTime)}}
  safe('Rain sound',rsSync)}
async function rsSync(){
  const lv=rsWant(),c=RS.ctx;nrcUp(lv);
  $('nite').classList.toggle('rsl',!!lv&&(!c||RS.lock));
  if(!c||RS.lock){if(lv)D['rain sound']='waiting for a tap';return}
  if(lv){
    if(RS.bt&&RS.bt!==rsType()&&RS.src){clearTimeout(RS.st);rsHalt();RS.fo=0;RS.vol=-1}   /* sound changed in Settings: swap it */
    if(!RS.buf||RS.bt!==rsType()){await rsLoad();if(!RS.buf||RS.bt!==rsType())return}
    if(c.state!=='running'){try{await c.resume()}catch(e){}if(c.state!=='running'){RS.lock=true;$('nite').classList.add('rsl');D['rain sound']='needs a tap to start';return}}
    const cap=quietNow()?Math.min(RSV[LS.g('rsvol','2')]||.26,RSV[LS.g('sndNight',LS.g('rsvol','2'))]||.26):(RSV[LS.g('rsvol','2')]||.26);   /* the night ceiling */
    const t=c.currentTime,vol=cap*(.6+lv*.4),cut=2400+lv*6600;
    if(RS.fo){clearTimeout(RS.st);RS.fo=0;RS.vol=-1}
    if(!RS.src){rsBegin();
      RS.f.frequency.setValueAtTime(cut,t);RS.g.gain.cancelScheduledValues(t);RS.g.gain.setValueAtTime(0,t);RS.g.gain.linearRampToValueAtTime(vol,t+20)}   /* 20 s fade in */
    else if(RS.vol!==vol){RS.g.gain.cancelScheduledValues(t);RS.g.gain.setValueAtTime(RS.g.gain.value,t);RS.g.gain.linearRampToValueAtTime(vol,t+6);RS.f.frequency.setTargetAtTime(cut,t,2)}
    RS.lv=lv;RS.vol=vol;D['rain sound']='playing · level '+lv.toFixed(2);nrcUp(lv);
  }else if(RS.src&&!RS.fo){                                                        /* fade out over a minute, then stop and let the audio engine sleep */
    RS.fo=1;nrcUp(0);const t=c.currentTime,quick=LS.g('rsnd','wx')==='off'||RS.force==='off';RS.g.gain.cancelScheduledValues(t);RS.g.gain.setValueAtTime(RS.g.gain.value,t);RS.g.gain.linearRampToValueAtTime(0,t+(quick?1.5:60));
    RS.st=setTimeout(()=>{rsHalt();RS.fo=0;RS.vol=-1;c.suspend().catch(()=>{});D['rain sound']='stopped'},(quick?1.6:61)*1000)}
  else if(!RS.src&&c.state==='running')c.suspend().catch(()=>{});
}
/* ---------- the four sounds: Leave, Heads-up, Done (made here: soft low-mid notes, no files) and Rain ----------
   Cues never play in quiet hours (the night screen's hours, or while it's up); each has a visual twin (a short note on screen). */
const SNDV={'0':.06,'1':.11,'2':.18,'3':.28};
const SFX={leave:[[349.2,0],[440,.24]],head:[[440,0],[349.2,.26]],wash:[[523.3,0],[659.3,.2],[784,.4]]};
function quietNow(){const a=LS.g('dimOn0',LS.g('dimOn','22:00'))||'22:00',b=LS.g('dimOff','05:30')||'05:30';return inWin(a,b)||(DM.on&&!$('nite').classList.contains('away'))}
async function sfx(kind,test){try{
  if(!SFX[kind]||(!test&&quietNow()))return false;const c=rsCtx();if(!c)return false;
  if(c.state!=='running'){try{await c.resume()}catch(e){}}if(c.state!=='running'){RS.lock=true;return false}
  const t=c.currentTime+.03,out=c.createGain(),lp=c.createBiquadFilter();out.gain.value=SNDV[LS.g('sndVol','1')]||.11;
  lp.type='lowpass';lp.frequency.value=1500;lp.Q.value=.5;lp.connect(out);out.connect(c.destination);
  for(const [f,d] of SFX[kind]){const o=c.createOscillator(),g=c.createGain(),len=.34;o.type='triangle';o.frequency.value=f;
    g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(1,t+d+.02);g.gain.exponentialRampToValueAtTime(.001,t+d+len);o.connect(g);g.connect(lp);o.start(t+d);o.stop(t+d+len+.05)}
  D['last sound']=kind+' at '+hmt(Date.now()/1000);setTimeout(()=>{if(!RS.src&&c.state==='running')c.suspend().catch(()=>{})},1500);return true}catch(e){return false}}
/* the visual twin: a small note at the top of the screen (or the night screen) for a few seconds */
function sfxNote(t){const host=DM.on?$('nite'):document.body;let e=host.querySelector('.gtst');if(!e){e=document.createElement('div');e.className='gtst';host.appendChild(e)}
  e.textContent=t;e.classList.remove('on');void e.offsetWidth;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),3500)}
function inWin(a,b){if(!a||!b)return false;const t=x=>{const q=x.split(':');return +q[0]*60+ +q[1]},m=Math.floor(nowMin()),s0=t(a),e0=t(b);return s0>e0?(m>=s0||m<e0):(m>=s0&&m<e0)}
function dpKey(){
  const p=prt(F3),dow=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday),wk=dow>0&&dow<6,m=nowMin();
  const cm=wk&&!homeDay()&&inWin(LS.g('cmOn','06:30'),LS.g('cmOff','09:00')),hot=DPR.force>Date.now()||(cm&&IS.alerts[0]&&!IS.alerts[0].ok);
  return cm||hot?'am':m>=1020?'eve':'day';
}
/* quote card off: the news card takes the quote's slot (its area letter becomes the news one in whichever layout is active) */
function areasFix(){const m=$('app');if(!m)return;const off=LS.g('cardq','1')==='0',nb=m.hasAttribute('data-nobus');m.classList.toggle('noq',off);m.style.gridTemplateAreas='';
  if((!off&&!nb)||innerWidth<=700)return;const a=getComputedStyle(m).gridTemplateAreas;if(!a||a==='none')return;
  const R0=a.match(/"[^"]*"/g).map(r=>r.slice(1,-1).split(/\s+/)),qn=R=>off?R.map(r=>r.map(c=>c==='q'?'n':c)):R,
    ok=R=>{const B={};R.forEach((r,y)=>r.forEach((c,x)=>{const b=B[c]||(B[c]={x0:x,x1:x,y0:y,y1:y,n:0});b.x0=Math.min(b.x0,x);b.x1=Math.max(b.x1,x);b.y0=Math.min(b.y0,y);b.y1=Math.max(b.y1,y);b.n++}));
      return Object.values(B).every(b=>(b.x1-b.x0+1)*(b.y1-b.y0+1)===b.n)};
  let R=qn(R0);
  /* no bus (weekend): its slot goes to a neighbour, whichever keeps every card a rectangle (the smart stack below or the card beside or above it, else the big card) */
  if(nb){const land=innerWidth>innerHeight,at=(y,x)=>R0[y]&&R0[y][x],cells=[];R0.forEach((r,y)=>r.forEach((c,x)=>{if(c==='b')cells.push([y,x])}));
    const [y0,x0]=cells[0],[y1,x1]=cells[cells.length-1],cand=land?[at(y1+1,x0),at(y0,x0-1),at(y0-1,x0),'w']:[at(y0,x1+1),at(y0-1,x0),at(y1+1,x0),at(y0,x0-1),'w'];
    for(const c of cand){if(!c||c==='b'||c==='i')continue;const T=qn(R0.map(r=>r.map(v=>v==='b'?c:v)));if(ok(T)){R=T;break}}}
  m.style.gridTemplateAreas=R.map(r=>'"'+r.join(' ')+'"').join(' ')}
/* the day in one place: night screen, morning commute, day, evening (5pm) and back to night; match takeovers sit on top */
function schedToday(){const t=x=>{const q=String(x||'').split(':');return +q[0]*60+(+q[1]||0)},on=LS.g('dimOn','22:00'),off=LS.g('dimOff','05:30'),cm=[LS.g('cmOn','06:30'),LS.g('cmOff','09:00')],dow=nowDow(),wk=dow>0&&dow<6;
  const S=[];if(on)S.push({k:'night',a:0,b:t(off),n:'Night screen'});if(wk)S.push({k:'am',a:t(cm[0]),b:t(cm[1]),n:'Morning commute'});S.push({k:'day',a:wk?t(cm[1]):on?t(off):0,b:1020,n:'Day'});S.push({k:'eve',a:1020,b:on?t(on):1440,n:'Evening'});if(on)S.push({k:'night',a:t(on),b:1440,n:'Night screen'});return S}
function schedDraw(){const e=$('stsch');if(!e)return;const S=schedToday(),m=Math.round(nowMin()),f=x=>{const h=Math.floor(x/60)%24,mm=x%60;return (h%12||12)+(mm?':'+String(mm).padStart(2,'0'):'')+(h<12?'am':'pm')};
  e.innerHTML='<div class="sdl">'+S.map(x=>'<i class="'+x.k+'" style="left:'+(x.a/14.4)+'%;width:'+((x.b-x.a)/14.4)+'%"></i>').join('')+'<s style="left:'+(m/14.4)+'%"></s></div><div class="sdll">'+S.filter(x=>x.b>x.a).map(x=>'<span><i class="'+x.k+'"></i>'+x.n+' <em>'+f(x.a)+' – '+f(x.b)+'</em></span>').join('')+'</div>'}
/* layout changes morph smoothly where the browser can (cards slide to their new places); otherwise they swap instantly */
const layoutTx=fn=>glide(fn);   /* was a View Transition (only in Dynamic mode); now the cheaper card glide in core.js */
function dpApply(){
  const k=dpKey();if(k===DPR.k)return;const first=!DPR.k,main=document.querySelector('main');DPR.k=k;
  const go=()=>{main.dataset.dp=k;$('bus').classList.toggle('quiet',k!=='am');main.style.opacity='';safe('Smart stack',tmRender);areasFix();safe('Bus card',bNote);setTimeout(()=>{refitAll();if(typeof vgFit==='function')vgFit();ilRefreshAll()},120)};
  if(first){go();return}
  layoutTx(go);
}
$('bus').addEventListener('click',()=>{if($('bus').classList.contains('quiet')){DPR.force=Date.now()+6e4;dpApply()}});
/* ---------- away and home days ----------
   Home day: "I'm home today" (sick day) or a weekday up to "On leave until". No away screen, no commute layout, no morning bus lead.
   Away: weekdays from the end of the commute until "Back home at", the screen dims to a quiet clock (the night screen in day colours).
   It uses the night screen's machinery, so data loops slow down the same way and a tap brings the widgets back for 45 s. */
const homeDay=()=>{const d=F5.format(new Date());return LS.g('homeDay','')===d||onLeave(d)||isHoliday(d)};   /* sick day, leave, or a public holiday */
function awayNow(){if(LS.g('away','1')!=='1'||homeDay()||RS.src)return false;const dow=nowDow();if(dow<1||dow>5)return false;
  return inWin(LS.g('cmOff','09:00'),LS.g('awayEnd','16:30'))}
function dimCalc(){
  const aw=awayNow(),dim=v=>{if(v)$('nite').classList.remove('away');setDim(v)};if(aw){$('nite').classList.add('away');setDim(Date.now()>DM.awake);return}
  const a=LS.g('dimOn','22:00'),b=LS.g('dimOff','05:30');
  if(!a||!b){DM.n0=0;dim((DM.force||0)>Date.now()&&Date.now()>DM.awake);return}
  if(!inWin(a,b)){if(DM.inw){DM.n0=0;DM.end=0;RS.force=null;LS.s('nightT','')}DM.inw=0}else DM.inw=1                /* a new night: your stop/start choice from last night is forgotten */                                  /* a new night starts the 2-hour rain timer afresh */
  dim((inWin(a,b)||(DM.force||0)>Date.now())&&Date.now()>DM.awake);   /* the phone can also put the night screen up early (for up to 8 hours) */
}
/* a touch opens the widgets for 45 s (and keeps them open while you keep touching), then the night screen returns */
addEventListener('pointerdown',e=>{
  if(e.target.closest&&(e.target.closest('dialog')||e.target.closest('#ngear')||e.target.closest('#nrc')||e.target.closest('#nhd')))return;
  if(DM.on||DM.awake>Date.now()){DM.awake=Date.now()+45000;setDim(false);clearTimeout(DM.tm);DM.tm=setTimeout(dimCalc,45500)}
},{capture:true,passive:true});
function minuteChecks(){
  if(DM.on){niteRender();$('nic').style.transform='translate('+((Math.random()*28-14)|0)+'px,'+((Math.random()*20-10)|0)+'px)'}
  updRefresh();dimCalc();dpApply();safe('Now',nowApply);safe('Bus card',bNote);safe('Rain sound',rsSync);
}

/* "I'm home today": the away screen goes, and the rest of the day runs as a home day */
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#nhd'))return;LS.s('homeDay',F5.format(new Date()));DM.awake=0;dimCalc();dpApply();if(typeof nowApply==='function')safe('Now',nowApply)});
['rmk','rmt','rmon','rmseen','verPk'].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});

/* the tall card's device name (owner, 19 Dec 2026): top right beside the cover; a name too long for that space glides side to side
   like Spotify's long song titles: a 3 s rest, a slow glide (32 px/s), a rest, then back. Only the transform moves (the graphics
   chip does it), only while the card is on screen, and never in the night-screen hours */
function spdFit(){const w=document.querySelector('#tmo .fi:not(.out) .stc.sp .spdn');if(!w)return;const i=w.firstElementChild;if(!i)return;
  w.classList.remove('mq');i.style.removeProperty('--mx');const over=i.scrollWidth-w.clientWidth;
  if(over>2&&!(typeof quietNow==='function'&&quietNow())){const d=Math.max(8,(over/32)*2+7);i.style.setProperty('--mx',-(over+4)+'px');i.style.animationDuration=d.toFixed(1)+'s';w.classList.add('mq')}}
addEventListener('resize',()=>setTimeout(spdFit,300));
