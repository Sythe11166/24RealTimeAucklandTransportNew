/* ---------- Valorant: live + upcoming from data/valorant.json (a GitHub Action keeps it fresh) ---------- */
const VAL={teams:{},evi:{},st:null,live:[],up:[],res:[],logos:{},colors:{},agents:{},pf:{},evl:{},vct:'',upd:0,age:0,liveAll:[],fu:[],fr:[],br:null,dn:{},err:''};
const cdTxt=ts=>{const m=Math.round((ts-Date.now())/6e4);return m<=0?'now':m>=1440?Math.floor(m/1440)+'d '+Math.floor(m%1440/60)+'h':m>=60?Math.floor(m/60)+'h '+(m%60)+'m':m+'m'};
const hueOf=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))%360;return h};
const abbr=n=>{n=String(n).trim();if(/^[A-Za-z0-9]{1,4}$/.test(n))return n.toUpperCase();const w=n.split(/\s+/).filter(Boolean);return (w.length>1?w.map(x=>x[0]).join('').slice(0,4):n.slice(0,3)).toUpperCase()};
const favs=()=>LS.g('vfav','').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const isFav=n=>{const t=String(n).toLowerCase();return favs().some(f=>t.includes(f))};
/* pin or unpin a team from its team page (same list as Settings > Valorant > Favourite teams) */
function favToggle(n){const L=LS.g('vfav','').split(',').map(x=>x.trim()).filter(Boolean),low=String(n).toLowerCase();
  LS.s('vfav',(isFav(n)?L.filter(f=>!low.includes(f.toLowerCase())):L.concat(n)).join(', '));valFilter();valRender()}
const noLogo=x=>!x||/vlr\.png|\/tmp\/|placeholder|noimage|default/i.test(x);
/* a team with no logo on vlr gets its initials, not the event's mark (which read as the team's own logo) */
const mono=n=>{const w=String(n||'').replace(/[^\p{L}\p{N}& ]/gu,' ').trim().split(/\s+/).filter(x=>!/^(x|esports|gaming|team)$/i.test(x)||n.split(/\s+/).length<2);return (w.length>1?w.slice(0,3).map(x=>x[0]).join(''):(w[0]||'?').length<=4?w[0]:w[0].slice(0,3)).toUpperCase()};
const badge=(n,logo,c,ev,big)=>{if(noLogo(logo)&&n&&!/^tbd$/i.test(n))return '<i class="tb mono'+(c?' '+c:'')+(big?' big':'')+'" style="--tc:'+esc(tcol(n))+'"><b'+(mono(n).length>3?' class="l4"':'')+'>'+esc(mono(n))+'</b></i>';const own=noLogo(logo)?'':logo,ex=VAL.evl[ev],src=own||(noLogo(ex)?(noLogo(VAL.vct)?'':VAL.vct):ex),k='tb'+(c?' '+c:'')+(big?' big':'');return src?'<img'+(own?' data-n="'+esc(n)+'"':'')+' class="'+k+(own?'':' ev')+'" src="'+esc(src)+'" alt="" loading="lazy" decoding="async">':'<i class="'+k+' vc"><b>VCT</b></i>'};
const sn=n=>String(n).replace(/^Team\s+/i,'').replace(/\s+(Esports|eSports|Gaming)$/i,'');
const evS=e=>String(e||'').replace(/^VCT\s*\d{4}:?\s*/i,'').trim()||'VCT';
const REG=[['America|LATAM|Brazil','am','Americas'],['EMEA','em','EMEA'],['Pacific|APAC','pa','Pacific'],['China','cn','China'],['Masters','ma','Masters'],['Champions','ch','Champions']];
const regK=e=>REG.find(x=>new RegExp(x[0],'i').test(e||''));
const pillOf=r=>'<span class="vrg '+r[1]+'">'+r[2]+'</span>';
const regP=e=>{const r=regK(e);return r?pillOf(r):''};
const evNo=e=>evS(e).replace(/^(Americas?|EMEA|Pacific|China)\s+/i,'').trim()||evS(e);
const tcol=t=>VAL.colors[t]||'hsl('+hueOf(t)+' 60% 50%)';
const nz=n=>n.length>14?' s2':n.length>11?' s1':'';
const agUrl=a=>{const x=VAL.agents[a];return x?x.i||x.p:'https://www.vlr.gg/img/vlr/game/agents/'+encodeURIComponent(a)+'.png'};
const side=(n,r,lo,c,ev)=>{const nm='<span class="'+nz(sn(n)).trim()+'">'+esc(sn(n))+(isFav(n)?' <em class="fv">'+FSTAR+'</em>':'')+'</span>',bd=badge(n,VAL.logos[n],c,ev);return '<div class="vk'+(r?' r':'')+(lo?' lo':'')+'" data-team="'+esc(n)+'">'+(r?nm+bd:bd+nm)+'</div>'};
const scoreC=(m,live)=>{const A=+m.sa,B=+m.sb;return '<div class="vm"><b'+(!live&&B>A?' class="lo"':'')+'>'+esc(m.sa)+'</b><i>–</i><b'+(!live&&A>B?' class="lo"':'')+'>'+esc(m.sb)+'</b></div>'};
const mapPills=(mp,sw,big,rg)=>(!mp||!mp.length)&&!rg?'':'<div class="vmp'+(big?' big':'')+'">'+(rg||'')+(mp||[]).filter(x=>x.a!=null).map(x=>{const w=x.lv?'lv':sw&&(x.a>x.b?'a':'b')!==sw?'dm':'',A=x.a>x.b,B=x.b>x.a;return '<span class="vmx '+w+'">'+(x.lv?'<span class="ldot"></span>':'')+esc(x.n)+' <b'+(!x.lv&&B?' class="lo"':'')+'>'+x.a+'</b><span class="lo">–</span><b'+(!x.lv&&A?' class="lo"':'')+'>'+x.b+'</b>'+(!x.lv&&x.a+x.b>24?'<sup>OT</sup>':'')+'</span>'}).join('')+'</div>';
const kda=x=>'<b class="kda'+(x.a!=null?'':' nA')+(x.k<x.d?' dn':'')+'"><i>'+x.k+'</i><s>/</s><i>'+x.d+'</i>'+(x.a!=null?'<s>/</s><i>'+x.a+'</i>':'')+'</b>';
const vhead=(c,lbl,ev,r)=>'<div class="vh"><span class="vch'+(c?' '+c:'')+'">'+(c==='lv'?'<span class="ldot"></span>':'')+lbl+'</span>'+(r||'')+'<span class="ve"><span>'+esc(ev)+'</span></span></div>';
const when=ts=>F6.format(new Date(ts)).replace(',','');
/* shrink the whole page a touch if anything would overflow (other iPad sizes, long names) */
function vgFit(){const g=document.querySelector('#vgb .fi:not(.out) .vgp');if(!g)return;g.style.setProperty('--vf',1);let v=1;
  /* your team's logo reaches the card's own edges (owner, 16 Dec 2026: it stopped short of them): the logo layer is left out while the
     text is measured, then stretched from the poster's box out to the card's left, top and bottom edges (the card clips it) */
  const pl=g.querySelector('.nvpl');
  const bad=()=>[...g.querySelectorAll('.vl,.lv1,.bcs,.bkw,.swg')].some(e=>{const k=e.children;if(!k.length)return false;const f=k[0],l=k[k.length-1];return l.offsetTop+l.offsetHeight-f.offsetTop>e.clientHeight-parseFloat(getComputedStyle(e).paddingBottom)-1})||g.scrollHeight>g.clientHeight+1||g.scrollWidth>g.clientWidth+1;
  for(let i=0;i<10&&bad();i++){v-=.04;g.style.setProperty('--vf',v.toFixed(2))}vgMenuGap();vgNames();
  vgLogoBleed(g,pl)}
/* the card body (#vgb) clips at its padding, so the poster logo is drawn in its own layer straight inside the card (#vgpl): it bleeds
   off the card's left edge and the card's own rounded corner clips it. Its right side stops 16px short of the text column */
function vgLogoBleed(g,pl){const v=$('vg');let L=$('vgpl');if(!L){L=document.createElement('div');L.id='vgpl';L.setAttribute('aria-hidden','true');v.insertBefore(L,v.firstChild)}
  if(!pl||!g.isConnected||TK.on||g.classList.contains('nolg')){if(L.innerHTML)L.innerHTML='';return}
  const C=v.getBoundingClientRect(),c=g.querySelector('.nvpc');if(!c){L.innerHTML='';return}const d=$('vgd'),dt=d&&d.offsetParent&&d.innerText.trim()?d.getBoundingClientRect().top-C.top-6:C.height*1.06,R=c.getBoundingClientRect().left-C.left-24,h=dt+C.height*.06,w=R*1.3;   /* stops above the page names along the bottom */
  const k=pl.innerHTML;if(L.dataset.k!==k){L.dataset.k=k;L.innerHTML=k}const lg=L.firstElementChild;if(!lg)return;
  /* a logo on its own square (Sentinels: lc.p) is a tile, not a mark: blown up and bled off the corner it read as a huge off-centre block
     (owner, 21 Dec 2026), so it sits whole, centred in the space left of the text, at most 62% of that height */
  if(lg.querySelector('img.p')){const s=Math.round(Math.min(R*.74,dt*.62));L.classList.add('tile');Object.assign(lg.style,{left:Math.round((R-s)/2+6)+'px',top:Math.round((dt-s)/2)+'px',width:s+'px',height:s+'px'});return}
  L.classList.remove('tile');Object.assign(lg.style,{left:(R-w)+'px',top:(-C.height*.06)+'px',width:w+'px',height:h+'px'})}
/* a team name that won't fit its two lines drops the filler words first ("KRÜ Esports Academy" → "KRÜ Academy"), then a single long
   word may break across the two lines ("Gesichten|hausen") rather than end in "…" (owner, 14 Dec 2026: text conflicts on the card) */
function vgNames(){document.querySelectorAll('#vg .nvtm small').forEach(e=>{if(!e.offsetParent)return;if(e.dataset.full)e.textContent=e.dataset.full;e.style.overflowWrap='';
  const cut=()=>e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1;if(!cut())return;e.dataset.full=e.textContent;
  const sh=e.textContent.replace(/\b(e-?sports|esports|gaming|team|club)\b/ig,'').replace(/\s+/g,' ').trim();if(sh&&sh!==e.textContent)e.textContent=sh;
  if(cut())e.style.overflowWrap='anywhere'});
  /* the veto line keeps the picks and the decider when the bans don't fit ("Picks · LOUD Ascent · ENVY Lotus · Decider Bind") */
  document.querySelectorAll('#vg .nvvt[data-short]').forEach(e=>{if(!e.offsetParent||e.dataset.sh)return;if(e.scrollWidth>e.clientWidth+1){e.dataset.sh=1;e.innerHTML='<b>Picks</b> · '+esc(e.dataset.short)}})}
