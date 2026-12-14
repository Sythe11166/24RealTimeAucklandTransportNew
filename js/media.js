/* ---------- Spotify: what's playing on any of your devices (read-only; nothing here can control playback) ----------
   Sign-in is Spotify's PKCE flow: no secret is stored, only a token that can read playback state. */
const SP={now:null,t:0,busy:0,col:{}};
/* always the same form (folder address with a trailing slash), so it matches the Redirect URI saved in the Spotify app */
const SPR=location.origin+location.pathname.replace(/index\.html$/i,'').replace(/\/?$/,'/');
function spStatus(){const e=$('spst');if(e)e.textContent=LS.g('spRt')?'Connected'+(D.spotify?' · '+D.spotify:''):LS.g('spId')?'Not connected':'Add a Client ID';const u=$('spuri');if(u)u.textContent=SPR}
async function spConnect(){const id=($('k23').value||LS.g('spId','')).trim();if(!id){$('spst').textContent='Add the Client ID first';return}LS.s('spId',id);
  const v=b64u.e(crypto.getRandomValues(new Uint8Array(48))),c=b64u.e(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)));LS.s('spVer',v);
  location.href='https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:id,response_type:'code',redirect_uri:SPR,code_challenge_method:'S256',code_challenge:c,scope:'user-read-playback-state user-read-currently-playing'})}
function spForget(){['spAt','spRt','spExp','spVer'].forEach(k=>LS.s(k,''));SP.now=null;D.spotify='';spStatus();tmRender()}
async function spToken(body){const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:LS.g('spId',''),...body})});
  const j=await r.json().catch(()=>({}));if(!r.ok){if(j.error==='invalid_grant')LS.s('spRt','');throw new Error(j.error_description||j.error||'HTTP '+r.status)}
  LS.s('spAt',j.access_token);LS.s('spExp',String(Date.now()+((j.expires_in||3600)-60)*1000));if(j.refresh_token)LS.s('spRt',j.refresh_token);return j.access_token}
async function spReturn(){const q=new URLSearchParams(location.search),code=q.get('code');if(!q.has('code')&&!q.has('error'))return;history.replaceState(null,'',SPR);
  if(!code||!LS.g('spVer')){D.spotify='sign-in cancelled';return}try{await spToken({grant_type:'authorization_code',code,redirect_uri:SPR,code_verifier:LS.g('spVer')});D.spotify='connected'}catch(e){D.spotify='sign-in failed: '+e.message}LS.s('spVer','')}
async function spAccess(){if(LS.g('spAt')&&Date.now()<+LS.g('spExp','0'))return LS.g('spAt');return LS.g('spRt')?spToken({grant_type:'refresh_token',refresh_token:LS.g('spRt')}):''}
async function spPoll(){if(document.hidden||DM.on||SP.busy||!LS.g('spRt')||!pgOn('tmo','sp'))return;if(Date.now()-SP.t<(SP.now?8000:30000))return;SP.t=Date.now();SP.busy=1;
  try{const tok=await spAccess();if(!tok)return;const r=await fetch('https://api.spotify.com/v1/me/player?additional_types=episode',{headers:{Authorization:'Bearer '+tok}});
    if(r.status===401){LS.s('spExp','0');return}if(r.status===429){SP.t=Date.now()+6e4;return}
    if(r.status===204){spSet(null);return}if(!r.ok)throw new Error('HTTP '+r.status);
    const j=await r.json(),it=j&&j.item;if(!it||!j.is_playing){spSet(null);return}
    const im=AR(it.album&&it.album.images).concat(AR(it.images));
    spSet({id:it.id||it.uri||it.name,ti:it.name||'',ar:AR(it.artists).map(a=>a.name).join(', ')||(it.show&&it.show.name)||'',art:(im[0]||{}).url||'',art64:(im[im.length-1]||{}).url||'',dur:it.duration_ms||0,pos:j.progress_ms||0,at:Date.now(),dev:(j.device&&j.device.name)||'',dt:((j.device&&j.device.type)||'').toLowerCase(),sh:j.shuffle_state?1:0,rp:j.repeat_state||'off'})}
  catch(e){D.spotify='failed: '+e.message}finally{SP.busy=0}}
function spSet(n){if(!n){if(SP.now){SP.now=null;D.spotify='nothing playing';tmRender()}return}
  D.spotify='playing on '+(n.dev||'a device');const same=SP.now&&SP.now.id===n.id;SP.now=n;spColour(n.art);if(!same||RT.tmo.items[0]&&RT.tmo.items[0].t!=='sp')tmRender();else{tmRender();spTick()}}
