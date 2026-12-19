import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import asyncio,json,sys
from playwright.async_api import async_playwright

SETUP="""()=>{const hx=[];for(let i=-2;i<40;i++){const d=new Date(Date.now()+i*36e5),pp=prt(F2,d);hx.push({d:F5.format(d),hr:+pp.hour%24,p:i>8&&i<12?70:10,k:i>8&&i<12?'rain':'part',c:i>8&&i<12?61:2,t:14,w:20,fl:12})}
IS.W={kind:'part',day:1,t:16,lab:'Partly cloudy',hi:21,lo:13,fl:15,hum:70,wind:20,dir:'SW',uv:4,uvMax:7,cc:40,h:[0,1,2,3,4,5].map(i=>({l:(i+9)+'pm',k:'part',d:0,t:15,p:20})),d:[1,2,3,4,5].map(i=>({n:'Tue',k:'part',hi:21,lo:13})),gmin:12,gsp:9,hx,tm:{k:'part',hi:22,lo:13,pm:40,uv:8,wd:30,sr:'05:56',txt:'x'}};WX.code=2;paint('wx');
IS.cx=[{route:'24B',at:Date.now()/1000+660,head:'Britomart'}];IS.alAll=[{h:'Detour on Main Rd due to roadworks. Buses will not stop at stops 1234 to 8280.',rel:1,rt:['24R','24B']}];
BUS.rows=[{route:'24R',trip:'a',sched:Date.now()/1000+300,exp:Date.now()/1000+420,head:'Britomart via Main Rd and Dominion Rd',live:true,late:120,away:3,v:{occupancy_status:2}},{route:'24B',trip:'b',sched:Date.now()/1000+1200,exp:Date.now()/1000+1240,head:'Britomart via Mt Albert and Kingsland',live:true,late:40,away:11,v:{occupancy_status:1}}];
LS.s('fh','x');IS.qs=[{s:'VOO',q:{c:612.4,d:2.1,dp:.34}},{s:'VEU',q:{c:70.12,d:-.2,dp:-.28}}];
DPR.k='';dpApply();busDraw();bNote();RT.tmo.s='';tmRender();ilRefreshAll()}"""
AUDIT="""()=>{const out=[];const vis=e=>{const s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>0.05};
 const clipAnc=e=>{let a=e.parentElement;while(a&&a!==document.body){const s=getComputedStyle(a);if(/(hidden|clip|auto|scroll)/.test(s.overflow+s.overflowX+s.overflowY))return a;a=a.parentElement}return null};
 document.querySelectorAll('main *').forEach(e=>{if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return;{const f=e.closest('.fi');if(f&&(f.classList.contains('out')||f.getAnimations().some(a=>a.playState==='running'||a.playState==='pending')))return}if(e.matches('.cvb1,.cvb2'))return;   /* a story flipping away (animates out, card clips it) and the cover's decorative hills */if(!vis(e))return;{let a=e.parentElement,h=0;while(a){const t=getComputedStyle(a);if(+t.opacity<.05||t.visibility==='hidden'){h=1;break}a=a.parentElement}if(h)return}if(e.closest('.fi.out,.vgs[hidden],#vgs[hidden],.wdn,#tfx,.tfx,svg,.ve,.tkv,.mq'))return;
  if(!(e.children.length===0||e.matches('svg,button,.pil,.pdis,.tnp,.tnu,.chip,.ip')))return;
  const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return;
  const s=getComputedStyle(e);const ell=s.textOverflow==='ellipsis'||s.webkitLineClamp!=='none';if(ell)return;
  let a=e.parentElement;while(a&&a!==document.body){const t=getComputedStyle(a);if(/(hidden|clip|auto|scroll)/.test(t.overflow+t.overflowX+t.overflowY)&&!(t.webkitLineClamp!=='none')){const b=a.getBoundingClientRect();
   const over=Math.max(b.left-r.left,r.right-b.right,b.top-r.top,r.bottom-b.bottom);
   if(over>1.5){out.push({el:(e.id?'#'+e.id:'')+'.'+[...e.classList].join('.')+'<'+e.tagName.toLowerCase()+'> '+(e.textContent||'').trim().slice(0,30),in:(a.id?'#'+a.id:'')+'.'+[...a.classList].join('.'),by:Math.round(over)});break}}a=a.parentElement}});
 return out}"""
# TRUNC: text actually cut short with an ellipsis or a line clamp (the clipping AUDIT skips these on purpose, since some are designed
# fallbacks); lists each so a review can tell a designed fallback from a defect (ISS-018: "Rain from 9p..." passed the AUDIT)
TRUNC="""()=>{const out=[];document.querySelectorAll('main *, #dock *').forEach(e=>{if(!e.offsetParent)return;const s=getComputedStyle(e);
  if(!(s.textOverflow==='ellipsis'||s.webkitLineClamp!=='none'))return;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;
  const one=s.whiteSpace==='nowrap'&&s.webkitLineClamp==='none',w=((e.closest('section,.tl')||{}).id||'')+' .'+[...e.classList].join('.')+': ';
  if(e.scrollWidth>e.clientWidth+1||(!one&&e.scrollHeight>e.clientHeight+2))out.push(w+e.textContent.trim().slice(0,40));
  /* one line, overflow hidden: the tails of y g p q j cut off by a tight line height (20 Dec 2026, the Rain tile's "Dry") */
  else if(one&&s.overflow!=='visible'&&e.scrollHeight>e.clientHeight+1)out.push(w+'letters clipped at the bottom: '+e.textContent.trim().slice(0,40))});return out}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
        import os as _o
        await (r.fulfill(path=pth) if _o.path.exists(pth) else r.fulfill(status=404,body='')) ;return
      await r.abort()
    for lab,w,hh in [('landscape',1112,834),('portrait',834,1112),('12.9 land',1366,1024),('12.9 port',1024,1366)]:
      for mode in ['am','day']:
        pg=await b.new_page(service_workers='block',viewport={'width':w,'height':hh});await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
        ls={'dimOn':''}
        if mode=='am':ls.update({'cmOn':'00:00','cmOff':'23:59'})
        else: ls.update({'cmOn':'05:00','cmOff':'05:01'})
        await pg.evaluate("o=>{for(const k in o)localStorage.setItem(k,o[k])}",ls);await pg.reload();await pg.wait_for_timeout(3500)
        await pg.evaluate(SETUP);await pg.wait_for_timeout(1500)
        res=[]
        for step in range(4):   # walk through rotating pages
          r=await pg.evaluate(AUDIT);res+= [x for x in r if x not in res]
          await pg.evaluate("['wx','nw','tmo','vg'].forEach(k=>RT[k]&&step(k,1));skSwap()");await pg.wait_for_timeout(1600)
        print(lab,mode,json.dumps(res)[:1500]);await pg.close()
    await b.close()
asyncio.run(main())