/* the map strip never runs under the menu button (owner, 14 Dec 2026): when they share a row, the strip ends 8 px before the menu,
   measured, because the menu's size (44 pt) and the card's padding don't scale together */
function vgMenuGap(){return;const m=document.querySelector('#vg .vgm');if(!m)return;m.classList.remove('fit');m.style.height=m.style.width=m.style.translate='';
  document.querySelectorAll('#vgb .nvmaps').forEach(e=>{e.style.marginRight='';if(!m.offsetParent||!e.offsetParent)return;
    let a=e.getBoundingClientRect(),b=m.getBoundingClientRect();if(a.bottom<=b.top||a.top>=b.bottom)return;
    /* the menu matches the strip's height and centre (owner, 14 Dec 2026); its touch area stays 44 pt through an invisible margin (.fit::after) */
    m.classList.add('fit');m.style.height=a.height+'px';m.style.width=Math.round(a.height*1.3)+'px';b=m.getBoundingClientRect();
    m.style.translate='0 '+Math.round((a.top+a.height/2)-(b.top+b.height/2))+'px';b=m.getBoundingClientRect();
    const o=a.right-(b.left-8);if(o>0)e.style.marginRight=(parseFloat(getComputedStyle(e).marginRight)||0)+o+'px'})}
function vgMq(){document.querySelectorAll('#vgb .tkv,#vgb .ve').forEach(e=>{const s=e.firstElementChild;if(!s)return;e.classList.remove('mq');const o0=s.offsetWidth-e.clientWidth,o=o0+(e.classList.contains('ve')?30:0);if(o0>2){e.style.setProperty('--o',-o+'px');e.style.setProperty('--d',Math.max(5,o/22+3.5).toFixed(1)+'s');e.classList.add('mq')}})}
function vgBk(){document.querySelectorAll('#vgb .bkw,#vgs .bkw').forEach(w=>{const s=w.querySelector('.bkl'),r=w.getBoundingClientRect();if(!s||!r.width)return;s.setAttribute('viewBox','0 0 '+r.width+' '+r.height);let d='';
  w.querySelectorAll('.bkm[data-to]').forEach(b=>{const t=w.querySelector('.bkm[data-c="'+(+b.dataset.c+1)+'"][data-i="'+b.dataset.to+'"]');if(!t)return;const a=b.getBoundingClientRect(),z=t.getBoundingClientRect(),x1=a.right-r.left,y1=a.top+a.height/2-r.top,x2=z.left-r.left,y2=z.top+z.height/2-r.top,m=(x1+x2)/2;d+='M'+x1+' '+y1+'H'+m+'V'+y2+'H'+x2})
  s.innerHTML='<path d="'+d+'"/>'})}
const vgPost=()=>{vgFit();vgMq();vgBk()};
/* in-place updates: only what changed is touched; changed blocks fade, nothing is rebuilt or restarted */
const vgFade=(e,d,y)=>{if(e.animate)e.animate([{opacity:0,transform:'translateY('+(y||0)+'px)'},{opacity:1,transform:'none'}],{duration:d||300,easing:'cubic-bezier(.22,.8,.2,1)'})};
function vgSwap(o,n){if(o._sw){o._sw.n=n;return}
  if(!o.animate){o.replaceWith(n);return}
  o._sw={n};const a=o.animate([{opacity:1},{opacity:0}],{duration:150,easing:'ease-in',fill:'forwards'});
  a.onfinish=()=>{const nn=o._sw.n;if(!o.isConnected)return;o.replaceWith(nn);vgFade(nn,340,5);setTimeout(()=>{vgFit();vgMq();vgBk()},60)}}
function vgMorphEl(o,n){
  if(o.hasAttribute('data-rk')){if(o.textContent!==n.textContent||o.children.length)o.textContent=n.textContent;return}   /* rolled by mv() after the morph */
  if(o.hasAttribute('data-sw')){if(o.innerHTML!==n.innerHTML)vgSwap(o,n);return}
  if(o.classList.contains('tkv')){if(o.textContent!==n.textContent){o.replaceWith(n);vgFade(n,300)}return}
  const root=o.classList.contains('vgp'),os=o.tagName==='IMG'?o.getAttribute('src'):null;
  [...o.attributes].forEach(a=>{if(!n.hasAttribute(a.name)&&!(root&&a.name==='style'))o.removeAttribute(a.name)});
  [...n.attributes].forEach(a=>{if(root&&a.name==='style')return;if(o.getAttribute(a.name)!==a.value)o.setAttribute(a.name,a.value)});
  /* copies, not live lists: replacing a node moves it out of the new tree, which would shift a live list and skip siblings */
  const oc=[...o.childNodes],nc=[...n.childNodes];
  if(oc.length!==nc.length){const had=o.children.length||nc.length;o.replaceChildren(...[...nc]);if(had)vgFade(o,300);return}
  if(!n.children.length){if(o.textContent!==n.textContent){o.textContent=n.textContent;vgFade(o,260)}else if(os!==null&&n.getAttribute('src')!==os)vgFade(o,260);return}
  let tx=false;
  for(let i=0;i<oc.length;i++){const a=oc[i],b=nc[i];
    if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName){a.replaceWith(b);if(b.nodeType===1)vgFade(b,300);continue}
    if(a.nodeType===3){if(a.nodeValue!==b.nodeValue){a.nodeValue=b.nodeValue;tx=true}}else vgMorphEl(a,b)}
  if(tx)vgFade(o,260)}
function vgMorph(f,html){const t=document.createElement('div');t.innerHTML=html;const o=f.firstElementChild,n=t.firstElementChild;
  if(!o||!n||o.tagName!==n.tagName){f.innerHTML=html;return}
  vgMorphEl(o,n);setTimeout(()=>{vgFit();vgMq();vgBk()},500)}
addEventListener('resize',()=>{clearTimeout(vgPost.t);vgPost.t=setTimeout(vgPost,250)});
const rdStrip=(m,sw)=>{const rd=m.rd||[];if(!rd.length)return '';const N=Math.max(24,rd.length),ot=N-24,lane=t=>Array.from({length:N},(_,i)=>{const r=rd[i],on=r&&r[0]===t;return (i===12?'<i class="sp"></i>':i===24?'<i class="sp ot"></i>':'')+'<i class="rc'+(on?' on':'')+'"'+(on?' style="background:'+tcol(t==='a'?m.a:m.b)+'"':'')+'>'+(on?'<svg class="ri"><use href="#ri-'+r[1]+'"/></svg>':'')+'</i>'}).join('');return '<div class="rds'+(ot?' o':'')+'" style="--ot:'+ot+'"'+(sw?' data-sw="1"':'')+'><div>'+lane('a')+'</div><div>'+lane('b')+'</div></div>'};
const closeBtn=id=>'<button class="tkclose" data-id="'+esc(id)+'" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg></button>';
/* a faint, even team-colour tint on both sides (echoes the match summary without adding anything to read) */
const tw=(m,w)=>'--ca:'+tcol(m.a)+';--cb:'+tcol(m.b)+';--ma:'+(w===1?34:w===2?8:13)+'%;--mb:'+(w===2?34:w===1?8:13)+'%';
const emptyHtml=p=>'<div class="vgp vgempty">'+ES(VAL.err?'off':'quiet',p.h,p.msg)+'</div>';
/* ---------- Valorant redesign (Dec 2026): Live, Next match, Result, the wide live view and the post-match summary ----------
   One look throughout: a rounded score box with the region + tournament tab cut into its top edge, each side glowing in
   that team's colour; three (or five) equal map pills; round lanes that start with each team's round count. */