/* colours from the album art: a muted version for the card, a pale one for the logo, pill and icons (like Android's media card) */
function spColour(u){const s=$('tmo');const set=c=>{s.style.setProperty('--spb',c[0]);s.style.setProperty('--spf',c[1]);s.style.setProperty('--spk',c[2])};
  if(!u){set(['#3a4250','#dfe6ef','#1d2430']);return}if(SP.col[u]){set(SP.col[u]);return}
  const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const c=document.createElement('canvas');c.width=c.height=12;const x=c.getContext('2d');x.drawImage(im,0,0,12,12);const d=x.getImageData(0,0,12,12).data;
    let best=null,bs=-1,R=0,G=0,B=0;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];R+=r;G+=g;B+=b;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx?(mx-mn)/mx:0,sc=sat*(mx/255>.18?1:.2);if(sc>bs){bs=sc;best=[r,g,b]}}
    const n=d.length/4,avg=[R/n,G/n,B/n],base=bs>.25?best.map((v,i)=>v*.55+avg[i]*.45):avg;
    const [h,sa]=rgbHsl(base),hs=(l,sx)=>'hsl('+Math.round(h)+' '+Math.round(Math.min(sa,sx)*100)+'% '+l+'%)',col=[hs(34,.38),hs(88,.55),hs(22,.5)];SP.col[u]=col;if(SP.now&&SP.now.art===u)set(col)}catch(e){set(['#3a4250','#dfe6ef','#1d2430'])}};
  im.onerror=()=>set(['#3a4250','#dfe6ef','#1d2430']);im.src=u}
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
    (n.art?'<div class="spbl" style="background-image:url(&quot;'+esc(n.art64||n.art)+'&quot;)"></div>':'')+'<div class="spi">'+(n.art?'<div class="spart" style="background-image:url(&quot;'+esc(n.art)+'&quot;)"></div>':'')+'<div class="spt"><span class="spl" aria-label="Spotify"></span><span class="spl0">'+SPI.note+'</span>'+(n.dev?'<span class="spd">'+di+esc(n.dev)+'</span>':'')+'</div>'+
    '<div class="spn">'+esc(n.ti)+'</div><div class="spr">'+esc(n.ar)+'</div>'+
    '<div class="spb"><div class="spp"><i></i><s></s></div><span class="sic'+(n.sh?' on':'')+'" title="Shuffle '+(n.sh?'on':'off')+'">'+SPI.shuf+'</span><span class="sic'+(n.rp!=='off'?' on':'')+'" title="Repeat '+(n.rp==='track'?'this song':n.rp)+'">'+(n.rp==='track'?SPI.rep1:SPI.rep)+'</span></div><div class="sptm"><span id="spe"></span><span id="spx"></span></div></div></div>'}
