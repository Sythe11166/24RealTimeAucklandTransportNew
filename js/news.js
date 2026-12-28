/* ---------- NZ news: all of today's general stories ---------- */
const NW={rnz:[],val:[],tr:[],err:'',img:{}};
if(LS.g('nwq_v','')!=='1'){LS.s('cardq','0');LS.s('nwq_v','1')}   /* news and quote merged into one card (once; Settings > Widgets can bring the quote card back) */
/* ---------- news card: the headline first, readable from across the room ----------
   The story's photo fills the card, softly blurred and darkened at the bottom so the headline sits on it clearly.
   Top left: the source; top right: when it was published. Under the headline: coloured pills (what kind of story, how new)
   and a Read button. A story without a photo gets a dark background in its source's colours instead. */
const nwLogo=n=>{const s=String(n.src||'');if(/Patch/.test(s))return'VALORANT';if(/Valorant/.test(s))return'VLR.gg';const m=/^Transit · (.+)$/.exec(s);return m?m[1]:s||'News'};
function nwWhen(n){if(!n.dt)return n.ago||'';const d=new Date(n.dt),t=d.toLocaleTimeString('en-NZ',{timeZone:TZ,hour:'numeric',minute:'2-digit'}).replace(' ','').toLowerCase();
  return F5.format(d)===F5.format(new Date())?(Date.now()-n.dt<36e5?n.ago:'Today, '+t):d.toLocaleDateString('en-NZ',{timeZone:TZ,weekday:'short',day:'numeric',month:'short'})}
function nwCard(n){
  if(n.err)return ES('off','News unavailable','Trying again soon');
  if(n.qt){const q=qCur();return '<div class="nqt"><p class="nqq">“'+esc(q[0])+'”</p><p class="nqa">'+esc(q[1])+'</p><p class="nqm">'+esc(q[2])+'</p></div>'}
  return '<div class="nws"><div class="nwtop"><span class="nwlg"><b>'+esc(nwLogo(n))+asOf('news')+'</b></span><span class="nwtm">'+esc(nwWhen(n))+'</span></div>'+
    '<div class="nwbot"><div class="nwtx"><h3>'+esc(n.t)+'</h3></div><a class="nwgo" href="'+esc(safeUrl(n.l))+'" target="_blank" rel="noopener">Read more</a></div></div>';
}
/* headline only (owner, 16 Dec 2026): the whole headline always shows. It starts at its normal size and steps down a pixel at a
   time until the card holds it, never below 17px; there is no line limit and no "…" */
function nwFit(){const f=[...$('nb').children].filter(o=>o.classList.contains('fi')&&!o.classList.contains('out')).pop(),w=f&&f.querySelector('.nws'),h=w&&w.querySelector('h3');if(!h)return;
  h.style.fontSize='';let s=parseFloat(getComputedStyle(h).fontSize),k=0;while(w.scrollHeight>w.clientHeight+1&&s>17&&k++<40){s-=1;h.style.fontSize=s+'px'}
  /* the frost follows the headline (owner, 16 Dec 2026): it fades in just above the first line, so a short headline leaves more of the photo clear */
  const b=$('nw').getBoundingClientRect(),r=h.getBoundingClientRect();if(b.height>0){const top=Math.max(20,Math.min(80,(r.top-b.top)/b.height*100));$('nw').style.setProperty('--fz',top.toFixed(1)+'%')}}
try{new ResizeObserver(()=>requestAnimationFrame(nwFit)).observe($('nb'))}catch(e){addEventListener('resize',()=>requestAnimationFrame(nwFit))}
/* the photo layer: two slots that cross-fade; a photo only appears once it has loaded (no flash, no broken image).
   The frost is drawn once per photo onto a small canvas (blurred, with the sharp photo underneath so no edge ever fades),
   then masked to the bottom of the card. The tint under the words follows how bright that part of the photo is. */