const nvAg=a=>{const x=VAL.agents[a];if(x&&x.g)return x.g;const h=hueOf(a||'x');return['hsl('+h+' 62% 52%)','hsl('+((h+40)%360)+' 58% 26%)']};
const nvTab=(m,st)=>{if(st!=null)return '<div class="nvtab nvst">'+st+'</div>';const r=regK(m.ev);return '<div class="nvtab">'+(r?'<span class="nvrg '+r[1]+'">'+r[2]+'</span>':'')+'<em>'+esc(evNo(m.ev))+'</em></div>'};
const nvLiveSt=m=>{const mp=m.mp||[],li=mp.findIndex(x=>x.st==='l'||x.lv),rd=m.rd||[];return '<i class="dt"></i>'+(li>=0?'Map '+(li+1):'Live')+(rd.length?' · Round '+(rd.length+1):'')};
const nvLiveSt1=m=>'<i class="dt"></i>Live';
const nvRegName=m=>{const r=regK(m.ev);return r?r[2].charAt(0)+r[2].slice(1).toLowerCase():''};
const nvLogoSrc=n=>{const c=VAL.lc&&VAL.lc[n],u=VAL.logos[n];return c&&c.f&&u===c.u?c.f:noLogo(u)?'':u};
/* the Action's cleaned copy (no backdrop, trimmed) sits straight on the card; until it exists, the original keeps its plate */
const nvLogo=(n,ev)=>{const c=VAL.lc&&VAL.lc[n];return '<span class="nvlg">'+(c&&c.f&&VAL.logos[n]===c.u?'<img class="nvli'+(c.p?' p':'')+'" src="'+esc(c.f)+'" alt="" decoding="async">':badge(n,VAL.logos[n],'',ev,1))+'</span>'};
const nvRk=n=>{if(!VO('vrank'))return '';const k=VAL.teams[n]&&VAL.teams[n].rk;return k&&k.n?'#'+k.n+(k.rg?' '+String(k.rg).replace(/^Asia-Pacific$/,'Pacific'):''):''};
const nvTeam=(n,ev,dim,named,x)=>'<div class="nvtm'+(dim?' dim':'')+'" data-team="'+esc(n)+'">'+nvLogo(n,ev)+(named===false?'':'<small>'+esc(sn(n))+(isFav(n)?' <em class="fv">'+FSTAR+'</em>':'')+'</small><span class="nvsub">'+esc(nvRk(n))+'</span>')+(x||'')+'</div>';
/* two teams with near-identical colours would blur together, so the second side is nudged round the colour wheel */
const hexHsl=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(c||'').trim());if(!m){const h=/hsl\(\s*([\d.]+)/.exec(c);return h?[+h[1],60,50]:null}const n=parseInt(m[1],16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;
  if(!d)return[0,0,l*100];const s2=d/(1-Math.abs(2*l-1));let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return[(h*60+360)%360,s2*100,l*100]};
function nvPair(m){if(!VO('vcol'))return['#7d8494','#4f5666'];const a=tcol(m.a),b=tcol(m.b),A=hexHsl(a),B=hexHsl(b);if(!A||!B)return[a,b];
  /* each team keeps its own colour unless the two are really alike (Sentinels red v FNATIC orange are 37° apart and easy to tell
     apart, but the old 45° rule swapped FNATIC for mint green, a colour of neither team; owner, 20 Dec 2026). When they do clash,
     the second side gets a lighter (or deeper) shade of its OWN colour, never an invented one. */
  const dh=Math.min(Math.abs(A[0]-B[0]),360-Math.abs(A[0]-B[0])),grey=A[1]<18||B[1]<18,dl=Math.abs(A[2]-B[2]);
  if(grey?dl>=22:(dh>=25||dl>=20))return[a,b];
  const L=A[2]<55?76:30;return[a,'hsl('+Math.round(B[0])+' '+Math.round(Math.max(B[1],grey?0:45))+'% '+L+'%)']}
const nvCol=m=>{const c=nvPair(m);return '--A:'+c[0]+';--B:'+c[1]};
const nvBox=(m,mid,o)=>{o=o||{};return '<div class="nvsb'+(o.cls?' '+o.cls:'')+'"'+(o.attr||'')+'>'+nvTab(m,o.st)+nvTeam(m.a,m.ev,o.dimA,o.named,o.xA)+'<div class="nvmid">'+mid+'</div>'+nvTeam(m.b,m.ev,o.dimB,o.named,o.xB)+'</div>'};
const nvScore=(a,b,sub,f)=>'<div class="nvn num"><span data-rk="sa"'+(f&&f.ma?' class="fl" style="--c:var(--A)"':'')+'>'+esc(a)+'</span>'+'<img class="nvsep" src="icons/vct-mark.png" alt="" decoding="async">'+'<span data-rk="sb"'+(f&&f.mb?' class="fl" style="--c:var(--B)"':'')+'>'+esc(b)+'</span></div>'+(sub?'<div class="nvph">'+esc(sub)+'</div>':'');
const nvStage0=m=>String(m.ph||'').replace(/^Main Event[–-]\s*/i,'').replace(/^Playoffs[–-]\s*/i,'')||evNo(m.ev);
/* the stale time (Cycle 6) rides on the stage line, the Valorant card's sub line */
const nvStage=m=>{const a=nvStage0(m),r=nvRegName(m),s=typeof asOfT==='function'?asOfT('valorant'):'';return (r?a+' · '+r:a)+(s?' · '+s:'')};
/* map pills: done maps show the score with the winner's number in their colour; the live one is lit; the decider is marked */
/* a team's short name for tight spots: its tag if it has one (all caps, up to 4), otherwise the initials of its words */
const nvAbbr=n=>{n=String(n||'').trim();const w=n.split(/\s+/).filter(Boolean);if(w.length===1)return n.slice(0,3).toUpperCase();return w.slice(0,3).map(x=>x[0]).join('').toUpperCase()};
function nvMaps(m,list,o){o=o||{};const L=list||m.mp||[],bo=+m.bo||L.length;if(!L.length)return '';
  return '<div class="nvmaps'+(o.hit?' mhit':'')+'" style="--n:'+L.length+'">'+L.map((x,k)=>{const lv=x.st==='l'||x.lv,dn=x.a!=null&&!lv&&x.st!=='n',dec=k===L.length-1&&bo>1&&L.length===bo&&!dn&&!lv;
    const wA=dn&&x.a>x.b,wB=dn&&x.b>x.a,wt=wA?m.a:wB?m.b:'',wl=wt?nvLogoSrc(wt):'';
    const sc=x.a==null?(dec?'<b class="nvdec">Decider</b>':'<b class="nvdec">–</b>'):'<b class="num"><span'+(wB?' class="ls"':'')+'>'+x.a+'</span><i class="sd">–</i><span'+(wA?' class="ls"':'')+'>'+x.b+'</span></b>';
    /* the slot left of the name: the map winner's logo, the live dot, or an empty ring for maps still to come */
    const slot='<span class="ms'+(lv?' lv':wt?' w':'')+'"'+(wt&&!wl?' style="--c:var(--'+(wA?'A':'B')+')"':'')+'>'+(lv?'<i class="dt"></i>':wl?'<img src="'+esc(wl)+'" alt="" decoding="async">':wt?'<b class="wm">'+esc(nvAbbr(wt))+'</b>':'')+'</span>';
    const tag=o.hit?'button':'span',at=o.hit?' type="button" data-mid="'+esc(m.id)+'" data-pm="'+k+'"':'';
    const wv=dn&&x.a!==x.b?' style="--w:var(--'+(x.a>x.b?'A':'B')+')"':'';
    return '<'+tag+at+wv+' class="nvmp'+(lv?' on':'')+(o.sel===k?' sel':'')+(x.a==null&&!lv?' todo':'')+(wv?' won':'')+'">'+slot+'<span class="mt"><small>'+esc(x.n||'Map '+(k+1))+'</small>'+sc+'</span></'+tag+'>'}).join('')+'</div>'}
/* round lanes for the map being played (or a finished one) */
function nvRounds(m,rd,name,mapNo,live,f){if(!VO('vrd'))return '';rd=rd||[];f=f||{};if(!rd.length)return '';const ca=rd.filter(x=>x[0]==='a').length,cb=rd.filter(x=>x[0]==='b').length,ot=ca>=12&&cb>=12&&ca+cb>24,hi=Math.max(ca,cb);
  const done=!live||(ot?Math.abs(ca-cb)>=2:hi>=13),on=ot?Math.max(2,hi-12+(done?0:1)):0;
  const side=(t,c)=>{const d=ot?Array.from({length:12},()=>'<i class="f"></i>').join('')+'<s></s>'+Array.from({length:on},(_,i)=>'<i class="o'+(i<c-12?' f':'')+'"></i>').join(''):Array.from({length:13},(_,i)=>'<i'+(i<c?' class="f"':'')+'></i>').join('');
    return '<span class="nvsd '+t+(f['r'+t]?' fl':'')+'" style="--c:var(--'+t.toUpperCase()+')">'+d+'</span>'};
  const mid=live&&!done?'Round '+(ca+cb+1):'Final';
  return '<div class="nvrd'+(ot?' ot':'')+'"><div class="nvrh"><span>'+esc(name||'')+(mapNo?'<em> · Map '+mapNo+'</em>':'')+'</span><b>'+mid+'</b><span>'+(ot?'<i class="otb">Overtime</i>Win by 2':'First to 13')+'</span></div>'+
    '<div class="nvrace"><b class="num" style="color:var(--A)">'+ca+'</b><div class="nvtrk">'+side('a',ca)+'<u></u>'+side('b',cb)+'</div><b class="num" style="color:var(--B)">'+cb+'</b></div></div>'}
/* what changed since the last draw of this match: a side that just won a round or a map glows once */
const NVL={};function nvFlash(m){const rd=m.rd||[],k=[rd.filter(x=>x[0]==='a').length,rd.filter(x=>x[0]==='b').length,+m.sa||0,+m.sb||0],o=NVL[m.id];NVL[m.id]=k;
  if(!o)return{};return{ra:k[0]>o[0],rb:k[1]>o[1],ma:k[2]>o[2],mb:k[3]>o[3]}}
/* Bo1: one map decides it, so the big number is that map's ROUNDS, never the series (VLR's 1–0 says nothing, and it turns 1–0 the
   moment the map is won while the match can still sit under "live"). The map is the live map row, else the veto's decider. */
/* a Bo1: VLR says so (bo), or the header score is plainly rounds (13+ can't be a map count); non-VCT results come without bo */
const nvIsB1=m=>String(m.bo)==='1'||Math.max(+m.sa||0,+m.sb||0)>=13;
function nvB1(m){const mp=m.mp||[],x=mp.find(y=>y.a!=null)||mp[0]||null,rd=m.rd||[],ca=rd.filter(r=>r[0]==='a').length,cb=rd.filter(r=>r[0]==='b').length,dz=(m.vt||[]).find(v=>v[0]==='d'),sm=(m.sm||[])[0];
  const n=(x&&x.n&&x.n!=='TBD'?x.n:'')||(sm&&sm.n)||(dz&&dz[2])||'';let a=null,b=null;
  if(sm&&sm.a!=null){a=sm.a;b=sm.b}else if(x&&x.a!=null&&(x.a||x.b)){a=x.a;b=x.b}else if(rd.length){a=ca;b=cb}
  /* live or finished comes from VLR's lists, never from the score: in a Bo1 VLR's header score is the running score (user, 13 Dec:
     LOUD v ENVY read 1–0 for an hour and was still live). With no round data that header score IS the live score. */
  if(a==null&&m.sa!==''&&!isNaN(+m.sa)&&(!(VAL.res||[]).concat(VAL.fr||[]).some(r=>r.id===m.id)||Math.max(+m.sa,+m.sb)>=13)){a=+m.sa;b=+m.sb}
  const over=(VAL.res||[]).concat(VAL.fr||[]).some(r=>r.id===m.id);return{n,a,b,over,win:over?(+m.sa>+m.sb?'a':'b'):''}}
const nvB1Card=(m,live)=>{const q=nvB1(m),sub=[q.n,'Bo1',nvStage(m)].filter(Boolean).join(' · ');
  if(!live)return '<div class="vgp nvc nvres" style="'+nvCol(m)+'">'+nvBox(m,nvScore(q.a!=null?q.a:m.sa,q.b!=null?q.b:m.sb,sub),{dimA:q.win==='b',dimB:q.win==='a',st:'Final'})+nvMvpHtml(m)+'</div>';
  const fl=nvFlash(m),cur=(m.mp||[])[0],rr=nvRounds(m,m.rd,q.n,0,true,fl);
  return '<div class="vgp nvc'+(rr?'':' nvroom')+'" data-lid="'+esc(m.id)+'" style="'+nvCol(m)+'">'+nvBox(m,nvScore(q.a!=null?q.a:0,q.b!=null?q.b:0,sub,fl),{st:'<i class="dt"></i>Live'+((m.rd||[]).length?' · Round '+((m.rd||[]).length+1):'')})+rr+'</div>'};
/* 1. live, compact */
function nvLive(m){if(nvIsB1(m))return nvB1Card(m,1);const mp=m.mp||[],li=mp.findIndex(x=>x.st==='l'||x.lv),cur=mp[li];
  /* before the first round is in, the score box takes the room the round lanes will use */
  const fl=nvFlash(m),rr=nvRounds(m,m.rd,cur&&cur.n,li>=0?li+1:0,true,fl),rounds=rr;   /* the veto is in the wide view */
  return '<div class="vgp nvc'+(rr?'':' nvroom')+'" data-lid="'+esc(m.id)+'" style="'+nvCol(m)+'">'+nvMaps(m)+nvBox(m,nvScore(m.sa,m.sb,nvStage(m),fl),{st:rr?nvLiveSt1(m):nvLiveSt(m)})+rounds+'</div>'}
/* 2. next match: fight-card */
/* countdown as a scoreboard clock: sharp numbers, unit labels underneath */
const nvCdHtml=ts=>{const left=ts-Date.now();if(left>0&&left<36e5){const sec=Math.floor(left/1e3);return '<span class="cu"><b>'+Math.floor(sec/60)+'</b><small>Min</small></span><i class="cc">:</i><span class="cu"><b>'+String(sec%60).padStart(2,'0')+'</b><small>Sec</small></span>'}
  const mn=Math.max(0,Math.round(left/6e4)),d=Math.floor(mn/1440),h=Math.floor(mn%1440/60),m=mn%60;
  const u=(v,l)=>'<span class="cu"><b>'+v+'</b><small>'+l+'</small></span>',c='<i class="cc">:</i>';
  return mn<=0?'<span class="cs">Starting</span>':d?u(d,d===1?'Day':'Days')+c+u(String(h).padStart(2,'0'),'Hrs'):h?u(h,h===1?'Hr':'Hrs')+c+u(String(m).padStart(2,'0'),'Min'):u(m,'Min')};
const nvWhen=ts=>{const d=new Date(ts),t=d.toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:TZ}).replace(/\s/g,'').toLowerCase();return nzDay(ts)+' · '+t};
function nvForm(n){if(!VO('vform'))return [];const t=VAL.teams[n];let L=t&&Array.isArray(t.rs)?t.rs.slice(0,5).map(x=>!!x.w):null;
  if(!L||!L.length)L=[...VAL.res,...VAL.fr].filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i&&(x.a===n||x.b===n)&&x.sa!==''&&!isNaN(+x.sa)).sort((x,y)=>(y.et||y.ts||0)-(x.et||x.ts||0)).slice(0,5).map(x=>(x.a===n?+x.sa>+x.sb:+x.sb>+x.sa));
  return L}
