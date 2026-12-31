import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
# every size x layout x bus/leave state; fails on anything cut off, overflowing, or a leave-now line that isn't drawn
import asyncio,os,sys,json
src=open(_os.path.join(HERE,'clip.py')).read();exec(src.split('\nasync def main')[0])
SIZES=[('L11',1112,834),('P11',834,1112),('L13',1366,1024),('P13',1024,1366),('L10',1080,810),('mini',1133,744),('Pmini',744,1133),('L11M',1180,820),('P11M',820,1180),('L13w',1188,863)]
BUS={
 'two':"",
 'long':"BUS.rows.forEach(r=>{r.head='Britomart via Sandringham Road, Dominion Road and the City Centre';r.late=480;r.v={occupancy_status:3}});BUS.rows[0].dis=3",
 'three':"BUS.rows.push({route:'24R',trip:'c',sched:Date.now()/1000+2000,exp:Date.now()/1000+2100,head:'Britomart',live:false,v:{occupancy_status:5}})",
 'due':"BUS.rows[0].exp=Date.now()/1000+20;BUS.rows[0].sched=Date.now()/1000-200;BUS.rows[0].late=220",
 'old':"BUS.at=Date.now()-2e6;IS.alAll=[{h:'x',rel:1,rt:[]}]",   # old data and a disruption together (23 Dec 2026)
}
LV={
 'live':"stopPos=stopPos||{};stopPos.name='Test Street';IS.bus=[{route:'24R',mins:9,live:1,away:6}]",
 'go':"stopPos.name='Test Street';IS.bus=[{route:'24R',mins:walkMin(),live:1,away:1}]",
 'sch':"stopPos.name='Test Street';IS.bus=[{route:'24B',mins:14,live:0}]",
 'longname':"stopPos.name='Sandringham Road near Kingsland Avenue';IS.bus=[{route:'24B',mins:31,live:1,away:22}]",
 'none':"IS.bus=[]",
}
LVCHK="""()=>{const t=$('tlv'),j=t.querySelector('.lvj'),r=t.getBoundingClientRect(),o=[];
 if(t.scrollHeight>t.clientHeight+1)o.push('tile taller than its box by '+(t.scrollHeight-t.clientHeight));
 if(j){const q=j.getBoundingClientRect();if(q.bottom>r.bottom+1)o.push('line below tile');const bg=getComputedStyle(j).backgroundColor;{const c=(bg.match(/[0-9]+/g)||[]).map(Number);if(c.length<3||Math.min(c[0],c[1],c[2])<225)o.push('line background '+bg)}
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
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
        await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''));return
      await r.abort()
    fails=[];n=0;errs=[]
    for lab,w,hh in SIZES:
      for mode in ['am','day','stack']:
        pg=await b.new_page(service_workers='block',viewport={'width':w,'height':hh});pg.on('pageerror',lambda e:errs.append(str(e)));await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
        cm=('00:00','23:59') if mode=='am' else ('05:00','05:01')
        await pg.evaluate("c=>{localStorage.setItem('dimOn','');localStorage.setItem('away','0');localStorage.setItem('cmOn',c[0]);localStorage.setItem('cmOff',c[1]);localStorage.setItem('at','x');localStorage.setItem('stop','1234')}",list(cm));await pg.reload();await pg.wait_for_timeout(2500)
        await pg.evaluate(SETUP);await pg.evaluate("()=>{setItems('wx',wxPages());paint('wx')}")
        if mode=='stack': await pg.evaluate("()=>{LS.s('spRt','test');SP.t=Infinity;spSet({id:'1',ti:'Good To Be',ar:'Some Artist',art:'',dur:200000,pos:80000,at:Date.now(),dev:'PC',dt:'computer',sh:1,rp:'context'});RT.tmo.s='';tmRender();paint('tmo')}")
        await pg.wait_for_timeout(700)
        base=await pg.evaluate("()=>JSON.stringify(BUS.rows)")
        for bk,js in BUS.items():
          await pg.evaluate("b=>{BUS.rows=JSON.parse(b);"+js+";BH='';busDraw()}",base);await pg.wait_for_timeout(250)
          for x in await pg.evaluate(BUSCHK): fails.append((lab,mode,'bus:'+bk,x))
          n+=1
        for lk,js in LV.items():
          await pg.evaluate("()=>{"+js+";IS.busAll=IS.bus;tlLeave();lvFit()}");await pg.wait_for_timeout(120)
          for x in await pg.evaluate(LVCHK): fails.append((lab,mode,'leave:'+lk,x))
          n+=1
        await pg.wait_for_function("()=>!document.getAnimations().some(a=>a.playState==='running'&&a.effect&&a.effect.getTiming().iterations!==Infinity)",timeout=8000)   # a digit measured mid-roll failed this on GitHub, 24 Dec
        for x in await pg.evaluate(AUDIT):
          if not x['in'].startswith('.sky'): fails.append((lab,mode,'audit',x))
        await pg.close()
    for f in fails: print(f)
    print('checks',n,'failures',len(fails),'page errors',errs[:3])
    sys.exit(1 if fails or errs else 0)
asyncio.run(main())
