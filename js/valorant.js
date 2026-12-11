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
const badge=(n,logo,c,ev,big)=>{const own=noLogo(logo)?'':logo,ex=VAL.evl[ev],src=own||(noLogo(ex)?(noLogo(VAL.vct)?'':VAL.vct):ex),k='tb'+(c?' '+c:'')+(big?' big':'');return src?'<img class="'+k+(own?'':' ev')+'" src="'+esc(src)+'" alt="" loading="lazy" decoding="async">':'<i class="'+k+' vc"><b>VCT</b></i>'};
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
  const bad=()=>[...g.querySelectorAll('.vl,.lv1,.bcs,.bkw,.swg')].some(e=>{const k=e.children;if(!k.length)return false;const f=k[0],l=k[k.length-1];return l.offsetTop+l.offsetHeight-f.offsetTop>e.clientHeight-parseFloat(getComputedStyle(e).paddingBottom)-1})||g.scrollHeight>g.clientHeight+1||g.scrollWidth>g.clientWidth+1;
  for(let i=0;i<10&&bad();i++){v-=.04;g.style.setProperty('--vf',v.toFixed(2))}}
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
/* ---- tournament pages: swiss stage + vlr-style bracket, for the region seen most in the last 5 results ---- */
const brKind=n=>/swiss/i.test(n)?'s':/grand/i.test(n)?'g':/lower/i.test(n)?'l':/upper/i.test(n)?'u':/consol|third|3rd/i.test(n)?'c':'m';
const brShort=n=>String(n).replace(/^(upper|lower)\s+/i,'').replace(/swiss stage:?\s*/i,'').replace(/quarterfinals?/i,'Quarters').replace(/semifinals?/i,'Semis').replace(/round of (\d+)/i,'Ro$1').replace(/^round\s+/i,'R').replace(/\bfinals?$/i,'Final');
const brTgt=(cols,k,i)=>{const m=cols[k].m[i],nx=cols[k+1].m,w=m[4]==='d'?(m[2]>m[3]?m[0]:m[1]):null;if(w){const f=nx.findIndex(x=>x[0]===w||x[1]===w);if(f>=0)return f}
  const n=cols[k].m.length,q=nx.length;return Math.min(Math.floor(i*q/n),q-1)};
const brWin=(cols,n=4)=>{let f=cols.findIndex(c=>c.m.some(x=>x[4]!=='d'));f=f<0?cols.length-1:f;let st=Math.max(0,f-1);
  st=Math.min(st,Math.max(0,cols.length-n));                      /* near the end, reach back so it still fills n columns */
  while(st<cols.length-1&&(cols.length-st>n||Math.max(...cols.slice(st,st+n).map(c=>c.m.length))>4))st++;return cols.slice(st,st+n)};
function brPages(b){
  const R=AR(b.r).filter(r=>r&&Array.isArray(r.m)).map(r=>({n:String(r.r||''),k:brKind(String(r.r||'')),m:r.m.filter(x=>Array.isArray(x)&&x.length>=5)})).filter(r=>r.m.length),P=[],started=c=>c.some(r=>r.m.some(x=>x[4]!=='u'));
  const sw=R.filter(r=>r.k==='s'),up=R.filter(r=>r.k==='u'||r.k==='m'),lo=R.filter(r=>r.k==='l'),gf=R.filter(r=>r.k==='g');
  if(sw.length){const rec={},g=n=>rec[n]||(rec[n]={n,w:0,l:0,lv:0});
    sw.forEach(r=>r.m.forEach(x=>{if(/^tbd$/i.test(x[0])||/^tbd$/i.test(x[1]))return;const a=g(x[0]),c=g(x[1]);if(x[4]==='d'){if(x[2]>x[3]){a.w++;c.l++}else if(x[3]>x[2]){c.w++;a.l++}}else if(x[4]==='l'){a.lv=1;c.lv=1}}));
    if(started(sw))P.push({t:'bs',d:{ev:b.ev,tm:Object.values(rec)}})}
  const sh=cols=>cols.map(x=>({n:brShort(x.n),m:x.m}));
  if(up.length&&lo.length){
    /* double elimination: one page, upper on top and lower underneath, each showing the 2-3 columns around where play is */
    const U=brWin([...up,...gf],3),L=brWin(lo,3);
    if((U.length||L.length)&&started([...up,...lo,...gf]))P.push({t:'bb',d:{ev:b.ev,up:sh(U),lo:sh(L)}});
  }else{
    const c=up.length?up:lo,cols=brWin([...c,...gf]);if(cols.length&&started([...c,...gf]))P.push({t:up.length?'bk':'bl',d:{ev:b.ev,cols:sh(cols)}});
  }
  return P}
const bkHead=(lbl,b)=>vhead('',lbl,evNo(b.ev),regP(b.ev));
const bkTeam=(n,sc,w,lo,u)=>{const tbd=/^tbd$/i.test(n);return '<div class="bkt'+(w?' w':'')+(lo?' lo':'')+(tbd?' tbd':'')+'" style="--tc:'+(tbd?'#555':tcol(n))+'"><span>'+esc(sn(n))+'</span><b>'+(u?'':sc)+'</b></div>'};
const bkHtml=(d,lbl)=>'<div class="vgp">'+bkHead(lbl,d)+bkGrid(d.cols)+'</div>';
const bbHtml=d=>{const ru=Math.max(1,...d.up.map(c=>c.m.length)),rl=Math.max(1,...d.lo.map(c=>c.m.length));
  return '<div class="vgp">'+bkHead('Bracket',d)+'<div class="bbw" style="grid-template-rows:'+(d.up.length?ru+.6:0)+'fr '+(d.lo.length?rl+.6:0)+'fr">'+
    (d.up.length?'<div class="bbs"><h6>Upper</h6>'+bkGrid(d.up)+'</div>':'<div></div>')+(d.lo.length?'<div class="bbs lo"><h6>Lower</h6>'+bkGrid(d.lo)+'</div>':'<div></div>')+'</div></div>'};