/* the countdown (owner, 15 Dec 2026): tournament on top, countdown centred with the day under it, stage below, then the
   head-to-head ("First time these two meet" when VLR's match page was read and listed no past meeting). Under an hour it
   ticks minutes:seconds and the start time turns orange; more than two days out the date leads instead */
const evFull=e=>{const s=String(e||'').trim();return s?s.replace(/^(VCT)\s*(\d{4})\s*:\s*/i,'$1 $2 · ').replace(/\s*:\s*/g,' · '):'VCT'};
const nvHm=ts=>new Date(ts).toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:TZ}).replace(/\s/g,'').toLowerCase();
function nvNext(m){const fa=nvForm(m.a),fb=nvForm(m.b),h=m.h2h,left=m.ts-Date.now(),far=left>48*36e5,soon=left>0&&left<36e5;
  const bm=n=>{const b=VO('vbest')&&nvBest(n);return b?'<span class="nvbm">Best '+esc(b.n)+' '+esc(b.s)+'</span>':''};
  const dots=(L,t)=>L.length?'<span class="nvdots" title="Last 5">'+L.map(w=>'<i class="'+(w?'w'+t:'')+'"></i>').join('')+'</span>':'';
  const d=new Date(m.ts),wd=d.toLocaleDateString('en-NZ',{weekday:'long',timeZone:TZ}),dm=d.toLocaleDateString('en-NZ',{day:'numeric',month:'short',timeZone:TZ});
  const mid=far?'<div class="nvday num"><small>'+esc(wd)+'</small><b>'+esc(dm)+'</b></div>':'<div class="nvcd num'+(soon?' sec':'')+'" data-ts="'+m.ts+'">'+nvCdHtml(m.ts)+'</div>';
  const day=nzDay(m.ts),when=far?'in '+Math.round(left/864e5)+' days · '+nvHm(m.ts):soon?'Starts at '+nvHm(m.ts):(day==='Today'||day==='Tomorrow'?day:wd)+' '+nvHm(m.ts);
  const hh=!VO('vh2h')?'':h&&(+h.a+ +h.b)>0?'Head to head <b>'+esc(sn(m.a))+' '+(+h.a)+' – '+(+h.b)+' '+esc(sn(m.b))+'</b>':m.fz?'First time these two meet':'';
  return '<div class="vgp nvc nvnx nvnx2" style="'+nvCol(m)+'">'+nvBox(m,mid+'<div class="nvwhen'+(soon?' soon':'')+'">'+esc(when)+'</div>',{st:esc(evFull(m.ev)),xA:dots(fa,'A')+bm(m.a),xB:dots(fb,'B')+bm(m.b)})
    +'<div class="nvnf"><div class="nvph">'+esc(nvStage(m))+(m.bo?' · Bo'+esc(m.bo):'')+'</div>'+(hh?'<div class="nvh2h">'+hh+'</div>':'')+'</div></div>'}
/* 6. your teams: each favourite's rank, last five results and the one thing that matters now (live score, next match or last result) */
function favData(UPS,RS){const F=favs();if(!F.length)return[];const names=new Set(Object.keys(VAL.teams||{}));[...VAL.liveAll,...UPS,...RS].forEach(m=>{names.add(m.a);names.add(m.b)});
  /* a favourite with no match in any list (the off-season) still gets its page (owner, 16 Dec 2026: the page vanished): its name
     from the logos/remembered results, else the name as typed in Settings */
  const MEM=(()=>{try{return JSON.parse(LS.g('vlast','{}'))||{}}catch(e){return{}}})();Object.keys(VAL.logos||{}).concat(Object.keys(MEM)).forEach(n=>names.add(n));
  const out=[],seen=new Set();F.forEach(f=>{const n=[...names].filter(x=>x&&String(x).toLowerCase().includes(f)).sort((a,b)=>a.length-b.length)[0]||f.replace(/\b\w/g,c=>c.toUpperCase());if(n&&!seen.has(n)){seen.add(n);out.push(n)}});
  return out.slice(0,3).map(n=>{const T=(VAL.teams||{})[n]||{},side=m=>m.a===n?['a','b']:['b','a'];
    const lv=VAL.liveAll.find(m=>m.a===n||m.b===n),nx=UPS.filter(m=>m.a===n||m.b===n).sort((x,y)=>x.ts-y.ts)[0],ls=RS.find(m=>m.a===n||m.b===n);let st=null,L=null,N=null,V=null;
    if(lv){const [me,op]=side(lv);V={k:'live',x:lv['s'+me]||0,y:lv['s'+op]||0,o:lv[op]}}
    if(nx){const [,op]=side(nx);N={k:'next',ts:nx.ts,o:nx[op]}}
    if(ls){const [me,op]=side(ls),x=+ls['s'+me],y=+ls['s'+op];if(!isNaN(x)&&!isNaN(y))L={k:'last',w:x>y,x,y,o:ls[op],ts:ls.et||ls.ts}}
    /* the last result is remembered on the iPad, so it stays after the match drops out of the loop's lists */
    /* no result in the lists: the team page's last result (followed teams, glanceos.json) */
    if(!L&&AR(T.rs).length){const r=T.rs[0],q=/(\d+)\D+(\d+)/.exec(String(r.s||''));if(q){const ts=r.d?Date.parse(r.d+'T12:00:00+13:00')||0:0;L={k:'last',w:!!r.w,x:+q[1],y:+q[2],o:r.o||'',ts}}}
    if(MEM[n]){if(!VAL.logos[n]&&MEM[n].lg)VAL.logos[n]=MEM[n].lg;if(!VAL.colors[n]&&MEM[n].c)VAL.colors[n]=MEM[n].c}
    if(L){L.lg=VAL.logos[n]||(MEM[n]&&MEM[n].lg)||'';L.c=VAL.colors[n]||(MEM[n]&&MEM[n].c)||'';const o=MEM[n];if(!o||o.ts!==L.ts||o.x!==L.x||o.y!==L.y||o.lg!==L.lg){MEM[n]=L;try{LS.s('vlast',JSON.stringify(Object.fromEntries(Object.entries(MEM).slice(-6))))}catch(e){}}}else if(MEM[n]&&MEM[n].k==='last')L=MEM[n];
    st=V||N||L;const rk=T.rk&&T.rk.w!=null&&T.rk.l!=null?T.rk:null;
    return{n,rk:nvRk(n),wl:rk?rk.w+'–'+rk.l:'',f:AR(T.rs).slice(0,5).reverse().map(r=>r.w?1:0),st,V,N,L}})}
const nvFavSt=(s,big)=>!s?'<small>No matches soon</small>':s.k==='live'?'<span class="nvflv"><i class="dt"></i>Live</span><b class="num">'+s.x+' – '+s.y+'</b><small>vs '+esc(sn(s.o))+'</small>':
  s.k==='next'?'<b class="num">'+esc(favWhen(s.ts))+'</b><small>vs '+esc(sn(s.o))+'</small>':'<b class="num '+(s.w?'fw':'fl')+'">'+(s.w?'Won ':'Lost ')+s.x+'–'+s.y+'</b><small>vs '+esc(sn(s.o))+(s.ts?' · '+esc(nzDay(s.ts)):'')+'</small>';
const favWhen=ts=>{const d=nzDay(ts),t=new Date(ts).toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:TZ}).replace(/\s/g,'').toLowerCase().replace(/:00(?=[ap]m)/,'');return (d==='Today'||d==='Tomorrow'?d:new Date(ts).toLocaleDateString('en-NZ',{weekday:'short',timeZone:TZ}))+' '+t};
const nvFavDots=f=>f.length?'<span class="nvfd">'+f.map(w=>'<i class="'+(w?'w':'l')+'"></i>').join('')+'</span>':'';
/* the favourite mark: a soft, rounded star drawn to match the other icons (not the ★ character) */
const FSTAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6c.4 0 .8.2 1 .6l2.1 4.3 4.7.7c.9.1 1.2 1.2.6 1.8l-3.4 3.3.8 4.7c.2.9-.8 1.5-1.6 1.1L12 18l-4.2 2.2c-.8.4-1.8-.2-1.6-1.1l.8-4.7-3.4-3.3c-.6-.6-.3-1.7.6-1.8l4.7-.7L11 4.2c.2-.4.6-.6 1-.6z" fill="currentColor"/></svg>';
/* your team (owner picked A "Poster", 15 Dec 2026): the official logo bleeds in from the left, the name big, then Live/Next,
   Last and Form as plain lines under one hairline. No boxes. Several teams: open rows (logo, name, rank, status) */