const CANF=(()=>{try{return 'filter' in document.createElement('canvas').getContext('2d')}catch(e){return false}})();
const imgOf=n=>{if(!n||!n.l)return null;const v=(NW.img||{})[n.l];return !v?null:typeof v==='string'?{u:v}:v.u?v:null};
function nwFrost(im){const b=$('nw'),k=CANF?3:4,W=Math.max(16,Math.round(b.clientWidth/k)),H=Math.max(10,Math.round(b.clientHeight/k));
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),iw=im.naturalWidth||1,ih=im.naturalHeight||1;
  const draw=z=>{const s=Math.max(W/iw,H/ih)*z,w=iw*s,h=ih*s;x.drawImage(im,(W-w)/2,(H-h)/2,w,h)};
  try{draw(1);if(CANF){x.filter='blur('+Math.round(9*3/k)+'px) saturate(1.15)';draw(1.12);x.filter='none'}
    else{/* older iPads have no canvas blur: shrink the photo to a few pixels and stretch it back, which blurs it without any CSS filter (a CSS filter is what spilled past the rounded corners) */
      const t=document.createElement('canvas'),tw=Math.max(4,Math.round(W/7)),th=Math.max(3,Math.round(H/7));t.width=tw;t.height=th;const tx=t.getContext('2d'),s=Math.max(tw/iw,th/ih);
      tx.drawImage(im,(tw-iw*s)/2,(th-ih*s)/2,iw*s,ih*s);x.imageSmoothingEnabled=true;try{x.imageSmoothingQuality='high'}catch(e){}const o=W/tw*.6,E=o*2;x.drawImage(t,-E,-E,W+2*E,H+2*E);x.globalAlpha=.34;[[-o,0],[o,0],[0,-o],[0,o]].forEach(([a,b2])=>x.drawImage(t,a-E,b2-E,W+2*E,H+2*E));x.globalAlpha=1}}catch(e){return null}
  c.className='nfz';return c}
/* ---------- news covers: a story with no photo gets a designed cover instead of a plain background ----------
   transit: AT-blue layers with a route line sweeping in from the edge (orange bus, green train, teal ferry)
   Valorant about a team: the team's own colour, its logo large and cropped off the edge; other Valorant: the VCT mark
   everything else: the Glance sky for the time of day, in the same layered bands as the sunrise tile */
/* the team comes with the story (the data loop reads it from the article, with its official logo); a story it hasn't read yet is
   matched by name, without accents and filler words ("KRÜ signs…" finds "KRÜ Esports") */
const nwPlain=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
/* a recap, a draw, or a headline naming several teams is nobody's story in particular: the VCT mark, not one team's logo (28 Dec 2026) */
const NWMANY=/\b(recaps?|round-?ups?|rankings?|previews?|drawn|(draw|matches|groups|brackets?|schedule) (revealed|announced|set))\b/i;
const nwTeam=n=>{if(!/Valorant|Roster|Patch/.test(n.src||'')||NWMANY.test(n.t||''))return '';if(n.tm&&VAL.logos[n.tm])return n.tm;if(n.tm==='')return '';const T=' '+nwPlain(String(n.t||'').replace(/\bfrom\s+/ig,'from9'))+' ';
  const M=Object.keys(VAL.logos||{}).map(x=>[x,nwPlain(x),nwPlain(x.replace(/\b(e-?sports|gaming|team|club|clan)\b/ig,' '))]).filter(([,f,c])=>(f&&T.includes(' '+f+' '))||(c.length>1&&T.includes(' '+c+' '))).sort((a,b)=>b[1].length-a[1].length);
  return M.length&&M.every(x=>x[2]===M[0][2])?M[0][0]:''};
