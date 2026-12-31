/* ---------- The rotation engine: every card that pages through things (stack, news, weather, Valorant) ----------
   Rewritten 23 Dec 2026 (owner: "some of the animations interrupt each other"). The rules, in one place:
   1. ONE CHANGE AT A TIME. While a card is moving (r.busy) the clock's own steps wait, a tap is remembered and played next, and new
      data waits (r.pend) until the card is still. settle() ends every change: old page removed, new one at rest, then what waited.
   2. THE KIND OF CHANGE PICKS THE MOTION. o.tx(from,to) names the widget's own transition when both pages belong to the same widget
      (YouTube: flip, chan; Your routes: board; music: song). '' = a different widget, so the card's own change plays (the stack's glass swap).
   3. PAGES HAVE NAMES. o.key(item) says what a page is (a video, an alert), so new data never throws the card back to page one or
      replays a change: the page you are looking at stays, and is redrawn quietly only if its own words changed.
   4. MEASURE FIRST, MOVE AFTER. Text is fitted before the first frame (.fi.q = no animation), never during it, and pictures for the
      next page are fetched and decoded while the card is still (o.prep, o.ready).
   Options: tr css class of the card · ms its length · key · tx · fit(item) sizes a new page · show(item) · rest() once still ·
   dress(page,old,tx) before it goes on · tone(page) its own background · morph(el,html) quiet redraw · len/dwell page times · round() items for a new round · prep(item) · ready(item) */
const RT={},TXMS={flip:820,chan:980,board:900,song:760,fade:340};   /* how long each in-widget change takes, a little past its last frame */
function rotor(key,box,dots,render,ms,o){o=o||{};RT[key]={i:0,items:[],box,dots,render,o,ms,busy:0};if(o.tr)$(box).classList.add(o.tr)}
const rotLive=r=>[...$(r.box).children].filter(o=>o.classList.contains('fi')&&!o.classList.contains('out')).pop();
const rotScope=(key,r,it)=>key+'|'+(r.o.key?r.o.key(it):r.i+'|'+(it&&it.t||''));
/* every card shares the page's one-second heartbeat; a page moves on once it has been up for its time. One card at a time: never while
   another is moving, so two changes don't compete for the same frames (the other goes a second or so later) */
function rotTick(){if(document.hidden||DM.on||BOOT.on)return;for(const k in RT)if(RT[k].busy)return;for(const key in RT){if((key==='nw'&&TK.on)||(key==='tmo'&&!$('tmo').offsetParent))continue;
  const R=RT[key];if(R.items.length<2||R.busy)continue;const b0=rms(key,R.ms),base=(R.o.len&&R.o.len(R.items[R.i],b0))||Math.max(b0,R.o.dwell?R.o.dwell(R.items[R.i]):0),calm=Date.now()-(R.chg||0)>base*R.items.length?2:1,need=base*calm;   /* nothing new for a full round: each page stays twice as long */if(Date.now()-(R.at||0)<need-400)continue;
  /* the next page's picture isn't here yet: up to three more seconds, then on without it */
  if(R.o.ready&&!R.o.ready(R.items[(R.i+1)%R.items.length])&&(R.wait=(R.wait||0)+1)<4)continue;R.wait=0;
  safe(key==='vg'?'Valorant':key==='nw'?'News':'Page',()=>step(key,1,1));if(R.busy)return}}
/* new data for a card. quiet: the page on show stays put. to: jump to that page (one change, not two), held for `hold` ms.
   Quiet data never cuts into a change that is running, even when it brings another widget forward (music starting): it goes next */