function nvFav(L){const one=L.length===1;
  if(one){const t=L[0],R=[];
    if(t.V)R.push(['Live','<span class="nvflv"><i class="dt"></i></span><b class="num">'+t.V.x+'–'+t.V.y+'</b> <span>v '+esc(sn(t.V.o))+'</span>']);
    if(t.N)R.push(['Next','<b>'+esc(favWhen(t.N.ts))+'</b> <span>v '+esc(sn(t.N.o))+'</span>']);
    if(t.L)R.push(['Last','<b class="'+(t.L.w?'fw':'fl')+'">'+(t.L.w?'Won ':'Lost ')+t.L.x+'–'+t.L.y+'</b> <span>v '+esc(sn(t.L.o))+'</span>']);
    const bb=VO('vbest')&&nvBest(t.n);if(bb)R.push(['Best map','<b>'+esc(bb.n)+'</b> <span>'+esc(bb.s)+(bb.lt?' lately':' all time')+'</span>']);
    if(t.f.length)R.push(['Form','<span class="nvpf">'+t.f.map(w=>'<i class="'+(w?'w':'l')+'">'+(w?'W':'L')+'</i>').join('')+'</span>']);
    if(!R.length)R.push(['','<span>No matches on the schedule</span>']);
    return '<div class="vgp nvc nvfav one nvpost2'+(VAL.logos[t.n]?'':' nolg')+'" style="--fc:'+tcol(t.n)+'"><div class="nvpl" data-team="'+esc(t.n)+'">'+nvLogo(t.n)+'</div><div class="nvpc"><div class="nvpe">'+FSTAR+'Your team</div><b class="nvpn">'+esc(sn(t.n))+'</b><small class="nvpr">'+esc([t.rk,t.wl].filter(Boolean).join(' · '))+'</small>'
      +'<div class="nvpg">'+R.map(r=>'<em>'+r[0]+'</em><div>'+r[1]+'</div>').join('')+'</div></div></div>'}
  return '<div class="vgp nvc nvfav"><div class="nvtab nvst"><b class="fvs">'+FSTAR+'</b>Your teams</div><div class="nvfl">'+L.map(t=>'<div class="nvfr'+(t.st&&t.st.k==='live'?' lv':'')+'" data-team="'+esc(t.n)+'" style="--fc:'+tcol(t.n)+'">'+nvLogo(t.n)+'<div class="nvfn"><b>'+esc(sn(t.n))+'</b><small>'+esc(t.rk)+(t.f.length?' · <span class="nvpf sm">'+t.f.map(w=>'<i class="'+(w?'w':'l')+'">'+(w?'W':'L')+'</i>').join('')+'</span>':'')+'</small></div><div class="nvfs">'+nvFavSt(t.st)+'</div></div>').join('')+'</div></div>'}
/* 3. result: map pills, final score, MVP in their agent's colours */
function nvMvp(m){const P={};(m.sm||[]).forEach(s=>[['pa',m.a],['pb',m.b]].forEach(([k,t])=>(s[k]||[]).forEach(p=>{const q=P[p.n]||(P[p.n]={n:p.n,t,k:0,r:0,c:0,ag:{}});q.k+=p.k||0;if(p.r!=null){q.r+=p.r;q.c++}if(p.ag)q.ag[p.ag]=(q.ag[p.ag]||0)+1})));
  const L=Object.values(P).filter(p=>p.c).map(p=>({...p,r:p.r/p.c,ag:Object.entries(p.ag).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]}));
  return L.sort((a,b)=>b.r-a.r||b.k-a.k)[0]||null}
const nvAgName=a=>{const x=String(a||'');return x?x.charAt(0).toUpperCase()+x.slice(1).replace(/kayo/i,'KAY/O'):''};
function nvMvpHtml(m){if(!VO('vmvp'))return '';const p=nvMvp(m);if(!p)return '';const g=nvAg(p.ag);
  return '<div class="nvmvp1" style="--g1:'+g[0]+'">'+(p.ag?'<img src="'+esc(agUrl(p.ag))+'" alt="" loading="lazy" decoding="async">':'')+'<em>MVP</em><b>'+esc(p.n)+'</b><span>'+(p.ag?esc(nvAgName(p.ag))+' · ':'')+'<b class="num">'+p.r.toFixed(2)+'</b> · <b class="num">'+p.k+'</b> kills</span></div>'}
function nvResult(m){if(nvIsB1(m))return nvB1Card(m,0);const A=+m.sa,B=+m.sb,maps=m.sm&&m.sm.length?m.sm.map(x=>({n:x.n,a:x.a,b:x.b,st:'d'})):(m.mp||[]).filter(x=>x.a!=null).map(x=>({...x,st:'d'}));
  const mv=nvMvpHtml(m);
  return '<div class="vgp nvc nvres'+(m.sm&&m.sm.length?' vtap':'')+'"'+(m.sm&&m.sm.length?' data-rid="'+esc(m.id)+'"':'')+' style="'+nvCol(m)+'">'+nvMaps(m,maps)+nvBox(m,nvScore(m.sa,m.sb,nvStage(m)),{dimA:B>A,dimB:A>B,st:'Final'})+mv+'</div>'}
/* 4. the wide live view: both teams' players either side of the score */
const nvPl=(p,c,r)=>{if(!p||!p.length)return '';const top=Math.max(...p.map(x=>x.k||0));
  return p.map(x=>'<div class="nvpr'+((x.k||0)===top?' top':'')+'"><span class="nvag">'+(x.ag?'<img src="'+esc(agUrl(x.ag))+'" alt="" loading="lazy" decoding="async">':'')+'</span><em>'+esc(x.n)+'</em><span class="k num">'+(x.k??'–')+'<s> / </s>'+(x.d??'–')+(x.a!=null?'<s> / </s>'+x.a:'')+'</span></div>').join('')};
const nvSide=(m,t,r,pl,x)=>'<div class="nvpp'+(r?' r':'')+'" style="--c:var(--'+(r?'B':'A')+')"><div class="nvpph">'+'<span class="nvtn" data-team="'+esc(t)+'">'+nvLogo(t,m.ev)+'<b>'+esc(sn(t))+(isFav(t)?' <em class="fv">'+FSTAR+'</em>':'')+'</b></span><span class="kd">K / D / A</span>'+(x||'')+'</div>'+(pl&&pl.length?nvPl(pl,0,r):'<div class="nvnote">Players appear once the map starts</div>')+'</div>';
function nvWide(m){const mp=m.mp||[],li=mp.findIndex(x=>x.st==='l'||x.lv),cur=mp[li],vt=m.vt||[];
  const vl=vt.length?'<div class="nvvt" data-short="'+esc(vt.filter(v=>v[0]!=='x').map(v=>v[0]==='d'?'Decider '+v[2]:abbr(v[1])+' '+v[2]).join(' · '))+'"><b>Veto</b> · '+vt.map(v=>v[0]==='d'?'Decider '+esc(v[2]):esc(abbr(v[1]))+(v[0]==='x'?' ban ':' pick ')+esc(v[2])).join(' · ')+'</div>':'';
  return '<div class="vgp tkp nvw" style="'+nvCol(m)+'">'+nvSide(m,m.a,0,m.pl&&m.pl.a)+'<div class="nvwm">'+(nvIsB1(m)?(q=>nvBox(m,nvScore(q.a!=null?q.a:(q.over?m.sa:0),q.b!=null?q.b:(q.over?m.sb:0),[q.n,'Bo1',nvStage(m)].filter(Boolean).join(' · ')),{named:false,st:q.over?'Final':'<i class="dt"></i>Live'}))(nvB1(m)):nvBox(m,nvScore(m.sa,m.sb,nvStage(m)+(m.bo?' · Bo'+m.bo:'')),{named:false,st:nvLiveSt(m)}))+nvMaps(m)+nvRounds(m,m.rd,cur&&cur.n,li>=0?li+1:0,true)+vl+'</div>'+nvSide(m,m.b,1,m.pl&&m.pl.b,TK.lv===m.id?closeBtn(m.id):'')+'</div>'}
/* 5. the wide summary after a favourite's match (and on tap): pick a map to see its players and rounds */
function nvWidePost(m,i){const s=m.sm[i],A=+m.sa,B=+m.sb,maps=m.sm.map(x=>({n:x.n,a:x.a,b:x.b,st:'d'}));
  return '<div class="vgp tkp nvw" style="'+nvCol(m)+'">'+nvSide(m,m.a,0,s.pa)+'<div class="nvwm">'+nvBox(m,nvScore(m.sa,m.sb,nvStage(m)),{named:false,dimA:B>A,dimB:A>B,st:'Final'})+nvMaps(m,maps,{hit:1,sel:i})+nvRounds(m,s.rd,s.n,i+1,false)+nvMvpHtml(m)+'</div>'+nvSide(m,m.b,1,s.pb,closeBtn(m.id))+'</div>'}
/* named page dots (owner picked B, 15 Dec 2026): this page's name on the left, the next one's on the right; tap or swipe moves on */
const VGL=p=>!p?'':p.t==='l'||p.t==='k'?'Live':p.t==='f'?(p.fv?'Today':'Result'):p.t==='n'?'Next match':p.t==='y'?(p.d&&p.d.length>1?'Your teams':'Your team'):'';
function vgDots(){const r=RT.vg,e=$('vgd');if(!r||!e)return;const n=r.items.length;if(n<2||TK.on){e.classList.remove('nm');return}const c=VGL(r.items[r.i]),x=VGL(r.items[(r.i+1)%n]);
  e.classList.add('nm');e.innerHTML='<span class="vdl">'+esc(c)+'</span><span class="vdd">'+r.items.map((_,k)=>'<i'+(k===r.i?' class="on"':'')+'></i>').join('')+'</span><span class="vdn">'+esc(x)+' ›</span>'}
