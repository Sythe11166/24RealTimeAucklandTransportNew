import asyncio,json,sys
from playwright.async_api import async_playwright
import os as _os
ROOT=_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))+'/'
SETUP="""()=>{const hx=[];for(let i=-2;i<40;i++){const d=new Date(Date.now()+i*36e5),pp=prt(F2,d);hx.push({d:F5.format(d),hr:+pp.hour%24,p:i>8&&i<12?70:10,k:i>8&&i<12?'rain':'part',c:i>8&&i<12?61:2,t:14,w:20,fl:12})}
IS.W={kind:'part',day:1,t:16,lab:'Partly cloudy',hi:21,lo:13,fl:15,hum:70,wind:20,dir:'SW',uv:4,uvMax:7,cc:40,h:[0,1,2,3,4,5].map(i=>({l:(i+9)+'pm',k:'part',d:0,t:15,p:20})),d:[1,2,3,4,5].map(i=>({n:'Tue',k:'part',hi:21,lo:13})),gmin:12,gsp:9,hx,tm:{k:'part',hi:22,lo:13,pm:40,uv:8,wd:30,sr:'05:56',txt:'x'}};WX.code=2;paint('wx');
IS.cx=[{route:'24B',at:Date.now()/1000+660,head:'Britomart'}];IS.alAll=[{h:'Detour on Sandringham Rd due to roadworks. Buses will not stop at stops 8274 to 8280.',rel:1,rt:['24R','24B']}];
BUS.rows=[{route:'24R',trip:'a',sched:Date.now()/1000+300,exp:Date.now()/1000+420,head:'Britomart via Sandringham Rd and Dominion Rd',live:true,late:120,away:3,v:{occupancy_status:2}},{route:'24B',trip:'b',sched:Date.now()/1000+1200,exp:Date.now()/1000+1240,head:'Britomart via Mt Albert and Kingsland',live:true,late:40,away:11,v:{occupancy_status:1}}];
LS.s('fh','x');IS.qs=[{s:'VOO',q:{c:612.4,d:2.1,dp:.34}},{s:'VEU',q:{c:70.12,d:-.2,dp:-.28}}];
DPR.k='';dpApply();busDraw();bNote();RT.tmo.s='';tmRender();ilRefreshAll()}"""
AUDIT="""()=>{const out=[];const vis=e=>{const s=getComputedStyle(e);return s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>0.05};
 const clipAnc=e=>{let a=e.parentElement;while(a&&a!==document.body){const s=getComputedStyle(a);if(/(hidden|clip|auto|scroll)/.test(s.overflow+s.overflowX+s.overflowY))return a;a=a.parentElement}return null};
 document.querySelectorAll('main *').forEach(e=>{if(!e.offsetParent&&getComputedStyle(e).position!=='fixed')return;if(!vis(e))return;{let a=e.parentElement,h=0;while(a){const t=getComputedStyle(a);if(+t.opacity<.05||t.visibility==='hidden'){h=1;break}a=a.parentElement}if(h)return}if(e.closest('.fi.out,.vgs[hidden],#vgs[hidden],.wdn,#tfx,.tfx,svg,.ve,.tkv,.mq'))return;
  if(!(e.children.length===0||e.matches('svg,button,.pil,.pdis,.tnp,.tnu,.chip,.ip')))return;
  const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return;
  const s=getComputedStyle(e);const ell=s.textOverflow==='ellipsis'||s.webkitLineClamp!=='none';if(ell)return;
  let a=e.parentElement;while(a&&a!==document.body){const t=getComputedStyle(a);if(/(hidden|clip|auto|scroll)/.test(t.overflow+t.overflowX+t.overflowY)&&!(t.webkitLineClamp!=='none')){const b=a.getBoundingClientRect();
   const over=Math.max(b.left-r.left,r.right-b.right,b.top-r.top,r.bottom-b.bottom);
   if(over>1.5){out.push({el:(e.id?'#'+e.id:'')+'.'+[...e.classList].join('.')+'<'+e.tagName.toLowerCase()+'> '+(e.textContent||'').trim().slice(0,30),in:(a.id?'#'+a.id:'')+'.'+[...a.classList].join('.'),by:Math.round(over)});break}}a=a.parentElement}});
 return out}"""