/* the progress line moves on its own between checks */
function spTick(){const n=SP.now,s=$('tmo');if(!n||!s||s.dataset.pg!=='sp')return;const p=n.dur?Math.min(1,(n.pos+(Date.now()-n.at))/n.dur):0;
  /* the tall card also shows time gone and time left (only written when the card is tall enough to show them) */
  const e=$('spe');if(e&&n.dur&&e.offsetParent){const f=ms=>{const t=Math.max(0,Math.round(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')},g=p*n.dur;e.textContent=f(g);$('spx').textContent='\u2212'+f(n.dur-g)}s.style.setProperty('--spp',(p*100).toFixed(2)+'%')}
/* the logo is Spotify's own file (icons/spotify.png); until it's added, a plain note shows instead */
(()=>{const i=new Image();i.onload=()=>document.body.classList.add('spok');i.src='icons/spotify.png'})();
function niteRender(){
  $('nite').style.setProperty('--nb',Math.max(.15,Math.min(1,(+LS.g('nbr','50')||50)/100)));
  const p=aklParts();$('nth').textContent=p.hour;$('ntn').textContent=p.minute;$('nap').textContent=p.dayPeriod||'';$('nid').textContent=FND.format(new Date());
  const w=IS.W;if(!w){$('niw').innerHTML='';$('nih').innerHTML='';return}
  $('niw').innerHTML=ic(w.kind,w.day)+'<b>'+w.t+'°</b><span>'+esc(w.lab)+'</span><i>H '+w.hi+'°  L '+w.lo+'°</i>';
  $('nih').innerHTML=w.h.slice(0,5).map(x=>'<div><span>'+x.l+'</span>'+ic(x.k,x.d)+'<b>'+x.t+'°</b>'+(x.p>=20?'<i>'+x.p+'%</i>':'<i></i>')+'</div>').join('');
  const away=$('nite').classList.contains('away'),hb=hm(LS.g('awayEnd','16:30'));
  const ah=away?'<span class="nawb">Back home at '+(Math.floor(hb/60)%12||12)+(hb%60?':'+String(hb%60).padStart(2,'0'):'')+(hb<720?'am':'pm')+'</span><button type="button" id="nhd">I\u2019m home today</button>':'';if($('naw').innerHTML!==ah)$('naw').innerHTML=ah;
  /* tomorrow's leave time (weekday mornings), small and amber like the rest of the night screen */
  const T=!away&&typeof nowTomorrow==='function'&&nowTomorrow(),f=m=>{const h=Math.floor(m/60)%24,mm=m%60;return (h%12||12)+':'+String(mm).padStart(2,'0')+(h<12?'am':'pm')};
  const lv=T?'<span>Leave</span><b>'+f(T.leave)+'</b><em>for the '+f(T.b.m)+' '+esc(T.b.route)+'</em>':'';if($('nlv').innerHTML!==lv)$('nlv').innerHTML=lv;
  $('nto').innerHTML=w.tm?'<span>Tomorrow</span>'+ic(w.tm.k,1)+'<b>'+w.tm.lo+'–'+w.tm.hi+'°</b><em>'+esc(w.tm.txt)+'</em>':'';
}
function niteSky(){
  const w=IS.W,k=w?w.kind:'sun',night=true,rm=LS.g('nrain','wx'),sig=k+(night?'n':'d')+rm+(w?WX.code:0);if(sig===DM.sig)return;DM.sig=sig;
  const sk=$('nsky');sk.className='nsky'+(night&&NSTAR[k]?' st':'')+(k==='fog'?' fg':'')+(k==='cloud'||k==='part'||k==='rain'||k==='storm'||k==='snow'?' cl':'');
  const f=fxFor(w?WX.code:0),n=Math.max(10,Math.min(34,Math.round(f[1]/9)));let h='';
  /* rain: two tiled layers (near + far) moving at 24 fps - denser than single drops for far less work.
     Heavier rain = stronger and faster; "Always" shows a steady medium rain on dry nights. */
  const wet=f[0]==='rain'||f[0]==='storm',showRain=rm==='on'||(rm==='wx'&&wet);
  if(showRain){const lv=wet?Math.min(1,Math.max(.45,f[1]/300)):.6;h+='<div class="nrain" style="--rl:'+lv.toFixed(2)+'"><i class="nrl f"></i><i class="nrl n"></i></div>'}
  else if(f[0]==='snow')for(let i=0;i<Math.round(n*.8);i++)h+='<i class="ns" style="left:'+(Math.random()*100).toFixed(1)+'%;animation-duration:'+(9+Math.random()*7).toFixed(1)+'s;animation-delay:-'+(Math.random()*12).toFixed(1)+'s"></i>';
  if(f[0]==='storm')h+='<i class="nfl"></i>';
  $('nfx').innerHTML=h;
  $('nmoon').innerHTML=night&&(k==='sun'||k==='part')?G.moon(moonInfo().f):'';
}
function setDim(v){if(!v)$('nite').classList.remove('away');
  if(v===DM.on)return;DM.on=v;clearTimeout(setDim.t);
  if(v){niteRender();niteSky();$('nite').classList.add('on');
    /* 2-hour sleep timer for rain (picture and sound), counted from when the night started, so peeking at the widgets doesn't restart it */
    if(!DM.n0&&!$('nite').classList.contains('away'))DM.n0=Date.now();rsTimer();
    setDim.t=setTimeout(()=>{if(DM.on)document.body.classList.add('nite')},1700)}
  else{document.body.classList.remove('nite');$('nite').classList.remove('on');ilRefreshAll();later(buses,600);later(()=>stocks(),1800);later(valData,3200);later(news,4400)}
  fxStart();safe('Rain sound',rsSync);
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
const rsOver=()=>!!DM.n0&&Date.now()>=rsEndAt();
function rsTimer(){clearTimeout(DM.rz);const left=rsEndAt()-Date.now();$('nfx').classList.toggle('nrz',!!DM.n0&&left<=0);if(DM.n0&&left>0)DM.rz=setTimeout(()=>{$('nfx').classList.add('nrz');safe('Rain sound',rsSync);rmStatus(1)},Math.min(left,2147e6))}
/* the four rain sounds (all made from the same public-domain recording, equally loud, bass and sharp peaks taken out for a shared flat) */
const RST={outside:'Outside',muffled:'Muffled',roof:'Tin roof',steady:'Steady'};const rsType=()=>RST[LS.g('rstype','outside')]?LS.g('rstype','outside'):'outside';
function rsWant(){
  if(RS.force==='off')return 0;
  if(rsOver())return 0;                              /* the same sleep timer as the picture */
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
  try{const r=await fetch('data/rain-'+ty+'.m4a');if(!r.ok)throw new Error('HTTP '+r.status);const ab=await r.arrayBuffer();
    RS.buf=await new Promise((ok,no)=>RS.ctx.decodeAudioData(ab,ok,no));
    /* AAC files carry a few milliseconds of encoder padding at the ends: loop only the real sound so there's no tiny gap */
    const d=RS.buf.getChannelData(0),n=d.length,sr=RS.buf.sampleRate;let a=0,b=n-1;while(a<Math.min(n,sr)&&Math.abs(d[a])<1e-3)a++;while(b>n-sr&&Math.abs(d[b])<1e-3)b--;
    RS.ls=a/sr;RS.le=(b+1)/sr;RS.bt=ty;D['rain sound']='loaded '+RST[ty]+' · '+Math.round(RS.le-RS.ls)+' s loop'}
  catch(e){D['rain sound']='could not load: '+String(e&&e.message||e)}finally{RS.ld=0}}
/* iPads only let a web page start sound from a tap. Any tap unlocks it for as long as the dashboard stays open. */
function rsUnlock(){const c=rsCtx();if(!c)return;
  try{const s=c.createBufferSource();s.buffer=c.createBuffer(1,1,22050);s.connect(c.destination);s.start(0)}catch(e){}
  const done=()=>{RS.lock=c.state!=='running';setTimeout(()=>safe('Rain sound',rsSync),200)};
  c.state==='running'?done():c.resume().then(done,()=>{})}
['touchend','click'].forEach(t=>addEventListener(t,e=>{if(RS.lock&&(LS.g('rsnd','wx')!=='off'||(e.target.closest&&e.target.closest('#nrc'))))rsUnlock()},{capture:true,passive:true}));
/* ---------- phone remote for the rain sound ----------
   Your phone and this iPad share a secret key (made here, handed to the phone in a link or QR code; the key sits after the "#",
   so it's never sent to any server). Commands travel through ntfy.sh, a free message relay, encrypted with that key
   (AES-GCM): the relay only sees scrambled text, and a message that wasn't made with the key is ignored. Each command carries a
   time and a one-off id, so an old one can't be replayed. All the phone can do is play, pause, restart, set when the rain stops, change the sound or volume, show or hide the night screen, and refresh the data.
   Once paired, the iPad listens all day so Pocket can ask for your buses; it only speaks when asked or when something changed. */
const RM={es:null,key:null,seen:new Set(),last:''};
const b64u={e:b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),d:s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0))};
async function rmKey(){if(RM.key)return RM.key;const k=LS.g('rmk');if(!k||!crypto.subtle)return null;RM.key=await crypto.subtle.importKey('raw',b64u.d(k),'AES-GCM',false,['encrypt','decrypt']);return RM.key}
/* each message is bound to its direction and to this pairing's channel (AES-GCM additional data), so a status message can't be
   replayed as a command, and nothing from another channel or an old link opens here */
const rmAad=kind=>new TextEncoder().encode('glanceos/'+kind+'/v2/'+LS.g('rmt',''));
async function rmSeal(o,kind='status'){const k=await rmKey(),iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:rmAad(kind)},k,new TextEncoder().encode(JSON.stringify(o)));return b64u.e(iv)+'.'+b64u.e(ct)}
async function rmOpen(s,kind='cmd'){const p=s.split('.'),k=await rmKey();return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u.d(p[0]),additionalData:rmAad(kind)},k,b64u.d(p[1]))))}
function rmLink(reset){if(reset||!LS.g('rmk')){const r=n=>b64u.e(crypto.getRandomValues(new Uint8Array(n)));LS.s('rmk',r(32));LS.s('rmt','tdb'+r(18).replace(/[-_]/g,'x'));RM.key=null;RM.es&&RM.es.close();RM.es=null;setTimeout(rmConnect,300)}
  return location.origin+location.pathname.replace(/[^/]*$/,'')+'remote.html#t='+LS.g('rmt')+'&k='+LS.g('rmk')}