rotor('vg','vgb','vgd',p=>(vgGlow(p),p.t==='k'?(p.pm!=null?nvWidePost(p.d,p.pm):nvWide(p.d)):p.t==='l'?nvLive(p.d):p.t==='n'?nvNext(p.d):p.t==='f'?nvResult(p.d):p.t==='y'?nvFav(p.d):emptyHtml(p)),11000,{morph:vgMorph,show:()=>vgDots(),dwell:p=>p&&(p.t==='l'||p.fv)&&VG.focus?44000:p&&(p.t==='n'||p.t==='f')?15000:11000});
function vgGlow(p){requestAnimationFrame(vgPost);const e=$('vg'),nv=['l','n','f','k','y'].includes(p.t);if(p.t==='y'&&p.d&&p.d[0]){const c0=tcol(p.d[0].n);e.style.setProperty('--ca',c0);e.style.setProperty('--cb',p.d.length>1?tcol(p.d[1].n):c0)}e.classList.toggle('nvbg',nv);e.classList.toggle('nvtop',p.t==='l'||p.t==='f'||p.t==='n');e.classList.toggle('lvg',false&&nv);if(nv&&p.d&&p.d.a){const c=nvPair(p.d);e.style.setProperty('--ca',c[0]);e.style.setProperty('--cb',c[1])}}
function tickCountdowns(){document.querySelectorAll('.cdn').forEach(e=>{const t=+e.dataset.ts;e.textContent=t<Date.now()?'starting':'in '+cdTxt(t)});document.querySelectorAll('.nvcd').forEach(e=>{const h=nvCdHtml(+e.dataset.ts);if(e.innerHTML!==h)e.innerHTML=h})}
const focusReg=()=>LS.g('vreg','');
function valFilter(){const g=focusReg();VAL.live=!g?VAL.liveAll:VAL.liveAll.filter(m=>{const k=regK(m.ev);return isFav(m.a)||isFav(m.b)||!k||k[1]===g||k[1]==='ma'||k[1]==='ch'})}
let goldT=0;function vgGold(){const e=$('vg');e.classList.remove('gold');void e.offsetWidth;e.classList.add('gold');clearTimeout(goldT);goldT=setTimeout(()=>e.classList.remove('gold'),3400)}
function goldCheck(){if(!favs().length)return;VAL.liveAll.forEach(m=>{const dn=(m.mp||[]).filter(x=>x.st==='d'),was=VAL.dn[m.id];VAL.dn[m.id]=dn.length;if(was==null||dn.length<=was)return;const w=dn[dn.length-1];if(isFav(w.a>w.b?m.a:m.b))vgGold()})}
const TKR=e=>e.getBoundingClientRect(),TKI=(s,f)=>'inset('+(s.top-f.top)+'px '+(f.right-s.right)+'px '+(f.bottom-s.bottom)+'px '+(s.left-f.left)+'px round 30px)';
const tkPort=()=>matchMedia('(orientation:portrait)').matches,tkSmall=()=>matchMedia('(max-width:700px)').matches;
/* the card grows over the news + quote slots (clip-path reveal, no layout distortion); they fade away underneath */
function tkIn(first){const m=$('app'),v=$('vg'),n=$('nw'),q=$('q'),b=$('bus'),pt=tkPort();
  if(first||tkSmall()||!v.animate){m.classList.add('tk','tkx');return}
  const a={v:TKR(v),n:TKR(n),b:TKR(b)};m.classList.add('tk');const f=TKR(v),fb=TKR(b),o={duration:850,easing:'cubic-bezier(.22,.9,.3,1)'},an=[];
  an.push(v.animate([{clipPath:TKI(pt?a.n:a.v,f)},{clipPath:TKI(f,f)}],o));
  if(pt)an.push(b.animate([{clipPath:TKI(a.b,fb)},{clipPath:TKI(fb,fb)}],o));
  [n,q].forEach(x=>an.push(x.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.94)'}],{duration:520,easing:'ease-in',fill:'forwards'})));
  setTimeout(()=>{m.classList.add('tkx');an.forEach(x=>x.cancel())},900)}
function tkOut(cb){const m=$('app'),v=$('vg'),n=$('nw'),q=$('q'),b=$('bus'),pt=tkPort();
  if(tkSmall()||!v.animate){m.classList.remove('tk','tkx');cb();return}
  m.classList.remove('tk','tkx');const t={v:TKR(v),b:TKR(b)};m.classList.add('tk');const f=TKR(v),fb=TKR(b),an=[],o={duration:720,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'};
  an.push(pt?v.animate([{opacity:1},{opacity:0}],{duration:420,fill:'forwards'}):v.animate([{clipPath:TKI(f,f)},{clipPath:TKI(t.v,f)}],o));
  if(pt)an.push(b.animate([{clipPath:TKI(fb,fb)},{clipPath:TKI(t.b,fb)}],o));
  [n,q].forEach(x=>an.push(x.animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:600,delay:140,easing:'ease-out',fill:'backwards'})));
  setTimeout(()=>{m.classList.remove('tk');an.forEach(x=>x.cancel());cb()},760)}
/* the next match, the latest result and your teams: the card's quiet-time pages, also previewed in the menu */
function vgOthers(){const fa=favs().length>0,gone=new Set([...VAL.liveAll,...VAL.res].map(m=>m.id)),UPS=[...VAL.up,...VAL.fu.filter(f=>!VAL.up.some(u=>u.id===f.id))].filter(m=>!gone.has(m.id)&&m.ts>Date.now()-36e5),fv=m=>isFav(m.a)||isFav(m.b);
  const nx=(fa&&UPS.filter(fv).sort((x,y)=>x.ts-y.ts)[0])||UPS.slice().sort((x,y)=>x.ts-y.ts)[0];
  /* your team's result leads only for a day after it ended (et, else start + 3 h); after that the newest result does (user, 15 Dec 2026: a two-day-old SEN v G2 kept coming back) */
  const RS=VAL.res.slice().sort((x,y)=>(y.et||y.ts||0)-(x.et||x.ts||0)),fresh=m=>Date.now()-(m.et||(m.ts||0)+3*36e5)<24*36e5,rs=(fa&&RS.find(m=>fv(m)&&fresh(m)))||RS[0];
  return {nx,rs,nxAll:UPS.slice().sort((x,y)=>x.ts-y.ts)[0],fd:favData(UPS,RS)}}
/* orange edge on the clock tile: your team is live but the big live view is closed (owner, 19 Dec 2026: next to the open
   live view it read as a stray line) */
function flvSet(){const t=$('tclk');if(t)t.classList.toggle('flv',!TK.on&&!!favs().length&&(VAL.liveAll||[]).some(m=>isFav(m.a)||isFav(m.b)))}
function valRender(){if(typeof nowSoon==='function')nowSoon();
  /* your team is live (owner, 16 Dec 2026): a steady orange edge on the clock tile, so it shows even when the card is on another page. No motion */
  flvSet();
  const dk=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:TZ}),fa=favs().length>0;
  const pin=TK.lv?VAL.liveAll.find(m=>m.id===TK.lv):null;if(TK.lv&&!pin)TK.lv=null;
  const T=pin?[pin]:fa?VAL.liveAll.filter(m=>(isFav(m.a)||isFav(m.b))&&m.mp&&m.mp.some(x=>x.st)):[];
  /* after a favourite's match the big card keeps a map-by-map summary for an hour; tapping a result opens one on demand */
  const nowT=Date.now(),hs=m=>m.sm&&m.sm.length;
  const auto=fa&&!T.length?VAL.res.filter(m=>(isFav(m.a)||isFav(m.b))&&hs(m)&&m.et&&nowT-m.et<36e5&&!TK.dis[m.id]).sort((a,b)=>b.et-a.et):[];
  if(T.length)TK.man=null;
  const man=TK.man?VAL.res.filter(m=>m.id===TK.man&&hs(m)):[];if(TK.man&&!man.length)TK.man=null;
  const F=man.length?man:auto;TK.exp=man.length||!auto.length?0:Math.min(...auto.map(m=>m.et+36e5));
  const TP=T.length?T.map(m=>({t:'k',d:m})):F.map(m=>({t:'k',d:m,pm:Math.min(TK.pm[m.id]||0,m.sm.length-1)})),on=TP.length>0;
  if(TK.busy)return;
  if(on!==TK.on){
    if(on){tkIn(!TK.seen);TK.on=true;TK.out=0;TK.seen=1;flvSet();if(typeof ilRefreshAll==='function')ilRefreshAll()}
    else{TK.busy=1;TK.out=1;if(typeof ilRefreshAll==='function')ilRefreshAll();tkOut(()=>{TK.on=false;TK.busy=0;RT.nw.s='';RT.nw.items=[];newsRender();valRender()});return}
  }
  TK.seen=1;
  if(on){setItems('vg',TP,true);vgMenuBtn();return}
  /* simplified (Dec 2026): live matches only while anything is live; otherwise the latest result and the next match */
  const P=[],LV=VAL.live;LV.forEach(m=>P.push({t:'l',d:m}));
  /* your favourite team already played today: their result rotates with the live matches (same pace) */
  const today=dk(Date.now()),FR=fa&&LV.length?VAL.res.filter(m=>(isFav(m.a)||isFav(m.b))&&dk(m.et||m.ts||0)===today&&!LV.some(l=>l.id===m.id)).sort((a,b)=>(b.et||b.ts)-(a.et||a.ts)):[];
  FR.forEach(m=>P.push({t:'f',d:m,fv:1}));
  if(!LV.length||VG.hold>Date.now()){const o=vgOthers();
    if(o.rs)P.push({t:'f',d:o.rs});if(o.nx)P.push({t:'n',d:o.nx});if(o.nxAll&&o.nx&&o.nxAll.id!==o.nx.id)P.push({t:'n',d:o.nxAll});
    if(o.fd.length)P.push({t:'y',d:o.fd});
  }
  if(!P.length)P.push({t:'e',h:VAL.err?'Valorant data unavailable':'No VCT matches scheduled',msg:VAL.err||'Probably between events. This updates automatically.'});
  /* every page gets a stable key (type + number) so the menu can jump to it */
  const cnt={};P.forEach(p=>{cnt[p.t]=(cnt[p.t]||0)+1;p.k=p.t+cnt[p.t]});VG.all=P;
  /* live focus: while matches are live the widget stays on them (about 45 s a page) and everything else waits in the menu */
  const LP=P.filter(p=>p.t==='l'||p.fv);VG.focus=LP.some(p=>p.t==='l')&&LS.g('vfocus','1')==='1';
  let items=P;
  if(VG.focus&&!(VG.hold>Date.now()))items=LP;
  setItems('vg',items,true);vgMenuBtn();
}
/* ---------- Valorant menu: Live, Upcoming, Results, Bracket ---------- */
const VG={all:[],focus:false,pick:null};
function vgMenuBtn(){const b=$('vgm');if(b)b.hidden=true;vgDots();return;if(!b)return;b.hidden=TK.on;b.classList.remove('back');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>Menu'}
/* ---------- Valorant menu sheet (Dec 2026, simplified): four rows that jump the card to Live, Upcoming, Latest result or Favourite team ---------- */
/* navigation: a stack of screens inside the card, like an iPad app. Back (button or swipe right) pops, × closes. */
const VD={v:null,a:null,tab:null,t:0},VN={stack:[],t:'',sub:'',chip:''};
function vdTouch(){clearTimeout(VD.t);VD.t=setTimeout(()=>{if(!$('vgs').hidden)navClose()},18e4)}   /* closes itself after 3 idle minutes */
function navSave(){const c=VN.stack[VN.stack.length-1],b=$('vgs').querySelector('.vdb');if(c){c.y=b?b.scrollTop:0;c.tab=VD.tab}}
function navSet(){const c=VN.stack[VN.stack.length-1]||{v:'home'};VD.v=c.v;VD.a=c.a;VD.tab=c.tab??null}
function navOpen(v,a){VN.stack=[{v:'home'}];if(v&&v!=='home')VN.stack.push({v,a});navSet();navRender($('vgs').hidden?'up':'r');vdTouch()}
function navPush(v,a){navSave();VN.stack.push({v,a});navSet();navRender('r');vdTouch()}
function navBack(){if(VN.stack.length<2){navClose();return}VN.stack.pop();navSet();navRender('l',VN.stack[VN.stack.length-1].y||0);vdTouch()}
function navClose(){const sh=$('vgs');VN.stack=[];VD.v=null;vsBg();sh.classList.remove('on');setTimeout(()=>{if(!sh.classList.contains('on')){sh.hidden=true;sh.innerHTML=''}},260)}
const vdOpen=(v,a)=>$('vgs').hidden?navOpen(v,a):navPush(v,a);
const NV_T={home:'Valorant'};
function navTitle(){return 'Valorant'}
const vdHead=(t,sub,chip,lg)=>{VN.t=t;VN.sub=sub||'';VN.chip=chip||'';VN.lg=lg||'';return ''};
function navRender(dir,y){const sh=$('vgs');if(!VD.v)return;let h='';VN.t='';VN.sub='';VN.chip='';VN.lg='';
  try{h=vnHome()}
  catch(e){logErr('Valorant screen',e);h='<div class="vdb"><p class="vde">This screen couldn’t load. It’ll try again on the next update.</p></div>'}
  const prev=VN.stack.length>1?navTitle(VN.stack[VN.stack.length-2]):'';
  const bar='<div class="vnb">'+(prev?'<button type="button" class="vnback" aria-label="Back to '+esc(prev)+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg><span>'+esc(prev)+'</span></button>':'<span></span>')+
    '<div class="vnt">'+(VN.lg?'<span class="vnlg">'+VN.lg+'</span>':'')+'<div><b>'+(VN.chip==='lv'?'<span class="ldot"></span>':'')+esc(VN.t||navTitle({v:VD.v,a:VD.a}))+'</b>'+(VN.sub?'<small>'+VN.sub+'</small>':'')+'</div></div>'+
    '<button type="button" class="vsx" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg></button></div>';
  const keep=dir==null?(sh.querySelector('.vdb')||{}).scrollTop||0:y||0;
  sh.innerHTML=bar+'<div class="vns'+(dir?' in-'+dir:'')+'">'+h+'</div>';
  const b=sh.querySelector('.vdb');if(b&&keep)b.scrollTop=keep;
  requestAnimationFrame(vsBg);
  if(sh.hidden){sh.hidden=false;void sh.offsetWidth}sh.classList.add('on')}
/* swipe right to go back */
(()=>{let x0=0,y0=0,ok=false;const sh=$('vgs');
  sh.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=t.clientY;ok=!e.target.closest('.vdt,.vdsw,.vxseg')},{passive:true});
  sh.addEventListener('touchend',e=>{if(!ok)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=Math.abs(t.clientY-y0);if(dx>70&&dy<45&&VN.stack.length>1)navBack()},{passive:true})})();