# Layout guard for Glance: run `python3 tests/guard.py` (needs playwright + chromium) before shipping.
# every size x layout x bus/leave state; fails on anything cut off, overflowing, or a leave-now line that isn't drawn
import asyncio,os,sys,json
SIZES=[('L11',1112,834),('P11',834,1112),('L13',1366,1024),('P13',1024,1366),('L10',1080,810),('mini',1133,744),('Pmini',744,1133),('L11M',1180,820),('P11M',820,1180)]
BUS={
 'two':"",
 'long':"BUS.rows.forEach(r=>{r.head='Britomart via Sandringham Road, Dominion Road and the City Centre';r.late=480;r.v={occupancy_status:3}});BUS.rows[0].dis=3",
 'three':"BUS.rows.push({route:'24R',trip:'c',sched:Date.now()/1000+2000,exp:Date.now()/1000+2100,head:'Britomart',live:false,v:{occupancy_status:5}})",
 'due':"BUS.rows[0].exp=Date.now()/1000+20;BUS.rows[0].sched=Date.now()/1000-200;BUS.rows[0].late=220",
}
LV={
 'live':"stopPos=stopPos||{};stopPos.name='Roseville Street';IS.bus=[{route:'24R',mins:9,live:1,away:6}]",
 'go':"stopPos.name='Roseville Street';IS.bus=[{route:'24R',mins:walkMin(),live:1,away:1}]",
 'sch':"stopPos.name='Roseville Street';IS.bus=[{route:'24B',mins:14,live:0}]",
 'longname':"stopPos.name='Sandringham Road near Kingsland Avenue';IS.bus=[{route:'24B',mins:31,live:1,away:22}]",
 'none':"IS.bus=[]",
}
LVCHK="""()=>{const t=$('tlv'),j=t.querySelector('.lvj'),r=t.getBoundingClientRect(),o=[];
 if(t.scrollHeight>t.clientHeight+1)o.push('tile taller than its box by '+(t.scrollHeight-t.clientHeight));
 if(j){const q=j.getBoundingClientRect();if(q.bottom>r.bottom+1)o.push('line below tile');const bg=getComputedStyle(j).backgroundColor;if(!/240, 242, 245/.test(bg))o.push('line background '+bg);
   const cs=[...j.querySelectorAll('.lc')];if(cs.length<8)o.push('only '+cs.length+' cells');
   const ic=[...j.querySelectorAll('.lc.h svg,.lc.k svg')];ic.forEach(s=>{const b=s.getBoundingClientRect();if(b.bottom>r.bottom-1||b.top<q.top)o.push('icon clipped')});
   const lab=[...j.querySelectorAll('.lvw1,.lvb1')];lab.forEach(e=>{if(e.scrollWidth>e.clientWidth+1)o.push('label overflow')})}
 t.querySelectorAll('.lvt,.lvd,.lvd>*').forEach(e=>{if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).textOverflow!=='ellipsis')o.push('text overflow '+e.className)});
 return o}"""
BUSCHK="""()=>{const o=[];document.querySelectorAll('#bl .sv').forEach((v,i)=>{const s=v.querySelector('.svi');if(!s)return;const b=v.getBoundingClientRect();
 if(s.scrollHeight>s.clientHeight+1)o.push('row '+i+' content taller by '+(s.scrollHeight-s.clientHeight));
 s.querySelectorAll('.pil:not(.gone),.pdis,.rt,.mn2,.saw').forEach(p=>{const q=p.getBoundingClientRect();if(q.width&&(q.right>b.right-2||q.bottom>b.bottom-2))o.push('row '+i+' '+p.className+' outside')})});return o}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+u.split('https://ipad.test/')[1].split('?')[0]
        await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''));return
      await r.abort()
    fails=[];n=0;errs=[]
    for lab,w,hh in SIZES:
      for mode in ['am','day','stack']:
        pg=await b.new_page(viewport={'width':w,'height':hh});pg.on('pageerror',lambda e:errs.append(str(e)));await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
        cm=('00:00','23:59') if mode=='am' else ('05:00','05:01')
        await pg.evaluate("c=>{localStorage.setItem('dimOn','');localStorage.setItem('cmOn',c[0]);localStorage.setItem('cmOff',c[1]);localStorage.setItem('at','x')}",list(cm));await pg.reload();await pg.wait_for_timeout(2500)
        await pg.evaluate(SETUP);await pg.evaluate("()=>{setItems('wx',wxPages());paint('wx')}")
        if mode=='stack': await pg.evaluate("()=>{spSet({id:'1',ti:'Good To Be',ar:'Some Artist',art:'',dur:200000,pos:80000,at:Date.now(),dev:'PC',dt:'computer',sh:1,rp:'context'});RT.tmo.s='';tmRender();paint('tmo')}")
        await pg.wait_for_timeout(700)
        base=await pg.evaluate("()=>JSON.stringify(BUS.rows)")
        for bk,js in BUS.items():
          await pg.evaluate("b=>{BUS.rows=JSON.parse(b);"+js+";BH='';busDraw()}",base);await pg.wait_for_timeout(250)
          for x in await pg.evaluate(BUSCHK): fails.append((lab,mode,'bus:'+bk,x))
          n+=1
        for lk,js in LV.items():
          await pg.evaluate("()=>{"+js+";tlLeave();lvFit()}");await pg.wait_for_timeout(120)
          for x in await pg.evaluate(LVCHK): fails.append((lab,mode,'leave:'+lk,x))
          n+=1
        for x in await pg.evaluate(AUDIT):
          if not x['in'].startswith('.sky'): fails.append((lab,mode,'audit',x))
        await pg.close()
    for f in fails: print(f)
    print('checks',n,'failures',len(fails),'page errors',errs[:3])
    sys.exit(1 if fails or errs else 0)
asyncio.run(main())