const bkGrid=C=>{return '<div class="bkw" style="--c:'+C.length+'"><svg class="bkl"></svg>'+C.map((c,k)=>'<div class="bkcol"><h5>'+esc(c.n)+'</h5><div class="bkb">'+c.m.map((x,i)=>{const u=x[4]==='u',dn=x[4]==='d',A=x[2],B=x[3];return '<div class="bkm'+(x[4]==='l'?' lv':'')+'" data-c="'+k+'" data-i="'+i+'"'+(k<C.length-1?' data-to="'+brTgt(C,k,i)+'"':'')+'>'+bkTeam(x[0],A,dn&&A>B,dn&&B>A,u)+bkTeam(x[1],B,dn&&B>A,dn&&A>B,u)+'</div>'}).join('')+'</div></div>').join('')+'</div>'};
const swHtml=d=>{const T=3,st=t=>t.w>=T?0:t.l>=T?2:1,B={};d.tm.forEach(t=>{(B[t.w+'-'+t.l]=B[t.w+'-'+t.l]||[]).push(t)});
  const ks=Object.keys(B).sort((x,y)=>{const a=B[x][0],b=B[y][0];return st(a)-st(b)||(st(a)===2?b.l-a.l||b.w-a.w:b.w-a.w||a.l-b.l)});
  return '<div class="vgp">'+bkHead('Swiss stage',d)+'<div class="swg" style="grid-template-columns:'+ks.map(k=>Math.max(1,Math.ceil(B[k].length/6))+'fr').join(' ')+'">'+ks.map(k=>{const t=B[k],z=st(t[0]);return '<div class="swc '+(z===0?'q':z===2?'e':'')+'"><h5>'+t[0].w+' – '+t[0].l+'<small>'+(z===0?'Qualified':z===2?'Out':'')+'</small></h5><div class="swl" style="--k:'+Math.max(1,Math.ceil(t.length/6))+'">'+t.sort((x,y)=>x.n.localeCompare(y.n)).map(x=>'<div class="swt" style="--tc:'+tcol(x.n)+'"><span>'+esc(sn(x.n))+'</span>'+(x.lv?'<i class="ldot"></i>':'')+'</div>').join('')+'</div></div>'}).join('')+'</div></div>'};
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
const nvRk=n=>{const k=VAL.teams[n]&&VAL.teams[n].rk;return k&&k.n?'#'+k.n+(k.rg?' '+String(k.rg).replace(/^Asia-Pacific$/,'Pacific'):''):''};
const nvTeam=(n,ev,dim,named,x)=>'<div class="nvtm'+(dim?' dim':'')+'" data-team="'+esc(n)+'">'+nvLogo(n,ev)+(named===false?'':'<small>'+esc(sn(n))+(isFav(n)?' <em class="fv">'+FSTAR+'</em>':'')+'</small><span class="nvsub">'+esc(nvRk(n))+'</span>')+(x||'')+'</div>';
/* two teams with near-identical colours would blur together, so the second side is nudged round the colour wheel */
const hexHsl=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(c||'').trim());if(!m){const h=/hsl\(\s*([\d.]+)/.exec(c);return h?[+h[1],60,50]:null}const n=parseInt(m[1],16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;
  if(!d)return[0,0,l*100];const s2=d/(1-Math.abs(2*l-1));let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return[(h*60+360)%360,s2*100,l*100]};
function nvPair(m){const a=tcol(m.a),b=tcol(m.b),A=hexHsl(a),B=hexHsl(b);if(!A||!B)return[a,b];
  const dh=Math.min(Math.abs(A[0]-B[0]),360-Math.abs(A[0]-B[0])),grey=A[1]<18||B[1]<18;
  if(dh>=45&&!(grey&&Math.abs(A[2]-B[2])<25))return[a,b];
  return[a,'hsl('+Math.round((A[0]+180)%360)+' '+Math.max(55,Math.round(B[1]))+'% '+Math.min(58,Math.max(46,Math.round(B[2])))+'%)']}
const nvCol=m=>{const c=nvPair(m);return '--A:'+c[0]+';--B:'+c[1]};
const nvBox=(m,mid,o)=>{o=o||{};return '<div class="nvsb'+(o.cls?' '+o.cls:'')+'"'+(o.attr||'')+'>'+nvTab(m,o.st)+nvTeam(m.a,m.ev,o.dimA,o.named,o.xA)+'<div class="nvmid">'+mid+'</div>'+nvTeam(m.b,m.ev,o.dimB,o.named,o.xB)+'</div>'};
const nvScore=(a,b,sub,f)=>'<div class="nvn num"><span'+(f&&f.ma?' class="fl" style="--c:var(--A)"':'')+'>'+esc(a)+'</span>'+'<img class="nvsep" src="icons/vct-mark.png" alt="" decoding="async">'+'<span'+(f&&f.mb?' class="fl" style="--c:var(--B)"':'')+'>'+esc(b)+'</span></div>'+(sub?'<div class="nvph">'+esc(sub)+'</div>':'');
const nvStage0=m=>String(m.ph||'').replace(/^Main Event[–-]\s*/i,'').replace(/^Playoffs[–-]\s*/i,'')||evNo(m.ev);
const nvStage=m=>{const a=nvStage0(m),r=nvRegName(m);return r?a+' · '+r:a};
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
function nvRounds(m,rd,name,mapNo,live,f){rd=rd||[];f=f||{};if(!rd.length)return '';const ca=rd.filter(x=>x[0]==='a').length,cb=rd.filter(x=>x[0]==='b').length,ot=ca>=12&&cb>=12&&ca+cb>24,hi=Math.max(ca,cb);
  const done=!live||(ot?Math.abs(ca-cb)>=2:hi>=13),on=ot?Math.max(2,hi-12+(done?0:1)):0;
  const side=(t,c)=>{const d=ot?Array.from({length:12},()=>'<i class="f"></i>').join('')+'<s></s>'+Array.from({length:on},(_,i)=>'<i class="o'+(i<c-12?' f':'')+'"></i>').join(''):Array.from({length:13},(_,i)=>'<i'+(i<c?' class="f"':'')+'></i>').join('');
    return '<span class="nvsd '+t+(f['r'+t]?' fl':'')+'" style="--c:var(--'+t.toUpperCase()+')">'+d+'</span>'};
  const mid=live&&!done?'Round '+(ca+cb+1):'Final';
  return '<div class="nvrd'+(ot?' ot':'')+'"><div class="nvrh"><span>'+esc(name||'')+(mapNo?'<em> · Map '+mapNo+'</em>':'')+'</span><b>'+mid+'</b><span>'+(ot?'<i class="otb">Overtime</i>Win by 2':'First to 13')+'</span></div>'+
    '<div class="nvrace"><b class="num" style="color:var(--A)">'+ca+'</b><div class="nvtrk">'+side('a',ca)+'<u></u>'+side('b',cb)+'</div><b class="num" style="color:var(--B)">'+cb+'</b></div></div>'}
/* what changed since the last draw of this match: a side that just won a round or a map glows once */
const NVL={};function nvFlash(m){const rd=m.rd||[],k=[rd.filter(x=>x[0]==='a').length,rd.filter(x=>x[0]==='b').length,+m.sa||0,+m.sb||0],o=NVL[m.id];NVL[m.id]=k;
  if(!o)return{};return{ra:k[0]>o[0],rb:k[1]>o[1],ma:k[2]>o[2],mb:k[3]>o[3]}}
/* 1. live, compact */
function nvLive(m){const mp=m.mp||[],li=mp.findIndex(x=>x.st==='l'||x.lv),cur=mp[li];
  /* before the first round is in, the score box takes the room the round lanes will use */
  const fl=nvFlash(m),rr=nvRounds(m,m.rd,cur&&cur.n,li>=0?li+1:0,true,fl),rounds=rr;   /* the veto is in the wide view */
  return '<div class="vgp nvc'+(rr?'':' nvroom')+'" data-lid="'+esc(m.id)+'" style="'+nvCol(m)+'">'+nvMaps(m)+nvBox(m,nvScore(m.sa,m.sb,nvStage(m),fl),{st:rr?nvLiveSt1(m):nvLiveSt(m)})+rounds+'</div>'}
/* 2. next match: fight-card */
/* countdown as a scoreboard clock: sharp numbers, unit labels underneath */
const nvCdHtml=ts=>{const mn=Math.max(0,Math.round((ts-Date.now())/6e4)),d=Math.floor(mn/1440),h=Math.floor(mn%1440/60),m=mn%60;
  const u=(v,l)=>'<span class="cu"><b>'+v+'</b><small>'+l+'</small></span>',c='<i class="cc">:</i>';
  return mn<=0?'<span class="cs">Starting</span>':d?u(d,d===1?'Day':'Days')+c+u(String(h).padStart(2,'0'),'Hrs'):h?u(h,h===1?'Hr':'Hrs')+c+u(String(m).padStart(2,'0'),'Min'):u(m,'Min')};
const nvWhen=ts=>{const d=new Date(ts),t=d.toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:TZ}).replace(/\s/g,'').toLowerCase();return nzDay(ts)+' · '+t};
function nvForm(n){const t=VAL.teams[n];let L=t&&Array.isArray(t.rs)?t.rs.slice(0,5).map(x=>!!x.w):null;
  if(!L||!L.length)L=[...VAL.res,...VAL.fr].filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i&&(x.a===n||x.b===n)&&x.sa!==''&&!isNaN(+x.sa)).sort((x,y)=>(y.et||y.ts||0)-(x.et||x.ts||0)).slice(0,5).map(x=>(x.a===n?+x.sa>+x.sb:+x.sb>+x.sa));
  return L}
function nvNext(m){const fa=nvForm(m.a),fb=nvForm(m.b),h=m.h2h;
  const dots=(L,t)=>L.length?'<span class="nvdots" title="Last 5">'+L.map(w=>'<i class="'+(w?'w'+t:'')+'"></i>').join('')+'</span>':'';
  const tape=h&&(h.a+h.b)?'<div class="nvtape"><div class="nvtr"><b class="num'+(h.b>h.a?' trail':'')+'">'+h.a+'</b><em>Head to head</em><b class="num'+(h.a>h.b?' trail':'')+'">'+h.b+'</b></div></div>':'';
  return '<div class="vgp nvc nvnx'+(tape?'':' nvroom')+'" style="'+nvCol(m)+'">'+nvBox(m,'<div class="nvcd num" data-ts="'+m.ts+'">'+nvCdHtml(m.ts)+'</div><div class="nvph">'+esc(nvStage(m))+(m.bo?' · Bo'+esc(m.bo):'')+'</div>',{st:esc(nvWhen(m.ts)),xA:dots(fa,'A'),xB:dots(fb,'B')})+tape+'</div>'}