/* home: list rows grouped into sections, each with a preview line and a chevron */
const NI={
  sched:'<rect x="3.2" y="4.8" width="17.6" height="15.6" rx="3.2"/><path d="M3.2 9.6h17.6M8 2.8v4M16 2.8v4"/><circle cx="8.2" cy="13.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="12" cy="13.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="15.8" cy="13.6" r="1.05" fill="currentColor" stroke="none"/><circle cx="8.2" cy="17" r="1.05" fill="currentColor" stroke="none"/><circle cx="12" cy="17" r="1.05" fill="currentColor" stroke="none"/>',
  res:'<path d="M7.5 3.8h9v5.4a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 5.6H4.6v1.2a3.3 3.3 0 0 0 3.3 3.3M16.5 5.6h2.9v1.2a3.3 3.3 0 0 1-3.3 3.3M12 13.7v3.5M8.4 20.4h7.2M9.6 20.4l.8-3.2h3.2l.8 3.2"/>',
  br:'<path d="M3.5 5h4.5v4.6M3.5 14.4h4.5V9.6M8 9.6h4M3.5 19h4.5v-4.6M12 9.6v4.8M8 14.4h4M12 12h4.5M16.5 12v0M20.5 12h-4"/><circle cx="20" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
  ev:'<path d="M12 21s-6.6-5.6-6.6-11.1a6.6 6.6 0 0 1 13.2 0C18.6 15.4 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/>',
  st:'<path d="M8.6 20.2V9.4h6.8v10.8M2.8 20.2v-6.6h5.8M21.2 20.2v-4.4h-5.8M2 20.2h20"/><path d="M12 3.6l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.3z" fill="currentColor" stroke="none"/>',
  top:'<path d="M4 8.2l3.6 3 4.4-6.4 4.4 6.4 3.6-3-1.6 10H5.6z"/><path d="M6 20.4h12"/>'};
const navRow=(go,ic,col,t,sub,right)=>'<button type="button" class="vnr" data-go="'+esc(go)+'" style="--ic:'+col+'"><i class="vni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+NI[ic]+'</svg></i><span><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+(right?'<em>'+right+'</em>':'')+'<svg class="vnc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button>';
const mpv=(m,mid,sub)=>'<div class="vnmp" style="'+tw(m)+'">'+'<span class="l">'+nvLogo(m.a,m.ev)+'<b>'+esc(sn(m.a))+'</b></span><span class="c"><b>'+mid+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><span class="r"><b>'+esc(sn(m.b))+'</b>'+nvLogo(m.b,m.ev)+'</span></div>';
const navRowM=(go,ic,col,t,right,pv)=>'<button type="button" class="vnr vnrm" data-go="'+esc(go)+'" style="--ic:'+col+'"><span class="vnrt"><i class="vni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+NI[ic]+'</svg></i><b>'+t+'</b>'+(right?'<em>'+right+'</em>':'')+'<svg class="vnc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span>'+pv+'</button>';
NI.live='<circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><path d="M7.4 7.4a6.5 6.5 0 0 0 0 9.2M16.6 7.4a6.5 6.5 0 0 1 0 9.2M4.6 4.6a10.5 10.5 0 0 0 0 14.8M19.4 4.6a10.5 10.5 0 0 1 0 14.8"/>';
NI.star='<path d="M12 3.6l2.5 5.2 5.6.8-4.1 3.9 1 5.6L12 16.4l-5 2.7 1-5.6-4.1-3.9 5.6-.8z"/>';
function vnHome(){vdHead('Valorant','');const o=vgOthers(),lv=VAL.liveAll[0],nx=o.nx&&{d:o.nx},rs=o.rs&&{d:o.rs};
  const fm=o.fd[0],fx=fm&&fm.st,fmatch=fm&&(fx&&fx.k==='live'?VAL.liveAll.find(m=>m.a===fm.n||m.b===fm.n):fx&&fx.k==='next'?[...VAL.up,...VAL.fu].filter(m=>(m.a===fm.n||m.b===fm.n)&&m.ts>Date.now()).sort((a,b)=>a.ts-b.ts)[0]:VAL.res.find(m=>m.a===fm.n||m.b===fm.n));
  const none=t=>'<div class="vnmp none">'+t+'</div>',when=m=>esc(nzDay(m.ts))+' · in '+cdTxt(m.ts),fut=m=>m.ts>Date.now()&&!(fx&&fx.k==='live');
  return '<div class="vdb"><div class="vnl">'+
    navRowM('lv','live','#ff5a52','Live',lv?'Wide view':'',lv?mpv(lv,esc(lv.sa)+' – '+esc(lv.sb),esc(evNo(lv.ev))):none('Nothing live right now'))+
    navRowM('n','sched','#6aa6e6','Upcoming','',nx?mpv(nx.d,esc(nzTime(nx.d.ts)),when(nx.d)):none('Nothing scheduled'))+
    navRowM('f','res','#ffd9a6','Latest result','',rs?mpv(rs.d,esc(rs.d.sa)+' – '+esc(rs.d.sb),esc(evNo(rs.d.ev))):none('No recent results'))+
    navRowM('y','star','#ffa236','Favourite team',fm?esc(sn(fm.n)):'',fmatch?mpv(fmatch,fut(fmatch)?esc(nzTime(fmatch.ts)):esc(fmatch.sa)+' – '+esc(fmatch.sb),fx&&fx.k==='live'?'Live':fut(fmatch)?when(fmatch):esc(evNo(fmatch.ev))):none(favs().length?'No match coming up':'Pick a team in Settings'))+
    '</div></div>'}
/* a menu row: Live opens the wide view; the others put that page on the card and hold it there for two minutes */
function vgJump(t){navClose();
  if(t==='lv'){const m=VAL.liveAll[0];if(m){TK.lv=m.id;valRender()}return}
  if(t==='y'&&!favs().length){openSet('val');return}
  VG.hold=Date.now()+12e4;valRender();const R=RT.vg,i=R.items.findIndex(p=>p.t===t);if(i<0)return;R.i=i;R.chg=Date.now();paint('vg')}
/* results: every recent result by day; ones with full stats open them */
/* a result: the post-match view first (map rail + both rosters), with More stats for the detailed screen */
/* shrink the result page until it fits under the nav bar */
/* the card's live background (team colours + grain) shows through on a result page */
function vsBg(){const e=$('vg');if(e.classList.contains('vclear')){e.classList.remove('vclear');vgGlow(RT.vg.items[RT.vg.i]||{})}}
const RGC={am:'#ff6a2f',em:'#d4f53c',pa:'#2fd6d6',cn:'#ff4d7a',ma:'#b48cff',ch:'#ffd24a'};
/* bracket: the same bracket pages as the card, full size here, with tabs when there's a Swiss stage too */
const nzDay=ts=>{const d=F5.format(new Date(ts)),t=F5.format(new Date()),tm=F5.format(new Date(Date.now()+864e5));return d===t?'Today':d===tm?'Tomorrow':new Date(ts).toLocaleDateString('en-NZ',{weekday:'long',day:'numeric',month:'short',timeZone:TZ})};
const nzTime=ts=>new Date(ts).toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:TZ}).replace(/\s/g,'').toLowerCase();
const tdot=n=>'<i class="tdt" style="background:'+tcol(n)+'"></i>';
const tname=n=>'<span class="tnm" data-team="'+esc(n)+'">'+esc(sn(n))+(isFav(n)?' <em class="fv">'+FSTAR+'</em>':'')+'</span>';