const rmWanted=()=>!!LS.g('rmt')&&LS.g('rmon','1')!=='0';   /* paired: listens all day (one quiet connection), so Pocket can ask for your buses any time */
/* one handler for every message, whether it arrived over the live connection or the backup check */
/* a command is acted on only if: it is the right shape and size, it opens with this pairing's key as a command, it is less than
   90 seconds old, its one-off id has never been seen (remembered across reloads for 10 minutes), and it is on the fixed list.
   A flood of messages that won't open (someone who only knows the channel) pauses listening for 10 minutes. */
const RMC={play:1,pause:1,restart:1,vol:1,type:1,night:1,end:1,refresh:1,ping:1,home:1};
const rmSeenLoad=()=>{try{const o=JSON.parse(LS.g('rmseen','{}'))||{},t=Date.now();for(const k in o)if(t-o[k]>6e5)delete o[k];return o}catch(e){return{}}};
async function rmHandle(msg){try{if(typeof msg!=='string'||!msg.startsWith('c:')||msg.length>2048||!/^c:[\w-]{16}\.[\w-]{20,1900}$/.test(msg))return;
  if(Date.now()<(RM.hush||0))return;
  let c;try{c=await rmOpen(msg.slice(2),'cmd')}catch(e){RM.bad=(RM.bad||[]).filter(t=>Date.now()-t<3e5);RM.bad.push(Date.now());
    if(RM.bad.length>20){RM.hush=Date.now()+6e5;RM.bad=[];D['phone remote']='paused 10 min: too many messages it couldn\u2019t unlock'}else D['phone remote']='ignored a message it couldn\u2019t unlock (old link?)';return}
  if(!c||typeof c.n!=='string'||c.n.length>40||!RMC[c.c]||typeof c.t!=='number'||Math.abs(Date.now()-c.t)>9e4)return;
  const seen=rmSeenLoad();if(seen[c.n]||RM.seen.has(c.n))return;seen[c.n]=Date.now();RM.seen.add(c.n);LS.s('rmseen',JSON.stringify(seen));if(RM.seen.size>500)RM.seen=new Set([...RM.seen].slice(-200));
  if(c.c==='refresh'){if(Date.now()-(RM.rf||0)<12e4)return;RM.rf=Date.now()}   /* a refresh at most every 2 minutes */
  RM.lastCmd=Date.now();D['phone remote']='listening \u00b7 last command '+hmt(Date.now()/1000);rmDo(c);if(c.c!=='ping'){if(LS.g('sndDone','1')!=='0')sfx('done');sfxNote('Done')}}catch(e){D['phone remote']='ignored a message it couldn\u2019t use'}}
function rmConnect(){
  if(!rmWanted()){if(RM.es){RM.es.close();RM.es=null}D['phone remote']=LS.g('rmt')?'paired, turned off':'not set up';return}
  if(RM.es&&RM.es.readyState!==2)return;
  const es=new EventSource('https://ntfy.sh/'+LS.g('rmt')+'/sse');RM.es=es;
  es.onopen=()=>{if(!RM.lastCmd)D['phone remote']='listening';rmStatus()};
  es.onerror=()=>{D['phone remote']='reconnecting';if(es.readyState===2){RM.es=null;clearTimeout(RM.rt);RM.rt=setTimeout(rmConnect,5000)}};
  es.onmessage=ev=>{try{const m=JSON.parse(ev.data);if(m.event==='message'){RM.since=Math.max(RM.since||0,m.time||0);rmHandle(m.message)}}catch(e){}}}