function setItems(key,items,quiet,to,hold){const r=RT[key],s=JSON.stringify(items),K=r.o.key,cur=r.items[r.i];
  /* a jump that is still waiting isn't lost when newer data comes in behind it */
  if(K&&to==null&&r.pend&&r.pend[2]!=null){const w=K(r.pend[0][r.pend[2]]),z=items.findIndex(x=>K(x)===w);if(z>=0){to=z;hold=r.pend[3]}}
  /* starting up: until the card has turned once, each source that arrives can take the front (the order is by importance) */
  if(K&&to==null&&cur!==undefined&&!r.turned&&performance.now()<15e3&&items.length&&K(items[0])!==K(cur))to=0;
  if(r.s===s&&to==null){r.pend=null;return}
  if(K&&cur!==undefined){const ids=items.map(K).join('\n');if(ids!==r.ids){r.ids=ids;r.chg=Date.now()}
    const j=items.findIndex(x=>K(x)===K(cur));
    if(j>=0&&(to==null||to===j)){const it=items[j],changed=JSON.stringify(it)!==JSON.stringify(cur),own=changed&&r.o.tx?r.o.tx(cur,it):'';
      if(changed&&r.busy){r.pend=[items,quiet];return}r.pend=null;
      r.s=s;r.items=items;r.i=j;if(own)paint(key);else{if(changed)redraw(key);rotDots(key)}if(hold)r.at=Date.now()+hold;return}
    if(quiet&&r.busy){r.pend=[items,quiet,to,hold];return}
    settle(key,1);r.s=s;r.items=items;r.i=to!=null?to:Math.max(0,Math.min(r.i,items.length-1));paint(key);r.at+=hold||0;return}
  r.chg=Date.now();const same=r.items.length===items.length;
  if(quiet&&same&&cur&&items[r.i]&&cur.t===items[r.i].t){if(r.busy){r.pend=[items,quiet];return}r.s=s;r.items=items;redraw(key);return}
  settle(key,1);r.s=s;r.items=items;r.i=to!=null?to:same?Math.min(r.i,items.length-1):0;paint(key)}
/* the next page (auto = the clock asked, so a moving card just skips it; a tap waits its turn) */
function step(key,d,auto){const r=RT[key];if(r.items.length<2)return;if(r.busy){if(!auto)r.next=d;return}r.turned=1;if(!auto)r.tap=Date.now();
  const wrap=d>0&&r.i+d>=r.items.length;r.i=(r.i+d+r.items.length)%r.items.length;
  if(wrap&&r.o.round){const it=r.o.round();if(it.length){r.items=it;r.s=JSON.stringify(it);r.i=0}}
  paint(key)}
/* the page on show, drawn again in place: no motion except numbers that changed */
function redraw(key){const r=RT[key],it=r.items[r.i];if(it===undefined)return;const f=rotLive(r);if(!f){paint(key);return}if(r.busy){r.re=1;return}
  const h=r.render(it,r.i,r.items.length);r.last=it;if(h===r.h)return;r.h=h;f.classList.add('q');if(r.o.tone)r.o.tone(f);if(r.o.morph)r.o.morph(f,h);else f.innerHTML=h;
  if(r.o.fit)safe('Fit',()=>r.o.fit(it));if(r.o.show)safe('Page',()=>r.o.show(it));safe('Fit',()=>noCut(f));mv(f,rotScope(key,r,it));
  if(r.sep&&r.o.rest)r.o.rest()}   /* the page changed colour without turning (the washing card going from navy to white) */
/* a change of page, with motion */
const SEEN=[];   /* the last 30 page changes, for "Something's wrong" */
function paint(key){const r=RT[key],it=r.items[r.i];if(it===undefined)return;SEEN.push({t:Date.now(),k:key,p:String(it.t||it).slice(0,12)});if(SEEN.length>30)SEEN.shift();if(r.busy)settle(key,1);
  const box=$(r.box),old=rotLive(r),own=old&&r.last!==undefined&&r.o.tx?r.o.tx(r.last,it):'',tx=!mvOk()||!old?'fade':own;r.last=it;r.at=Date.now();r.re=0;
  const n=document.createElement('div');n.className='fi q';n.innerHTML=r.h=r.render(it,r.i,r.items.length);if(old)old.classList.add('out');if(r.o.dress)r.o.dress(n,old,tx);box.appendChild(n);
  if(r.o.fit)safe('Fit',()=>r.o.fit(it));if(r.o.show)safe('Page',()=>r.o.show(it));safe('Fit',()=>noCut(n));
  if(tx){n.dataset.tx=tx;if(old)old.dataset.tx=tx}n.classList.remove('q');mv(n,rotScope(key,r,it));rotDots(key);
  r.busy=1;clearTimeout(r.tm);r.tm=setTimeout(()=>safe('Page',()=>settle(key)),tx?TXMS[tx]:typeof r.o.time==='function'?r.o.time():r.o.time||760)}
/* the end of a change: always runs, always leaves exactly one page. cut = another change must start now, so nothing that waited is played */
function settle(key,cut){const r=RT[key];if(!r.busy)return;r.busy=0;clearTimeout(r.tm);
  [...$(r.box).children].forEach(o=>{if(o.classList.contains('out'))o.remove()});const n=rotLive(r);if(n){n.classList.add('q');delete n.dataset.tx}
  if(r.o.rest)safe('Page',r.o.rest);const p=r.pend,d=r.next,re=r.re;r.pend=null;r.next=r.re=0;if(cut)return;
  if(p)setItems(key,...p);else if(re)redraw(key);if(d&&!r.busy){step(key,d);return}
  if(r.o.prep&&!r.busy&&r.items.length>1)safe('Page',()=>r.o.prep(r.items[(r.i+1)%r.items.length]))}