function nwCover(n){
  if(n.tr){const t=(n.t+' '+(n.b||'')).toLowerCase(),mode=/ferr/.test(t)?'#3ddbc8':/train|rail|crl|kiwirail|station|line\b/.test(t)?'#34c759':'#ff9f0a';
    return {k:'tr|'+mode,c:'cv cv-tr',h:'<svg class="cvr" viewBox="0 0 400 240" preserveAspectRatio="xMaxYMin slice"><path d="M228 -30C250 50 268 96 318 98S392 70 430 22" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="34" stroke-linecap="round"/><path d="M228 -30C250 50 268 96 318 98S392 70 430 22" fill="none" stroke="'+mode+'" stroke-width="15" stroke-linecap="round"/>'+[[247,42],[318,98],[384,72]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="9.5" fill="#fff" stroke="'+mode+'" stroke-width="6"/>').join('')+'</svg>'}}
  if(/Valorant|Roster|Patch/.test(n.src||'')){const nm=nwTeam(n),u=nm?nvLogoSrc(nm):'';
    if(u)return {k:'tm|'+u,c:'cv cv-tm',st:'--tc:'+tcol(nm),h:'<img class="cvl'+((VAL.lc[nm]||{}).p?' p':'')+'" data-n="'+esc(nm)+'" src="'+esc(u)+'" alt="">'};
    return {k:'vct',c:'cv cv-vct',h:'<img class="cvl" src="icons/vct-mark.png" alt="">'}}
  const m=nowMin(),ph=m<330||m>=1230?'nite':m<450?'dawn':m>=1050?'dusk':'day';
  return {k:'sky|'+ph,c:'cv cv-sky '+ph,h:'<b class="cvb1"></b><b class="cvb2"></b>'}}
/* a story's photo, ready to show: fetched, decoded and frosted while the card is still, so nothing heavy happens as it slides in
   (owner, 23 Dec 2026: the photo used to arrive and be blurred during the push). The last three are kept.
   Straight from the source first; if that host refuses, the same photo through a free image relay (which also shrinks it);
   if both fail the story gets its cover, and the photo is asked for again next time round */
const NWP=new Map();
function nwPhoto(P){const b=$('nw'),key=P.u+'|'+b.clientWidth+'x'+b.clientHeight;let q=NWP.get(key);if(q)return q;
  q={ok:0,cb:[]};NWP.set(key,q);if(NWP.size>3)NWP.delete(NWP.keys().next().value);
  const end=ok=>{q.ok=ok;q.cb.splice(0).forEach(f=>f())},tries=[P.u,'https://images.weserv.nl/?w=1200&q=78&url='+encodeURIComponent(P.u.replace(/^https?:\/\//,''))];
  const next=()=>{const src=tries.shift();if(!src){NW.bad=(NW.bad||0)+1;D['news photos failed']=NW.bad+' (last: '+(P.u.split('/')[2]||'')+')';NWP.delete(key);end(2);return}
    const im=new Image();im.referrerPolicy='no-referrer';im.onload=()=>{const go=()=>{q.im=im;q.src=src;q.cv=nwFrost(im);end(1)};im.decode?im.decode().then(go,go):go()};im.onerror=next;im.src=src};next();return q}
const nwPrep=n=>{const P=n&&!n.err&&!n.qt&&imgOf(n);return !P||nwPhoto(P).ok>0};
function nwBg(n){const P=imgOf(n),L=[...$('nwbg').children],cur=L.find(x=>x.classList.contains('on')),ck=cur?cur.dataset.k:'';
  if(!n||n.qt){NW.want='';L.forEach(x=>x.classList.remove('on'));$('nw').classList.remove('img','cv');return}
  const show=(key,cls,fill)=>{const nx=cur===L[0]?L[1]:L[0];nx.innerHTML='';nx.className='';nx.removeAttribute('style');fill(nx);
    nx.dataset.k=key;nx.classList.add('on');if(cur)cur.classList.remove('on');$('nw').classList.toggle('img',cls==='img');$('nw').classList.toggle('cv',cls==='cv')};
  const cover=()=>{const C=nwCover(n),key='cv|'+C.k;NW.want=key;if(ck===key)return;show(key,'cv',nx=>{nx.className=C.c;if(C.st)nx.setAttribute('style',C.st);nx.innerHTML=C.h})};
  if(!P)return cover();
  const key=P.u;NW.want=key;if(ck===key)return;const q=nwPhoto(P),done=()=>{if(NW.want!==key)return;if(q.ok!==1)return cover();
    show(key,'img',nx=>{nx.style.backgroundImage='url("'+q.src.replace(/"/g,'%22')+'")';const bl=P.b!=null?P.b:.5;nx.style.setProperty('--nt',Math.min(.68,Math.max(.2,.2+(bl-.3)*.85)).toFixed(2));if(q.cv)nx.appendChild(q.cv)})};
  if(q.ok)done();else q.cb.push(done)}
/* true = fresh from the network; false = the last copy (the offline layer's, or what this page already had) */
async function newsImg(){try{const r=await fetch(DATA+'newsimg.json?t='+Math.floor(Date.now()/6e4),{cache:'no-cache'});if(!r.ok)return false;const j=await r.json();NW.img=j&&j.img||{};NW.trA=Array.isArray(j&&j.tr)?j.tr:null;NW.rnzA=Array.isArray(j&&j.rnz)?j.rnz:NW.rnzA;NW.at=+(j&&j.at)||0;
  D['news photos']=Object.values(NW.img).filter(v=>v&&(v.u||typeof v==='string')).length+' stories have a photo';return !netOld(r)}catch(e){return false}}
rotor('nw','nb','nd',nwCard,18000,{tr:'tr-push',key:n=>n.l||n.t||'x',time:1050,prep:nwPrep,ready:nwPrep,show:n=>{nwFit();nwBg(n.err?null:n);$('nw').dataset.src=n.err?'rnz':n.qt?'qt':n.tr?'tr':/Patch/.test(n.src||'')?'pt':/Roster/.test(n.src||'')?'rs':/Valorant/.test(n.src||'')?'vl':'rnz'}});
$('vg').addEventListener('click',e=>{
  const c=e.target.closest('.tkclose');if(c){if(TK.lv===c.dataset.id)TK.lv=null;else{TK.dis[c.dataset.id]=1;if(TK.man===c.dataset.id)TK.man=null}valRender();return}
  const lv=e.target.closest('[data-lid]');if(lv&&!lv.closest('.tkp')){TK.lv=lv.dataset.lid;valRender();return}
  const h=e.target.closest('.mhit button');if(h){TK.pm[h.dataset.mid]=+h.dataset.pm;valRender();return}
  const r=e.target.closest('[data-rid]');if(r){TK.man=r.dataset.rid;delete TK.dis[TK.man];valRender();return}
  if(!TK.busy)step('vg',1)});
$('nw').onclick=e=>{if(!e.target.closest('a'))step('nw',1)};$('q').onclick=()=>{qOff++;quote(true)};
const clean=h=>{const t=document.createElement('textarea');t.innerHTML=String(h||'').replace(/<[^>]*>/g,' ');return t.value.replace(/\s+/g,' ').trim()};
const blurb=s=>{s=clean(s);if(s.length<=240)return s;const c=s.slice(0,240),i=Math.max(c.lastIndexOf('. '),c.lastIndexOf('? '));return i>110?c.slice(0,i+1):c.replace(/\s+\S*$/,'')+'…'};
const pdate=s=>typeof s==='number'?new Date(s):/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(s||'')?new Date(s.replace(' ','T')+'Z'):new Date(s);
const ago=d=>{const m=Math.round((Date.now()-d)/6e4);return m<2?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
/* RNZ stories with a Valorant story slipped in after every third one */
const TK={lv:null,on:false,out:0,busy:0,seen:0,man:null,dis:{},exp:0,pm:{}};
/* sections (each can be switched off in Settings > Widgets): RNZ, with a transit story and a Valorant story slipped in after every third */
function newsRender(){
  if(TK.on)return;
  let R=pgOn('nw','rnz')?NW.rnz:[];const T=pgOn('nw','tr')?NW.tr:[],V=pgOn('nw','val')?NW.val:[],L=[];let t=0,v=0;
  if(T.length){const tt=new Set(T.map(x=>x.t));R=R.filter(x=>!tt.has(x.t))}
  R.forEach((x,i)=>{L.push(x);if((i+1)%3===0){if(t<T.length)L.push(T[t++]);if(v<V.length)L.push(V[v++])}});
  while((t<T.length||v<V.length)&&L.length<18){if(t<T.length)L.push(T[t++]);if(v<V.length)L.push(V[v++])}
  if(L.length)setItems('nw',L,1);else if(NW.err)setItems('nw',[{err:NW.err}]);else if(!pgOn('nw','rnz')&&!T.length&&!V.length)setItems('nw',[{err:'no sections switched on'}]);
}
/* transit news: gathered by the GitHub Action from Greater Auckland, Bike Auckland, the NZ Herald, 1News, Stuff and RNZ
   (transport stories only), keeping only stories that have a photo. Older data without that list falls back to RNZ's
   transport stories, again only the ones with a photo. */
const TRX=/\b(Auckland Transport|NZTA|Waka Kotahi|KiwiRail|City Rail Link|CRL|light rail|busway|bus lane|public transport|commuter|AT HOP|Northern Busway|Eastern Busway|ferr(y|ies)|rail network|train line|Transport Minister)\b/i;
async function transitNews(rnzAll){
  const wk=Date.now()-7*864e5,seen=new Set(),out=[];
  const add=(x,src,cta)=>{const t=clean(x.t);if(!t||seen.has(t.toLowerCase()))return;const dt=x.ts||+pdate(x.p)||0;if(dt&&dt<wk)return;if(!imgOf({l:x.l}))return;seen.add(t.toLowerCase());
    let b=blurb(x.d);if(b.toLowerCase().startsWith(t.toLowerCase().slice(0,30)))b='';out.push({t,b,l:x.l,src:'Transit · '+src,cta:cta||'Read the story ↗',dt,ago:dt?ago(dt):'',tr:1})};
  if(NW.trA)NW.trA.forEach(x=>add(x,x.src,x.src==='Greater Auckland'?'Read on Greater Auckland ↗':'Read on '+x.src+' ↗'));
  else(rnzAll||[]).filter(x=>TRX.test(x.t+' '+x.d)).forEach(x=>add(x,'RNZ','Read on RNZ ↗'));
  D['transit news']=out.length+' stories with photos'+(NW.trA?' from '+[...new Set(NW.trA.map(x=>x.src))].join(', '):'');
  return out.sort((a,b)=>b.dt-a.dt).slice(0,6);
}
async function news(){
  try{
    /* RNZ's stories are read by the data loop (with the photos), so the iPad talks to no third-party news service */
    const live=await newsImg();let it=(NW.rnzA||[]).map(x=>({t:x.t,d:x.d,l:x.l,p:x.p,cat:x.c}));if(!it.length)throw new Error('waiting for the news data');
    D['news stories']=it.length;
    if(pgOn('nw','tr'))transitNews(it).then(T=>{NW.tr=T;newsRender()}).catch(e=>{D['transit news']='failed: '+e.message});
    const seen=new Set(),today=F5.format(new Date());
    it=it.filter(x=>x.t&&!seen.has(x.t)&&seen.add(x.t)).map(x=>{const dt=pdate(x.p);return{t:clean(x.t),b:blurb(x.d),l:x.l,src:'RNZ',cat:x.cat,dt:+dt||0,ago:isNaN(dt)?'':ago(dt)}}).sort((a,b)=>b.dt-a.dt);
    const td=it.filter(x=>x.dt&&F5.format(new Date(x.dt))===today);
    const ph=it.filter(x=>imgOf(x)),tdp=td.filter(x=>imgOf(x));   /* only stories with a photo */
    NW.rnz=(tdp.length>=4?tdp:ph).slice(0,10);NW.err='';if(live)srcOk('news');else{if(!SRC.news.ok&&NW.at)SRC.news.ok=NW.at;srcBad('news','no connection, showing the last stories')}newsRender();
  }catch(e){NW.err=e.message;srcBad('news',e.message);newsRender()}
}