/* 6. your teams: each favourite's rank, last five results and the one thing that matters now (live score, next match or last result) */
function favData(UPS,RS){const F=favs();if(!F.length)return[];const names=new Set(Object.keys(VAL.teams||{}));[...VAL.liveAll,...UPS,...RS].forEach(m=>{names.add(m.a);names.add(m.b)});
  const out=[],seen=new Set();F.forEach(f=>{const n=[...names].filter(x=>x&&String(x).toLowerCase().includes(f)).sort((a,b)=>a.length-b.length)[0];if(n&&!seen.has(n)){seen.add(n);out.push(n)}});
  return out.slice(0,3).map(n=>{const T=(VAL.teams||{})[n]||{},side=m=>m.a===n?['a','b']:['b','a'];
    const lv=VAL.liveAll.find(m=>m.a===n||m.b===n),nx=UPS.filter(m=>m.a===n||m.b===n).sort((x,y)=>x.ts-y.ts)[0],ls=RS.find(m=>m.a===n||m.b===n);let st=null;
    if(lv){const [me,op]=side(lv);st={k:'live',x:lv['s'+me]||0,y:lv['s'+op]||0,o:lv[op]}}
    else if(nx){const [,op]=side(nx);st={k:'next',ts:nx.ts,o:nx[op]}}
    else if(ls){const [me,op]=side(ls),x=+ls['s'+me],y=+ls['s'+op];st={k:'last',w:x>y,x,y,o:ls[op],ts:ls.et||ls.ts}}
    return{n,rk:nvRk(n),f:AR(T.rs).slice(0,5).reverse().map(r=>r.w?1:0),st}})}
const nvFavSt=(s,big)=>!s?'<small>No matches soon</small>':s.k==='live'?'<span class="nvflv"><i class="dt"></i>Live</span><b class="num">'+s.x+' – '+s.y+'</b><small>vs '+esc(sn(s.o))+'</small>':
  s.k==='next'?'<b class="num">'+esc(favWhen(s.ts))+'</b><small>vs '+esc(sn(s.o))+'</small>':'<b class="num '+(s.w?'fw':'fl')+'">'+(s.w?'Won ':'Lost ')+s.x+'–'+s.y+'</b><small>vs '+esc(sn(s.o))+(s.ts?' · '+esc(nzDay(s.ts)):'')+'</small>';
const favWhen=ts=>{const d=nzDay(ts),t=new Date(ts).toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:TZ}).replace(/\s/g,'').toLowerCase().replace(/:00(?=[ap]m)/,'');return (d==='Today'||d==='Tomorrow'?d:new Date(ts).toLocaleDateString('en-NZ',{weekday:'short',timeZone:TZ}))+' '+t};
const nvFavDots=f=>f.length?'<span class="nvfd">'+f.map(w=>'<i class="'+(w?'w':'l')+'"></i>').join('')+'</span>':'';
/* the favourite mark: a soft, rounded star drawn to match the other icons (not the ★ character) */
const FSTAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6c.4 0 .8.2 1 .6l2.1 4.3 4.7.7c.9.1 1.2 1.2.6 1.8l-3.4 3.3.8 4.7c.2.9-.8 1.5-1.6 1.1L12 18l-4.2 2.2c-.8.4-1.8-.2-1.6-1.1l.8-4.7-3.4-3.3c-.6-.6-.3-1.7.6-1.8l4.7-.7L11 4.2c.2-.4.6-.6 1-.6z" fill="currentColor"/></svg>';
function nvFav(L){const one=L.length===1;
  if(one){const t=L[0],s=t.st,lab=!s?'':s.k==='live'?'Live now':s.k==='next'?'Next':'Last match';
    return '<div class="vgp nvc nvfav one" style="--fc:'+tcol(t.n)+'"><div class="nvtab nvst"><b class="fvs">'+FSTAR+'</b>Your team</div><div class="nvf1"><span class="nvlg" data-team="'+esc(t.n)+'">'+nvLogo(t.n)+'<i class="fvb">'+FSTAR+'</i></span><div class="nvf1t"><b>'+esc(sn(t.n))+'</b><small>'+esc(t.rk)+nvFavDots(t.f)+'</small>'+
      (s?'<div class="nvf1s"><em>'+lab+'</em><div>'+nvFavSt(s,1)+'</div></div>':'')+'</div></div></div>'}
  return '<div class="vgp nvc nvfav"><div class="nvtab nvst"><b class="fvs">'+FSTAR+'</b>Your teams</div><div class="nvfl">'+L.map(t=>'<div class="nvfr'+(t.st&&t.st.k==='live'?' lv':'')+'" data-team="'+esc(t.n)+'">'+nvLogo(t.n)+'<div class="nvfn"><b>'+esc(sn(t.n))+'</b><small>'+esc(t.rk)+nvFavDots(t.f)+'</small></div><div class="nvfs">'+nvFavSt(t.st)+'</div></div>').join('')+'</div></div>'}
/* 3. result: map pills, final score, MVP in their agent's colours */
function nvMvp(m){const P={};(m.sm||[]).forEach(s=>[['pa',m.a],['pb',m.b]].forEach(([k,t])=>(s[k]||[]).forEach(p=>{const q=P[p.n]||(P[p.n]={n:p.n,t,k:0,r:0,c:0,ag:{}});q.k+=p.k||0;if(p.r!=null){q.r+=p.r;q.c++}if(p.ag)q.ag[p.ag]=(q.ag[p.ag]||0)+1})));
  const L=Object.values(P).filter(p=>p.c).map(p=>({...p,r:p.r/p.c,ag:Object.entries(p.ag).sort((a,b)=>b[1]-a[1]).map(x=>x[0])[0]}));
  return L.sort((a,b)=>b.r-a.r||b.k-a.k)[0]||null}
const nvAgName=a=>{const x=String(a||'');return x?x.charAt(0).toUpperCase()+x.slice(1).replace(/kayo/i,'KAY/O'):''};
function nvMvpHtml(m){const p=nvMvp(m);if(!p)return '';const g=nvAg(p.ag);
  return '<div class="nvmvp1" style="--g1:'+g[0]+'">'+(p.ag?'<img src="'+esc(agUrl(p.ag))+'" alt="" loading="lazy" decoding="async">':'')+'<em>MVP</em><b>'+esc(p.n)+'</b><span>'+(p.ag?esc(nvAgName(p.ag))+' · ':'')+'<b class="num">'+p.r.toFixed(2)+'</b> · <b class="num">'+p.k+'</b> kills</span></div>'}
function nvResult(m){const A=+m.sa,B=+m.sb,maps=m.sm&&m.sm.length?m.sm.map(x=>({n:x.n,a:x.a,b:x.b,st:'d'})):(m.mp||[]).filter(x=>x.a!=null).map(x=>({...x,st:'d'}));
  const mv=nvMvpHtml(m);
  return '<div class="vgp nvc nvres'+(m.sm&&m.sm.length?' vtap':'')+'"'+(m.sm&&m.sm.length?' data-rid="'+esc(m.id)+'"':'')+' style="'+nvCol(m)+'">'+nvMaps(m,maps)+nvBox(m,nvScore(m.sa,m.sb,nvStage(m)),{dimA:B>A,dimB:A>B,st:'Final'})+mv+'</div>'}
/* 4. the wide live view: both teams' players either side of the score */
const nvPl=(p,c,r)=>{if(!p||!p.length)return '';const top=Math.max(...p.map(x=>x.k||0));
  return p.map(x=>'<div class="nvpr'+((x.k||0)===top?' top':'')+'"><span class="nvag">'+(x.ag?'<img src="'+esc(agUrl(x.ag))+'" alt="" loading="lazy" decoding="async">':'')+'</span><em>'+esc(x.n)+'</em><span class="k num">'+(x.k??'–')+'<s> / </s>'+(x.d??'–')+(x.a!=null?'<s> / </s>'+x.a:'')+'</span></div>').join('')};