/* backup: if the live connection isn't open (iPadOS sometimes drops it quietly), check the relay for new messages every 5 s */
async function rmPoll(){if(!rmWanted()||(RM.es&&RM.es.readyState===1)||Date.now()<(RM.wait||0))return;
  try{const r=await fetch('https://ntfy.sh/'+LS.g('rmt')+'/json?poll=1&since='+(RM.since?RM.since+1:'2m'));if(r.status===429){RM.wait=Date.now()+12e4;return}if(!r.ok)return;
    for(const l of (await r.text()).split('\n')){if(!l.trim())continue;const m=JSON.parse(l);if(m.event==='message'){RM.since=Math.max(RM.since||0,m.time||0);await rmHandle(m.message)}}
    if(!RM.es||RM.es.readyState===2)rmConnect()}catch(e){}}
every(2e4,rmPoll);   /* backup only, every 20 s, and only while the live connection is down */
every(3e3,()=>{const e=$('strmst');if(e&&$('dlg').open){const t=D['phone remote']||'not set up';e.textContent='Status: '+t;e.style.color=/^listening/.test(t)?'var(--status-ok)':/reconnect|couldn/.test(t)?'var(--status-warn)':'var(--gray-500)'}});
function rmDo(c){
  if(c.c==='play'){RS.force='on';if(!DM.n0||rsOver())return rsRestart(),setTimeout(()=>rmStatus(1),1500);}
  else if(c.c==='pause')RS.force='off';
  else if(c.c==='restart'){rsRestart();setTimeout(()=>rmStatus(1),1500);return}
  else if(c.c==='vol'&&RSV[c.v])LS.s('rsvol',c.v);
  else if(c.c==='type'&&RST[c.v])LS.s('rstype',c.v);
  else if(c.c==='night'){if(c.v==='on'){DM.awake=0;clearTimeout(DM.tm);DM.force=Date.now()+8*36e5;setDim(true)}else{DM.force=0;DM.awake=Date.now()+30*6e4;setDim(false);clearTimeout(DM.tm);DM.tm=setTimeout(dimCalc,30*6e4+500)}setTimeout(()=>rmStatus(1),800);return}
  else if(c.c==='end'){if(!DM.n0)DM.n0=Date.now();const v=String(c.v||'');
    if(/^\d{1,3}$/.test(v))DM.end=Date.now()+(+v)*6e4;   /* minutes from now */
    else if(/^\d{1,2}:\d{2}$/.test(v)){const [h,m]=v.split(':').map(Number),n=nowMin();let d=h*60+m-n;if(d<=0)d+=1440;DM.end=Date.now()+d*6e4}
    else DM.end=0;RS.force=DM.end>Date.now()?'on':RS.force;rsTimer();safe('Rain sound',rsSync);setTimeout(()=>rmStatus(1),800);return}
  else if(c.c==='home'){if(c.v==='on'){LS.s('homeDay',F5.format(new Date()));DM.awake=0}else if(c.v==='off'){try{localStorage.removeItem('homeDay')}catch(e){}}dimCalc();dpApply();if(typeof nowApply==='function')safe('Now',nowApply);setTimeout(()=>rmStatus(1),800);return}   /* "I'm home today" from Pocket */
  else if(c.c==='ping'){if(typeof verCheck==='function')verCheck();if(cfg().at&&Date.now()-LBUS>3e5){Promise.race([buses().catch(()=>{}),new Promise(r=>setTimeout(r,3500))]).finally(()=>rmStatus(1))}else setTimeout(()=>rmStatus(1),150);return}   /* Pocket asked: answer straight away unless the bus times are over 5 min old (the bus loop rests while the night or away screen is up), and never wait more than 3.5 s for AT */
  else if(c.c==='refresh'){weather();news();buses().catch(()=>{});stocks(true);setTimeout(()=>rmStatus(1),2500);return}
  safe('Rain sound',rsSync);setTimeout(()=>rmStatus(1),1500)}
/* the iPad tells the phone what it's doing (also encrypted) */
async function rmStatus(force){if(!rmWanted()||!(await rmKey()))return;
  /* the relay is free but limited (a few hundred messages a day, a request every few seconds), so the iPad only speaks when
     something actually changed or the phone asks. The countdown isn't sent each minute: the phone works it out from the stop time. */
  const on=!!(RS.src&&!RS.fo),o={end:DM.n0?Math.round(rsEndAt()/6e4)*6e4:0,p:on,ty:rsType(),v:LS.g('rsvol','2'),lock:!!RS.lock,night:DM.on,hd:typeof homeDay==='function'?homeDay():false},k=JSON.stringify(o);
  if(!force&&k===RM.last)return;if(Date.now()<(RM.wait||0))return;
  if(force&&Date.now()-(RM.sent||0)<1500){clearTimeout(RM.ft);RM.ft=setTimeout(()=>rmStatus(1),1600);return}   /* several replies at once become one */
  RM.last=k;RM.sent=Date.now();
  /* when Pocket asks (force), the reply also carries a small snapshot of your buses and the weather; never on its own, so the relay's daily limit holds */
  let pk=null;if(force){try{pk=pocketSnap()}catch(e){pk={v:2,at:Date.now(),k:'',err:String(e&&e.message||e).slice(0,80)};logErr('Pocket',e)}}
  try{const r=await fetch('https://ntfy.sh/'+LS.g('rmt'),{method:'POST',body:'s:'+await rmSeal({...o,up:LR||0,t:Date.now(),...(pk?{pk}:{})},'status')});
    if(r.status===429){RM.wait=Date.now()+12e4;RM.last='';D['phone remote']='relay limit reached, pausing 2 min'}}catch(e){RM.last=''}}
