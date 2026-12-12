import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
FX=lambda p:('tests/fixtures/'+p) if p.startswith('data/') and _os.path.exists(ROOT+'tests/fixtures/'+p) else p   # the data loop's files: test copies
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import asyncio,os
from playwright.async_api import async_playwright

async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(service_workers='block');errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append('c:'+m.text) if m.type=='error' else None)
    async def h(r):
      u=r.request.url
      if u.startswith('https://ipad.test/'):
        pth=ROOT+FX(u.split('https://ipad.test/')[1].split('?')[0])
        await (r.fulfill(path=pth) if os.path.exists(pth) else r.fulfill(status=404,body=''));return
      await r.abort()
    await pg.route('**/*',h);await pg.goto('https://ipad.test/index.html');await pg.wait_for_timeout(2000)
    print([e[:300] for e in errs if 'Failed to load' not in e][:5])
asyncio.run(main())
