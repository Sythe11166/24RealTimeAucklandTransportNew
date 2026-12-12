"""Security check for the phone remote: replayed, stale, wrong-direction, unknown and junk commands are refused; a real one works.
Must print 'remote security ok'."""
import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p
import asyncio,os
from playwright.async_api import async_playwright
async def route(r):
  u=r.request.url
  if u.startswith('https://ipad.test/'):
    pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
    return await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''))
  await r.abort()
SEAL="async(o,k)=>'c:'+await rmSeal(o,k)"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(service_workers='block');pg=await ctx.new_page();await ctx.route('**/*',route)
    await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(1500)
    await pg.evaluate("()=>{rmLink(1);localStorage.setItem('rsvol','2')}")
    R={}
    async def cmd(o,kind='cmd'):
      m=await pg.evaluate("async([o,k])=>'c:'+await rmSeal(Object.assign(o,{t:o.t||Date.now()}),k)",[o,kind]);await pg.evaluate("m=>rmHandle(m)",m);await pg.wait_for_timeout(150);return m
    vol=lambda:pg.evaluate("()=>LS.g('rsvol')")
    m=await cmd({'c':'vol','v':'1','n':'id-a'});R['real command works']=await vol()=='1'
    await pg.evaluate("()=>LS.s('rsvol','2')");await pg.evaluate("m=>rmHandle(m)",m);await pg.wait_for_timeout(150);R['replay refused']=await vol()=='2'
    await cmd({'c':'vol','v':'0','n':'id-b'},'status');R['status sealed as command refused']=await vol()=='2'
    await cmd({'c':'vol','v':'0','n':'id-c','t':1});R['stale refused']=await vol()=='2'
    await cmd({'c':'evil','v':'0','n':'id-d'});R['unknown command refused']=await vol()=='2'
    await pg.reload();await pg.wait_for_timeout(1200);await pg.evaluate("()=>LS.s('rsvol','2')");await pg.evaluate("m=>rmHandle(m)",m);await pg.wait_for_timeout(150);R['replay after reload refused']=await vol()=='2'
    for i in range(25): await pg.evaluate("i=>rmHandle('c:AAAAAAAAAAAAAAAA.'+'B'.repeat(40+i))",i)
    R['junk flood pauses listening']=await pg.evaluate("()=>RM.hush>Date.now()")
    await cmd({'c':'vol','v':'1','n':'id-e'});R['paused while flooded']=await vol()=='2'
    print(R);print('remote security ok' if all(R.values()) else 'remote security FAILED')
    await b.close()
asyncio.run(main())