/* night-screen controls: shown whenever the rain sound isn't switched off in Settings, or you've started it yourself */
/* Outside (rain beyond the window, made for sleep; owner 14 Dec 2026) is the main sound: switch to it once. Muffled stays a choice. */
if(LS.g('rst_v','')!=='2'){LS.s('rstype','outside');LS.s('rst_v','2')}
function nrcUp(lv){setTimeout(()=>rmStatus(),400);$('nrn').textContent=RST[rsType()]+' rain';const n=$('nite'),on=!!(RS.src&&!RS.fo&&lv);n.classList.toggle('rsc',LS.g('rsnd','wx')!=='off'||RS.force==='on');$('nrc').classList.toggle('on',on);$('nrp').setAttribute('aria-label',on?'Pause rain sound':'Play rain sound')}
$('nrp').addEventListener('click',e=>{e.stopPropagation();const on=$('nrc').classList.contains('on');RS.force=on?'off':'on';
  if(!on&&rsOver())rsRestart();else safe('Rain sound',rsSync)});
$('nrr').addEventListener('click',e=>{e.stopPropagation();rsRestart()});
/* restart: the sound starts again from silence with its 20 s fade-in, and the 2-hour timer (sound and picture) starts over */
function rsRestart(){RS.force='on';DM.n0=Date.now();DM.end=0;rsTimer();
  if(RS.src){clearTimeout(RS.st);try{RS.src.stop()}catch(e){}RS.src=null;RS.fo=0;RS.vol=-1;if(RS.g&&RS.ctx){RS.g.gain.cancelScheduledValues(RS.ctx.currentTime);RS.g.gain.setValueAtTime(0,RS.ctx.currentTime)}}
  safe('Rain sound',rsSync)}
async function rsSync(){
  const lv=rsWant(),c=RS.ctx;nrcUp(lv);
  $('nite').classList.toggle('rsl',!!lv&&(!c||RS.lock));
  if(!c||RS.lock){if(lv)D['rain sound']='waiting for a tap';return}
  if(lv){
    if(RS.bt&&RS.bt!==rsType()&&RS.src){clearTimeout(RS.st);try{RS.src.stop()}catch(e){}RS.src=null;RS.fo=0;RS.vol=-1}   /* sound changed in Settings: swap it */
    if(!RS.buf||RS.bt!==rsType()){await rsLoad();if(!RS.buf||RS.bt!==rsType())return}
    if(c.state!=='running'){try{await c.resume()}catch(e){}if(c.state!=='running'){RS.lock=true;$('nite').classList.add('rsl');D['rain sound']='needs a tap to start';return}}
    const cap=quietNow()?Math.min(RSV[LS.g('rsvol','2')]||.26,RSV[LS.g('sndNight',LS.g('rsvol','2'))]||.26):(RSV[LS.g('rsvol','2')]||.26);   /* the night ceiling */
    const t=c.currentTime,vol=cap*(.6+lv*.4),cut=2400+lv*6600;
    if(RS.fo){clearTimeout(RS.st);RS.fo=0;RS.vol=-1}
    if(!RS.src){const s=c.createBufferSource();s.buffer=RS.buf;s.loop=true;s.loopStart=RS.ls||0;s.loopEnd=RS.le||RS.buf.duration;s.connect(RS.f);s.start(0,(RS.ls||0)+Math.random()*((RS.le||RS.buf.duration)-(RS.ls||0))*.9);RS.src=s;
      RS.f.frequency.setValueAtTime(cut,t);RS.g.gain.cancelScheduledValues(t);RS.g.gain.setValueAtTime(0,t);RS.g.gain.linearRampToValueAtTime(vol,t+20)}   /* 20 s fade in */
    else if(RS.vol!==vol){RS.g.gain.cancelScheduledValues(t);RS.g.gain.setValueAtTime(RS.g.gain.value,t);RS.g.gain.linearRampToValueAtTime(vol,t+6);RS.f.frequency.setTargetAtTime(cut,t,2)}
    RS.lv=lv;RS.vol=vol;D['rain sound']='playing · level '+lv.toFixed(2);nrcUp(lv);
  }else if(RS.src&&!RS.fo){                                                        /* fade out over a minute, then stop and let the audio engine sleep */
    RS.fo=1;nrcUp(0);const t=c.currentTime,quick=LS.g('rsnd','wx')==='off'||RS.force==='off';RS.g.gain.cancelScheduledValues(t);RS.g.gain.setValueAtTime(RS.g.gain.value,t);RS.g.gain.linearRampToValueAtTime(0,t+(quick?1.5:60));
    RS.st=setTimeout(()=>{try{RS.src.stop()}catch(e){}RS.src=null;RS.fo=0;RS.vol=-1;c.suspend().catch(()=>{});D['rain sound']='stopped'},(quick?1.6:61)*1000)}
  else if(!RS.src&&c.state==='running')c.suspend().catch(()=>{});
}
/* ---------- the four sounds: Leave, Heads-up, Done (made here: soft low-mid notes, no files) and Rain ----------
   Cues never play in quiet hours (the night screen's hours, or while it's up); each has a visual twin (a short note on screen). */