const nvSide=(m,t,r,pl,x)=>'<div class="nvpp'+(r?' r':'')+'" style="--c:var(--'+(r?'B':'A')+')"><div class="nvpph">'+'<span class="nvtn" data-team="'+esc(t)+'">'+nvLogo(t,m.ev)+'<b>'+esc(sn(t))+(isFav(t)?' <em class="fv">'+FSTAR+'</em>':'')+'</b></span><span class="kd">K / D / A</span>'+(x||'')+'</div>'+(pl&&pl.length?nvPl(pl,0,r):'<div class="nvnote">Players appear once the map starts</div>')+'</div>';
function nvWide(m){const mp=m.mp||[],li=mp.findIndex(x=>x.st==='l'||x.lv),cur=mp[li],vt=m.vt||[];
  const vl=vt.length?'<div class="nvvt"><b>Veto</b> · '+vt.map(v=>v[0]==='d'?'Decider '+esc(v[2]):esc(abbr(v[1]))+(v[0]==='x'?' ban ':' pick ')+esc(v[2])).join(' · ')+'</div>':'';
  return '<div class="vgp tkp nvw" style="'+nvCol(m)+'">'+nvSide(m,m.a,0,m.pl&&m.pl.a)+'<div class="nvwm">'+nvBox(m,nvScore(m.sa,m.sb,nvStage(m)+(m.bo?' · Bo'+m.bo:'')),{named:false,st:nvLiveSt(m)})+nvMaps(m)+nvRounds(m,m.rd,cur&&cur.n,li>=0?li+1:0,true)+vl+'</div>'+nvSide(m,m.b,1,m.pl&&m.pl.b,TK.lv===m.id?closeBtn(m.id):'')+'</div>'}
/* 5. the wide summary after a favourite's match (and on tap): pick a map to see its players and rounds */
function nvWidePost(m,i){const s=m.sm[i],A=+m.sa,B=+m.sb,maps=m.sm.map(x=>({n:x.n,a:x.a,b:x.b,st:'d'}));
  return '<div class="vgp tkp nvw" style="'+nvCol(m)+'">'+nvSide(m,m.a,0,s.pa)+'<div class="nvwm">'+nvBox(m,nvScore(m.sa,m.sb,nvStage(m)),{named:false,dimA:B>A,dimB:A>B,st:'Final'})+nvMaps(m,maps,{hit:1,sel:i})+nvRounds(m,s.rd,s.n,i+1,false)+nvMvpHtml(m)+'</div>'+nvSide(m,m.b,1,s.pb,closeBtn(m.id))+'</div>'}
