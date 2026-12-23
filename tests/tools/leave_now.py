import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import asyncio
exec(open(_os.path.join(HERE,'clip.py')).read().split('\nasync def main')[0])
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
    for lab,w,hh in [('L',1112,834),('P',834,1112),('L13',1366,1024),('mini',1133,744),('P13',1024,1366)]:
      pg=await b.new_page(service_workers='block',viewport={'width':w,'height':hh},device_scale_factor=2);await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html')
      await pg.evaluate("()=>{localStorage.setItem('dimOn','');localStorage.setItem('away','0');localStorage.setItem('cmOn','05:00');localStorage.setItem('cmOff','05:01')}");await pg.reload();await pg.wait_for_timeout(3000)
      await pg.evaluate("()=>LS.s('at','x')");await pg.evaluate(SETUP);await pg.wait_for_timeout(600)
      for k,js in [('norm',"stopPos=stopPos||{};stopPos.name='Test Street';IS.bus=[{route:'24R',mins:9,live:1,away:6},{route:'24B',mins:21,live:1,away:3}]"),('soon',"IS.bus[0].mins=walkMin()+1;IS.bus[0].away=3"),('go',"IS.bus[0].mins=walkMin();IS.bus[0].away=1"),('sch',"IS.bus[0].mins=walkMin()+6;IS.bus[0].live=0")]:
        await pg.evaluate("()=>{"+js+";IS.busAll=IS.bus;tlAll()}");await pg.wait_for_timeout(250)
        await pg.locator('#tlv').screenshot(path=OUT+f'/lv_{lab}_{k}.png')
      print(lab,await pg.evaluate("()=>getComputedStyle($('tlv')).getPropertyValue('--k')"))
    await b.close()
asyncio.run(main())