const SNDV={'0':.06,'1':.11,'2':.18,'3':.28};
const SFX={leave:[[349.2,0],[440,.24]],head:[[440,0],[349.2,.26]],done:[[523.3,0]]};
function quietNow(){const a=LS.g('dimOn0',LS.g('dimOn','22:00'))||'22:00',b=LS.g('dimOff','05:30')||'05:30';return inWin(a,b)||(DM.on&&!$('nite').classList.contains('away'))}
async function sfx(kind,test){try{
  if(!SFX[kind]||(!test&&quietNow()))return false;const c=rsCtx();if(!c)return false;
  if(c.state!=='running'){try{await c.resume()}catch(e){}}if(c.state!=='running'){RS.lock=true;return false}
  const t=c.currentTime+.03,out=c.createGain(),lp=c.createBiquadFilter();out.gain.value=(SNDV[LS.g('sndVol','1')]||.11)*(kind==='done'?.6:1);
  lp.type='lowpass';lp.frequency.value=1500;lp.Q.value=.5;lp.connect(out);out.connect(c.destination);
  for(const [f,d] of SFX[kind]){const o=c.createOscillator(),g=c.createGain(),len=kind==='done'?.11:.34;o.type='triangle';o.frequency.value=f;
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
const layoutTx=fn=>{if(document.startViewTransition&&!document.hidden&&!document.body.classList.contains('eco')&&!DM.on){try{document.startViewTransition(fn);return}catch(e){}}fn()};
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
const homeDay=()=>{const d=F5.format(new Date()),t=LS.g('leaveTo','');return LS.g('homeDay','')===d||(!!t&&d<=t)||isHoliday(d)};   /* sick day, leave, or a public holiday */
function awayNow(){if(LS.g('away','1')!=='1'||homeDay()||RS.src)return false;const dow=nowDow();if(dow<1||dow>5)return false;
  return inWin(LS.g('cmOff','09:00'),LS.g('awayEnd','16:30'))}
function dimCalc(){
  const aw=awayNow();$('nite').classList.toggle('away',aw);if(aw){setDim(Date.now()>DM.awake);return}
  const a=LS.g('dimOn','22:00'),b=LS.g('dimOff','05:30');
  if(!a||!b){DM.n0=0;setDim((DM.force||0)>Date.now()&&Date.now()>DM.awake);return}
  if(!inWin(a,b)){if(DM.inw){DM.n0=0;DM.end=0;RS.force=null}DM.inw=0}else DM.inw=1                /* a new night: your stop/start choice from last night is forgotten */                                  /* a new night starts the 2-hour rain timer afresh */
  setDim((inWin(a,b)||(DM.force||0)>Date.now())&&Date.now()>DM.awake);   /* the phone can also put the night screen up early (for up to 8 hours) */
}
/* a touch opens the widgets for 45 s (and keeps them open while you keep touching), then the night screen returns */
addEventListener('pointerdown',e=>{
  if(e.target.closest&&(e.target.closest('dialog')||e.target.closest('#ngear')||e.target.closest('#nrc')||e.target.closest('#nhd')))return;
  if(DM.on||DM.awake>Date.now()){DM.awake=Date.now()+45000;setDim(false);clearTimeout(DM.tm);DM.tm=setTimeout(dimCalc,45500)}
},{capture:true,passive:true});
function minuteChecks(){
  const m=nowMin(),d=aklParts().day;
  if(SS-m>25&&SS-m<=32)notify('sunset-'+d,{ic:'🌇',g:GR.sun,t:'Sunset soon',b:'The sun sets at '+fmtM(SS)+'. Golden hour is starting.'},{cool:20*HR});
  if(DM.on){niteRender();$('nic').style.transform='translate('+((Math.random()*28-14)|0)+'px,'+((Math.random()*20-10)|0)+'px)'}
  updRefresh();dimCalc();dpApply();safe('Now',nowApply);safe('Bus card',bNote);safe('Rain sound',rsSync);safe('Phone remote',rmConnect);
}


/* "I'm home today": the away screen goes, and the rest of the day runs as a home day */
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#nhd'))return;LS.s('homeDay',F5.format(new Date()));DM.awake=0;dimCalc();dpApply();if(typeof nowApply==='function')safe('Now',nowApply)});

/* Pocket's snapshot: what the phone shows on its Now tab. Times are absolute (seconds), so the phone counts down by itself */
/* Pocket's "glance of the day": what the iPad already knows, boiled down (~1.5-2.5 KB, kept under ntfy's 4 KB with room for the seal).
   Never keys. The phone works out minutes itself from the times here. */
function pocketSnap(){const c=cfg(),o={v:2,at:Date.now(),bt:typeof LBUS!=='undefined'?LBUS:0,k:typeof NOW!=='undefined'?NOW.k:'',
    hd:typeof homeDay==='function'?homeDay():false,nb:typeof nowNoBus==='function'&&typeof NOW!=='undefined'?nowNoBus(NOW.k):false};
  const T=(f,...a)=>{try{return f(...a)}catch(e){return null}},hm12=m=>(Math.floor(m/60)%12||12)+(m%60?':'+String(m%60).padStart(2,'0'):'')+(m%1440<720?'am':'pm');
  /* the bus, in one line (the AT app has the rest) */
  try{if(!c.at)o.need='key';else if(!c.stop)o.need='stop';else{
    const wm=walkMin(),L=(IS.busAll||[]).filter(Boolean),b=L.find(x=>x.mins-wm>=0),b2=b?L[L.indexOf(b)+1]:null,of=b?T(offFor,b):null;
    o.bus={st:((stopPos&&stopPos.name)||'').slice(0,32),wm,n:b?{r:b.route,e:Math.round(b.exp),lv:b.live?1:0,lt:b.late||0,aw:b.away!=null?b.away:null,...(of?{o:Math.round(of.at),on:of.n,of:String(of.name||'').slice(0,24)}:{})}:null,n2:b2?{r:b2.route,e:Math.round(b2.exp)}:null};
    o.cx=(IS.cx||[]).slice(0,2).map(x=>({r:x.route,a:Math.round(x.at)}))}}catch(e){delete o.bus}
  /* weather: now, the next hours, coming home, tomorrow */
  try{const w=IS.W;if(w){const nx=T(wxNext,w),td=F5.format(new Date());
    o.w={t:w.t,fl:w.fl,l:w.lab,k:w.kind,d:w.day?1:0,hi:w.hi,lo:w.lo,uv:w.uvMax,wind:w.wind,nx:nx&&nx.t?String(nx.t).slice(0,40):'',
      h:(w.h||[]).slice(0,7).map(x=>({l:x.l,k:x.k,d:x.d?1:0,t:x.t,p:x.p}))};
    const ae=hm(LS.g('awayEnd','16:30')),dow=nowDow();
    if(!o.hd&&dow>0&&dow<6&&nowMin()<ae&&w.hx){const x=w.hx.find(y=>y.d===td&&y.hr===Math.floor(ae/60));if(x){const pm=Math.max(0,...w.hx.filter(y=>y.d===td&&Math.abs(y.hr-Math.floor(ae/60))<=1).map(y=>y.p));o.home={at:hm12(ae),t:x.t,k:x.k,p:pm}}}
    if(w.tm)o.tw={k:w.tm.k,hi:w.tm.hi,lo:w.tm.lo,x:String(w.tm.txt||'').slice(0,40)}}}catch(e){}
  const sn=T(sunCalc);if(sn)o.sun=sn;
  const tm=typeof nowTomorrow==='function'?T(nowTomorrow):null;if(tm)o.tom={l:tm.leave,m:tm.b.m,r:tm.b.route};
  const bi=T(binInfo);if(bi)o.bins={w:bi.when,n:bi.L.filter(b=>b.out).map(b=>b.n)};
  if(o.bus&&typeof netItems==='function'){const L=T(netItems);if(L)o.nt=L.map(x=>({k:x.k,ti:String(x.ti||x.t).slice(0,60),x:String(x.x||'').slice(0,50),tag:x.tag||'',kd:x.kd||'',r:String(x.r||'').slice(0,6),b:x.b,n:x.n,m:x.m,tm:x.tm||'',ph:x.ph?1:0}))}   /* network watch */
  try{if(IS.qs&&IS.qs.length)o.mk={o:IS.mk&&IS.mk.open?1:0,q:IS.qs.filter(x=>x.q).map(x=>({s:x.s,c:+x.q.c.toFixed(2),dp:+(+x.q.dp||0).toFixed(2)}))}}catch(e){delete o.mk};
  /* your Valorant team: live now, else next, else the last result */
  try{if(typeof VAL!=='undefined'&&typeof isFav==='function'&&LS.g('vfav','')){const F=m=>m&&(isFav(m.a)||isFav(m.b)),lg=n=>{const x=VAL.lc&&VAL.lc[n];return x&&x.f&&VAL.logos[n]===x.u?x.f:''};
    const lv=(VAL.liveAll||[]).find(F),nx=(VAL.fu||[]).concat(VAL.up||[]).filter(m=>m.ts>Date.now()-36e5).find(F),ls=(VAL.fr||[]).concat(VAL.res||[]).find(F),m=lv||nx||ls;
    const b1=m&&typeof nvIsB1==='function'&&nvIsB1(m)?nvB1(m):null;   /* Bo1: the map's rounds, not 1–0 */
    if(m)o.vg={k:lv?'live':m===nx?'next':'last',a:String(m.a).slice(0,26),b:String(m.b).slice(0,26),sa:b1&&b1.a!=null?b1.a:m.sa,sb:b1&&b1.b!=null?b1.b:m.sb,...(b1?{bo:1,mn:b1.n}:{}),ev:String(m.ev||'').slice(0,44),ts:m.ts||0,la:lg(m.a),lb:lg(m.b),fa:isFav(m.a)?1:0}}}catch(e){delete o.vg}
  /* the news: RNZ's top three */
  try{if(typeof NW!=='undefined'&&NW.rnzA)o.nw=NW.rnzA.slice(0,3).map(x=>({t:String(x.t||'').slice(0,110),l:/^https:\/\/www\.rnz\.co\.nz\//.test(x.l||'')?x.l:'',c:String(x.c||'').slice(0,20)}))}catch(e){delete o.nw}
  /* Pocket 2 (13 Dec 2026): Pocket fetches its own weather, news and Valorant, so it only needs these personal bits:
     where to forecast (rounded to about 1 km), when you head home and to work, and your favourite teams */
  try{const L=WXL();o.p2={loc:[Math.round(L.lat*100)/100,Math.round(L.lon*100)/100],ae:LS.g('awayEnd','16:30'),co:LS.g('cmOn','06:30'),wk:walkMin(),
    fav:LS.g('vfav','').split(',').map(x=>x.trim()).filter(Boolean).slice(0,6).map(x=>x.slice(0,30))}}catch(e){}
  /* stay well under the relay's size limit: drop the least useful parts first */
  for(const k of ['nw','vg','mk']){if(JSON.stringify(o).length<=2600)break;if(k==='nw'&&o.nw){o.nw.forEach(x=>x.l='');if(JSON.stringify(o).length<=2600)break}delete o[k]}
  return o}
