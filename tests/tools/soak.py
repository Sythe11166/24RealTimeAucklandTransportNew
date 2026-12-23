import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import asyncio,os
src=open(_os.path.join(HERE,'clip.py')).read();exec(src.split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--enable-precise-memory-info','--js-flags=--expose-gc'])
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
        await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''));return
      await r.abort()
    pg=await b.new_page(service_workers='block',viewport={'width':1112,'height':834});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.clock.install();await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
    await pg.evaluate("()=>{localStorage.setItem('dimOn','23:30');localStorage.setItem('dimOff','05:30');localStorage.setItem('at','x');localStorage.setItem('stop','1234');localStorage.setItem('rld',F5.format(new Date()))}")
    await pg.reload();await pg.clock.run_for(5000)
    await pg.evaluate(SETUP)
    cdp=await pg.context.new_cdp_session(pg);await cdp.send('Performance.enable')
    async def heap():
      await cdp.send('HeapProfiler.collectGarbage');return round([x['value'] for x in (await cdp.send('Performance.getMetrics'))['metrics'] if x['name']=='JSHeapUsedSize'][0]/1e6,1)
    stat="()=>{return {nodes:document.getElementsByTagName('*').length,errs:ERRS.length,ev:EV.length,fi:document.querySelectorAll('.fi').length,busy:Object.values(RT).filter(r=>r.busy).length,pics:PIC.size,photos:NWP.size,last:ERRS.slice(0,3).map(e=>e.w+': '+e.m)}}"
    print('start',await pg.evaluate(stat),'heap MB',await heap())
    for hr in range(1,25):
      for k in range(6):
        await pg.evaluate("()=>localStorage.setItem('rld',F5.format(new Date()))")   # keep the 4am reload from navigating away mid-soak
        await pg.clock.run_for(10*60*1000)
      if hr in (1,3,6,12,18,24): print('hour',hr,await pg.evaluate(stat),'heap MB',await heap())
    print('page errors',errs[:5])
asyncio.run(main())