function rotDots(key){const r=RT[key],e=$(r.dots),h=r.items.length>1?r.items.map((_,k)=>'<i'+(k===r.i?' class="on"':'')+'></i>').join(''):'';if(r.o.dots)r.o.dots(r);else if(e&&e.innerHTML!==h)e.innerHTML=h}
/* a card outside the rotation (the quote) swaps its one page the same way */
function swapIn(boxId,html){const box=$(boxId);[...box.children].forEach(o=>{if(!o.classList.contains('fi'))return;if(o.classList.contains('out'))o.remove();else{o.classList.add('out');setTimeout(()=>o.remove(),1100)}});const n=document.createElement('div');n.className='fi';n.innerHTML=html;box.appendChild(n);return n}
/* pictures for the next page, fetched and decoded ahead so no frame of a change waits for a JPEG. Six at most are kept */
const PIC=new Map();
function picReady(u){if(!u)return true;let p=PIC.get(u);if(!p){const im=new Image();p={im,ok:0};PIC.set(u,p);if(PIC.size>6)PIC.delete(PIC.keys().next().value);im.src=u;
  (im.decode?im.decode():new Promise((y,n)=>{im.onload=y;im.onerror=n})).then(()=>{p.ok=1},()=>{p.ok=1;PIC.delete(u)})}   /* a picture that fails doesn't hold the card up, and is asked for again next time */
  return p.ok===1}

/* ---------- the smart stack's own dress ----------
   Widget to widget: the glass swap (owner, 19 Dec 2026, like iOS's Smart Stack): the card steps back onto the dock's glass, the next
   card scrolls up from below, then grows to fill the slot. Inside one widget the card stays still and only its contents change.
   Every page carries its own background, so the whole card can move. */
function stkTone(n){const s=$('tmo'),st=s.style,sp=s.dataset.pg==='sp',v=k=>st.getPropertyValue(k).trim(),a=sp?v('--spb'):v('--t1'),b=sp?a:v('--t2');if(a)n.style.background='linear-gradient(145deg,'+a+','+(b||a)+')';
  if(a&&s._sep!==a)RT.tmo.sep=1}   /* the card's separation from the sky is worked out again once it is still (stkRest) */
function stkDress(n,old,tx){const s=$('tmo');stkTone(n);
  /* inside one widget: the old page lies on top without its background while its parts leave; a background of another colour fades */
  if(old&&tx&&tx!=='fade'&&old.style.background!==n.style.background){const f=document.createElement('i');f.className='fbg';f.style.background=old.style.background;old.prepend(f)}
  if(!tx&&old&&s.classList.contains('gl')){const h=s.clientHeight||200;s.style.setProperty('--dir',RT.tmo.dir||1);s.style.setProperty('--ss',Math.max(.9,Math.min(.95,1-16/h)).toFixed(3));s.classList.add('sg')}}
function stkRest(){$('tmo').classList.remove('sg');const r=RT.tmo;if(r.sep){r.sep=0;if(typeof sepCards==='function')safe('Card separation',sepCards)}}
/* page dots like iOS: one per page, the current one always in the middle; the column slides as the page changes and the dots fade
   and shrink with distance, so up to five show and none leaves a hole. Shown for a moment after each change */
function stkDots(r){const s=$('tmo'),L=r.items.length;let d=s.querySelector('.stkd');if(!d){d=document.createElement('div');d.className='stkd';d.setAttribute('aria-hidden','true');d.innerHTML='<div class="stkr"></div>';s.appendChild(d)}
  const R=d.firstChild;if(L<2){d.classList.remove('show');R.innerHTML='';return}
  if(R.children.length!==L){R.style.transition='none';R.innerHTML='<i></i>'.repeat(L);void R.offsetWidth;R.style.transition=''}
  [...R.children].forEach((e,k)=>{const q=Math.abs(k-r.i);e.className=q===0?'on':q===1?'n1':q===2?'n2':'nx'});R.style.transform='translateY('+(-r.i*12)+'px)';
  if(!r.busy&&Date.now()-r.at>500)return;   /* quiet new data moves the dots without showing them */
  d.classList.add('show');clearTimeout(d._t);d._t=setTimeout(()=>d.classList.remove('show'),2400)}