rotor('vg','vgb','vgd',p=>(vgGlow(p),p.t==='k'?(p.pm!=null?nvWidePost(p.d,p.pm):nvWide(p.d)):p.t==='l'?nvLive(p.d):p.t==='n'?nvNext(p.d):p.t==='f'?nvResult(p.d):p.t==='y'?nvFav(p.d):emptyHtml(p)),11000,{morph:vgMorph,dwell:p=>p&&p.t==='l'&&VG.focus?44000:p&&(p.t==='n'||p.t==='f')?15000:11000});
function vgGlow(p){requestAnimationFrame(vgPost);const e=$('vg'),nv=['l','n','f','k','y'].includes(p.t);if(p.t==='y'&&p.d&&p.d[0]){const c0=tcol(p.d[0].n);e.style.setProperty('--ca',c0);e.style.setProperty('--cb',p.d.length>1?tcol(p.d[1].n):c0)}e.classList.toggle('nvbg',nv);e.classList.toggle('nvtop',p.t==='l'||p.t==='f');e.classList.toggle('lvg',false&&nv);if(nv&&p.d&&p.d.a){const c=nvPair(p.d);e.style.setProperty('--ca',c[0]);e.style.setProperty('--cb',c[1])}}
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
function valRender(){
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
    if(on){tkIn(!TK.seen);TK.on=true;TK.out=0;TK.seen=1;if(typeof ilRefreshAll==='function')ilRefreshAll()}
    else{TK.busy=1;TK.out=1;if(typeof ilRefreshAll==='function')ilRefreshAll();tkOut(()=>{TK.on=false;TK.busy=0;RT.nw.s='';RT.nw.items=[];newsRender();valRender()});return}
  }
  TK.seen=1;
  if(on){setItems('vg',TP,true);vgMenuBtn();return}
  /* simplified (Dec 2026): live matches only while anything is live; otherwise the latest result and the next match */
  const P=[],LV=VAL.live;LV.forEach(m=>P.push({t:'l',d:m}));
  if(!LV.length){
    const gone=new Set([...VAL.liveAll,...VAL.res].map(m=>m.id)),UPS=[...VAL.up,...VAL.fu.filter(f=>!VAL.up.some(u=>u.id===f.id))].filter(m=>!gone.has(m.id)&&m.ts>Date.now()-36e5),fv=m=>isFav(m.a)||isFav(m.b);
    const nx=(fa&&UPS.filter(fv).sort((x,y)=>x.ts-y.ts)[0])||UPS.sort((x,y)=>x.ts-y.ts)[0];
    const RS=VAL.res.slice().sort((x,y)=>(y.et||y.ts||0)-(x.et||x.ts||0)),rs=(fa&&RS.find(fv))||RS[0];
    const nxAll=UPS.slice().sort((x,y)=>x.ts-y.ts)[0];
    if(rs)P.push({t:'f',d:rs});if(nx)P.push({t:'n',d:nx});if(nxAll&&nx&&nxAll.id!==nx.id)P.push({t:'n',d:nxAll});
    const fd=favData(UPS,RS);if(fd.length)P.push({t:'y',d:fd});
  }
  if(!P.length)P.push({t:'e',h:VAL.err?'Valorant data unavailable':'No VCT matches scheduled',msg:VAL.err||'Probably between events. This updates automatically.'});
  /* every page gets a stable key (type + number) so the menu can jump to it */
  const cnt={};P.forEach(p=>{cnt[p.t]=(cnt[p.t]||0)+1;p.k=p.t+cnt[p.t]});VG.all=P;
  /* live focus: while matches are live the widget stays on them (about 45 s a page) and everything else waits in the menu */
  const LP=P.filter(p=>p.t==='l');VG.focus=LP.length>0&&LS.g('vfocus','1')==='1';
  let items=P;
  if(VG.focus)items=LP;
  setItems('vg',items,true);vgMenuBtn();
}
/* ---------- Valorant menu: Live, Upcoming, Results, Bracket ---------- */
const VG={all:[],focus:false,pick:null};
function vgMenuBtn(){const b=$('vgm');if(!b)return;b.hidden=TK.on;b.classList.remove('back');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>Menu'}
/* ---------- Valorant screens: match stats, team, event, this week, standings, top players ---------- */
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
const NV_T={home:'Valorant',match:'Match',post:'Result',team:'Team',ev:'Event',week:'Schedule',res:'Results',br:'Bracket',st:'Standings',top:'Top players'};
function navTitle(e){return e.v==='team'?sn(e.a):e.v==='match'||e.v==='post'?(()=>{const m=vdFind(e.a);return m?sn(m.a)+' v '+sn(m.b):'Match'})():NV_T[e.v]||'Valorant'}
const vdHead=(t,sub,chip,lg)=>{VN.t=t;VN.sub=sub||'';VN.chip=chip||'';VN.lg=lg||'';return ''};
function navRender(dir,y){const sh=$('vgs');if(!VD.v)return;let h='';VN.t='';VN.sub='';VN.chip='';VN.lg='';
  try{h=VD.v==='home'?vnHome():VD.v==='post'?vnPost():VD.v==='match'?vdMatch():VD.v==='team'?vdTeam(VD.a):VD.v==='ev'?vdEvent(VD.a):VD.v==='week'?vdWeek():VD.v==='res'?vnRes():VD.v==='br'?vnBr():VD.v==='st'?vdStand():vdTopHtml()}
  catch(e){logErr('Valorant screen',e);h='<div class="vdb"><p class="vde">This screen couldn’t load. It’ll try again on the next update.</p></div>'}
  const prev=VN.stack.length>1?navTitle(VN.stack[VN.stack.length-2]):'';
  const bar='<div class="vnb">'+(prev?'<button type="button" class="vnback" aria-label="Back to '+esc(prev)+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg><span>'+esc(prev)+'</span></button>':'<span></span>')+
    '<div class="vnt">'+(VN.lg?'<span class="vnlg">'+VN.lg+'</span>':'')+'<div><b>'+(VN.chip==='lv'?'<span class="ldot"></span>':'')+esc(VN.t||navTitle({v:VD.v,a:VD.a}))+'</b>'+(VN.sub?'<small>'+VN.sub+'</small>':'')+'</div></div>'+
    '<button type="button" class="vsx" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg></button></div>';
  const keep=dir==null?(sh.querySelector('.vdb')||{}).scrollTop||0:y||0;
  sh.innerHTML=bar+'<div class="vns'+(dir?' in-'+dir:'')+'">'+h+'</div>';
  const b=sh.querySelector('.vdb');if(b&&keep)b.scrollTop=keep;
  if(VD.v==='br')requestAnimationFrame(vgBk);if(VD.v==='post')requestAnimationFrame(vsFit);requestAnimationFrame(vsBg);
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
const mpv=(m,mid,sub)=>'<div class="vnmp" style="'+tw(m)+'">'+'<span class="l">'+badge(m.a,VAL.logos[m.a],'','')+'<b>'+esc(sn(m.a))+'</b></span><span class="c"><b>'+mid+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span><span class="r"><b>'+esc(sn(m.b))+'</b>'+badge(m.b,VAL.logos[m.b],'','')+'</span></div>';
const navRowM=(go,ic,col,t,right,pv)=>'<button type="button" class="vnr vnrm" data-go="'+esc(go)+'" style="--ic:'+col+'"><span class="vnrt"><i class="vni"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+NI[ic]+'</svg></i><b>'+t+'</b>'+(right?'<em>'+right+'</em>':'')+'<svg class="vnc" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span>'+pv+'</button>';
function vnHome(){vdHead('Valorant','Matches, tournaments and players');let h='<div class="vdb">';
  const nx=VAL.fu.filter(m=>m.ts>Date.now()).sort((a,b)=>a.ts-b.ts)[0],wk=VAL.fu.filter(m=>m.ts>Date.now()&&m.ts-Date.now()<7*864e5).length,lr=[...VAL.res][0];
  h+='<div class="vng">Matches</div><div class="vnl">'+
    navRowM('week','sched','#64d2ff','Schedule',wk?wk+' this week':'',nx?mpv(nx,esc(nzTime(nx.ts)),esc(nzDay(nx.ts))+' · in '+cdTxt(nx.ts)):'<div class="vnmp none">Nothing scheduled</div>')+
    navRowM('res','res','#ffd60a','Results','',lr?mpv(lr,esc(lr.sa)+' – '+esc(lr.sb),esc(evNo(lr.ev))):'<div class="vnmp none">No recent results</div>')+'</div>';
  const ev=vdEvName(),evl=ev&&(VAL.evl[ev]||VAL.vct);
  h+='<div class="vng">Tournament</div><div class="vnl">'+(VAL.br?navRow('br','br','#bf8cff','Bracket',esc(evNo(VAL.br.ev)),''):'')+
    (ev?navRow('ev|'+ev,'ev','#ff9f6b','Event',esc(evNo(ev)),evl&&!noLogo(evl)?'<img class="vnev" src="'+esc(evl)+'" alt="" loading="lazy">':''):'')+
    navRow('st','st','#7fe3a0','Standings',VAL.st?'VCT '+VAL.st.y+' circuit points'+(VAL.st.rg[0]&&VAL.st.rg[0].t[0]?' · '+esc(VAL.st.rg[0].n)+' led by '+esc(sn(VAL.st.rg[0].t[0][0])):''):'Not published yet','')+'</div>';
  const tp=vdTop(),ld=tp.L[0];
  h+='<div class="vng">Players</div><div class="vnl">'+navRow('top','top','#ff8a94','Top players',ld?esc(ld.n)+' ('+esc(sn(ld.t))+') leads':'After the next result',ld?'<span class="vnpv">'+(ld.ag?'<img class="vnag" src="'+esc(agUrl(ld.ag))+'" alt="" loading="lazy">':'')+'<b>'+ld.r.toFixed(2)+'</b></span>':'')+'</div>';
  return h+'</div>'}

/* results: every recent result by day; ones with full stats open them */
function vnRes(){vdHead('Results','Newest first · NZ time');const seen=new Set(),L=[];
  for(const m of [...VAL.res,...VAL.fr]){if(seen.has(m.id))continue;seen.add(m.id);L.push(m)}L.sort((a,b)=>(b.et||b.ts||0)-(a.et||a.ts||0));
  let h='<div class="vdb">',day='',open=false;if(!L.length)h+='<p class="vde">No recent results.</p>';
  for(const m of L.slice(0,40)){const d=nzDay(m.ts||Date.now());if(d!==day){day=d;h+=(open?'</div>':'')+'<div class="vng">'+esc(d)+'</div><div class="vl vml">';open=true}
    const A=+m.sa,B=+m.sb,st=m.sm&&m.sm.length;
    h+='<div class="vb tw'+(st?' go':'')+'" style="'+tw(m,A>B?1:B>A?2:0)+'"'+(st?' data-go="post|'+esc(m.id)+'"':'')+'><div class="vp">'+side(m.a,0,B>A,'',m.ev)+scoreC(m,0)+side(m.b,1,A>B,'',m.ev)+'</div>'+mapPills(m.mp,A>B?'a':B>A?'b':null)+'</div>'}
  return h+(open?'</div>':'')+'</div>'}

/* a result: the post-match view first (map rail + both rosters), with More stats for the detailed screen */
function vnPost(){const m=[...VAL.res,...VAL.liveAll].find(x=>x.id===VD.a);if(!m||!m.sm||!m.sm.length){VD.v='match';return vdMatch()}
  vdHead(sn(m.a)+' v '+sn(m.b),esc(evNo(m.ev))+(m.ph?' · '+esc(m.ph):''));const A=+m.sa,B=+m.sb;
  /* the result card's design, full size: map scores, final score (tap for the wide summary), the MVP in their agent's colours */
  const maps=nvMaps(m,m.sm.map(x=>({n:x.n,a:x.a,b:x.b,st:'d'}))).replace(/<\/div>$/,'<button type="button" class="vmore" data-go="match|'+esc(m.id)+'">More stats<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button></div>');
  return '<div class="vdb fill vpost nvpost"><div class="vgp nvc nvres vexp" data-rid="'+esc(m.id)+'" style="'+nvCol(m)+'">'+maps+nvBox(m,nvScore(m.sa,m.sb,'Final · '+nvStage(m)),{dimA:B>A,dimB:A>B})+nvMvpHtml(m)+'</div></div>'}
/* shrink the result page until it fits under the nav bar */
function vsFit(){const g=document.querySelector('#vgs .vpost .vgp'),l=g&&g.querySelector('.lv1');if(!l)return;let v=.92;g.style.setProperty('--vf',v);
  const need=()=>{const k=l.children,f=k[0],z=k[k.length-1];return z.offsetTop+z.offsetHeight-f.offsetTop},bad=()=>need()>l.clientHeight+1;
  for(let k=0;k<18&&bad();k++){v-=.035;g.style.setProperty('--vf',v.toFixed(3))}}
/* the card's live background (team colours + grain) shows through on a result page */
function vsBg(){const e=$('vg'),sh=$('vgs'),open=!sh.hidden&&VD.v,m=open&&(VD.v==='post'||VD.v==='match')&&[...VAL.res,...VAL.liveAll].find(x=>x.id===VD.a),tm=open&&VD.v==='team'&&VD.a;
  /* the event screen takes its region's colour, flat */
  const rg=open&&VD.v==='ev'&&regK(VD.a||vdEvName());sh.style.setProperty('--rgc',rg?RGC[rg[1]]:'transparent');sh.classList.toggle('rgbg',!!rg);
  if(m||tm){const [a,b]=m?[tcol(m.a),tcol(m.b)]:[tcol(tm),tcol(tm)];e.classList.add('lvg','vclear');e.style.setProperty('--ca',a);e.style.setProperty('--cb',b);return}
  if(e.classList.contains('vclear')){e.classList.remove('vclear');vgGlow(RT.vg.items[RT.vg.i]||{})}}
const RGC={am:'#ff6a2f',em:'#d4f53c',pa:'#2fd6d6',cn:'#ff4d7a',ma:'#b48cff',ch:'#ffd24a'};
/* bracket: the same bracket pages as the card, full size here, with tabs when there's a Swiss stage too */
function vnBr(){const P=VAL.br?brPages(VAL.br):[];vdHead('Bracket',VAL.br?esc(evNo(VAL.br.ev)):'');if(!P.length)return '<div class="vdb"><p class="vde">The bracket appears once the event starts.</p></div>';
  const tabs=P.map((p,i)=>[String(i),p.t==='bs'?'Swiss':p.t==='bl'?'Lower':p.t==='bb'?'Playoffs':'Bracket']);if(VD.tab==null||!P[+VD.tab])VD.tab=String(P.length-1);const p=P[+VD.tab];
  return '<div class="vdb fill">'+(P.length>1?vdTabs(tabs,VD.tab):'')+(p.t==='bs'?swHtml(p.d):p.t==='bb'?bbHtml(p.d):bkHtml(p.d,p.t==='bl'?'Lower bracket':'Bracket'))+'</div>'}
const vdTabs=(tabs,cur)=>'<div class="vdt">'+tabs.map(([k,l])=>'<button type="button" data-vt="'+esc(k)+'"'+(k===cur?' class="on"':'')+'>'+l+'</button>').join('')+'</div>';
const nzDay=ts=>{const d=F5.format(new Date(ts)),t=F5.format(new Date()),tm=F5.format(new Date(Date.now()+864e5));return d===t?'Today':d===tm?'Tomorrow':new Date(ts).toLocaleDateString('en-NZ',{weekday:'long',day:'numeric',month:'short',timeZone:TZ})};
const nzTime=ts=>new Date(ts).toLocaleTimeString('en-NZ',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:TZ}).replace(/\s/g,'').toLowerCase();
const tdot=n=>'<i class="tdt" style="background:'+tcol(n)+'"></i>';
const tname=n=>'<span class="tnm" data-team="'+esc(n)+'">'+esc(sn(n))+(isFav(n)?' <em class="fv">'+FSTAR+'</em>':'')+'</span>';

/* 1. full match stats: per map scoreboard, halves, round timeline, veto */
function vdFind(id){return [...VAL.liveAll,...VAL.res].find(m=>m.id===id)}
function vdMatch(){const m=vdFind(VD.a);if(!m){vdHead('Match','Finished');return '<div class="vdb"><p class="vde">This match isn’t in the latest data any more.</p></div>'}
  const live=VAL.liveAll.includes(m),maps=(m.sm||[]).map(x=>({...x,done:1}));
  if(live){const mp=m.mp||[],li=mp.findIndex(x=>x.st==='l'),c=mp[li];if(c&&!maps.some(x=>x.n===c.n))maps.push({n:c.n,a:c.a,b:c.b,pa:m.pl&&!m.nk?m.pl.a:null,pb:m.pl&&!m.nk?m.pl.b:null,rd:m.rd,lv:1})}
  const tabs=maps.map((x,i)=>[String(i),(x.lv?'<span class="ldot"></span>':'')+'<span>'+esc(x.n)+'</span>'+(x.a!=null?'<small>'+x.a+' – '+x.b+'</small>':'')]);if(m.vt&&m.vt.length)tabs.push(['vt','<span>Veto</span>']);
  if(VD.tab==null||!tabs.some(t=>t[0]===VD.tab))VD.tab=tabs.length?(maps.findIndex(x=>x.lv)>=0?String(maps.findIndex(x=>x.lv)):String(Math.max(0,maps.length-1))):'vt';
  const A=+m.sa,B=+m.sb,L=n=>badge(n,VAL.logos[n],'','');
  vdHead(live?'Live stats':'Match stats',esc(evNo(m.ev))+(m.ph?' · '+esc(m.ph):''),live?'lv':'');
  const top='<div class="vxs"><div class="vxt" data-team="'+esc(m.a)+'">'+badge(m.a,VAL.logos[m.a],'','',1)+'<b class="'+(B>A?'lo':'')+'">'+esc(sn(m.a))+'</b></div><div class="vxsc"><b class="'+(B>A?'lo':'')+'">'+esc(m.sa)+'</b><i>–</i><b class="'+(A>B?'lo':'')+'">'+esc(m.sb)+'</b></div><div class="vxt r" data-team="'+esc(m.b)+'"><b class="'+(A>B?'lo':'')+'">'+esc(sn(m.b))+'</b>'+badge(m.b,VAL.logos[m.b],'','',1)+'</div></div>';
  if(!tabs.length)return '<div class="vdb">'+top+'<p class="vde">No map stats yet. They appear as soon as VLR publishes them.</p></div>';
  const seg='<div class="vxseg">'+tabs.map(([k,l])=>'<button type="button" data-vt="'+esc(k)+'"'+(k===VD.tab?' class="on"':'')+'>'+l+'</button>').join('')+'</div>';
  let body='';
  if(VD.tab==='vt')body='<div class="vxv">'+m.vt.map((v,i)=>{const who=v[1]&&[m.a,m.b].find(t=>sn(t).toLowerCase().startsWith(v[1].toLowerCase())||(m.tg||[])[t===m.a?0:1]===v[1]);
    return '<div class="'+(v[0]==='x'?'ban':v[0]==='p'?'pick':'dec')+'"><em>'+(i+1)+'</em>'+(who?badge(who,VAL.logos[who],'',''):'<i class="vxv0"></i>')+'<span><b>'+esc(v[2])+'</b><small>'+(v[0]==='x'?'Banned':v[0]==='p'?'Picked':'Decider')+(v[1]?' by '+esc(who?sn(who):v[1]):'')+'</small></span></div>'}).join('')+'</div>';
  else{const x=maps[+VD.tab],rd=x.rd||[],half=(t,sd)=>rd.filter(r=>r[0]===t&&r[2]===sd).length,hasSd=rd.some(r=>r[2]);
    const hc=(t,n)=>'<div class="vxh" style="--tc:'+tcol(n)+'"><span>'+badge(n,VAL.logos[n],'','')+esc(sn(n))+'</span><b>'+((t==='a'?x.a:x.b)??'')+'</b><div><i><small>ATK</small>'+half(t,'t')+'</i><i><small>DEF</small>'+half(t,'c')+'</i></div></div>';
    body=(hasSd?'<div class="vxhs">'+hc('a',m.a)+hc('b',m.b)+'</div>':'')+
      (rd.length?'<div class="vxsec"><h6>Rounds</h6><div class="vxrd">'+rdStrip({...m,rd})+'</div><div class="vxkey"><span><svg class="ri"><use href="#ri-e"/></svg>Elimination</span><span><svg class="ri"><use href="#ri-b"/></svg>Spike detonated</span><span><svg class="ri"><use href="#ri-d"/></svg>Defused</span><span><svg class="ri"><use href="#ri-t"/></svg>Time ran out</span></div></div>':'')+
      (x.pa&&x.pb?[[m.a,x.pa],[m.b,x.pb]].map(([n,P])=>'<div class="vxsec vxtm" style="--tc:'+tcol(n)+'"><h6>'+badge(n,VAL.logos[n],'','')+esc(sn(n))+'</h6>'+
        P.slice().sort((p,q)=>(q.r??-1)-(p.r??-1)||(q.k??0)-(p.k??0)).map((p,i)=>'<div class="vxp'+(i===0&&p.r!=null?' mvp':'')+'">'+(p.ag?'<img src="'+esc(agUrl(p.ag))+'" alt="" loading="lazy">':'<i class="ag"></i>')+
          '<span><b>'+esc(p.n)+'</b><small>'+[p.acs!=null?'ACS '+p.acs:'',p.adr!=null?'ADR '+p.adr:'',p.kast!=null?'KAST '+p.kast+'%':''].filter(Boolean).join(' · ')+'</small></span>'+
          '<em><i>'+(p.k??'–')+'</i>/<i>'+(p.d??'–')+'</i>'+(p.a!=null?'/<i>'+p.a+'</i>':'')+'</em>'+(p.r!=null?'<strong class="'+(p.r>=1.15?'hi':p.r<.9?'lo':'')+'">'+p.r.toFixed(2)+'</strong>':'')+'</div>').join('')+'</div>').join('')
        :'<p class="vde">'+(x.lv?'VLR publishes player stats when this map ends.':'No player stats for this map.')+'</p>')}
  return '<div class="vdb">'+top+seg+body+'</div>'}

/* 2. team page */
function vdTeam(n){const t=VAL.teams[n],nx=[...VAL.liveAll.filter(m=>m.a===n||m.b===n).map(m=>({...m,lv:1})),...VAL.fu.filter(m=>(m.a===n||m.b===n)&&m.ts>Date.now())][0];
  const rk=t&&t.rk?'#'+t.rk.n+' '+esc(t.rk.rg)+' · '+t.rk.w+'W–'+t.rk.l+'L':'';
  let h=vdHead(sn(n),rk||'Team','',badge(n,VAL.logos[n],'',''))+'<div class="vdb"><div class="vdtm">'+badge(n,VAL.logos[n],'','',1)+'<div><b>'+esc(n)+(isFav(n)?' <em class="fv">'+FSTAR+'</em>':'')+'</b>'+(t&&t.rk?'<span>Rating '+esc(t.rk.rt)+'</span>':'')+'</div><button type="button" class="vfb'+(isFav(n)?' on':'')+'" data-fav="'+esc(n)+'">'+(isFav(n)?'<i class="fvi">'+FSTAR+'</i>Your team':'<i class="fvi o">'+FSTAR+'</i>Add to your teams')+'</button></div>';
  if(nx){const o=nx.a===n?nx.b:nx.a;h+='<h6>'+(nx.lv?'Playing now':'Next match')+'</h6><div class="vdrow">'+(nx.lv?'<span class="ldot"></span>':'<span class="vdtm2">'+esc(nzDay(nx.ts))+' '+esc(nzTime(nx.ts))+'</span>')+'vs '+tname(o)+'<em>'+esc(evNo(nx.ev))+'</em></div>'}
  if(!t)return h+'<p class="vde">The rest of this team’s page arrives with the next data update (a few minutes).</p></div>';
  if(t.rs&&t.rs.length)h+='<h6>Last '+t.rs.length+' results</h6><div class="vdrs">'+t.rs.map(r=>'<div class="'+(r.w?'w':'l')+'"><b>'+(r.w?'W':'L')+'</b><span>'+esc(r.s)+'</span>'+tname(r.o)+'</div>').join('')+'</div>';
  if(t.ro&&t.ro.length){const pl=t.ro.filter(x=>!x.r),st=t.ro.filter(x=>x.r);h+='<h6>Roster</h6><div class="vdro">'+pl.map(x=>'<span>'+esc(x.n)+'</span>').join('')+st.map(x=>'<span class="c">'+esc(x.n)+' <em>'+esc(x.r)+'</em></span>').join('')+'</div>'}
  if(t.mp&&t.mp.length)h+='<h6>Maps · win rate</h6><div class="vdmp">'+t.mp.slice(0,8).map(x=>'<div><span>'+esc(x.n)+'</span><i><s style="width:'+(x.w||0)+'%;background:'+tcol(n)+'"></s></i><b>'+(x.w??'–')+'%</b><em>'+x.g+' maps · ATK '+(x.at??'–')+'% · DEF '+(x.df??'–')+'%</em></div>').join('')+'</div>';
  return h+'</div>'}

/* 3. event page */
function vdEvName(){const it=RT.vg&&RT.vg.items[RT.vg.i]||{},d=it.d;const e=d&&(d.ev||(Array.isArray(d)&&d[0]&&d[0].ev));return e||(VAL.liveAll[0]||{}).ev||(VAL.br&&VAL.br.ev)||(VAL.fu[0]||{}).ev||''}
function vdEvInfo(name){const L=Object.values(VAL.evi);return L.find(e=>e.n===name||e.t===name)||(()=>{const m=[...VAL.liveAll,...VAL.up,...VAL.res].find(x=>x.ev===name&&x.evu);const id=m&&(/\/event\/(\d+)/.exec(m.evu)||[])[1];return id?VAL.evi[id]:null})()}
function vdEvent(name){name=name||vdEvName();const e=vdEvInfo(name),hd=vdHead('Event',esc(evNo(name)));let h=hd+'<div class="vdb"><div class="vdev"><b>'+esc(e&&e.t||name)+'</b>'+
    '<div>'+(e&&e.dt?'<span><em>Dates</em>'+esc(e.dt)+'</span>':'')+(e&&e.pz?'<span><em>Prize pool</em>'+esc(e.pz)+'</span>':'')+(e&&e.loc?'<span><em>Location</em>'+esc(e.loc)+'</span>':'')+'</div></div>';
  /* format, worked out from the bracket and the series lengths */
  const br=VAL.br&&VAL.br.ev===name?VAL.br:null,ks=br?new Set(br.r.map(r=>brKind(r.r))):new Set(),evM=[...VAL.liveAll,...VAL.up,...VAL.res].filter(m=>m.ev===name&&m.bo),bos=[...new Set(evM.filter(m=>!/grand/i.test(m.ph||'')).map(m=>'BO'+m.bo))],gfb=(evM.find(m=>/grand/i.test(m.ph||''))||{}).bo;
  const fmt=[ks.has('s')?'Swiss stage':'',ks.has('l')?'double-elimination playoffs':ks.has('u')||ks.has('m')?'playoffs':'',bos.length?bos.sort().join(' and ')+' series':''].filter(Boolean);
  if(fmt.length)h+='<h6>Format</h6><p class="vdp">'+esc(fmt.join(' → ').replace(/ → (BO)/,', $1'))+(ks.has('g')||gfb?', ending in a grand final'+(gfb?' (BO'+esc(gfb)+')':''):'')+'.</p>';
  /* schedule by day (NZ time): live, upcoming, then results from the last two days */
  const all=[...VAL.liveAll.filter(m=>m.ev===name).map(m=>({...m,lv:1})),...VAL.fu.filter(m=>m.ev===name&&m.ts>Date.now()),...VAL.fr.filter(m=>m.ev===name&&Date.now()-m.ts<2*864e5).map(m=>({...m,rs:1}))].sort((a,b)=>(a.rs?1:0)-(b.rs?1:0)||(a.rs?b.ts-a.ts:a.ts-b.ts));
  if(all.length){let day='',open=false;h+='<h6>Schedule · NZ time</h6>';for(const m of all){const d=m.lv?'Live now':m.rs?'Recent results':nzDay(m.ts);if(d!==day){day=d;h+=(open?'</div>':'')+'<div class="vng">'+esc(d)+'</div><div class="vl vml">';open=true}
    const A=+m.sa,B=+m.sb;
    if(m.rs)h+='<div class="vb tw" style="'+tw(m,A>B?1:B>A?2:0)+'"><div class="vp">'+side(m.a,0,B>A,'',m.ev)+scoreC(m,0)+side(m.b,1,A>B,'',m.ev)+'</div></div>';
    else if(m.lv)h+='<div class="vp nx tw go" style="'+tw(m)+'" data-go="match|'+esc(m.id)+'">'+side(m.a,0,0,'',m.ev)+'<div class="vtc"><div class="sc2"><b class="'+(A>B?'w':'')+'">'+esc(m.sa)+'</b><b class="'+(B>A?'w':'')+'">'+esc(m.sb)+'</b></div></div>'+side(m.b,1,0,'',m.ev)+'</div>';
    else h+='<div class="vp nx tw" style="'+tw(m)+'">'+side(m.a,0,0,'',m.ev)+'<div class="vtc"><div class="vt">'+esc(nzTime(m.ts))+'</div><div class="vd cdn" data-ts="'+m.ts+'">in '+cdTxt(m.ts)+'</div></div>'+side(m.b,1,0,'',m.ev)+'</div>'}
    h+=(open?'</div>':'')}
  if(e&&e.pd&&e.pd.some(x=>x[2]||x[1]&&x[1]!=='-'))h+='<h6>Placements</h6><div class="vdpd">'+e.pd.map(x=>'<div><b>'+esc(x[0])+'</b>'+(x[2]?tname(x[2]):'<span class="tbd">TBD</span>')+'<em>'+esc(x[1]&&x[1]!=='-'?x[1]:'')+'</em></div>').join('')+'</div>';
  if(!e)h+='<p class="vde">Dates, prize pool and placements arrive with the next data update.</p>';
  return h+'</div>'}

/* 4. this week: live + every match in the next 7 days, by NZ day, favourites highlighted */
function vdWeek(){const L=[...VAL.liveAll.map(m=>({...m,lv:1})),...VAL.fu.filter(m=>m.ts>Date.now()&&m.ts-Date.now()<7*864e5)];
  let h=vdHead('Schedule','Next 7 days · '+L.length+' matches · NZ time')+'<div class="vdb">',day='',open=false;
  if(!L.length)h+='<p class="vde">No VCT matches in the next 7 days.</p>';
  for(const m of L){const d=m.lv?'Live now':nzDay(m.ts);if(d!==day){day=d;h+=(open?'</div>':'')+'<div class="vng">'+esc(d)+'</div><div class="vl vml">';open=true}
    const fav=isFav(m.a)||isFav(m.b);
    if(m.lv){const mp=m.mp||[],i=mp.findIndex(x=>x.st==='l'||x.lv),c=mp[i],A=+m.sa,B=+m.sb;
      h+='<div class="vp nx tw go'+(fav?' fav':'')+'" style="'+tw(m)+'" data-go="match|'+esc(m.id)+'">'+side(m.a,0,0,'',m.ev)+'<div class="vtc"><div class="sc2"><b class="'+(A>B?'w':'')+'">'+esc(m.sa)+'</b><b class="'+(B>A?'w':'')+'">'+esc(m.sb)+'</b></div>'+(c&&c.a!=null?'<div class="ml"><span class="ldot"></span>Map '+(i+1)+' · '+c.a+' – '+c.b+'</div>':'')+'</div>'+side(m.b,1,0,'',m.ev)+'</div>'}
    else h+='<div class="vp nx tw'+(fav?' fav':'')+'" style="'+tw(m)+'">'+side(m.a,0,0,'',m.ev)+'<div class="vtc"><div class="vt">'+esc(nzTime(m.ts))+'</div><div class="vd cdn" data-ts="'+m.ts+'">in '+cdTxt(m.ts)+'</div></div>'+side(m.b,1,0,'',m.ev)+'</div>'}
  return h+(open?'</div>':'')+'</div>'}

/* 5. season standings (VCT circuit points) */
function vdStand(){const S=VAL.st;if(!S)return vdHead('Standings','VCT points')+'<div class="vdb"><p class="vde">Standings appear once VLR publishes the season’s points.</p></div>';
  const rgs=S.rg.map(r=>r.n),fr=regK(vdEvName()),def=fr&&rgs.find(n=>new RegExp(fr[0],'i').test(n))||rgs[0];if(!VD.tab||!rgs.includes(VD.tab))VD.tab=def;
  const R=S.rg.find(r=>r.n===VD.tab),cur=new Date().getFullYear()+(new Date().getMonth()>=10?1:0);
  return vdHead('Standings','VCT '+S.y+' circuit points'+(S.y<cur?' · '+cur+' points start after Kickoff':''))+'<div class="vdb">'+vdTabs(rgs.map(n=>[n,esc(n)]),VD.tab)+
    '<div class="vdst">'+R.t.map((t,i)=>'<div class="'+(t[2]?'q':'')+'"><b>'+(i+1)+'</b>'+tdot(t[0])+tname(t[0])+'<em>'+t[1]+' pts</em>'+(t[2]?'<span class="qf">Qualified</span>':'')+'</div>').join('')+'</div></div>'}

/* 6. top players: best rating across finished maps (last 24 h, or the latest results if it's been quiet) */
function vdTop(){const now=Date.now(),src=[...VAL.res,...VAL.liveAll].filter(m=>m.sm&&m.sm.length);let win=24,M=src.filter(m=>now-(m.et||m.ts||0)<24*36e5);if(M.length<2){M=src;win=0}
  const P={};for(const m of M)for(const x of m.sm){const rn=(x.a||0)+(x.b||0)||24;[['pa',m.a],['pb',m.b]].forEach(([k,tm])=>(x[k]||[]).forEach(p=>{if(p.r==null)return;const key=p.n+'|'+tm,o=P[key]||(P[key]={n:p.n,t:tm,rn:0,rs:0,k:0,d:0,acs:0,ag:{}});
    o.rn+=rn;o.rs+=p.r*rn;o.k+=p.k||0;o.d+=p.d||0;o.acs+=(p.acs||0)*rn;if(p.ag)o.ag[p.ag]=(o.ag[p.ag]||0)+1}))}
  const L=Object.values(P).map(o=>({...o,r:o.rs/o.rn,acs:Math.round(o.acs/o.rn),ag:Object.entries(o.ag).sort((a,b)=>b[1]-a[1])[0]?.[0]||''})).sort((a,b)=>b.r-a.r).slice(0,10);return {L,win}}
function vdTopHtml(){const {L,win}=vdTop();
  return vdHead('Top players',win?'Best rating · finished maps in the last 24 h':'Best rating · latest results')+'<div class="vdb">'+(L.length?'<div class="vdtp">'+L.map((p,i)=>'<div style="--tc:'+tcol(p.t)+'"><b>'+(i+1)+'</b>'+(p.ag?'<img src="'+esc(agUrl(p.ag))+'" alt="" loading="lazy">':'<i class="ag"></i>')+'<span>'+esc(p.n)+'</span>'+tname(p.t)+'<strong>'+p.r.toFixed(2)+'</strong><em>'+p.acs+' ACS · '+p.k+'/'+p.d+'</em></div>').join('')+'</div>':'<p class="vde">No finished maps with ratings yet.</p>')+'</div>'}

const AR=x=>Array.isArray(x)?x:[],OB=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},MT=m=>!!m&&typeof m==='object'&&typeof m.a==='string'&&typeof m.b==='string'&&!!m.a&&!!m.b;
async function valData(){
  try{
    /* ask GitHub 'has it changed?' (a tiny reply when it hasn't) and skip all the work if it hasn't */
    const r=await fetch('data/valorant.json?t='+Math.floor(Date.now()/3e4),{cache:'no-cache'});
    if(r.status===404)throw new Error('data/valorant.json not found yet. In your GitHub repo open Actions, choose “Update Valorant data” and press Run workflow once.');
    if(!r.ok)throw new Error('HTTP '+r.status);
    const tag=r.headers.get('etag')||r.headers.get('last-modified')||'';
    if(tag&&tag===VAL.etag){const ageM=VAL.upd?Math.round((Date.now()-VAL.upd)/6e4):0;VAL.age=ageM;if(VAL.upd&&ageM>(VAL.liveAll.length?10:45))srcBad('valorant','data is '+ageM+' min old, the GitHub Action is running late');else srcOk('valorant');D['valorant check']='unchanged at '+hmt(Date.now()/1000);valNotify();return}
    const j=OB(await r.json());VAL.etag=tag;tmRender();const fv=m=>isFav(m.a)||isFav(m.b)?0:1,fs=a=>a.slice().sort((x,y)=>fv(x)-fv(y));const ALL=LS.g('vfilt','vct')==='all',byT=(a,d)=>a.slice().sort((x,y)=>d*((x.ts||0)-(y.ts||0)));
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

