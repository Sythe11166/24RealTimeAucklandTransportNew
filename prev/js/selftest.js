/* ---------- self-test on the iPad itself (owner, 20 Dec 2026: "find a way for us to test the page even on my iPad") ----------
   Settings › Diagnostics › Self-test. Nothing here runs until it is tapped, so it costs no heat the rest of the time.
   - Run self-test (about 2 s): checks, in the iPad's own Safari engine, the things the desktop tests can't see there:
     rolling numbers really move (an !important rule once froze them on the iPad), pops and tile changes animate, the clock
     rolls up, fonts loaded, no CSP blocks, no text cut or spilling now, caught errors, forever-running animations, heat.
     Results stay in LS 'selftest' and go into "Copy report", so a report pasted to Claude carries them.
   - Show the motions: closes Settings and plays each moving part once (clock, Leave now, bus minutes, weather temperature,
     a pop, a stack swap) on the real cards; "in slow motion" plays them at a quarter speed so a glitch can be seen.
   Built-in tests run on a hidden element far off screen; the real cards are only touched by "Show the motions". */
const CSPV=[];document.addEventListener('securitypolicyviolation',e=>{if(CSPV.length<20)CSPV.push((e.violatedDirective||'')+' '+String(e.blockedURI||'').slice(0,60))});
const STT={last:(()=>{try{return JSON.parse(LS.g('selftest','null'))}catch(e){return null}})(),busy:0};
function stEngine(){const u=navigator.userAgent,m=u.match(/Version\/([\d.]+)/),os=u.match(/OS (\d+)_(\d+)/),ipad=/iPad|Macintosh/.test(u)&&navigator.maxTouchPoints>1;
  return (ipad?'iPad':/Chrome\//.test(u)?'Chrome':'Browser')+(os?' iPadOS '+os[1]+'.'+os[2]:'')+(m?' · Safari '+m[1]:'')+' · '+innerWidth+'×'+innerHeight+' @'+devicePixelRatio+'x'+(REDUCE?' · Reduce Motion on':'')+(navigator.standalone?' · Home Screen app':'')}
async function selfTest(){if(STT.busy)return;STT.busy=1;const R=[],ok=(n,p,d)=>R.push({n,p:p?1:0,d:d||''}),wait=ms=>new Promise(r=>setTimeout(r,ms));
  const box=document.createElement('div');box.style.cssText='position:fixed;left:-4000px;top:0;width:400px;font:600 60px/1.1 var(--fd,sans-serif);color:#fff';document.body.appendChild(box);
  try{
    /* 1. rolling numbers move: halfway, the old digit is fading and both digits are shifted */
    const MO=window.mvOk;window.mvOk=()=>true;
    try{const e=document.createElement('b');e.textContent='5';box.appendChild(e);roll(e,'5');roll(e,'4');
      const A=e.getAnimations({subtree:true});A.forEach(a=>{a.pause();a.currentTime=150});const r0=e.querySelector('.r0'),r1=e.querySelector('.r1');
      const o0=r0?+getComputedStyle(r0).opacity:1,dy=r0&&r1?Math.round(r1.getBoundingClientRect().top-r0.getBoundingClientRect().top):0;
      ok('Numbers roll',A.length>=2&&o0<.9&&Math.abs(dy)>=8,A.length+' animations, old digit '+Math.round(o0*100)+'% visible, '+Math.abs(dy)+' px apart halfway');
      const c=document.createElement('b');c.dataset.up='1';c.textContent='59';box.appendChild(c);roll(c,'59');roll(c,'00');ok('Clock rolls up at the hour',!c.querySelector('.rl.dn'));
      const w=document.createElement('b');w.textContent='10';box.appendChild(w);roll(w,'10');roll(w,'9');ok('10 to 9 rolls as one number',w.querySelectorAll('.rl').length===1);
      /* 2. a pop and a tile change animate */
      const p=document.createElement('span');p.className='pop1';p.textContent='Go';box.appendChild(p);const P=p.getAnimations();
      P.forEach(a=>{a.pause();a.currentTime=60});ok('Pop',P.length>0&&getComputedStyle(p).transform!=='none',P.length?'':'no animation');
      const t=document.createElement('div');t.className='tl tlchg';t.innerHTML='<b>x</b>';box.appendChild(t);const T=t.firstChild.getAnimations();ok('Tile change',T.length>0)}
    finally{window.mvOk=MO}
    ok('Motion allowed now',mvOk(),mvOk()?'':(REDUCE?'Reduce Motion is on':typeof quietNow==='function'&&quietNow()?'quiet hours: numbers change without moving':'page hidden or night screen'));
    /* 3. fonts, CSP, errors */
    let fd=0;try{await document.fonts.ready;fd=document.fonts.check('600 40px "Inter Display"')||document.fonts.check('600 40px Inter')}catch(e){}
    ok('Fonts loaded',fd,fd?'Inter':'falling back to the system font');
    ok('Nothing blocked by the security rules',!CSPV.length,CSPV.slice(0,3).join(' · '));
    const er=ERRS.filter(x=>Date.now()-x.t<36e5);ok('No errors in the last hour',!er.length,er.slice(0,3).map(x=>x.w+': '+x.m).join(' · '));
    /* 4. layout right now: text cut with "…" or spilling past its card */
    for(let k=0;k<20&&[...document.querySelectorAll('main>section,#ft>.tl')].some(cardBusy);k++)await wait(150);   /* let swaps settle */
    const L=[];document.querySelectorAll('main>section,#ft>.tl,#ft>.tck').forEach(c=>{if(!c.offsetParent||cardBusy(c))return;const B=c.getBoundingClientRect(),nm=FITN[c.id]||c.id||'card';
      c.querySelectorAll('*').forEach(e=>{if(!e.offsetParent||e.closest('.out,.fi.out,#vgpl'))return;const s=getComputedStyle(e);if(s.visibility==='hidden'||+s.opacity<.05)return;
        const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return;
        const one=s.whiteSpace==='nowrap'&&!(s.webkitLineClamp&&s.webkitLineClamp!=='none');
        if((s.textOverflow==='ellipsis'||(s.webkitLineClamp&&s.webkitLineClamp!=='none'))&&(e.scrollWidth>e.clientWidth+1||(!one&&e.scrollHeight>e.clientHeight+2)))L.push(nm+': cut "'+e.textContent.trim().slice(0,30)+'"');
        else if(one&&s.overflow!=='visible'&&e.scrollHeight>e.clientHeight+1)L.push(nm+': letters clipped at the bottom "'+e.textContent.trim().slice(0,30)+'"');
        else{const q=e.getBoundingClientRect();if(q.width>0&&(q.right>B.right+2||q.bottom>B.bottom+2||q.left<B.left-2))L.push(nm+': spills "'+e.textContent.trim().slice(0,30)+'"')}})});
    ok('No text cut or spilling',!L.length,[...new Set(L)].slice(0,4).join(' · '));
    /* 5. heat: forever-running animations on screen, last minute's work */
    await wait(50);const inf=document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getTiming().iterations===Infinity&&a.effect.target&&a.effect.target.offsetParent&&!box.contains(a.effect.target));
    ok('Always-moving animations',inf.length<=3,inf.length?inf.length+' ('+[...new Set(inf.map(a=>a.animationName||'script'))].slice(0,4).join(', ')+')':'none');
    const hl=HEAT.last;ok('Heat',!hl||hl.w<600,hl?(hl.w/600).toFixed(2)+'% of the last minute busy, longest stall '+hl.lag+' ms':'measuring, run again in a minute');
  }catch(e){ok('Self-test itself',0,String(e&&e.message||e).slice(0,80))}
  box.remove();STT.last={t:Date.now(),eng:stEngine(),r:R};LS.s('selftest',JSON.stringify(STT.last));STT.busy=0;stDgH='';stDiag()}
function stTestHtml(){const L=STT.last,sr=(l,v,c)=>'<div class="st-row"><span class="st-l">'+esc(l)+'</span><span class="st-v '+c+'">'+esc(v)+'</span></div>';
  const bad=L?L.r.filter(x=>!x.p):[];
  return '<p class="st-f" style="margin:0 18px 8px;text-transform:uppercase;letter-spacing:.06em">Self-test</p><div class="st-g">'+
    (L?sr(stAgo(L.t),bad.length?bad.length+' of '+L.r.length+' failed':'All '+L.r.length+' passed',bad.length?'bad':'ok')+L.r.map(x=>sr(x.n,x.p?(x.d||'OK'):(x.d||'Failed'),x.p?'ok':'bad')).join('')+sr('Engine',L.eng,''):sr('Not run yet','Tap Run self-test',''))+
    '<button class="st-act" id="stst" type="button">Run self-test</button><button class="st-act" id="stmo" type="button">Show the motions</button><button class="st-act" id="stms" type="button">Show the motions in slow motion</button></div>'+
    '<p class="st-f">Checks the dashboard in this iPad\'s own browser, where the desktop tests can\'t look. "Show the motions" closes Settings and plays each moving part once on the real cards. "Copy report" includes the results.</p>'}
function stTestReport(){const L=STT.last;return L?'Self-test '+stAgo(L.t)+' · '+L.eng+'\n'+L.r.map(x=>(x.p?'pass':'FAIL')+' · '+x.n+(x.d?' · '+x.d:'')).join('\n'):'Self-test: not run'}
/* show the motions on the real cards: each number rolls from a neighbouring value back to what it shows now */
function showMotions(slow){if(typeof closeSet==='function')closeSet();const MO=window.mvOk;window.mvOk=()=>true;const rate=slow?.25:1,gap=slow?2600:1200;
  const speed=()=>{if(slow)document.getAnimations().forEach(a=>{if(a.playbackRate!==rate&&a.effect&&a.effect.getTiming().iterations!==Infinity)a.playbackRate=rate})};
  const back=(e,up)=>{if(!e||e.children.length)return;const v=e.textContent,n=+v;if(!isFinite(n)||v==='')return;const o=String(up?Math.max(0,n-1):n+1).padStart(e.id==='tn'&&v.length===2?2:0,'0');roll(e,o,v);roll(e,v,o)};
  const steps=[()=>{back($('tn'),1)},()=>{back(document.querySelector('#tlv [data-rk]'))},()=>{back(document.querySelector('#bl [data-rk],#bus [data-rk]'))},()=>{back(document.querySelector('.w2t [data-rk]'),1)},
    ()=>{const e=document.querySelector('#tlv .lvb')||document.querySelector('#tclk');if(e){e.classList.remove('pop1');void e.offsetWidth;e.classList.add('pop1')}},
    ()=>{try{if(RT.tmo&&RT.tmo.items&&RT.tmo.items.length>1)step('tmo',1)}catch(x){}}];
  let i=0;const run=()=>{if(i>=steps.length){setTimeout(()=>{window.mvOk=MO},gap);return}try{steps[i++]()}catch(x){}speed();const sp=setInterval(speed,80);setTimeout(()=>clearInterval(sp),gap-50);setTimeout(run,gap)};
  setTimeout(run,500)}
$('stdg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='stst'){b.textContent='Testing';selfTest()}else if(b.id==='stmo')showMotions(0);else if(b.id==='stms')showMotions(1)});