/* 1. full match stats: per map scoreboard, halves, round timeline, veto */
function vdFind(id){return [...VAL.liveAll,...VAL.res].find(m=>m.id===id)}
/* 2. team page */
/* 3. event page */
/* 4. this week: live + every match in the next 7 days, by NZ day, favourites highlighted */
/* 5. season standings (VCT circuit points) */
/* 6. top players: best rating across finished maps (last 24 h, or the latest results if it's been quiet) */
/* card switches (Settings › Valorant, owner 15 Dec 2026); every one is on until switched off */
const VO=k=>LS.g(k,'1')!=='0';
/* a team's best map: the last 90 days when it has played 3+ maps then, else its all-time record (10+ maps) */
function nvBest(n){const t=VAL.teams&&VAL.teams[n],L=t&&Array.isArray(t.mp)?t.mp.filter(x=>x&&typeof x.n==='string'):[];if(!L.length)return null;
  const r=L.filter(x=>(x.w9||0)+(x.l9||0)>=3).sort((a,b)=>(b.w9/(b.w9+b.l9))-(a.w9/(a.w9+a.l9))||(b.w9+b.l9)-(a.w9+a.l9))[0];if(r)return{n:r.n,s:r.w9+'–'+r.l9,lt:1};
  const a=L.filter(x=>(x.w||0)+(x.l||0)>=10).sort((x,y)=>(y.w/(y.w+y.l))-(x.w/(x.w+x.l)))[0];return a?{n:a.n,s:Math.round(100*a.w/(a.w+a.l))+'%',lt:0}:null}
const AR=x=>Array.isArray(x)?x:[],OB=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},MT=m=>{if(!(!!m&&typeof m==='object'&&typeof m.a==='string'&&typeof m.b==='string'&&!!m.a&&!!m.b))return false;MC(m);return true};
/* every match is cleaned once as it arrives (15 Dec 2026, vfuzz.py): a null map or player row used to throw inside the card's
   draw and leave an error drawn over the last page. Strings stay strings, numbers numbers, lists lists of objects */
const NUM=x=>x===null||x===undefined||x===''?null:isFinite(+x)?+x:null,STR=x=>typeof x==='string'?x:x==null?'':String(x),OBJ=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function MC(m){['ev','ph','sa','sb','url','bo'].forEach(k=>{if(m[k]!=null&&typeof m[k]!=='string')m[k]=STR(m[k])});if(m.sa==null)m.sa='';if(m.sb==null)m.sb='';
  m.ts=NUM(m.ts);if(m.et!=null)m.et=NUM(m.et);if(m.bo!=null&&!/^\d+$/.test(m.bo))delete m.bo;
  if(m.mp!=null)m.mp=AR(m.mp).filter(OBJ).map(x=>({...x,n:STR(x.n),a:NUM(x.a),b:NUM(x.b)}));
  if(m.sm!=null)m.sm=AR(m.sm).filter(OBJ).map(x=>({...x,n:STR(x.n),a:NUM(x.a),b:NUM(x.b),pa:AR(x.pa).filter(y=>OBJ(y)&&typeof y.n==='string'&&y.n),pb:AR(x.pb).filter(y=>OBJ(y)&&typeof y.n==='string'&&y.n)}));
  if(m.rd!=null)m.rd=AR(m.rd).filter(Array.isArray);if(m.vt!=null)m.vt=AR(m.vt).filter(x=>Array.isArray(x)&&x.length>=3).map(x=>x.map(STR));
  if(m.pl!=null){const pl=OBJ(m.pl)?m.pl:{},P=x=>AR(x).filter(y=>OBJ(y)&&typeof y.n==='string'&&y.n);m.pl={...pl,a:P(pl.a),b:P(pl.b)}}}
async function valData(){
  try{
    /* ask GitHub 'has it changed?' (a tiny reply when it hasn't) and skip all the work if it hasn't */
    const r=await fetch(DATA+'valorant.json?t='+Math.floor(Date.now()/3e4),{cache:'no-cache'});
    if(r.status===404)throw new Error('data/valorant.json not found yet. In your GitHub repo open Actions, choose “Update Valorant data” and press Run workflow once.');
    if(!r.ok)throw new Error('HTTP '+r.status);
    const txt=await r.text(),tag=r.headers.get('etag')||txt.slice(0,48);   /* the file starts with its own "updated" time, so this works even where the ETag can't be read */
    if(tag&&tag===VAL.etag){const ageM=VAL.upd?Math.round((Date.now()-VAL.upd)/6e4):0;VAL.age=ageM;if(VAL.upd&&ageM>(VAL.liveAll.length?10:45))srcBad('valorant','data is '+ageM+' min old, the GitHub Action is running late');else srcOk('valorant');D['valorant check']='unchanged at '+hmt(Date.now()/1000);valNotify();return}
    const j=OB(JSON.parse(txt));if(j.lc&&typeof j.lc==='object')for(const k in j.lc)if(j.lc[k]&&j.lc[k].f)j.lc[k].f=dataUrl(j.lc[k].f);VAL.etag=tag;tmRender();const fv=m=>isFav(m.a)||isFav(m.b)?0:1,fs=a=>a.slice().sort((x,y)=>fv(x)-fv(y));const ALL=LS.g('vfilt','vct')==='all',byT=(a,d)=>a.slice().sort((x,y)=>d*((x.ts||0)-(y.ts||0)));
    VAL.liveAll=fs(AR(j.live).concat(ALL?AR(j.xl):[]).filter(MT));valFilter();goldCheck();VAL.br=j.br&&Array.isArray(j.br.r)?j.br:null;VAL.up=fs((ALL?byT(AR(j.upcoming).concat(AR(j.xu)),1):AR(j.upcoming)).filter(MT).filter(m=>m.ts>Date.now()-36e5));VAL.res=fs((ALL?byT(AR(j.results).concat(AR(j.xr)),-1).slice(0,12):AR(j.results)).filter(MT));VAL.fu=AR(j.fu).filter(MT);VAL.teams=OB(j.teams);VAL.evi=OB(j.evi);VAL.st=j.st&&Array.isArray(j.st.rg)?j.st:null;VAL.fr=AR(j.fr).filter(MT);VAL.logos=OB(j.logos);VAL.lc=OB(j.lc);VAL.colors=OB(j.colors);VAL.agents=OB(j.agents);VAL.evl=OB(j.evlogos);VAL.vct=typeof j.vct==='string'?j.vct:'';{const RST=/roster|joins?\b|signs?\b|signed|parts? ways|bench|transfer|leaves?\b|departs?|re-?sign|free agent|stand-?in|retire/i;
    const vn=AR(j.news).filter(x=>x&&x.t&&(!x.ts||Date.now()-x.ts<10*864e5)).map(x=>({t:x.t,b:x.d||'',l:x.url,src:RST.test(x.t)?'Valorant · Roster move':'Valorant · VLR.gg',ago:x.ts?ago(x.ts):'',cta:'Read on VLR.gg ↗',rs:RST.test(x.t)?1:0}));
    vn.sort((a,b)=>b.rs-a.rs);const pt=j.patch&&typeof j.patch.p==='string'&&j.patch.ts&&Date.now()-j.patch.ts<10*864e5?[{t:'Patch '+j.patch.p+' is live',b:'A new Valorant patch is out. Agent, map and balance changes are in Riot’s patch notes.',l:j.patch.url,src:'Valorant · Patch notes',ago:ago(j.patch.ts),cta:'Read the patch notes ↗'}]:[];
    NW.val=pt.concat(vn).slice(0,5);D['valorant news']=NW.val.length+' stories'+(pt.length?' (patch '+j.patch.p+')':'')}newsRender();VAL.err='';VAL.upd=Date.parse(j.updated)||0;const ageM=VAL.upd?Math.round((Date.now()-VAL.upd)/6e4):0;VAL.age=ageM;if(VAL.upd&&ageM>(VAL.liveAll.length?10:45))srcBad('valorant','data is '+ageM+' min old, the GitHub Action is running late');else srcOk('valorant');D['valorant data']=(j.updated||'')+' · '+VAL.live.length+' live, '+VAL.up.length+' upcoming, '+VAL.res.length+' results';
  }catch(e){srcBad('valorant',e.message);if(!VAL.live.length&&!VAL.up.length)VAL.err=e.message;D['valorant error']=e.message}
  valRender();if(VD.v&&!$('vgs').hidden)navRender(null);
  valNotify();
}
function valNotify(){
  const nw=Date.now();
  (favs().length?VAL.live.filter(m=>isFav(m.a)||isFav(m.b)):VAL.live.slice(0,1)).forEach(m=>notify('vl-'+m.id,{ic:'🎮',g:GR.game,t:m.a+' vs '+m.b+' is live',b:m.sa+' – '+m.sb+' · '+m.ev},{cool:48*HR}));
  (favs().length?VAL.up.filter(m=>isFav(m.a)||isFav(m.b)):VAL.up.slice(0,1)).forEach(m=>{const mins=Math.round((m.ts-nw)/6e4);if(mins>0&&mins<=16)notify('vs-'+m.id,{ic:'🎮',g:GR.game,t:m.a+' vs '+m.b,b:'Starts in '+mins+' min · '+m.ev},{cool:48*HR})});
  /* your teams: a result banner when their match finishes (only for matches that ended in the last 3 hours) */
  if(favs().length)VAL.res.filter(m=>(isFav(m.a)||isFav(m.b))&&m.et&&nw-m.et<3*HR).forEach(m=>{const A=+m.sa,B=+m.sb;if(isNaN(A)||isNaN(B)||A===B)return;const w=A>B?m.a:m.b,l=A>B?m.b:m.a,me=isFav(w);
    notify('vr-'+m.id,{ic:me?'🏆':'🎮',g:me?['#ffd54a','#e0a100']:GR.game,t:(me?w+' won ':l+' lost ')+Math.max(A,B)+'–'+Math.min(A,B),b:(me?'Beat '+sn(l):'To '+sn(w))+' · '+m.ev},{pri:1,cool:72*HR})});
}


/* swipe the Valorant card sideways for the next or previous page (owner picked B, 15 Dec 2026). The tap still opens the wide view
   on a live match or a result with maps, and goes to the next page anywhere else */
(()=>{let g=null;const v=$('vg');if(!v)return;
  v.addEventListener('pointerdown',e=>{g={x:e.clientX,y:e.clientY}},{passive:true});
  v.addEventListener('pointerup',e=>{if(!g)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;g=null;const r=RT.vg;
    if(Math.abs(dx)>60&&Math.abs(dy)<50&&r&&r.items.length>1&&!TK.on){VG.sw=Date.now();step('vg',dx<0?1:-1);
      const k=ev=>{ev.stopPropagation();ev.preventDefault()};addEventListener('click',k,{capture:true,once:true});setTimeout(()=>removeEventListener('click',k,{capture:true}),400)}},{passive:true});
  v.addEventListener('pointercancel',()=>{g=null},{passive:true})})();
/* the last hour ticks in seconds: one small text update a second, only while such a countdown is on screen */
function vgSec(){const e=document.querySelector('#vgb .fi:not(.out) .nvcd');if(!e)return;const t=+e.dataset.ts;if(!(t-Date.now()<36e5+6e4))return;const h=nvCdHtml(t);if(e.innerHTML!==h)e.innerHTML=h}
every(1000,vgSec);
